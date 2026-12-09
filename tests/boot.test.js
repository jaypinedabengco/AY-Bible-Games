'use strict';
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const assert = require('node:assert/strict');
const seeded = require('./helpers/rng.js');
require('../core/normalize.js');
require('../core/variants.js');
require('../core/order.js');
require('../core/machine.js');
require('../core/views.js');
require('../core/images.js');
require('../core/sound.js');
require('../core/boot.js');
const { buildSession } = globalThis.BibleGames.boot;
const { normalizePuzzle } = globalThis.BibleGames.normalize;

// A resolver that finds everything except the names given.
const resolverWithout = (...missing) => (name) =>
  Promise.resolve(missing.includes(name) ? null : 'images/' + name);
const allPresent = resolverWithout();

const deck = () => ({
  id: 'book-names',
  imageDirs: ['images/'],
  languages: ['en'],
  puzzles: [
    { id: 'bn-01', answer: 'JONAH', type: 'image', img: 'whale.jpg', difficulty: 1 },
    { id: 'bn-02', answer: 'ACTS',
      clues: [{ img: 'axe.jpg', word: 'AXE' }, { img: 'letter-s.jpg', word: 'S' }] },
    {
      id: 'bn-03', answer: 'RUTH', slot: 'late',
      variants: [
        { type: 'image', img: 'ruth-member.jpg', weight: 2 },
        { type: 'rebus', clues: [{ img: 'root.jpg', word: 'ROOT' }] },
      ],
    },
  ],
});

test('a variant with a missing picture is skipped for one that resolves', async () => {
  const s = await buildSession(deck(), resolverWithout('ruth-member.jpg'), seeded(1));
  const ruth = s.items.find((i) => i.puzzle.answer === 'RUTH');
  assert.equal(ruth.variant.type, 'rebus');
});

test('the weighted variant does get drawn when its picture is present', async () => {
  let sawImage = false;
  for (let seed = 1; seed <= 30; seed++) {
    const s = await buildSession(deck(), allPresent, seeded(seed));
    const ruth = s.items.find((i) => i.puzzle.answer === 'RUTH');
    if (ruth.variant.type === 'image') { sawImage = true; break; }
  }
  assert.ok(sawImage, 'weighted variant never drawn across 30 seeds');
});

test('a puzzle whose every picture is missing is kept, not dropped', async () => {
  // Silence would hide a missing file, and the site is published - a gap
  // online is harder to notice than a placeholder.
  const s = await buildSession(deck(), resolverWithout('whale.jpg'), seeded(2));
  const jonah = s.items.find((i) => i.puzzle.answer === 'JONAH');
  assert.ok(jonah, 'JONAH was dropped instead of showing a placeholder');
  assert.equal(s.srcFor('whale.jpg'), null);
});

test('languages filters the pool', async () => {
  const d = deck();
  d.puzzles.push({ id: 'bn-04', answer: 'HARI', lang: 'fil', type: 'image', img: 'crown.jpg' });
  const en = await buildSession(d, allPresent, seeded(3));
  assert.equal(en.items.some((i) => i.puzzle.answer === 'HARI'), false);

  d.languages = ['en', 'fil'];
  const both = await buildSession(d, allPresent, seeded(3));
  assert.equal(both.items.some((i) => i.puzzle.answer === 'HARI'), true);
});

test('srcFor returns resolved urls and null for the unresolved', async () => {
  const s = await buildSession(deck(), resolverWithout('ruth-member.jpg'), seeded(4));
  assert.equal(s.srcFor('whale.jpg'), 'images/whale.jpg');
  assert.equal(s.srcFor('ruth-member.jpg'), null);
});

test('the pinned puzzle still lands late', async () => {
  const d = deck();
  for (let i = 0; i < 12; i++) {
    d.puzzles.push({ id: 'bn-f' + i, answer: 'F' + i, type: 'image', img: 'f.jpg' });
  }
  const s = await buildSession(d, allPresent, seeded(6));
  const at = s.items.findIndex((i) => i.puzzle.answer === 'RUTH');
  assert.ok(at >= Math.ceil((s.items.length / 3) * 2), `RUTH landed at ${at} of ${s.items.length}`);
});

test('viewForItem dispatches to the right builder for a session item', () => {
  const rebus = normalizePuzzle({
    id: 'bn-01', answer: 'ACTS',
    clues: [{ img: 'axe.jpg', word: 'AXE' }, { img: 'letter-s.jpg', word: 'S' }],
  });
  const item = { puzzle: rebus, variant: rebus.variants[0] };
  assert.equal(globalThis.BibleGames.views.viewForItem(item, 0).kind, 'rebus');
  assert.equal(globalThis.BibleGames.views.viewForItem(item, 1).working, 'AXE + S');
  assert.equal(globalThis.BibleGames.views.viewForItem(item, 2).answered.answer, 'ACTS');
});

// ---- rounds ---------------------------------------------------------------
// Round 1 draws a session; later rounds draw only what has not been shown, so
// an evening walks the whole deck without repeating a picture.

const roundDeck = () => {
  const puzzles = [];
  for (let i = 1; i <= 10; i++) {
    puzzles.push({ id: 'bn-' + i, answer: 'B' + i, type: 'image', img: 'x.jpg' });
  }
  return { id: 'd', imageDirs: ['images/'], languages: ['en'], sessionSize: 4, puzzles };
};

test('a later round shows only books the earlier rounds did not', async () => {
  const seen = new Set();
  const r1 = await buildSession(roundDeck(), allPresent, seeded(1), { seen });
  r1.keys.forEach((k) => seen.add(k));
  const r2 = await buildSession(roundDeck(), allPresent, seeded(2), { seen });

  assert.equal(r1.items.length, 4);
  assert.equal(r2.items.length, 4);
  const first = r1.items.map((i) => i.puzzle.answer);
  const second = r2.items.map((i) => i.puzzle.answer);
  const overlap = second.filter((a) => first.includes(a));
  assert.deepEqual(overlap, [], `round 2 repeated: ${overlap}`);
});

test('rounds keep shrinking and the last one is a remainder', async () => {
  const seen = new Set();
  const sizes = [];
  for (let round = 0; round < 5; round++) {
    const s = await buildSession(roundDeck(), allPresent, seeded(round + 1), { seen });
    if (!s.items.length) break;
    s.keys.forEach((k) => seen.add(k));
    sizes.push(s.items.length);
  }
  // ten books, four per round: 4, 4, 2 and then nothing left
  assert.deepEqual(sizes, [4, 4, 2]);
});

