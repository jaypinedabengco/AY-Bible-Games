'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../core/normalize.js');
require('../core/views.js');
require('../core/gm.js');
const { hashCode, credentials, matchesLogin, rows } = globalThis.BibleGames.gm;

const deck = () => ({
  id: 'book-names',
  puzzles: [
    {
      id: 'bn-02', answer: 'JEREMIAH', flag: 'risky',
      ref: { testament: 'Old', division: 'Major Prophets', position: 24 },
      clues: [{ img: 'Jerry_Mouse.webp', word: 'JERRY' }, { img: 'maya.jpg', word: 'MAYA' }],
    },
    {
      id: 'bn-01', answer: 'JONAH', type: 'image', img: 'whale.jpg',
      ref: { testament: 'Old', division: 'Minor Prophets', position: 32 },
    },
    {
      id: 'bn-03', answer: 'RUTH',
      variants: [
        { type: 'rebus', clues: [{ img: 'root.svg', word: 'ROOT' }] },
        { type: 'image', img: 'ruth-member.jpg' },
      ],
    },
  ],
});

test('hashing is deterministic and ignores case and surrounding space', () => {
  assert.equal(hashCode('Sabbath1844'), hashCode('Sabbath1844'));
  assert.equal(hashCode('  sabbath1844  '), hashCode('SABBATH1844'));
});

test('different codes hash differently', () => {
  assert.notEqual(hashCode('alpha'), hashCode('omega'));
});

test('hashing returns an unsigned 32-bit integer', () => {
  const h = hashCode('anything');
  assert.ok(Number.isInteger(h) && h >= 0 && h <= 0xffffffff, `got ${h}`);
});

test('the right username and password unlock, the wrong ones do not', () => {
  const stored = credentials('GM', 'Adventist');
  assert.equal(matchesLogin('GM', 'Adventist', stored), true);
  assert.equal(matchesLogin('GM', 'wrong', stored), false);
  assert.equal(matchesLogin('someone', 'Adventist', stored), false);
  assert.equal(matchesLogin('someone', 'wrong', stored), false);
});

test('surrounding space and letter case are forgiven', () => {
  // A phone keyboard capitalises without being asked; the gate should not
  // punish that when the whole point is convenience.
  const stored = credentials('GM', 'Adventist');
  assert.equal(matchesLogin(' gm ', ' adventist ', stored), true);
  assert.equal(matchesLogin('Gm', 'ADVENTIST', stored), true);
});

test('a blank username or password never unlocks', () => {
  // Otherwise a bare Enter would open the answers.
  const stored = credentials('GM', 'Adventist');
  assert.equal(matchesLogin('', 'Adventist', stored), false);
  assert.equal(matchesLogin('GM', '', stored), false);
  assert.equal(matchesLogin('   ', '   ', stored), false);
  assert.equal(matchesLogin(null, null, stored), false);
  // And not even against the hash of two blanks.
  assert.equal(matchesLogin('', '', credentials('', '')), false);
});

test('the two fields cannot be swapped', () => {
  const stored = credentials('GM', 'Adventist');
  assert.equal(matchesLogin('Adventist', 'GM', stored), false);
});

test('rows are sorted by id, not by deck order', () => {
  assert.deepEqual(rows(deck()).map((r) => r.id), ['bn-01', 'bn-02', 'bn-03']);
});

test('a row carries what the game master needs to run the puzzle', () => {
  const r = rows(deck()).find((x) => x.id === 'bn-02');
  assert.equal(r.answer, 'JEREMIAH');
  assert.equal(r.ref, 'Old Testament · Major Prophets · book 24 of 66');
  assert.equal(r.working, 'JERRY + MAYA');
  assert.deepEqual(r.flags, ['risky']);
});

test('a direct-picture puzzle has no working line', () => {
  assert.equal(rows(deck()).find((x) => x.id === 'bn-01').working, null);
});

test('a puzzle with variants reports every picture it might draw', () => {
  // The projector draws one variant and the GM cannot know which, so the row
  // reports all of them. A picture-only variant contributes no working line -
  // there is nothing to read out, so `workings` holds just the rebus.
  const r = rows(deck()).find((x) => x.id === 'bn-03');
  assert.equal(r.pictures.length, 2, 'two variants, so two possible pictures');
  assert.deepEqual(r.workings, ['ROOT']);
});

test('every puzzle in the deck gets exactly one row', () => {
  assert.equal(rows(deck()).length, 3);
});

