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
    length: { en: '5–10 min', uk: '5–10 хв' },
    difficulty: 1 // out of 3
  }
];
