/* Readable in-world documents drawn on real paper art.
 *
 *   LM.docs.render(doc, papers, key) -> HTMLElement
 *
 * doc    : { style, lines:[...] }               a single sheet (note, letter, sign)
 *          { style, pages:[{ title?, lines }] } a bound book with page turns
 * papers : level.papers, keyed by doc.style. Coordinates are in image pixels.
 *   sheet: { type:'sheet', src, size:[w,h], view:[x,y,w,h], text:[x,y,w,h] }
 *   book : { type:'book',  src, size:[w,h], view:[x,y,w,h], single:[x,y,w,h], spine:x,
 *            pages:[[x,w],[x,w]], rule:{ first:y, step:px, count:n } }
 * key    : remembers the open page while the panel re-renders.
 *
 * Text stays live DOM (selectable, screen-reader friendly). Books show a two-page
 * spread when there is room and a single page on narrow screens.
 */
(function () {
  var LM = window.LM = window.LM || {};
  var openPage = {};
  var SPREAD_MIN_PAGE_PX = 170; // below this a page is too narrow to read comfortably

  function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // Make `node` show image region r = [x,y,w,h] at scale s.
  function crop(node, paper, r, s) {
    node.style.width = r[2] * s + 'px';
    node.style.height = r[3] * s + 'px';
    node.style.backgroundImage = 'url("' + paper.src + '")';
    node.style.backgroundSize = paper.size[0] * s + 'px ' + paper.size[1] * s + 'px';
    node.style.backgroundPosition = (-r[0] * s) + 'px ' + (-r[1] * s) + 'px';
  }

  function fill(box, page) {
    box.innerHTML = '';
    if (!page) return;
    if (page.title) box.appendChild(el('p', 'doc-title', page.title));
    (page.lines || []).forEach(function (l) { box.appendChild(el('p', null, l)); });
  }

  // Shrink the font until the text fits; as a last resort the box scrolls.
  function fit(box, fs, min) {
    box.style.fontSize = fs + 'px';
    while (box.scrollHeight > box.clientHeight + 1 && fs > min) {
      fs -= 0.5; box.style.fontSize = fs + 'px';
    }
    box.classList.toggle('overflow', box.scrollHeight > box.clientHeight + 1);
  }

  function observe(root, layout) {
    var lastW = -1;
    function run() {
      var w = root.clientWidth;
      if (w && w !== lastW) { lastW = w; layout(w); }
    }
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        if (!document.contains(root)) { ro.disconnect(); return; }
        run();
      });
      ro.observe(root);
    }
    setTimeout(run, 0);
  }

  /* ---------- single sheet ---------- */
  function renderSheet(doc, paper) {
    var root = el('div', 'paper paper-sheet');
    var view = el('div', 'paper-view');
    var box = el('div', 'paper-text');
    fill(box, { lines: doc.lines });
    view.appendChild(box);
    root.appendChild(view);

    observe(root, function (W) {
      var v = paper.view, t = paper.text;
      var s = Math.min(W / v[2], window.innerHeight * 0.72 / v[3]);
      crop(view, paper, v, s);
      box.style.left = (t[0] - v[0]) * s + 'px';
      box.style.top = (t[1] - v[1]) * s + 'px';
      box.style.width = t[2] * s + 'px';
      box.style.height = t[3] * s + 'px';
      fit(box, Math.max(13, Math.min(18, 26 * s)), 11);
    });
    return root;
  }

  /* ---------- bound book ---------- */
  function renderBook(doc, paper, key) {
    var pages = doc.pages || [];
    var st = openPage[key] || (openPage[key] = { i: 0 });
    var root = el('div', 'paper paper-book');
    root.tabIndex = 0;
    var view = el('div', 'paper-view');
    var nav = el('div', 'book-nav');
    var prev = el('button', 'btn book-prev', LM.t('‹ Previous'));
    var label = el('span', 'book-page');
    var next = el('button', 'btn book-next', LM.t('Next ›'));
    prev.type = next.type = 'button';
    label.setAttribute('aria-live', 'polite');
    nav.appendChild(prev); nav.appendChild(label); nav.appendChild(next);
    // Page dots above the book: show there is more to swipe through.
    var dots = el('div', 'book-dots');
    dots.setAttribute('aria-hidden', 'true');
    root.appendChild(dots); root.appendChild(view); root.appendChild(nav);

    var L = { mode: 'spread', s: 1, per: 2, vr: paper.view, lh: 20, fs: 15 };
    var boxes = [], inflight = null; // the turn currently animating, if any

    function slotRect(j) { return L.mode === 'spread' ? paper.pages[j] : paper.pages[1]; }

    // Text block whose lines sit on the printed rules, positioned relative to `origin`.
    function textBox(j, origin) {
      var r = slotRect(j), s = L.s, rule = paper.rule, k = L.lh / (rule.step * s);
      var box = el('div', 'paper-text ruled');
      var lineTop = (rule.first - origin[1]) * s - L.lh / 2 - 0.35 * L.fs - 1;
      box.style.left = (r[0] - origin[0]) * s + 'px';
      box.style.top = lineTop + 'px';
      box.style.width = r[1] * s + 'px';
      box.style.height = Math.floor(rule.count / k) * L.lh + 'px';
      box.style.lineHeight = L.lh + 'px';
      return box;
    }

    function layout(W) {
      var spreadS = Math.min(W / paper.view[2], window.innerHeight * 0.62 / paper.view[3]);
      L.mode = paper.pages[0][1] * spreadS >= SPREAD_MIN_PAGE_PX ? 'spread' : 'single';
      L.per = L.mode === 'spread' ? 2 : 1;
      L.vr = L.mode === 'spread' ? paper.view : paper.single;
      L.s = Math.min(W / L.vr[2], window.innerHeight * (L.mode === 'spread' ? 0.62 : 0.66) / L.vr[3]);
      var rulePx = paper.rule.step * L.s;
      var k = rulePx >= 16 ? 1 : 2;            // one or two printed rules per line of text
      L.lh = rulePx * k;
      L.fs = Math.max(12, Math.min(17, k === 1 ? L.lh * 0.74 : L.lh * 0.5));
      st.i = Math.max(0, Math.min(st.i - st.i % L.per, (Math.ceil(pages.length / L.per) - 1) * L.per));
      draw();
    }

    // Rebuild the page boxes (only when the layout changes).
    function draw() {
      view.innerHTML = '';
      crop(view, paper, L.vr, L.s);
      boxes = [];
      for (var j = 0; j < L.per; j++) {
        var b = textBox(j, L.vr);
        view.appendChild(b);
        boxes.push(b);
      }
      update();
    }

    function setPage(j, page) { fill(boxes[j], page); fit(boxes[j], L.fs, 10.5); }

    // Refresh text and controls in place (no DOM rebuild, so no jump at the end of a turn).
    function update() {
      for (var j = 0; j < L.per; j++) setPage(j, pages[st.i + j]);
      updateControls();
    }

    // Label, dots and buttons follow the target page at once, even mid-turn.
    function updateControls() {
      var a = st.i + 1, z = Math.min(st.i + L.per, pages.length);
      label.textContent = a === z ? LM.t('Page {a} of {n}', { a: a, n: pages.length }) : LM.t('Pages {a}–{z} of {n}', { a: a, z: z, n: pages.length });
      root.setAttribute('aria-label', (doc.label || LM.t('Book')) + ', ' + label.textContent);
      var steps = Math.ceil(pages.length / L.per), cur = Math.floor(st.i / L.per);
      if (dots.children.length !== steps) {
        dots.innerHTML = '';
        for (var d = 0; d < steps; d++) dots.appendChild(el('span'));
      }
      dots.hidden = steps < 2;
      Array.prototype.forEach.call(dots.children, function (n, k) { n.className = k === cur ? 'on' : ''; });
      root.classList.toggle('single', L.mode === 'single');
      prev.disabled = st.i <= 0;
      next.disabled = st.i + L.per >= pages.length;
    }

    // A face of the turning leaf: paper region + text for one page.
    function face(region, j, page, back) {
      var f = el('div', 'leaf-face' + (back ? ' back' : ''));
      crop(f, paper, region, L.s);
      if (page) {
        var b = textBox(j, region);
        fill(b, page);
        f.appendChild(b);
        // match the size chosen for the page under it
        b.style.fontSize = (boxes[j] ? boxes[j].style.fontSize : L.fs + 'px');
      }
      f.appendChild(el('div', 'leaf-shade'));
      return f;
    }

    function turn(dir) {
      // A new turn never waits: an animating page is snapped to its end first.
      if (inflight) inflight.finish();
      var to = st.i + dir * L.per;
      if (to < 0 || to >= pages.length) return;
      if (reduceMotion() || !view.animate) { st.i = to; update(); return; }

      var from = st.i;
      st.i = to;
      updateControls();
      var v = L.vr, s = L.s, i = from;
      var rightW = v[0] + v[2] - paper.spine;
      var right = [paper.spine, v[1], rightW, v[3]];
      var left = [paper.spine - rightW, v[1], rightW, v[3]];
      var leaf = el('div', 'leaf');
      var frontRegion, front, back, fromDeg, toDeg;

      if (L.mode === 'spread') {
        if (dir > 0) {   // right page lifts and lands on the left
          front = face(right, 1, pages[i + 1]); back = face(left, 0, pages[i + 2], true);
          frontRegion = right; fromDeg = 0; toDeg = -180;
          setPage(1, pages[i + 3]);
        } else {         // left page lifts and lands on the right
          front = face(left, 0, pages[i]); back = face(right, 1, pages[i - 1], true);
          frontRegion = left; fromDeg = 0; toDeg = 180;
          setPage(0, pages[i - 2]);
        }
      } else {
        frontRegion = v;
        if (dir > 0) {   // page flips away to the left, revealing the next one
          front = face(v, 0, pages[i]); back = el('div', 'leaf-face back blank');
          fromDeg = 0; toDeg = -180;
          setPage(0, pages[i + 1]);
        } else {         // previous page flips back in over the current one
          front = face(v, 0, pages[i - 1]); back = el('div', 'leaf-face back blank');
          fromDeg = -180; toDeg = 0;
        }
      }
      leaf.style.left = (frontRegion[0] - v[0]) * s + 'px';
      leaf.style.top = '0px';
      leaf.style.width = frontRegion[2] * s + 'px';
      leaf.style.height = v[3] * s + 'px';
      leaf.style.transformOrigin = (toDeg === 180 ? 'right' : 'left') + ' center';
      leaf.appendChild(front); leaf.appendChild(back);
      leaf.style.transform = 'rotateY(' + fromDeg + 'deg)';
      view.appendChild(leaf);

      var anim = null, done = false;
      function finish() {
        if (done) return;
        done = true;
        if (anim) anim.cancel();
        leaf.remove();
        update();                  // pages under the leaf now show the target spread
        if (inflight && inflight.finish === finish) inflight = null;
      }
      inflight = { finish: finish };

      // Let the browser lay out and rasterise the leaf first, then start on the next frame,
      // so the expensive first frame is not part of the motion.
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (done) return;
          leaf.classList.add('turning');
          anim = leaf.animate(
            [{ transform: 'rotateY(' + fromDeg + 'deg)' }, { transform: 'rotateY(' + toDeg + 'deg)' }],
            { duration: 820, easing: 'cubic-bezier(.4,.0,.2,1)', fill: 'forwards' });
          anim.onfinish = finish;
        });
      });
    }

    prev.addEventListener('click', function () { turn(-1); });
    next.addEventListener('click', function () { turn(1); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
    });

    // Horizontal swipe turns the page; vertical drags still scroll the panel.
    var sx = 0, sy = 0, down = false;
    view.addEventListener('pointerdown', function (e) { down = true; sx = e.clientX; sy = e.clientY; });
    view.addEventListener('pointerup', function (e) {
      if (!down) return; down = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) turn(dx < 0 ? 1 : -1);
    });
    view.addEventListener('pointercancel', function () { down = false; });

    observe(root, layout);
    return root;
  }

  /* ---------- plain fallback (no paper art for this style) ---------- */
  function renderPlain(doc) {
    var d = el('div', 'doc ' + (doc.style || ''));
    var pages = doc.pages || [{ lines: doc.lines }];
    pages.forEach(function (p) { if (p.title) d.appendChild(el('p', 'doc-title', p.title));
      (p.lines || []).forEach(function (l) { d.appendChild(el('p', null, l)); }); });
    return d;
  }

  LM.docs = {
    render: function (doc, papers, key) {
      var paper = papers && papers[doc.style];
      if (paper && paper.type === 'book' && doc.pages) return renderBook(doc, paper, key || doc.style);
      if (paper && paper.type === 'sheet' && doc.lines) return renderSheet(doc, paper);
      return renderPlain(doc);
    },
    reset: function () { openPage = {}; }
  };
})();