test('a quote puzzle gives the game master every line it might ask', () => {
  const out = rows({
    id: 'who-said-it',
    puzzles: [{
      id: 'qs-07', answer: 'PETER',
      variants: [
        { type: 'quote', quote: 'You are the Christ, the Son of the living God.',
          verse: 'Matthew 16:16', clue: 'a fisherman; Jesus called him a rock' },
        { type: 'quote', quote: 'I do not know the Man!', verse: 'Matthew 26:72',
          clue: 'he said it three times, before dawn', flag: 'unverified' },
        { type: 'quote', lang: 'fil', answer: 'PEDRO', quote: null,
          verse: 'Mateo 16:16', clue: 'isang mangingisda' },
      ],
    }],
  });
  assert.equal(out.length, 1);
  const r = out[0];
  assert.equal(r.answer, 'PETER');
  assert.equal(r.quotes.length, 3);
  assert.deepEqual(r.quotes[1], {
    quote: 'I do not know the Man!',
    verse: 'Matthew 26:72',
    clue: 'he said it three times, before dawn',
    lang: 'en',
    answer: 'PETER',
    waiting: false,
    spoken: true,
  });
  assert.equal(r.quotes[2].lang, 'fil');
  assert.equal(r.quotes[2].answer, 'PEDRO');
  assert.equal(r.quotes[2].waiting, true, 'no text yet, so it is dormant');
  assert.equal(r.working, 'You are the Christ, the Son of the living God.');
  assert.deepEqual(r.flags, ['unverified']);
});

// The game master page prints these lines too, and a deed shown in quotation
// marks there reads as something the person said - the same confusion the
// projector avoids, on the page that settles arguments.
test('a deed reaches the game master page unquoted', () => {
  const out = rows({
    id: 'who-did-it',
    spoken: false,
    puzzles: [{
      id: 'wd-01', answer: 'MOSES',
      variants: [
        { type: 'quote', quote: 'Smashed two stone tablets at the foot of a mountain',
          verse: 'Exodus 32:19', clue: 'he came down to find a golden calf and dancing' },
      ],
    }],
  });
  assert.equal(out[0].quotes[0].spoken, false);
});

test('a picture puzzle has no quotes', () => {
  const out = rows({
    id: 'book-names',
    puzzles: [{ id: 'bn-01', answer: 'GENESIS',
                clues: [{ img: 'jeans.jpg', word: 'JEANS' }] }],
  });
  assert.deepEqual(out[0].quotes, []);
  assert.equal(out[0].working, 'JEANS');
});

test('a row carries the name in every language the puzzle is asked in', () => {
  // The game master is reading a phone in a dark hall. If the round is running
  // in Tagalog, the answer they need is PEDRO - having it only in small print
  // inside a quote block is not good enough.
  const out = rows({
    id: 'who-said-it',
    puzzles: [{
      id: 'qs-05', answer: 'PETER',
      variants: [
        { type: 'quote', lang: 'en', quote: 'You are the Christ.', verse: 'Matthew 16:16' },
        { type: 'quote', lang: 'fil', answer: 'PEDRO', quote: 'Ikaw ang Cristo.',
          verse: 'Mateo 16:16' },
      ],
    }],
  });
  assert.equal(out[0].answer, 'PETER');
  assert.deepEqual(out[0].names, { en: 'PETER', fil: 'PEDRO' });
});

test('a name that is the same in both languages is not listed twice', () => {
  const out = rows({
    id: 'who-said-it',
    puzzles: [{
      id: 'qs-41', answer: 'DANIEL',
      variants: [
        { type: 'quote', lang: 'en', quote: 'My God sent His angel', verse: 'Daniel 6:22' },
        { type: 'quote', lang: 'fil', answer: 'DANIEL', quote: 'Ang Dios ko', verse: 'Daniel 6:22' },
      ],
    }],
  });
  assert.deepEqual(out[0].names, { en: 'DANIEL' }, 'DANIEL beside DANIEL is noise');
});

test('a picture puzzle lists only its one name', () => {
  const out = rows({
    id: 'book-names',
    puzzles: [{ id: 'bn-01', answer: 'GENESIS',
                clues: [{ img: 'jeans.jpg', word: 'JEANS' }] }],
  });
  assert.deepEqual(out[0].names, { en: 'GENESIS' });
});

