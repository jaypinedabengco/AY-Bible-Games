'use strict';
// Name That Hymn's screen: what each of its four screens holds, and that the
// notes play when a screen is drawn, play again on P, and stop by every route
// off the screen. The last part is driven by keys through boot.js on the same
// stand-in page tests/play.test.js uses (copied here, not shared, so neither
// file reaches into the other), with a stand-in melody player that records
// what it was asked to do.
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
require('../tools/validate.js');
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

// ---- the deck --------------------------------------------------------------

// Twelve sung notes with a rest after the second, so "the first four notes"
// is five entries long, and a held last note.
const NOTES = [[60, 1], [62, 1], [null, 1], [64, 1], [65, 1], [67, 1], [69, 1],
               [71, 1], [72, 1], [74, 1], [76, 1], [77, 1], [79, 2]];
const sung = (notes) => notes.filter((n) => n[0] !== null).length;

const hymn = (i) => ({
  id: 'nh-0' + i, answer: 'Hymn ' + i, type: 'hymn', number: 100 + i, bpm: 90,
  firstLine: 'First line of hymn ' + i, music: 'Composer ' + i + ', 1850',
  notes: NOTES.map((n, j) => (j === 0 ? [60 + i, 1] : n)),
});
const hymnDeck = (n) => ({
  id: 'test-hymn', title: 'Hymn test', languages: ['en'], shuffle: false,
  puzzles: Array.from({ length: n }, (_, i) => hymn(i + 1)),
});
const viewAt = (puzzle, stage) => {
  const item = { puzzle: BG.normalize.normalizeDeck({ id: 'd', puzzles: [puzzle] }).puzzles[0] };
  item.variant = item.puzzle.variants[0];
  return BG.views.viewForItem(item, stage);
};

// ---- the screens -----------------------------------------------------------

test('four screens: four notes, eight, the whole phrase, then the answer', () => {
  const p = hymn(1);
  assert.equal(BG.views.stagesForItem({ puzzle: BG.normalize.normalizeDeck({ id: 'd', puzzles: [p] }).puzzles[0],
    variant: BG.normalize.normalizeDeck({ id: 'd', puzzles: [p] }).puzzles[0].variants[0] }), 3);
  const v = [0, 1, 2, 3].map((s) => viewAt(p, s));
  assert.deepEqual(v.map((x) => sung(x.notes)), [4, 8, 12, 12]);
  assert.deepEqual(v[0].notes, p.notes.slice(0, 5), 'the rest before the fourth note comes with it');
  assert.deepEqual(v[1].notes, p.notes.slice(0, 9));
  assert.deepEqual(v[2].notes, p.notes, 'the whole phrase, held last note and all');
  assert.deepEqual(v[3].notes, p.notes, 'the answer plays the phrase once more');
  assert.deepEqual(v.map((x) => x.listen), [0, 1, 2, undefined]);
  assert.deepEqual(v.map((x) => x.heard), [4, 8, 12, 12]);
  v.forEach((x) => { assert.equal(x.total, 12); assert.equal(x.bpm, 90); assert.equal(x.kind, 'hymn'); });
});

test('nothing on a listening screen gives the hymn away', () => {
  const p = hymn(2);
  [0, 1, 2].forEach((s) => {
    const v = viewAt(p, s);
    const text = JSON.stringify(v);
    assert.equal(v.answered, null);
    ['Hymn 2', '102', 'First line of hymn', 'Composer'].forEach((secret) => {
      assert.ok(text.indexOf(secret) === -1, 'screen ' + s + ' carries "' + secret + '"');
    });
  });
});

test('the answer screen shows the title, the hymnal number and the first line', () => {
  const v = viewAt(hymn(3), 3);
  assert.deepEqual(v.answered, { answer: 'Hymn 3', ref: 'SDA Hymnal 103' });
  assert.equal(v.firstLine, 'First line of hymn 3');
  const bare = Object.assign(hymn(3), { number: undefined });
  assert.equal(viewAt(bare, 3).answered.ref, null, 'no number, no made-up one');
});

test('no hymn screen moves on by itself or counts down', () => {
  [0, 1, 2, 3].forEach((s) => {
    const v = viewAt(hymn(1), s);
    assert.ok(!v.autoAdvance, 'screen ' + s + ' moves on by itself');
    assert.ok(!v.countdown, 'screen ' + s + ' counts down');
  });
});

