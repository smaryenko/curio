/* Core runtime: world state, timeline, puzzle progress, persistence.
 * No DOM access except the isolated localStorage adapter at the bottom. */
window.LM = window.LM || {};

(function () {
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // Mulberry32. Keep this stream stable for saved games. For puzzle variation only.
  LM.runRandomV1 = function (seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) >>> 0;
      var n = Math.imul(seed ^ (seed >>> 15), seed | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Shared by the game controller and standalone room previews.
  LM.contentSignature = function(c) {
    // English source text, so the signature (and saved 'seen' state) does not depend on the language.
    var E = LM.i18n.en;
    var src = (E(c.title) || '') + '|' + (E(c.body) || '') + '|' +
      (c.doc ? JSON.stringify(E(c.doc)) : '') + '|' +
      (c.actions || []).map(function (a) { return a.id + (a.closeup ? '>' + a.closeup : ''); }).join(',') + '|' +
      (c.clues || []).join(',');
    var h = 5381; // djb2: short stable key for localStorage
    for (var i = 0; i < src.length; i++) h = ((h << 5) + h + src.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  };

  /* ---------- World + timeline ---------- */
  LM.createWorld = function (level) {
    var s;
    // Read-only view of the player's discoveries (set by the app from the puzzle), so a level can
    // offer an action only once the player has the clues that make it meaningful.
    var hasClue = function () { return false; };
    // level.transient: short-lived state (e.g. a flame) that resets whenever time changes.
    var transient = level.transient || {};
    function resetTransient() { Object.assign(s, clone(transient)); }
    function init() {
      var previous = s && s.facts;
      s = { period: level.startPeriod, facts: clone(level.initialFacts) };
      if (level.startRun) level.startRun(s.facts, previous);
      if (level.scenes) s.scene = level.startScene;
      resetTransient();
    }
    init();

    return {
      state: function () { return s; },
      view: function () { return level.derive(s.period, s.facts, s); },
      setScene: function (id) {
        if (!level.scenes || !level.scenes[id] || s.scene === id) return false;
        s.scene = id;
        return true;
      },
      setPeriod: function (p) {
        if (p === s.period) return false;
        s.period = p;
        resetTransient();
        return true;
      },
      setClueSource: function (fn) { hasClue = fn; },
      dispatch: function (actionId) {
        var fn = level.actions[actionId];
        if (!fn) return null;
        return fn(s, level.derive(s.period, s.facts, s), { hasClue: hasClue }) || null;
      },
      inspect: function (objectId) {
        return level.inspect(objectId, Object.assign({}, s, { view: this.view(), hasClue: hasClue }));
      },
      // Same as inspect, but with transient state (flames, intro) at its resting values: used to decide
      // whether an object has new content, so short-lived animations never toggle its pulse marker.
      inspectAtRest: function (objectId) {
        var rest = Object.assign({}, s, clone(transient), { hasClue: hasClue });
        rest.view = level.scenes ? level.derive(rest.period, rest.facts, rest) : this.view();
        return level.inspect(objectId, rest);
      },
      objectsHere: function () {
        var v = this.view();
        return level.objects.filter(function (o) {
          // o.busy(state): true while a scripted moment plays; the object can't be tapped until it ends.
          return (!o.scene || o.scene === s.scene) && o.periods.indexOf(s.period) >= 0 && (!o.when || o.when(v)) && (!level.available || level.available(o, v, hasClue)) && (!o.busy || !o.busy(s));
        }).map(function (o) {
          // o.place(view) may return { dot, shape } when the object looks different in some plates.
          var p = o.place && o.place(v);
          return p ? Object.assign({}, o, p) : o;
        });
      },
      reset: init,
      serialize: function () { return { period: s.period, facts: clone(s.facts) }; },
      load: function (d) {
        if (!d) return;
        if (d.period) s.period = d.period;
        if (d.facts) s.facts = Object.assign(clone(level.initialFacts), d.facts);
        resetTransient();
      }
    };
  };

  /* ---------- Puzzle: clues, unlock, hints, validation ---------- */
  LM.createPuzzle = function (level) {
    var p;
    var R = level.resolution;
    function init() { p = { clues: [], actions: [], seen: [], hintLevel: 0, wrong: 0, solved: false }; }
    init();

    function has(list, id) { return list.indexOf(id) >= 0; }

    return {
      state: function () { return p; },
      discover: function (id) {
        if (!level.clues[id] || has(p.clues, id)) return false;
        p.clues.push(id);
        return true;
      },
      hasClue: function (id) { return has(p.clues, id); },
      /* Count of unlock requirements met, without revealing which ones. */
      progress: function () {
        var reqs = R.unlock.requiredClues.map(function (c) { return has(p.clues, c); })
          .concat(R.unlock.requiredActions.map(function (a) { return has(p.actions, a); }));
        return { done: reqs.filter(Boolean).length, total: reqs.length };
      },
      recordAction: function (id) { if (!has(p.actions, id)) p.actions.push(id); },
      markSeen: function (key) { if (!has(p.seen, key)) p.seen.push(key); },
      isSeen: function (key) { return has(p.seen, key); },
      isUnlocked: function () {
        return R.unlock.requiredClues.every(function (c) { return has(p.clues, c); }) &&
               R.unlock.requiredActions.every(function (a) { return has(p.actions, a); });
      },
      nextHint: function () {
        if (p.hintLevel < level.hints.length) p.hintLevel++;
        return level.hints.slice(0, p.hintLevel);
      },
      hints: function () { return level.hints.slice(0, p.hintLevel); },
      hasMoreHints: function () { return p.hintLevel < level.hints.length; },
      /* Validate by stable IDs. Evidence must be discovered. */
      validate: function (causeId, evidence) {
        if (!this.isUnlocked() || p.solved) return { correct: false, feedback: '' };
        evidence = (evidence || []).filter(function (e) { return has(p.clues, e); });
        var res;
        if (causeId !== R.correctCause) {
          var c = R.causes.filter(function (x) { return x.id === causeId; })[0];
          res = { correct: false, feedback: c && c.feedback ? c.feedback : 'wrongCause' };
        } else {
          var ok = R.acceptableEvidenceSets.some(function (set) {
            return set.every(function (e) { return has(evidence, e); });
          });
          res = ok ? { correct: true, feedback: R.explanation } : { correct: false, feedback: R.evidenceFeedback };
        }
        if (res.correct) p.solved = true; else p.wrong++;
        res.offerHint = !res.correct && p.wrong >= R.hintAfterWrong && this.hasMoreHints();
        return res;
      },
      reset: init,
      serialize: function () { return clone(p); },
      load: function (d) { if (d) p = Object.assign({ clues: [], actions: [], seen: [], hintLevel: 0, wrong: 0, solved: false }, d); }
    };
  };

  /* ---------- Persistence adapter (swap for native storage later) ---------- */
  LM.store = {
    load: function (key) {
      try { return JSON.parse(window.localStorage.getItem(key) || 'null'); } catch (e) { return null; }
    },
    save: function (key, data) {
      try { window.localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* storage unavailable */ }
    },
    clear: function (key) {
      try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
    }
  };
})();