test('a trail puzzle gives the game master its objects and verses', () => {
  const out = rows({
    id: 'object-trail',
    puzzles: [{
      id: 'ot-01', answer: 'SAMSON',
      variants: [{
        type: 'trail',
        items: [
          { verse: 'Judges 14:8', pictures: [{ word: 'honey' }, { word: 'a lion' }] },
          { verse: 'Judges 16:29', pictures: [{ word: 'two pillars' }] },
        ],
      }],
    }],
  });
  assert.equal(out[0].answer, 'SAMSON');
  assert.deepEqual(out[0].trails, [[
    { words: 'honey + a lion', verse: 'Judges 14:8', imgs: [] },
    { words: 'two pillars', verse: 'Judges 16:29', imgs: [] },
  ]]);
  assert.equal(out[0].working, 'honey + a lion → two pillars',
    'so the filter and the row line still say something useful');
});

test('a trail carries whatever pictures have been sourced for it', () => {
  // The game master had the words and the verses but never the pictures, so a
  // sourced trail looked bare on the phone while every other game showed its
  // artwork.
  const out = rows({
    id: 'object-trail',
    puzzles: [{
      id: 'ot-14', answer: 'ABRAHAM',
      variants: [{
        type: 'trail',
        items: [
          { verse: 'Genesis 22:6', pictures: [
            { word: 'firewood', img: 'abraham-firewood.webp' },
            { word: 'a knife', img: 'abraham-knife.jpg' }] },
          { verse: 'Genesis 22:13', pictures: [{ word: 'a ram' }] },
        ],
      }],
    }],
  });
  assert.deepEqual(out[0].trails[0][0].imgs,
    ['abraham-firewood.webp', 'abraham-knife.jpg']);
  assert.deepEqual(out[0].trails[0][1].imgs, [],
    'a step with no picture yet simply has none');
});

test('a map puzzle reaches the game master with its map, its verse and its clue', () => {
  const d = {
    id: 'name-the-place',
    puzzles: [{
      id: 'np-02', answer: 'BETHLEHEM',
      variants: [
        { type: 'map', lang: 'en', answer: 'BETHLEHEM', extent: 'holyland',
          at: [35.2, 31.7], verse: 'Micah 5:2', clue: 'little among the thousands' },
        { type: 'map', lang: 'fil', answer: 'BETLEHEM', extent: 'holyland',
          at: [35.2, 31.7], verse: 'Micah 5:2', clue: 'maliit sa mga angkan' },
      ],
    }],
  };
  const row = rows(d)[0];
  assert.equal(row.places.length, 2);
  assert.deepEqual(row.places.map((p) => p.answer), ['BETHLEHEM', 'BETLEHEM']);
  assert.equal(row.places[0].extent, 'holyland');
  assert.deepEqual(row.places[0].at, [35.2, 31.7]);
  assert.equal(row.places[1].lang, 'fil');
  // The room is looking at a dot, so the clue is the working.
  assert.deepEqual(row.workings, ['little among the thousands', 'maliit sa mga angkan']);
});

test('a deck with no maps has no places on any row', () => {
  assert.ok(rows(deck()).every((r) => Array.isArray(r.places) && r.places.length === 0));
});

// gm.js was the only core module that captured `var BG = root.BibleGames` as
// the file was evaluated. That made it depend on its <script> tag coming after
// normalize.js and views.js - and there is no build step to keep script tags in
// order. The failure would be a Game Master page showing no answers at all, on
// a phone, in a dark hall, with the round already running.
test('gm reads BibleGames when it is used, not when the file loads', () => {
  const fs = require('fs');
  const path = require('path');
  const g = {};
  g.window = g;
  const load = (m) => new Function('window', 'globalThis', fs.readFileSync(
    path.join(__dirname, '..', 'core', m + '.js'), 'utf8')).call(g, g, g);

  load('gm');                       // FIRST, with nothing yet to capture
  const early = g.BibleGames.gm.rows;
  ['normalize', 'views'].forEach(load);   // and only then what it needs

  assert.doesNotThrow(() => early(deck()),
    'gm.js must not depend on being loaded last');
  assert.deepEqual(early(deck()).map((r) => r.id), rows(deck()).map((r) => r.id));
});

test('a sides row works as "<left> / <right>"', () => {
  const r = rows({ id: 'pick-a-side', puzzles: [
    { id: 'ps-01', answer: "Lions' den or fiery furnace",
      variants: [{ type: 'sides', options: ["Lions' den", 'Fiery furnace'] }] }] })[0];
  assert.equal(r.working, "Lions' den / Fiery furnace");
  assert.deepEqual(r.workings, ["Lions' den / Fiery furnace"]);
});

