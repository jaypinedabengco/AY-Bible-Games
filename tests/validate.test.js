'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../core/normalize.js');
require('../core/order.js');
require('../tools/validate.js');
const { validate } = globalThis.BibleGames.validate;

const ok = () => ({
  id: 'book-names',
  puzzles: [
    { id: 'bn-01', answer: 'JONAH', type: 'image', img: 'whale.jpg' },
    { id: 'bn-02', answer: 'ACTS', clues: [{ img: 'axe.jpg', word: 'AXE' }] },
  ],
});

const errs = (deck) => validate(deck).errors.join(' | ');

test('a good deck has no errors', () => {
  const r = validate(ok());
  assert.deepEqual(r.errors, []);
  assert.equal(r.playable, 2);
});

test('a missing answer is an error', () => {
  const d = ok();
  d.puzzles.push({ type: 'image', img: 'x.jpg' });
  assert.match(errs(d), /answer/i);
});

test('an unknown variant type is an error', () => {
  const d = ok();
  d.puzzles.push({ answer: 'X', type: 'crossword' });
  assert.match(errs(d), /type/i);
});

test('a rebus with no clues is an error', () => {
  const d = ok();
  d.puzzles.push({ answer: 'X', type: 'rebus', clues: [] });
  assert.match(errs(d), /clues/i);
});

test('an image variant with no img is an error', () => {
  const d = ok();
  d.puzzles.push({ answer: 'X', type: 'image' });
  assert.match(errs(d), /img/i);
});

test('a binary answer must be one of its options', () => {
  const d = ok();
  d.puzzles.push({ answer: 'Maybe', type: 'binary', prompt: 'X', options: ['Old', 'New'] });
  assert.match(errs(d), /options/i);
});

test('order correct must be a permutation of items', () => {
  const d = ok();
  d.puzzles.push({
    answer: 'seq', type: 'order', items: ['a', 'b'], correct: ['a', 'c'],
  });
  assert.match(errs(d), /permutation/i);
});

test('a non-positive weight is an error', () => {
  const d = ok();
  d.puzzles.push({ answer: 'X', type: 'image', img: 'x.jpg', weight: 0 });
  assert.match(errs(d), /weight/i);
  const neg = ok();
  neg.puzzles.push({ answer: 'Y', type: 'image', img: 'y.jpg', weight: -1 });
  assert.match(errs(neg), /weight/i);
});

test('a bad difficulty is an error', () => {
  const d = ok();
  d.puzzles.push({ answer: 'X', type: 'image', img: 'x.jpg', difficulty: 7 });
  assert.match(errs(d), /difficulty/i);
});

test('an unknown lang or slot is an error', () => {
  const bad = ok();
  bad.puzzles.push({ answer: 'X', type: 'image', img: 'x.jpg', lang: 'es' });
  assert.match(errs(bad), /lang/i);

  const badSlot = ok();
  badSlot.puzzles.push({ answer: 'Y', type: 'image', img: 'y.jpg', slot: 'end' });
  assert.match(errs(badSlot), /slot/i);
});

test('a missing or duplicate id is an error', () => {
  const missing = ok();
  missing.puzzles.push({ answer: 'X', type: 'image', img: 'x.jpg' });
  assert.match(errs(missing), /id/i);

  const dup = ok();
  dup.puzzles[1].id = dup.puzzles[0].id;
  assert.match(errs(dup), /duplicate id/i);
});

test('an id containing its own answer is an error', () => {
  // The id is printed on a projector in front of the room.
  const d = ok();
  d.puzzles.push({ id: 'ruth-08', answer: 'RUTH', type: 'image', img: 'r.jpg' });
  assert.match(errs(d), /id .*answer|leak/i);
});

test('duplicate answers in the same language are an error', () => {
  const d = ok();
  d.puzzles.push({ answer: 'JONAH', type: 'image', img: 'other.jpg' });
  assert.match(errs(d), /duplicate/i);
});

test('the same answer in two languages is allowed', () => {
  const d = ok();
  d.puzzles.push({ id: 'bn-03', answer: 'JONAH', lang: 'fil', type: 'image', img: 'whale.jpg' });
  d.languages = ['en', 'fil'];
  assert.deepEqual(validate(d).errors, []);
});

test('sessionSize larger than the deck is an error', () => {
  const d = ok();
  d.sessionSize = 9;
  assert.match(errs(d), /sessionSize/i);
});

test('an over-subscribed zone is an error', () => {
  const d = ok();
  d.puzzles.push({ answer: 'L1', type: 'image', img: 'a.jpg', slot: 'late' });
  d.puzzles.push({ answer: 'L2', type: 'image', img: 'b.jpg', slot: 'late' });
  d.puzzles.push({ answer: 'L3', type: 'image', img: 'c.jpg', slot: 'late' });
  assert.match(errs(d), /over-subscribed|late/i);
});

