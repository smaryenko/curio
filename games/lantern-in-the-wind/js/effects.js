/* Level-specific scene effects for The Lantern in the Wind.
 * Called by the shared renderer each frame in image space. Visual only. */
window.LM = window.LM || {};

(function () {
  var level = LM.levels['lantern-in-the-wind'];
  var leaves = [];
  var flame = 0; // smoothed flame intensity 0..1
  var haloLayer = null; // offscreen layer for the roof-masked halo
  var canBlur = null; // ctx.filter support (Chrome, Firefox, Safari 18+)

  // Flattened radial glow on the ground plane.
  function groundGlow(ctx, x, y, r, squash, rgb, a) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, squash);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(0.4, 'rgba(' + rgb + ',' + a * 0.45 + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* Tree sway. The blossom canopy is cut from each plate offline (foliagecut.py) and embedded in
   * js/tree-canopies.js so its pixels can be read on file://. Each frame the canopy is resampled through
   * a smooth displacement field: a lean that grows with height (the trunk stays planted) plus a rustle
   * wave travelling across the canopy, so clumps move slightly out of step like real blossom.
   * A painted patch (fill) under it covers what the blossoms uncover. Only plates listed here sway. */
  var SWAY = {
    presentOpen:   { fill: 'treeFillPresentOpen',   at: [880, 175], top: 190 },
    presentClosed: { fill: 'treeFillPresentClosed', at: [880, 175], top: 190 },
    past:          { fill: 'treeFillPast',          at: [905, 190], top: 205 },
    pastClosed:    { fill: 'treeFillPastClosed',    at: [895, 190], top: 205 }
  };
  var TREE_BASE_Y = 400;   // trunk base in image px: zero motion here
  var swayPlate = null, swayPrev = null, swayFade = 0, SWAY_FADE = 650; // matches the plate cross-fade
  var canopies = {};       // plate -> { w, h, src, out, canvas } once decoded

  function canopyFor(plate) {
    var c = canopies[plate];
    if (c) return c.ready ? c : null;
    var url = LM.treeCanopies && LM.treeCanopies[plate];
    if (!url) return null;
    c = canopies[plate] = { ready: false };
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = img.width; cv.height = img.height;
      var g = cv.getContext('2d');
      g.drawImage(img, 0, 0);
      c.w = img.width; c.h = img.height;
      c.src = g.getImageData(0, 0, c.w, c.h).data; // data URL: not tainted on file://
      c.out = g.createImageData(c.w, c.h);
      c.canvas = cv; c.ctx = g;
      c.sprites = petalSprites(img, c);
      c.ready = true;
    };
    img.src = url;
    return null;
  }

  // Wind response in image px. lean: offset of the canopy top (negative = towards the lantern, left).
  // rustle: amplitude of the travelling wave.
  function treeWind(t, windy, reduceMotion) {
    var m = reduceMotion ? 0.3 : 1;
    var calm = Math.sin(t / 2300) * 0.9 + Math.sin(t / 1370 + 1.1) * 0.5;
    // Still air: a slow, visible breathing sway, clearly weaker than the gusts.
    if (!windy) return { lean: 0.9 * calm * m, rustle: 0.45 * m, speed: 0.6 };
    // Gusts arrive irregularly (incommensurate periods), lean the tree, then let it spring back.
    var g = Math.min(1, Math.max(0, Math.sin(t / 3100) * 0.6 + Math.sin(t / 1900 + 2.0) * 0.4 + Math.sin(t / 5300 + 0.7) * 0.3));
    return { lean: 0.5 * (calm * 0.7 - (0.6 + 2.2 * g)) * m, rustle: 0.5 * (0.7 + 1.5 * g) * m, speed: 1 + 0.8 * g };
  }

  var rustlePhase = 0, lastT = 0;
  function warpCanopy(c, cfg, w, amt) {
    var W = c.w, H = c.h, src = c.src, out = c.out.data;
    var ox = cfg.at[0], oy = cfg.at[1], span = TREE_BASE_Y - cfg.top;
    // Parallax: the canopy rides on the same height map as the scene under it.
    var PD = LM.parallaxData, ph = par.h, pox = par.off[0], poy = par.off[1];
    var pW = PD ? PD.box[2] : 0, pdx = PD ? ox - PD.box[0] : 0, pdy = PD ? oy - PD.box[1] : 0;
    // Rustle = two travelling waves (~70 and ~55 px wavelengths). sin(ax + by + p) is split with the
    // angle-addition rule so each frame only needs per-column and per-row sines.
    var a1 = 0.09, b1 = 0.05, a2 = 0.11, b2 = -0.07;
    var p1 = rustlePhase, p2 = rustlePhase * 1.37 + 1.7;
    var sx1 = new Float32Array(W), cx1 = new Float32Array(W), sx2 = new Float32Array(W), cx2 = new Float32Array(W);
    for (var x = 0; x < W; x++) {
      var px = ox + x;
      sx1[x] = Math.sin(a1 * px + p1); cx1[x] = Math.cos(a1 * px + p1);
      sx2[x] = Math.sin(a2 * px + p2); cx2[x] = Math.cos(a2 * px + p2);
    }
    for (var y = 0; y < H; y++) {
      var py = oy + y;
      var h = Math.min(1, Math.max(0, (TREE_BASE_Y - py) / span));
      var lean = w.lean * h * amt;
      var ra = w.rustle * Math.sqrt(h) * amt;
      var sy1 = Math.sin(b1 * py), cy1 = Math.cos(b1 * py), sy2 = Math.sin(b2 * py), cy2 = Math.cos(b2 * py);
      var row = y * W * 4;
      for (x = 0; x < W; x++) {
        var r = ra * (0.6 * (sx1[x] * cy1 + cx1[x] * sy1) + 0.4 * (sx2[x] * cy2 + cx2[x] * sy2));
        var hp = ph ? ph[(y + pdy) * pW + x + pdx] : 0;
        // Inverse mapping: sample where this pixel came from (bilinear).
        var fx = x - lean - r - pox * hp, fy = y - r * 0.35 - poy * hp;
        var i = row + x * 4;
        var x0 = fx | 0, y0 = fy | 0;
        if (fx < 0 || fy < 0 || x0 >= W - 1 || y0 >= H - 1) { out[i + 3] = 0; continue; }
        var tx = fx - x0, ty = fy - y0;
        var j = (y0 * W + x0) * 4, jr = j + 4, jd = j + W * 4, jdr = jd + 4;
        var w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
        // Weight colour by alpha so transparent pixels do not bleed dark colour into the edge.
        var a00 = src[j + 3] * w00, a10 = src[jr + 3] * w10, a01 = src[jd + 3] * w01, a11 = src[jdr + 3] * w11;
        var A = a00 + a10 + a01 + a11;
        if (A < 0.5) { out[i + 3] = 0; continue; }
        out[i] = (src[j] * a00 + src[jr] * a10 + src[jd] * a01 + src[jdr] * a11) / A;
        out[i + 1] = (src[j + 1] * a00 + src[jr + 1] * a10 + src[jd + 1] * a01 + src[jdr + 1] * a11) / A;
        out[i + 2] = (src[j + 2] * a00 + src[jr + 2] * a10 + src[jd + 2] * a01 + src[jdr + 2] * a11) / A;
        out[i + 3] = A;
      }
    }
    c.ctx.putImageData(c.out, 0, 0);
  }

  function drawTreeLayer(ctx, plate, images, w, amt, alpha) {
    var cfg = SWAY[plate], fill = cfg && images[cfg.fill], c = cfg && canopyFor(plate);
    if (!c || !fill || !fill.width || alpha <= 0) return;
    warpCanopy(c, cfg, w, amt);
    ctx.save();
    ctx.globalAlpha = alpha;
    // The parallax layer already carries the fill (warped with the scene); draw it here only without it.
    if (!(par.plates[plate] && par.plates[plate].ready && par.h)) ctx.drawImage(fill, cfg.at[0], cfg.at[1]);
    ctx.drawImage(c.canvas, cfg.at[0], cfg.at[1]);
    ctx.restore();
  }

  function drawTree(ctx, t, st, fx) {
    var w = treeWind(t, st.view.airflow, fx.reduceMotion);
    var dt = Math.min(100, Math.max(0, t - lastT)); lastT = t;
    rustlePhase += dt / 1000 * 2.4 * w.speed; // phase speed varies with gusts without jumping
    var k = Math.min(1, (t - swayFade) / SWAY_FADE);
    if (swayPrev && k < 1) drawTreeLayer(ctx, swayPrev, fx.images, w, 1 - k, 1 - k);
    drawTreeLayer(ctx, swayPlate, fx.images, w, k, k);
  }

  /* Parallax. A slow idle camera sway: standing objects (shrine, wall, gate, tree, fence, lantern, notice
   * board) shift in proportion to their height above their own ground line, so they stay planted while
   * their tops move against the ground and the backdrop. Height map + plate crops (with the tree fill
   * already composited) are embedded in js/parallax-data.js; the warp is smooth, so silhouettes stretch by
   * a pixel or two rather than tearing. Off under reduced motion; damped when zoomed in. */
  var PAR_AMP = 4; // image px of shift at height = ref (about the top of the shrine)
  var par = { plates: {}, off: [0, 0] };
  function parReady() {
    var D = LM.parallaxData;
    if (!D) return false;
    if (!par.started) {
      par.started = true;
      loadGrey(D.height, function (d) {
        var n = d.length / 4, hgt = new Float32Array(n);
        for (var i = 0; i < n; i++) hgt[i] = d[i * 4] / 255 * D.heightScale;
        loadGrey(D.sway, function (q) {
          // sway: R weight, G kind*60 (1 fern, 2 moss, 3 streamer), B clump phase
          var sw = new Float32Array(n), kind = new Uint8Array(n), phase = new Uint8Array(n), gate = new Float32Array(n), idx = [];
          var W = D.box[2];
          for (var i = 0; i < n; i++) {
            sw[i] = q[i * 4] / 255; kind[i] = Math.round(q[i * 4 + 1] / 60); phase[i] = q[i * 4 + 2];
            if (kind[i] === 1) { // ferns near the gate passage catch the draught
              var gx = D.box[0] + i % W - 790, gy = D.box[1] + ((i / W) | 0) - 400;
              gate[i] = Math.exp(-(gx * gx + gy * gy) / (2 * 85 * 85));
            }
            if (d[i * 4] > 0 || q[i * 4] > 0) idx.push(i);
          }
          par.sw = sw; par.kind = kind; par.phase = phase; par.gate = gate;
          par.idx = new Int32Array(idx);
          par.h = hgt; // last: marks the data ready
        });
      });
    }
    return !!par.h;
  }
  function parPlate(plate) {
    var D = LM.parallaxData;
    if (!parReady() || !D.plates[plate]) return null;
    var p = par.plates[plate];
    if (!p) {
      p = par.plates[plate] = { ready: false };
      loadGrey(D.plates[plate], function (d, cv, g) {
        p.src = d; p.canvas = cv; p.ctx = g; p.out = g.createImageData(cv.width, cv.height); p.ready = true;
      });
    }
    return p.ready ? p : null;
  }
  // Standing objects follow the renderer's camera look (pointer, device tilt or idle drift, -1..1),
  // the same look that tilts the whole board, so everything moves as one model.
  function parOffset(t, fx) {
    var L = fx.look ? fx.look() : [0, 0];
    return [PAR_AMP * L[0], PAR_AMP * 0.45 * L[1]];
  }
  // Shift of the scene at an image point (for layers drawn on top: tree canopy, lantern light).
  function parAt(x, y) {
    var D = LM.parallaxData;
    if (!par.h) return [0, 0];
    var lx = Math.round(x - D.box[0]), ly = Math.round(y - D.box[1]);
    if (lx < 0 || ly < 0 || lx >= D.box[2] || ly >= D.box[3]) return [0, 0];
    var hh = par.h[ly * D.box[2] + lx];
    return [par.off[0] * hh, par.off[1] * hh];
  }
  /* Scene warp = parallax (height map) + things that move by themselves (sway map):
   *  ferns    bend from their base, each clump on its own rhythm; near the gate they lean with the draught;
   *  moss     a tiny travelling shimmer (well under a pixel);
   *  streamer the shrine's paper streamers swing a little from the eave (calm air: barely).
   * Per-frame trig is tabulated (per clump phase, per row/column) so the pixel loop has no Math.sin. */
  var fernTab = new Float32Array(256), fernTabY = new Float32Array(256), strTab = new Float32Array(256);
  var mossSX = null, mossCX = null, mossSY = null, mossCY = null, warpCost = 0, warpSkip = false;
  function drawParallax(ctx, plate, alpha, t, st, reduceMotion) {
    var p = parPlate(plate);
    if (!p || alpha <= 0) return false;
    var D = LM.parallaxData, W = D.box[2], H = D.box[3];
    var ox = par.off[0], oy = par.off[1];
    var m = reduceMotion ? 0.3 : 1, s = t / 1000;
    // Slow devices: re-warp every other frame (motion is slow, so this is not visible).
    warpSkip = warpCost > 9 ? !warpSkip : false;
    if (!warpSkip || p.lastT === undefined) {
      var t0 = performance.now();
      p.lastT = t;
      var windy = st.view.airflow;
      var g = windy ? Math.min(1, Math.max(0, Math.sin(t / 3100) * 0.6 + Math.sin(t / 1900 + 2.0) * 0.4 + Math.sin(t / 5300 + 0.7) * 0.3)) : 0;
      for (var k = 0; k < 256; k++) {
        var a = k / 256 * 6.2832;
        fernTab[k] = m * (1.6 * Math.sin(s * 0.9 + a) + 0.65 * Math.sin(s * 2.3 + a * 2.7));
        fernTabY[k] = m * 0.5 * Math.sin(s * 1.3 + a * 1.9);
        strTab[k] = m * (2.0 * Math.sin(s * 1.35 + a) + 0.6 * Math.sin(s * 3.1 + a * 1.7));
      }
      var gust = -(0.8 + 2.4 * g) * m; // towards the lantern
      if (!mossSX) { mossSX = new Float32Array(W); mossCX = new Float32Array(W); mossSY = new Float32Array(H); mossCY = new Float32Array(H); }
      for (var x = 0; x < W; x++) { var ax = 0.21 * (D.box[0] + x) + 2.0 * s; mossSX[x] = Math.sin(ax); mossCX[x] = Math.cos(ax); }
      for (var y = 0; y < H; y++) { var ay = 0.15 * (D.box[1] + y); mossSY[y] = Math.sin(ay); mossCY[y] = Math.cos(ay); }
      var mossA = 0.6 * m;
      var src = p.src, out = p.out.data, hgt = par.h, idx = par.idx;
      var sw = par.sw, kind = par.kind, phase = par.phase, gate = par.gate;
      for (var n = 0; n < idx.length; n++) {
        var i = idx[n], hh = hgt[i];
        x = i % W; y = (i / W) | 0;
        var dx = ox * hh, dy = oy * hh, wv = sw[i];
        if (wv > 0) {
          var kd = kind[i];
          if (kd === 1) { dx += wv * (fernTab[phase[i]] + gust * gate[i]); dy += wv * fernTabY[phase[i]]; }
          else if (kd === 2) { var sn = mossSX[x] * mossCY[y] + mossCX[x] * mossSY[y]; dx += wv * mossA * sn; dy += wv * mossA * 0.5 * sn; }
          else if (kd === 3) dx += wv * strTab[phase[i]];
        }
        var fx = x - dx, fy = y - dy, x0 = fx | 0, y0 = fy | 0, o = i * 4;
        if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) { out[o + 3] = 0; continue; }
        var tx = fx - x0, ty = fy - y0, j = (y0 * W + x0) * 4, jd = j + W * 4;
        var w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
        out[o] = src[j] * w00 + src[j + 4] * w10 + src[jd] * w01 + src[jd + 4] * w11;
        out[o + 1] = src[j + 1] * w00 + src[j + 5] * w10 + src[jd + 1] * w01 + src[jd + 5] * w11;
        out[o + 2] = src[j + 2] * w00 + src[j + 6] * w10 + src[jd + 2] * w01 + src[jd + 6] * w11;
        out[o + 3] = 255;
      }
      p.ctx.putImageData(p.out, 0, 0);
      warpCost = warpCost * 0.9 + (performance.now() - t0) * 0.1;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(p.canvas, D.box[0], D.box[1]);
    ctx.restore();
    return true;
  }

  /* Ground mist: a soft tileable texture (assets/mist.png) drifting very slowly across the garden floor,
   * kept to the diorama surface and strongest towards the front. Very faint by design. */
  var MIST_FLOOR = [[150, 470], [640, 190], [1125, 470], [640, 760]]; // the base's top surface
  var mistLayer = null;
  function drawMist(ctx, t, st, fx) {
    var img = fx.images.mist;
    if (!img || !img.width) return;
    var past = st.view.period === 'past';
    var drift = fx.reduceMotion ? 0 : t / 1000 * 3.2; // image px per second
    var W = level.view.imageSize[0], H = level.view.imageSize[1];
    if (!mistLayer) { mistLayer = document.createElement('canvas'); mistLayer.width = W / 2; mistLayer.height = H / 2; }
    var g = mistLayer.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W / 2, H / 2);
    // Two layers drifting at different speeds and scales, squashed for the ground plane.
    g.setTransform(0.5, 0, 0, 0.5, 0, 0);
    [[1.6, 0.55, 1, 0.65], [2.4, 0.5, -0.6, 0.45]].forEach(function (L) {
      var sw = img.width * L[0], sh = img.height * L[0] * L[1];
      var x = ((drift * L[2]) % sw + sw) % sw - sw;
      g.globalAlpha = L[3];
      for (var xx = x; xx < W; xx += sw) for (var yy = 120; yy < H; yy += sh) g.drawImage(img, xx, yy, sw, sh);
    });
    // Moonlit tint (warmer in the Past's evening light).
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = past ? 'rgb(235,215,200)' : 'rgb(185,200,235)';
    g.fillRect(0, 0, W / 2, H / 2);
    g.setTransform(0.5, 0, 0, 0.5, 0, 0);
    // Keep it on the floor, fading towards the edges and the far side.
    g.globalCompositeOperation = 'destination-in';
    var grad = g.createLinearGradient(0, 180, 0, 760);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.45, 'rgba(0,0,0,0.6)');
    grad.addColorStop(0.8, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0.4)');
    g.fillStyle = grad;
    g.beginPath();
    MIST_FLOOR.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
    g.closePath();
    if (canBlur !== false && typeof g.filter === 'string') g.filter = 'blur(14px)';
    g.fill();
    g.filter = 'none';
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = past ? 0.4 : 0.5;
    ctx.drawImage(mistLayer, 0, 0, W, H);
    ctx.restore();
  }

  /* Petal sprites: petal-shaped crops of the real blossom texture from this plate's canopy, so falling
   * petals carry the same colour, lighting and grain as the tree. */
  function petalSprites(img, c) {
    var picks = [], W = c.w, H = c.h, src = c.src;
    // Deterministic scan for solid, bright blossom spots, spread over the canopy.
    for (var y = 8; y < H - 8 && picks.length < 8; y += 23) {
      for (var x = 8 + (y % 17); x < W - 8 && picks.length < 8; x += 37) {
        var ok = true, lum = 0;
        for (var dy = -3; dy <= 3 && ok; dy += 3) for (var dx = -3; dx <= 3; dx += 3) {
          var i = ((y + dy) * W + x + dx) * 4;
          if (src[i + 3] < 250) { ok = false; break; }
          lum += src[i] + src[i + 1];
        }
        if (ok && lum > 9 * 260) picks.push([x, y]);
      }
    }
    return picks.map(function (p) {
      var S = 24, cv = document.createElement('canvas');
      cv.width = cv.height = S;
      var g = cv.getContext('2d');
      g.translate(S / 2, S / 2);
      petalPath(g, S * 0.45);
      g.clip();
      g.drawImage(img, p[0] - 5, p[1] - 5, 10, 10, -S / 2, -S / 2, S, S);
      return cv;
    });
  }

  /* Pond ripples. The water area of each plate is embedded in js/pond-data.js (pixel access on file://).
   * The painted rings spread outward (radial displacement travelling out from each ring centre, squashed
   * for the viewing angle) and the rest of the surface shimmers gently. The pond is calm in every period:
   * its stillness is itself a clue, so wind never reaches it. */
  var POND_RINGS = [[337, 472], [535, 575]];
  var pond = { plates: {} };
  function loadGrey(url, cb) {
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = img.width; cv.height = img.height;
      var g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      cb(g.getImageData(0, 0, img.width, img.height).data, cv, g);
    };
    img.src = url;
  }
  function pondFor(plate) {
    var D = LM.pondData;
    if (!D || !D.plates[plate]) return null;
    if (!pond.started) {
      pond.started = true;
      loadGrey(D.matte, function (d) { pond.matte = d; });
      loadGrey(D.weight, function (d) {
        // Pixel list: only water pixels are touched each frame.
        var W = D.box[2], idx = [];
        for (var i = 0; i < d.length / 4; i++) if (d[i * 4] > 0) idx.push(i);
        pond.weight = d; pond.idx = new Int32Array(idx); pond.W = W;
      });
    }
    var p = pond.plates[plate];
    if (!p) {
      p = pond.plates[plate] = { ready: false };
      loadGrey(D.plates[plate], function (d, cv, g) {
        p.src = d; p.canvas = cv; p.ctx = g; p.out = g.createImageData(cv.width, cv.height); p.ready = true;
      });
    }
    return p.ready && pond.matte && pond.idx ? p : null;
  }

  function drawPond(ctx, t, plate, alpha, reduceMotion) {
    var p = pondFor(plate);
    if (!p || alpha <= 0) return;
    var D = LM.pondData, W = D.box[2], H = D.box[3], ox = D.box[0], oy = D.box[1];
    var src = p.src, out = p.out.data, wt = pond.weight, mt = pond.matte, idx = pond.idx;
    var m = reduceMotion ? 0.3 : 1, s = t / 1000;
    var K = 2 * Math.PI / 9, OM = 2 * Math.PI / 2.6; // ring wavelength 9 px, one ring every 2.6 s
    for (var n = 0; n < idx.length; n++) {
      var i = idx[n], x = i % W, y = (i / W) | 0, px = ox + x, py = oy + y;
      var w = wt[i * 4] / 255 * m;
      var dx = 0.35 * Math.sin(0.21 * px + 0.13 * py + 1.1 * s) * w;
      var dy = 0.25 * Math.sin(0.17 * px - 0.23 * py + 0.9 * s) * w;
      for (var r = 0; r < POND_RINGS.length; r++) {
        var ex = px - POND_RINGS[r][0], ey = (py - POND_RINGS[r][1]) * 1.7;
        var d = Math.sqrt(ex * ex + ey * ey);
        if (d > 70 || d < 0.5) continue;
        var env = d < 8 ? d / 8 : d > 40 ? (70 - d) / 30 : 1;
        var a = 0.9 * env * w * Math.sin(K * d - OM * s + r * 2.1) / d;
        dx += ex * a; dy += ey * a / 1.7;
      }
      var fx = x - dx, fy = y - dy, x0 = fx | 0, y0 = fy | 0, o = i * 4;
      if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) { out[o + 3] = 0; continue; }
      var tx = fx - x0, ty = fy - y0, j = (y0 * W + x0) * 4, jd = j + W * 4;
      var w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
      out[o] = src[j] * w00 + src[j + 4] * w10 + src[jd] * w01 + src[jd + 4] * w11;
      out[o + 1] = src[j + 1] * w00 + src[j + 5] * w10 + src[jd + 1] * w01 + src[jd + 5] * w11;
      out[o + 2] = src[j + 2] * w00 + src[j + 6] * w10 + src[jd + 2] * w01 + src[jd + 6] * w11;
      out[o + 3] = mt[i * 4];
    }
    p.ctx.putImageData(p.out, 0, 0);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(p.canvas, ox, oy);
    ctx.restore();
  }

  var PINKS = [[252, 214, 228], [247, 190, 212], [243, 170, 199], [250, 226, 236], [238, 160, 190]];

  /* A petal travels from the canopy. Windy: carried along the gate channel to the lantern.
   * Calm: drifts almost straight down behind the fence. */
  function spawnPetal(t, windy, initial) {
    var a = level.anchors, src = a.petalSource, to = a.gustTo;
    var p = {
      windy: windy,
      x0: src[0] + (Math.random() - 0.5) * src[2], y0: src[1] + (Math.random() - 0.5) * src[3],
      born: t - (initial ? Math.random() * 4000 : 0),
      life: windy ? 3200 + Math.random() * 1800 : 5200 + Math.random() * 2500,
      size: 4.2 + Math.random() * 3,
      col: PINKS[(Math.random() * PINKS.length) | 0],
      spin: Math.random() * Math.PI * 2, spinRate: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 2.5),
      flip: Math.random() * Math.PI * 2, flipRate: 3 + Math.random() * 4,
      sway: 4 + Math.random() * 8, swayRate: 2 + Math.random() * 2,
      spriteIx: (Math.random() * 8) | 0
    };
    if (windy) {
      p.x1 = to[0] + (Math.random() - 0.5) * 70; p.y1 = to[1] + (Math.random() - 0.5) * 60;
      // control point bends the path along the passage, low over the ground
      p.cx = a.gustFrom[0] + (Math.random() - 0.5) * 40; p.cy = a.gustFrom[1] + 30 + Math.random() * 40;
    } else {
      p.x1 = p.x0 - 10 + (Math.random() - 0.5) * 20; p.y1 = p.y0 + 90 + Math.random() * 60;
      p.cx = (p.x0 + p.x1) / 2; p.cy = (p.y0 + p.y1) / 2;
    }
    return p;
  }

  function petalPath(ctx, s) {
    // Teardrop with a small notch at the outer tip, like a cherry petal.
    ctx.beginPath();
    ctx.moveTo(0, s * 0.95);
    ctx.bezierCurveTo(s * 0.95, s * 0.55, s * 0.8, -s * 0.75, s * 0.22, -s * 0.95);
    ctx.lineTo(0, -s * 0.7);
    ctx.lineTo(-s * 0.22, -s * 0.95);
    ctx.bezierCurveTo(-s * 0.8, -s * 0.75, -s * 0.95, s * 0.55, 0, s * 0.95);
    ctx.closePath();
  }

  /* Scene light. Breathes slowly: thin cloud passing the moon (Present) or the evening light shifting
   * (Past) changes the grade by a few percent, and a very soft cloud shadow drifts across the garden. */
  function drawLight(ctx, st, t, reduceMotion) {
    var past = st.view.period === 'past';
    var W = level.view.imageSize[0], H = level.view.imageSize[1];
    var s = reduceMotion ? 0 : t / 1000;
    // 0..1, slow and irregular (incommensurate periods of ~9-23 s)
    var cloud = 0.5 + 0.3 * Math.sin(s / 3.7) + 0.2 * Math.sin(s / 2.3 + 1.3) * Math.sin(s / 1.45 + 0.4);
    var k = 0.85 + 0.3 * cloud;
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    var g = ctx.createRadialGradient(700, 200, 50, 640, 420, 700);
    g.addColorStop(0, past ? 'rgba(255,' + Math.round(180 + 20 * cloud) + ',120,' + (0.55 * k).toFixed(3) + ')'
                           : 'rgba(150,180,255,' + (0.6 * k).toFixed(3) + ')');
    g.addColorStop(1, past ? 'rgba(120,70,40,0.3)' : 'rgba(20,30,80,' + (0.35 * (1.15 - 0.3 * cloud)).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Cloud shadow: a large soft patch crossing the board about once a minute.
    if (!reduceMotion) {
      var ph = (s / 60) % 1, cx = -300 + ph * (W + 600), cy = 300 + 120 * ph;
      ctx.globalCompositeOperation = 'multiply';
      var cs = ctx.createRadialGradient(cx, cy, 20, cx, cy, 420);
      var a = past ? 0.10 : 0.16;
      cs.addColorStop(0, 'rgba(70,80,120,' + a + ')');
      cs.addColorStop(1, 'rgba(70,80,120,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = cs;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.55); ctx.translate(-cx, -cy);
      ctx.beginPath(); ctx.arc(cx, cy, 420, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPetals(ctx, t, windy, reduceMotion, sprites) {
    var target = windy ? (reduceMotion ? 6 : 18) : (reduceMotion ? 2 : 5);
    // When the wind changes, existing petals finish their path and are replaced by the new kind.
    var current = leaves.filter(function (p) { return p.windy === windy; }).length;
    var first = leaves.length === 0; // first frame: scatter petals along their paths
    while (current++ < target && leaves.length < target * 2) leaves.push(spawnPetal(t, windy, first));
    for (var i = leaves.length - 1; i >= 0; i--) {
      var P = leaves[i], k = (t - P.born) / P.life;
      if (k < 0) continue;
      if (k >= 1) { if (leaves.length > target || P.windy !== windy) leaves.splice(i, 1); else leaves[i] = spawnPetal(t, windy); continue; }
      var e = P.windy ? 1 - Math.pow(1 - k, 1.6) : k; // gusts start fast and settle
      var u = 1 - e;
      var x = u * u * P.x0 + 2 * u * e * P.cx + e * e * P.x1;
      var y = u * u * P.y0 + 2 * u * e * P.cy + e * e * P.y1;
      var sec = (t - P.born) / 1000;
      x += Math.sin(sec * P.swayRate + P.spin) * P.sway * (P.windy ? 0.5 : 1);
      var flip = Math.cos(P.flip + sec * P.flipRate); // -1..1, 3D tumble
      var alpha = Math.min(1, k * 6, (1 - k) * 5);
      var c = P.col, shade = 0.78 + 0.22 * Math.abs(flip);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(P.spin + sec * P.spinRate * (P.windy ? 1 : 0.4));
      ctx.scale(Math.max(0.12, Math.abs(flip)), 1);
      ctx.globalAlpha = alpha * 0.95;
      var spr = sprites && sprites.length ? sprites[P.spriteIx % sprites.length] : null;
      if (spr) {
        // Real blossom texture; the tumble darkens the petal slightly as it turns edge-on.
        ctx.filter = 'none';
        ctx.globalAlpha = alpha * (0.75 + 0.25 * Math.abs(flip));
        ctx.drawImage(spr, -P.size * 1.1, -P.size * 1.1, P.size * 2.2, P.size * 2.2);
        ctx.restore();
        continue;
      }
      var g = ctx.createLinearGradient(0, P.size, 0, -P.size);
      g.addColorStop(0, 'rgb(' + Math.round(c[0] * shade * 0.9) + ',' + Math.round(c[1] * shade * 0.78) + ',' + Math.round(c[2] * shade * 0.85) + ')');
      g.addColorStop(1, 'rgb(' + Math.round(c[0] * shade) + ',' + Math.round(c[1] * shade) + ',' + Math.round(c[2] * shade) + ')');
      ctx.fillStyle = g;
      petalPath(ctx, P.size);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFlame(ctx, t, st, fx) {
    var reduceMotion = fx.reduceMotion;
    var lit = (st.lantern === 'lit' || st.view.lanternSteady) && st.view.lanternUsable;
    var windy = st.view.airflow;
    flame += ((lit ? 1 : 0) - flame) * 0.12;
    if (flame < 0.01) return;
    var A = level.anchors, c = A.lanternFlame, base = A.lanternBase;
    // Flicker: calm = slow gentle breathing; windy = deep, irregular dips.
    // A steady flame still breathes; the light it throws on the stones should be seen to live.
    var amp = reduceMotion ? 0.04 : (windy ? 0.5 : 0.13);
    var n = Math.sin(t / 210) * 0.45 + Math.sin(t / 83 + 1.3) * 0.25 + Math.sin(t / 29 + 0.4) * 0.15 +
            Math.sin(t / 1300 + 2.1) * Math.sin(t / 470) * 0.15;
    var k = flame * (1 - amp * (0.5 + 0.5 * n));

    if (canBlur === null) canBlur = typeof ctx.filter === 'string';
    var W = A.lanternWindows;

    // Blur is in canvas pixels; scale with zoom so the glow keeps its size in the scene.
    var z = fx.scale ? fx.scale() : 1;
    // grow: scale each window about its centre, so a wide blur still has enough light to spread.
    // Builds a path on whichever context is current (the main canvas or the halo layer).
    function poly(pts) {
      ctx.beginPath();
      pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.closePath();
    }
    function fillOpenings(rgb, a, blurImgPx, grow) {
      if (canBlur) ctx.filter = blurImgPx ? 'blur(' + (blurImgPx * z).toFixed(1) + 'px)' : 'none';
      W.forEach(function (w, i) {
        var cx = 0, cy = 0;
        w.forEach(function (p) { cx += p[0] / w.length; cy += p[1] / w.length; });
        var g = grow || 1;
        var pts = w.map(function (p) { return [cx + (p[0] - cx) * g, cy + (p[1] - cy) * g]; });
        ctx.fillStyle = 'rgba(' + rgb + ',' + Math.min(1, a) + ')';
        poly(pts);
        ctx.fill();
      });
      if (canBlur) ctx.filter = 'none';
    }

    ctx.save();

    // 1. Ambient warmth on the surrounding stones (subtle; the shape-following glow does the work).
    ctx.globalCompositeOperation = 'soft-light';
    var amb = ctx.createRadialGradient(c[0], c[1] + 30, 10, c[0], c[1] + 30, 260);
    amb.addColorStop(0, 'rgba(255,160,70,' + 0.7 * k + ')');
    amb.addColorStop(0.5, 'rgba(255,140,60,' + 0.25 * k + ')');
    amb.addColorStop(1, 'rgba(255,130,50,0)');
    ctx.fillStyle = amb;
    ctx.fillRect(c[0] - 270, c[1] - 240, 540, 560);

    ctx.globalCompositeOperation = 'lighter';

    // 2. Light pooled on the ground, thrown forward from each face.
    groundGlow(ctx, base[0], base[1] - 10, 260, 0.42, '255,150,60', 0.24 * k);
    groundGlow(ctx, base[0] + 60, base[1] - 5, 170, 0.40, '255,170,80', 0.2 * k);
    groundGlow(ctx, base[0] - 45, base[1] - 15, 115, 0.40, '255,160,70', 0.13 * k);

    // 3. Halo: the window shapes blurred at growing radii, so the glow follows the openings.
    //    Clipped so it does not paint the underside of the stone roof.
    //    Drawn on a side layer, the roof is erased with a feathered edge, then the layer is added.
    var roof = A.lanternRoof && canBlur && ctx.getTransform ? A.lanternRoof : null;
    var main = ctx;
    if (roof) {
      var cv = ctx.canvas;
      if (!haloLayer) haloLayer = document.createElement('canvas');
      if (haloLayer.width !== cv.width || haloLayer.height !== cv.height) {
        haloLayer.width = cv.width; haloLayer.height = cv.height;
      }
      ctx = haloLayer.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(main.getTransform());
      ctx.globalCompositeOperation = 'lighter';
    }
    if (canBlur) {
      fillOpenings('255,105,35', 0.55 * k, 46, 4.6); // wide atmospheric glow
      fillOpenings('255,135,50', 0.7 * k, 24, 2.8);  // halo
      fillOpenings('255,170,80', 0.85 * k, 10, 1.6); // bloom hugging the openings
    } else {
      ctx.shadowColor = 'rgba(255,150,60,' + 0.9 * k + ')';
      ctx.shadowBlur = 24 * z;
      fillOpenings('255,160,70', 0.5 * k, 0);
      ctx.shadowBlur = 0;
    }
    if (roof) {
      // A wide feather and a partial erase: a hard, full cut-out reads as a dark mask pasted on the
      // glow. Some warmth is allowed to reach the eave and the finial, as real light would.
      ctx.globalCompositeOperation = 'destination-out';
      ctx.filter = 'blur(' + (7 * z).toFixed(1) + 'px)';
      ctx.fillStyle = 'rgba(0,0,0,.72)';
      poly(roof);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.45)'; // the finial above the roof
      ctx.beginPath(); ctx.ellipse(745, 428, 13, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.filter = 'none';
      ctx = main;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(haloLayer, 0, 0);
      ctx.restore();
    }
    ctx.restore();

    // 4. The openings: lit from the flame inside, with a slightly softened edge.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (canBlur) ctx.filter = 'blur(' + (1.6 * z).toFixed(1) + 'px)';
    W.forEach(function (w, i) {
      var wk = k;
      var g = ctx.createRadialGradient(c[0], c[1] + 3, 1, c[0], c[1] + 3, 24);
      g.addColorStop(0, 'rgba(255,236,190,' + wk + ')');
      g.addColorStop(0.45, 'rgba(255,190,100,' + 0.95 * wk + ')');
      g.addColorStop(1, 'rgba(235,115,45,' + 0.85 * wk + ')');
      ctx.fillStyle = g;
      fx.path(w);
      ctx.fill();
    });
    if (canBlur) ctx.filter = 'none';
    ctx.restore();
  }

  level.effects = {
    onView: function (view, instant) {
      if (instant) leaves.length = 0;
      if (view.plate !== swayPlate) {
        swayPrev = instant ? null : swayPlate;
        swayPlate = view.plate;
        swayFade = instant ? -1e9 : performance.now();
      }
    },
    draw: function (ctx, t, st, fx) {
      // Scene layers before the lighting pass so they are graded like the plate.
      var k = Math.min(1, (t - swayFade) / SWAY_FADE);
      par.off = parOffset(t, fx);
      if (swayPrev && k < 1) drawParallax(ctx, swayPrev, 1 - k, t, st, fx.reduceMotion);
      drawParallax(ctx, swayPlate, k, t, st, fx.reduceMotion);
      if (swayPrev && k < 1) drawPond(ctx, t, swayPrev, 1 - k, fx.reduceMotion);
      drawPond(ctx, t, swayPlate, k, fx.reduceMotion);
      drawTree(ctx, t, st, fx);
      var c = canopyFor(swayPlate);
      drawPetals(ctx, t, st.view.airflow, fx.reduceMotion, c && c.sprites); // real texture: grade it too
      drawLight(ctx, st, t, fx.reduceMotion);
      drawMist(ctx, t, st, fx);
      // The light box rides with the lantern's parallax shift.
      var ls = parAt(level.anchors.lanternFlame[0], level.anchors.lanternFlame[1]);
      ctx.save();
      ctx.translate(ls[0], ls[1]);
      drawFlame(ctx, t, st, fx);
      ctx.restore();
    }
  };
})();
