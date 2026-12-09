'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

require('../core/teams.js');
require('../toolkit/scoreboard/scoreboard.js');
const T = globalThis.BibleGames.teams;
const S = globalThis.BibleGames.scoreboard;
const NOW = 1000000000000;

function night(count, scores) {
  const n = T.fresh(NOW);
  n.count = count;
  n.scores = scores.slice();
  return n;
}

test('countButtons: counts below a scoring team are disabled with the reason', () => {
  const b = S.countButtons(night(4, [0, 0, 0, 3, 0]));
  assert.deepEqual(b.map((x) => x.count), [2, 3, 4, 5]);
  assert.deepEqual(b.map((x) => x.enabled), [false, false, true, true]);
  assert.equal(b[0].reason, 'Team D has points');
  assert.equal(b[1].reason, 'Team D has points');
  assert.equal(b[2].reason, '');
});

test('countButtons: the reason names the team by its name', () => {
  const n = night(4, [0, 0, 0, 3, 0]);
  n.names[3] = 'Doves';
  assert.equal(S.countButtons(n)[0].reason, 'Team Doves has points');
});

test('countButtons: everything enabled when nobody has points', () => {
  assert.ok(S.countButtons(night(3, [0, 0, 0, 0, 0])).every((x) => x.enabled));
});

test('tiles: the shown teams, with leaders', () => {
  const t = S.tiles(night(3, [2, 9, 9, 0, 0]));
  assert.equal(t.length, 3);
  assert.deepEqual(t.map((x) => x.letter), ['A', 'B', 'C']);
  assert.deepEqual(t.map((x) => x.leader), [false, true, true]);
  assert.deepEqual(t.map((x) => x.score), [2, 9, 9]);
  assert.equal(t[0].team, 0);
});

test('tiles: no leader while all are zero; hidden team stays hidden', () => {
  const t = S.tiles(night(3, [0, 0, 0, 0, 0]));
  assert.ok(t.every((x) => !x.leader));
  assert.equal(S.tiles(night(0, [0, 0, 0, 0, 0])).length, 2);
});

test('the page loads its files in order', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'toolkit/scoreboard/index.html'), 'utf8');
  const order = ['core/theme.css', 'toolkit/toolkit.css', 'core/teams.js', 'core/tool.js', 'scoreboard.js']
    .map((f) => html.indexOf(f));
  order.forEach((at) => assert.notEqual(at, -1));
  assert.deepEqual(order.slice().sort((a, b) => a - b), order);
});

test('every write goes through teams.change: no .write( in scoreboard.js', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'toolkit/scoreboard/scoreboard.js'), 'utf8');
  assert.equal(src.indexOf('.write('), -1);
});

test('while it asks "How many teams?", team keys score nothing', () => {
  const S = globalThis.BibleGames.scoreboard;
  const T = globalThis.BibleGames.teams;
  const off = T.fresh(1000);
  assert.equal(S.asking(off), true);
  assert.deepEqual(S.addPoints(off, 0, 1).scores, [0, 0, 0, 0, 0], 'A on the prompt');
  assert.deepEqual(S.addPoints(off, 1, 5).log, [], 'B on the prompt');
  const two = T.setCount(off, 2);
  assert.equal(S.asking(two), false);
  assert.deepEqual(S.addPoints(two, 1, 5).scores, [0, 5, 0, 0, 0]);
  assert.deepEqual(S.addPoints(two, 2, 1).scores, [0, 0, 0, 0, 0], 'no team C on a two-team night');
  const parked = T.award(off, 2, 3, null);   // a required game scored on an Off night
  assert.equal(S.asking(parked), false);
  assert.deepEqual(S.addPoints(parked, 0, 1).scores, [1, 0, 3, 0, 0]);
});
