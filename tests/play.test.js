'use strict';
// A whole game, driven by keys, on just enough of a page to run boot.js's
// start() and play(): elements with classes, children and listeners, a
// document that holds keydown listeners, a localStorage, and a clock this file
// moves by hand. paint.js is replaced by a stand-in that records each screen,
// because what matters here is WHICH game paints and when, not how.
//
// It exists for one bug: a game left for the start screen (S, or the link)
// kept listening and kept its timers, so every trip to the start screen left
// another game running underneath the next one.
const test = require('node:test');
const assert = require('node:assert/strict');

require('../core/normalize.js');
require('../core/variants.js');
require('../core/order.js');
require('../core/machine.js');
require('../core/views.js');
require('../core/images.js');
require('../core/controls.js');
require('../core/boot.js');
const BG = globalThis.BibleGames;

function makeDom() {
  function hasClass(n, cls) {
    return typeof n.className === 'string' && n.className.split(/\s+/).indexOf(cls) !== -1;
  }
  function all(n, cls, out) {
    n.children.forEach((c) => {
      if (hasClass(c, cls)) { out.push(c); }
      all(c, cls, out);
    });
    return out;
  }
  function node(tag) {
    const n = {
      tagName: String(tag).toUpperCase(),
      className: '', children: [], parent: null, on: {}, selected: false,
      _text: '', _value: '', appended: [],
      get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); },
      set textContent(v) { this._text = String(v); this.children = []; },
      set innerHTML(v) { this.children.forEach((c) => { c.parent = null; }); this.children = []; this._text = ''; },
      get value() {
        if (this.tagName !== 'SELECT') { return this._value; }
        const opt = this.children.filter((o) => o.selected)[0] || this.children[0];
        return opt ? opt.value : '';
      },
      set value(v) {
        if (this.tagName !== 'SELECT') { this._value = String(v); return; }
        this.children.forEach((o) => { o.selected = o.value === String(v); });
      },
      appendChild(c) {
        if (c.parent) { c.remove(); }
        c.parent = this;
        this.children.push(c);
        this.appended.push(c.className);
        return c;
      },
      remove() {
        if (!this.parent) { return; }
        this.parent.children = this.parent.children.filter((x) => x !== this);
        this.parent = null;
      },
      addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); },
      removeEventListener(t, f) { this.on[t] = (this.on[t] || []).filter((x) => x !== f); },
      querySelector(sel) { return all(this, sel.slice(1), [])[0] || null; },
      querySelectorAll(sel) { return all(this, sel.slice(1), []); },
    };
    n.classList = {
      add(c) { if (!hasClass(n, c)) { n.className = (n.className + ' ' + c).trim(); } },
      remove(c) { n.className = n.className.split(/\s+/).filter((x) => x && x !== c).join(' '); },
      contains(c) { return hasClass(n, c); },
    };
    return n;
  }
  const body = node('body');
  const doc = {
    body, on: {},
    createElement: node,
    createTextNode(t) { const n = node('#text'); n._text = String(t); return n; },
    addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); },
    removeEventListener(t, f) { this.on[t] = (this.on[t] || []).filter((x) => x !== f); },
    querySelector(sel) { return body.querySelector(sel); },
  };
  return { doc, node, host: node('main') };
}

// The clock: setTimeout, setInterval and Date.now, moved only by tick().
function makeClock() {
  let now = Date.UTC(2026, 11, 9, 19, 0, 0);
  let id = 0;
  const timers = new Map();
  return {
    setTimeout(fn, ms) { id += 1; timers.set(id, { fn, at: now + (ms || 0), every: 0 }); return id; },
    setInterval(fn, ms) { id += 1; timers.set(id, { fn, at: now + ms, every: ms }); return id; },
    clear(i) { timers.delete(i); },
    now() { return now; },
    tick(ms) {
      const end = now + ms;
      for (;;) {
        let next = null;
        timers.forEach((t, i) => { if (t.at <= end && (!next || t.at < next.t.at)) { next = { i, t }; } });
        if (!next) { break; }
        now = next.t.at;
        if (next.t.every) { next.t.at += next.t.every; } else { timers.delete(next.i); }
        next.t.fn();
      }
      now = end;
    },
  };
}

const flush = async () => { for (let i = 0; i < 30; i += 1) { await new Promise((r) => setImmediate(r)); } };

