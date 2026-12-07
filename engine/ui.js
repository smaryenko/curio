/* Shared UI shell: builds the HUD, and provides sheets (panels) and toasts.
 * Game flow lives in app.js; this file knows nothing about puzzles. */
window.LM = window.LM || {};

(function () {
  var ICONS = {
    home: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
    menu: '<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>',
    book: '<path d="M5 4.5h9.5A2.5 2.5 0 0 1 17 7v12.5H7.5A2.5 2.5 0 0 1 5 17z"/><path d="M5 17a2.5 2.5 0 0 1 2.5-2.5H17"/><path d="M19 7v13"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    past: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5v4h4"/><path d="M12 8v4.5l3 2"/>',
    now: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
    check: '<path d="M5 12.5 10 17l9-10"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'
  };
  function icon(name, cls) {
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
  }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === 'class') n.className = v;
      else if (k === 'on') n.addEventListener('click', v);
      else if (k === 'html') n.innerHTML = v;
      else n.setAttribute(k, v);
    });
    if (text != null) n.appendChild(document.createTextNode(text));
    return n;
  }

  /* ---------- HUD shell ---------- */
  function buildShell(opts) {
    var t = LM.t || function (x) { return x; };
    var b = document.body;
    b.insertAdjacentHTML('afterbegin',
      '<main class="stage"><canvas id="scene" tabindex="-1" aria-label="' + t('Diorama scene. Tap objects to inspect them. Pinch or scroll to zoom, drag to pan.') + '"></canvas></main>' +
      '<header class="topbar">' +
        '<a class="icon-btn glass" id="btn-home" aria-label="' + t('All mysteries') + '">' + icon('home') + '</a>' +
        '<div class="question glass"><div class="eyebrow" id="level-title"></div><div class="q" id="prompt"></div></div>' +
        '<button class="icon-btn glass" id="btn-menu" aria-label="' + t('Menu') + '">' + icon('menu') + '</button>' +
      '</header>' +
      '<div class="zoom glass">' +
        '<button class="icon-btn" id="zoom-in" aria-label="' + t('Zoom in') + '">' + icon('plus') + '</button>' +
        '<button class="icon-btn" id="zoom-out" aria-label="' + t('Zoom out') + '">' + icon('minus') + '</button>' +
      '</div>' +
      '<nav class="object-list glass" id="object-list" aria-label="' + t('Objects in the scene') + '"></nav>' +
      '<footer class="dock glass" role="toolbar" aria-label="' + t('Game controls') + '">' +
        '<div class="time" id="time" role="radiogroup" aria-label="' + t('Time period') + '" data-on="b">' +
          '<span class="thumb" aria-hidden="true"></span>' +
          '<button role="radio" id="time-a">' + icon('past') + '<span id="time-a-label"></span></button>' +
          '<button role="radio" id="time-b">' + icon('now') + '<span id="time-b-label"></span></button>' +
        '</div>' +
        '<span class="sep" aria-hidden="true"></span>' +
        '<button class="icon-btn" id="btn-journal" aria-label="' + t('Journal') + '">' + icon('book') + '<span class="badge" id="clue-count" hidden>0</span></button>' +
        '<button class="icon-btn" id="btn-hint" aria-label="' + t('Hints') + '">' + icon('bulb') + '</button>' +
        '<button class="explain" id="btn-explain">' +
          '<svg class="ring" viewBox="0 0 24 24" aria-hidden="true"><circle class="track" cx="12" cy="12" r="9"/><circle class="fill" id="explain-ring" cx="12" cy="12" r="9"/></svg>' +
          '<span id="explain-label">' + t('Explain') + '</span>' +
        '</button>' +
      '</footer>' +
      '<div class="scrim" id="scrim" hidden></div>' +
      '<section class="sheet" id="sheet" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="sheet-title" hidden>' +
        '<div class="grab" aria-hidden="true"></div>' +
        '<div class="sheet-head"><div class="titles"><div class="eyebrow" id="sheet-eyebrow"></div><h2 id="sheet-title"></h2></div>' +
        '<button class="icon-btn" id="sheet-close" aria-label="' + t('Close') + '">' + icon('close') + '</button></div>' +
        '<div class="sheet-body" id="sheet-body"></div>' +
      '</section>' +
      '<div class="toasts" id="toasts" role="status" aria-live="polite"></div>');
    var home = document.getElementById('btn-home');
    if (opts.home) home.href = opts.home; else home.hidden = true;
  }

  /* ---------- Sheets: one at a time, back button closes, ghost-click safe ---------- */
  function createSheets() {
    var sheet = document.getElementById('sheet'), scrim = document.getElementById('scrim');
    var body = document.getElementById('sheet-body');
    var isOpen = false, render = null, lastFocus = null, openedAt = 0, hideTimer = null, onCloseCb = null;
    var GUARD_MS = 450; // swallow the synthetic click that follows a touch tap

    function paint() { body.innerHTML = ''; if (render) render(body); }

    function show() {
      clearTimeout(hideTimer);
      sheet.hidden = false; scrim.hidden = false;
      void sheet.offsetWidth; // start transition from the closed state
      sheet.classList.add('open'); scrim.classList.add('open');
    }
    function apply(opts) {
      document.getElementById('sheet-title').textContent = opts.title || '';
      document.getElementById('sheet-eyebrow').textContent = opts.eyebrow || '';
      render = opts.render; onCloseCb = opts.onClose || null;
      sheet.classList.toggle('wide', !!opts.wide); // wider on desktop (card grids)
      sheet.classList.toggle('solid', !!opts.solid); // opaque background
    }

    // Layer: a small panel shown on top of the open sheet (which stays visible, dimmed, with its state).
    var layer = null; // { root, body, render, onClose }
    function paintLayer() { if (layer) { layer.body.innerHTML = ''; layer.render(layer.body); } }
    function closeLayer() {
      if (!layer) return;
      var l = layer; layer = null;
      l.root.classList.remove('open');
      setTimeout(function () { if (l.root.parentNode) l.root.parentNode.removeChild(l.root); }, 250);
      sheet.focus({ preventScroll: true });
      if (l.onClose) l.onClose();
    }
    function onPop() {
      if (!isOpen) return;
      if (layer) { closeLayer(); return; }
      hide();
    }
    function hide() {
      if (!isOpen) return;
      if (layer) { var l = layer; layer = null; if (l.root.parentNode) l.root.parentNode.removeChild(l.root); }
      isOpen = false; render = null;
      sheet.classList.remove('open'); scrim.classList.remove('open');
      hideTimer = setTimeout(function () { sheet.hidden = true; scrim.hidden = true; body.innerHTML = ''; }, 380);
      var cb = onCloseCb; onCloseCb = null;
      if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
      if (cb) cb();
    }

    // Swallow clicks arriving right after opening (they belong to the tap that opened us).
    function guard(e) {
      if (performance.now() - openedAt < GUARD_MS) { e.preventDefault(); e.stopPropagation(); }
    }
    sheet.addEventListener('click', guard, true);
    var downOnScrim = false;
    scrim.addEventListener('pointerdown', function () { downOnScrim = true; });
    scrim.addEventListener('click', function (e) {
      var ok = downOnScrim && performance.now() - openedAt > GUARD_MS;
      downOnScrim = false;
      if (ok) api.close(); else e.preventDefault();
    });
    document.getElementById('sheet-close').addEventListener('click', function () { api.close(); });
    window.addEventListener('popstate', onPop);

    var api = {
      /* opts: { title, eyebrow, render(body), onClose } */
      open: function (opts) {
        if (layer) { var l0 = layer; layer = null; if (l0.root.parentNode) l0.root.parentNode.removeChild(l0.root); }
        apply(opts);
        paint();
        body.scrollTop = 0;
        openedAt = performance.now();
        if (!isOpen) {
          isOpen = true;
          lastFocus = document.activeElement;
          try { history.pushState({ lmSheet: true }, ''); } catch (e) { /* ignore */ }
          show();
        }
        sheet.focus({ preventScroll: true }); // focus the dialog itself; no ring on tap
      },
      /* Open on top of the current sheet; Close / Back returns to it. Falls back to open(). */
      push: function (opts) {
        if (!isOpen) return api.open(opts);
        if (layer) { layer.render = opts.render; paintLayer(); return; }
        var root = el('div', { class: 'sheet-layer', role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title || '' });
        var panel = el('div', { class: 'sheet-layer-panel', tabindex: '-1' });
        panel.appendChild(el('div', { class: 'grab', 'aria-hidden': 'true' })); // same handle as the main sheet (mobile)
        var head = el('div', { class: 'sheet-head' });
        var titles = el('div', { class: 'titles' });
        if (opts.eyebrow) titles.appendChild(el('div', { class: 'eyebrow' }, opts.eyebrow));
        titles.appendChild(el('h2', null, opts.title || ''));
        head.appendChild(titles);
        head.appendChild(el('button', { type: 'button', class: 'icon-btn', 'aria-label': LM.t ? LM.t('Close') : 'Close', html: icon('close'), on: function () { api.close(); } }));
        var lbody = el('div', { class: 'sheet-body' });
        panel.appendChild(head); panel.appendChild(lbody); root.appendChild(panel);
        // Tapping the dimmed area around the layer closes only the layer.
        root.addEventListener('click', function (e) { if (e.target === root) api.close(); });
        sheet.appendChild(root);
        layer = { root: root, body: lbody, render: opts.render, onClose: opts.onClose || null };
        paintLayer();
        try { history.pushState({ lmSheet: true }, ''); } catch (e) { /* ignore */ }
        openedAt = performance.now();
        void root.offsetWidth; root.classList.add('open');
        panel.focus({ preventScroll: true });
      },
      close: function () {
        if (!isOpen) return;
        if (history.state && history.state.lmSheet) history.back(); // popstate -> onPop
        else onPop();
      },
      /* Close without touching history (used before a reset). */
      dismiss: function () {
        if (history.state && history.state.lmSheet) { try { history.replaceState(null, ''); } catch (e) { /* ignore */ } }
        hide();
      },
      refresh: function () { if (isOpen) { var y = body.scrollTop; paint(); body.scrollTop = y; paintLayer(); } },
      isOpen: function () { return isOpen; }
    };
    return api;
  }

  /* ---------- Toasts: stacked, queued, deduplicated ---------- */
  function createToasts() {
    var box = document.getElementById('toasts');
    var MAX = 3;
    var KIND_ICON = { info: 'info', clue: 'book', success: 'check', hint: 'bulb', time: 'past' };

    function remove(t) {
      if (t._gone) return;
      t._gone = true;
      t.classList.remove('in'); t.classList.add('out');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 320);
    }

    /* opts: { kind, title, text, onClick, ms, key } — `key` replaces a toast with the same key */
    return function toast(opts) {
      if (typeof opts === 'string') opts = { text: opts };
      var kind = opts.kind || 'info';
      if (opts.key) {
        var old = box.querySelector('[data-key="' + opts.key + '"]');
        if (old) remove(old);
      }
      var t = el('div', { class: 'toast glass ' + kind });
      if (opts.key) t.dataset.key = opts.key;
      t.innerHTML = '<span class="ti">' + icon(KIND_ICON[kind] || 'info') + '</span>';
      var tt = el('div', { class: 'tt' });
      if (opts.title) tt.appendChild(el('b', null, opts.title));
      tt.appendChild(document.createTextNode(opts.text || ''));
      t.appendChild(tt);
      if (opts.onClick) t.addEventListener('click', function () { remove(t); opts.onClick(); });
      box.appendChild(t);
      var live = box.querySelectorAll('.toast:not(.out)');
      if (live.length > MAX) remove(live[0]);
      requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add('in'); }); });
      setTimeout(function () { remove(t); }, opts.ms || (opts.title ? 4200 : 3200));
      return t;
    };
  }

  LM.ui = {
    icon: icon,
    el: el,
    init: function (opts) {
      buildShell(opts || {});
      LM.ui.sheets = createSheets();
      LM.ui.toast = createToasts();
    }
  };
})();
