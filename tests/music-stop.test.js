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

// ---------------------------------------------------------------------------
// Task 9: the ring, the item passed round it, and the tune.

test('ITEMS: the things that can be passed, in order, with their emoji', () => {
  assert.deepEqual(M.ITEMS.map((i) => i.key),
    ['potato', 'ball', 'bible', 'gift', 'teddy', 'shoe', 'pineapple', 'custom']);
  assert.deepEqual(M.ITEMS.map((i) => i.label),
    ['Potato', 'Ball', 'Bible', 'Gift', 'Teddy bear', 'Shoe', 'Pineapple', 'Your own…']);
  assert.deepEqual(M.ITEMS.map((i) => i.emoji),
    [null, '🏐', '📖', '🎁', '🧸', '👟', '🍍', null]);
});

test('itemFor: a known key, and anything else is the potato', () => {
  assert.equal(M.itemFor('gift').key, 'gift');
  assert.equal(M.itemFor('custom').key, 'custom');
  assert.equal(M.itemFor('x').key, 'potato');
  assert.equal(M.itemFor(undefined).key, 'potato');
  assert.equal(M.itemFor('toString').key, 'potato');
});

test('cleanWord: trimmed, at most 12 characters, empty when there is nothing', () => {
  assert.equal(M.cleanWord('  Pillow fight time  '), 'Pillow fight');
  assert.equal(M.cleanWord('   '), '');
  assert.equal(M.cleanWord('Shoe'), 'Shoe');
  assert.equal(M.cleanWord('abcdefghijk lmn'), 'abcdefghijk');
  assert.equal(M.cleanWord(undefined), '');
  assert.equal(M.cleanWord(null), '');
  assert.equal(M.cleanWord(42), '');
});

test('cleanPrefs: each field falls back on its own', () => {
  const D = { length: 'normal', item: 'potato', word: '', tune: 'bounce' };
  assert.deepEqual(M.PREF_DEFAULTS, D);
  assert.deepEqual(M.cleanPrefs({ length: 'long', item: 'gift', word: '  Hi  ', tune: 'march' }),
    { length: 'long', item: 'gift', word: 'Hi', tune: 'march' });
  // What Task 5 stored: only a length. It keeps its length and gains defaults.
  assert.deepEqual(M.cleanPrefs({ length: 'short' }), { length: 'short', item: 'potato', word: '', tune: 'bounce' });
  assert.deepEqual(M.cleanPrefs({ length: 'bad', item: 'gift', tune: 'island' }),
    { length: 'normal', item: 'gift', word: '', tune: 'island' });
  assert.deepEqual(M.cleanPrefs({ length: 'long', item: 'toString', word: 42, tune: 'constructor' }),
    { length: 'long', item: 'potato', word: '', tune: 'bounce' });
  assert.deepEqual(M.cleanPrefs({ item: 'custom', word: 'Pillow fight time' }),
    { length: 'normal', item: 'custom', word: 'Pillow fight', tune: 'bounce' });
  [null, undefined, 'x', 7, []].forEach((bad) => assert.deepEqual(M.cleanPrefs(bad), D));
});

test('the page loads paint.js before its script', () => {
  const html = fs.readFileSync(path.join(__dirname, '../toolkit/music-stop/index.html'), 'utf8');
  assert.ok(html.indexOf('core/paint.js') > 0, 'paint.js is not loaded');
  assert.ok(html.indexOf('music-stop.js') > html.indexOf('core/paint.js'));
});

// The little of the DOM the ring touches, so it can be built in node.
function fakeDocument() {
  function node(tag) {
    return {
      tagName: tag, className: '', textContent: '', children: [], attrs: {}, style: {},
      setAttribute(k, v) { this.attrs[k] = String(v); },
      appendChild(c) { this.children.push(c); return c; },
    };
  }
  return { createElement: node, createElementNS: (ns, tag) => node(tag) };
}

function all(n) { return [n].concat(...(n.children || []).map(all)); }
function classOf(n) { return n.className || n.attrs.class || ''; }
function find(root, cls) { return all(root).filter((n) => classOf(n).split(' ').includes(cls)); }

function withDocument(fn) {
  const saved = globalThis.document;
  globalThis.document = fakeDocument();
  try { return fn(globalThis.document); } finally {
    if (saved === undefined) { delete globalThis.document; } else { globalThis.document = saved; }
  }
}

test('passingRing with no item is the Hot Potato ring: eight people, the potato and its steam', () => {
  withDocument(() => {
    require('../core/paint.js');
    const ring = globalThis.BibleGames.paint.passingRing();
    assert.equal(ring.className, 'hp-ring');
    assert.equal(find(ring, 'hp-person').length, 8);
    const [hop] = find(ring, 'hp-hop');
    assert.ok(hop, 'the item rides .hp-orbit > .hp-hand > .hp-turn > .hp-hop');
    assert.equal(find(ring, 'hp-steam').length, 1, 'the potato carries its steam');
    assert.equal(find(ring, 'hp-skin').length, 1, 'the potato is drawn');
    // The potato is the last child of the hop, which is what its CSS styles.
    assert.ok(find(hop.children[hop.children.length - 1], 'hp-skin').length === 1);
  });
});

test('passingRing(node) passes that node round instead, with no steam', () => {
  withDocument((doc) => {
    require('../core/paint.js');
    const item = doc.createElement('span');
    item.className = 'hp-emoji';
    const ring = globalThis.BibleGames.paint.passingRing(item);
    const [hop] = find(ring, 'hp-hop');
    assert.deepEqual(hop.children, [item]);
    assert.equal(find(ring, 'hp-steam').length, 0);
    assert.equal(find(ring, 'hp-skin').length, 0);
    assert.equal(find(ring, 'hp-person').length, 8);
  });
});

test('itemNode: an emoji, a chip for a typed word, and nothing for the potato', () => {
  withDocument(() => {
    const ball = M.itemNode('ball', '');
    assert.equal(ball.className, 'hp-emoji');
    assert.equal(ball.textContent, '🏐');
    const chip = M.itemNode('custom', 'Pillow fight time');
    assert.equal(chip.className, 'hp-chip');
    assert.equal(chip.textContent, 'Pillow fight');
    assert.equal(M.itemNode('potato', 'x'), null, 'the potato is paint.js\'s own drawing');
    assert.equal(M.itemNode('custom', '   '), null, 'no word: the potato');
    assert.equal(M.itemNode('nope', ''), null);
  });
});
