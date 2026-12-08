/* Localisation core. Every piece of player-facing text is written once, with all its languages side by side:
 *   { en: 'New clue', uk: 'Нова зачіпка' }
 * - Level files put these objects inline (title, labels, bodies, document lines...).
 * - Engine and home page text lives in shared tables (engine/strings.js, home/strings.js), registered with
 *   LM.i18n.strings({ id: { en, uk } }) and looked up by id: LM.t('newClue').
 * LM.t(x, vars) accepts either form; plain strings with no table entry are returned unchanged.
 * Missing languages fall back to English. Placeholders: LM.t('pageOf', { a: 1, n: 4 }) with '{a}' in the text.
 * Level logic keeps working on these objects; translation happens only where text is shown, so save data,
 * clue IDs and pulse-marker signatures (built from the English text, LM.i18n.en) do not depend on the language.
 * No DOM access except reading/writing the saved choice. Load this file before anything that calls LM.t. */
window.LM = window.LM || {};
(function () {
  var KEY = 'lm.lang';
  var LANGS = [{ id: 'en', label: 'EN', name: 'English' }, { id: 'uk', label: 'UA', name: 'Українська' }];
  var table = {};
  var lang = 'en';
  try { var saved = window.localStorage.getItem(KEY); if (saved === 'uk' || saved === 'en') lang = saved; } catch (e) { /* ignore */ }
  if (document.documentElement) document.documentElement.lang = lang;
  function fill(s, vars) {
    if (!vars) return s;
    return s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? String(vars[k]) : m; });
  }
  function isText(v) { return !!v && typeof v === 'object' && !Array.isArray(v) && typeof v.en === 'string'; }
  function pick(v, l) {
    if (typeof v === 'string' && table[v]) v = table[v];
    if (isText(v)) return v[l] || v.en;
    return v;
  }
  function t(v, vars) {
    if (v == null || v === '') return v;
    var s = pick(v, lang);
    return typeof s === 'string' ? fill(s, vars) : s;
  }
  // Translate every text inside a plain object/array (documents: lines, page titles, labels).
  function deep(v) {
    if (typeof v === 'string' || isText(v)) return t(v);
    if (Array.isArray(v)) return v.map(deep);
    if (v && typeof v === 'object') {
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = k === 'style' ? v[k] : deep(v[k]); });
      return o;
    }
    return v;
  }
  // English source of a text (or of every text inside a structure): stable keys for signatures.
  function en(v) {
    if (typeof v === 'string' || isText(v)) return pick(v, 'en');
    if (Array.isArray(v)) return v.map(en);
    if (v && typeof v === 'object') {
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = en(v[k]); });
      return o;
    }
    return v;
  }
  LM.i18n = {
    langs: LANGS,
    lang: function () { return lang; },
    /* Register shared texts by id: { newClue: { en: 'New clue', uk: 'Нова зачіпка' } }. */
    strings: function (map) { Object.assign(table, map); },
    /* Save the choice and reload so every screen re-renders in the new language. */
    set: function (l) {
      if (l === lang) return;
      try { window.localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
      window.location.reload();
    },
    deep: deep,
    en: en
  };
  LM.t = t;
})();