// One page, one deck. Everything the page touches is put in place for the
// test and taken away after it.
async function page(deck, fn) {
  const { doc, host } = makeDom();
  const clock = makeClock();
  const mem = {};
  const saved = {
    document: globalThis.document, localStorage: globalThis.localStorage,
    setTimeout: globalThis.setTimeout, setInterval: globalThis.setInterval,
    clearTimeout: globalThis.clearTimeout, clearInterval: globalThis.clearInterval,
    now: Date.now, paint: BG.paint,
  };
  const renders = [];
  globalThis.document = doc;
  globalThis.localStorage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
    removeItem: (k) => { delete mem[k]; },
  };
  globalThis.setTimeout = clock.setTimeout;
  globalThis.setInterval = clock.setInterval;
  globalThis.clearTimeout = clock.clear;
  globalThis.clearInterval = clock.clear;
  Date.now = clock.now;
  BG.paint = {
    render(h, view, srcFor, meta) {
      renders.push({ view, meta });
      h.innerHTML = '';
      const shown = doc.createElement('div');
      shown.className = 'painted ' + view.kind;
      h.appendChild(shown);
      if (view.countdown) {
        const c = doc.createElement('div');
        c.className = 'countdown';
        h.appendChild(c);
      }
    },
  };
  const press = (key) => {
    (doc.on.keydown || []).slice().forEach((f) => f({ key, preventDefault() {} }));
  };
  // The start screen's own selects: the one offering "2 teams" is Teams.
  const teamSelect = () => host.querySelectorAll('.start-pick')
    .filter((s) => s.children.some((o) => o.textContent === '2 teams'))[0];
  try {
    BG.boot.start(deck, host);
    await flush();
    await fn({ doc, host, clock, mem, renders, press, teamSelect,
               count: (cls) => doc.body.querySelectorAll('.' + cls).length });
  } finally {
    globalThis.document = saved.document;
    globalThis.localStorage = saved.localStorage;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.setInterval = saved.setInterval;
    globalThis.clearTimeout = saved.clearTimeout;
    globalThis.clearInterval = saved.clearInterval;
    Date.now = saved.now;
    BG.paint = saved.paint;
    if (saved.document === undefined) { delete globalThis.document; }
    if (saved.localStorage === undefined) { delete globalThis.localStorage; }
  }
}

// Pass It Down's shape: instructions, then a verse under a fifteen-second clock
// that moves the game on by itself at zero, then three more screens.
const whisperDeck = (n, extra) => Object.assign({
  id: 'test-whisper', title: 'Whisper test', languages: ['en'], shuffle: false,
  puzzles: Array.from({ length: n }, (_, i) => ({
    id: 'pd-0' + (i + 1), answer: 'Verse ' + (i + 1), type: 'whisper',
    quote: 'Quote number ' + (i + 1),
  })),
}, extra || {});

const boardDeck = () => ({
  id: 'test-board', title: 'Board test', languages: ['en'], teams: 'required',
  remembers: false, shuffle: false,
  puzzles: [{ id: 'ta-01', answer: 'Board one', type: 'board', prompt: 'Name one',
    answers: [{ text: 'Alpha', points: 30 }, { text: 'Beta', points: 20 },
              { text: 'Gamma', points: 10 }, { text: 'Delta', points: 5 }] }],
});

test('S, S, Space: one legend, one back link, one game listening', async () => {
  await page(whisperDeck(3), async ({ doc, press, count, renders, host }) => {
    press(' ');
    await flush();
    assert.equal(count('legend'), 1);
    press('s');
    press('s');
    await flush();
    assert.ok(host.querySelector('.startcard'), 'the start screen is up');
    press(' ');
    await flush();
    assert.equal(count('legend'), 1, 'one legend');
    assert.equal(count('back-link'), 1, 'one back link');
    assert.equal(doc.on.keydown.length, 1, 'one game hears the keys');
    const before = renders.length;
    press(' ');
    assert.equal(renders.length, before + 1, 'one Space moves one game one step');
  });
});

test('a game left for the start screen hears no more keys and paints nothing', async () => {
  await page(whisperDeck(3), async ({ press, renders, host }) => {
    press(' ');
    await flush();
    press('s');
    const before = renders.length;
    ['ArrowLeft', 'r', 'o', 'Home', 'x', '1', 'a'].forEach(press);
    host.on.click.forEach((f) => f({}));
    await flush();
    assert.equal(renders.length, before, 'nothing painted by the game that was left');
    assert.ok(host.querySelector('.startcard'));
  });
});

test('Pass It Down: Start, S, Space - the old verse does not move the screen 16 seconds later', async () => {
  await page(whisperDeck(3), async ({ press, renders, clock }) => {
    press(' ');
    await flush();
    press('s');
    await flush();
    press(' ');                                  // the start screen's Space
    await flush();
    const mine = renders.length;
    assert.equal(renders[mine - 1].view.instructions, true, 'the new game is at its first screen');
    clock.tick(16000);
    await flush();
    assert.equal(renders.length, mine, 'nothing painted while the room waited');
  });
});

