/* Shared paper art for in-world documents (see engine/docs.js).
 * Coordinates are in image pixels, measured on the source images.
 * Usage in a level:  papers: LM.paperSet('../../assets/paper/')
 */
(function () {
  var LM = window.LM = window.LM || {};
  LM.paperSet = function (base) {
    return {
      // Handmade sheet pinned to a board.
      note: {
        type: 'sheet', src: base + 'note-paper.jpg?v=2', size: [848, 1264],
        view: [40, 90, 770, 1090],
        text: [125, 250, 600, 730]
      },
      // Open ruled notebook with a ribbon down the spine.
      logbook: {
        type: 'book', src: base + 'logbook.jpg?v=2', size: [848, 1264],
        view: [40, 280, 775, 680],
        single: [425, 280, 390, 680],   // right-hand page, used on narrow screens
        spine: 430,
        pages: [[102, 305], [462, 296]], // [x, width] of each page's writing area
        rule: { first: 337, step: 23, count: 26 }
      }
    };
  };
})();