test('a second variant counts as unseen, so the book can come back', async () => {
  const deck = {
    id: 'd', imageDirs: ['images/'], languages: ['en'], sessionSize: 1,
    puzzles: [{
      id: 'bn-01', answer: 'RUTH',
      variants: [
        { type: 'rebus', clues: [{ img: 'root.svg', word: 'ROOT' }] },
        { type: 'image', img: 'ruth-scene.jpg' },
      ],
    }],
  };
  const seen = new Set();
  const r1 = await buildSession(deck, allPresent, seeded(3), { seen });
  r1.keys.forEach((k) => seen.add(k));
  const r2 = await buildSession(deck, allPresent, seeded(4), { seen });

  assert.equal(r1.items.length, 1);
  assert.equal(r2.items.length, 1, 'the other variant should still be unseen');
  assert.notEqual(r1.items[0].variant.type, r2.items[0].variant.type);

  r2.keys.forEach((k) => seen.add(k));
  const r3 = await buildSession(deck, allPresent, seeded(5), { seen });
  assert.equal(r3.items.length, 0, 'both variants seen, so nothing is left');
});

test('a variant whose picture is missing is never counted as unseen', async () => {
  // Otherwise a placeholder variant would drag its book into a later round
  // only to be dropped, making the round mysteriously short.
  const deck = {
    id: 'd', imageDirs: ['images/'], languages: ['en'], sessionSize: 4,
    puzzles: [{
      id: 'bn-01', answer: 'JOB',
      variants: [
        { type: 'image', img: 'have.jpg' },
        { type: 'image', img: 'missing.jpg' },
      ],
    }],
  };
  const seen = new Set();
  const r1 = await buildSession(deck, resolverWithout('missing.jpg'), seeded(6), { seen });
  r1.keys.forEach((k) => seen.add(k));
  const r2 = await buildSession(deck, resolverWithout('missing.jpg'), seeded(7), { seen });
  assert.equal(r1.items.length, 1);
  assert.equal(r2.items.length, 0, 'the unsourced variant must not create a round');
});

// ---- quote decks: dormancy and language ---------------------------------

const quoteDeck = () => ({
  id: 'who-said-it', imageDirs: ['images/'], languages: ['en', 'fil'],
  shuffle: false, sessionSize: 10,
  puzzles: [{
    id: 'qs-05', answer: 'PETER',
    variants: [
      { type: 'quote', lang: 'en', quote: 'You are the Christ.',
        verse: 'Matthew 16:16', clue: 'a fisherman' },
      { type: 'quote', lang: 'fil', answer: 'PEDRO', quote: null,
        verse: 'Mateo 16:16', clue: 'isang mangingisda' },
    ],
  }],
});

test('a quote with no text yet is dormant and is never drawn', async () => {
  const s = await buildSession(quoteDeck(), allPresent, seeded(1));
  assert.equal(s.items.length, 1);
  assert.equal(s.items[0].variant.quote, 'You are the Christ.',
    'the scaffold must not be picked - it would paint "null" on the projector');
});

test('choosing a language plays only that language’s variants', async () => {
  const d = quoteDeck();
  d.puzzles[0].variants[1].quote = 'Ikaw ang Cristo.';

  const en = await buildSession(d, allPresent, seeded(1), { lang: 'en' });
  assert.equal(en.items[0].variant.quote, 'You are the Christ.');

  const fil = await buildSession(d, allPresent, seeded(1), { lang: 'fil' });
  assert.equal(fil.items[0].variant.quote, 'Ikaw ang Cristo.');
  assert.equal(fil.items[0].variant.answer, 'PEDRO');
});

test('a language with nothing playable yields an empty session, not a broken one', async () => {
  const fil = await buildSession(quoteDeck(), allPresent, seeded(1), { lang: 'fil' });
  assert.deepEqual(fil.items, []);
});

test('a variant with no lang of its own is played in the puzzle language', async () => {
  const d = {
    id: 'langs', imageDirs: ['images/'], languages: ['en'], shuffle: false, sessionSize: 10,
    puzzles: [{ id: 'l-1', answer: 'A', type: 'text', prompt: 'p' }],
  };
  const s = await buildSession(d, allPresent, seeded(1), { lang: 'en' });
  assert.equal(s.items.length, 1);
});

test('a size override limits the round instead of the deck size', async () => {
  const d = {
    id: 'sizes', imageDirs: ['images/'], languages: ['en'], shuffle: false, sessionSize: 20,
    puzzles: Array.from({ length: 9 }, (_, i) => ({
      id: 'sz-' + i, answer: 'A' + i, type: 'text', prompt: 'p' + i,
    })),
  };
  const all = await buildSession(d, allPresent, seeded(1));
  assert.equal(all.items.length, 9, 'without an override the deck size wins');

  const four = await buildSession(d, allPresent, seeded(1), { sessionSize: 4 });
  assert.equal(four.items.length, 4);
  assert.equal(four.keys.length, 4, 'only what was played is marked seen');
});

test('the size dropdown offers round numbers up to what the deck can fill', () => {
  const { sizeOptions } = globalThis.BibleGames.boot;
  assert.deepEqual(sizeOptions(100, 20).map((o) => o.value), [5, 10, 15, 20, 25, 30, 100]);
  assert.equal(sizeOptions(100, 20)[6].label, 'All (100)');
  assert.deepEqual(sizeOptions(12, 20).map((o) => o.value), [5, 10, 12]);
  assert.deepEqual(sizeOptions(3, 20).map((o) => o.value), [3]);
  assert.equal(sizeOptions(3, 20)[0].label, 'All (3)');
  assert.deepEqual(sizeOptions(0, 20), []);
});

test('the language picker offers only languages with something to play', () => {
  const { langOptions } = globalThis.BibleGames.boot;
  assert.deepEqual(langOptions(['en', 'fil'], { en: 40, fil: 12 }).map((o) => o.value),
                   ['en', 'fil']);
  assert.deepEqual(langOptions(['en', 'fil'], { en: 40, fil: 0 }).map((o) => o.value),
                   [], 'one language playable is no choice at all');
  assert.equal(langOptions(['en', 'fil'], { en: 40, fil: 12 })[1].label, 'Tagalog (12)');
});

