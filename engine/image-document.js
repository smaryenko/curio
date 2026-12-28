/* Image coordinates are percentages. Pan by native scrolling, pinch around the
 * midpoint of the two pointers. Wheel and keyboard controls work without gestures. */
LM.imageDocument = function (doc) {
  const el = LM.ui.el;
  const root = el('div', {class:'diagram'});
  const viewport = el('div', {class:'diagram-window', tabindex:'0', 'aria-label':doc.alt});
  const page = el('div', {class:'diagram-page'});
  page.appendChild(el('img', {src:doc.src, alt:doc.alt, draggable:'false'}));
  doc.labels.forEach(([x,y,text]) => {
    const label = el('span', null, text);
    label.style.left = x + '%';
    label.style.top = y + '%';
    page.appendChild(label);
  });
  viewport.appendChild(page);
  root.appendChild(viewport);
  let zoom = 1;
  function scale(next, x, y) {
    next = Math.max(1, Math.min(5, next));
    const ratio = next / zoom;
    zoom = next;
    page.style.width = zoom * 100 + '%';
    viewport.scrollLeft = (viewport.scrollLeft + x) * ratio - x;
    viewport.scrollTop = (viewport.scrollTop + y) * ratio - y;
  }
  viewport.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = viewport.getBoundingClientRect();
    scale(zoom * Math.exp(-e.deltaY * .002), e.clientX-rect.left, e.clientY-rect.top);
  }, {passive:false});
  viewport.onkeydown = e => {
    if (!['+', '=', '-', '0'].includes(e.key)) return;
    e.preventDefault();
    scale(e.key === '0' ? 1 : zoom * (e.key === '-' ? 1/1.5 : 1.5),
      viewport.clientWidth/2, viewport.clientHeight/2);
  };
  const points = new Map();
  function gesture() {
    const [a,b=a] = points.values();
    return {x:(a.clientX+b.clientX)/2, y:(a.clientY+b.clientY)/2,
      distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
  }
  viewport.onpointerdown = e => {
    viewport.setPointerCapture(e.pointerId);
    points.set(e.pointerId,e);
  };
  viewport.onlostpointercapture = e => points.delete(e.pointerId);
  viewport.onpointermove = e => {
    if (!points.has(e.pointerId)) return;
    const before = gesture();
    points.set(e.pointerId,e);
    const after = gesture(), bounds = viewport.getBoundingClientRect();
    if (before.distance) scale(zoom*after.distance/before.distance,before.x-bounds.left,before.y-bounds.top);
    viewport.scrollBy(before.x-after.x,before.y-after.y);
  };
  return root;
};
