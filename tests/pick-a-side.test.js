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
    path.join(ROOT, 'games', 'pick-a-side', 'deck.js'), 'utf8'))(g);
  return g.DECK;
}
const cards = () => deck().puzzles.map((p) => ({ p, v: p.variants[0] }));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

test('the deck validates', () => {
  require('../core/normalize.js');
  require('../core/order.js');
  require('../tools/validate.js');
  const { validate } = globalThis.BibleGames.validate;
  assert.deepEqual(validate(deck()).errors, []);
});

test('there are at least 50 cards, each a pair of options', () => {
  assert.ok(cards().length >= 50, 'only ' + cards().length);
  cards().forEach(({ p, v }) => {
    assert.equal(p.variants.length, 1, p.id);
    assert.equal(v.type, 'sides', p.id);
    assert.equal(v.options.length, 2, p.id);
    assert.equal(p.answer, v.options[0] + ' or ' + v.options[1], p.id);
  });
});

test('the deck is never used up and offers no teams', () => {
  assert.equal(deck().remembers, false);
  assert.equal(deck().teams, false);
  assert.equal(deck().id, 'pick-a-side');
  assert.equal(deck().idPrefix, 'ps');
  assert.equal(deck().sessionSize, 10);
});

test('no option is over 60 characters, so each can be read from across the hall', () => {
  let n = 0;
  cards().forEach(({ p, v }) => {
    v.options.forEach((o) => {
      n += 1;
      assert.ok(o.length > 0 && o.length <= 60, p.id + ': "' + o + '" is ' + o.length);
    });
  });
  assert.equal(n, cards().length * 2);
});

test('no two cards have the same pair, in either order', () => {
  const seen = {};
  cards().forEach(({ p, v }) => {
    const k = v.options.map(norm).sort().join('|');
    assert.equal(seen[k], undefined, p.id + ' repeats ' + seen[k]);
    seen[k] = p.id;
  });
  assert.equal(Object.keys(seen).length, cards().length);
});

test('no option appears on two cards', () => {
  // The same idea twice reads as filler.
  const seen = {};
  cards().forEach(({ p, v }) => {
    v.options.forEach((o) => {
      const k = norm(o);
      assert.equal(seen[k], undefined, p.id + ' reuses "' + o + '" from ' + seen[k]);
      seen[k] = p.id;
    });
  });
});

test('no Bible card calls the great fish a whale', () => {
  cards().forEach(({ p, v }) => {
    assert.doesNotMatch(v.options.join(' ') + (v.prompt || ''), /\bwhale/i, p.id);
  });
});

test('no Bible card says what the text does not: no stairway for Hezekiah, no nets that only nearly broke', () => {
  // 2 Kings 20:11: the shadow went back ten degrees (WEB: steps) on the dial of
  // Ahaz. Luke 5:6-7: the net broke (WEB: was breaking) and the boats began to
  // sink. Both fetched from api.getbible.net (kjv and web, books 12 and 42).
  cards().forEach(({ p, v }) => {
    const text = v.options.join(' ') + (v.prompt || '');
    assert.doesNotMatch(text, /stairway/i, p.id);
    assert.doesNotMatch(text, /nearly break/i, p.id);
  });
  const ps = (id) => cards().filter(({ p }) => p.id === id)[0].v.options;
  assert.ok(ps('ps-050').indexOf('See the shadow go back ten steps for Hezekiah') !== -1);
  assert.ok(ps('ps-014').indexOf('See the boats so full of fish they begin to sink') !== -1);
});
