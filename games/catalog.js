/* List of playable mysteries for the home page. Add one entry per folder in games/.
 * Card text is written with every language side by side ({ en, uk }), like level text. */
window.LM = window.LM || {};
LM.catalog = [
  {
    id: 'lantern-in-the-wind',
    title: { en: "The Caretaker's Lantern", uk: 'Ліхтар доглядача' },
    prompt: { en: 'Why does the shrine lantern keep going out?', uk: 'Чому ліхтар біля святилища постійно гасне?' },
    path: 'games/lantern-in-the-wind/index.html',
    thumbnail: 'games/lantern-in-the-wind/assets/thumbnail.jpg',
    difficulty: 0 // 0–3 in half-star steps
  },
  {
    id: 'thirteenth-chime',
    title: { en: 'The Thirteenth Chime', uk: 'Тринадцятий удар' },
    prompt: { en: 'Why does the clock strike thirteen and the square go dark?', uk: 'Чому годинник б’є тринадцять разів, а площа поринає в темряву?' },
    path: 'games/thirteenth-chime/index.html',
    thumbnail: 'games/thirteenth-chime/assets/square-present.jpg',
    difficulty: 0.5
  }
];
