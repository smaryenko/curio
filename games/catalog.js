/* List of playable mysteries. Add one entry per folder in games/. */
window.LM = window.LM || {};
LM.catalog = [
  {
    id: 'lantern-in-the-wind',
    title: 'The Lantern in the Wind',
    prompt: 'Why does the shrine lantern keep going out, even though the night is calm?',
    path: 'games/lantern-in-the-wind/index.html',
    thumbnail: 'games/lantern-in-the-wind/assets/thumbnail.jpg',
    length: '5–10 min',
    // Translated card text for the home page (the level's own strings live in its .uk.js file).
    i18n: { uk: { title: 'Ліхтар на вітрі',
      prompt: 'Чому ліхтар біля святилища раз у раз гасне, хоча ніч безвітряна?', length: '5–10 хв' } }
  }
];
