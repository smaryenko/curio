/* Shared Canvas 2D diorama renderer + camera. Visualises the world view; owns no rules.
 * Per-level visuals plug in via level.effects = { onView(view, instant), draw(ctx, t, state, fx) }. */
window.LM = window.LM || {};

LM.createRenderer = function (canvas, level, images) {
  var ctx = canvas.getContext('2d');
  var crop = level.view.crop;
  var effects = level.effects || {};
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches; // touch screens

  var cssW = 1, cssH = 1, dpr = 1;
  var cam = { zoom: 1, cx: crop[0] + crop[2] / 2, cy: crop[1] + crop[3] / 2 };
  var plate = null, prevPlate = null, fadeStart = 0, FADE = 650;
  var highlight = null, highlightFromKeys = false;
  var showOutlines = false; // player option: outline every interactive object
  var getState = function () { return { view: {}, objects: [] }; };
  var isSeen = function () { return true; };

  // Insets keep the diorama clear of floating UI (top bar, dock).
  var inset = { top: 0, bottom: 0 };
  function vh() { return Math.max(1, cssH - inset.top - inset.bottom); }
  function vcx() { return cssW / 2; }
  function vcy() { return inset.top + vh() / 2; }
  function baseScale() { return Math.min(cssW / crop[2], vh() / crop[3]); }
  function scale() { return baseScale() * cam.zoom; }

  function clampCam() {
    var s = scale();
    var halfW = cssW / s / 2, halfH = vh() / s / 2;
    var minX = crop[0] + halfW, maxX = crop[0] + crop[2] - halfW;
    var minY = crop[1] + halfH, maxY = crop[1] + crop[3] - halfH;
    var mx = crop[0] + crop[2] / 2, my = crop[1] + crop[3] / 2;
    cam.cx = minX > maxX ? mx : Math.min(maxX, Math.max(minX, cam.cx));
    cam.cy = minY > maxY ? my : Math.min(maxY, Math.max(minY, cam.cy));
  }

  function resize() {
    var r = canvas.getBoundingClientRect();
    cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    clampCam();
  }

  /* Camera look (-1..1 each axis): pointer position on desktop, device tilt on phones, plus a slow idle
   * drift. It tilts the whole board slightly (far side one way, near side the other: a shear about the
   * board's centre line) and levels may use it for parallax (fx.look). Off under reduced motion, damped
   * when zoomed in. Hit-testing goes through the same tilt, so taps stay on target. */
  var look = [0, 0], pointerLook = null, gyroLook = null, gyroBase = null, tilt = { kx: 0, ky: 0 };
  var TILT_X = 0.028, TILT_Y = 0.012; // shear per image px from the centre line, at full look
  var tiltYc = crop[1] + crop[3] / 2;
  function clamp1(v) { return Math.max(-1, Math.min(1, v)); }
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    pointerLook = [clamp1(e.clientX / cssW * 2 - 1), clamp1((e.clientY - inset.top) / vh() * 2 - 1)];
  });
  document.addEventListener('pointerleave', function () { pointerLook = null; });
  window.addEventListener('blur', function () { pointerLook = null; });
  window.addEventListener('deviceorientation', function (e) {
    if (e.gamma == null || e.beta == null) return;
    if (!gyroBase) gyroBase = [e.gamma, e.beta];
    // The neutral pose slowly follows the way the phone is held, so only changes in tilt count.
    gyroBase[0] += (e.gamma - gyroBase[0]) * 0.01; gyroBase[1] += (e.beta - gyroBase[1]) * 0.01;
    gyroLook = [clamp1((e.gamma - gyroBase[0]) / 12), clamp1((e.beta - gyroBase[1]) / 12)];
  });
  // iOS asks permission for motion data; it can only be requested from a tap.
  if (coarse && !reduceMotion && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
    canvas.addEventListener('pointerup', function ask() {
      canvas.removeEventListener('pointerup', ask);
      DeviceOrientationEvent.requestPermission().catch(function () {});
    });
  }
  function updateLook(t) {
    if (reduceMotion) { look = [0, 0]; tilt.kx = tilt.ky = 0; return; }
    var idle = [0.45 * (Math.sin(t / 2200) * 0.8 + Math.sin(t / 3500 + 1.0) * 0.2), 0.45 * Math.sin(t / 3200 + 0.5)];
    var inp = pointerLook || gyroLook || [0, 0];
    var damp = Math.max(0.25, Math.min(1, 1 - (cam.zoom - 1) / 0.8));
    var tx = clamp1(idle[0] + inp[0] * 0.75) * damp, ty = clamp1(idle[1] + inp[1] * 0.75) * damp;
    look[0] += (tx - look[0]) * 0.05; look[1] += (ty - look[1]) * 0.05;
    tilt.kx = TILT_X * look[0]; tilt.ky = TILT_Y * look[1];
  }
  function tiltFwd(x, y) { return [x + tilt.kx * (y - tiltYc), y + tilt.ky * (y - tiltYc)]; }
  function tiltInv(x, y) { var yy = tiltYc + (y - tiltYc) / (1 + tilt.ky); return [x - tilt.kx * (yy - tiltYc), yy]; }

  function toScreen(x, y) {
    var s = scale(), p = tiltFwd(x, y);
    return [(p[0] - cam.cx) * s + vcx(), (p[1] - cam.cy) * s + vcy()];
  }
  function toImage(sx, sy) {
    var s = scale();
    return tiltInv((sx - vcx()) / s + cam.cx, (sy - vcy()) / s + cam.cy);
  }

  function polyPath(pts) {
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
  }

  // scale(): device pixels per image pixel (ctx.filter blur radii are in device pixels).
  var fx = { images: images, reduceMotion: reduceMotion, path: polyPath, scale: function () { return scale() * dpr; },
    zoom: function () { return cam.zoom; }, look: function () { return look; } };

  /* Tilt-shift (optional, level.view.tiltShift = { focusY, sharp, soft, blur } in image px): the scene above
   * and below a horizontal focus band is replaced by a blurred copy, like a miniature photographed with a
   * shallow depth of field. Fades out as the player zooms in, so inspected details are never blurred.
   * The copy is made at quarter resolution (cheap, and itself a blur where ctx.filter is unsupported). */
  var tsLayer = null, TS_DOWN = 0.25;
  function tiltShift() {
    var T = level.view.tiltShift;
    if (!T) return;
    var k = Math.max(0, Math.min(1, 1 - (cam.zoom - 1) / 0.6));
    if (k <= 0) return;
    var cw = canvas.width, ch = canvas.height;
    var sw = Math.max(1, Math.round(cw * TS_DOWN)), sh = Math.max(1, Math.round(ch * TS_DOWN));
    if (!tsLayer) tsLayer = document.createElement('canvas');
    if (tsLayer.width !== sw || tsLayer.height !== sh) { tsLayer.width = sw; tsLayer.height = sh; }
    var g = tsLayer.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'copy';
    g.imageSmoothingQuality = 'high';
    var r = T.blur * scale() * dpr * TS_DOWN; // blur radius in small-layer px
    if (typeof g.filter === 'string' && r > 0.6) g.filter = 'blur(' + (r - 0.5).toFixed(2) + 'px)';
    g.drawImage(canvas, 0, 0, sw, sh);
    g.filter = 'none';
    // Mask: clear inside the focus band, full outside, soft ramps between (in small-layer px).
    function ys(yImg) { return toScreen(0, yImg)[1] * dpr * TS_DOWN; }
    var a0 = ys(T.focusY - T.sharp - T.soft), a1 = ys(T.focusY - T.sharp);
    var b0 = ys(T.focusY + T.sharp), b1 = ys(T.focusY + T.sharp + T.soft);
    var span = Math.max(1, b1 - a0);
    var grad = g.createLinearGradient(0, a0, 0, b1);
    function stop(y, a) { grad.addColorStop(Math.max(0, Math.min(1, (y - a0) / span)), 'rgba(0,0,0,' + a + ')'); }
    stop(a0, 1); stop(a1, 0); stop(b0, 0); stop(b1, 1);
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = grad;
    g.fillRect(0, Math.min(0, a0), sw, Math.max(sh, b1) - Math.min(0, a0));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = k;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(tsLayer, 0, 0, cw, ch);
    ctx.restore();
  }

  function drawObjects(t, objs) {
    objs.forEach(function (o) {
      if (showOutlines && highlight !== o.id) {
        ctx.save();
        polyPath(o.shape);
        ctx.lineWidth = 1.4 / cam.zoom;
        ctx.setLineDash([6 / cam.zoom, 5 / cam.zoom]);
        ctx.strokeStyle = 'rgba(235,240,255,0.55)';
        ctx.stroke();
        ctx.restore();
      }
      // Pointer hover outlines only when the option is on; keyboard focus always shows it.
      if (highlight === o.id && (showOutlines || highlightFromKeys)) {
        ctx.save();
        polyPath(o.shape);
        ctx.fillStyle = 'rgba(255,240,200,0.10)';
        ctx.fill();
        ctx.lineWidth = 2.5 / cam.zoom;
        ctx.strokeStyle = 'rgba(255,236,190,0.9)';
        ctx.shadowColor = 'rgba(255,220,150,0.9)';
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
      }
      if (!isSeen(o.id)) {
        // Pulse marker (small pulsing ring): reads as a UI marker, not as a light source in the scene.
        // Sized in screen pixels (u = one CSS px in image units) so it stays tappable-looking
        // however small the diorama is drawn; larger and stronger on touch screens.
        var pulse = reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t / 600 + o.dot[0]);
        var u = 1 / scale();
        var R = coarse ? 7.5 : 6, grow = coarse ? 3 : 2.5;
        var x = o.dot[0], y = o.dot[1];
        ctx.save();
        // soft dark backing so the ring reads on bright and busy areas
        ctx.lineWidth = (coarse ? 4 : 3) * u;
        ctx.strokeStyle = 'rgba(10,12,24,' + (coarse ? 0.35 : 0.25) + ')';
        ctx.beginPath(); ctx.arc(x, y, (R + pulse * grow) * u, 0, Math.PI * 2); ctx.stroke();
        // ring
        ctx.lineWidth = (coarse ? 2 : 1.6) * u;
        ctx.strokeStyle = 'rgba(245,248,255,' + (0.6 + 0.35 * pulse) + ')';
        ctx.shadowColor = 'rgba(200,215,255,0.8)';
        ctx.shadowBlur = (coarse ? 6 : 4) * dpr; // shadowBlur ignores the transform: device px
        ctx.beginPath(); ctx.arc(x, y, (R + pulse * grow) * u, 0, Math.PI * 2); ctx.stroke();
        // expanding ripple on touch screens, fading as it grows
        if (coarse && !reduceMotion) {
          var ph = (t / 1600 + o.dot[0] * 0.01) % 1;
          ctx.shadowBlur = 0;
          ctx.lineWidth = 1.6 * u;
          ctx.strokeStyle = 'rgba(245,248,255,' + (0.5 * (1 - ph)) + ')';
          ctx.beginPath(); ctx.arc(x, y, (R + 1 + ph * 8) * u, 0, Math.PI * 2); ctx.stroke();
        }
        // centre dot
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(245,248,255,0.85)';
        ctx.beginPath(); ctx.arc(x, y, (coarse ? 2.2 : 1.8) * u, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    });
  }

  // Fade the plate's borders into the page background so there is no hard image edge.
  var BG = '9,11,22';
  function featherEdges() {
    var W = level.view.imageSize[0], H = level.view.imageSize[1], f = Math.min(W, H) * 0.16;
    var sides = [[0, 0, f, 0, 0, 0, f, H], [W, 0, W - f, 0, W - f, 0, f, H], [0, 0, 0, f, 0, 0, W, f], [0, H, 0, H - f, 0, H - f, W, f]];
    sides.forEach(function (s) {
      var g = ctx.createLinearGradient(s[0], s[1], s[2], s[3]);
      g.addColorStop(0, 'rgba(' + BG + ',1)');
      g.addColorStop(1, 'rgba(' + BG + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(s[4], s[5], s[6], s[7]);
    });
    // Everything outside the plate.
    ctx.fillStyle = 'rgb(' + BG + ')';
    ctx.fillRect(-W * 4, -H * 4, W * 4, H * 9); ctx.fillRect(W, -H * 4, W * 4, H * 9);
    ctx.fillRect(0, -H * 4, W, H * 4); ctx.fillRect(0, H, W, H * 4);
  }

  function drawPlate(img, alpha) {
    if (!img) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, 0, 0);
    ctx.globalAlpha = 1;
  }

  function frame(t) {
    var st = getState();
    var s = scale();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#090b16';
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (vcx() - cam.cx * s), dpr * (vcy() - cam.cy * s));
    updateLook(t);
    ctx.transform(1, 0, tilt.kx, 1 + tilt.ky, -tilt.kx * tiltYc, -tilt.ky * tiltYc);

    var k = Math.min(1, (t - fadeStart) / FADE);
    if (prevPlate && k < 1) drawPlate(prevPlate, 1);
    drawPlate(plate, prevPlate && k < 1 ? k : 1);
    if (k >= 1) prevPlate = null;

    if (effects.draw) effects.draw(ctx, t, st, fx);
    featherEdges();
    tiltShift(); // after the edge feather (blurs it a little more), before the UI markers (stay sharp)
    drawObjects(t, st.objects || []);
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);

  return {
    setSources: function (stateFn, seenFn) { getState = stateFn; isSeen = seenFn; },
    setView: function (view, instant) {
      var next = images[view.plate];
      if (next !== plate) {
        prevPlate = instant ? null : plate;
        plate = next;
        fadeStart = performance.now();
      }
      if (effects.onView) effects.onView(view, instant);
    },
    setHighlight: function (id, fromKeys) { highlight = id; highlightFromKeys = !!fromKeys; },
    setShowOutlines: function (on) { showOutlines = !!on; },
    setInsets: function (top, bottom) { inset.top = top; inset.bottom = bottom; clampCam(); },
    toImage: toImage,
    toScreen: toScreen,
    zoomAt: function (sx, sy, factor) {
      var before = toImage(sx, sy);
      cam.zoom = Math.min(level.view.maxZoom, Math.max(1, cam.zoom * factor));
      var s = scale();
      cam.cx = before[0] - (sx - vcx()) / s;
      cam.cy = before[1] - (sy - vcy()) / s;
      clampCam();
    },
    panBy: function (dx, dy) { var s = scale(); cam.cx -= dx / s; cam.cy -= dy / s; clampCam(); },
    zoom: function () { return cam.zoom; },
    resetCamera: function () { cam.zoom = 1; clampCam(); },
    centerOn: function (x, y) { cam.cx = x; cam.cy = y; clampCam(); },
    resize: resize
  };
};

/* Point-in-polygon in image space. */
LM.hitTest = function (objects, pt) {
  for (var i = 0; i < objects.length; i++) {
    var poly = objects[i].shape, inside = false;
    for (var a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      var xa = poly[a][0], ya = poly[a][1], xb = poly[b][0], yb = poly[b][1];
      if ((ya > pt[1]) !== (yb > pt[1]) && pt[0] < (xb - xa) * (pt[1] - ya) / (yb - ya) + xa) inside = !inside;
    }
    if (inside) return objects[i];
  }
  return null;
};
