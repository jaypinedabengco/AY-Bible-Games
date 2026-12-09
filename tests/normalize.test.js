'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../core/normalize.js');
const { normalizePuzzle, normalizeDeck } = globalThis.BibleGames.normalize;

test('a puzzle without variants becomes one with exactly one variant', () => {
  const p = normalizePuzzle({
    answer: 'JONAH', type: 'image', img: 'whale.jpg',
  });
  assert.equal(p.variants.length, 1);
  assert.equal(p.variants[0].type, 'image');
  assert.equal(p.variants[0].img, 'whale.jpg');
});

test('puzzle defaults are applied', () => {
  const p = normalizePuzzle({ answer: 'ACTS' });
  assert.equal(p.lang, 'en');
  assert.equal(p.slot, 'anywhere');
  assert.equal(p.difficulty, 2);
  assert.equal(p.ref, null);
});

test('explicit variants are preserved and defaulted', () => {
  const p = normalizePuzzle({
    answer: 'RUTH', slot: 'late',
    variants: [
      { type: 'image', img: 'ruth-member.jpg', weight: 2 },
      { type: 'rebus', clues: [{ img: 'root.jpg', word: 'ROOT' }] },
    ],
  });
  assert.equal(p.variants.length, 2);
  assert.equal(p.variants[0].weight, 2);
  assert.equal(p.variants[1].weight, 1);
  assert.equal(p.variants[1].img, null);
  assert.equal(p.slot, 'late');
});

test('variant difficulty falls back to the puzzle then to 2', () => {
  const withPuzzle = normalizePuzzle({
    answer: 'X', difficulty: 3, variants: [{ type: 'rebus', clues: [] }],
  });
  assert.equal(withPuzzle.variants[0].difficulty, 3);

  const overridden = normalizePuzzle({
    answer: 'Y', difficulty: 3,
    variants: [{ type: 'rebus', clues: [], difficulty: 1 }],
  });
  assert.equal(overridden.variants[0].difficulty, 1);

  const bare = normalizePuzzle({ answer: 'Z', variants: [{ type: 'rebus', clues: [] }] });
  assert.equal(bare.variants[0].difficulty, 2);
});

test('an empty clues array survives normalization', () => {
  const p = normalizePuzzle({ answer: 'X', type: 'rebus', clues: [] });
  assert.deepEqual(p.variants[0].clues, []);
});

test('an absent clues key becomes null', () => {
  const p = normalizePuzzle({ answer: 'Y', type: 'image', img: 'y.jpg' });
  assert.equal(p.variants[0].clues, null);
});

test('deck defaults are applied', () => {
  const d = normalizeDeck({ id: 'book-names', title: 'Bible Book Names', puzzles: [] });
  assert.deepEqual(d.imageDirs, ['images/']);
  assert.equal(d.shuffle, true);
  assert.equal(d.sessionSize, null);
  assert.deepEqual(d.languages, ['en']);
});

test('deck shuffle can be switched off explicitly', () => {
  assert.equal(normalizeDeck({ shuffle: false, puzzles: [] }).shuffle, false);
});

test('the puzzle id survives normalization', () => {
  assert.equal(normalizePuzzle({ id: 'bn-07', answer: 'JONAH' }).id, 'bn-07');
  assert.equal(normalizePuzzle({ answer: 'JONAH' }).id, null);
});

test('a quote variant keeps its quote, verse, clue and hold flag', () => {
  const p = normalizePuzzle({
    id: 'qs-01', answer: 'CAIN', type: 'quote',
    quote: 'Am I my brother’s keeper?',
    verse: 'Genesis 4:9',
    clue: 'he worked the ground; his brother kept sheep',
  });
  const v = p.variants[0];
  assert.equal(v.type, 'quote');
  assert.equal(v.quote, 'Am I my brother’s keeper?');
  assert.equal(v.verse, 'Genesis 4:9');
  assert.equal(v.clue, 'he worked the ground; his brother kept sheep');
});

test('a quote variant with no verse or clue normalizes them to null', () => {
  const p = normalizePuzzle({ id: 'qs-02', answer: 'EVE', type: 'quote', quote: 'x' });
  assert.equal(p.variants[0].verse, null);
  assert.equal(p.variants[0].clue, null);
});


test('lang and answer on a variant survive, and default to null', () => {
  const p = normalizePuzzle({
    id: 'qs-05', answer: 'PETER',
    variants: [
      { type: 'quote', quote: 'You are the Christ.', verse: 'Matthew 16:16' },
      { type: 'quote', lang: 'fil', answer: 'PEDRO', quote: null, verse: 'Mateo 16:16' },
    ],
  });
  assert.equal(p.variants[0].lang, null);
  assert.equal(p.variants[0].answer, null);
  assert.equal(p.variants[1].lang, 'fil');
  assert.equal(p.variants[1].answer, 'PEDRO');
});

test('howToPlay comes back as an array, empty when the deck omits it', () => {
  assert.deepEqual(normalizeDeck({ howToPlay: ['one', 'two'] }).howToPlay, ['one', 'two']);
  assert.deepEqual(normalizeDeck({}).howToPlay, []);
});

test('the deck credits survive normalization, and default to null', () => {
  const c = { en: 'NKJV notice', fil: 'MBB notice' };
  assert.deepEqual(normalizeDeck({ credits: c }).credits, c);
  assert.equal(normalizeDeck({}).credits, null);
});

test('the deck versions survive normalization, and default to null', () => {
  const v = { en: 'New King James Version', fil: 'Ang Dating Biblia (1905)' };
  assert.deepEqual(normalizeDeck({ versions: v }).versions, v);
  assert.equal(normalizeDeck({}).versions, null);
});

