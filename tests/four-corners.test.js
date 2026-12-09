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
    path.join(ROOT, 'games', 'four-corners', 'deck.js'), 'utf8'))(g);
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

test('there are at least 40 questions, each with four options, an answer among them and a ref', () => {
  assert.ok(cards().length >= 40, 'only ' + cards().length);
  cards().forEach(({ p, v }) => {
    assert.equal(p.variants.length, 1, p.id);
    assert.equal(v.type, 'corners', p.id);
    assert.equal(v.options.length, 4, p.id);
    assert.equal(new Set(v.options).size, 4, p.id + ' repeats an option');
    assert.ok(v.options.indexOf(p.answer) !== -1, p.id + ': answer is not an option');
    assert.ok(typeof p.ref === 'string' && p.ref.length > 0, p.id + ' has no ref');
    assert.ok(v.prompt && v.prompt.length > 0, p.id);
  });
});

test('a round is five questions of an individual game', () => {
  assert.equal(deck().id, 'four-corners');
  assert.equal(deck().idPrefix, 'fc');
  assert.equal(deck().sessionSize, 5);
  assert.equal(deck().teams, false);
});

test('the done card tells everyone to stand', () => {
  assert.match(deck().roundDoneHint, /stand/i);
});

test('the right answer is spread across all four corners', () => {
  const n = cards().length;
  const count = [0, 0, 0, 0];
  cards().forEach(({ p, v }) => { count[v.options.indexOf(p.answer)] += 1; });
  count.forEach((c, i) => {
    assert.ok(c / n >= 0.2 && c / n <= 0.3,
      'corner ' + i + ' holds ' + c + ' of ' + n + ' answers: ' + count.join('/'));
  });
});

test('no run of three questions has its answer in the same corner', () => {
  const at = cards().map(({ p, v }) => v.options.indexOf(p.answer));
  for (let i = 2; i < at.length; i += 1) {
    assert.ok(!(at[i] === at[i - 1] && at[i] === at[i - 2]), 'three in a row at ' + i);
  }
});

test('no option is over 40 characters, so each can be read from across the hall', () => {
  cards().forEach(({ p, v }) => v.options.forEach((o) => {
    assert.ok(o.length <= 40, p.id + ': "' + o + '" is ' + o.length);
  }));
});

test('no question is asked twice', () => {
  const seen = {};
  cards().forEach(({ p, v }) => {
    const k = v.prompt.toLowerCase();
    assert.equal(seen[k], undefined, p.id + ' repeats ' + seen[k]);
    seen[k] = p.id;
  });
});
