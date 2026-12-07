/* List of playable mysteries. Add one entry per folder in games/. */
window.LM = window.LM || {};
LM.catalog = [
  {
    id: 'lantern-in-the-wind',
    title: "The Caretaker's Lantern",
    prompt: 'Why does the shrine lantern keep going out?',
    path: 'games/lantern-in-the-wind/index.html',
    thumbnail: 'games/lantern-in-the-wind/assets/thumbnail.jpg',
    length: '5–10 min',
    difficulty: 1, // out of 3
    // Translated card text for the home page (the level's own strings live in its .uk.js file).
    i18n: { uk: { title: 'Ліхтар доглядача',
      prompt: 'Чому ліхтар біля святилища постійно гасне?', length: '5–10 хв' } }
  }
];
