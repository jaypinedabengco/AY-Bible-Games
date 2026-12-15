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
require('../core/gm.js');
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
// `mem` is the page's localStorage. Pass the same one to a second page() to
// load the page again on what the first one saved: a reload.
async function page(deck, fn, mem) {
  const { doc, host } = makeDom();
  const clock = makeClock();
  mem = mem || {};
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
  await page(whisperDeck(3), async ({ doc, press, count, renders, host, mem }) => {
    press(' ');
    await flush();
    assert.equal(count('legend'), 1);
    // Every game but Bible Jeopardy marks its puzzle asked the moment its
    // FIRST screen shows, so a round left at once still does not repeat it.
    assert.equal(renders[renders.length - 1].meta.stage, 0);
    assert.deepEqual(JSON.parse(mem['asked:test-whisper']), ['pd-01#0'],
      'the first screen is marked asked when it appears');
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

// ---- Bible Jeopardy ----
// The board's keys and clicks are wired up in boot.js's play(); the pure
// board is tested in bible-jeopardy-engine.test.js. This drives the wiring:
// what reaches the board, what reaches the stage machine, and what does not.
// Two boards of two categories, the Double on the first category's 3.
const jeopardyDeck = () => ({
  id: 'test-jeopardy', title: 'Jeopardy test', languages: ['en'], teams: 'required',
  shuffle: false, sessionSize: 1,
  puzzles: [1, 2].map((b) => ({
    id: 'bj-0' + b, answer: 'Board ' + b, type: 'jeopardy', double: { category: 1, value: 3 },
    categories: ['ONE', 'TWO'].map((name, c) => ({ name, tiles: [1, 2, 3, 4, 5].map((value) => ({
      value, clue: name + ' clue ' + value, answer: 'Ans' + b + c + value, ref: 'Ref' })) })),
  })),
});

function jeopardyHelpers(env) {
  const last = () => env.renders[env.renders.length - 1];
  const view = () => last().view;
  const stage = () => last().meta.stage;
  const scores = () => JSON.parse(env.mem['teams:night']).scores.slice(0, 2);
  // A click that lands on tile i, as the painted tile would carry it.
  const click = (i) => env.host.on.click.forEach((f) => f({ type: 'click',
    target: { getAttribute: (k) => (k === 'data-bj-tile' && i !== null ? String(i) : null),
              parentNode: env.host } }));
  // Open tile i, show its answer, back to the board.
  const play = (i) => { click(i); while (view().phase !== 'board') { env.press(' '); } };
  return { view, stage, scores, click, play };
}

test('Bible Jeopardy: arrows move the cursor, Enter and a click open a tile, and nothing on the board leaves it', async () => {
  await page(jeopardyDeck(), async (env) => {
    const { press } = env;
    press(' ');
    await flush();
    const { view, stage, click } = jeopardyHelpers(env);
    assert.equal(view().phase, 'board');
    const cursor = () => view().grid.tiles.filter((t) => t.cursor)[0].index;
    assert.equal(cursor(), 0);
    press('ArrowDown'); press('ArrowDown');
    assert.equal(cursor(), 2);
    press('ArrowRight');
    assert.equal(cursor(), 7);
    press('ArrowUp');
    assert.equal(cursor(), 6);
    press('ArrowLeft');
    assert.equal(cursor(), 1, 'ArrowLeft on the board moves the cursor');
    press('ArrowLeft'); press('ArrowLeft');
    assert.equal(stage(), 0, 'ArrowLeft at the edge never leaves the board');
    assert.equal(view().phase, 'board');
    press('Enter');
    assert.equal(view().phase, 'clue', 'Enter opens the cursor tile');
    assert.equal(view().tile.clue, 'ONE clue 2');
    press('ArrowLeft');
    assert.equal(view().phase, 'board', 'ArrowLeft backs out of a clue to the board');
    assert.equal(stage(), 0);
    click(null);
    assert.equal(view().phase, 'board', 'a click beside the tiles does nothing');
    click(8);
    assert.equal(view().phase, 'clue', 'a click opens the tile it lands on');
    assert.equal(view().tile.clue, 'TWO clue 4');
    press(' ');
    assert.equal(view().phase, 'answer');
    press(' ');
    assert.equal(view().phase, 'board');
    press('ArrowUp');
    press(' ');
    assert.equal(view().phase, 'clue', 'Space on an unfinished board opens the cursor tile');
    assert.equal(view().tile.clue, 'TWO clue 3');
    press(' '); press(' ');
    for (let i = 0; i < 5; i += 1) { press(' '); press(' '); press(' '); }
    assert.equal(stage(), 0, 'Space on an unfinished board never reaches the standings');
  });
});

test('Bible Jeopardy: the Double, awards, a wrong award taken back and given to the right team, then the standings and the done card', async () => {
  await page(jeopardyDeck(), async (env) => {
    const { press, mem } = env;
    press(' ');
    await flush();
    const { view, stage, scores, click, play } = jeopardyHelpers(env);
    click(2);                                    // ONE 3: the Double
    assert.equal(view().phase, 'double');
    press('a');
    assert.deepEqual(scores(), [0, 0], 'nothing from the DOUBLE! screen');
    press(' ');
    assert.equal(view().phase, 'clue');
    press('a');
    assert.deepEqual(scores(), [6, 0], 'the Double gives twice its value');
    press('b');
    assert.deepEqual(scores(), [6, 0], 'a tile is given once');
    press(' '); press(' ');
    click(6);                                    // TWO 2
    press(' ');
    press('b');                                  // the wrong team...
    press(' ');                                  // ...and back on the board before anyone notices
    assert.equal(view().phase, 'board');
    assert.deepEqual(scores(), [6, 2]);
    press('Backspace');
    assert.deepEqual(scores(), [6, 0], 'Backspace takes the points back');
    click(6);
    assert.equal(view().phase, 'answer', 'the tile opens again, on its answer');
    press('a');
    assert.deepEqual(scores(), [8, 0], 'and is given to the right team');
    press(' ');
    click(6);
    assert.equal(view().phase, 'board', 'a tile that has been given stays shut');
    [0, 1, 3, 4, 5, 7, 8].forEach(play);
    assert.equal(view().complete, false);
    play(9);
    assert.equal(view().complete, true);
    press('Backspace');                          // undo an award on a COMPLETE board
    assert.deepEqual(scores(), [6, 0]);
    click(6);
    assert.equal(view().phase, 'answer', 'a click on the undone tile opens it, not the standings');
    assert.equal(stage(), 0);
    press('b');
    press(' ');
    assert.deepEqual(scores(), [6, 2]);
    press('Enter');
    assert.equal(stage(), 0, 'Enter on a complete board opens, never leaves');
    if (view().phase !== 'board') { press(' '); }
    press(' ');
    assert.equal(stage(), 1, 'Space on the complete board: the standings');
    assert.equal(view().phase, 'standings');
    assert.deepEqual(view().standings.map((r) => [r.name, r.score]), [['Team A', 6], ['Team B', 2]]);
    assert.ok(JSON.parse(mem['asked:test-jeopardy']).indexOf('bj-01#0') !== -1, 'asked once finished');
    press(' ');
    await flush();
    assert.ok(env.host.querySelector('.done'), 'the round-done card');
    press('a'); press('b');
    assert.deepEqual(scores(), [6, 2], 'a team key on the done card gives nothing');
    press('Enter');
    await flush();
    assert.equal(view().id, 'bj-02', 'Enter on the done card starts the next board');
    assert.equal(view().phase, 'board');
  });
});

test('Bible Jeopardy: a reload, S, R or O halfway through a board keeps it unasked, and it comes back as it was left', async () => {
  const mem = {};
  await page(jeopardyDeck(), async (env) => {
    env.press(' ');
    await flush();
    const { view, play, scores } = jeopardyHelpers(env);
    play(0);
    env.press(' ');                              // the cursor is on tile 0, which was answered: reopens it
    env.press('a');
    env.press(' ');
    play(5);
    assert.deepEqual(scores(), [1, 0]);
    assert.equal(view().id, 'bj-01');
    assert.equal(mem['asked:test-jeopardy'], undefined, 'a board half-played is not asked');
    env.press('s');                              // to the start screen and back
    await flush();
    env.press(' ');
    await flush();
    assert.equal(view().id, 'bj-01', 'S: the board comes back');
    assert.deepEqual(view().grid.tiles.filter((t) => t.used).map((t) => t.index), [0, 5], 'S: as it was');
    env.press('r');                              // a different set: either board may come
    await flush();
    assert.equal(mem['asked:test-jeopardy'], undefined, 'R burned the board half-played');
    env.press('o');                              // deck order: board 1 first
    await flush();
    assert.equal(view().id, 'bj-01', 'the board comes back');
    assert.deepEqual(view().grid.tiles.filter((t) => t.used).map((t) => t.index), [0, 5],
      'its tiles as they were');
  }, mem);
  await page(jeopardyDeck(), async (env) => {      // the reload
    env.press(' ');
    await flush();
    const { view, click, scores } = jeopardyHelpers(env);
    assert.equal(view().id, 'bj-01', 'the half-played board is dealt again');
    assert.deepEqual(view().grid.tiles.filter((t) => t.used).map((t) => t.index), [0, 5]);
    assert.deepEqual(scores(), [1, 0], 'the night kept its points');
    click(0);
    assert.equal(view().phase, 'board', 'a tile given before the reload stays given');
    env.press('Home');
    assert.deepEqual(view().grid.tiles.filter((t) => t.used).map((t) => t.index), [0, 5],
      'Home keeps a board half-played as it was');
  }, mem);
});

// Every tile of the first board, each given to team A: 1+2+(3 doubled)+4+5
// and 1+2+3+4+5 is 33.
function finishBoard(env) {
  const { view, click } = jeopardyHelpers(env);
  for (let i = 0; i < 10; i += 1) {
    click(i);
    while (view().phase !== 'answer') { env.press(' '); }
    env.press('a');
    env.press(' ');
  }
  assert.equal(view().complete, true);
}

test('Bible Jeopardy: a board finished but never taken to its standings is asked, and never dealt again to be scored twice', async () => {
  const usedOn = (env, id) => env.renders.filter((r) => r.view.id === id && r.view.grid)
    .map((r) => r.view.grid.tiles.filter((t) => t.used).length);
  // The night ends on the finished board: a reload before Space.
  const mem = {};
  await page(jeopardyDeck(), async (env) => {
    env.press(' ');
    await flush();
    finishBoard(env);
    assert.deepEqual(jeopardyHelpers(env).scores(), [33, 0]);
    assert.ok(JSON.parse(mem['asked:test-jeopardy']).indexOf('bj-01#0') !== -1,
      'asked the moment its last answer shows');
    assert.equal(JSON.parse(mem['jeopardy:test-jeopardy'] || '{}')['bj-01'], undefined,
      'and its saved tiles dropped');
    env.press(' ');                              // the standings still show on Space
    assert.equal(jeopardyHelpers(env).stage(), 1);
    env.press('ArrowLeft');                      // back to the finished board...
    assert.equal(jeopardyHelpers(env).view().complete, true);
    assert.equal(JSON.parse(mem['jeopardy:test-jeopardy'] || '{}')['bj-01'], undefined,
      '...which is not saved again');
  }, mem);
  await page(jeopardyDeck(), async (env) => {      // the reload
    env.press(' ');
    await flush();
    const { view, play, scores } = jeopardyHelpers(env);
    assert.equal(view().id, 'bj-02', 'the finished board is not dealt again');
    env.press('o');                              // deck order: board 1 first, were it unasked
    await flush();
    assert.equal(view().id, 'bj-02');
    play(0);
    assert.deepEqual(scores(), [33, 0], 'nothing scored twice');
    assert.deepEqual(usedOn(env, 'bj-01'), [], 'bj-01 never painted after the reload');
  }, mem);
  // S before Space, the same evening.
  await page(jeopardyDeck(), async (env) => {
    env.press(' ');
    await flush();
    finishBoard(env);
    env.press('s');
    await flush();
    env.press(' ');
    await flush();
    assert.equal(jeopardyHelpers(env).view().id, 'bj-02', 'S: the finished board is not dealt again');
    assert.deepEqual(jeopardyHelpers(env).scores(), [33, 0]);
  });
});

test('Bible Jeopardy: the game master\'s "Ask them all again" forgets half-played boards too, so a fresh start is fresh', async () => {
  const mem = {};
  await page(jeopardyDeck(), async (env) => {
    env.press(' ');
    await flush();
    finishBoard(env);                            // bj-01 asked
    env.press(' ');
    env.press(' ');
    await flush();
    env.press('Enter');
    await flush();
    const { view, play } = jeopardyHelpers(env);
    assert.equal(view().id, 'bj-02');
    play(3);                                     // bj-02 half-played and saved
    assert.ok(JSON.parse(mem['jeopardy:test-jeopardy'])['bj-02']);
  }, mem);
  BG.gm.roundMemoryKeys('test-jeopardy').forEach((k) => { delete mem[k]; });
  await page(jeopardyDeck(), async (env) => {
    env.press(' ');
    await flush();
    const { view } = jeopardyHelpers(env);
    assert.equal(view().id, 'bj-01', 'nothing asked any more: deck order again');
    assert.equal(view().grid.tiles.filter((t) => t.used).length, 0, 'bj-01 fresh');
  }, mem);
  // bj-02 is the one that was half-played: deal it by itself and look.
  const two = jeopardyDeck();
  two.puzzles = two.puzzles.slice(1);
  BG.gm.roundMemoryKeys('test-jeopardy').forEach((k) => { delete mem[k]; });
  await page(two, async (env) => {
    env.press(' ');
    await flush();
    const { view } = jeopardyHelpers(env);
    assert.equal(view().id, 'bj-02');
    assert.equal(view().grid.tiles.filter((t) => t.used).length, 0,
      'the half-played board comes back with no tile dark');
  }, mem);
});