test('hymnNotes stops at the count-th sounding note, rests before it included', () => {
  const { hymnNotes } = BG.views;
  assert.deepEqual(hymnNotes([[null, 1], [60, 1], [null, 1], [62, 1]], 1), [[null, 1], [60, 1]]);
  assert.deepEqual(hymnNotes([[60, 1], [62, 1]], 4), [[60, 1], [62, 1]]);
  assert.deepEqual(hymnNotes([], 4), []);
});

test('melodyFor: a hymn screen plays its notes at its tempo, anything else nothing', () => {
  const v = viewAt(hymn(1), 1);
  assert.deepEqual(BG.boot.melodyFor(v), { notes: v.notes, bpm: 90 });
  assert.equal(BG.boot.melodyFor({ kind: 'text', notes: [[60, 1]] }), null);
  assert.equal(BG.boot.melodyFor(Object.assign({}, v, { notes: [] })), null);
  assert.equal(BG.boot.melodyFor(null), null);
});

// ---- keys, legend, Game Master, validator ----------------------------------

test('P plays again; Cmd+P and Ctrl+P stay the browser\'s print', () => {
  const { actionFor, actionForEvent } = BG.controls;
  assert.equal(actionFor('p'), 'replay');
  assert.equal(actionFor('P'), 'replay');
  assert.equal(actionForEvent({ key: 'p' }), 'replay');
  assert.equal(actionForEvent({ key: 'p', metaKey: true }), null);
  assert.equal(actionForEvent({ key: 'p', ctrlKey: true }), null);
  assert.equal(actionForEvent({ key: 'p', altKey: true }), null);
});

test('the legend names P only in a game that plays tunes', () => {
  const { legendItems } = BG.boot;
  const has = (items) => items.some((p) => p[0] === 'P' && p[1] === 'play again');
  assert.ok(has(legendItems(0, false, null, true)));
  assert.ok(!has(legendItems(0, false, null, false)));
  assert.ok(!has(legendItems(2, true, null)));
});

test('the Game Master sees the number, the first line and whose tune it is', () => {
  const r = BG.gm.rows(hymnDeck(1))[0];
  assert.equal(r.answer, 'Hymn 1');
  assert.equal(r.working, 'SDA Hymnal 101 · “First line of hymn 1” · Tune: Composer 1, 1850');
});

test('the validator turns away a hymn the room could not play', () => {
  const errs = (change) => {
    const d = hymnDeck(1);
    change(d.puzzles[0]);
    return BG.validate.validate(d).errors.join(' | ');
  };
  assert.equal(errs(() => {}), '');
  assert.match(errs((p) => { p.notes = p.notes.slice(0, 10); }), /at least 10 notes, has 9/);
  assert.equal(errs((p) => { p.notes = p.notes.slice(0, 11); }), "", "ten sung notes are enough");
  assert.match(errs((p) => { p.notes[1] = [61.5, 1]; }), /MIDI 36-96/);
  assert.match(errs((p) => { p.notes[1] = [30, 1]; }), /MIDI 36-96/);
  assert.match(errs((p) => { p.notes[1] = [60, 0]; }), /beats > 0/);
  assert.match(errs((p) => { p.bpm = 400; }), /bpm/);
  assert.match(errs((p) => { delete p.bpm; }), /bpm/);
  assert.match(errs((p) => { p.number = 700; }), /number must be 1-695/);
  assert.match(errs((p) => { delete p.firstLine; }), /first line/);
  assert.equal(errs((p) => { delete p.number; }), '', 'a hymn with no number is fine');
});

// ---- played through boot.js ------------------------------------------------

// A melody player that only remembers what it was told: 'stop', or the number
// of sung notes it was asked to play.
function fakeMelody() {
  const log = [];
  return { log, play(notes, bpm) { log.push(sung(notes) + '@' + bpm); return true; },
           stop() { log.push('stop'); } };
}
async function withMelody(melody, fn) {
  const saved = BG.melody;
  if (melody) { BG.melody = melody; } else { delete BG.melody; }
  try { await fn(); } finally { if (saved) { BG.melody = saved; } else { delete BG.melody; } }
}
// The log since the last look.
const since = (log) => { const out = log.slice(); log.length = 0; return out; };