test('a risky flag is a notice, not an error', () => {
  const d = ok();
  d.puzzles.push({ id: 'bn-04', answer: 'LEVITICUS', type: 'image', img: 'x.jpg', flag: 'risky' });
  const r = validate(d);
  assert.deepEqual(r.errors, []);
  assert.match(r.notices.join(' | '), /risky/i);
});

function quoteDeck(variant, puzzle) {
  return {
    id: 'who-said-it', sessionSize: 1, languages: ['en'],
    puzzles: [Object.assign({ id: 'qs-01', answer: 'CAIN' }, puzzle || {},
      { variants: [Object.assign({
          type: 'quote', quote: 'Am I my brother’s keeper?',
          verse: 'Genesis 4:9', clue: 'he worked the ground',
        }, variant || {})] })],
  };
}

test('a scaffold with a verse but no text yet is not an error', () => {
  const r = validate(quoteDeck({ quote: null }));
  assert.deepEqual(r.errors, []);
  assert.ok(r.notices.some((n) => /waiting for their text/.test(n)), r.notices.join('; '));
});

test('a quote variant with neither text nor verse is an error', () => {
  const r = validate(quoteDeck({ quote: null, verse: null }));
  assert.ok(r.errors.some((e) => /needs its text/.test(e)), r.errors.join('; '));
});

test('a well-formed quote deck passes', () => {
  const r = validate(quoteDeck());
  assert.deepEqual(r.errors, []);
});






test('unverified quotes are counted in a notice', () => {
  const r = validate(quoteDeck({ flag: 'unverified' }));
  assert.ok(r.notices.some((n) => /1 of 1 quotes still unverified/.test(n)),
            r.notices.join('; '));
});

test('a verified deck says nothing about verification', () => {
  const r = validate(quoteDeck());
  assert.ok(!r.notices.some((n) => /unverified/.test(n)), r.notices.join('; '));
});

test('a reference is never rewritten or refused, whatever its book', () => {
  // The rule that refused "Jonah 2:2" under JONAH is gone: most quotes from a
  // book named after a person are spoken by someone else, so it rejected far
  // more good decks than bad ones.
  const r = validate(quoteDeck(
    { quote: 'Pick me up and throw me into the sea', verse: 'Jonah 1:12', clue: 'a storm' },
    { answer: 'JONAH' },
  ));
  assert.deepEqual(r.errors, []);
});

// --- map variants ------------------------------------------------------------
// The atlas is what knows which extents exist, so it is loaded for these.
globalThis.window = globalThis;
['atlas-holyland', 'atlas-bibleworld', 'atlas'].forEach((f) => {
  require('../core/' + f + '.js');
});

const mapDeck = (over) => ({
  id: 'name-the-place',
  puzzles: [{ id: 'np-01', answer: 'JERICHO', variants: [Object.assign(
    { type: 'map', difficulty: 1, extent: 'holyland', at: [35.44, 31.87],
      verse: 'Joshua 6:20', clue: 'the walls fell' }, over)] }],
});

test('a well-formed map variant has no errors', () => {
  assert.deepEqual(validate(mapDeck({})).errors, []);
});

test('a map extent the atlas does not know is an error', () => {
  assert.match(errs(mapDeck({ extent: 'atlantis' })), /unknown map extent "atlantis"/);
});

test('a map coordinate that is not two finite numbers is an error', () => {
  [['35.44', '31.87'], [NaN, 31.87], [35.44, Infinity], [35.44, null], [35.44]]
    .forEach((at) => {
      assert.match(errs(mapDeck({ at })), /map (needs at|at must be)/,
        JSON.stringify(at));
    });
});

// Babylon on the CLOSE map. Both fields are well formed and both are known, and
// the projector draws a map with no pin anywhere on it.
test('a pin outside the map it names is an error', () => {
  assert.match(errs(mapDeck({ extent: 'holyland', at: [44.42, 32.54] })),
    /outside the "holyland" map/);
  assert.match(errs(mapDeck({ extent: 'bibleworld', at: [-60, 0] })),
    /outside the "bibleworld" map/);
});

test('the wide map is allowed for a place the close map also holds', () => {
  // NOT atlas.fits equality: a hand-written deck may legitimately ask a
  // close-map place on the wide map - a journey that wants the whole
  // Mediterranean in one picture. Only a pin off the picture is a mistake.
  assert.deepEqual(validate(mapDeck({ extent: 'bibleworld', at: [35.44, 31.87] })).errors, []);
  // A point exactly on the boundary is inside it, as it is in atlas.fits.
  const w = globalThis.BibleGames.atlas.extents.holyland.window;
  assert.deepEqual(validate(mapDeck({ at: [w[0], w[3]] })).errors, []);
});

