'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const seeded = require('./helpers/rng.js');

require('../core/tool.js');
require('../core/teams.js');
require('../toolkit/picker/picker.js');
const P = globalThis.BibleGames.picker;
const HOUR = 3600000;

test('items: numbers 1..n, or the names', () => {
  assert.deepEqual(P.items('numbers', 5, []), ['1', '2', '3', '4', '5']);
  assert.deepEqual(P.items('names', 5, ['Ann', 'Bo']), ['Ann', 'Bo']);
  assert.deepEqual(P.items('numbers', 1, []), []);
  assert.deepEqual(P.items('numbers', 100, []), []);
  assert.deepEqual(P.items('numbers', NaN, []), []);
  assert.equal(P.items('numbers', 99, []).length, 99);
  assert.notEqual(P.keyOf(['1', '2']), P.keyOf(['1', '2', '3']));
});

test('no repeats: a permutation, then wrapped on the sixth', () => {
  const rng = seeded(7);
  const items = P.items('numbers', 5, []);
  let memory = null;
  const got = [];
  for (let i = 0; i < 5; i++) {
    const r = P.pick(memory, items, true, rng, 1000);
    assert.equal(r.wrapped, false);
    got.push(r.item);
    memory = r.memory;
  }
  assert.deepEqual(got.slice().sort(), ['1', '2', '3', '4', '5']);
  const sixth = P.pick(memory, items, true, rng, 1000);
  assert.equal(sixth.wrapped, true);
  assert.ok(items.indexOf(sixth.item) !== -1);
  assert.deepEqual(sixth.memory.used, [sixth.item]);
});

test('a new cycle never starts with the item that ended the last one', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const rng = seeded(seed);
    const items = ['Ann', 'Bo', 'Cy'];
    let memory = null;
    let last = null;
    for (let i = 0; i < 3; i++) {
      const r = P.pick(memory, items, true, rng, 0);
      memory = r.memory;
      last = r.item;
    }
    const next = P.pick(memory, items, true, rng, 0);
    assert.equal(next.wrapped, true);
    assert.notEqual(next.item, last, 'seed ' + seed);
    assert.deepEqual(next.memory.used, [next.item]);
  }
  const one = P.pick({ key: P.keyOf(['Ann']), used: ['Ann'], began: 0 }, ['Ann'], true, seeded(1), 0);
  assert.equal(one.item, 'Ann', 'a list of one still picks its one');
  assert.equal(one.wrapped, true);
});

test('a changed list keeps the used names that remain; removed names never come up', () => {
  const rng = seeded(3);
  const a = ['Ann', 'Bo', 'Cy', 'Di'];
  let r = P.pick(null, a, true, rng, 0);
  r = P.pick(r.memory, a, true, rng, 0);
  const b = ['Ann', 'Bo', 'Cy', 'Di', 'Ed'];
  const seen = P.pick(r.memory, b, true, rng, 0);
  assert.equal(seen.memory.used.length, 1);
  assert.equal(seen.memory.key, P.keyOf(b));
  const c = ['Ann', 'Bo'];
  for (let i = 0; i < 40; i++) {
    const x = P.pick(r.memory, c, false, rng, 0);
    assert.ok(c.indexOf(x.item) !== -1);
  }
});

test('memory older than 12 hours starts empty', () => {
  const rng = seeded(1);
  const items = ['1', '2', '3'];
  const old = { key: P.keyOf(items), used: ['1', '2'], began: 0 };
  const r = P.pick(old, items, true, rng, 12 * HOUR + 1);
  assert.deepEqual(r.memory.used, [r.item]);
  assert.equal(r.wrapped, false);
  const young = P.pick(old, items, true, rng, 12 * HOUR);
  assert.equal(young.item, '3');
});

test('without no-repeat, used stays as it was', () => {
  const rng = seeded(2);
  const items = ['1', '2', '3'];
  const mem = { key: P.keyOf(items), used: ['1'], began: 5 };
  for (let i = 0; i < 20; i++) {
    const r = P.pick(mem, items, false, rng, 10);
    assert.deepEqual(r.memory.used, ['1']);
    assert.equal(r.wrapped, false);
  }
  const fresh = P.pick(null, items, false, rng, 10);
  assert.deepEqual(fresh.memory.used, []);
});

test('an empty list picks nothing', () => {
  const r = P.pick(null, [], true, seeded(1), 0);
  assert.equal(r.item, null);
  assert.equal(r.wrapped, false);
});

test('cleanMemory validates the stored shape', () => {
  assert.equal(P.cleanMemory(null), null);
  assert.equal(P.cleanMemory('x'), null);
  assert.equal(P.cleanMemory({ key: 1, used: [], began: 1 }), null);
  assert.equal(P.cleanMemory({ key: 'a', used: [1], began: 1 }), null);
  assert.equal(P.cleanMemory({ key: 'a', used: [], began: 'x' }), null);
  assert.deepEqual(P.cleanMemory({ key: 'a', used: ['1'], began: 4 }), { key: 'a', used: ['1'], began: 4 });
});

test('cleanPrefs falls back on bad values', () => {
  assert.deepEqual(P.cleanPrefs(null), { mode: 'numbers', n: 30, noRepeat: true });
  assert.deepEqual(P.cleanPrefs({ mode: 'names', n: 12, noRepeat: false }), { mode: 'names', n: 12, noRepeat: false });
  assert.equal(P.cleanPrefs({ n: 1 }).n, 30);
  assert.equal(P.cleanPrefs({ n: 100 }).n, 30);
  assert.equal(P.cleanPrefs({ mode: 'x', noRepeat: 'no' }).noRepeat, true);
});

test('nameFontVmin: big for short names, shrinking for long ones', () => {
  assert.ok(P.nameFontVmin('Bartholomew') >= 12);
  assert.ok(P.nameFontVmin('x'.repeat(12)) >= 12);
  assert.ok(P.nameFontVmin('x'.repeat(40)) < P.nameFontVmin('x'.repeat(20)));
  assert.ok(P.nameFontVmin('x'.repeat(40)) > 0);
});

test('the page loads core/tool.js before picker.js, and is in the home list', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'toolkit/picker/index.html'), 'utf8');
  assert.ok(html.indexOf('core/tool.js') < html.indexOf('picker.js'));
  const games = fs.readFileSync(path.join(root, 'games.js'), 'utf8');
  assert.ok(games.indexOf("'toolkit/picker/index.html'") !== -1);
});
