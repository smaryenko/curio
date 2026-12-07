/* Localisation. English text is the key: LM.t('New clue') returns the Ukrainian string when the
 * language is 'uk', otherwise the English text itself. Placeholders: LM.t('Page {a} of {n}', { a: 1, n: 4 }).
 * Level logic keeps producing English; translation happens only where text is shown, so save data,
 * clue IDs and pulse-marker signatures do not depend on the language.
 * Levels and the home page add their own strings with LM.i18n.add('uk', { ... }).
 * No DOM access except reading/writing the saved choice. Load this file before anything that calls LM.t. */
window.LM = window.LM || {};

(function () {
  var KEY = 'lm.lang';
  var LANGS = [{ id: 'en', label: 'EN', name: 'English' }, { id: 'uk', label: 'UA', name: 'Українська' }];
  var dict = { uk: {} };
  var lang = 'en';
  try { var saved = window.localStorage.getItem(KEY); if (saved === 'uk' || saved === 'en') lang = saved; } catch (e) { /* ignore */ }
  if (document.documentElement) document.documentElement.lang = lang;

  function fill(s, vars) {
    if (!vars) return s;
    return s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? String(vars[k]) : m; });
  }
  function t(s, vars) {
    if (s == null || s === '') return s;
    var d = dict[lang];
    return fill((d && d[s]) || s, vars);
  }
  // Translate every string inside a plain object/array (documents: lines, page titles, labels).
  function deep(v) {
    if (typeof v === 'string') return t(v);
    if (Array.isArray(v)) return v.map(deep);
    if (v && typeof v === 'object') {
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = k === 'style' ? v[k] : deep(v[k]); });
      return o;
    }
    return v;
  }

  LM.i18n = {
    langs: LANGS,
    lang: function () { return lang; },
    add: function (l, map) { dict[l] = Object.assign(dict[l] || {}, map); },
    /* Save the choice and reload so every screen re-renders in the new language. */
    set: function (l) {
      if (l === lang) return;
      try { window.localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
      window.location.reload();
    },
    deep: deep
  };
  LM.t = t;

  /* ---------- shared engine + home page strings ---------- */
  LM.i18n.add('uk', {
    // HUD shell
    'Diorama scene. Tap objects to inspect them. Pinch or scroll to zoom, drag to pan.':
      'Сцена-діорама. Торкайтеся предметів, щоб оглянути їх. Зведіть пальці або прокрутіть, щоб наблизити; потягніть, щоб зсунути.',
    'All mysteries': 'Усі таємниці',
    'Menu': 'Меню',
    'Zoom in': 'Наблизити',
    'Zoom out': 'Віддалити',
    'Objects in the scene': 'Предмети в сцені',
    'Game controls': 'Керування грою',
    'Time period': 'Період часу',
    'Journal': 'Нотатник',
    'Hints': 'Підказки',
    'Explain': 'Пояснити',
    'Close': 'Закрити',

    // Game flow
    'New clue': 'Нова зачіпка',
    'Journal, {n} clue': 'Нотатник, зачіпок: {n}',
    'Journal, {n} clues': 'Нотатник, зачіпок: {n}',
    'Solved': 'Розгадано',
    'Mystery solved': 'Таємницю розгадано',
    'Explain the mystery': 'Поясніть таємницю',
    'Explain the mystery, locked. {a} of {b} key discoveries made':
      'Пояснення поки закрите. Ключових відкриттів: {a} з {b}',
    'Ready': 'Готово',
    'You have seen enough to explain the mystery.': 'Ви побачили достатньо, щоб пояснити таємницю.',
    'Added to journal · {t}': 'Додано в нотатник · {t}',
    'Close-up': 'Зблизька',
    'Welcome back. Your journal and changes across time are kept.':
      'З поверненням. Ваш нотатник і зміни в часі збережено.',

    // Cards
    'Show details: {t}': 'Показати деталі: {t}',
    'Hide details: {t}': 'Сховати деталі: {t}',
    'Tap to turn back.': 'Торкніться, щоб перевернути назад.',
    'Tap for details.': 'Торкніться, щоб побачити деталі.',
    'document': 'документ',
    'visual': 'видиме',
    'environmental': 'довкілля',
    'interactive': 'дія',
    'audio': 'звук',
    'Undiscovered clue': 'Ще не знайдена зачіпка',

    // Journal
    'Nothing noted yet. Tap things in the scene to look closer.':
      'Поки нічого не записано. Торкайтеся предметів у сцені, щоб роздивитися їх.',
    '{a} of {b} clues found. These are observations. What they mean is up to you.':
      'Знайдено зачіпок: {a} з {b}. Це лише спостереження. Що вони означають, вирішувати вам.',

    // Hints
    'Need a nudge?': 'Трохи допомогти?',
    'Hints are optional and free. Each one is a little more direct.':
      'Підказки необов’язкові й нічого не коштують. Кожна наступна трохи прямолінійніша.',
    'A stronger hint': 'Сильніша підказка',
    'Show a hint': 'Показати підказку',
    'That is every hint.': 'Це всі підказки.',
    'Get a hint': 'Отримати підказку',

    // Explain / answer
    'Not yet': 'Ще ні',
    '{a} of {b} key discoveries': 'Ключових відкриттів: {a} з {b}',
    'Keep exploring. Try changing something in another time, then check what happened.':
      'Досліджуйте далі. Спробуйте змінити щось в іншому часі, а тоді перевірте, що сталося.',
    'Cause': 'Причина',
    'Supporting clues · up to {n}': 'Зачіпки на підтвердження · до {n}',
    'Pick up to {n} clues.': 'Можна вибрати щонайбільше {n}.',
    'Not quite. {fb}': 'Не зовсім. {fb}',
    'That explains it.': 'Саме так.',
    'Submit explanation': 'Підтвердити пояснення',
    'Choose a cause first.': 'Спершу виберіть причину.',
    'Choose at least one supporting clue.': 'Виберіть хоча б одну зачіпку на підтвердження.',
    'That does not fit what you found.': 'Це не узгоджується з тим, що ви знайшли.',
    'Mystery solved.': 'Таємницю розгадано.',
    'Back to the scene': 'Повернутися до сцени',
    'Play again': 'Зіграти ще раз',

    // Menu
    'Tap objects to inspect them. Switch time at the bottom. Pinch or scroll to zoom, drag to pan.':
      'Торкайтеся предметів, щоб оглянути їх. Час перемикається внизу. Зведіть пальці або прокрутіть, щоб наблизити; потягніть, щоб зсунути.',
    'Solved. {x}': 'Розгадано. {x}',
    'Show object outlines': 'Показувати контури предметів',
    'Language': 'Мова',
    'Reset level': 'Почати рівень заново',
    'Reset the level? Clues and changes across time will be cleared.':
      'Почати рівень заново? Зачіпки й зміни в часі буде стерто.',

    // Documents (books)
    '‹ Previous': '‹ Назад',
    'Next ›': 'Далі ›',
    'Page {a} of {n}': 'Сторінка {a} з {n}',
    'Pages {a}–{z} of {n}': 'Сторінки {a}–{z} з {n}',
    'Book': 'Книга',

    // Home page
    'Curio · Little Mysteries': 'Curio · Маленькі таємниці',
    'little mysteries': 'маленькі таємниці',
    'Tiny worlds with a question. Look closely, change the past, and explain what happened.':
      'Крихітні світи із запитанням. Придивіться, змініть минуле й поясніть, що сталося.',
    'Mysteries': 'Таємниці',
    'Curio · little mysteries': 'Curio · маленькі таємниці',
    'Play →': 'Грати →',
    '{n} min': '{n} хв',
    'Difficulty {d} of 3': 'Складність {d} з 3'
  });
})();
