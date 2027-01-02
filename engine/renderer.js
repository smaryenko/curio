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
  var showOutlines = false; // player option: outline objects with visible pulse markers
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
    var tf = Math.max(0, 1 + tv('tilt'));
    tilt.kx = TILT_X * look[0] * tf; tilt.ky = TILT_Y * look[1] * tf;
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
    zoom: function () { return cam.zoom; }, look: function () { return look; },
    // Effect strength from the look tune (debug panel / level.view.tune): -100 = off, 0 = as designed, 100 = double.
    amount: function (k) { return Math.max(0, 1 + tv(k)); } };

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

  /* Focus (optional, level.view.focus = { center:[x,y], radius:[rx,ry], soft, blur } in image px):
   * photographic depth of field around an ellipse. Inside it the scene is sharp; beyond it a blurred copy
   * fades in over `soft` px, and a second, stronger copy (blur x farMul) takes over further out, so blur
   * grows towards the corners like a real macro lens. Replaces tiltShift when set. Fades out on zoom-in. */
  var fcNear = null, fcFar = null;
  function focusLayer(layer, blurPx, mask) {
    var cw = canvas.width, ch = canvas.height;
    var sw = Math.max(1, Math.round(cw * TS_DOWN)), sh = Math.max(1, Math.round(ch * TS_DOWN));
    if (layer.width !== sw || layer.height !== sh) { layer.width = sw; layer.height = sh; }
    var g = layer.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'copy';
    g.imageSmoothingQuality = 'high';
    var r = blurPx * scale() * dpr * TS_DOWN;
    if (typeof g.filter === 'string' && r > 0.6) g.filter = 'blur(' + (r - 0.5).toFixed(2) + 'px)';
    g.drawImage(canvas, 0, 0, sw, sh);
    g.filter = 'none';
    g.globalCompositeOperation = 'destination-in';
    mask(g, sw, sh);
    return layer;
  }
  function focusBlur(st) {
    var F = level.view.focus;
    if (!F) return false;
    var k = Math.max(0, Math.min(1, 1 - (cam.zoom - 1) / 0.6));
    if (k <= 0) return true;
    var u = scale() * dpr * TS_DOWN;
    // Oval mode only (object mode has no center/radius).
    var c = F.center ? toScreen(F.center[0], F.center[1]) : [0, 0];
    var cx = c[0] * dpr * TS_DOWN, cy = c[1] * dpr * TS_DOWN;
    var rx = F.radius ? F.radius[0] * u : 1, ry = F.radius ? F.radius[1] * u : 1;
    // Elliptical ramp: a unit-circle gradient stretched to the ellipse. 1 = edge of the sharp area.
    function ramp(from, to) {
      return function (g, sw, sh) {
        g.save();
        g.translate(cx, cy); g.scale(rx, ry);
        var grad = g.createRadialGradient(0, 0, 0, 0, 0, to);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(from / to, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,1)');
        g.fillStyle = grad;
        var big = 4 * Math.max(sw / rx, sh / ry) + to;
        g.fillRect(-big, -big, big * 2, big * 2);
        g.restore();
      };
    }
    if (!fcNear) { fcNear = document.createElement('canvas'); fcFar = document.createElement('canvas'); }
    if (F.objects) {
      // Object mode: everything is blurred except the listed objects' shapes, with feathered edges
      // (F.soft image px), so the main subjects stay sharp wherever they sit in the scene.
      // 'all' = every object currently interactive here (as placed for this plate).
      var pool = F.objects === 'all' ? (st.objects || []) : level.objects.filter(function (o) { return F.objects.indexOf(o.id) >= 0; });
      var shapes = pool.map(function (o) { return o.focusShape || o.shape; });
      focusLayer(fcNear, F.blur, function (g, sw, sh) {
        g.fillStyle = '#000'; g.fillRect(0, 0, sw, sh);
        g.globalCompositeOperation = 'destination-out';
        if (typeof g.filter === 'string') g.filter = 'blur(' + (F.soft * u * 0.5).toFixed(2) + 'px)';
        // Grow each shape outward (F.grow image px, default = soft) so the feather lies outside the
        // object and its own edges stay fully sharp. Hit shapes are rough, so this also adds margin.
        g.lineJoin = 'round';
        g.lineWidth = 2 * (F.grow != null ? F.grow : F.soft) * u;
        shapes.forEach(function (pts) {
          g.beginPath();
          pts.forEach(function (p, i) {
            var q = toScreen(p[0], p[1]), x = q[0] * dpr * TS_DOWN, y = q[1] * dpr * TS_DOWN;
            if (i) g.lineTo(x, y); else g.moveTo(x, y);
          });
          g.closePath(); g.fill(); g.stroke();
        });
        g.filter = 'none';
      });
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = k;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(fcNear, 0, 0, canvas.width, canvas.height);
      ctx.restore();
      return true;
    }
    var softR = 1 + F.soft / F.radius[0];
    // Both copies are taken from the sharp frame before either is drawn back.
    focusLayer(fcNear, F.blur, ramp(1, softR));
    focusLayer(fcFar, F.blur * (F.farMul || 2.4), ramp(softR, softR + (F.farSoft || 1.2)));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = k;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(fcNear, 0, 0, canvas.width, canvas.height);
    ctx.drawImage(fcFar, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    return true;
  }

  /* Object sharpness (tune key 'sharpness', -100..100): sharpens (or, below 0, softens) only the objects
   * interactive here, inside their focusShape/shape with a feathered edge.
   * Sharpen = unsharp mask, O + k(O - B) with B a blurred copy, built from blur + compositing only
   * (no SVG filters, no pixel reads, so it works on file://). Canvas has no signed subtract, so:
   *   P = max(O,B) - B  (difference of lighten(O,B) and B: always >= 0)   -> added with 'lighter'
   *   N = max(O,B) - O                                                    -> subtracted as invert, add, invert
   * Needs ctx.filter blur; where unsupported it does nothing. Full resolution, only while non-zero. */
  var shA = null, shB = null, shT = null;
  function layerLike(c) {
    if (!c) c = document.createElement('canvas');
    if (c.width !== canvas.width || c.height !== canvas.height) { c.width = canvas.width; c.height = canvas.height; }
    var g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none';
    return c;
  }
  function paint(c, src, op, alpha) {
    var g = c.getContext('2d');
    g.globalCompositeOperation = op; g.globalAlpha = alpha == null ? 1 : alpha;
    if (src === '#fff') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    else g.drawImage(src, 0, 0);
    g.globalAlpha = 1;
  }
  function objectSharpness(st) {
    var v = tv('sharpness');
    var objs = st.objects || [];
    if (!v || !objs.length) return;
    shA = layerLike(shA);
    var g = shA.getContext('2d');
    if (typeof g.filter !== 'string') return;
    var u = scale() * dpr; // device px per image px
    if (v < 0) {
      g.globalCompositeOperation = 'copy';
      g.filter = 'blur(' + (-v * 1.5 * u).toFixed(2) + 'px)';
      g.drawImage(canvas, 0, 0);
      g.filter = 'none';
    } else {
      shB = layerLike(shB); shT = layerLike(shT);
      var gb = shB.getContext('2d');
      gb.globalCompositeOperation = 'copy';
      gb.filter = 'blur(' + Math.max(0.8, 1.2 * u).toFixed(2) + 'px)';
      gb.drawImage(canvas, 0, 0);
      gb.filter = 'none';
      var k = v * 2.5; // 100 -> strong
      // P = max(O,B) - B
      paint(shT, canvas, 'copy'); paint(shT, shB, 'lighten'); paint(shT, shB, 'difference');
      // A = O + kP (k > 1 is applied in whole passes plus a remainder)
      paint(shA, canvas, 'copy');
      for (var r = k; r > 0; r -= 1) paint(shA, shT, 'lighter', Math.min(1, r));
      // N = max(O,B) - O
      paint(shT, canvas, 'copy'); paint(shT, shB, 'lighten'); paint(shT, canvas, 'difference');
      // A = A - kN  ==  invert(invert(A) + kN)
      paint(shA, '#fff', 'difference');
      for (r = k; r > 0; r -= 1) paint(shA, shT, 'lighter', Math.min(1, r));
      paint(shA, '#fff', 'difference');
    }
    // Keep only the objects, feathered so the change blends into the scene around them.
    g.globalCompositeOperation = 'destination-in';
    g.filter = 'blur(' + (4 * u).toFixed(2) + 'px)';
    g.fillStyle = '#000';
    g.beginPath(); // one path: each destination-in fill would clear everything outside it
    objs.forEach(function (o) {
      var pts = o.focusShape || o.shape;
      if (!pts) return;
      pts.forEach(function (p, i) {
        var q = toScreen(p[0], p[1]), x = q[0] * dpr, y = q[1] * dpr;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      });
      g.closePath();
    });
    g.fill('nonzero');
    g.filter = 'none';
    g.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(shA, 0, 0);
    ctx.restore();
  }

  /* Grade (optional, level.view.grade = { warm: { at:[x,y], r, color, strength }, cool: { color, strength } }):
   * a warm pool of light graded onto the plate (soft-light) and a cool wash over the shadows (multiply).
   * May be a function(state) returning that object. Drawn in image space so it moves with the scene,
   * before the blur so the blurred copy matches. */
  var warmK = 0; // smoothed warm strength, so a lamp's light swells and fades instead of switching
  function grade(st) {
    var G = level.view.grade;
    if (typeof G === 'function') G = G(st); // may depend on state (e.g. warm only while a lamp burns)
    if (!G) return;
    var W = level.view.imageSize[0], H = level.view.imageSize[1];
    ctx.save();
    if (G.cool) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = Math.max(0, Math.min(1, G.cool.strength * (1 + tv('moonlight'))));
      ctx.fillStyle = G.cool.color;
      ctx.fillRect(0, 0, W, H);
    }
    warmK += (((G.warm && G.warm.strength) || 0) - warmK) * (reduceMotion ? 1 : 0.08);
    if (G.warm && warmK > 0.004) {
      var w = G.warm, g = ctx.createRadialGradient(w.at[0], w.at[1], 0, w.at[0], w.at[1], w.r);
      g.addColorStop(0, w.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = Math.max(0, Math.min(1, warmK * (1 + tv('glow'))));
      ctx.fillStyle = g;
      ctx.fillRect(w.at[0] - w.r, w.at[1] - w.r, w.r * 2, w.r * 2);
    }
    ctx.restore();
  }

  /* Vignette (optional, level.view.vignette = { strength, inner }): darkens the corners of the
   * viewport like a lens. Screen space, so it stays put while panning. inner: 0..1 clear radius. */
  function vignette() {
    var V = level.view.vignette || { strength: 0, inner: 0.45 };
    var vs = V.strength ? V.strength * (1 + tv('vignette')) : Math.max(0, tv('vignette')) * 0.8;
    if (vs <= 0.002) return;
    V = { strength: Math.min(1, vs).toFixed(3), inner: V.inner };
    var cw = canvas.width, ch = canvas.height, cx = cw / 2, cy = (inset.top + vh() / 2) * dpr;
    var R = Math.sqrt(cw * cw + ch * ch) / 2;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Stretch to the viewport's aspect so the clear area is oval, not round.
    ctx.translate(cx, cy); ctx.scale(cw / Math.max(cw, ch), ch / Math.max(cw, ch));
    var r = R * Math.max(cw, ch) / Math.min(cw, ch);
    var g = ctx.createRadialGradient(0, 0, r * (V.inner || 0.45), 0, 0, r);
    g.addColorStop(0, 'rgba(4,5,12,0)');
    g.addColorStop(1, 'rgba(4,5,12,' + V.strength + ')');
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  }

  /* Grain (optional, level.view.grain = { strength }): a generated noise tile overlaid on the frame.
   * The tile is written with putImageData (no image pixels are read, so it works on file://).
   * It jumps to a new random offset every other frame; it holds still under reduced motion. */
  var grainPat = null, grainOff = [0, 0], grainTick = 0, GRAIN = 160;
  function grain() {
    var Gr = level.view.grain || { strength: 0 };
    var gs = Gr.strength ? Gr.strength * (1 + tv('grain')) : Math.max(0, tv('grain')) * 0.2;
    if (gs <= 0.002) return;
    Gr = { strength: gs };
    if (!grainPat) {
      var tile = document.createElement('canvas');
      tile.width = tile.height = GRAIN;
      var tg = tile.getContext('2d'), id = tg.createImageData(GRAIN, GRAIN), d = id.data;
      for (var i = 0; i < d.length; i += 4) {
        var v = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 90; // soft, roughly gaussian
        d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
      }
      tg.putImageData(id, 0, 0);
      grainPat = ctx.createPattern(tile, 'repeat');
    }
    if (!reduceMotion && (grainTick++ & 1) === 0) grainOff = [Math.random() * GRAIN, Math.random() * GRAIN];
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = Gr.strength;
    ctx.translate(-grainOff[0], -grainOff[1]);
    ctx.fillStyle = grainPat;
    ctx.fillRect(0, 0, canvas.width + GRAIN, canvas.height + GRAIN);
    ctx.restore();
  }

  /* Look tuning (debug panel, or level.view.tune): values -100..100, 0 = unchanged.
   * brightness/contrast/saturation/hue/sepia are CSS filters on the canvas (GPU, no pixel reads);
   * temperature, tint, fade, shadows and highlights are blended overlays; vignette, grain, moonlight and
   * glow scale the level's own settings. */
  // tune may be flat ({ brightness: 10 }) or per period ({ past: {...}, present: {...} }).
  var tuneAll = level.view.tune || {}, tune = {}, tunePeriod = null, cssKey = null;
  function periodTune(p) {
    var perPeriod = (level.periods || []).some(function (d) { return tuneAll[d.id] && typeof tuneAll[d.id] === 'object'; });
    return perPeriod ? (tuneAll[p] || {}) : tuneAll;
  }
  function selectTune(p) {
    tunePeriod = p;
    tune = periodTune(p);
    applyCssTune();
  }
  function tv(k) { return (tune[k] || 0) / 100; }
  function applyCssTune() {
    var f = [];
    if (tv('brightness')) f.push('brightness(' + (1 + tv('brightness')).toFixed(3) + ')');
    if (tv('contrast')) f.push('contrast(' + (1 + tv('contrast')).toFixed(3) + ')');
    if (tv('saturation')) f.push('saturate(' + (1 + tv('saturation')).toFixed(3) + ')');
    if (tv('hue')) f.push('hue-rotate(' + (tv('hue') * 180).toFixed(1) + 'deg)');
    if (tv('sepia') > 0) f.push('sepia(' + tv('sepia').toFixed(3) + ')');
    var css = f.join(' ');
    if (css !== cssKey) { canvas.style.filter = css; cssKey = css; }
  }
  function screenFill(op, color, alpha) {
    if (alpha <= 0.002) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = op;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  function overlays() {
    var T = tv('temperature'), N = tv('tint'), F = tv('fade'), S = tv('shadows'), H = tv('highlights');
    if (T) screenFill('soft-light', T > 0 ? 'rgb(255,140,40)' : 'rgb(40,120,255)', Math.abs(T) * 0.7);
    if (N) screenFill('soft-light', N > 0 ? 'rgb(230,40,200)' : 'rgb(40,220,80)', Math.abs(N) * 0.6);
    // Fade lifts the blacks (matte film look); negative crushes them.
    if (F > 0) screenFill('lighten', 'rgb(' + Math.round(70 * F) + ',' + Math.round(70 * F) + ',' + Math.round(80 * F) + ')', 1);
    if (F < 0) screenFill('color-burn', 'rgb(200,200,200)', -F * 0.6);
    // Shadows: lift (screen) or deepen (multiply) the dark tones more than the light ones.
    if (S > 0) screenFill('screen', 'rgb(60,62,72)', S);
    if (S < 0) screenFill('multiply', 'rgb(120,120,128)', -S * 0.8);
    // Highlights: brighten (color-dodge) or pull down (darken) the light tones.
    if (H > 0) screenFill('color-dodge', 'rgb(70,70,70)', H);
    if (H < 0) screenFill('darken', 'rgb(150,150,155)', -H);
  }

  function outline(o) {
    polyPath(o.shape);
    (o.areas || []).forEach(function (area) {
      ctx.moveTo(area[0][0], area[0][1]);
      area.slice(1).forEach(function (p) { ctx.lineTo(p[0], p[1]); });
      ctx.closePath();
    });
  }
  function drawObjects(t, objs) {
    objs.forEach(function (o) {
      var pulseVisible = !isSeen(o.id);
      if (pulseVisible && showOutlines && highlight !== o.id) {
        ctx.save();
        outline(o);
        ctx.lineWidth = 1.4 / cam.zoom;
        ctx.setLineDash([6 / cam.zoom, 5 / cam.zoom]);
        ctx.strokeStyle = 'rgba(235,240,255,0.55)';
        ctx.stroke();
        ctx.restore();
      }
      if (pulseVisible && highlight === o.id && (showOutlines || highlightFromKeys)) {
        ctx.save();
        outline(o);
        ctx.fillStyle = 'rgba(255,240,200,0.10)';
        ctx.fill();
        ctx.lineWidth = 2.5 / cam.zoom;
        ctx.strokeStyle = 'rgba(255,236,190,0.9)';
        ctx.shadowColor = 'rgba(255,220,150,0.9)';
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
      }
      if (pulseVisible) {
        // Pulse marker (small pulsing ring): reads as a UI marker, not as a light source in the scene.
        // Sized in screen pixels (u = one CSS px in image units) so it stays tappable-looking
        // however small the diorama is drawn; larger and stronger on touch screens.
        var pulse = reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t / 600);
        var u = 1 / scale();
        var R = coarse ? 7.5 : 6, grow = coarse ? 3 : 2.5;
        if (o.highContrastMarker) { R += 3; grow += 1; }
        // A labelled badge supplies its own centre. Keep the discovery ring outside it.
        if (o.markerRadius) R = o.markerRadius / u + 3;
        var x = o.dot[0], y = o.dot[1];
        ctx.save();
        // Keep a dark edge on both sides of the ring, even at minimum pulse.
        var edge = 'rgba(7,17,32,0.82)';
        var ringWidth = coarse ? 2 : 1.6;
        ctx.beginPath(); ctx.arc(x, y, (R + pulse * grow) * u, 0, Math.PI * 2);
        if (o.highContrastMarker) {
          ctx.fillStyle = 'rgba(5,20,32,.78)';
          ctx.fill();
          ringWidth += .6;
        }
        ctx.lineWidth = (ringWidth + 2.6) * u;
        ctx.strokeStyle = edge;
        ctx.stroke();
        ctx.lineWidth = ringWidth * u;
        ctx.strokeStyle = 'rgba(245,248,255,' + (0.82 + 0.18 * pulse) + ')';
        ctx.stroke();
        // expanding ripple on touch screens, fading as it grows
        if (coarse && !reduceMotion) {
          var ph = (t / 1600) % 1;
          ctx.shadowBlur = 0;
          ctx.lineWidth = 1.6 * u;
          ctx.strokeStyle = 'rgba(245,248,255,' + (0.5 * (1 - ph)) + ')';
          ctx.beginPath(); ctx.arc(x, y, (R + 1 + ph * 8) * u, 0, Math.PI * 2); ctx.stroke();
        }
        if (o.markerRadius) { ctx.restore(); return; }
        // centre dot
        ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.arc(x, y, (coarse ? 2.2 : 1.8) * u, 0, Math.PI * 2);
        ctx.strokeStyle = edge;
        ctx.lineWidth = 2.4 * u;
        ctx.stroke();
        ctx.fillStyle = '#f5f8ff';
        ctx.fill();
        ctx.restore();
      }
    });
  }

  // The scenery is fixed to the viewport. Only the feathered diorama follows the camera.
  var BG = level.view.backgroundRGB || '9,11,22';
  var scenery = images.scenery && images.scenery.naturalWidth ? images.scenery : null;
  function featherEdges() {
    ctx.save();
    if (scenery) ctx.globalCompositeOperation = 'destination-out';
    var W = level.view.imageSize[0], H = level.view.imageSize[1], f = Math.min(W, H) * 0.16;
    var sides = [[0, 0, f, 0, 0, 0, f, H], [W, 0, W - f, 0, W - f, 0, f, H], [0, 0, 0, f, 0, 0, W, f], [0, H, 0, H - f, 0, H - f, W, f]];
    sides.forEach(function (s) {
      var g = ctx.createLinearGradient(s[0], s[1], s[2], s[3]);
      g.addColorStop(0, 'rgba(' + BG + ',1)');
      g.addColorStop(1, 'rgba(' + BG + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(s[4], s[5], s[6], s[7]);
    });
    // Mask the whole viewport outside the plate, even on very tall screens.
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.resetTransform();
    var width = canvas.width, height = canvas.height;
    ctx.rect(0, 0, width, height);
    ctx.fillStyle = 'rgb(' + BG + ')';
    ctx.fill('evenodd');
    if (scenery) {
      var w = scenery.naturalWidth, h = scenery.naturalHeight;
      var cover = Math.max(width / w, height / h);
      // Keep one detailed edge in portrait instead of cropping to empty central sky.
      var anchor = width < height ? level.view.sceneryAnchor : 0.5;
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = 'rgba(' + BG + ',0.24)';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(scenery, (width - w * cover) * anchor, (height - h * cover) / 2, w * cover, h * cover);
    }
    ctx.restore();
  }

  function drawPlate(img, alpha) {
    if (!img) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, 0, 0);
    ctx.globalAlpha = 1;
  }

  function frame(t) {
    var st = getState();
    if (st.view && st.view.period !== tunePeriod) selectTune(st.view.period); // each period has its own look
    var s = scale();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = 'rgb(' + BG + ')';
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (vcx() - cam.cx * s), dpr * (vcy() - cam.cy * s));
    updateLook(t);
    ctx.transform(1, 0, tilt.kx, 1 + tilt.ky, -tilt.kx * tiltYc, -tilt.ky * tiltYc);

    if (effects.background) {
      ctx.save();
      effects.background(ctx, t, st, fx);
      ctx.restore();
    }
    var k = Math.min(1, (t - fadeStart) / FADE);
    if (prevPlate && k < 1) drawPlate(prevPlate, 1);
    drawPlate(plate, prevPlate && k < 1 ? k : 1);
    if (k >= 1) prevPlate = null;

    if (effects.draw) effects.draw(ctx, t, st, fx);
    grade(st);
    if (!effects.background) featherEdges();
    objectSharpness(st);
    // Depth of field after the edge feather (blurs it a little more), before the UI markers (stay sharp).
    if (!focusBlur(st)) tiltShift();
    overlays();
    vignette();
    grain();
    drawObjects(t, st.objects || []);
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);

  return {
    setSources: function (stateFn, seenFn) { getState = stateFn; isSeen = seenFn; },
    setView: function (view, instant) {
      // A portrait overview and landscape rooms have different native bounds.
      var bounds = view.crop || level.view.crop;
      if (bounds !== crop) {
        crop = bounds;
        tiltYc = crop[1] + crop[3] / 2;
        cam = { zoom: 1, cx: crop[0] + crop[2] / 2, cy: tiltYc };
        instant = true;
      }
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
    getTune: function () { return tuneAll; },
    setTune: function (t) { tuneAll = t || {}; selectTune(tunePeriod); },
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
  function contains(poly) {
    var inside = false;
    for (var a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      var xa = poly[a][0], ya = poly[a][1], xb = poly[b][0], yb = poly[b][1];
      if ((ya > pt[1]) !== (yb > pt[1]) && pt[0] < (xb - xa) * (pt[1] - ya) / (yb - ya) + xa) inside = !inside;
    }
    return inside;
  }
  for (var i = 0; i < objects.length; i++) {
    var o = objects[i];
    if (contains(o.shape) || (o.areas && o.areas.some(contains))) return o;
  }
  return null;
};
