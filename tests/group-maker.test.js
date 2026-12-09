'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const seeded = require('./helpers/rng.js');

require('../core/tool.js');
require('../toolkit/group-maker/groups.js');
const G = globalThis.BibleGames.groups;

test('bySize spreads the extras over the groups', () => {
  assert.deepEqual(G.bySize(26, 4), { sizes: [5, 5, 4, 4, 4, 4] });
  assert.equal(G.summary(G.bySize(26, 4).sizes), '6 groups: 2 of 5 and 4 of 4');
  assert.deepEqual(G.bySize(20, 5), { sizes: [5, 5, 5, 5] });
  assert.equal(G.summary([5, 5, 5, 5]), '4 groups of 5');
  assert.deepEqual(G.bySize(12, 6), { sizes: [6, 6] });
});

test('bySize lands as close to the size asked as it can (one group more when that is closer)', () => {
  assert.deepEqual(G.bySize(23, 8), { sizes: [8, 8, 7] });
  assert.equal(G.summary(G.bySize(23, 8).sizes), '3 groups: 2 of 8 and 1 of 7');
  assert.deepEqual(G.bySize(17, 6), { sizes: [6, 6, 5] });
  assert.deepEqual(G.bySize(22, 8), { sizes: [8, 7, 7] });
  assert.deepEqual(G.bySize(26, 4), { sizes: [5, 5, 4, 4, 4, 4] }, 'a tie keeps the fewer groups');
});

test('bySize never picks the group count further from the size asked', () => {
  const far = (sizes, size) => Math.max(...sizes.map((x) => Math.abs(x - size)));
  const spread = (p, g) => Array.from({ length: g }, (_, i) =>
    Math.floor(p / g) + (i < p % g ? 1 : 0));
  let n = 0;
  for (let p = 2; p <= 99; p++) {
    for (let size = 2; size <= 12; size++) {
      const r = G.bySize(p, size);
      if (r.error) { continue; }
      [Math.floor(p / size), Math.ceil(p / size)].forEach((g) => {
        if (g < 2 || g > Math.floor(p / 2)) { return; }
        assert.ok(far(r.sizes, size) <= far(spread(p, g), size), p + '/' + size + ' vs ' + g + ' groups');
        n++;
      });
    }
  }
  assert.ok(n > 500);
});

test('byCount and maxGroups', () => {
  assert.deepEqual(G.byCount(26, 4), { sizes: [7, 7, 6, 6] });
  assert.equal(G.maxGroups(9), 4);
  assert.equal(G.maxGroups(26), 13);
  assert.ok(G.byCount(9, 5).error);
  assert.ok(G.byCount(9, 1).error);
  assert.deepEqual(G.byCount(9, 4), { sizes: [3, 2, 2, 2] });
});

test('errors never throw and never give NaN', () => {
  assert.deepEqual(G.bySize(11, 6), { error: 'Too few people for groups of 6' });
  [NaN, undefined, null, '', 'x', 1, 100, 2.5].forEach((v) => {
    assert.ok(G.bySize(v, 4).error, 'people ' + v);
    assert.ok(G.byCount(v, 4).error, 'people ' + v);
  });
  [NaN, undefined, null, 1, 13, 2.5].forEach((v) => {
    assert.ok(G.bySize(26, v).error, 'size ' + v);
  });
  [NaN, undefined, null, 1, 14, 2.5].forEach((v) => {
    assert.ok(G.byCount(26, v).error, 'groups ' + v);
  });
});

test('every valid split is even, has 2+ groups and no group under 2', () => {
  function check(people, r) {
    if (r.error) { return false; }
    const s = r.sizes;
    assert.equal(s.reduce((a, b) => a + b, 0), people);
    assert.ok(s.length >= 2);
    assert.ok(Math.max(...s) - Math.min(...s) <= 1);
    assert.ok(Math.min(...s) >= 2);
    assert.deepEqual(s, s.slice().sort((a, b) => b - a));
    return true;
  }
  let n = 0;
  for (let p = 2; p <= 99; p++) {
    for (let size = 2; size <= 12; size++) { if (check(p, G.bySize(p, size))) { n++; } }
    for (let g = 2; g <= G.maxGroups(p); g++) {
      assert.ok(check(p, G.byCount(p, g)), p + '/' + g);
    }
  }
  assert.ok(n > 500);
});

test('summary words', () => {
  assert.equal(G.summary([7, 7, 6, 6]), '4 groups: 2 of 7 and 2 of 6');
});

test('deal shuffles into the given sizes, each name once', () => {
  const names = 'abcdefghij'.split('');
  const g = G.deal(names, [4, 3, 3], seeded(7));
  assert.deepEqual(g.map((x) => x.length), [4, 3, 3]);
  assert.deepEqual([].concat(...g).sort(), names);
  assert.deepEqual(names, 'abcdefghij'.split(''), 'input untouched');
  const other = G.deal(names, [4, 3, 3], seeded(8));
  assert.notDeepEqual(g, other);
});

test('fontVmin shrinks with more rows and stays capped', () => {
  assert.ok(G.fontVmin([2, 2]) <= 6);
  assert.ok(G.fontVmin([5, 5, 5, 5, 5, 5]) < G.fontVmin([2, 2]) + 1e-9);
  assert.ok(G.fontVmin([2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]) > 0);
});

test('cleanPrefs validates each field alone', () => {
  assert.deepEqual(G.cleanPrefs(null), { tab: 'count', people: 26, mode: 'size', value: 4 });
  assert.deepEqual(G.cleanPrefs({ tab: 'names', people: 'x', mode: 'groups', value: 5 }),
    { tab: 'names', people: 26, mode: 'groups', value: 5 });
  assert.deepEqual(G.cleanPrefs({ tab: 'zzz', people: 40, mode: 'zzz', value: 500 }),
    { tab: 'count', people: 40, mode: 'size', value: 4 });
});

test('page is wired: Shuffle button, theme order, front-page entry', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'toolkit/group-maker/index.html'), 'utf8');
  assert.ok(html.indexOf('core/theme.css') < html.indexOf('toolkit/toolkit.css'));
  const js = fs.readFileSync(path.join(root, 'toolkit/group-maker/groups.js'), 'utf8');
  assert.match(js, /button\('Shuffle'/);
  const games = fs.readFileSync(path.join(root, 'games.js'), 'utf8');
  assert.match(games, /toolkit\/group-maker\/index\.html/);
});
