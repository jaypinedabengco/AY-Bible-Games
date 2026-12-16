/*
 * Zoom In - the deck.
 *
 * GENERATED. Do not edit by hand: change tools/zoom-in-art.json, run
 *
 *     node tools/fetch-art.js                         (only for a new painting)
 *     node tools/fetch-picture-verses.js zoom-in      (only if a proof's verse changed)
 *     node tools/make-zoom-in.js
 *
 * THE GAME. A famous painting of a Bible story, first at 8x on one detail
 * (its focus, as fractions of the width and height), then 4x, 2x and the whole
 * picture, then the answer. A team that names it scores what the level on
 * screen is worth: 4, 3, 2, then 1.
 *
 * WHAT HOLDS EVERY PICTURE UP. Every painting is public domain on Wikimedia
 * Commons, its author and licence recorded from the Commons API
 * (tools/zoom-in-credits.json, CREDITS.md); every one was looked at, whole and
 * at its focus, before it was kept; and every story is shown by a verse of the
 * passage, fetched from the KJV - checked by tests/zoom-in.test.js.
 */
window.DECK = {
  id: 'zoom-in',
  title: 'Zoom In',
  idPrefix: 'zi',   // shown on the projector, so it must never hint the answer
  shuffle: true,
  sessionSize: 10,
  languages: ['en'],
  imageDirs: ['images/'],
  howToPlay: [
    'A famous painting of a Bible story, starting very close up. Name the story.',
    'Each click zooms out: 4 points at the closest, then 3, 2, and 1 for the whole picture.',
  ],
  credits: {
    en: 'Paintings from Wikimedia Commons, all public domain \u2014 see CREDITS.md. References from the King James Version.',
  },
  puzzles: [
    { id: 'zi-01', answer: 'Noah\'s Ark', ref: 'Genesis 7:1-16', difficulty: 1,
      type: 'zoom', img: 'noahs-ark.jpg', focus: [0.5, 0.6],
      work: { title: 'Noah\'s Ark', artist: 'Edward Hicks', year: '1846' } },
    { id: 'zi-02', answer: 'The Tower of Babel', ref: 'Genesis 11:1-9', difficulty: 1,
      type: 'zoom', img: 'tower-of-babel.jpg', focus: [0.5, 0.45],
      work: { title: 'The Tower of Babel', artist: 'Pieter Bruegel the Elder', year: '1563' } },
    { id: 'zi-03', answer: 'Jacob\'s Ladder', ref: 'Genesis 28:10-17', difficulty: 2,
      type: 'zoom', img: 'jacobs-dream.jpg', focus: [0.33, 0.82],
      work: { title: 'Jacob\'s Dream', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-04', answer: 'Baby Moses in the Basket', ref: 'Exodus 2:1-10', difficulty: 2,
      type: 'zoom', img: 'moses-on-the-nile.jpg', focus: [0.44, 0.74],
      work: { title: 'The Child Moses on the Nile', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-05', answer: 'Samson and the Lion', ref: 'Judges 14:5-6', difficulty: 2,
      type: 'zoom', img: 'samson-and-the-lion.jpg', focus: [0.55, 0.55],
      work: { title: 'Samson Slays a Lion', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-06', answer: 'Ruth and Boaz', ref: 'Ruth 2:1-17', difficulty: 2,
      type: 'zoom', img: 'ruth-and-boaz.jpg', focus: [0.5, 0.72],
      work: { title: 'Ruth and Boaz', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-07', answer: 'Elijah Taken Up to Heaven', ref: '2 Kings 2:9-12', difficulty: 1,
      type: 'zoom', img: 'elijah-chariot.jpg', focus: [0.72, 0.15],
      work: { title: 'Elijah Ascends to Heaven in a Chariot of Fire', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-08', answer: 'The Fiery Furnace', ref: 'Daniel 3:19-27', difficulty: 2,
      type: 'zoom', img: 'fiery-furnace.jpg', focus: [0.55, 0.62],
      work: { title: 'Shadrach, Meshach and Abednego in the Furnace', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-09', answer: 'Daniel in the Lions\' Den', ref: 'Daniel 6:16-22', difficulty: 1,
      type: 'zoom', img: 'daniel-and-the-lions.jpg', focus: [0.62, 0.4],
      work: { title: 'Daniel\'s Answer to the King', artist: 'Briton Rivière', year: '1890' } },
    { id: 'zi-10', answer: 'Lot Escapes from Sodom', ref: 'Genesis 19:15-26', difficulty: 3,
      type: 'zoom', img: 'lot-flees-sodom.jpg', focus: [0.6, 0.55],
      work: { title: 'Lot Flees as Sodom and Gomorrah Burn', artist: 'Gustave Doré', year: '1875' } },
    { id: 'zi-11', answer: 'The Angel and the Shepherds', ref: 'Luke 2:8-14', difficulty: 2,
      type: 'zoom', img: 'shepherds-and-angel.jpg', focus: [0.55, 0.65],
      work: { title: 'The Shepherds and the Angel', artist: 'Carl Bloch', year: '1879' } },
    { id: 'zi-12', answer: 'The Wise Men Follow the Star', ref: 'Matthew 2:1-12', difficulty: 1,
      type: 'zoom', img: 'magi-journeying.jpg', focus: [0.55, 0.35],
      work: { title: 'The Magi Journeying', artist: 'James Tissot', year: '1886–1894' } },
    { id: 'zi-13', answer: 'The Last Supper', ref: 'Luke 22:14-20', difficulty: 1,
      type: 'zoom', img: 'last-supper.jpg', focus: [0.4, 0.66],
      work: { title: 'The Last Supper', artist: 'Leonardo da Vinci', year: '1498' } },
    { id: 'zi-14', answer: 'Jesus Calms the Storm', ref: 'Mark 4:35-41', difficulty: 2,
      type: 'zoom', img: 'storm-on-galilee.jpg', focus: [0.45, 0.62],
      work: { title: 'Christ in the Storm on the Sea of Galilee', artist: 'Rembrandt', year: '1633' } },
    { id: 'zi-15', answer: 'The Prodigal Son', ref: 'Luke 15:11-24', difficulty: 2,
      type: 'zoom', img: 'prodigal-son.jpg', focus: [0.4, 0.5],
      work: { title: 'The Return of the Prodigal Son', artist: 'Rembrandt', year: '1668' } },
    { id: 'zi-16', answer: 'Jesus Calls Matthew', ref: 'Matthew 9:9-13', difficulty: 3,
      type: 'zoom', img: 'calling-of-matthew.jpg', focus: [0.75, 0.4],
      work: { title: 'Calling of Saint Matthew', artist: 'Caravaggio', year: '1599–1600' } },
    { id: 'zi-17', answer: 'The Good Samaritan', ref: 'Luke 10:30-35', difficulty: 1,
      type: 'zoom', img: 'good-samaritan.jpg', focus: [0.75, 0.55],
      work: { title: 'The Good Samaritan (after Delacroix)', artist: 'Vincent van Gogh', year: '1890' } },
    { id: 'zi-18', answer: 'Jesus Walks on the Water', ref: 'Matthew 14:22-33', difficulty: 2,
      type: 'zoom', img: 'walking-on-water.jpg', focus: [0.3, 0.7],
      work: { title: 'Walking on Water', artist: 'Ivan Aivazovsky', year: '1888' } },
    { id: 'zi-19', answer: 'The Miraculous Catch of Fish', ref: 'Luke 5:1-11', difficulty: 3,
      type: 'zoom', img: 'draught-of-fishes.jpg', focus: [0.3, 0.63],
      work: { title: 'The Miraculous Draft of Fishes', artist: 'Raphael', year: '1515' } },
    { id: 'zi-20', answer: 'The Sermon on the Mount', ref: 'Matthew 5:1-12', difficulty: 2,
      type: 'zoom', img: 'sermon-on-the-mount.jpg', focus: [0.5, 0.4],
      work: { title: 'The Sermon on the Mount', artist: 'Carl Bloch', year: '1877' } },
    { id: 'zi-21', answer: 'The Shepherds at the Manger', ref: 'Luke 2:15-20', difficulty: 1,
      type: 'zoom', img: 'adoration-of-shepherds.jpg', focus: [0.72, 0.62],
      work: { title: 'The Adoration of the Shepherds', artist: 'Gerard van Honthorst', year: '1622' } },
    { id: 'zi-22', answer: 'Joseph Sold by His Brothers', ref: 'Genesis 37:23-28', difficulty: 2,
      type: 'zoom', img: 'joseph-sold.jpg', focus: [0.4, 0.62],
      work: { title: 'Joseph Is Sold by His Brothers', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-23', answer: 'Samson Carries Off the Gates of Gaza', ref: 'Judges 16:1-3', difficulty: 3,
      type: 'zoom', img: 'samson-gates-of-gaza.jpg', focus: [0.3, 0.38],
      work: { title: 'Samson Carries away the Gates of Gaza', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-24', answer: 'Jonah and the Great Fish', ref: 'Jonah 1:17-2:10', difficulty: 1,
      type: 'zoom', img: 'jonah-cast-out.jpg', focus: [0.6, 0.55],
      work: { title: 'Jonah Is Spewed Forth by the Whale', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-25', answer: 'Rebekah at the Well', ref: 'Genesis 24:15-20', difficulty: 3,
      type: 'zoom', img: 'rebekah-at-the-well.jpg', focus: [0.47, 0.5],
      work: { title: 'Eliezer and Rebekah at the Well', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-26', answer: 'The Queen of Sheba Visits Solomon', ref: '1 Kings 10:1-2', difficulty: 3,
      type: 'zoom', img: 'queen-of-sheba.jpg', focus: [0.67, 0.6],
      work: { title: 'Solomon Receives the Queen of Sheba', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-27', answer: 'Abraham\'s Three Visitors', ref: 'Genesis 18:1-8', difficulty: 3,
      type: 'zoom', img: 'abraham-three-visitors.jpg', focus: [0.58, 0.7],
      work: { title: 'Abraham and the Three Angels', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-28', answer: 'The Supper at Emmaus', ref: 'Luke 24:28-35', difficulty: 3,
      type: 'zoom', img: 'supper-at-emmaus.jpg', focus: [0.6, 0.7],
      work: { title: 'Supper at Emmaus', artist: 'Caravaggio', year: '1601' } },
    { id: 'zi-29', answer: 'The Angel Visits Mary', ref: 'Luke 1:26-38', difficulty: 2,
      type: 'zoom', img: 'annunciation.jpg', focus: [0.68, 0.5],
      work: { title: 'The Annunciation', artist: 'Henry Ossawa Tanner', year: '1898' } },
    { id: 'zi-30', answer: 'Jacob Wrestles with the Angel', ref: 'Genesis 32:24-30', difficulty: 3,
      type: 'zoom', img: 'jacob-wrestles.jpg', focus: [0.55, 0.3],
      work: { title: 'Jacob Wrestles with the Angel', artist: 'Gustave Doré', year: '1866' } },
    { id: 'zi-31', answer: 'Jesus Washes the Disciples\' Feet', ref: 'John 13:4-10', difficulty: 2,
      type: 'zoom', img: 'washing-feet.jpg', focus: [0.6, 0.8],
      work: { title: 'Jesus Washing Peter’s Feet', artist: 'Ford Madox Brown', year: '1852–6' } },
  ],
};
