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
    path.join(ROOT, 'games', 'charades', 'deck.js'), 'utf8'))(g);
  return g.DECK;
}
const cards = () => deck().puzzles.map((p) => ({ p, v: p.variants[0] }));
const CATS = ['Character', 'Story', 'Object', 'Place'];

test('the deck validates', () => {
  require('../core/normalize.js');
  require('../core/order.js');
  require('../tools/validate.js');
  const { validate } = globalThis.BibleGames.validate;
  assert.deepEqual(validate(deck()).errors, []);
});

test('at least 80 cards, one charades variant each, all four categories 10 or more', () => {
  assert.ok(cards().length >= 80, 'only ' + cards().length);
  const count = {};
  cards().forEach(({ p, v }) => {
    assert.equal(p.variants.length, 1, p.id);
    assert.equal(v.type, 'charades', p.id);
    assert.ok(CATS.indexOf(v.category) !== -1, p.id + ' has category ' + v.category);
    count[v.category] = (count[v.category] || 0) + 1;
  });
  CATS.forEach((c) => assert.ok(count[c] >= 10, c + ' has ' + count[c]));
});

test('teams are required and the deck is never used up', () => {
  assert.equal(deck().teams, 'required');
  assert.equal(deck().remembers, false);
  assert.equal(deck().id, 'charades');
  assert.equal(deck().idPrefix, 'rc');
  assert.equal(deck().sessionSize, 10);
});

test('every difficulty from 1 to 3 is represented and none is outside it', () => {
  const seen = {};
  cards().forEach(({ p, v }) => {
    const d = v.difficulty || p.difficulty;
    assert.ok([1, 2, 3].indexOf(d) !== -1, p.id + ' difficulty ' + d);
    seen[d] = true;
  });
  assert.deepEqual(Object.keys(seen).sort(), ['1', '2', '3']);
});

test('no answer is over 40 characters, and none repeats', () => {
  const seen = {};
  cards().forEach(({ p }) => {
    assert.ok(p.answer.length <= 40, p.id + ' is ' + p.answer.length);
    const k = p.answer.toLowerCase();
    assert.equal(seen[k], undefined, p.id + ' repeats ' + seen[k]);
    seen[k] = p.id;
  });
});