test('a done card still being counted when S is pressed never appears', async () => {
  await page(whisperDeck(1), async ({ press, host }) => {
    press(' ');
    await flush();
    for (let i = 0; i < 4; i += 1) { press(' '); }  // to the last screen
    press(' ');                                     // starts counting what is left
    press('s');                                     // ...and the room leaves first
    const from = host.appended.length;
    await flush();
    assert.ok(host.querySelector('.startcard'), 'the start screen is up');
    assert.deepEqual(host.appended.slice(from).filter((c) => c === 'done'), [],
      'the old game painted its done card over the start screen');
  });
});

test('a round still being dealt when S is pressed never paints', async () => {
  await page(whisperDeck(6, { sessionSize: 5 }), async ({ press, renders, host }) => {
    press(' ');
    await flush();
    for (let i = 0; i < 25; i += 1) { press(' '); }  // five verses, five screens each
    await flush();
    assert.ok(host.querySelector('.done'), 'round 1 done');
    press(' ');                                       // deals round 2...
    press('s');                                       // ...and the room leaves first
    const before = renders.length;
    await flush();
    assert.equal(renders.length, before, 'round 2 of the old game painted');
    assert.ok(host.querySelector('.startcard'));
  });
});

test('teams Off after a teams game: A, B, C and Backspace do nothing and the night is untouched', async () => {
  await page(whisperDeck(3), async ({ press, mem, teamSelect, count }) => {
    teamSelect().value = '2';
    press(' ');
    await flush();
    press('a');
    assert.deepEqual(JSON.parse(mem['teams:night']).scores, [1, 0, 0, 0, 0]);
    press('s');
    await flush();
    teamSelect().value = '0';
    press(' ');
    await flush();
    assert.equal(count('scoreboard'), 0, 'no scoreboard with teams off');
    const night = mem['teams:night'];
    ['a', 'b', 'c', 'Backspace', 'A'].forEach(press);
    assert.equal(mem['teams:night'], night, 'the night was written by a game that is gone');
  });
});

test('Top Answers: A on the round-done card gives nothing; on a board it gives the board', async () => {
  await page(boardDeck(), async ({ press, mem, host }) => {
    press(' ');
    await flush();
    press('1');
    press('a');
    assert.deepEqual(JSON.parse(mem['teams:night']).scores, [30, 0, 0, 0, 0], 'the board is awarded');
    press(' ');                 // every answer shown
    press(' ');                 // past the last board
    await flush();
    assert.ok(host.querySelector('.done'), 'the round-done card is up');
    press('b');
    press('a');
    assert.deepEqual(JSON.parse(mem['teams:night']).scores, [30, 0, 0, 0, 0], 'a stray +1 off the board');
  });
});

test('the legend names the board keys in a board game and the team keys with teams on', async () => {
  await page(boardDeck(), async ({ press, doc }) => {
    press(' ');
    await flush();
    const legend = doc.body.querySelector('.legend').textContent;
    assert.match(legend, /1–8 show answer/);
    assert.match(legend, /X not on board/);
    assert.match(legend, /A B score/);
    assert.doesNotMatch(legend, /A B C/, 'two teams, so no C');
    assert.match(legend, /⌫ undo/);
  });
  await page(whisperDeck(3), async ({ press, doc }) => {
    press(' ');
    await flush();
    const legend = doc.body.querySelector('.legend').textContent;
    assert.doesNotMatch(legend, /1–8|not on board|score|undo/, 'teams off and no board');
    assert.match(legend, /Space reveal/);
  });
});

test('after a two-team game on an Off night the start screen shows two teams, not a third at 0', async () => {
  await page(boardDeck(), async ({ press, host, mem }) => {
    press(' ');
    await flush();
    press('1');
    press('a');
    assert.equal(JSON.parse(mem['teams:night']).count, 0, 'the night stays Off');
    press('s');
    await flush();
    assert.equal(host.querySelector('.start-teams-scores').textContent, 'A 30 · B 0');
  });
});

