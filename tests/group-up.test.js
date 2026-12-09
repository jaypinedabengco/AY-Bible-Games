'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

function deck() {
  const g = { window: {} };
  g.window = g;
  new Function('window', fs.readFileSync(
    path.join(ROOT, 'games', 'group-up', 'deck.js'), 'utf8'))(g);
  return g.DECK;
}
const cards = () => deck().puzzles.map((p) => ({ p, v: p.variants[0] }));

test('the deck validates', () => {
  require('../core/normalize.js');
  require('../core/order.js');
  require('../tools/validate.js');
  const { validate } = globalThis.BibleGames.validate;
  assert.deepEqual(validate(deck()).errors, []);
});

test('every card is a group task sized from 2 to 6', () => {
  cards().forEach(({ p, v }) => {
    assert.equal(p.variants.length, 1, p.id);
    assert.equal(v.type, 'card', p.id);
    assert.equal(v.kind, 'task', p.id);
    assert.ok(Number.isInteger(v.group) && v.group >= 2 && v.group <= 6, p.id);
  });
});

test('there are at least 40 cards and every size appears at least five times', () => {
  assert.ok(cards().length >= 40);
  for (let n = 2; n <= 6; n++) {
    assert.ok(cards().filter(({ v }) => v.group === n).length >= 5, 'size ' + n);
  }
});

test('the deck is never used up and offers no teams', () => {
  assert.equal(deck().remembers, false);
  assert.equal(deck().teams, false);
});

test('no card mentions anything the hall will not have', () => {
  cards().forEach(({ p }) => {
    assert.doesNotMatch(p.answer, /\b(phone|paper|pen|marker|ball|chair)\b/i, p.id);
  });
});

test('no card carries count-specific wording, since leftovers make the count wrong', () => {
  // "Join the nearest group" means a group of 2 is often 3 and a group of 6
  // often 7, so a card saying "both" or "all three of you" is wrong most rounds.
  let examined = 0;
  cards().forEach(({ p }) => {
    examined += 1;
    assert.doesNotMatch(p.answer, /\bboth\b/i, p.id);
    assert.doesNotMatch(p.answer, /\ball (two|three|four|five|six)\b/i, p.id);
    assert.doesNotMatch(p.answer, /\bthe (two|three|four|five|six) of you\b/i, p.id);
  });
  assert.equal(examined, deck().puzzles.length);
  assert.ok(examined >= 40);
});

test('a shape card is made standing in place with no touching', () => {
  cards().filter(({ p }) => /\bshape\b|\bShow the\b/.test(p.answer)).forEach(({ p }) => {
    assert.match(p.answer, /arms/, p.id);
    assert.match(p.answer, /no touching/, p.id);
  });
});

test('no two cards share their first four words', () => {
  // A cheap guard against near-duplicates creeping back in.
  const seen = {};
  cards().forEach(({ p }) => {
    const k = p.answer.toLowerCase().replace(/[^a-z' ]/g, '').split(/\s+/).slice(0, 4).join(' ');
    assert.equal(seen[k], undefined, p.id + ' opens like ' + seen[k] + ': "' + k + '"');
    seen[k] = p.id;
  });
  assert.equal(Object.keys(seen).length, deck().puzzles.length);
});

test('no card guesses at what a Bible person found or felt beyond what the text says', () => {
  // Genesis 6:19-20 and 7:8-9, 7:15 (KJV and WEB, fetched): the animals "went
  // in unto Noah into the ark", two and two. Nothing says which was hard to load.
  cards().forEach(({ p }) => {
    assert.doesNotMatch(p.answer, /\b(probably|hardest to load)\b/i, p.id);
    assert.doesNotMatch(p.answer, /\bNoah (found|felt|thought)\b/i, p.id);
  });
  assert.equal(cards().filter(({ p }) => p.id === 'gu-027')[0].p.answer,
    'Agree on which animal you would most like to have seen go into the ark, and why');
});
