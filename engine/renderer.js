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

  function toScreen(x, y) {
    var s = scale();
    return [(x - cam.cx) * s + vcx(), (y - cam.cy) * s + vcy()];
  }
  function toImage(sx, sy) {
    var s = scale();
    return [(sx - vcx()) / s + cam.cx, (sy - vcy()) / s + cam.cy];
  }

  function polyPath(pts) {
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
  }

  // scale(): device pixels per image pixel (ctx.filter blur radii are in device pixels).
  var fx = { images: images, reduceMotion: reduceMotion, path: polyPath, scale: function () { return scale() * dpr; } };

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
        // Small pulsing ring: reads as a UI marker, not as a light source in the scene.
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

    var k = Math.min(1, (t - fadeStart) / FADE);
    if (prevPlate && k < 1) drawPlate(prevPlate, 1);
    drawPlate(plate, prevPlate && k < 1 ? k : 1);
    if (k >= 1) prevPlate = null;

    if (effects.draw) effects.draw(ctx, t, st, fx);
    featherEdges();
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
