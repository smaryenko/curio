/* Engine UI text, shared by every level. One entry per text, all languages together.
 * Used as LM.t('id'). Level text lives in each level's own file; home page text in home/strings.js. */
LM.i18n.strings({
  // HUD shell
  sceneLabel: { en: 'Diorama scene. Tap objects to inspect them. Pinch or scroll to zoom, drag to pan.',
    uk: 'Сцена-діорама. Торкайтеся предметів, щоб оглянути їх. Зведіть пальці або прокрутіть, щоб наблизити; потягніть, щоб зсунути.' },
  allMysteries: { en: 'All mysteries', uk: 'Усі таємниці' },
  menu: { en: 'Menu', uk: 'Меню' },
  zoomIn: { en: 'Zoom in', uk: 'Наблизити' },
  zoomOut: { en: 'Zoom out', uk: 'Віддалити' },
  objectsInScene: { en: 'Objects in the scene', uk: 'Предмети в сцені' },
  gameControls: { en: 'Game controls', uk: 'Керування грою' },
  timePeriod: { en: 'Time period', uk: 'Період часу' },
  journal: { en: 'Journal', uk: 'Нотатник' },
  hints: { en: 'Hints', uk: 'Підказки' },
  explain: { en: 'Explain', uk: 'Пояснити' },
  close: { en: 'Close', uk: 'Закрити' },

  // Game flow
  newClue: { en: 'New clue', uk: 'Нова зачіпка' },
  journalCountOne: { en: 'Journal, {n} clue', uk: 'Нотатник, зачіпок: {n}' },
  journalCountMany: { en: 'Journal, {n} clues', uk: 'Нотатник, зачіпок: {n}' },
  solved: { en: 'Solved', uk: 'Розгадано' },
  mysterySolvedLabel: { en: 'Mystery solved', uk: 'Таємницю розгадано' },
  explainMystery: { en: 'Explain the mystery', uk: 'Поясніть таємницю' },
  explainLocked: { en: 'Explain the mystery, locked. {a} of {b} key discoveries made',
    uk: 'Пояснення поки закрите. Ключових відкриттів: {a} з {b}' },
  ready: { en: 'Ready', uk: 'Готово' },
  seenEnough: { en: 'You have seen enough to explain the mystery.', uk: 'Ви побачили достатньо, щоб пояснити таємницю.' },
  addedToJournal: { en: 'Added to journal · {t}', uk: 'Додано в нотатник · {t}' },
  closeUp: { en: 'Close-up', uk: 'Зблизька' },
  welcomeBack: { en: 'Welcome back. Your journal and changes across time are kept.',
    uk: 'З поверненням. Ваш нотатник і зміни в часі збережено.' },

  // Cards
  showDetails: { en: 'Show details: {t}', uk: 'Показати деталі: {t}' },
  hideDetails: { en: 'Hide details: {t}', uk: 'Сховати деталі: {t}' },
  tapToTurnBack: { en: 'Tap to turn back.', uk: 'Торкніться, щоб перевернути назад.' },
  tapForDetails: { en: 'Tap for details.', uk: 'Торкніться, щоб побачити деталі.' },
  // Clue modality tags (id = 'modality-' + clue.modality)
  'modality-text': { en: 'document', uk: 'документ' },
  'modality-visual': { en: 'visual', uk: 'видиме' },
  'modality-environmental': { en: 'environmental', uk: 'довкілля' },
  'modality-interactive': { en: 'interactive', uk: 'дія' },
  undiscoveredClue: { en: 'Undiscovered clue', uk: 'Ще не знайдена зачіпка' },

  // Journal
  journalEmpty: { en: 'Nothing noted yet. Tap things in the scene to look closer.',
    uk: 'Поки нічого не записано. Торкайтеся предметів у сцені, щоб роздивитися їх.' },
  journalFound: { en: '{a} of {b} clues found. These are observations. What they mean is up to you.',
    uk: 'Знайдено зачіпок: {a} з {b}. Це лише спостереження. Що вони означають, вирішувати вам.' },

  // Hints
  needNudge: { en: 'Need a nudge?', uk: 'Трохи допомогти?' },
  hintsIntro: { en: 'Hints are optional and free. Each one is a little more direct.',
    uk: 'Підказки необов’язкові й нічого не коштують. Кожна наступна трохи прямолінійніша.' },
  strongerHint: { en: 'A stronger hint', uk: 'Сильніша підказка' },
  showHint: { en: 'Show a hint', uk: 'Показати підказку' },
  allHints: { en: 'That is every hint.', uk: 'Це всі підказки.' },
  getHint: { en: 'Get a hint', uk: 'Отримати підказку' },

  // Explain / answer
  notYet: { en: 'Not yet', uk: 'Ще ні' },
  keyDiscoveries: { en: '{a} of {b} key discoveries', uk: 'Ключових відкриттів: {a} з {b}' },
  keepExploring: { en: 'Keep exploring. Try changing something in another time, then check what happened.',
    uk: 'Досліджуйте далі. Спробуйте змінити щось в іншому часі, а тоді перевірте, що сталося.' },
  cause: { en: 'Cause', uk: 'Причина' },
  supportingClues: { en: 'Supporting clues · up to {n}', uk: 'Зачіпки на підтвердження · до {n}' },
  pickUpTo: { en: 'Pick up to {n} clues.', uk: 'Можна вибрати щонайбільше {n}.' },
  notQuite: { en: 'Not quite. {fb}', uk: 'Не зовсім. {fb}' },
  thatExplains: { en: 'That explains it.', uk: 'Саме так.' },
  submitExplanation: { en: 'Submit explanation', uk: 'Підтвердити пояснення' },
  chooseCause: { en: 'Choose a cause first.', uk: 'Спершу виберіть причину.' },
  chooseEvidence: { en: 'Choose at least one supporting clue.', uk: 'Виберіть хоча б одну зачіпку на підтвердження.' },
  wrongCause: { en: 'That does not fit what you found.', uk: 'Це не узгоджується з тим, що ви знайшли.' },
  mysterySolved: { en: 'Mystery solved.', uk: 'Таємницю розгадано.' },
  backToScene: { en: 'Back to the scene', uk: 'Повернутися до сцени' },
  playAgain: { en: 'Play again', uk: 'Зіграти ще раз' },

  // Menu
  menuHelp: { en: 'Tap objects to inspect them. Switch time at the bottom. Pinch or scroll to zoom, drag to pan.',
    uk: 'Торкайтеся предметів, щоб оглянути їх. Час перемикається внизу. Зведіть пальці або прокрутіть, щоб наблизити; потягніть, щоб зсунути.' },
  solvedWith: { en: 'Solved. {x}', uk: 'Розгадано. {x}' },
  disablePulseMarkers: { en: 'Disable pulse markers', uk: 'Вимкнути пульсуючі позначки' },
  showOutlines: { en: 'Show object outlines', uk: 'Показувати контури предметів' },
  language: { en: 'Language', uk: 'Мова' },
  resetLevel: { en: 'Reset level', uk: 'Почати рівень заново' },
  resetConfirm: { en: 'Reset the level? Clues and changes across time will be cleared.',
    uk: 'Почати рівень заново? Зачіпки й зміни в часі буде стерто.' },

  // Documents (books)
  prevPage: { en: '‹ Previous', uk: '‹ Назад' },
  nextPage: { en: 'Next ›', uk: 'Далі ›' },
  pageOf: { en: 'Page {a} of {n}', uk: 'Сторінка {a} з {n}' },
  pagesOf: { en: 'Pages {a}–{z} of {n}', uk: 'Сторінки {a}–{z} з {n}' },
  book: { en: 'Book', uk: 'Книга' }
});
