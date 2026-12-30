/* App controller: wires core (world/puzzle), renderer, input and the UI shell. */
(function () {
  // The game page names its level: <body data-level="..." data-home="...">
  var level = LM.levels[document.body.dataset.level];
  if (!level) { document.body.textContent = 'Level not found: ' + document.body.dataset.level; return; }

  LM.ui.init({ home: document.body.dataset.home });
  var ui = LM.ui, el = ui.el, sheets = ui.sheets, toast = ui.toast;
  var $ = function (id) { return document.getElementById(id); };
  var T = LM.t; // display-time translation; level logic stays in English

  // Single-period scenes have no time switch.
  var PA = level.periods[0], PB = level.periods[1];
  function periodDef(id) { return PB && id === PB.id ? PB : PA; }
  var SAVE_KEY = 'lm.save.' + level.id;
  var world = LM.createWorld(level);
  var puzzle = LM.createPuzzle(level);
  world.setClueSource(puzzle.hasClue);
  var timers = [];
  var PREFS_KEY = 'lm.prefs'; // player options shared by all games
  var prefs = Object.assign({ showOutlines: false, disablePulseMarkers: false }, LM.store.load(PREFS_KEY) || {});
  var renderer, input, watching;

  /* ---------- persistence ---------- */
  function save() { LM.store.save(SAVE_KEY, { world: world.serialize(), puzzle: puzzle.serialize() }); }
  function restore() {
    var d = LM.store.load(SAVE_KEY);
    if (d) {
      if (level.legacySave && level.legacySave(d.world.facts) && !LM.store.load(SAVE_KEY + '.preInventory')) {
        LM.store.save(SAVE_KEY + '.preInventory', d);
      }
      world.load(d.world); puzzle.load(d.puzzle);
      if (level.migrate) level.migrate(world.state().facts, puzzle.state().clues, puzzle.state());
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
      toast({ kind: 'clue', title: T('newClue'), text: T(level.clues[c].title), onClick: openJournal, key: 'clue-' + c });
    });
  }

  function runAction(id) {
    var r = world.dispatch(id);
    if (!r) return null;
    if (r.item && level.inventory) {
      var bag = level.inventory;
      toast({ kind: 'inventory', icon: bag.icon, title: T(bag.added), text: T(bag.names[r.item]),
        key: 'inventory-' + r.item, onClick: function () { openCloseup('inventory'); } });
    }
    if (r.record) puzzle.recordAction(r.record);
    r.fresh = discover(r.clues);
    if (r.resolution) puzzle.validate(r.resolution, puzzle.state().clues);
    (r.schedule || []).forEach(function (s) {
      var timer = setTimeout(function () {
        timers = timers.filter(function (id) { return id !== timer; });
        var x = runAction(s.action);
        if (x) afterAction(x);
      }, s.after);
      timers.push(timer);
    });
    return r;
  }

  function afterAction(r) {
    if (watching && sheets.isOpen()) {
      var updates = discover(world.inspect(watching).clues);
      if (updates.length) {
        puzzle.markSeen(seenKey(watching));
        r.fresh = r.fresh.concat(updates);
      }
    }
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

  function syncAll(skipSave, keepPanel) {
    var view = world.view();
    renderer.setView(view);
    if (level.objective) {
      var objective = level.objective(world.state(), view, puzzle.hasClue, puzzle.state().solved);
      var text = T(objective || level.prompt);
      if ($('prompt').textContent !== text) $('prompt').textContent = text;
    }

    // Time control
    if (PB) {
      var onB = view.period === PB.id;
      $('time').dataset.on = onB ? 'b' : 'a';
      $('time-a').setAttribute('aria-checked', String(!onB));
      $('time-b').setAttribute('aria-checked', String(onB));
      $('time-a').tabIndex = onB ? -1 : 0;
      $('time-b').tabIndex = onB ? 0 : -1;
    }
    if (level.inventory) {
      var count = level.inventory.items(world.state().facts).length;
      $('inventory-count').textContent = count;
      $('inventory-count').hidden = !count;
    }
    // Journal badge
    var n = puzzle.state().clues.length, badge = $('clue-count');
    badge.textContent = n; badge.hidden = n === 0;
    $('btn-journal').setAttribute('aria-label', T(n === 1 ? 'journalCountOne' : 'journalCountMany', { n: n }));

    // Explain: always visible; answer controls stay behind the unlock check.
    var unlocked = puzzle.isUnlocked(), solved = puzzle.state().solved, prog = puzzle.progress();
    var b = $('btn-explain');
    b.classList.toggle('ready', unlocked && !solved);
    b.classList.toggle('solved', solved);
    $('explain-label').textContent = T(solved ? 'solved' : 'explain');
    var C = 2 * Math.PI * 9;
    var ring = $('explain-ring');
    ring.style.strokeDasharray = C;
    ring.style.strokeDashoffset = C * (1 - prog.done / prog.total);
    b.setAttribute('aria-label', solved ? T('mysterySolvedLabel') : unlocked ? T('explainMystery')
      : T('explainLocked', { a: prog.done, b: prog.total }));
    if (!level.resolution.inWorld && unlocked && unlockedShown === false && !solved) {
      b.classList.add('attn');
      setTimeout(function () {
        toast({ kind: 'success', title: T('ready'), text: T('seenEnough'), onClick: openAnswer, ms: 6000 });
      }, 1600);
    }
    unlockedShown = unlocked;

    buildObjectList();
    if (!keepPanel) sheets.refresh();
    if (!skipSave) save();
  }

  /* ---------- inspection ---------- */
  // Engine-wide rule: an object counts as "seen" only for the content it currently offers.
  // When an action elsewhere changes what inspecting it shows (new text, document or actions),
  // the signature changes, the object is unseen again and its pulse marker returns.
  // An object may also define seenVariant(view, hasClue, state) to add its own condition.
  function contentSignature(id) {
    var c = world.inspectAtRest(id) || {};
    // English source text, so the signature (and saved 'seen' state) does not depend on the language.
    var E = LM.i18n.en;
    var src = (E(c.title) || '') + '|' + (E(c.body) || '') + '|' +
      (c.doc ? JSON.stringify(E(c.doc)) : '') + '|' +
      (c.actions || []).map(function (a) { return a.id + (a.closeup ? '>' + a.closeup : ''); }).join(',') + '|' +
      (c.clues || []).join(',');
    var h = 5381; // djb2: short stable key for localStorage
    for (var i = 0; i < src.length; i++) h = ((h << 5) + h + src.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function seenKey(id) {
    var o = level.objects.filter(function (x) { return x.id === id; })[0];
    var variant = o && o.seenVariant ? o.seenVariant(world.view(), puzzle.hasClue, world.state()) : '';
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

  // Scene travel keeps world timers alive. Sheets own their own history entries.
  function showScene(id) {
    if (!world.setScene(id)) return;
    renderer.resetCamera();
    renderer.setHighlight(null);
    syncAll();
    toast({ text: T(level.scenes[id].name), key: 'scene' });
  }
  function travel(id) {
    if (level.scenes[world.state().scene].parent === id && history.state && history.state.lmScene) {
      history.back();
      return;
    }
    try { history.pushState({ lmScene: id }, ''); } catch (e) { /* local file */ }
    showScene(id);
  }

  function renderReading(body, doc, lines) {
    var page = el('article', { class: 'reading ' + (doc.style || '') + ' ' + world.state().period });
    lines.forEach(function (line) { page.appendChild(el('p', null, T(line))); });
    body.appendChild(page);
  }

  function inspect(obj) {
    puzzle.markSeen(seenKey(obj.id));
    if (obj.destination) return travel(obj.destination);
    watching = obj.watch ? obj.id : null;
    var info = world.inspect(obj.id);
    if (info.closeup) {
      openCloseup(info.closeup, info.body);
      puzzle.markSeen(seenKey(obj.id));
      save();
      return;
    }
    var fresh = discover(info.clues);
    puzzle.markSeen(seenKey(obj.id)); // clues just found may change its own content
    sheets.open({
      eyebrow: T(periodDef(world.state().period).label),
      title: T(info.title),
      onClose: function () { watching = null; },
      render: function (body) {
        var cur = world.inspect(obj.id); // reflects changes while open
        if (cur.doc) {
          body.appendChild(LM.docs.render(LM.i18n.deep(cur.doc), level.papers, obj.id + ':' + world.state().period));
        }
        if (cur.body) body.appendChild(el('p', null, T(cur.body)));
        (cur.documents || []).forEach(function (id) {
          var doc = level.closeups[id];
          body.appendChild(el('h3', null, T(doc.title)));
          renderReading(body, doc, doc.content(world.state()).lines);
        });
        fresh.forEach(function (c) {
          var p = el('div', { class: 'pill', html: ui.icon('book') });
          p.appendChild(document.createTextNode(T('addedToJournal', { t: T(level.clues[c].title) })));
          body.appendChild(p);
        });
        renderActions(body, cur.actions);
      }
    });
    syncAll();
  }

  /* Close-ups defined by the level: level.closeups[id] =
   * { title, image, alt, content(state) -> { body, actions[] } } */
  function openCloseup(id, context) {
    var c = level.closeups && level.closeups[id];
    if (!c) return;
    watching = null;
    if (c.clues) {
      var fresh = discover(c.clues);
      if (fresh.length) { syncAll(); clueToasts(fresh); }
    }
    var diagram = c.diagram && LM.imageDocument(LM.i18n.deep(c.diagram));
    sheets[c.document ? 'push' : 'open']({
      wide: !!c.diagram, instant: !!c.instant,
      onClose: c.onClose,
      eyebrow: T('closeUp'), title: T(c.title),
      render: function (body) {
        if (diagram) body.appendChild(diagram);
        if (c.image) {
          var src = typeof c.image === 'function' ? c.image(world.state()) : c.image;
          var img = el('img', { class: 'closeup-img', src: src, alt: T(c.alt || '') });
          if (c.imageClass) {
            var frame = el('div', { class: c.imageClass(world.state()) });
            frame.appendChild(img);
            body.appendChild(frame);
          } else body.appendChild(img);
        }
        if (context) body.appendChild(el('p', null, T(context)));
        var info = c.content(world.state());
        if (info.lines) renderReading(body, c, info.lines);
        if (info.body) body.appendChild(el('p', null, T(info.body)));
        renderActions(body, info.actions);
        // Keep focus and pointer capture on the instrument while saving each step.
        if (c.mount) c.mount(body, world.state().facts, function (action) {
          var result = runAction(action);
          if (!result) return;
          syncAll(false, true);
          return result;
        }, puzzle.hasClue);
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
      if (info) { info.setAttribute('aria-expanded', v ? 'true' : 'false'); info.setAttribute('aria-label', T(v ? 'hideDetails' : 'showDetails', { t: o.title })); }
    }
    if (o.text) {
      info = el('button', { type: 'button', class: 'card-info', html: '<span aria-hidden="true">i</span>' });
      info.addEventListener('click', function (e) { e.stopPropagation(); setFlip(!flipped); (flipped ? back : front).focus({ preventScroll: true }); });
      root.appendChild(info);
    }
    back.setAttribute('aria-label', o.title + '. ' + (o.text || '') + ' ' + T('tapToTurnBack'));
    back.addEventListener('click', function () { setFlip(false); });
    if (o.onPick) {
      front.setAttribute('aria-pressed', 'false');
      front.addEventListener('click', function () { o.onPick(root, front); });
    } else if (o.onRead) {
      front.setAttribute('aria-haspopup', 'dialog');
      front.addEventListener('click', o.onRead);
    } else if (o.text) {
      front.setAttribute('aria-label', o.title + (o.summary ? '. ' + o.summary : '') + '. ' + T('tapForDetails'));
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
  function tagFor(c) { return T('modality-' + c.modality); }
  // Card fields for a clue, translated for display.
  function clueCard(id, extra) {
    var c = level.clues[id];
    if (c.observation) c = Object.assign({}, c, c.observation(world.state()));
    return Object.assign({ key: id, title: T(c.title), summary: T(c.summary), text: T(c.text), image: c.image, tag: tagFor(c) }, extra);
  }

  /* ---------- journal / hints / answer ---------- */
  var journalFlips = {};
  function openJournal() {
    sheets.open({
      eyebrow: T('journal'), title: T(level.prompt), wide: true,
      render: function (body) {
        var ids = puzzle.state().clues, all = Object.keys(level.clues);
        if (!ids.length) body.appendChild(el('p', { class: 'muted' }, T('journalEmpty')));
        var grid = el('div', { class: 'cards', role: 'list' });
        ids.forEach(function (id) {
          var cell = el('div', { role: 'listitem' });
          var doc = level.clues[id].document;
          cell.appendChild(card(clueCard(id, {
            flipped: journalFlips,
            onRead: doc && function () { openCloseup(doc); }
          })));
          grid.appendChild(cell);
        });
        // Face-down placeholders for clues not found yet.
        var left = all.length - ids.length;
        for (var i = 0; i < left; i++) {
          var ph = el('div', { class: 'card placeholder', role: 'listitem', 'aria-label': T('undiscoveredClue') });
          if (level.cardBack) ph.appendChild(el('img', { src: level.cardBack, alt: '', loading: 'lazy' }));
          grid.appendChild(ph);
        }
        var space = el('div', { class: 'journal-grid' });
        space.appendChild(grid);
        if (level.journalDetail) level.journalDetail(body,world.state(),puzzle.hasClue);
        body.appendChild(space);
        body.appendChild(el('p', { class: 'muted small' }, T('journalFound', { a: ids.length, b: all.length })));
      }
    });
  }

  function openHints(onTop) {
    var depth = 0;
    sheets[onTop === true ? 'push' : 'open']({
      eyebrow: T('hints'), title: T('needNudge'), solid: true,
      render: function (body) {
        var contextual = level.contextHints && level.contextHints(world.state(), puzzle.hasClue);
        var hs = contextual ? contextual.slice(0,depth) : puzzle.hints();
        if (!hs.length) body.appendChild(el('p', { class: 'muted' }, T('hintsIntro')));
        hs.forEach(function (h, i) {
          var d = el('div', { class: 'hint' });
          d.appendChild(el('span', { class: 'n' }, String(i + 1)));
          d.appendChild(el('span', null, T(h)));
          body.appendChild(d);
        });
        var row = el('div', { class: 'actions' });
        if (contextual ? depth < contextual.length : puzzle.hasMoreHints()) {
          row.appendChild(btn(T(hs.length ? 'strongerHint' : 'showHint'), 'primary block', function () { if (contextual) depth++; else { puzzle.nextHint(); save(); } sheets.refresh(); }));
        } else body.appendChild(el('p', { class: 'muted small' }, T('allHints')));
        body.appendChild(row);
      }
    });
  }

  function openLocked() {
    var prog = puzzle.progress();
    sheets.open({
      eyebrow: T('explain'), title: T('notYet'),
      render: function (body) {
        var bar = el('div', { class: 'progress' }), fill = el('i');
        fill.style.width = (100 * prog.done / prog.total) + '%';
        bar.appendChild(fill); body.appendChild(bar);
        body.appendChild(el('p', { class: 'muted small' }, T('keyDiscoveries', { a: prog.done, b: prog.total })));
        var next = level.objective && level.objective(world.state(), world.view(), puzzle.hasClue, false);
        body.appendChild(el('p', null, T(next || 'keepExploring')));
        var row = el('div', { class: 'actions' });
        row.appendChild(btn(T('journal'), '', openJournal));
        row.appendChild(btn(T('getHint'), '', openHints));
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
    if (puzzle.state().solved) return sheets.open({ eyebrow: T('solved'), title: T(level.title), render: renderSolved });
    var R = level.resolution, result = null, cause = null, evidence = [];
    // Fresh random order each time the panel opens (kept stable while it stays open).
    var causeOrder = shuffle(R.causes.slice());
    var clueOrder = shuffle(puzzle.state().clues.slice());
    var flips = {}, shake = false, celebrating = false;
    sheets.open({
      eyebrow: T('explainMystery'), title: T(R.question), wide: true,
      render: function (body) {
        if (result && result.correct && !celebrating) return renderSolved(body);
        var form = el('form', { class: celebrating ? 'answer correct' : 'answer' });

        // Causes: single choice.
        var fs1 = el('fieldset'); fs1.appendChild(el('legend', null, T('cause')));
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
        fs2.appendChild(el('legend', null, T('supportingClues', { n: R.maxEvidence })));
        var g2 = el('div', { class: 'cards' });
        clueOrder.forEach(function (id) {
          var cd = card(clueCard(id, { flipped: flips,
            onPick: function (root) {
              if (celebrating) return;
              var i = evidence.indexOf(id);
              if (i >= 0) evidence.splice(i, 1);
              else {
                if (evidence.length >= R.maxEvidence) { toast({ text: T('pickUpTo', { n: R.maxEvidence }), key: 'form' }); return; }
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
        if (result && !result.correct) foot.appendChild(el('div', { class: 'feedback', role: 'alert' }, T('notQuite', { fb: T(result.feedback) })));
        if (celebrating) foot.appendChild(el('div', { class: 'feedback good', role: 'status' }, T('thatExplains')));
        var row = el('div', { class: 'actions' });
        if (!celebrating) row.appendChild(el('button', { type: 'submit', class: 'btn primary' }, T('submitExplanation')));
        if (result && result.offerHint && !celebrating) row.appendChild(btn(T('getHint'), '', function () { openHints(true); }));
        foot.appendChild(row);
        form.appendChild(foot);
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          if (!cause) { toast({ text: T('chooseCause'), key: 'form' }); return; }
          if (!evidence.length) { toast({ text: T('chooseEvidence'), key: 'form' }); return; }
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
    body.appendChild(el('div', { class: 'feedback good' }, T('mysterySolved')));
    body.appendChild(el('p', null, T(level.resolution.explanation)));
    if (level.resolution.epilogue) body.appendChild(el('p', { class: 'muted' }, T(level.resolution.epilogue)));
    var row = el('div', { class: 'actions' });
    row.appendChild(btn(T('backToScene'), 'primary', function () { sheets.close(); }));
    row.appendChild(btn(T('playAgain'), '', confirmReset));
    body.appendChild(row);
  }

  function openMenu() {
    sheets.open({
      eyebrow: T('menu'), title: T(level.title),
      render: function (body) {
        body.appendChild(el('p', { class: 'muted' }, T('menuHelp')));
        if (puzzle.state().solved) body.appendChild(el('div', { class: 'feedback good' }, T('solvedWith', { x: T(level.resolution.explanation) })));
        // Options (shared by all games).
        function addOption(key, onChange) {
          var opt = el('label', { class: 'option' });
          var cb = el('input', { type: 'checkbox', role: 'switch' });
          cb.checked = !!prefs[key];
          cb.addEventListener('change', function () {
            prefs[key] = cb.checked;
            LM.store.save(PREFS_KEY, prefs);
            if (onChange) onChange(cb.checked);
          });
          opt.appendChild(el('span', null, T(key)));
          opt.appendChild(cb);
          body.appendChild(opt);
        }
        addOption('showOutlines', function (enabled) { renderer.setShowOutlines(enabled); });
        addOption('disablePulseMarkers');
        var row = el('div', { class: 'actions' });
        row.appendChild(btn(T('resetLevel'), 'danger block', confirmReset));
        body.appendChild(row);
      }
    });
  }

  function langSwitch() {
    var g = el('div', { class: 'lang-switch', role: 'radiogroup', 'aria-label': T('language') });
    LM.i18n.langs.forEach(function (l) {
      var on = LM.i18n.lang() === l.id;
      g.appendChild(el('button', { type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', lang: l.id,
        'aria-label': l.name, on: function () { LM.i18n.set(l.id); } }, l.label));
    });
    return g;
  }

  function confirmReset() {
    if (!window.confirm(T('resetConfirm'))) return;
    sheets.dismiss();
    clearTimers();
    world.reset(); puzzle.reset(); journalFlips = {};
    LM.store.clear(SAVE_KEY);
    renderer.resetCamera();
    unlockedShown = null;
    beginLevel();
  }

  function beginLevel() {
    // Leaving during the story should not turn an unopened level into a saved game.
    syncAll(true);
    function start() {
      var r = runAction('intro-start');
      if (r) afterAction(r);
      else save();
    }
    if (!level.story) return start();
    sheets.open({
      eyebrow: 'Curio', title: T(level.title), solid: true,
      render: function (body) {
        body.appendChild(el('p', null, T(level.story)));
        body.appendChild(btn(T({ en: 'Begin investigation', uk: 'Розпочати розслідування' }),
          'primary block', function () { sheets.close(); }));
      },
      onClose: start
    });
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
  if (level.objective) $('prompt').setAttribute('aria-live', 'polite');
  $('level-title').textContent = T(level.title);
  document.title = 'Curio · ' + T(level.title);

  if (PB) {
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
  } else {
    $('time').style.display = 'none';
    $('time').nextElementSibling.style.display = 'none';
  }
  if (level.inventory) {
    var bag = el('button', { type:'button', id:'btn-inventory', class:'icon-btn',
      'aria-label':T(level.inventory.title), title:T(level.inventory.title), html:level.inventory.icon,
      on:function () { openCloseup('inventory'); } });
    bag.appendChild(el('span', { id:'inventory-count', class:'badge', hidden:true }));
    $('btn-journal').before(bag);
  }
  $('btn-journal').addEventListener('click', openJournal);
  $('btn-hint').addEventListener('click', openHints);
  $('btn-explain').addEventListener('click', function () { this.classList.remove('attn'); openAnswer(); });
  $('btn-menu').before(langSwitch());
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
    }, function markerCleared(id) {
      if (prefs.disablePulseMarkers || sheets.isOpen()) return true;
      // o.settled(view, hasClue): nothing left to do with this object here, so it never shows a marker.
      var o = level.objects.filter(function (x) { return x.id === id; })[0];
      // A time-limited, undiscovered clue can still be collected after solving.
      if (o && o.pendingClue && o.pendingClue(world.view(), puzzle.hasClue)) return false;
      if (puzzle.state().solved) return true;
      // Overview links can follow the same markers as the room contents.
      // Navigation never counts as a task or recurses into another room.
      if (o && o.tracksRoom && o.destination) {
        var view = world.view();
        return level.objects.every(function (child) {
          return child.scene !== o.destination || child.destination ||
            child.periods.indexOf(view.period) < 0 || (child.when && !child.when(view)) ||
            markerCleared(child.id);
        });
      }
      if (o && o.settled && o.settled(world.view(), puzzle.hasClue)) return true;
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
    if (level.objective && window.ResizeObserver) {
      new ResizeObserver(fitInsets).observe(document.querySelector('.topbar'));
    }

    var resumed = restore();
    if (level.scenes) {
      if (history.state && history.state.lmScene) world.setScene(history.state.lmScene);
      window.addEventListener('popstate', function (e) {
        if (sheets.isOpen() || (e.state && e.state.lmSheet)) return;
        showScene((e.state && e.state.lmScene) || level.startScene);
      }, true);
      document.addEventListener('keydown', function (e) {
        var parent = level.scenes[world.state().scene].parent;
        if (parent && e.key === 'Escape' && !e.defaultPrevented && !sheets.isOpen()) travel(parent);
      });
    }
    renderer.setView(world.view(), true);
    if (!resumed) beginLevel();
    else {
      syncAll();
      toast({ text: T('welcomeBack'), key: 'welcome' });
    }
  });
})();