test('a dormant quote is not counted as still to come', async () => {
  // The round-end card counts what could fill another round. It must use the
  // SAME availability rule the draw uses, or it promises puzzles that can
  // never appear: every person here has a Tagalog scaffold with no line yet,
  // and counting those said "71 still to come" when 66 remained.
  const deck = {
    id: 'who-said-it', imageDirs: ['images/'], languages: ['en', 'fil'],
    shuffle: false, sessionSize: 2,
    puzzles: [1, 2, 3].map((n) => ({
      id: 'qs-0' + n, answer: 'P' + n,
      variants: [
        { type: 'quote', lang: 'en', quote: 'line ' + n, verse: 'Acts ' + n + ':1' },
        { type: 'quote', lang: 'fil', answer: 'F' + n, quote: null, verse: 'Gawa ' + n + ':1' },
      ],
    })),
  };
  const seen = new Set();
  const first = await buildSession(deck, allPresent, seeded(1), { seen: seen, sessionSize: 2 });
  assert.equal(first.items.length, 2);
  first.keys.forEach((k) => seen.add(k));

  // What is left: one person, not four.
  const left = await buildSession(deck, allPresent, seeded(1),
                                  { seen: seen, sessionSize: 9999 });
  assert.equal(left.items.length, 1,
    'the two dormant Tagalog scaffolds must not count as still to come');
});

test('a later round honours the size chosen at the start', async () => {
  const deck = {
    id: 'sizes', imageDirs: ['images/'], languages: ['en'], shuffle: false, sessionSize: 20,
    puzzles: Array.from({ length: 12 }, (_, i) => ({
      id: 'sz-' + i, answer: 'A' + i, type: 'text', prompt: 'p' + i,
    })),
  };
  const seen = new Set();
  const r1 = await buildSession(deck, allPresent, seeded(1), { seen: seen, sessionSize: 5 });
  assert.equal(r1.items.length, 5);
  r1.keys.forEach((k) => seen.add(k));

  const r2 = await buildSession(deck, allPresent, seeded(1), { seen: seen, sessionSize: 5 });
  assert.equal(r2.items.length, 5, 'round 2 must be the size the host chose, not the deck default');
  const overlap = r2.keys.filter((k) => r1.keys.includes(k));
  assert.deepEqual(overlap, [], 'and must not repeat round 1');
});

// ---- the object trail ---------------------------------------------------

const trailDeck = () => ({
  id: 'object-trail', imageDirs: ['images/'], languages: ['en'],
  shuffle: false, sessionSize: 10,
  puzzles: [{
    id: 'ot-01', answer: 'ABRAHAM',
    variants: [{
      type: 'trail',
      items: [
        { verse: 'Genesis 22:6',
          pictures: [{ word: 'firewood', img: 'abraham-firewood.webp' },
                     { word: 'a knife', img: 'abraham-knife.jpg' }] },
        { verse: 'Genesis 22:13', pictures: [{ word: 'a ram' }] },
      ],
    }],
  }],
});

test('a trail\'s pictures are resolved, wherever they sit in the variant', async () => {
  // They live in items[].pictures[].img, which imageNames had never heard of -
  // so 69 uploaded pictures sat in the folder while the game showed words.
  const s = await buildSession(trailDeck(), allPresent, seeded(1));
  assert.equal(s.items.length, 1);
  assert.equal(s.srcFor('abraham-firewood.webp'), 'images/abraham-firewood.webp');
  assert.equal(s.srcFor('abraham-knife.jpg'), 'images/abraham-knife.jpg');
});

test('a trail with no pictures at all is still playable', async () => {
  // Words first is the whole design: a picture is an enhancement, never a
  // requirement, so a missing one must not make the puzzle dormant.
  const d = trailDeck();
  const s = await buildSession(d, resolverWithout('abraham-firewood.webp',
                                                  'abraham-knife.jpg'), seeded(1));
  assert.equal(s.items.length, 1, 'the puzzle must not vanish');
  assert.equal(s.srcFor('abraham-firewood.webp'), null, 'and the word carries it');
});

test('a half-illustrated trail plays with the pictures it has', async () => {
  const s = await buildSession(trailDeck(), resolverWithout('abraham-knife.jpg'),
                               seeded(1));
  assert.equal(s.items.length, 1);
  assert.equal(s.srcFor('abraham-firewood.webp'), 'images/abraham-firewood.webp');
  assert.equal(s.srcFor('abraham-knife.jpg'), null);
});

// A map variant missing its extent or its pin is DORMANT, exactly as a quote
// with no text is. Not reachable from the generated deck - the extent is
// derived and the coordinate is checked - but the deck manager can hand-author
// a map puzzle, and the failure mode is the worst one there is: paint.js
// throws AFTER host.innerHTML has been cleared and boot's draw() has no
// try/catch, so the room gets a black rectangle in the middle of a round.
test('a map variant with no extent or no pin is dormant and is never drawn', async () => {
  const mapDeck = (over) => ({
    id: 'name-the-place', imageDirs: ['images/'], languages: ['en'], shuffle: false,
    puzzles: [{
      id: 'np-01', answer: 'JERICHO',
      variants: [
        Object.assign({ type: 'map', extent: 'holyland', at: [35.44, 31.87] }, over),
        { type: 'map', extent: 'holyland', at: [35.21, 31.77], verse: 'fallback' },
      ],
    }],
  });
  for (const broken of [{ extent: null }, { at: null }, { extent: null, at: null }]) {
    const s = await buildSession(mapDeck(broken), allPresent, seeded(1));
    assert.equal(s.items.length, 1, JSON.stringify(broken));
    assert.equal(s.items[0].variant.verse, 'fallback',
      'the broken variant must never be picked: ' + JSON.stringify(broken));
  }
  // With a language asked for, a puzzle whose only map variant is broken drops
  // out of the round entirely - which is the path a real game takes, because
  // Name the Place always picks a language on the start screen.
  const only = {
    id: 'name-the-place', imageDirs: ['images/'], languages: ['en'], shuffle: false,
    puzzles: [{ id: 'np-01', answer: 'JERICHO', type: 'map', extent: 'holyland', at: null }],
  };
  assert.deepEqual((await buildSession(only, allPresent, seeded(1), { lang: 'en' })).items, [],
    'a puzzle with nothing drawable is not in the round');
});

test('a view that does not ask for a clock does not get one', () => {
  // The assertion protecting the seven games that already work. If boot ever
  // sets a timer unconditionally, every existing game starts moving on its own
  // in front of a room, and no existing test would notice.
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  // Anchored on the assignment: the bare call text also appears in the
  // function's own declaration, so an unanchored match passes with draw()
  // never asking at all.
  assert.ok(/=\s*autoDelayMs\(view, deck\)/.test(src),
    'draw() must ask autoDelayMs whether this screen gets a clock');
});

