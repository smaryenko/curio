/* List of playable mysteries for the home page. Add one entry per folder in games/.
 * Card text is written with every language side by side ({ en, uk }), like level text. */
window.LM = window.LM || {};
LM.catalog = [
  {
    id: 'lantern-in-the-wind',
    description: { en: 'A lantern at a quiet shrine keeps going dark. What changed since the caretaker’s last visit?', uk: 'Біля святилища раз у раз гасне ліхтар. Що змінилося з останнього візиту доглядача?' },
    feature: { en: 'Start here to learn how to compare two moments in time and piece together clues in your logbook.', uk: 'Почніть із цієї історії, щоб навчитися порівнювати минуле й сьогодення та зіставляти знахідки в журналі.' },
    title: { en: "The Caretaker's Lantern", uk: 'Ліхтар доглядача' },
    prompt: { en: 'Why does the shrine lantern keep going out?', uk: 'Чому ліхтар біля святилища постійно гасне?' },
    path: 'games/lantern-in-the-wind/index.html',
    thumbnail: 'games/lantern-in-the-wind/assets/thumbnail.jpg',
    difficulty: 0 // 0–3 in half-star steps
  },
  {
    id: 'thirteenth-chime',
    description: { en: 'At midnight the tower clock strikes twelve, pauses, then strikes again. The square goes dark.', uk: 'Опівночі годинник на вежі б’є дванадцять разів. Пауза, ще один удар — і площа поринає в темряву.' },
    feature: { en: 'A trickier question of timing. Trace the order of events to find what links the clock and the lights.', uk: 'Тут важить кожна мить. Відтворіть послідовність подій, щоб знайти зв’язок між годинником і ліхтарями.' },
    title: { en: 'The Thirteenth Chime', uk: 'Тринадцятий удар' },
    prompt: { en: 'Why does the clock strike thirteen and the square go dark?', uk: 'Чому годинник б’є тринадцять разів, а площа поринає в темряву?' },
    path: 'games/thirteenth-chime/index.html',
    thumbnail: 'games/thirteenth-chime/assets/square-present.jpg',
    difficulty: 0.5
  },
  {
    id: 'the-last-transmission',
    description: { en: 'Years after the crew cut the power and left, ECHO-4 is sending a signal again.', uk: 'Екіпаж знеструмив «ЕХО-4» і покинув станцію багато років тому. Тепер вона знову подає сигнал.' },
    feature: { en: 'Stay in the present. Each device holds a clue to the next, and solving the last one gives you the answer.', uk: 'Усе відбувається в сьогоденні. Кожен прилад дає підказку до наступного, а остання головоломка розкриває таємницю.' },
    title: { en: 'The Last Transmission', uk: 'Остання передача' },
    prompt: { en: 'Why is ECHO-4 still transmitting?', uk: 'Чому «ЕХО-4» досі веде передачу?' },
    path: 'games/the-last-transmission/index.html',
    thumbnail: 'games/the-last-transmission/assets/station-v3.png',
    difficulty: 1
  },
  {
    id: 'the-building-that-runs-itself',
    title: { en: 'The Building That Runs Itself', uk: 'Будинок, що працює сам' },
    description: { en: 'The last residents left years ago. Upstairs, the beds are made and the table is set.', uk: 'Останні мешканці виїхали багато років тому. Нагорі застелені ліжка й накритий стіл.' },
    feature: { en: 'Explore seven rooms in the present. Follow clues between floors and recover four pieces of a brass mechanism.', uk: 'Дослідіть сім кімнат у сьогоденні. Зіставте знахідки з різних поверхів і зберіть чотири частини латунного механізму.' },
    prompt: { en: 'Who is keeping the Hearth ready?', uk: 'Хто підтримує «Вогнище» в готовності?' },
    path: 'games/the-building-that-runs-itself/index.html',
    thumbnail: 'games/the-building-that-runs-itself/assets/thumbnail.webp',
    difficulty: 1.5
  },
  {
    id: 'the-listening-reef',
    description: { en: 'Deep below the surface, a reef seems to answer every pulse from the observatory.', uk: 'У морських глибинах риф ніби відповідає на кожен імпульс обсерваторії.' },
    feature: { en: 'Your new backpack travels through time. Combine finds from different eras to solve puzzles more intricate than those in previous stories.', uk: 'Тепер у вас є рюкзак, що мандрує в часі. Поєднуйте знахідки з різних епох, щоб розв’язати складніші головоломки, ніж у попередніх історіях.' },
    title: { en: 'The Listening Reef', uk: 'Риф, що слухає' },
    prompt: { en: 'Why does the reef seem to answer the station?', uk: 'Чому здається, що риф відповідає станції?' },
    path: 'games/the-listening-reef/index.html',
    thumbnail: 'games/the-listening-reef/assets/station-present.jpg',
    difficulty: 2
  },
  {
    id: 'roman-conspiracy',
    title: { en: 'The Missing Register', uk: 'Зникла книга' },
    prompt: { en: 'The archive signed for a book. Why is its case empty?', uk: 'Архів розписався за книгу. Чому футляр порожній?' },
    description: { en: 'Rome, AD 120. A senator demands an audit. His own seal appears on the order that took the register away.', uk: 'Рим, 120 рік. Сенатор вимагає перевірки. На наказі про видачу книги стоїть його власна печатка.' },
    feature: { en: 'Spend four points a day exploring Rome. Follow the records and give Aelius your account.', uk: 'Досліджуйте Рим за чотири очки на день. Звірте записи й доповідайте Елію.' },
    path: 'games/roman-conspiracy/index.html',
    thumbnail: 'games/roman-conspiracy/assets/D3.webp',
    difficulty: 2.5
  }
];
