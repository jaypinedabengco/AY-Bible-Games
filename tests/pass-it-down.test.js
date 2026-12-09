'use strict';
// Pass It Down is scripture the room garbles on purpose, so the one thing that
// must not be wrong is the scripture. The deck is generated from verses that
// were FETCHED and committed (tools/pass-it-down-source.json); these tests
// check the deck against that source and against the generator, so a quote
// edited by hand, or a deck rebuilt from something else, fails here.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

require('../core/normalize.js');
require('../core/order.js');
require('../core/views.js');
require('../tools/validate.js');
const BG = globalThis.BibleGames;
const { build, render, clean, HEADER } = require('../tools/make-pass-it-down.js');

const ROOT = path.join(__dirname, '..');
const DECK_FILE = path.join(ROOT, 'games', 'pass-it-down', 'deck.js');
const source = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'tools', 'pass-it-down-source.json'), 'utf8'));
const verses = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'tools', 'pass-it-down-verses.json'), 'utf8'));

function deck() {
  const g = { window: {} };
  g.window = g;
  new Function('window', fs.readFileSync(DECK_FILE, 'utf8'))(g);
  return g.DECK;
}
const en = (p) => p.variants.filter((v) => v.lang !== 'fil')[0];
const fil = (p) => p.variants.filter((v) => v.lang === 'fil')[0];
const sourceFor = (ref) => source.verses.filter((s) => s.en.ref === ref)[0];

test('the committed deck is exactly what the generator produces', () => {
  assert.equal(fs.readFileSync(DECK_FILE, 'utf8'), render(build(), HEADER));
});

test('the deck validates', () => {
  assert.deepEqual(BG.validate.validate(deck()).errors, []);
});

test('every English quote is the KJV text in the fetched source, and every Tagalog quote is the 1905 text', () => {
  deck().puzzles.forEach((p) => {
    const s = sourceFor(p.answer);
    assert.ok(s, p.id + ': ' + p.answer + ' is not in the fetched source');
    assert.equal(en(p).quote, clean(s.en.text), p.id + ' English');
    assert.equal(en(p).verse, s.en.ref, p.id);
    assert.equal(fil(p).quote, clean(s.fil.text), p.id + ' Tagalog');
    assert.equal(fil(p).verse, s.fil.ref, p.id);
    assert.equal(fil(p).answer, s.fil.ref, p.id);
  });
});

test('every verse chosen was fetched, in the order it was chosen, and nothing else is in the source', () => {
  assert.deepEqual(source.verses.map((s) => s.ref), verses.map((v) => v.ref));
  assert.deepEqual(deck().puzzles.map((p) => p.answer), verses.map((v) => v.ref));
  source.verses.forEach((s) => {
    assert.ok(s.en.text.trim() && s.fil.text.trim(), s.ref + ' has an empty text');
  });
});

test('cleaning removes pilcrows, bracket marks and stray space, and nothing else', () => {
  assert.equal(clean('¶ In the [beginning]  God\n created. '), 'In the beginning God created.');
  assert.equal(clean("Ako'y  tapat\t."), "Ako'y tapat .");
  // Punctuation and case are scripture; only the marks above go.
  assert.equal(clean('Jesus wept.'), 'Jesus wept.');
  assert.equal(clean('Thou, LORD; (yea) “so”:'), 'Thou, LORD; (yea) “so”:');
});

test('no quote in the deck still carries a pilcrow, a bracket or doubled space', () => {
  deck().puzzles.forEach((p) => p.variants.forEach((v) => {
    assert.doesNotMatch(v.quote, /[¶\[\]]|\s\s|^\s|\s$/, p.id);
  }));
});

test('at least 40 verses, every one in both languages', () => {
  const d = deck();
  assert.ok(d.puzzles.length >= 40, 'only ' + d.puzzles.length);
  d.puzzles.forEach((p) => {
    assert.equal(p.variants.length, 2, p.id);
    assert.ok(en(p) && fil(p), p.id + ' is missing a language');
    assert.ok(en(p).quote && fil(p).quote, p.id);
    assert.notEqual(en(p).quote, fil(p).quote, p.id + ' Tagalog is the English');
    p.variants.forEach((v) => assert.equal(v.type, 'whisper', p.id));
  });
  const ids = d.puzzles.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach((id) => assert.match(id, /^pd-\d+$/));
});

test('difficulty follows the length of the English verse, in both languages', () => {
  const seen = { 1: 0, 2: 0, 3: 0 };
  deck().puzzles.forEach((p) => {
    const n = en(p).quote.length;
    const want = n < 60 ? 1 : (n < 120 ? 2 : 3);
    assert.equal(p.difficulty, want, p.id + ' is ' + n + ' characters');
    assert.equal(en(p).difficulty, want, p.id);
    assert.equal(fil(p).difficulty, want, p.id + ' Tagalog carries the same difficulty');
    seen[want]++;
  });
  [1, 2, 3].forEach((d) => assert.ok(seen[d] >= 10, 'only ' + seen[d] + ' of difficulty ' + d));
});

test('the deck is bilingual, remembers nothing, plays no music and names its Bibles', () => {
  const d = deck();
  assert.deepEqual(d.languages, ['en', 'fil']);
  assert.equal(d.remembers, false);
  assert.equal(d.sessionSize, 6);
  assert.equal(d.idPrefix, 'pd');
  assert.equal(d.musicSeconds, undefined, 'no music while a verse is read');
  assert.match(d.versions.en, /King James/);
  assert.match(d.versions.fil, /Ang Dating Biblia \(1905\)/);
  assert.match(d.credits.en, /public domain/);
  assert.match(d.credits.fil, /public domain/);
});

test('no screen of any verse but the first and last shows the text, and none plays music', () => {
  const normalized = BG.normalize.normalizeDeck(deck());
  const views = BG.views.byType;
  let checked = 0;
  normalized.puzzles.forEach((p) => p.variants.forEach((v) => {
    assert.equal(views.whisper.stages(v), 4, p.id);
    for (let s = 0; s <= 4; s += 1) {
      const view = views.whisper.view(p, v, s);
      checked += 1;
      assert.equal(view.autoAdvance, undefined, p.id + ' stage ' + s);
      const shown = JSON.stringify(view);
      const leaked = shown.indexOf(v.quote.slice(0, 20)) !== -1;
      assert.equal(leaked, s === 1 || s === 4, p.id + ' stage ' + s + ' shows the verse: ' + leaked);
    }
    assert.equal(views.whisper.view(p, v, 1).countdown, 15, p.id);
    assert.equal(views.whisper.view(p, v, 4).answered.answer, v.answer || p.answer, p.id);
  }));
  assert.equal(checked, normalized.puzzles.length * 2 * 5);
  assert.ok(checked >= 40 * 2 * 5);
});
