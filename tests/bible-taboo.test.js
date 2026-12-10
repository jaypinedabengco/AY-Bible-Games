'use strict';
// Bible Taboo. The describer sees a word and four words they may not say; their
// team sits with backs to the screen. The engine half of this file runs the
// view and the validator; the deck half checks every banned word against the
// card's passage as it was FETCHED and committed
// (tools/fetch-bible-taboo.js -> tools/bible-taboo-source.json).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

require('../core/normalize.js');
require('../core/order.js');
require('../core/views.js');
require('../core/gm.js');
require('../tools/validate.js');
const BG = globalThis.BibleGames;
const { normalizePuzzle } = BG.normalize;
const { byType } = BG.views;

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');

// ---- The screen -------------------------------------------------------------

const CARD = () => normalizePuzzle({
  id: 'tb-901', answer: 'Noah', difficulty: 1, ref: 'Genesis 7:1-12',
  variants: [{ type: 'taboo', category: 'Person', banned: ['ark', 'flood', 'rain', 'animals'] }],
});

test('three screens: the describer comes up, the word against a 45-second clock, the word for all', () => {
  const p = CARD();
  const v = p.variants[0];
  assert.equal(byType.taboo.stages(v, p), 2);
  const up = byType.taboo.view(p, v, 0);
  assert.equal(up.kind, 'taboo');
  assert.equal(up.nextDescriber, true);
  assert.equal(up.countdown, undefined);
  const play = byType.taboo.view(p, v, 1);
  assert.equal(play.word, 'Noah');
  assert.equal(play.category, 'Person');
  assert.deepEqual(play.banned, ['ark', 'flood', 'rain', 'animals']);
  assert.equal(play.countdown, 45);
  assert.equal(play.advanceAtZero, undefined, 'the driver scores and presses on');
  assert.equal(play.autoAdvance, undefined);
  assert.equal(play.answered, null);
  const all = byType.taboo.view(p, v, 2);
  assert.equal(all.countdown, undefined);
  assert.deepEqual(all.answered, { answer: 'Noah', ref: 'Genesis 7:1-12' });
});

test('the first screen carries neither the word nor its banned words: the team may still be facing it', () => {
  const p = CARD();
  const json = JSON.stringify(byType.taboo.view(p, p.variants[0], 0));
  assert.doesNotMatch(json, /Noah|ark|flood|rain|animals|Genesis/, json);
});

test('the view hands the renderer a copy of the banned words, not the deck\'s own list', () => {
  const p = CARD();
  const play = byType.taboo.view(p, p.variants[0], 1);
  play.banned.push('boat');
  assert.equal(p.variants[0].banned.length, 4);
});

// ---- The validator ----------------------------------------------------------

function deckOf(puzzles) { return { id: 'x', title: 'x', teams: 'required', puzzles: puzzles }; }
function card(answer, banned, category) {
  return { id: 'tb-1', answer: answer, difficulty: 1,
    variants: [{ type: 'taboo', category: category || 'Object', banned: banned }] };
}
const errorsOf = (d) => BG.validate.validate(d).errors;

test('the validator wants a category and four different banned words, none of them the word', () => {
  assert.deepEqual(errorsOf(deckOf([card('Burning bush', ['fire', 'Moses', 'shoes', 'holy'])])), []);
  assert.match(errorsOf(deckOf([card('Burning bush', ['fire', 'Moses', 'shoes'])])).join('\n'),
    /exactly four banned words/);
  assert.match(errorsOf(deckOf([card('Burning bush', ['fire', 'Moses', 'shoes', 'Fire'])])).join('\n'),
    /Fire twice/);
  assert.match(errorsOf(deckOf([card('Burning bush', ['fire', 'Moses', 'shoes', 'bush'])])).join('\n'),
    /bush is the word itself, or a word from it/);
  assert.match(errorsOf(deckOf([card('Manna', ['bread', 'heaven', 'morning', 'manna'])])).join('\n'),
    /manna is the word itself/);
  assert.match(errorsOf(deckOf([card('Manna', ['bread', 'heaven', 'morning', ' '])])).join('\n'),
    /must be non-empty text/);
  assert.match(errorsOf(deckOf([card('Manna', ['bread', 'heaven', 'morning', 'dew'], 'Food')])).join('\n'),
    /taboo category must be one of Person, Place, Object, Event/);
});

// ---- The deck ---------------------------------------------------------------

const source = JSON.parse(read('tools', 'bible-taboo-source.json'));
function deck() {
  const g = { window: {} };
  g.window = g;
  new Function('window', read('games', 'bible-taboo', 'deck.js'))(g);
  return g.DECK;
}
const cards = () => deck().puzzles.map((p) => ({ p, v: p.variants[0] }));
const CATS = ['Person', 'Place', 'Object', 'Event'];