test('each screen stops the last tune and plays its own; P plays it again', async () => {
  const m = fakeMelody();
  await withMelody(m, () => page(hymnDeck(2), async ({ press }) => {
    press(' ');                                   // the start screen's Space
    await flush();
    assert.deepEqual(since(m.log).slice(-2), ['stop', '4@90'], 'the first screen plays four notes');
    press(' ');
    assert.deepEqual(since(m.log), ['stop', '8@90']);
    press('p');
    assert.deepEqual(since(m.log), ['8@90'], 'P plays the same eight again');
    press('ArrowLeft');
    assert.deepEqual(since(m.log), ['stop', '4@90'], 'back is back to four');
    press(' ');
    press(' ');
    assert.deepEqual(since(m.log), ['stop', '8@90', 'stop', '12@90']);
    press(' ');
    assert.deepEqual(since(m.log), ['stop', '12@90'], 'the answer plays the phrase once more');
    press('P');
    assert.deepEqual(since(m.log), ['12@90']);
    press(' ');
    assert.deepEqual(since(m.log), ['stop', '4@90'], 'the next hymn starts at four notes');
  }));
});

test('leaving for the start screen stops the tune, and P there plays nothing', async () => {
  const m = fakeMelody();
  await withMelody(m, () => page(hymnDeck(2), async ({ press, host }) => {
    press(' ');
    await flush();
    since(m.log);
    press('s');
    await flush();
    assert.ok(host.querySelector('.startcard'));
    assert.deepEqual(since(m.log), ['stop']);
    press('p');
    await flush();
    assert.deepEqual(m.log, [], 'P on the start screen played the old game');
  }));
});

test('R, O and Home stop the tune and play the new first screen', async () => {
  const m = fakeMelody();
  await withMelody(m, () => page(hymnDeck(3), async ({ press }) => {
    press(' ');
    await flush();
    press(' ');
    since(m.log);
    for (const k of ['r', 'o', 'Home']) {
      press(k);
      await flush();                              // a new round is drawn after a promise
      assert.deepEqual(since(m.log).slice(-2), ['stop', '4@90'], k + ' left the old tune playing');
    }
  }));
});

test('the round-done card stops the tune and P there plays nothing', async () => {
  const m = fakeMelody();
  await withMelody(m, () => page(hymnDeck(1), async ({ press, host }) => {
    press(' ');
    await flush();
    for (let i = 0; i < 3; i += 1) { press(' '); }  // to the answer
    since(m.log);
    press(' ');                                     // past the last screen
    await flush();
    assert.ok(host.querySelector('.done'), 'the done card is up');
    assert.deepEqual(since(m.log), ['stop']);
    press('p');
    assert.deepEqual(m.log, []);
  }));
});

test('a game without hymns never plays and P does nothing; no P in its legend', async () => {
  const m = fakeMelody();
  const text = {
    id: 'test-text', title: 'Text test', languages: ['en'], shuffle: false,
    puzzles: [{ id: 'tx-01', answer: 'One', type: 'text', prompt: 'Say one' },
              { id: 'tx-02', answer: 'Two', type: 'text', prompt: 'Say two' }],
  };
  await withMelody(m, () => page(text, async ({ press, doc }) => {
    press(' ');
    await flush();
    press('p');
    press(' ');
    press('p');
    assert.ok(m.log.every((x) => x === 'stop'), 'played ' + JSON.stringify(m.log));
    const legend = doc.body.querySelectorAll('.legend')[0];
    assert.ok(legend && legend.textContent.indexOf('play again') === -1);
  }));
  await withMelody(fakeMelody(), () => page(hymnDeck(1), async ({ press, doc }) => {
    press(' ');
    await flush();
    assert.ok(doc.body.querySelectorAll('.legend')[0].textContent.indexOf('play again') !== -1);
  }));
});

test('a hymn game with no melody player still runs, silently', async () => {
  await withMelody(null, () => page(hymnDeck(1), async ({ press, renders }) => {
    press(' ');
    await flush();
    press('p');
    press(' ');
    press('p');
    assert.equal(renders[renders.length - 1].view.listen, 1);
  }));
});
