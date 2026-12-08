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

test('every task is for the group, never one person picked by a trait', () => {
  cards().forEach(({ p }) => {
    assert.match(p.answer, /^(As a group|Together|Everyone in your group|[A-Z][a-z]+\b)/, p.id);
    assert.doesNotMatch(p.answer, /^(The|A|An|One|Someone|Each)\b/, p.id + ' starts with a noun, not a verb');
    assert.doesNotMatch(p.answer, /the (shyest|youngest|oldest|tallest|shortest)/i, p.id);
  });
});