test('the deck validates; teams are required and the deck is never used up', () => {
  const d = deck();
  assert.deepEqual(BG.validate.validate(d).errors, []);
  assert.equal(d.id, 'bible-taboo');
  assert.equal(d.idPrefix, 'tb');
  assert.equal(d.teams, 'required');
  assert.equal(d.remembers, false);
  assert.deepEqual(d.languages, ['en']);
  assert.equal(d.sessionSize, 10);
  assert.match(d.howToPlay.join(' '), /presses A, B or C/);
  assert.match(d.howToPlay.join(' '), /the word itself, or any word from it/);
});

test('about eighty cards, one taboo variant each, every category 15 or more, every difficulty used', () => {
  assert.ok(cards().length >= 75, 'only ' + cards().length);
  const ids = cards().map(({ p }) => p.id);
  assert.deepEqual(ids, ids.map((_, i) => 'tb-' + String(i + 1).padStart(3, '0')));
  const count = {};
  const diff = {};
  cards().forEach(({ p, v }) => {
    assert.equal(p.variants.length, 1, p.id);
    assert.equal(v.type, 'taboo', p.id);
    assert.ok(CATS.indexOf(v.category) !== -1, p.id);
    assert.ok(p.answer.length <= 30, p.id + ' is long');
    count[v.category] = (count[v.category] || 0) + 1;
    diff[p.difficulty] = true;
  });
  CATS.forEach((c) => assert.ok(count[c] >= 15, c + ' has ' + count[c]));
  assert.deepEqual(Object.keys(diff).sort(), ['1', '2', '3']);
  const words = cards().map(({ p }) => p.answer.toLowerCase());
  assert.equal(new Set(words).size, words.length);
});

// Lower case, curly apostrophes read as straight ones, the KJV's dashed names
// (Beth–shittah) as hyphens.
const plain = (s) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[–—]/g, '-');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A word, whole, with at most a plain ending: "dream" is in "he dreamed", and
// "ark" is NOT in "dark".
const hasWord = (text, w) => new RegExp('(^|[^a-z])' + esc(plain(w)) + "(s|es|d|ed|ing)?([^a-z]|$)").test(plain(text));
const passageOf = (id) => source.passages.filter((x) => x.id === id)[0];
const textOf = (x) => x.verses.map((v) => v.text).join(' ');

test('the word-finder finds a word and its plain endings, and nothing inside another word', () => {
  assert.ok(hasWord('And he dreamed, and behold a ladder', 'dream'));
  assert.ok(hasWord('the seven locks of his head', 'lock'));
  assert.ok(hasWord('Jezebel’s table', 'Jezebel'));
  assert.ok(!hasWord('darkness was upon the face of the deep', 'ark'));
  assert.ok(!hasWord('the bushel', 'bush'));
});

test('every banned word is in the card\'s own passage, as it was fetched', () => {
  let found = 0;
  cards().forEach(({ p, v }) => {
    const x = passageOf(p.id);
    assert.ok(x, p.id + ' has no fetched passage');
    v.banned.forEach((w) => {
      assert.ok(hasWord(textOf(x), w), p.id + ' ' + p.answer + ': "' + w + '" is not in ' + p.ref);
      found += 1;
    });
  });
  assert.equal(found, cards().length * 4);
});

