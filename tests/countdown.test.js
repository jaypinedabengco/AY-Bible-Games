'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

require('../core/countdown.js');
require('../toolkit/countdown/countdown-tool.js');
const C = globalThis.BibleGames.countdown;
const T = globalThis.BibleGames.countdownTool;

test('clock is M:SS', () => {
  assert.equal(C.clock(90), '1:30');
  assert.equal(C.clock(5), '0:05');
  assert.equal(C.clock(600), '10:00');
  assert.equal(C.clock(0), '0:00');
});

test('plan and state moved here unchanged', () => {
  assert.deepEqual(C.plan({ countdown: 15 }), { seconds: 15, advanceAtZero: false });
  assert.equal(C.plan({ countdown: 601 }), null);
  assert.equal(C.state({ seconds: 10 }, 0, 1).remaining, 10);
  assert.equal(C.state({ seconds: 10 }, 0, 10000).text, 'TIME!');
});

test('boot re-exports the same functions', () => {
  require('../core/teams.js');
  require('../core/boot.js');
  const b = globalThis.BibleGames.boot;
  assert.equal(b.countdownState, C.state);
  assert.equal(b.countdownPlan, C.plan);
});

test('constants', () => {
  assert.deepEqual(T.PRESETS, [30, 60, 120, 180, 300]);
  assert.equal(T.MIN, 10);
  assert.equal(T.MAX, 5999);
});

test('view of a 30 s timer started at 0', () => {
  const t = T.start(T.create(30), 0);
  assert.deepEqual(T.view(t, 0), { text: '0:30', remaining: 30, warning: false, done: false });
  const v = T.view(t, 20001);
  assert.equal(v.text, '0:10');
  assert.equal(v.warning, true);
  const d = T.view(t, 30000);
  assert.equal(d.text, 'TIME!');
  assert.equal(d.done, true);
  assert.equal(d.warning, false);
});

test('a ready timer shows its whole total', () => {
  assert.equal(T.view(T.create(90), 123456).text, '1:30');
});

test('pause at 10 s, resume 60 s later: still 20 s left', () => {
  let t = T.start(T.create(30), 0);
  t = T.pause(t, 10000);
  assert.equal(T.view(t, 70000).remaining, 20);
  t = T.start(t, 70000);
  assert.equal(T.view(t, 70000).remaining, 20);
  assert.equal(T.view(t, 80000).remaining, 10);
});

test('adjust clamps, and is ignored while running', () => {
  assert.equal(T.adjust(T.create(5990), 10).total, 5999);
  assert.equal(T.adjust(T.create(10), -10).total, 10);
  const t = T.adjust(T.create(60), 10);
  assert.equal(t.total, 70);
  assert.equal(t.leftMs, 70000);
  const r = T.start(T.create(60), 0);
  assert.equal(T.adjust(r, 10).total, 60);
});

test('adjust while paused part-way moves what is left, not the total', () => {
  let t = T.pause(T.start(T.create(60), 0), 40000);
  assert.equal(T.view(t, 99999).text, '0:20');
  t = T.adjust(t, 10);
  assert.equal(T.view(t, 99999).text, '0:30');
  assert.equal(t.total, 60);
  t = T.pause(T.start(T.create(60), 0), 55000);
  assert.equal(T.view(T.adjust(t, -10), 0).text, '0:01');
});

test('shouldBeep: on time yes, 5 s late no, not running no', () => {
  const t = T.start(T.create(30), 1000);
  assert.equal(T.shouldBeep(t, 31000), true);
  assert.equal(T.shouldBeep(t, 31900), true);
  assert.equal(T.shouldBeep(t, 36000), false);
  assert.equal(T.shouldBeep(T.create(30), 31000), false);
});

test('start on a finished timer restarts from the total; reset', () => {
  let t = T.start(T.create(30), 0);
  t = T.pause(t, 40000);
  assert.equal(t.leftMs, 0);
  t = T.start(t, 50000);
  assert.equal(T.view(t, 50000).remaining, 30);
  t = T.reset(t);
  assert.equal(t.startedAt, null);
  assert.equal(t.leftMs, 30000);
});

test('the page loads countdown.js before boot.js on every game', () => {
  const root = path.join(__dirname, '..', 'games');
  const bad = [];
  fs.readdirSync(root).forEach((slug) => {
    const p = path.join(root, slug, 'index.html');
    if (!fs.existsSync(p)) { return; }
    const html = fs.readFileSync(p, 'utf8');
    const b = html.indexOf('core/boot.js');
    const c = html.indexOf('core/countdown.js');
    if (b !== -1 && (c === -1 || c > b)) { bad.push(slug); }
  });
  assert.deepEqual(bad, []);
});