test('every redraw cancels the pending advance and the music first', () => {
  // A timer that survives a redraw fires into a screen that has moved on, and
  // a loop that survives one plays over the next game. draw() is the single
  // point every route passes through, so the cancel belongs at its top.
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  const draw = src.slice(src.indexOf('function draw()'));
  const firstLines = draw.slice(0, draw.indexOf('BG.paint.render'));
  assert.ok(/clearAuto\(\)/.test(firstLines),
    'draw() must clear the pending timer before it renders anything');
  assert.ok(/function clearAuto\(\)[\s\S]{0,260}clearTimeout/.test(src),
    'clearAuto must actually clear the timeout');
  assert.ok(/function clearAuto\(\)[\s\S]{0,260}sound[\s\S]{0,40}stop\(\)/.test(src),
    'clearAuto must stop the music too');
});

test('leaving the game entirely stops the music', () => {
  // S and the start-screen link tear the host down and go back to the start
  // screen. Without this the loop plays on underneath a page that no longer
  // has a game on it. Both go through leave(), the one way out.
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  const setup = src.slice(src.indexOf('setup: function ()'));
  assert.ok(/leave\(\)/.test(setup.slice(0, setup.indexOf('},'))),
    'the setup action must leave through leave()');
  const link = src.slice(src.indexOf("toSetup.addEventListener('click'"));
  assert.ok(/leave\(\)/.test(link.slice(0, link.indexOf('});'))),
    'the start-screen link must leave through leave()');
  const leave = src.slice(src.indexOf('function leave()'));
  const body = leave.slice(0, leave.indexOf('\n    }'));
  assert.ok(/clearAuto\(\)/.test(body), 'leave() must clear the timer and the music');
  assert.ok(/stopped = true/.test(body), 'leave() must mark the game stopped');
  assert.ok(/detach\(\)/.test(body), 'leave() must take the keys and the click off');
});

test('the round-done card stops the music', () => {
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  const done = src.slice(src.indexOf('function drawDone('));
  assert.ok(/clearAuto\(\)/.test(done.slice(0, done.indexOf('\n    }'))),
    'drawDone must clear the timer and the music');
});