// An event is often a name the Bible never gives it - Creation, the Ascension,
// the Triumphal entry - so only people, places and things are held to this.
test('a person, a place or a thing is named in its own passage, so the passage is about the right one', () => {
  cards().filter(({ v }) => v.category !== 'Event').forEach(({ p }) => {
    // The last word of the name: Sinai in Mount Sinai, Baptist in John the
    // Baptist, manger in Manger.
    const name = p.answer.split(/[^A-Za-z']+/).filter(Boolean).pop();
    assert.ok(hasWord(textOf(passageOf(p.id)), name), p.id + ': ' + name + ' is not in ' + p.ref);
  });
});

// The review found cards that a describer could give away in one breath with
// a word left open: "where Jesus was born", "the giant", "the first man". The
// clue every room reaches for first is banned on these.
const FIRST_CLUE = {
  Bethlehem: ['Jesus', 'born'], Goliath: ['giant', 'David'], Adam: ['Eve', 'man'],
  Samson: ['hair'], Zacchaeus: ['tax'], Joseph: ['coat', 'dream'], 'Fiery furnace': ['fire'],
  'Ten Commandments': ['Moses'], 'Mount Sinai': ['Moses', 'commandments'], Rainbow: ['Noah'],
  'Garden of Eden': ['Adam', 'Eve'], 'John the Baptist': ['baptized'], Naaman: ['leper'],
  Esther: ['queen'], Nazareth: ['Jesus'],
};
test('the clue a room reaches for first is banned', () => {
  Object.keys(FIRST_CLUE).forEach((answer) => {
    const c = cards().filter(({ p }) => p.answer === answer)[0];
    assert.ok(c, answer);
    FIRST_CLUE[answer].forEach((w) => assert.ok(c.v.banned.indexOf(w) !== -1, answer + ' leaves "' + w + '" open'));
  });
});

test('the screen says the describer may not say any word from the answer, not any part of it', () => {
  require('../core/paint.js');
  const make = () => ({
    className: '', textContent: '', children: [],
    appendChild(c) { this.children.push(c); return c; },
    set innerHTML(v) { this.children = []; this.textContent = ''; },
  });
  const flat = (n) => [n].concat(...n.children.map(flat));
  globalThis.document = { createElement: make, createElementNS: make };
  const host = make();
  try {
    BG.paint.render(host, byType.taboo.view(CARD(), CARD().variants[0], 1), null,
      { position: 1, total: 1, round: 1, stage: 1, stages: 2 });
  } finally { delete globalThis.document; }
  const rule = flat(host).filter((n) => /tb-rule/.test(n.className)).map((n) => n.textContent).join(' ');
  assert.match(rule, /nor the word itself, or any word from it/);
  assert.doesNotMatch(rule, /part of it/);
});

// Two words are one word inflected when either begins with the other (fish
// and fishes, ship and shipwreck, gold and golden) - but rich is not Jericho.
const sameWord = (a, b) => {
  a = plain(a).replace(/'s$/, '');
  b = plain(b).replace(/'s$/, '');
  return a.length >= 3 && b.length >= 3 && (a.indexOf(b) === 0 || b.indexOf(a) === 0);
};

test('no banned word is the word, a part of it, or another banned word in a different form', () => {
  cards().forEach(({ p, v }) => {
    const parts = p.answer.split(/[^A-Za-z']+/).filter(Boolean);
    v.banned.forEach((w, i) => {
      assert.match(w, /^[A-Za-z]+$/, p.id + ': "' + w + '" is not one word');
      parts.forEach((part) => assert.ok(!sameWord(w, part), p.id + ': ' + w + ' is a form of ' + part));
      v.banned.forEach((o, j) => {
        if (i !== j) { assert.ok(!sameWord(w, o), p.id + ': ' + w + ' and ' + o + ' are one word'); }
      });
    });
  });
});

const BOOK_SAYS = { Psalms: 'Psalm', 'Revelation of John': 'Revelation' };

test('the reference on the last screen names exactly the passage that was fetched', () => {
  cards().forEach(({ p }) => {
    const x = passageOf(p.id);
    const book = BOOK_SAYS[x.book] || x.book;
    assert.equal(p.ref, book + ' ' + x.c + ':' + x.from + (x.to !== x.from ? '-' + x.to : ''), p.id);
  });
});

test('the fetched source is exactly the cited passages, each with the address it came from', () => {
  assert.deepEqual(source.passages.map((x) => x.id), cards().map(({ p }) => p.id));
  source.passages.forEach((x) => {
    const at = cards().filter(({ p }) => p.id === x.id)[0].p.passage;
    assert.deepEqual([x.t, x.b, x.c, x.from, x.to], [at.t, at.b, at.c, at.from, at.to], x.id);
    assert.ok(['kjv', 'web'].indexOf(x.t) !== -1, x.t);
    assert.equal(x.url, 'https://api.getbible.net/v2/' + x.t + '/' + x.b + '/' + x.c + '.json');
    assert.deepEqual(x.verses.map((v) => v.v), Array.from({ length: x.to - x.from + 1 }, (_, i) => x.from + i), x.id);
    x.verses.forEach((v) => assert.ok(v.text.trim(), x.id + ':' + v.v));
  });
});

test('the Game Master sees the category and the banned words', () => {
  const rows = BG.gm.rows(deck());
  assert.equal(rows.length, cards().length);
  const noah = rows.filter((r) => r.id === 'tb-001')[0];
  assert.equal(noah.answer, 'Noah');
  assert.equal(noah.working, 'Person · not: ark, flood, rain, forty');
  assert.equal(noah.ref, 'Genesis 7:1-12');
});

test('the game is on the front page under Team games, and on the Game Master page', () => {
  globalThis.window = globalThis;
  delete require.cache[require.resolve('../games.js')];
  require('../games.js');
  const g = globalThis.GAMES.filter((x) => x.href === 'games/bible-taboo/index.html')[0];
  assert.ok(g, 'not in games.js');
  assert.equal(g.group, 'teams');
  assert.equal(g.status, 'ready');
  assert.equal(g.meta, cards().length + ' cards · English');
  assert.match(read('gm.html'), /games\/bible-taboo\/deck\.js/);
  assert.match(read('gm.html'), /slug: 'bible-taboo'/);
});
