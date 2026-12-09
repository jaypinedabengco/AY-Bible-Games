'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../core/teams.js');
const T = globalThis.BibleGames.teams;
const NOW = 1000000000000;

test('a fresh night has no teams, five zero scores and the letters', () => {
  assert.deepEqual(T.fresh(NOW), { count: 0, scores: [0, 0, 0, 0, 0], names: ['A', 'B', 'C', 'D', 'E'], log: [], began: NOW });
});

test('load pads last week\'s three scores to five', () => {
  const n = T.load(JSON.stringify({ count: 3, scores: [4, 1, 7], log: [], began: NOW }), NOW + 1);
  assert.deepEqual(n.scores, [4, 1, 7, 0, 0]);
  assert.equal(n.count, 3);
  assert.deepEqual(n.names, ['A', 'B', 'C', 'D', 'E']);
});

test('load of anything that is not a night is a fresh one', () => {
  const now = NOW + 5;
  const good = () => ({ count: 2, scores: [1, 2, 3, 0, 0], log: [], began: NOW });
  const bad = [
    JSON.stringify(Object.assign(good(), { count: 6 })),
    JSON.stringify(Object.assign(good(), { scores: [1, 2, 3, 4] })),
    JSON.stringify(Object.assign(good(), { began: now - T.NIGHT_MS - 1 })),
    '{'
  ];
  bad.forEach((raw) => assert.deepEqual(T.load(raw, now), T.fresh(now), raw));
});

test('load drops malformed log entries, so undo never makes NaN or a sixth score', () => {
  const ok1 = { team: 0, points: 2, tag: null };
  const ok2 = { team: 4, points: -1, tag: 'ta-01' };
  const raw = JSON.stringify({ count: 2, scores: [2, 0, 0, 0, -1], began: NOW, log: [
    ok1, null, 7, 'x', { team: 5, points: 1 }, { team: 1.5, points: 1 }, { team: -1, points: 1 },
    { team: '1', points: 1 }, { team: 1, points: 'a' }, { team: 1 }, { team: 1, points: null },
    ok2] });
  const n = T.load(raw, NOW + 1);
  assert.deepEqual(n.log, [ok1, ok2]);
  let u = T.undo(n).night;
  u = T.undo(u).night;
  u = T.undo(u).night;
  assert.deepEqual(u.scores, [0, 0, 0, 0, 0]);
  assert.equal(u.scores.length, 5);
});

test('load cleans stored names', () => {
  const raw = JSON.stringify({ count: 2, scores: [0, 0, 0, 0, 0], names: ['  Lions ', 7, '', 'x'.repeat(30)], log: [], began: NOW });
  assert.deepEqual(T.load(raw, NOW).names, ['Lions', 'B', 'C', 'x'.repeat(16), 'E']);
});

test('setCount keeps 2-5, clamps above, and turns anything else Off', () => {
  const n = T.fresh(NOW);
  assert.deepEqual([4, 5, 9, 1, 0, 2.5].map((c) => T.setCount(n, c).count), [4, 5, 5, 0, 0, 0]);
});

test('award takes negative points and undo takes them back', () => {
  const a = T.award(T.fresh(NOW), 0, -1, null);
  assert.equal(a.scores[0], -1);
  const u = T.undo(a);
  assert.equal(u.night.scores[0], 0);
  assert.deepEqual(u.undone, { team: 0, points: -1, tag: null });
});

test('rename trims, cuts to 16, falls back to the letter, and survives a reload', () => {
  const n = T.fresh(NOW);
  assert.equal(T.nameOf(T.rename(n, 1, '  Lions  '), 1), 'Lions');
  assert.equal(T.nameOf(T.rename(n, 1, 'x'.repeat(20)), 1), 'x'.repeat(16));
  assert.equal(T.nameOf(T.rename(T.rename(n, 1, 'Lions'), 1, '   '), 1), 'B');
  const kept = T.load(JSON.stringify(T.rename(n, 1, 'Lions')), NOW);
  assert.equal(T.nameOf(kept, 1), 'Lions');
});

test('shown is the count, or the highest scored team, never below two', () => {
  const withScores = (count, scores) => Object.assign(T.fresh(NOW), { count, scores });
  assert.equal(T.shown(withScores(0, [1, 0, 2, 0, 0])), 3);
  assert.equal(T.shown(withScores(4, [0, 0, 0, 0, 0])), 4);
  assert.equal(T.shown(withScores(0, [0, 0, 0, 0, 0])), 2);
});

test('minCount will not go below a team with points', () => {
  const n = Object.assign(T.fresh(NOW), { count: 5, scores: [0, 0, 0, 2, 0] });
  assert.equal(T.minCount(n), 4);
  assert.equal(T.minCount(T.fresh(NOW)), 2);
});

test('leaders are the top scorers among the first count, none when all are 0', () => {
  const n = Object.assign(T.fresh(NOW), { scores: [5, 7, 7, 0, 0] });
  assert.deepEqual(T.leaders(n, 3), [1, 2]);
  assert.deepEqual(T.leaders(T.fresh(NOW), 3), []);
});

test('scoreText joins names and scores, identical to before with default names', () => {
  let n = T.award(T.award(T.fresh(NOW), 0, 3, null), 1, 5, null);
  assert.equal(T.scoreText(n, 2, 'Team '), 'Team A 3 · Team B 5');
  n = T.rename(n, 0, 'Lions');
  assert.equal(T.scoreText(n, 2, 'Team '), 'Team Lions 3 · Team B 5');
});

test('change reads fresh, so another tab\'s points are kept', () => {
  const mem = {};
  const storage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; } };
  const a = T.store(storage);
  const b = T.store(storage);
  T.change(a, NOW, (n) => T.award(n, 1, 4, null));
  const out = T.change(b, NOW + 1, (n) => T.award(n, 0, 1, null));
  assert.deepEqual(out.scores, [1, 4, 0, 0, 0]);
  assert.deepEqual(a.read(NOW + 2).scores, [1, 4, 0, 0, 0]);
});
