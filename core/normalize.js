/*
 * Deck and puzzle defaults.
 *
 * Everything downstream assumes normalized shapes: every puzzle has a
 * variants array with at least one entry, and every key is present even
 * when empty. One code path, no undefined checks scattered about.
 */
(function (root) {
  'use strict';

  var VARIANT_KEYS = ['type', 'clues', 'img', 'prompt', 'options', 'items',
                      'correct', 'quote', 'verse', 'clue',
                      'extent', 'at', 'kind', 'group',
                      'lang', 'answer', 'ref', 'flag', 'spoken', 'weight', 'difficulty',
                      'category', 'seconds', 'check', 'answers', 'alsoRight',
                      // ---- Emoji Stories + Zoom In ----
                      'emoji', 'hint', 'focus', 'work'];

  function normalizeVariant(v, puzzleDifficulty, spokenDefault) {
    return {
      type: v.type || 'rebus',
      clues: v.clues || null,
      img: v.img || null,
      prompt: v.prompt || null,
      options: v.options || null,
      items: v.items || null,
      correct: v.correct || null,
      // Name the Place: which map, and where the pin drops on it.
      extent: v.extent || null,
      at: v.at || null,
      // Hot Potato: whether this card is something to DO or something to
      // ANSWER. It decides how many screens the card has, so a dropped `kind`
      // is a knowledge card that never reveals - silently, in a hall.
      kind: v.kind || null,
      // Group Up: how many to a group. Dropped here, every group card quietly
      // becomes a plain STOP card - the same silent failure `kind` once had.
      group: v.group || null,
      // Reverse Charades: the kind of thing to act, and an optional clock for
      // this card. Dropped here, every card loses its category and every clock
      // quietly becomes sixty seconds - the same silent failure `kind` had.
      category: v.category || null,
      seconds: v.seconds === undefined ? null : v.seconds,
      // Together: how the room can tell it did the challenge. Dropped here,
      // the last screen of every challenge is blank - the same silent failure
      // `kind` had.
      check: v.check || null,
      // Top Answers: the board's numbered answers, each { text, points }.
      // Dropped here, every board is empty - the same silent failure `kind` had.
      answers: v.answers || null,
      // Top Answers: true answers a fact board leaves off, for the Game Master
      // only, so a right answer is not marked wrong. Dropped here, the Game
      // Master page quietly loses them - the same silent failure `kind` had.
      alsoRight: v.alsoRight || null,
      quote: v.quote || null,
      verse: v.verse || null,
      clue: v.clue || null,
      // Language and answer sit on the VARIANT for the quote game: PEDRO and
      // PETER are the same person, so they are one puzzle. Both fall back to
      // the puzzle's own values, so every existing deck is unaffected.
      lang: v.lang || null,
      answer: v.answer || null,
      // A bilingual deck translates the reveal note too, so ref may sit on
      // the variant as well as the puzzle.
      ref: v.ref === undefined ? null : v.ref,
      flag: v.flag || null,
      // Whether the text on screen is something somebody SAID. Who Said It?
      // shows scripture and wants quotation marks; Who Did It? shows a
      // sentence of ours describing a deed, and marks around that would claim
      // somebody said it. Defaults to true, so no existing deck changes.
      spoken: v.spoken === undefined
        ? (spokenDefault === undefined ? true : spokenDefault !== false)
        : v.spoken !== false,
      weight: v.weight === undefined ? 1 : v.weight,
      difficulty: v.difficulty || puzzleDifficulty || 2,
      // ---- Emoji Stories + Zoom In ----
      // Emoji Stories: the line of emoji, one sequence per entry, and the
      // one-word hint for its second screen. Dropped here, every card would
      // be blank - the same silent failure `kind` had.
      emoji: v.emoji || null,
      hint: v.hint || null,
      // Zoom In: the point the picture is zoomed in on, [x, y] as fractions
      // of its width and height, and the work itself ({ title, artist, year })
      // for the Game Master. Dropped here, every picture would zoom on its
      // top-left corner.
      focus: v.focus || null,
      work: v.work || null,
    };
  }

  function normalizePuzzle(p, spokenDefault) {
    var variants = p.variants;
    if (!variants || !variants.length) {
      // A bare puzzle is a puzzle with exactly one variant: lift the
      // variant-shaped keys off it and wrap them.
      var lifted = {};
      VARIANT_KEYS.forEach(function (k) {
        if (p[k] !== undefined) { lifted[k] = p[k]; }
      });
      variants = [lifted];
    }
    var difficulty = p.difficulty || 2;
    return {
      id: p.id || null,
      answer: p.answer,
      lang: p.lang || 'en',
      ref: p.ref === undefined ? null : p.ref,
      slot: p.slot || 'anywhere',
      difficulty: difficulty,
      variants: variants.map(function (v) {
        return normalizeVariant(v, difficulty, spokenDefault);
      }),
    };
  }

  function normalizeDeck(deck) {
    var d = deck || {};
    return {
      id: d.id || null,
      title: d.title || '',
      imageDirs: d.imageDirs || ['images/'],
      shuffle: d.shuffle !== false,
      sessionSize: d.sessionSize || null,
      languages: d.languages || ['en'],
      howToPlay: d.howToPlay || [],
      credits: d.credits || null,
      versions: d.versions || null,
      spoken: d.spoken !== false,
      puzzles: (d.puzzles || []).map(function (p) {
        return normalizePuzzle(p, d.spoken);
      }),
    };
  }

  root.BibleGames = root.BibleGames || {};
  root.BibleGames.normalize = {
    normalizePuzzle: normalizePuzzle,
    normalizeDeck: normalizeDeck,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
