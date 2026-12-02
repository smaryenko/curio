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
      sway: 4 + Math.random() * 8, swayRate: 2 + Math.random() * 2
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

  function drawLight(ctx, st) {
    var past = st.view.period === 'past';
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    var g = ctx.createRadialGradient(700, 200, 50, 640, 420, 700);
    g.addColorStop(0, past ? 'rgba(255,190,120,0.55)' : 'rgba(150,180,255,0.6)');
    g.addColorStop(1, past ? 'rgba(120,70,40,0.3)' : 'rgba(20,30,80,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, level.view.imageSize[0], level.view.imageSize[1]);
    ctx.restore();
  }

  function drawPetals(ctx, t, windy, reduceMotion) {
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
    var amp = reduceMotion ? 0.04 : (windy ? 0.5 : 0.07);
    var n = Math.sin(t / 210) * 0.5 + Math.sin(t / 83 + 1.3) * 0.3 + Math.sin(t / 29 + 0.4) * 0.2;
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
      ctx.globalCompositeOperation = 'destination-out';
      ctx.filter = 'blur(' + (2.5 * z).toFixed(1) + 'px)';
      ctx.fillStyle = 'rgba(0,0,0,.9)'; // a faint warmth may still reach the eave
      poly(roof);
      ctx.fill();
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
    },
    draw: function (ctx, t, st, fx) {
      drawLight(ctx, st);
      drawPetals(ctx, t, st.view.airflow, fx.reduceMotion);
      drawFlame(ctx, t, st, fx);
    }
  };
})();