test('a missing sound module does not stop the game advancing', () => {
  // core/sound.js is only loaded by the one page that needs it. If boot
  // reaches for it unguarded, every other game throws on its first draw.
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  const lines = src.split('\n');
  // Every call site must sit behind a guard on the same line or the line above.
  lines.forEach((line, i) => {
    if (!/BG\.sound\./.test(line)) { return; }
    const context = (lines[i - 1] || '') + line;
    assert.ok(/BG\.sound\s*(&&|\?)/.test(context) || /if\s*\(\s*BG\.sound/.test(context),
      'unguarded BG.sound at line ' + (i + 1) + ': ' + line.trim());
  });
});

test('the clock is armed only by a view that asks for one', () => {
  const { autoDelayMs } = globalThis.BibleGames.boot;
  assert.ok(globalThis.BibleGames.sound, 'core/sound.js must be loaded for this test');
  // The behaviour the seven existing games depend on, stated as behaviour.
  assert.equal(autoDelayMs({ kind: 'quote' }, { musicSeconds: [6, 20] }), null);
  assert.equal(autoDelayMs({ kind: 'card', autoAdvance: false }, {}), null);
  assert.equal(autoDelayMs(null, {}), null);
});

test('a view that asks gets a real draw from the deck\'s own range', () => {
  const { autoDelayMs } = globalThis.BibleGames.boot;
  const card = { kind: 'card', autoAdvance: true };

  // A fallback returns the same number every time; a real draw does not. The
  // band 6000-20000 contains the 12000 fallback, so range alone proves nothing.
  const wide = new Set();
  for (let i = 0; i < 100; i += 1) {
    const ms = autoDelayMs(card, { musicSeconds: [6, 20] });
    assert.ok(ms >= 6000 && ms <= 20000, 'drew ' + ms);
    wide.add(ms);
  }
  assert.ok(wide.size > 1, 'every draw was identical: ' + Array.from(wide));

  // A range that does NOT contain 12000, so the fallback cannot hide inside it.
  for (let i = 0; i < 100; i += 1) {
    const ms = autoDelayMs(card, { musicSeconds: [2, 4] });
    assert.ok(ms >= 2000 && ms <= 4000, 'drew ' + ms + ' for a 2-4 second deck');
  }
});

test('without the sound module the clock still arms, at a fixed fallback', () => {
  // core/sound.js is loaded by one page; every other page lacks it. Reach the
  // fallback on purpose, and put the module back so nothing else sees this.
  const { autoDelayMs } = globalThis.BibleGames.boot;
  const real = globalThis.BibleGames.sound;
  try {
    delete globalThis.BibleGames.sound;
    assert.equal(autoDelayMs({ kind: 'card', autoAdvance: true }, {}), 12000);
    assert.equal(autoDelayMs({ kind: 'card', autoAdvance: true },
                             { musicSeconds: [2, 4] }), 12000);
    assert.equal(autoDelayMs({ kind: 'quote' }, {}), null);
  } finally {
    globalThis.BibleGames.sound = real;
  }
  assert.ok(globalThis.BibleGames.sound, 'the sound module must be restored');
});

test('a deck that does not remember is dealt again instead of running out', () => {
  // Hot Potato sets `remembers: false` because its cards are performances and
  // are never used up. But `seen` still fills as cards are SHOWN, so without
  // this the deck empties WITHIN one evening - and the deck-empty card then
  // tells the room to press R, which used to crash.
  //
  // The two halves, asserted separately so neither can carry the other:
  // buildSession really does return nothing once everything is seen, and
  // clearing `seen` really does bring the cards back.
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  const deal = src.slice(src.indexOf('function dealing('));
  const body = deal.slice(0, deal.indexOf('\n    function '));
  assert.ok(/seen\.clear\(\)/.test(body),
    'dealing() must forget what it has shown when a non-remembering deck runs dry');
  assert.ok(/next\.items\.length \|\| remembers\(deck\)/.test(body),
    'dealing() must only re-deal for a deck that does not remember');

  // And no caller may build a round out of an empty list - that is what threw
  // on every keypress afterwards.
  const rebuild = src.slice(src.indexOf('function rebuild('));
  assert.ok(/if \(!next\.items\.length\) \{ drawDone\(0\); return; \}/
    .test(rebuild.slice(0, rebuild.indexOf('\n    }'))),
    'rebuild() must show the done card rather than deal an empty round');
});

test('countdownPlan reads only a view that asks for a countdown', () => {
  const { countdownPlan } = globalThis.BibleGames.boot;
  assert.equal(countdownPlan(null), null);
  assert.equal(countdownPlan({ kind: 'quote' }), null);
  assert.deepEqual(countdownPlan({ countdown: 10 }), { seconds: 10, advanceAtZero: false });
  assert.deepEqual(countdownPlan({ countdown: 15, advanceAtZero: true }),
                   { seconds: 15, advanceAtZero: true });
  // Only a literal true advances: a truthy string from a typo must not.
  assert.equal(countdownPlan({ countdown: 15, advanceAtZero: 'yes' }).advanceAtZero, false);
});

test('countdownPlan refuses a countdown that cannot be shown', () => {
  const { countdownPlan } = globalThis.BibleGames.boot;
  [0, -5, NaN, '10', Infinity, 601].forEach((bad) => {
    assert.equal(countdownPlan({ countdown: bad }), null, 'accepted ' + bad);
  });
  assert.deepEqual(countdownPlan({ countdown: 600 }), { seconds: 600, advanceAtZero: false });
});

test('every redraw clears the countdown before it paints', () => {
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  const clear = src.slice(src.indexOf('function clearAuto()'));
  assert.ok(/clearInterval\(/.test(clear.slice(0, clear.indexOf('\n    }'))),
    'clearAuto must clear the countdown interval as well as the music timer');
});

test('countdownState counts down in whole seconds, rounding up', () => {
  const { countdownState } = globalThis.BibleGames.boot;
  const plan = { seconds: 10, advanceAtZero: false };
  const T0 = 1000000;
  assert.deepEqual(countdownState(plan, T0, T0),
    { remaining: 10, text: '10', done: false, advance: false });
  assert.equal(countdownState(plan, T0, T0 + 100).remaining, 10, 'still 10 a tenth in');
  assert.equal(countdownState(plan, T0, T0 + 1000).remaining, 9);
  assert.equal(countdownState(plan, T0, T0 + 9001).remaining, 1, 'the last second shows 1');
  assert.deepEqual(countdownState(plan, T0, T0 + 10000),
    { remaining: 0, text: 'TIME!', done: true, advance: false });
  assert.equal(countdownState(plan, T0, T0 + 99999).remaining, 0, 'never negative');
});

test('only a countdown that asks to advance does, and only at zero', () => {
  const { countdownState } = globalThis.BibleGames.boot;
  const T0 = 1000000;
  const plan = { seconds: 15, advanceAtZero: true };
  assert.equal(countdownState(plan, T0, T0 + 14999).advance, false, 'not a moment early');
  assert.equal(countdownState(plan, T0, T0 + 15000).advance, true);
  assert.equal(countdownState({ seconds: 15, advanceAtZero: false }, T0, T0 + 20000).advance, false);
});

test('the countdown tick applies countdownState and computes nothing itself', () => {
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  const tick = src.slice(src.indexOf('countdownTimer = setInterval('));
  const body = tick.slice(0, tick.indexOf('}, 250)'));
  assert.ok(/countdownState\(/.test(body), 'the tick must call countdownState');
  assert.ok(!/remaining|Math\.ceil|Math\.floor/.test(body), 'the tick must not compute remaining itself');
  assert.ok(/st\.advance/.test(body), 'advancing must come from the state');
});

test('every route out of a screen clears its timers: toStart() and dealing() follow clearAuto()', () => {
  // The start-screen link, R/O and the next round all leave the current screen
  // while a countdown or the music may be running. clearAuto() is the only
  // thing that stops them, and a missing call is invisible to a test of what
  // clearAuto contains. So check the callers.
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  const from = src.indexOf('function play(');
  const play = src.slice(from, src.indexOf('function start(deck', from));
  const callRe = /(function\s+)?\b(toStart|dealing)\(/g;
  const calls = [];
  let m;
  while ((m = callRe.exec(play))) {
    if (m[1]) { continue; }                       // a declaration, not a call
    if (m[2] === 'toStart' && play.slice(m.index).indexOf('toStart()') !== 0) { continue; }
    calls.push(m.index);
  }
  // The link and S share leave(), so three: leave, rebuild and nextRound.
  assert.ok(calls.length >= 3, 'expected leave, rebuild and nextRound; found ' + calls.length);
  const bad = [];
  calls.forEach((at) => {
    const before = play.slice(0, at);
    const start = Math.max(before.lastIndexOf('function ('), before.lastIndexOf('function '));
    if (!/clearAuto\(\)/.test(before.slice(start))) {
      bad.push(play.slice(at, at + 40).replace(/\s+/g, ' '));
    }
  });
  assert.deepEqual(bad, [], 'called without clearAuto() first in the same function: ' + bad.join(' | '));
});

// ---- Task 2: teams and the scoreboard ----
const T = () => globalThis.BibleGames.boot.teams;
const NOW = Date.UTC(2026, 11, 6, 19, 0, 0);

test('a fresh night has no teams and no scores', () => {
  assert.deepEqual(T().fresh(NOW), { count: 0, scores: [0, 0, 0, 0, 0], names: ['A', 'B', 'C', 'D', 'E'], log: [], began: NOW });
});

test('a stored night survives, and last week does not', () => {
  const night = T().award(T().setCount(T().fresh(NOW), 2), 1, 4, null);
  const raw = JSON.stringify(night);
  assert.deepEqual(T().load(raw, NOW + 60000).scores, [0, 4, 0, 0, 0]);
  // Eleven hours later is still tonight; thirteen is next time.
  assert.deepEqual(T().load(raw, NOW + 11 * 3600000).scores, [0, 4, 0, 0, 0]);
  assert.deepEqual(T().load(raw, NOW + 13 * 3600000).scores, [0, 0, 0, 0, 0]);
});

test('anything unreadable in storage starts a fresh night', () => {
  [null, '', 'not json', '{}', '{"count":2}', '{"scores":"x","began":1}'].forEach((raw) => {
    assert.deepEqual(T().load(raw, NOW), T().fresh(NOW), 'accepted ' + raw);
  });
});

test('award adds to one team and undo takes exactly that back', () => {
  let n = T().setCount(T().fresh(NOW), 3);
  n = T().award(n, 0, 1, null);
  n = T().award(n, 2, 7, 'ta-03');
  assert.deepEqual(n.scores, [1, 0, 7, 0, 0]);
  const u = T().undo(n);
  assert.deepEqual(u.night.scores, [1, 0, 0, 0, 0]);
  assert.deepEqual(u.undone, { team: 2, points: 7, tag: 'ta-03' });
  assert.equal(T().undo(T().fresh(NOW)).undone, null);
});

test('award does not mutate the night it was given', () => {
  const n = T().fresh(NOW);
  T().award(n, 0, 5, null);
  assert.deepEqual(n.scores, [0, 0, 0, 0, 0]);
  assert.deepEqual(n.log, []);
});

test('undo does not mutate the night it was given', () => {
  const n = T().award(T().fresh(NOW), 1, 2, null);
  T().undo(n);
  assert.deepEqual(n.scores, [0, 2, 0, 0, 0]);
  assert.equal(n.log.length, 1);
});

test('changing the team count keeps the scores', () => {
  let n = T().award(T().setCount(T().fresh(NOW), 3), 2, 6, null);
  n = T().setCount(n, 2);
  assert.equal(n.count, 2);
  assert.deepEqual(n.scores, [0, 0, 6, 0, 0], 'team C keeps its score in case it comes back');
  assert.equal(T().setCount(n, 5).count, 5, 'the room now goes to five');
  assert.equal(T().setCount(n, 1).count, 0);
});

test('a required deck plays with teams without overwriting an Off night', () => {
  const off = T().fresh(NOW);
  const r = T().applyChoice(off, 'required', 0);
  assert.equal(r.playCount, 2);
  assert.equal(r.night.count, 0, 'the saved choice stays Off');
  const three = T().setCount(off, 3);
  assert.equal(T().applyChoice(three, 'required', 3).playCount, 3);
  assert.equal(T().applyChoice(three, false, 3).playCount, 0);
  assert.equal(T().applyChoice(off, undefined, 2).night.count, 2);
});

test('with teams off, the team keys do nothing at all', () => {
  // controls.attach ignores a key whose action is missing, so returning no
  // actions is how "A in a game without teams" stays a no-op.
  const { teamActions } = globalThis.BibleGames.boot;
  const calls = [];
  const award = (t) => calls.push(['award', t]);
  const undo = () => calls.push(['undo']);
  assert.deepEqual(Object.keys(teamActions(0, award, undo)), []);
  assert.deepEqual(Object.keys(teamActions(2, award, undo)).sort(), ['teamA', 'teamB', 'undo']);
  assert.deepEqual(Object.keys(teamActions(3, award, undo)).sort(),
                   ['teamA', 'teamB', 'teamC', 'undo']);
  const three = teamActions(3, award, undo);
  three.teamC(); three.teamA(); three.undo();
  assert.deepEqual(calls, [['award', 2], ['award', 0], ['undo']],
    'C is team index 2 and A is 0 - not the same index');
});

test('storage that throws still lets teams play', () => {
  const { teamStore, teams } = globalThis.BibleGames.boot;
  const broken = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceededError'); },
  };
  const store = teamStore(broken);
  assert.deepEqual(store.read(NOW), teams.fresh(NOW));
  assert.equal(store.write(teams.fresh(NOW)), false);

  const mem = {};
  const ok = teamStore({ getItem: (k) => (k in mem ? mem[k] : null),
                         setItem: (k, v) => { mem[k] = String(v); } });
  const night = teams.award(teams.setCount(teams.fresh(NOW), 2), 1, 3, null);
  assert.equal(ok.write(night), true);
  assert.ok('teams:night' in mem, 'stored under the agreed key');
  assert.deepEqual(ok.read(NOW + 1000).scores, [0, 3, 0, 0, 0]);
});

// ---- Task 2 fix round 1 ----
test('load rejects a night that is wrong in exactly one way', () => {
  const good = () => ({ count: 2, scores: [1, 2, 3, 0, 0], names: ['A', 'B', 'C', 'D', 'E'], log: [], began: NOW });
  const load = (o) => T().load(JSON.stringify(o), NOW);
  assert.deepEqual(load(good()), good(), 'the control night must load as itself');
  const bad = {
    'count 7': Object.assign(good(), { count: 7 }),
    'count 1': Object.assign(good(), { count: 1 }),
    'began missing': (() => { const n = good(); delete n.began; return n; })(),
    'began a string': Object.assign(good(), { began: String(NOW) }),
    'scores length 2': Object.assign(good(), { scores: [1, 2] }),
    'a string in scores': Object.assign(good(), { scores: [1, 'x', 3, 0, 0] }),
    'log not an array': Object.assign(good(), { log: 'nope' }),
  };
  Object.keys(bad).forEach((why) => {
    assert.deepEqual(load(bad[why]), T().fresh(NOW), 'accepted: ' + why);
  });
});

test('the night lasts exactly twelve hours', () => {
  assert.equal(T().NIGHT_MS, 43200000);
  const raw = JSON.stringify(T().award(T().setCount(T().fresh(NOW), 2), 0, 3, null));
  assert.deepEqual(T().load(raw, NOW + T().NIGHT_MS).scores, [3, 0, 0, 0, 0], 'at the limit is tonight');
  assert.deepEqual(T().load(raw, NOW + T().NIGHT_MS + 1).scores, [0, 0, 0, 0, 0], 'a millisecond later is not');
});

test('refused storage keeps the night across a return to the start screen', () => {
  const { teamStore, teams } = globalThis.BibleGames.boot;
  const night = teams.award(teams.setCount(teams.fresh(NOW), 2), 1, 5, null);
  const refuse = () => { throw new Error('SecurityError'); };
  // Neither read nor write works.
  const dead = { getItem: refuse, setItem: refuse };
  assert.equal(teamStore(dead).write(night), false);
  assert.deepEqual(teamStore(dead).read(NOW + 1000).scores, [0, 5, 0, 0, 0],
    'a store built afresh, as drawStart does, still finds the night');
  // Only writing is refused, and an older night is already stored.
  const stale = JSON.stringify(teams.award(teams.setCount(teams.fresh(NOW), 2), 0, 1, null));
  const readOnly = { getItem: () => stale, setItem: refuse };
  assert.equal(teamStore(readOnly).write(night), false);
  assert.deepEqual(teamStore(readOnly).read(NOW + 1000).scores, [0, 5, 0, 0, 0],
    'the newer in-memory night beats the stale stored one');
  // Storage that works again becomes the truth, and the memory is let go.
  const mem = {};
  const good = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  const again = teams.award(night, 0, 2, null);
  assert.equal(teamStore(good).write(again), true);
  assert.deepEqual(teamStore(good).read(NOW + 1000).scores, [2, 5, 0, 0, 0]);
});

test('the round-done card reads roundDoneHint from the raw deck', () => {
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  const done = src.slice(src.indexOf('function drawDone('));
  const body = done.slice(0, done.indexOf('\n    }'));
  assert.ok(/deck\.roundDoneHint/.test(body), 'drawDone must read deck.roundDoneHint');
  // It replaces the count line only while more rounds remain.
  const more = body.slice(body.indexOf('if (nextCount > 0)'), body.indexOf('} else {'));
  assert.ok(/roundDoneHint/.test(more), 'the hint belongs to the more-rounds branch');
  const last = body.slice(body.indexOf('} else {'));
  assert.ok(!/roundDoneHint/.test(last), 'the all-played card keeps its own wording');
});

// ---- Top Answers: the board state, outside the stage machine ----
const B = () => globalThis.BibleGames.boot.boards;
const ANSWERS = [{ text: 'Peter', points: 30 }, { text: 'John', points: 20 },
                 { text: 'Judas', points: 15 }, { text: 'Thomas', points: 10 },
                 { text: 'Matthew', points: 5 }];

test('a board reveals what was said, and nothing beyond the board', () => {
  let s = B().fresh(5);
  s = B().reveal(s, 2);
  assert.deepEqual(s.revealed, [false, false, true, false, false]);
  assert.equal(B().total(s, ANSWERS), 15);
  assert.deepEqual(B().reveal(s, 6), s, 'key 7 on a five-answer board');
  assert.deepEqual(B().reveal(s, 5), s, 'one past the end');
  assert.deepEqual(B().reveal(s, -1), s);
  assert.deepEqual(B().reveal(s, 2), s, 'already showing');
});

test('three strikes and no more', () => {
  let s = B().fresh(5);
  for (let i = 0; i < 5; i += 1) { s = B().strike(s); }
  assert.equal(s.strikes, 3);
});

test('the board total counts only what has been revealed', () => {
  const s = B().reveal(B().reveal(B().fresh(5), 0), 4);
  assert.equal(B().total(s, ANSWERS), 35, 'Peter and Matthew, not the whole board');
  assert.equal(B().total(B().revealAll(s), ANSWERS), 80);
  assert.equal(B().total(B().fresh(5), ANSWERS), 0);
});

test('the pure board functions do not mutate', () => {
  const s = B().fresh(5);
  B().reveal(s, 0); B().strike(s); B().revealAll(s); B().setAwarded(s, true);
  assert.deepEqual(s, B().fresh(5));
  assert.equal(B().setAwarded(s, true).awarded, true);
  assert.equal(B().setAwarded(B().setAwarded(s, true), false).awarded, false);
});

const NIGHT0 = () => T().setCount(T().fresh(NOW), 2);
const revealed = (...idx) => idx.reduce((s, i) => B().reveal(s, i), B().fresh(5));

test('awarding a board gives its revealed total to the team, tagged with the board, once', () => {
  const s = revealed(1, 2, 4);                       // 20 + 15 + 5
  const a = B().award(NIGHT0(), 1, 'ta-07', s, ANSWERS);
  assert.deepEqual(a.night.scores, [0, 40, 0, 0, 0]);
  assert.deepEqual(a.night.log, [{ team: 1, points: 40, tag: 'ta-07' }]);
  assert.equal(a.state.awarded, true);
  const again = B().award(a.night, 0, 'ta-07', a.state, ANSWERS);
  assert.deepEqual(again.night.scores, [0, 40, 0, 0, 0], 'a second award is ignored, whoever asks');
  assert.equal(again.night.log.length, 1);
  assert.equal(again.state.awarded, true);
});

test('a board with nothing revealed awards nothing and stays awardable', () => {
  const a = B().award(NIGHT0(), 0, 'ta-07', B().fresh(5), ANSWERS);
  assert.deepEqual(a.night.scores, [0, 0, 0, 0, 0]);
  assert.equal(a.night.log.length, 0);
  assert.equal(a.state.awarded, false);
});

test('undo frees the board it undid, and only that board', () => {
  const s1 = revealed(0);                            // 30
  const s2 = revealed(1);                            // 20
  let night = NIGHT0();
  const a1 = B().award(night, 0, 'ta-01', s1, ANSWERS);
  const a2 = B().award(a1.night, 1, 'ta-02', s2, ANSWERS);
  const states = { 'ta-01': a1.state, 'ta-02': a2.state };
  const u = B().undo(a2.night, states);
  assert.deepEqual(u.night.scores, [30, 0, 0, 0, 0]);
  assert.equal(u.states['ta-02'].awarded, false, 'the board that was undone can be awarded again');
  assert.equal(u.states['ta-01'].awarded, true, 'another board stays awarded');
  assert.deepEqual(u.undone, { team: 1, points: 20, tag: 'ta-02' });
  const re = B().award(u.night, 0, 'ta-02', u.states['ta-02'], ANSWERS);
  assert.deepEqual(re.night.scores, [50, 0, 0, 0, 0]);
  // Undoing a plain +1 (no tag) frees nobody.
  const plain = T().award(NIGHT0(), 0, 1, null);
  const up = B().undo(plain, { 'ta-01': a1.state });
  assert.equal(up.states['ta-01'].awarded, true);
  assert.deepEqual(up.night.scores, [0, 0, 0, 0, 0]);
  assert.equal(B().undo(NIGHT0(), states).undone, null, 'nothing to undo');
});

test('merging a board into its view adds the live state and puts nothing else in', () => {
  const view = { kind: 'board', prompt: 'P', slots: ANSWERS.map((a, i) => ({
    number: i + 1, text: a.text, points: a.points, shown: false })) };
  const s = B().setAwarded(B().strike(revealed(0, 3)), true);
  const m = B().merge(view, s);
  assert.deepEqual(m.slots.map((x) => x.shown), [true, false, false, true, false]);
  assert.equal(m.strikes, 1);
  assert.equal(m.awarded, true);
  assert.equal(m.total, 40);
  assert.equal(view.slots[0].shown, false, 'the view it was given is untouched');
  // At the reveal-everything stage every slot is already shown and stays so.
  const all = B().merge({ kind: 'board', slots: view.slots.map((x) => Object.assign({}, x, { shown: true })) }, B().fresh(5));
  assert.deepEqual(all.slots.map((x) => x.shown), [true, true, true, true, true]);
  assert.equal(all.total, 0, 'the points are for what was said, not the whole board');
  // Anything that is not a board passes through unchanged.
  const other = { kind: 'text', prompt: 'x' };
  assert.equal(B().merge(other, s), other);
});

test('the team keys award a whole board on a board and a single point on anything else', () => {
  const view = { kind: 'board', id: 'ta-05', slots: ANSWERS.map((a, i) => ({
    number: i + 1, text: a.text, points: a.points, shown: false })) };
  const states = { 'ta-05': revealed(0, 1) };       // 50
  const onBoard = B().teamAward(NIGHT0(), 2, view, states);
  assert.deepEqual(onBoard.night.scores, [0, 0, 50, 0, 0]);
  assert.equal(onBoard.night.log[0].tag, 'ta-05');
  assert.equal(onBoard.states['ta-05'].awarded, true);
  assert.equal(states['ta-05'].awarded, false, 'the map it was given is untouched');
  const twice = B().teamAward(onBoard.night, 0, view, onBoard.states);
  assert.deepEqual(twice.night.scores, [0, 0, 50, 0, 0]);
  // Not a board: the old behaviour, one point, no tag, no board state touched.
  const plain = B().teamAward(NIGHT0(), 1, { kind: 'quote', id: 'wq-01' }, states);
  assert.deepEqual(plain.night.scores, [0, 1, 0, 0, 0]);
  assert.deepEqual(plain.night.log, [{ team: 1, points: 1, tag: null }]);
  assert.equal(plain.states, states);
  const plainAgain = B().teamAward(plain.night, 1, { kind: 'quote', id: 'wq-01' }, states);
  assert.deepEqual(plainAgain.night.scores, [0, 2, 0, 0, 0], 'plain points are not once-only');
});

test('a board that has been awarded takes no more reveals or strikes until it is undone', () => {
  const s = B().setAwarded(revealed(0), true);
  assert.deepEqual(B().reveal(s, 3), s);
  assert.deepEqual(B().strike(s), s);
  assert.equal(B().total(B().reveal(s, 3), ANSWERS), 30, 'the total still says what was given');
  const open = B().setAwarded(s, false);
  assert.equal(B().reveal(open, 3).revealed[3], true);
  assert.equal(B().strike(open).strikes, 1);
  assert.equal(B().revealAll(s).revealed.every(Boolean), true, 'Space still shows the rest');
});

test('the start screen names the teams the night used, and never invents one at 0', () => {
  const shown = (count, scores) => T().shown({ count, scores, log: [], began: NOW });
  assert.equal(shown(0, [5, 3, 0]), 2, 'a required game on an Off night: A and B, no C');
  assert.equal(shown(0, [5, 0, 0]), 2, 'never fewer than two');
  assert.equal(shown(0, [0, 0, 4]), 3, 'C scored, so C is shown');
  assert.equal(shown(3, [5, 3, 0]), 3, 'three teams chosen: C is shown at 0');
  assert.equal(shown(2, [5, 3, 7]), 3, 'a C kept from a three-team game earlier is not hidden');
  assert.equal(shown(2, [0, 0, 0]), 2);
});

test('up to five teams: actions, choices and the preselect', () => {
  const { teamActions, teamPreselect, teamOptions, legendItems } = globalThis.BibleGames.boot;
  const f = () => T().fresh(NOW);
  const noop = () => {};
  assert.deepEqual(Object.keys(teamActions(5, noop, noop)).sort(),
    ['teamA', 'teamB', 'teamC', 'teamD', 'teamE', 'undo']);
  assert.equal('teamD' in teamActions(3, noop, noop), false);
  assert.equal('teamC' in teamActions(2, noop, noop), false);
  const calls = [];
  const five = teamActions(5, (t) => calls.push(t), noop);
  five.teamD(); five.teamE();
  assert.deepEqual(calls, [3, 4]);

  assert.equal(T().applyChoice(f(), true, 4).playCount, 4);
  assert.equal(T().applyChoice(f(), 'required', 5).playCount, 5);
  assert.equal(T().applyChoice(f(), 'required', 7).playCount, 2);

  const parked = Object.assign(f(), { scores: [1, 0, 2, 0, 0] });
  assert.equal(teamPreselect(parked, 'required'), 3, 'team C is not hidden');
  assert.equal(teamPreselect(T().setCount(parked, 4), 'required'), 4);
  assert.equal(teamPreselect(f(), true), 0, 'an optional deck keeps Off');

  assert.deepEqual(teamOptions(true).map((o) => o.label),
    ['Off', '2 teams', '3 teams', '4 teams', '5 teams']);
  assert.deepEqual(teamOptions('required').map((o) => o.value), [2, 3, 4, 5]);

  const base = [['Space', 'reveal'], ['\u2190', 'back'], ['R', 'shuffle'],
    ['O', 'deck order'], ['F', 'fullscreen'], ['Home', 'restart'],
    ['S', 'start screen'], ['A B', 'score'], ['\u232b', 'undo'], ['?', 'this']];
  assert.deepEqual(legendItems(2, false, f()), base);
  assert.deepEqual(legendItems(2, false), base, 'no night means default names');
  assert.deepEqual(legendItems(4, false, f()).filter((p) => p[1] === 'score'), [['A B C D', 'score']]);
  assert.deepEqual(legendItems(5, false, f()).filter((p) => p[1] === 'score'), [['A B C D E', 'score']]);
  const named = globalThis.BibleGames.teams.rename(f(), 1, 'Lions');
  const items = legendItems(2, false, named);
  assert.ok(items.some((p) => p[0] === 'A' && p[1] === 'A'));
  assert.ok(items.some((p) => p[0] === 'B' && p[1] === 'Lions'));
  assert.equal(items.some((p) => p[0] === 'A B'), false);
});

test('the in-game scoreboard line: Team A for 2-3 default teams, names alone otherwise', () => {
  const { boardText } = globalThis.BibleGames.boot;
  const TT = globalThis.BibleGames.teams;
  const f = () => TT.fresh(NOW);
  const n = TT.award(f(), 1, 5, null);
  assert.equal(boardText(n, 2), 'Team A 0 · Team B 5', 'two default teams as today');
  assert.equal(boardText(n, 3), 'Team A 0 · Team B 5 · Team C 0', 'three default teams as today');
  assert.equal(boardText(n, 4), 'A 0 · B 5 · C 0 · D 0', 'four teams: no prefix');
  assert.equal(boardText(TT.rename(n, 1, 'Lions'), 2), 'A 0 · Lions 5', 'a name stands alone');
});

test('a board total goes to team E when E is pressed', () => {
  const view = { kind: 'board', id: 'ta-05', slots: ANSWERS.map((a, i) => ({
    number: i + 1, text: a.text, points: a.points, shown: false })) };
  const night = T().setCount(T().fresh(NOW), 5);
  const r = B().teamAward(night, 4, view, { 'ta-05': revealed(0, 1) });
  assert.deepEqual(r.night.scores, [0, 0, 0, 0, 50]);
});