test('a green report says when the atlas was not there to check against', () => {
  // Every map check above is skipped without the atlas, and in the browser it
  // often is not loaded. A report that passes silently would be read as one
  // that checked.
  const saved = globalThis.BibleGames.atlas;
  try {
    globalThis.BibleGames.atlas = undefined;
    const r = validate(mapDeck({}));
    assert.deepEqual(r.errors, []);
    assert.match(r.notices.join(' | '), /1 map variants were NOT checked against the atlas/);
    // And no such notice when it IS there.
    globalThis.BibleGames.atlas = saved;
    assert.ok(!/NOT checked against the atlas/.test(validate(mapDeck({})).notices.join(' | ')));
  } finally {
    globalThis.BibleGames.atlas = saved;
  }
});

test('a deck-level teams field must be false or "required"', () => {
  const withTeams = (t) => Object.assign(ok(), { teams: t });
  assert.deepEqual(validate(withTeams('required')).errors, []);
  assert.deepEqual(validate(withTeams(false)).errors, []);
  assert.deepEqual(validate(ok()).errors, []);
  assert.match(errs(withTeams(true)), /teams/);
  assert.match(errs(withTeams('yes')), /teams/);
});

test('a card group size must be an integer from 2 to 6', () => {
  const withGroup = (g) => Object.assign(ok(), { puzzles: [
    { id: 'gu-01', answer: 'Find one thing in common',
      variants: [{ type: 'card', kind: 'task', group: g }] }] });
  assert.deepEqual(validate(withGroup(2)).errors, []);
  assert.deepEqual(validate(withGroup(6)).errors, []);
  [1, 7, 2.5, '4'].forEach((g) => assert.match(errs(withGroup(g)), /group/, String(g)));
});

test('a sides variant needs exactly two non-empty options', () => {
  const withOpts = (o) => Object.assign(ok(), { puzzles: [
    { id: 'ps-01', answer: 'A or B', variants: [{ type: 'sides', options: o }] }] });
  assert.deepEqual(validate(withOpts(['A', 'B'])).errors, []);
  [undefined, [], ['A'], ['A', 'B', 'C'], ['A', ''], ['A', '  '], ['A', 'A']].forEach((o) => {
    assert.match(errs(withOpts(o)), /sides|options/i, JSON.stringify(o));
  });
});

test('sides options that are not an array are reported, not thrown on', () => {
  const withOpts = (o) => Object.assign(ok(), { puzzles: [
    { id: 'ps-01', answer: 'A or B', variants: [{ type: 'sides', options: o }] }] });
  ['AB', { 0: 'A', 1: 'B', length: 2 }, 42].forEach((o) => {
    let r;
    assert.doesNotThrow(() => { r = validate(withOpts(o)); }, JSON.stringify(o));
    assert.match(r.errors.join(' | '), /sides needs exactly 2 options/, JSON.stringify(o));
  });
});

test('a charades variant needs one of the four categories and a sensible time', () => {
  const withV = (extra) => Object.assign(ok(), { puzzles: [
    { id: 'rc-01', answer: 'Noah', variants: [Object.assign({ type: 'charades' }, extra)] }] });
  ['Character', 'Story', 'Object', 'Place'].forEach((c) => {
    assert.deepEqual(validate(withV({ category: c })).errors, [], c);
  });
  [undefined, 'Animal', 'character', ''].forEach((c) => {
    assert.match(errs(withV({ category: c })), /category/, String(c));
  });
  assert.deepEqual(validate(withV({ category: 'Story', seconds: 90 })).errors, []);
  [0, -5, 'ninety', 2.5, 601].forEach((s) => {
    assert.match(errs(withV({ category: 'Story', seconds: s })), /seconds/, String(s));
  });
});

test('a corners variant needs four distinct options, one of them the answer, and a ref', () => {
  const withC = (o, extra) => Object.assign(ok(), { puzzles: [Object.assign(
    { id: 'fc-01', answer: 'A', ref: 'Genesis 1:1',
      variants: [{ type: 'corners', prompt: 'Q?', options: o }] }, extra || {})] });
  assert.deepEqual(validate(withC(['A', 'B', 'C', 'D'])).errors, []);
  [undefined, [], ['A', 'B', 'C'], ['A', 'B', 'C', 'D', 'E'], ['A', 'B', 'C', ''],
    'ABCD'].forEach((o) => {
    assert.match(errs(withC(o)), /corners|options/i, JSON.stringify(o));
  });
  assert.match(errs(withC(['A', 'B', 'B', 'C'])), /twice|same/i);
  assert.match(errs(withC(['X', 'B', 'C', 'D'])), /answer.*not one of/i);
  assert.match(errs(withC(['A', 'B', 'C', 'D'], { ref: undefined })), /ref/i);
});

