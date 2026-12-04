/* App controller: wires core (world/puzzle), renderer, input and the UI shell. */
(function () {
  // The game page names its level: <body data-level="..." data-home="...">
  var level = LM.levels[document.body.dataset.level];
  if (!level) { document.body.textContent = 'Level not found: ' + document.body.dataset.level; return; }

  LM.ui.init({ home: document.body.dataset.home });
  var ui = LM.ui, el = ui.el, sheets = ui.sheets, toast = ui.toast;
  var $ = function (id) { return document.getElementById(id); };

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
      toast({ kind: 'clue', title: 'New clue', text: level.clues[c].title, onClick: openJournal, key: 'clue-' + c });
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
    if (r.message) toast({ text: r.message, key: 'action' });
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
    if (def.arrive) toast({ kind: 'time', text: def.arrive, key: 'time' });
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
    $('btn-journal').setAttribute('aria-label', 'Journal, ' + n + ' clue' + (n === 1 ? '' : 's'));

    // Explain: always visible; answer controls stay behind the unlock check.
    var unlocked = puzzle.isUnlocked(), solved = puzzle.state().solved, prog = puzzle.progress();
    var b = $('btn-explain');
    b.classList.toggle('ready', unlocked && !solved);
    b.classList.toggle('solved', solved);
    $('explain-label').textContent = solved ? 'Solved' : 'Explain';
    var C = 2 * Math.PI * 9;
    var ring = $('explain-ring');
    ring.style.strokeDasharray = C;
    ring.style.strokeDashoffset = C * (1 - prog.done / prog.total);
    b.setAttribute('aria-label', solved ? 'Mystery solved' : unlocked ? 'Explain the mystery'
      : 'Explain the mystery, locked. ' + prog.done + ' of ' + prog.total + ' key discoveries made');
    if (unlocked && unlockedShown === false && !solved) {
      b.classList.add('attn');
      setTimeout(function () {
        toast({ kind: 'success', title: 'Ready', text: 'You have seen enough to explain the mystery.', onClick: openAnswer, ms: 6000 });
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
      row.appendChild(btn(a.label, 'primary', function () {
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
      eyebrow: periodDef(world.state().period).label,
      title: info.title,
      render: function (body) {
        var cur = world.inspect(obj.id); // reflects changes while open
        if (cur.doc) {
          body.appendChild(LM.docs.render(cur.doc, level.papers, obj.id + ':' + world.state().period));
        }
        if (cur.body) body.appendChild(el('p', null, cur.body));
        fresh.forEach(function (c) {
          var p = el('div', { class: 'pill', html: ui.icon('book') });
          p.appendChild(document.createTextNode('Added to journal · ' + level.clues[c].title));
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
      eyebrow: 'Close-up', title: c.title,
      render: function (body) {
        if (c.image) body.appendChild(el('img', { class: 'closeup-img', src: c.image, alt: c.alt || '' }));
        var info = c.content(world.state());
        if (info.body) body.appendChild(el('p', null, info.body));
        renderActions(body, info.actions);
      }
    });
  }

  /* ---------- journal / hints / answer ---------- */
  function openJournal() {
    sheets.open({
      eyebrow: 'Journal', title: level.prompt,
      render: function (body) {
        var ids = puzzle.state().clues;
        if (!ids.length) { body.appendChild(el('p', { class: 'muted' }, 'Nothing noted yet. Tap things in the scene to look closer.')); return; }
        var ul = el('ul', { class: 'journal' });
        ids.forEach(function (id) {
          var c = level.clues[id], li = el('li'), row = el('div', { class: 'row' });
          row.appendChild(el('strong', null, c.title));
          row.appendChild(el('span', { class: 'tag' }, c.modality === 'text' ? 'document' : c.modality));
          li.appendChild(row);
          li.appendChild(el('div', { class: 'txt' }, c.text));
          ul.appendChild(li);
        });
        body.appendChild(ul);
        body.appendChild(el('p', { class: 'muted small' }, 'These are observations. What they mean is up to you.'));
      }
    });
  }

  function openHints() {
    sheets.open({
      eyebrow: 'Hints', title: 'Need a nudge?',
      render: function (body) {
        var hs = puzzle.hints();
        if (!hs.length) body.appendChild(el('p', { class: 'muted' }, 'Hints are optional and free. Each one is a little more direct.'));
        hs.forEach(function (h, i) {
          var d = el('div', { class: 'hint' });
          d.appendChild(el('span', { class: 'n' }, String(i + 1)));
          d.appendChild(el('span', null, h));
          body.appendChild(d);
        });
        var row = el('div', { class: 'actions' });
        if (puzzle.hasMoreHints()) {
          row.appendChild(btn(hs.length ? 'A stronger hint' : 'Show a hint', 'primary block', function () { puzzle.nextHint(); save(); sheets.refresh(); }));
        } else body.appendChild(el('p', { class: 'muted small' }, 'That is every hint.'));
        body.appendChild(row);
      }
    });
  }

  function openLocked() {
    var prog = puzzle.progress();
    sheets.open({
      eyebrow: 'Explain', title: 'Not yet',
      render: function (body) {
        var bar = el('div', { class: 'progress' }), fill = el('i');
        fill.style.width = (100 * prog.done / prog.total) + '%';
        bar.appendChild(fill); body.appendChild(bar);
        body.appendChild(el('p', { class: 'muted small' }, prog.done + ' of ' + prog.total + ' key discoveries'));
        body.appendChild(el('p', null, 'Keep exploring. Try changing something in another time, then check what happened.'));
        var row = el('div', { class: 'actions' });
        row.appendChild(btn('Journal', '', openJournal));
        row.appendChild(btn('Get a hint', '', openHints));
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
    if (puzzle.state().solved) return sheets.open({ eyebrow: 'Solved', title: level.title, render: renderSolved });
    var R = level.resolution, result = null, cause = null, evidence = [];
    // Fresh random order each time the panel opens (kept stable while it stays open).
    var causeOrder = shuffle(R.causes.slice());
    var clueOrder = shuffle(puzzle.state().clues.slice());
    sheets.open({
      eyebrow: 'Explain the mystery', title: R.question,
      render: function (body) {
        if (result && result.correct) return renderSolved(body);
        var form = el('form');
        var fs1 = el('fieldset'); fs1.appendChild(el('legend', null, 'Cause'));
        causeOrder.forEach(function (c) {
          var lab = el('label', { class: 'choice' });
          var inp = el('input', { type: 'radio', name: 'cause', value: c.id });
          if (cause === c.id) inp.checked = true;
          inp.addEventListener('change', function () { cause = c.id; });
          lab.appendChild(inp); lab.appendChild(el('span', null, c.label));
          fs1.appendChild(lab);
        });
        form.appendChild(fs1);

        var fs2 = el('fieldset');
        fs2.appendChild(el('legend', null, 'Supporting clues · up to ' + R.maxEvidence));
        clueOrder.forEach(function (id) {
          var lab = el('label', { class: 'choice' });
          var inp = el('input', { type: 'checkbox', value: id });
          inp.checked = evidence.indexOf(id) >= 0;
          inp.addEventListener('change', function () {
            if (inp.checked) {
              if (evidence.length >= R.maxEvidence) { inp.checked = false; toast({ text: 'Pick up to ' + R.maxEvidence + ' clues.', key: 'form' }); return; }
              evidence.push(id);
            } else evidence = evidence.filter(function (e) { return e !== id; });
          });
          var txt = el('span'); txt.appendChild(el('strong', null, level.clues[id].title)); txt.appendChild(el('br'));
          txt.appendChild(el('span', { class: 'muted' }, level.clues[id].text));
          lab.appendChild(inp); lab.appendChild(txt);
          fs2.appendChild(lab);
        });
        form.appendChild(fs2);

        if (result) form.appendChild(el('div', { class: 'feedback', role: 'alert' }, 'Not quite. ' + result.feedback));
        var row = el('div', { class: 'actions' });
        row.appendChild(el('button', { type: 'submit', class: 'btn primary block' }, 'Submit explanation'));
        if (result && result.offerHint) row.appendChild(btn('Get a hint', 'block', openHints));
        form.appendChild(row);
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          if (!cause) { toast({ text: 'Choose a cause first.', key: 'form' }); return; }
          if (!evidence.length) { toast({ text: 'Choose at least one supporting clue.', key: 'form' }); return; }
          result = puzzle.validate(cause, evidence);
          save();
          syncAll();
          if (!result.correct) {
            var fb = document.querySelector('.feedback');
            if (fb) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        });
        body.appendChild(form);
      }
    });
  }

  function renderSolved(body) {
    body.appendChild(el('div', { class: 'feedback good' }, 'Mystery solved.'));
    body.appendChild(el('p', null, level.resolution.explanation));
    if (level.resolution.epilogue) body.appendChild(el('p', { class: 'muted' }, level.resolution.epilogue));
    var row = el('div', { class: 'actions' });
    row.appendChild(btn('Back to the scene', 'primary', function () { sheets.close(); }));
    row.appendChild(btn('Play again', '', function () { sheets.dismiss(); resetGame(); }));
    body.appendChild(row);
  }

  function openMenu() {
    sheets.open({
      eyebrow: 'Menu', title: level.title,
      render: function (body) {
        body.appendChild(el('p', { class: 'muted' }, 'Tap objects to inspect them. Switch time at the bottom. Pinch or scroll to zoom, drag to pan.'));
        if (puzzle.state().solved) body.appendChild(el('div', { class: 'feedback good' }, 'Solved. ' + level.resolution.explanation));
        // Options (shared by all games).
        var opt = el('label', { class: 'option' });
        var cb = el('input', { type: 'checkbox', role: 'switch' });
        cb.checked = !!prefs.showOutlines;
        cb.addEventListener('change', function () {
          prefs.showOutlines = cb.checked;
          LM.store.save(PREFS_KEY, prefs);
          renderer.setShowOutlines(prefs.showOutlines);
        });
        opt.appendChild(el('span', null, 'Show object outlines'));
        opt.appendChild(cb);
        body.appendChild(opt);
        var row = el('div', { class: 'actions' });
        row.appendChild(btn('Reset level', 'danger block', function () {
          if (window.confirm('Reset the level? Clues and changes across time will be cleared.')) { sheets.dismiss(); resetGame(); }
        }));
        body.appendChild(row);
      }
    });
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
      var b = el('button', { type: 'button', class: 'chip', on: function () { inspect(o); } }, o.name);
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

  $('prompt').textContent = level.prompt;
  $('level-title').textContent = level.title;
  document.title = 'Curio · ' + level.title;

  $('time-a-label').textContent = PA.label;
  $('time-b-label').textContent = PB.label;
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
    else toast({ text: 'Welcome back. Your journal and changes across time are kept.', key: 'welcome' });
  });
})();