test('a card variant keeps the field that says what kind it is', () => {
  // normalizeVariant builds a NEW object from a fixed key list rather than
  // copying - so a key it has not been told about vanishes without a word.
  // If `kind` vanishes, every card looks like a task, no knowledge card ever
  // reveals, and nothing anywhere fails.
  const p = normalizePuzzle({
    id: 'hp-01', answer: 'Belshazzar',
    variants: [{ type: 'card', kind: 'knowledge', prompt: 'Which king?' }],
  });
  assert.equal(p.variants[0].kind, 'knowledge');
  assert.equal(p.variants[0].prompt, 'Which king?');
});

test('a variant with no kind gets null, not undefined', () => {
  // Every other key in this module is present-but-empty rather than absent.
  const p = normalizePuzzle({ id: 'x-01', answer: 'A',
                              variants: [{ type: 'text', prompt: 'A?' }] });
  assert.equal(p.variants[0].kind, null);
});

test('a BARE card puzzle (no variants array) keeps kind and prompt too', () => {
  // The lift path copies keys named in VARIANT_KEYS onto a synthetic variant.
  // Explicit-variants puzzles never touch it, so a `kind` missing from that
  // list passes every other test and silently turns knowledge cards into
  // tasks. book-names writes its puzzles bare, so this path is live.
  const p = normalizePuzzle({ id: 'hp-09', type: 'card', kind: 'knowledge',
                              prompt: 'Which king?', answer: 'Belshazzar' });
  assert.equal(p.variants.length, 1);
  assert.equal(p.variants[0].type, 'card');
  assert.equal(p.variants[0].kind, 'knowledge');
  assert.equal(p.variants[0].prompt, 'Which king?');
});

test('a card variant keeps its group size, written either way', () => {
  const withVariants = normalizePuzzle({ id: 'gu-01', answer: 'Find one thing in common',
    variants: [{ type: 'card', kind: 'task', group: 4 }] });
  assert.equal(withVariants.variants[0].group, 4);
  const bare = normalizePuzzle({ id: 'gu-02', answer: 'Name your group',
    type: 'card', kind: 'task', group: 3 });
  assert.equal(bare.variants[0].group, 3);
  const none = normalizePuzzle({ id: 'x-01', answer: 'A', variants: [{ type: 'card', kind: 'task' }] });
  assert.equal(none.variants[0].group, null);
});

test('charades category and seconds survive both the variants path and the bare path', () => {
  const v = normalizePuzzle({ answer: 'Noah', variants: [
    { type: 'charades', category: 'Character', seconds: 90 }] }).variants[0];
  assert.equal(v.category, 'Character');
  assert.equal(v.seconds, 90);
  const b = normalizePuzzle({ answer: 'Noah', type: 'charades',
    category: 'Character', seconds: 90 }).variants[0];
  assert.equal(b.category, 'Character');
  assert.equal(b.seconds, 90);
});

test('category and seconds default to null', () => {
  const v = normalizePuzzle({ answer: 'ACTS' }).variants[0];
  assert.equal(v.category, null);
  assert.equal(v.seconds, null);
  const w = normalizePuzzle({ answer: 'ACTS', variants: [{ type: 'text' }] }).variants[0];
  assert.equal(w.category, null);
  assert.equal(w.seconds, null);
});

test('a challenge check survives both the variants path and the bare path', () => {
  const v = normalizePuzzle({ answer: 'Count to twenty', variants: [
    { type: 'challenge', check: 'Twenty reached.' }] }).variants[0];
  assert.equal(v.check, 'Twenty reached.');
  const b = normalizePuzzle({ answer: 'Count to twenty', type: 'challenge',
    check: 'Twenty reached.' }).variants[0];
  assert.equal(b.check, 'Twenty reached.');
  assert.equal(normalizePuzzle({ answer: 'A' }).variants[0].check, null);
  assert.equal(normalizePuzzle({ answer: 'A', variants: [{ type: 'text' }] }).variants[0].check, null);
});

test('board answers survive both the variants path and the bare path, and default to null', () => {
  const answers = [{ text: 'Peter', points: 30 }, { text: 'John', points: 20 }];
  const v = normalizePuzzle({ answer: 'Disciples', variants: [
    { type: 'board', prompt: 'Name one', answers }] }).variants[0];
  assert.deepEqual(v.answers, answers);
  const b = normalizePuzzle({ answer: 'Disciples', type: 'board', prompt: 'Name one',
    answers }).variants[0];
  assert.deepEqual(b.answers, answers);
  assert.equal(normalizePuzzle({ answer: 'A' }).variants[0].answers, null);
  assert.equal(normalizePuzzle({ answer: 'A', variants: [{ type: 'text' }] }).variants[0].answers, null);
});

test('a board\'s alsoRight survives both the variants path and the bare path, and defaults to null', () => {
  const answers = [{ text: 'Peter', points: 30 }, { text: 'John', points: 20 }];
  const alsoRight = ['Bartholomew', 'Thaddeus (Lebbeus)'];
  const v = normalizePuzzle({ answer: 'Disciples', variants: [
    { type: 'board', prompt: 'Name one', answers, alsoRight }] }).variants[0];
  assert.deepEqual(v.alsoRight, alsoRight);
  const b = normalizePuzzle({ answer: 'Disciples', type: 'board', prompt: 'Name one',
    answers, alsoRight }).variants[0];
  assert.deepEqual(b.alsoRight, alsoRight);
  assert.equal(normalizePuzzle({ answer: 'A' }).variants[0].alsoRight, null);
  assert.equal(normalizePuzzle({ answer: 'A', variants: [{ type: 'board' }] }).variants[0].alsoRight, null);
});