test('a challenge variant needs a check, and a sensible time when it has one', () => {
  const withV = (extra) => Object.assign(ok(), { puzzles: [
    { id: 'tg-01', answer: 'Count to twenty', variants: [Object.assign({ type: 'challenge' }, extra)] }] });
  assert.deepEqual(validate(withV({ check: 'Twenty reached.' })).errors, []);
  assert.deepEqual(validate(withV({ check: 'Twenty reached.', seconds: 90 })).errors, []);
  [undefined, '', '   ', 5, ['x'], {}].forEach((c) => {
    assert.match(errs(withV({ check: c })), /check/, JSON.stringify(c));
  });
  [9, 301, -5, 'ninety', 2.5, [], {}].forEach((s) => {
    assert.match(errs(withV({ check: 'Ok.', seconds: s })), /seconds/, JSON.stringify(s));
  });
  assert.deepEqual(validate(withV({ check: 'Ok.', seconds: 10 })).errors, []);
  assert.deepEqual(validate(withV({ check: 'Ok.', seconds: 300 })).errors, []);
});

test('a whisper variant needs its verse text and its reference', () => {
  const withV = (extra) => Object.assign(ok(), { puzzles: [
    { id: 'pd-01', answer: 'John 11:35', variants: [Object.assign({ type: 'whisper' }, extra)] }] });
  assert.deepEqual(validate(withV({ quote: 'Jesus wept.', verse: 'John 11:35' })).errors, []);
  [undefined, '', '   ', 5, ['x']].forEach((q) => {
    assert.match(errs(withV({ quote: q, verse: 'John 11:35' })), /quote/, JSON.stringify(q));
  });
  [undefined, '', '   ', 5, ['x']].forEach((r) => {
    assert.match(errs(withV({ quote: 'Jesus wept.', verse: r })), /verse/, JSON.stringify(r));
  });
});

test('a board needs a prompt and four to eight answers, each with text and whole positive points, no text twice', () => {
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ text: 'Answer ' + (i + 1), points: 10 - i }));
  const withV = (extra) => Object.assign(ok(), { puzzles: [
    { id: 'ta-01', answer: 'Disciples', variants: [Object.assign({ type: 'board', prompt: 'Name one' }, extra)] }] });
  [4, 5, 8].forEach((n) => assert.deepEqual(validate(withV({ answers: mk(n) })).errors, [], n + ' answers'));
  [undefined, null, 'x', {}, mk(3), mk(9), []].forEach((a) => {
    assert.match(errs(withV({ answers: a })), /answers/, JSON.stringify(a) && JSON.stringify(a).slice(0, 30));
  });
  assert.match(errs(Object.assign(ok(), { puzzles: [
    { id: 'ta-01', answer: 'D', variants: [{ type: 'board', answers: mk(5) }] }] })), /prompt/);
  const bad = (i, change) => { const a = mk(5); Object.assign(a[i], change); return a; };
  [['', 'text'], ['  ', 'text'], [7, 'text'], [null, 'text']].forEach(([t]) => {
    assert.match(errs(withV({ answers: bad(1, { text: t }) })), /text/, JSON.stringify(t));
  });
  [0, -3, 2.5, '10', null, undefined, NaN].forEach((pts) => {
    assert.match(errs(withV({ answers: bad(2, { points: pts }) })), /points/, String(pts));
  });
  assert.match(errs(withV({ answers: bad(3, { text: 'Answer 1' }) })), /twice|same|duplicate/i);
  assert.match(errs(withV({ answers: [null, ...mk(4)] })), /\{ text, points \}/);
});

test('a board\'s alsoRight is optional, a list of names, and never one that is on the board', () => {
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ text: 'Answer ' + (i + 1), points: 10 - i }));
  const withV = (extra) => Object.assign(ok(), { puzzles: [
    { id: 'ta-01', answer: 'Disciples', variants: [Object.assign({ type: 'board', prompt: 'Name one', answers: mk(5) }, extra)] }] });
  assert.deepEqual(validate(withV({})).errors, []);
  assert.deepEqual(validate(withV({ alsoRight: ['Bartholomew', 'Thaddeus (Lebbeus)'] })).errors, []);
  [[], 'Bartholomew', {}].forEach((bad) => {
    assert.match(errs(withV({ alsoRight: bad })), /alsoRight/, JSON.stringify(bad));
  });
  assert.match(errs(withV({ alsoRight: ['Bartholomew', ''] })), /alsoRight 2/);
  assert.match(errs(withV({ alsoRight: ['Bartholomew', 7] })), /alsoRight 2/);
  assert.match(errs(withV({ alsoRight: ['answer 3'] })), /alsoRight 1: answer 3 is on the board/);
});
