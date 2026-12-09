'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

require('../core/sound.js');
require('../toolkit/music-stop/music-stop.js');
const M = globalThis.BibleGames.musicStop;
const sound = globalThis.BibleGames.sound;

test('RANGES are the three presets', () => {
  assert.deepEqual(M.RANGES, { short: [5, 15], normal: [8, 25], long: [15, 45] });
});

test('rangeFor: a known name, and anything else is normal', () => {
  assert.deepEqual(M.rangeFor('long'), [15, 45]);
  assert.deepEqual(M.rangeFor('short'), [5, 15]);
  assert.deepEqual(M.rangeFor('x'), [8, 25]);
  assert.deepEqual(M.rangeFor(undefined), [8, 25]);
  assert.deepEqual(M.rangeFor('toString'), [8, 25]);
});

test('next: every transition', () => {
  assert.equal(M.next('ready', 'space'), 'playing');
  assert.equal(M.next('playing', 'space'), 'stopped');
  assert.equal(M.next('playing', 'timeup'), 'stopped');
  assert.equal(M.next('stopped', 'space'), 'playing');
});

test('next: anything else is unchanged', () => {
  assert.equal(M.next('ready', 'timeup'), 'ready');
  assert.equal(M.next('stopped', 'timeup'), 'stopped');
  assert.equal(M.next('playing', 'bogus'), 'playing');
  assert.equal(M.next('weird', 'space'), 'weird');
});

test('delayMs stays inside each preset at both ends of the dice', () => {
  const real = Math.random;
  try {
    Object.keys(M.RANGES).forEach((name) => {
      const [lo, hi] = M.RANGES[name];
      Math.random = () => 0;
      assert.equal(sound.delayMs(M.rangeFor(name)), lo * 1000);
      Math.random = () => 0.999;
      const top = sound.delayMs(M.rangeFor(name));
      assert.ok(top >= lo * 1000 && top <= hi * 1000, name);
      assert.ok(top > (hi - 1) * 1000, name);
    });
  } finally { Math.random = real; }
});

test('the page: loads sound and tool before its script, and the game list links it', () => {
  const html = fs.readFileSync(path.join(__dirname, '../toolkit/music-stop/index.html'), 'utf8');
  const at = (s) => html.indexOf(s);
  assert.ok(at('core/sound.js') > 0 && at('core/tool.js') > 0);
  assert.ok(at('music-stop.js') > at('core/sound.js') && at('music-stop.js') > at('core/tool.js'));
  const games = fs.readFileSync(path.join(__dirname, '../games.js'), 'utf8');
  assert.ok(games.includes("href: 'toolkit/music-stop/index.html'"));
});
