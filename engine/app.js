/* App controller: wires core (world/puzzle), renderer, input and the UI shell. */
(function () {
  // The game page names its level: <body data-level="..." data-home="...">
  var level = LM.levels[document.body.dataset.level];
  if (!level) { document.body.textContent = 'Level not found: ' + document.body.dataset.level; return; }

  LM.ui.init({ home: document.body.dataset.home });
  var ui = LM.ui, el = ui.el, sheets = ui.sheets, toast = ui.toast;
  var $ = function (id) { return document.getElementById(id); };
  var T = LM.t; // display-time translation; level logic stays in English

  // The time control currently supports exactly two periods.
  var PA = level.periods[0], PB = level.periods[1];
  function periodDef(id) { return id === PB.id ? PB : PA; }
  var SAVE_KEY = 'lm.save.' + level.id;
  var world = LM.createWorld(level);
  var puzzle = LM.createPuzzle(level);
  world.setClueSource(puzzle.hasClue);
  var timers = [];
  var PREFS_KEY = 'lm.prefs'; // player options shared by all games
  var prefs = Object.assign({ showOutlines: false }, LM.store.load(PREFS_KEY) || {});
  var renderer, input;

  /* ---------- persistence ---------- */
  function save() { LM.store.save(SAVE_KEY, { world: world.serialize(), puzzle: puzzle.serialize() }); }
  function restore() {
    var d = LM.store.load(SAVE_KEY);
    if (d) {
      world.load(d.world); puzzle.load(d.puzzle);
      if (level.migrate) level.migrate(world.state().facts, puzzle.state().clues);
    }
    return !!d;
  }

  function btn(label, cls, onClick) { return el('button', { type: 'button', class: 'btn ' + (cls || ''), on: onClick }, label); }

  /* ---------- core flow ---------- */
  function discover(ids) {
    var fresh = [];
    (ids || []).forEach(function (id) { if (puzzle.discover(id)) fresh.push(id); });
    if (fresh.length) {
      var b = $('clue-count');
      b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    }
    return fresh;
  }

  function clueToasts(fresh) {
    fresh.forEach(function (c) {
      toast({ kind: 'clue', title: T('New clue'), text: T(level.clues[c].title), onClick: openJournal, key: 'clue-' + c });
    });
  }

  function runAction(id) {
    var r = world.dispatch(id);
    if (!r) return null;
    if (r.record) puzzle.recordAction(r.record);
    r.fresh = discover(r.clues);
    (r.schedule || []).forEach(function (s) {
      timers.push(setTimeout(function () { var x = runAction(s.action); if (x) afterAction(x); }, s.after));
    });
    return r;
  }

  function afterAction(r) {
    if (r.message) toast({ text: T(r.message), key: 'action' });
    clueToasts(r.fresh || []);
    syncAll();
  }

  /* World actions close the sheet first so the player sees the scene react. */
  function doAction(id) {
    sheets.close();
    var r = runAction(id);
    if (r) afterAction(r);
  }

  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function setPeriod(p) {
    if (!world.setPeriod(p)) return;
    clearTimers();
    sheets.close();
    syncAll();
    var def = periodDef(p);
    if (def.arrive) toast({ kind: 'time', text: T(def.arrive), key: 'time' });
  }

  var unlockedShown = null; // last unlock state rendered (null = first sync)

  function syncAll() {
    var view = world.view();
    renderer.setView(view);

    // Time control
    var onB = view.period === PB.id;
    $('time').dataset.on = onB ? 'b' : 'a';
    $('time-a').setAttribute('aria-checked', String(!onB));
    $('time-b').setAttribute('aria-checked', String(onB));
    $('time-a').tabIndex = onB ? -1 : 0;
    $('time-b').tabIndex = onB ? 0 : -1;

    // Journal badge
    var n = puzzle.state().clues.length, badge = $('clue-count');
    badge.textContent = n; badge.hidden = n === 0;
    $('btn-journal').setAttribute('aria-label', T(n === 1 ? 'Journal, {n} clue' : 'Journal, {n} clues', { n: n }));

    // Explain: always visible; answer controls stay behind the unlock check.
    var unlocked = puzzle.isUnlocked(), solved = puzzle.state().solved, prog = puzzle.progress();
    var b = $('btn-explain');
    b.classList.toggle('ready', unlocked && !solved);
    b.classList.toggle('solved', solved);
    $('explain-label').textContent = T(solved ? 'Solved' : 'Explain');
    var C = 2 * Math.PI * 9;
    var ring = $('explain-ring');
    ring.style.strokeDasharray = C;
    ring.style.strokeDashoffset = C * (1 - prog.done / prog.total);
    b.setAttribute('aria-label', solved ? T('Mystery solved') : unlocked ? T('Explain the mystery')
      : T('Explain the mystery, locked. {a} of {b} key discoveries made', { a: prog.done, b: prog.total }));
    if (unlocked && unlockedShown === false && !solved) {
      b.classList.add('attn');
      setTimeout(function () {
        toast({ kind: 'success', title: T('Ready'), text: T('You have seen enough to explain the mystery.'), onClick: openAnswer, ms: 6000 });
      }, 1600);
    }
    unlockedShown = unlocked;

    buildObjectList();
    sheets.refresh();
    save();
  }

  /* ---------- inspection ---------- */
  // Engine-wide rule: an object counts as "seen" only for the content it currently offers.
  // When an action elsewhere changes what inspecting it shows (new text, document or actions),
  // the signature changes, the object is unseen again and its pulse marker returns.
  // An object may also define seenVariant(view, hasClue) to add its own condition.
  function contentSignature(id) {
    var c = world.inspectAtRest(id) || {};
    var src = (c.title || '') + '|' + (c.body || '') + '|' +
      (c.doc ? JSON.stringify(c.doc) : '') + '|' +
      (c.actions || []).map(function (a) { return a.id + (a.closeup ? '>' + a.closeup : ''); }).join(',') + '|' +
      (c.clues || []).join(',');
    var h = 5381; // djb2: short stable key for localStorage
    for (var i = 0; i < src.length; i++) h = ((h << 5) + h + src.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function seenKey(id) {
    var o = level.objects.filter(function (x) { return x.id === id; })[0];
    var variant = o && o.seenVariant ? o.seenVariant(world.view(), puzzle.hasClue) : '';
    return world.state().period + ':' + id + ':' + contentSignature(id) + (variant ? ':' + variant : '');
  }

  function renderActions(body, acts) {
    if (!acts || !acts.length) return;
    var row = el('div', { class: 'actions' });
    acts.forEach(function (a) {
      row.appendChild(btn(T(a.label), 'primary', function () {
        if (a.closeup) openCloseup(a.closeup); // navigation, stays in the sheet
        else doAction(a.id);
      }));
    });
    body.appendChild(row);
  }

  function inspect(obj) {
    puzzle.markSeen(seenKey(obj.id));
    var info = world.inspect(obj.id);
    var fresh = discover(info.clues);
    puzzle.markSeen(seenKey(obj.id)); // clues just found may change its own content
    sheets.open({
      eyebrow: T(periodDef(world.state().period).label),
      title: T(info.title),
      render: function (body) {
        var cur = world.inspect(obj.id); // reflects changes while open
        if (cur.doc) {
          body.appendChild(LM.docs.render(LM.i18n.deep(cur.doc), level.papers, obj.id + ':' + world.state().period));
        }
        if (cur.body) body.appendChild(el('p', null, T(cur.body)));
        fresh.forEach(function (c) {
          var p = el('div', { class: 'pill', html: ui.icon('book') });
          p.appendChild(document.createTextNode(T('Added to journal · {t}', { t: T(level.clues[c].title) })));
          body.appendChild(p);
        });
        renderActions(body, cur.actions);
      }
    });
    syncAll();
  }

  /* Close-ups defined by the level: level.closeups[id] =
   * { title, image, alt, content(state) -> { body, actions[] } } */
  function openCloseup(id) {
    var c = level.closeups && level.closeups[id];
    if (!c) return;
    sheets.open({
      eyebrow: T('Close-up'), title: T(c.title),
      render: function (body) {
        if (c.image) body.appendChild(el('img', { class: 'closeup-img', src: c.image, alt: T(c.alt || '') }));
        var info = c.content(world.state());
        if (info.body) body.appendChild(el('p', null, T(info.body)));
        renderActions(body, info.actions);
      }
    });
  }

  /* ---------- flip cards (journal + answer) ----------
   * o: { title, summary, text, image, tag, flipped: {} (shared flip state by key), key,
   *      onPick(cardEl) -> makes the card selectable; tapping the front picks, (i) flips }.
   * Without onPick, tapping anywhere flips. Flip and selection toggle classes in place
   * (no sheet re-render), so the animation plays and state survives sheets.refresh(). */
  function card(o) {
    var flipped = !!(o.flipped && o.flipped[o.key]);
    var root = el('div', { class: 'card' + (flipped ? ' flipped' : '') + (o.onPick ? ' pickable' : ''), 'data-key': o.key });
    var inner = el('div', { class: 'card-inner' });
    var front = el('button', { type: 'button', class: 'card-face card-front' });
    var art = el('div', { class: 'card-art' });
    var src = o.image || level.cardBack;
    if (src) art.appendChild(el('img', { src: src, alt: '', loading: 'lazy', decoding: 'async' }));
    front.appendChild(art);
    var cap = el('div', { class: 'card-cap' });
    cap.appendChild(el('strong', null, o.title));
    if (o.summary) cap.appendChild(el('span', null, o.summary));
    front.appendChild(cap);
    var back = el('button', { type: 'button', class: 'card-face card-back' });
    back.appendChild(el('strong', null, o.title));
    if (o.tag) back.appendChild(el('span', { class: 'tag' }, o.tag));
    back.appendChild(el('span', { class: 'card-text' }, o.text || ''));
    inner.appendChild(front); inner.appendChild(back);
    root.appendChild(inner);

    var info = null;
    function setFlip(v) {
      flipped = v;
      if (o.flipped) o.flipped[o.key] = v;
      root.classList.toggle('flipped', v);
      front.setAttribute('aria-hidden', v ? 'true' : 'false'); front.tabIndex = v ? -1 : 0;
      back.setAttribute('aria-hidden', v ? 'false' : 'true'); back.tabIndex = v ? 0 : -1;
      if (info) { info.setAttribute('aria-expanded', v ? 'true' : 'false'); info.setAttribute('aria-label', T(v ? 'Hide details: {t}' : 'Show details: {t}', { t: o.title })); }
    }
    if (o.text) {
      info = el('button', { type: 'button', class: 'card-info', html: '<span aria-hidden="true">i</span>' });
      info.addEventListener('click', function (e) { e.stopPropagation(); setFlip(!flipped); (flipped ? back : front).focus({ preventScroll: true }); });
      root.appendChild(info);
    }
    back.setAttribute('aria-label', o.title + '. ' + (o.text || '') + ' ' + T('Tap to turn back.'));
    back.addEventListener('click', function () { setFlip(false); });
    if (o.onPick) {
      front.setAttribute('aria-pressed', 'false');
      front.addEventListener('click', function () { o.onPick(root, front); });
    } else if (o.text) {
      front.setAttribute('aria-label', o.title + (o.summary ? '. ' + o.summary : '') + '. ' + T('Tap for details.'));
      front.addEventListener('click', function () { setFlip(true); });
    }
    setFlip(flipped);
    requestAnimationFrame(function () { fitBack(back); });
    return root;
  }
  /* Back text never scrolls: shrink the type step by step until it fits the square. */
  function fitBack(back) {
    if (!back.isConnected || !back.clientHeight) return;
    var size = 14;
    back.style.setProperty('--fs', size + 'px');
    while (back.scrollHeight > back.clientHeight + 1 && size > 9.5) {
      size -= 0.5;
      back.style.setProperty('--fs', size + 'px');
    }
  }
  var fitTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(function () {
      Array.prototype.forEach.call(document.querySelectorAll('.card-back'), fitBack);
    }, 120);
  });
  function setPicked(root, on) {
    root.classList.toggle('selected', on);
    root.querySelector('.card-front').setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function tagFor(c) { return T(c.modality === 'text' ? 'document' : c.modality); }
  // Card fields for a clue, translated for display.
  function clueCard(id, extra) {
    var c = level.clues[id];
    return Object.assign({ key: id, title: T(c.title), summary: T(c.summary), text: T(c.text), image: c.image, tag: tagFor(c) }, extra);
  }

  /* ---------- journal / hints / answer ---------- */
  var journalFlips = {};
  function openJournal() {
    sheets.open({
      eyebrow: T('Journal'), title: T(level.prompt), wide: true,
      render: function (body) {
        var ids = puzzle.state().clues, all = Object.keys(level.clues);
        if (!ids.length) body.appendChild(el('p', { class: 'muted' }, T('Nothing noted yet. Tap things in the scene to look closer.')));
        var grid = el('div', { class: 'cards', role: 'list' });
        ids.forEach(function (id) {
          var cell = el('div', { role: 'listitem' });
          cell.appendChild(card(clueCard(id, { flipped: journalFlips })));
          grid.appendChild(cell);
        });
        // Face-down placeholders for clues not found yet.
        var left = all.length - ids.length;
        for (var i = 0; i < left; i++) {
          var ph = el('div', { class: 'card placeholder', role: 'listitem', 'aria-label': T('Undiscovered clue') });
          if (level.cardBack) ph.appendChild(el('img', { src: level.cardBack, alt: '', loading: 'lazy' }));
          grid.appendChild(ph);
        }
        body.appendChild(grid);
        body.appendChild(el('p', { class: 'muted small' }, T('{a} of {b} clues found. These are observations. What they mean is up to you.', { a: ids.length, b: all.length })));
      }
    });
  }

  function openHints(onTop) {
    sheets[onTop === true ? 'push' : 'open']({
      eyebrow: T('Hints'), title: T('Need a nudge?'), solid: true,
      render: function (body) {
        var hs = puzzle.hints();
        if (!hs.length) body.appendChild(el('p', { class: 'muted' }, T('Hints are optional and free. Each one is a little more direct.')));
        hs.forEach(function (h, i) {
          var d = el('div', { class: 'hint' });
          d.appendChild(el('span', { class: 'n' }, String(i + 1)));
          d.appendChild(el('span', null, T(h)));
          body.appendChild(d);
        });
        var row = el('div', { class: 'actions' });
        if (puzzle.hasMoreHints()) {
          row.appendChild(btn(T(hs.length ? 'A stronger hint' : 'Show a hint'), 'primary block', function () { puzzle.nextHint(); save(); sheets.refresh(); }));
        } else body.appendChild(el('p', { class: 'muted small' }, T('That is every hint.')));
        body.appendChild(row);
      }
    });
  }

  function openLocked() {
    var prog = puzzle.progress();
    sheets.open({
      eyebrow: T('Explain'), title: T('Not yet'),
      render: function (body) {
        var bar = el('div', { class: 'progress' }), fill = el('i');
        fill.style.width = (100 * prog.done / prog.total) + '%';
        bar.appendChild(fill); body.appendChild(bar);
        body.appendChild(el('p', { class: 'muted small' }, T('{a} of {b} key discoveries', { a: prog.done, b: prog.total })));
        body.appendChild(el('p', null, T('Keep exploring. Try changing something in another time, then check what happened.')));
        var row = el('div', { class: 'actions' });
        row.appendChild(btn(T('Journal'), '', openJournal));
        row.appendChild(btn(T('Get a hint'), '', openHints));
        body.appendChild(row);
      }
    });
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function openAnswer() {
    if (!puzzle.isUnlocked()) return openLocked();
    if (puzzle.state().solved) return sheets.open({ eyebrow: T('Solved'), title: T(level.title), render: renderSolved });
    var R = level.resolution, result = null, cause = null, evidence = [];
    // Fresh random order each time the panel opens (kept stable while it stays open).
    var causeOrder = shuffle(R.causes.slice());
    var clueOrder = shuffle(puzzle.state().clues.slice());
    var flips = {}, shake = false, celebrating = false;
    sheets.open({
      eyebrow: T('Explain the mystery'), title: T(R.question), wide: true,
      render: function (body) {
        if (result && result.correct && !celebrating) return renderSolved(body);
        var form = el('form', { class: celebrating ? 'answer correct' : 'answer' });

        // Causes: single choice.
        var fs1 = el('fieldset'); fs1.appendChild(el('legend', null, T('Cause')));
        var g1 = el('div', { class: 'cards' });
        causeOrder.forEach(function (c) {
          var k = 'cause:' + c.id;
          var cd = card({ key: k, title: T(c.label), summary: T(c.summary), text: T(c.text), image: c.image, flipped: flips,
            onPick: function (root) {
              if (celebrating) return;
              cause = cause === c.id ? null : c.id;
              Array.prototype.forEach.call(g1.children, function (n) { setPicked(n, n === root && !!cause); });
            } });
          setPicked(cd, cause === c.id);
          g1.appendChild(cd);
        });
        fs1.appendChild(g1);
        form.appendChild(fs1);

        // Evidence: up to maxEvidence.
        var fs2 = el('fieldset');
        fs2.appendChild(el('legend', null, T('Supporting clues · up to {n}', { n: R.maxEvidence })));
        var g2 = el('div', { class: 'cards' });
        clueOrder.forEach(function (id) {
          var cd = card(clueCard(id, { flipped: flips,
            onPick: function (root) {
              if (celebrating) return;
              var i = evidence.indexOf(id);
              if (i >= 0) evidence.splice(i, 1);
              else {
                if (evidence.length >= R.maxEvidence) { toast({ text: T('Pick up to {n} clues.', { n: R.maxEvidence }), key: 'form' }); return; }
                evidence.push(id);
              }
              setPicked(root, i < 0);
            } }));
          setPicked(cd, evidence.indexOf(id) >= 0);
          g2.appendChild(cd);
        });
        fs2.appendChild(g2);
        form.appendChild(fs2);

        // Wrong answer: the chosen cards shake once (selection kept so the player can adjust).
        if (shake) {
          shake = false;
          Array.prototype.forEach.call(form.querySelectorAll('.card.selected'), function (n) { n.classList.add('shake'); });
        }

        // Pinned footer: feedback sits above the buttons so it is always visible.
        var foot = el('div', { class: 'answer-foot' });
        if (result && !result.correct) foot.appendChild(el('div', { class: 'feedback', role: 'alert' }, T('Not quite. {fb}', { fb: T(result.feedback) })));
        if (celebrating) foot.appendChild(el('div', { class: 'feedback good', role: 'status' }, T('That explains it.')));
        var row = el('div', { class: 'actions' });
        if (!celebrating) row.appendChild(el('button', { type: 'submit', class: 'btn primary' }, T('Submit explanation')));
        if (result && result.offerHint && !celebrating) row.appendChild(btn(T('Get a hint'), '', function () { openHints(true); }));
        foot.appendChild(row);
        form.appendChild(foot);
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          if (!cause) { toast({ text: T('Choose a cause first.'), key: 'form' }); return; }
          if (!evidence.length) { toast({ text: T('Choose at least one supporting clue.'), key: 'form' }); return; }
          result = puzzle.validate(cause, evidence);
          if (result.correct) {
            // Show the chosen cards turning green for a moment before the solved view.
            celebrating = true;
            setTimeout(function () { celebrating = false; sheets.refresh(); }, 1600);
          } else shake = true;
          save();
          syncAll();
        });
        body.appendChild(form);
      }
    });
  }

  function renderSolved(body) {
    body.appendChild(el('div', { class: 'feedback good' }, T('Mystery solved.')));
    body.appendChild(el('p', null, T(level.resolution.explanation)));
    if (level.resolution.epilogue) body.appendChild(el('p', { class: 'muted' }, T(level.resolution.epilogue)));
    var row = el('div', { class: 'actions' });
    row.appendChild(btn(T('Back to the scene'), 'primary', function () { sheets.close(); }));
    row.appendChild(btn(T('Play again'), '', function () { sheets.dismiss(); resetGame(); }));
    body.appendChild(row);
  }

  function openMenu() {
    sheets.open({
      eyebrow: T('Menu'), title: T(level.title),
      render: function (body) {
        body.appendChild(el('p', { class: 'muted' }, T('Tap objects to inspect them. Switch time at the bottom. Pinch or scroll to zoom, drag to pan.')));
        if (puzzle.state().solved) body.appendChild(el('div', { class: 'feedback good' }, T('Solved. {x}', { x: T(level.resolution.explanation) })));
        // Options (shared by all games).
        var opt = el('label', { class: 'option' });
        var cb = el('input', { type: 'checkbox', role: 'switch' });
        cb.checked = !!prefs.showOutlines;
        cb.addEventListener('change', function () {
          prefs.showOutlines = cb.checked;
          LM.store.save(PREFS_KEY, prefs);
          renderer.setShowOutlines(prefs.showOutlines);
        });
        opt.appendChild(el('span', null, T('Show object outlines')));
        opt.appendChild(cb);
        body.appendChild(opt);
        // Language: switching reloads the page; progress is kept (it is stored by ID, not by text).
        var lr = el('div', { class: 'option' });
        lr.appendChild(el('span', { id: 'lang-label' }, T('Language')));
        lr.appendChild(langSwitch('lang-label'));
        body.appendChild(lr);
        var row = el('div', { class: 'actions' });
        row.appendChild(btn(T('Reset level'), 'danger block', function () {
          if (window.confirm(T('Reset the level? Clues and changes across time will be cleared.'))) { sheets.dismiss(); resetGame(); }
        }));
        body.appendChild(row);
      }
    });
  }

  function langSwitch(labelId) {
    var g = el('div', { class: 'lang-switch', role: 'radiogroup', 'aria-labelledby': labelId });
    LM.i18n.langs.forEach(function (l) {
      var on = LM.i18n.lang() === l.id;
      g.appendChild(el('button', { type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', lang: l.id,
        'aria-label': l.name, on: function () { LM.i18n.set(l.id); } }, l.label));
    });
    return g;
  }

  function resetGame() {
    clearTimers();
    world.reset(); puzzle.reset();
    LM.store.clear(SAVE_KEY);
    renderer.resetCamera();
    unlockedShown = null;
    syncAll();
    intro();
  }

  function intro() {
    // Levels may define an 'intro-start' action that schedules their own opening moment.
    var r = runAction('intro-start');
    if (r) afterAction(r);
  }

  /* ---------- object list for keyboard / screen readers ---------- */
  function buildObjectList() {
    var nav = $('object-list');
    nav.innerHTML = '';
    world.objectsHere().forEach(function (o) {
      var b = el('button', { type: 'button', class: 'chip', on: function () { inspect(o); } }, T(o.name));
      b.addEventListener('focus', function () { renderer.setHighlight(o.id, true); });
      b.addEventListener('blur', function () { renderer.setHighlight(null); });
      nav.appendChild(b);
    });
  }

  /* ---------- boot ---------- */
  function loadImages(map, done) {
    var keys = Object.keys(map), out = {}, left = keys.length;
    keys.forEach(function (k) {
      var img = new Image();
      img.onload = img.onerror = function () { out[k] = img; if (--left === 0) done(out); };
      img.src = map[k];
    });
  }

  $('prompt').textContent = T(level.prompt);
  $('level-title').textContent = T(level.title);
  document.title = 'Curio · ' + T(level.title);

  $('time-a-label').textContent = T(PA.label);
  $('time-b-label').textContent = T(PB.label);
  $('time-a').addEventListener('click', function () { setPeriod(PA.id); });
  $('time-b').addEventListener('click', function () { setPeriod(PB.id); });
  $('time').addEventListener('keydown', function (e) {
    var target = e.key === 'ArrowLeft' ? PA : e.key === 'ArrowRight' ? PB : null;
    if (!target) return;
    e.preventDefault();
    setPeriod(target.id);
    $(target === PA ? 'time-a' : 'time-b').focus();
  });
  $('btn-journal').addEventListener('click', openJournal);
  $('btn-hint').addEventListener('click', openHints);
  $('btn-explain').addEventListener('click', function () { this.classList.remove('attn'); openAnswer(); });
  $('btn-menu').addEventListener('click', openMenu);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheets.isOpen()) { e.preventDefault(); sheets.close(); return; }
    if (sheets.isOpen() || !input) return;
    if (e.key === '+' || e.key === '=') input.zoomCenter(1.25);
    if (e.key === '-') input.zoomCenter(0.8);
  });

  loadImages(level.plates, function (images) {
    var canvas = $('scene');
    renderer = LM.createRenderer(canvas, level, images);
    renderer.setShowOutlines(prefs.showOutlines);
    if (LM.debugPanel) LM.debugPanel(renderer, level, function () { return world.state().period; }); // #debug in the URL: look-tuning sliders
    renderer.setSources(function () {
      return Object.assign({}, world.state(), { view: world.view(), objects: world.objectsHere() });
    }, function (id) {
      // o.settled(view): nothing left to do with this object here, so it never shows a marker.
      var o = level.objects.filter(function (x) { return x.id === id; })[0];
      // Solved: nothing is left to find, so no object shows a pulse marker (the player can still inspect freely).
      if (puzzle.state().solved) return true;
      if (o && o.settled && o.settled(world.view())) return true;
      return puzzle.isSeen(seenKey(id));
    });

    input = LM.attachInput(canvas, renderer, {
      onTap: function (pt) {
        if (sheets.isOpen()) return;
        var o = LM.hitTest(world.objectsHere(), pt);
        if (o) inspect(o);
      },
      onHover: function (pt) {
        var o = pt ? LM.hitTest(world.objectsHere(), pt) : null;
        renderer.setHighlight(o ? o.id : null);
        canvas.style.cursor = o ? 'pointer' : '';
      }
    });
    $('zoom-in').addEventListener('click', function () { input.zoomCenter(1.3); });
    $('zoom-out').addEventListener('click', function () { input.zoomCenter(1 / 1.3); });

    // Fit the diorama between the floating top bar and the dock.
    function fitInsets() {
      var top = document.querySelector('.topbar').getBoundingClientRect().bottom + 4;
      var bottom = window.innerHeight - document.querySelector('.dock').getBoundingClientRect().top + 4;
      renderer.setInsets(top, bottom);
      document.documentElement.style.setProperty('--toast-top', (top + 6) + 'px');
    }
    fitInsets();
    window.addEventListener('resize', fitInsets);

    var resumed = restore();
    renderer.setView(world.view(), true);
    syncAll();
    if (!resumed) intro();
    else toast({ text: T('Welcome back. Your journal and changes across time are kept.'), key: 'welcome' });
  });
})();
