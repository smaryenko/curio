/* Pointer Events: tap vs drag, pinch-zoom, pan, wheel, keyboard zoom. */
window.LM = window.LM || {};

LM.attachInput = function (canvas, renderer, handlers) {
  var pts = new Map();
  var gesture = null; // { start, sx, sy, moved, multi }
  var pinch = null;
  var TAP_SLOP = 10, TAP_MS = 600;

  function local(e) {
    var r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  function pinchInfo() {
    var a = Array.from(pts.values());
    return { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]),
             m: [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2] };
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    var p = local(e);
    pts.set(e.pointerId, p);
    if (pts.size === 1) gesture = { start: performance.now(), sx: p[0], sy: p[1], lx: p[0], ly: p[1], moved: false, multi: false };
    if (pts.size === 2) { gesture.multi = true; pinch = pinchInfo(); }
  });

  canvas.addEventListener('pointermove', function (e) {
    var p = local(e);
    if (!pts.has(e.pointerId)) {
      if (e.pointerType === 'mouse') handlers.onHover(renderer.toImage(p[0], p[1]));
      return;
    }
    pts.set(e.pointerId, p);
    if (pts.size >= 2 && pinch) {
      var n = pinchInfo();
      renderer.zoomAt(n.m[0], n.m[1], n.d / Math.max(1, pinch.d));
      renderer.panBy(n.m[0] - pinch.m[0], n.m[1] - pinch.m[1]);
      pinch = n;
      return;
    }
    if (!gesture) return;
    if (Math.hypot(p[0] - gesture.sx, p[1] - gesture.sy) > TAP_SLOP) gesture.moved = true;
    if (gesture.moved && !gesture.multi) {
      renderer.panBy(p[0] - gesture.lx, p[1] - gesture.ly);
      canvas.style.cursor = 'grabbing';
    }
    gesture.lx = p[0]; gesture.ly = p[1];
  });

  function end(e) {
    if (!pts.has(e.pointerId)) return;
    var p = local(e);
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size === 0 && gesture) {
      var tap = e.type === 'pointerup' && !gesture.moved && !gesture.multi && performance.now() - gesture.start < TAP_MS;
      gesture = null;
      canvas.style.cursor = '';
      if (tap) handlers.onTap(renderer.toImage(p[0], p[1]));
    }
  }
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !pts.size) handlers.onHover(null); });

  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    var p = local(e);
    renderer.zoomAt(p[0], p[1], Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });

  // Cancel the browser's synthetic click after a touch: otherwise it lands on the sheet
  // or scrim that the tap just opened and closes it immediately ("blink" on mobile).
  canvas.addEventListener('touchend', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });

  // Stop Safari's native page pinch on the canvas.
  canvas.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  return {
    zoomCenter: function (f) {
      var r = canvas.getBoundingClientRect();
      renderer.zoomAt(r.width / 2, r.height / 2, f);
    }
  };
};
