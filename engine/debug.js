/* Debug look panel: open any game with #debug at the end of the URL.
 * Sliders (-100..100, 0 = unchanged) feed renderer.setTune(). Values are kept per level in localStorage
 * while you play with them; "Copy" puts a `tune: {...}` snippet on the clipboard to paste into the
 * level's `view` to make the look permanent. Removing #debug hides the panel and restores the level's
 * own look. Dev tool only: never required to play. */
window.LM = window.LM || {};

LM.debugPanel = function (renderer, level, getPeriod) {
  var CONTROLS = [
    ['Light', [['brightness', 'Brightness'], ['contrast', 'Contrast'], ['shadows', 'Shadows'],
               ['highlights', 'Highlights'], ['fade', 'Fade (lift blacks)']]],
    ['Colour', [['saturation', 'Saturation'], ['hue', 'Hue'], ['temperature', 'Temperature'],
                ['tint', 'Tint (green / magenta)'], ['sepia', 'Sepia']]],
    ['Scene', [['moonlight', 'Moonlight (cool wash)'], ['glow', 'Lantern glow'],
               ['vignette', 'Vignette'], ['grain', 'Grain']]],
    ['Objects', [['sharpness', 'Sharpness (soften / sharpen)']]],
    // Effects: -100 = off, 0 = as designed, 100 = double. A level may ignore keys it has no effect for.
    ['Effects', [['parallax', 'Parallax'], ['tilt', 'Board tilt'],
                 ['sway', 'Ferns, moss, streamers'], ['tree', 'Tree sway'], ['pond', 'Pond ripples'],
                 ['petals', 'Falling petals'], ['light', 'Moving light & cloud'], ['flame', 'Lantern flame light']]]
  ];
  if (level.debugEffects) {
    CONTROLS = CONTROLS.map(function (group) {
      return group[0] === 'Effects' ? ['Effects', [['tilt', 'Board tilt']].concat(level.debugEffects)] : group;
    });
  }
  var KEY = 'lm.debugTune2.' + level.id;
  var periods = (level.periods || []).map(function (d) { return d.id; });
  // Always edit per period: { past: {...}, present: {...} }. A flat level tune applies to every period.
  function perPeriod(t) {
    t = t || {};
    var isMap = periods.some(function (p) { return t[p] && typeof t[p] === 'object'; });
    var m = {};
    periods.forEach(function (p) { m[p] = Object.assign({}, isMap ? (t[p] || {}) : t); });
    return m;
  }
  function copyMap(m) { return JSON.parse(JSON.stringify(m)); }
  var base = perPeriod(level.view.tune); // level's own look
  var all = load() || copyMap(base);
  var period = getPeriod(), tune = all[period] || (all[period] = {});
  var panel = null, inputs = {}, which = null;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* ignore */ } }
  function on() { return /(^|[#&])debug\b/.test(location.hash); }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  function sync() {
    period = getPeriod();
    tune = all[period] || (all[period] = {});
    var def = (level.periods || []).filter(function (d) { return d.id === period; })[0];
    if (which) which.textContent = 'Editing: ' + (def ? LM.t(def.label) : period);
    Object.keys(inputs).forEach(function (k) {
      var v = tune[k] || 0;
      inputs[k].range.value = v;
      inputs[k].num.value = v;
    });
    renderer.setTune(all);
  }

  function set(k, v) {
    v = Math.max(-100, Math.min(100, Math.round(+v || 0)));
    if (v) tune[k] = v; else delete tune[k];
    inputs[k].range.value = v; inputs[k].num.value = v;
    renderer.setTune(all);
    store();
  }

  function build() {
    panel = el('aside', { class: 'lm-debug', 'aria-label': 'Debug: visual look' });
    var head = el('div', { class: 'lm-debug-head' });
    head.appendChild(el('strong', null, 'Look (debug)'));
    var fold = el('button', { type: 'button', 'aria-expanded': 'true' }, '–');
    fold.addEventListener('click', function () {
      var open = panel.classList.toggle('folded');
      fold.textContent = open ? '+' : '–';
      fold.setAttribute('aria-expanded', String(!open));
    });
    head.appendChild(fold);
    panel.appendChild(head);
    which = el('div', { class: 'lm-debug-group lm-debug-which' });
    panel.appendChild(which);

    var body = el('div', { class: 'lm-debug-body' });
    CONTROLS.forEach(function (grp) {
      body.appendChild(el('div', { class: 'lm-debug-group' }, grp[0]));
      grp[1].forEach(function (c) {
        var k = c[0], id = 'lmdbg-' + k;
        var row = el('div', { class: 'lm-debug-row' });
        var lab = el('label', { for: id }, c[1]);
        var range = el('input', { type: 'range', id: id, min: '-100', max: '100', step: '1', value: '0' });
        var num = el('input', { type: 'number', min: '-100', max: '100', step: '1', value: '0', 'aria-label': c[1] + ' value' });
        range.addEventListener('input', function () { set(k, range.value); });
        num.addEventListener('change', function () { set(k, num.value); });
        // Double-click a slider (or its label) to zero it.
        range.addEventListener('dblclick', function () { set(k, 0); });
        lab.addEventListener('dblclick', function () { set(k, 0); });
        inputs[k] = { range: range, num: num };
        row.appendChild(lab); row.appendChild(range); row.appendChild(num);
        body.appendChild(row);
      });
    });

    var actions = el('div', { class: 'lm-debug-actions' });
    var reset = el('button', { type: 'button' }, 'Reset');
    // Reset / All 0 affect only the period being edited.
    reset.addEventListener('click', function () { all[period] = Object.assign({}, base[period]); store(); sync(); });
    var zero = el('button', { type: 'button' }, 'All 0');
    zero.addEventListener('click', function () { all[period] = {}; store(); sync(); });
    var copy = el('button', { type: 'button' }, 'Copy');
    var out = el('textarea', { class: 'lm-debug-out', rows: '3', readonly: '', 'aria-label': 'Tune values' });
    copy.addEventListener('click', function () {
      // Both periods, ready to paste into the level's view.
      out.value = 'tune: ' + JSON.stringify(all);
      out.select();
      try {
        if (navigator.clipboard) navigator.clipboard.writeText(out.value).catch(function () { document.execCommand('copy'); });
        else document.execCommand('copy');
        copy.textContent = 'Copied';
        setTimeout(function () { copy.textContent = 'Copy'; }, 1200);
      } catch (e) { /* text stays selected in the box */ }
    });
    actions.appendChild(reset); actions.appendChild(zero); actions.appendChild(copy);
    body.appendChild(actions);
    body.appendChild(out);
    panel.appendChild(body);

    // Keep pointer/keyboard input on the panel from reaching the scene (pan, zoom, shortcuts).
    ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(function (ev) {
      panel.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
    document.body.appendChild(panel);
  }

  function update() {
    if (on()) {
      if (!panel) build();
      panel.hidden = false;
      sync();
    } else {
      if (panel) panel.hidden = true;
      renderer.setTune(level.view.tune || {});
    }
  }

  window.addEventListener('hashchange', update);
  // Follow time switches: the sliders show the period on screen.
  setInterval(function () { if (panel && !panel.hidden && getPeriod() !== period) sync(); }, 250);
  update();
};