// The Scoreboard tool open in a second tab writes the same night. Its writes
// are made here straight into the shared storage, as the browser would.
function otherTab(mem, now, fn) {
  const s = BG.teams.store({
    getItem: (k) => (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
  });
  return BG.teams.change(s, now, fn);
}

test('a game in one tab keeps the points and names the Scoreboard tab gave', async () => {
  await page(whisperDeck(3), async ({ press, mem, teamSelect, clock }) => {
    teamSelect().value = '2';
    press(' ');
    await flush();
    press('a');
    otherTab(mem, clock.now(), (n) => BG.teams.rename(BG.teams.award(n, 1, 5, null), 1, 'Lions'));
    press('a');
    const night = JSON.parse(mem['teams:night']);
    assert.deepEqual(night.scores, [2, 5, 0, 0, 0], 'the other tab\'s 5 was overwritten');
    assert.equal(night.names[1], 'Lions', 'the other tab\'s name was overwritten');
  });
});

test('Backspace in a game takes back the latest point, even one given in the other tab', async () => {
  await page(whisperDeck(3), async ({ press, mem, teamSelect, clock }) => {
    teamSelect().value = '2';
    press(' ');
    await flush();
    press('a');
    otherTab(mem, clock.now(), (n) => BG.teams.award(n, 1, 5, null));
    press('Backspace');
    assert.deepEqual(JSON.parse(mem['teams:night']).scores, [1, 0, 0, 0, 0]);
  });
});

test('a board game keeps its board closed when the other tab\'s point is undone', async () => {
  await page(boardDeck(), async ({ press, mem, clock }) => {
    press(' ');
    await flush();
    press('1');
    press('a');
    otherTab(mem, clock.now(), (n) => BG.teams.award(n, 1, 5, null));
    press('Backspace');                 // takes back the other tab's 5
    press('b');                         // the board was awarded: B gets nothing
    assert.deepEqual(JSON.parse(mem['teams:night']).scores, [30, 0, 0, 0, 0]);
    press('Backspace');                 // takes back the board's 30, reopening it
    press('b');
    assert.deepEqual(JSON.parse(mem['teams:night']).scores, [0, 30, 0, 0, 0]);
  });
});

test('points given in the other tab appear on the game\'s scoreboard', async () => {
  await page(whisperDeck(3), async ({ press, mem, teamSelect, clock, doc }) => {
    globalThis.addEventListener = (t, f) => { (doc.on['w:' + t] = doc.on['w:' + t] || []).push(f); };
    globalThis.removeEventListener = (t, f) => {
      doc.on['w:' + t] = (doc.on['w:' + t] || []).filter((x) => x !== f);
    };
    try {
      teamSelect().value = '2';
      press(' ');
      await flush();
      otherTab(mem, clock.now(), (n) => BG.teams.rename(BG.teams.award(n, 1, 5, null), 1, 'Lions'));
      (doc.on['w:storage'] || []).forEach((f) => f({ key: 'teams:night' }));
      assert.equal(doc.body.querySelector('.scoreboard').textContent, 'A 0 · Lions 5');
      press('s');
      await flush();
      assert.equal((doc.on['w:storage'] || []).length, 0, 'a game that has gone still listens');
    } finally {
      delete globalThis.addEventListener;
      delete globalThis.removeEventListener;
    }
  });
});

// ---- Two Truths and a Lie + Bible Taboo ----
const truthsDeck = () => ({
  id: 'test-truths', title: 'Truths test', languages: ['en'], shuffle: false,
  puzzles: [{ id: 'tt-01', answer: 'Aaron', type: 'truths', lie: 2, statements: [
    { text: 'One', ref: 'Exodus 7:2' }, { text: 'Two', ref: 'Exodus 15:20' },
    { text: 'Three', ref: 'Numbers 17:8' }] }],
});

test('Two Truths: every team that was right scores once; Backspace frees a team; the done card gives nothing', async () => {
  await page(truthsDeck(), async ({ press, mem, host, teamSelect }) => {
    teamSelect().value = '3';
    press(' ');
    await flush();
    const scores = () => JSON.parse(mem['teams:night']).scores;
    press('a');
    press('a');
    press('c');
    assert.deepEqual(scores(), [1, 0, 1, 0, 0], 'A and C once each');
    press('Backspace');
    assert.deepEqual(scores(), [1, 0, 0, 0, 0], 'C taken back');
    press('c');
    assert.deepEqual(scores(), [1, 0, 1, 0, 0], 'C may be given its point again');
    press(' ');                 // the vote
    press('a');
    assert.deepEqual(scores(), [1, 0, 1, 0, 0], 'A has had its point for this card');
    press(' ');                 // the reveal
    press(' ');                 // past the last card
    await flush();
    assert.ok(host.querySelector('.done'), 'the round-done card is up');
    press('b');
    press('a');
    assert.deepEqual(scores(), [1, 0, 1, 0, 0], 'a stray point on the round-done card');
  });
});