test('a charades row works as "<category>: <word>"', () => {
  const r = rows({ id: 'charades', puzzles: [
    { id: 'rc-01', answer: 'Noah',
      variants: [{ type: 'charades', category: 'Character' }] }] })[0];
  assert.equal(r.working, 'Character: Noah');
  assert.deepEqual(r.workings, ['Character: Noah']);
});

test('a challenge row works as its check', () => {
  const r = rows({ id: 'together', puzzles: [
    { id: 'tg-01', answer: 'Count to twenty',
      variants: [{ type: 'challenge', check: 'Twenty reached with no repeats.' }] }] })[0];
  assert.equal(r.working, 'Twenty reached with no repeats.');
  assert.deepEqual(r.workings, ['Twenty reached with no repeats.']);
});

test('a corners row shows the colour and the answer', () => {
  const mk = (opts, answer) => rows({ id: 'four-corners', puzzles: [
    { id: 'fc-01', answer, ref: 'Daniel 5:1-5',
      variants: [{ type: 'corners', prompt: 'Q?', options: opts }] }] })[0];
  const r = mk(['Nebuchadnezzar', 'Belshazzar', 'Darius', 'Cyrus'], 'Belshazzar');
  assert.equal(r.working, 'BLUE: Belshazzar');
  assert.deepEqual(r.workings, ['BLUE: Belshazzar']);
  assert.equal(mk(['A', 'B', 'C', 'D'], 'A').working, 'RED: A');
  assert.equal(mk(['A', 'B', 'C', 'D'], 'C').working, 'GREEN: C');
  assert.equal(mk(['A', 'B', 'C', 'D'], 'D').working, 'YELLOW: D');
});

test('a whisper row works as the verse and its reference', () => {
  const r = rows({ id: 'pass-it-down', puzzles: [
    { id: 'pd-01', answer: 'John 11:35',
      variants: [{ type: 'whisper', quote: 'Jesus wept.', verse: 'John 11:35' }] }] })[0];
  assert.equal(r.working, 'Jesus wept.');
  assert.deepEqual(r.workings, ['Jesus wept.']);
});

test('a board row lists every answer with its points', () => {
  const r = rows({ id: 'top-answers', puzzles: [
    { id: 'ta-01', answer: 'Disciples',
      variants: [{ type: 'board', prompt: 'Name one of the twelve disciples',
        answers: [{ text: 'Peter', points: 30 }, { text: 'John', points: 20 },
                  { text: 'Judas', points: 15 }, { text: 'Thomas', points: 10 }] }] }] })[0];
  assert.equal(r.working, 'Peter 30 \u00b7 John 20 \u00b7 Judas 15 \u00b7 Thomas 10');
  assert.deepEqual(r.workings, [r.working]);
});

test('a fact board row adds the true answers it leaves off, so a right answer is not marked wrong', () => {
  const r = rows({ id: 'top-answers', puzzles: [
    { id: 'ta-01', answer: 'Disciples', ref: 'Matthew 10:2-4', type: 'board',
      prompt: 'Name one of the twelve disciples',
      answers: [{ text: 'Peter', points: 30 }, { text: 'John', points: 20 },
                { text: 'Judas', points: 15 }, { text: 'Thomas', points: 10 }],
      alsoRight: ['Bartholomew', 'Thaddeus (Lebbeus)'] }] })[0];
  assert.equal(r.working, 'Peter 30 \u00b7 John 20 \u00b7 Judas 15 \u00b7 Thomas 10'
    + ' \u2014 also right, not on the board: Bartholomew, Thaddeus (Lebbeus)');
});

test('"Ask them all again" forgets every key roundMemoryKeys names, Bible Jeopardy\'s saved boards included', () => {
  // What the keys DO is played out in play.test.js; this pins that the page's
  // button goes through them rather than clearing the asked record alone.
  const { roundMemoryKeys } = globalThis.BibleGames.gm;
  assert.deepEqual(roundMemoryKeys('bible-jeopardy'), ['asked:bible-jeopardy', 'jeopardy:bible-jeopardy']);
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'gm.html'), 'utf8');
  const forget = src.slice(src.indexOf("b.textContent = 'Ask them all again'"));
  assert.match(forget.slice(0, 1200), /BibleGames\.gm\.roundMemoryKeys\(deckId\)\.forEach\(function \(k\) \{\s*localStorage\.removeItem\(k\);/);
  assert.doesNotMatch(forget.slice(0, 1200), /removeItem\(askedKey\(/);
});
