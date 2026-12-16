'use strict';
// Zoom In. A famous painting of a Bible story, shown at 8x on one detail, then
// 4x, 2x and whole, then the answer. What is checked here:
//   - every painting is public domain, its author and licence as Commons gave
//     them (tools/zoom-in-credits.json, written by tools/fetch-art.js), with a
//     row in the Zoom In section of CREDITS.md, found by its heading;
//   - every story is shown by a verse of its passage, fetched
//     (tools/zoom-in-source.json, by tools/fetch-picture-verses.js);
//   - the deck is exactly what tools/make-zoom-in.js writes;
//   - the levels, their worth, and the team key that awards it once.
// Every painting was also LOOKED AT before it was kept; a test cannot do that.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

require('../core/normalize.js');
require('../core/variants.js');
require('../core/order.js');
require('../core/machine.js');
require('../core/views.js');
require('../core/images.js');
require('../core/sound.js');
require('../core/boot.js');
require('../tools/validate.js');
const BG = globalThis.BibleGames;

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const art = JSON.parse(read('tools', 'zoom-in-art.json'));
const credits = JSON.parse(read('tools', 'zoom-in-credits.json'));
const source = JSON.parse(read('tools', 'zoom-in-source.json'));
const make = require('../tools/make-zoom-in.js');

function deck() {
  const g = {};
  g.window = g;
  new Function('window', read('games', 'zoom-in', 'deck.js'))(g);
  return g.DECK;
}
const pictures = () => deck().puzzles;
const workOf = (id) => art.works.filter((w) => w.id === id)[0];
const creditOf = (file) => credits.files.filter((c) => c.file === file)[0];
const plain = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// The width and height of a JPEG, from its start-of-frame marker.
function jpegSize(buf) {
  assert.equal(buf.readUInt16BE(0), 0xFFD8, 'not a JPEG');
  let i = 2;
  while (i < buf.length) {
    const marker = buf.readUInt16BE(i);
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xFFC0 && marker <= 0xFFCF && [0xFFC4, 0xFFC8, 0xFFCC].indexOf(marker) === -1) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error('no frame marker');
}

// ---- The paintings ----

test('every painting is on disk, from an original of at least 1000 px, never enlarged, about 500 KB', () => {
  const dir = path.join(ROOT, 'games', 'zoom-in', 'images');
  const files = fs.readdirSync(dir).filter((f) => !f.startsWith('.')).sort();
  assert.deepEqual(files, art.works.map((w) => w.file).sort(), 'a file with no picture, or a picture with no card');
  files.forEach((f) => {
    const buf = fs.readFileSync(path.join(dir, f));
    const size = jpegSize(buf);
    const long = Math.max(size.width, size.height);
    // The ORIGINAL's size, as Commons gave it: a small original blown up to
    // 1600 px would pass a test of the file and still be mush at 8x.
    const original = creditOf(f).original.split('x').map(Number);
    const originalLong = Math.max(original[0], original[1]);
    assert.ok(originalLong >= 1000, f + ' comes from a ' + creditOf(f).original + ' original, too small to zoom 8x');
    // Bounded to 1600 px, never bigger than the original, and still enough
    // for 8x (a copy may be Commons' 1280 px thumbnail of a bigger original).
    const most = Math.min(1600, originalLong);
    assert.ok(long <= most + 1, f + ' is ' + size.width + 'x' + size.height + ', bigger than '
      + most + ' px: enlarged from a ' + creditOf(f).original + ' original');
    assert.ok(long >= 1000, f + ' is ' + size.width + 'x' + size.height + ', too small to zoom 8x');
    assert.ok(buf.length <= 520 * 1024, f + ' is ' + Math.round(buf.length / 1024) + ' KB');
  });
});

const TITLE_TYPO = { 'shepherds-and-angel.jpg': 'The Sheperds and the angel' };
test('every painting is public domain, its maker, title and date as Commons gives them', () => {
  assert.equal(credits.files.length, art.works.length);
  art.works.forEach((w) => {
    const c = creditOf(w.file);
    assert.ok(c, w.file + ' has no credit record - run node tools/fetch-art.js');
    assert.equal(c.commons, w.commons);
    assert.match(c.licence, /^public domain$|^pd|^cc0/i, w.file + ': ' + c.licence);
    assert.match(c.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    // What the projector and the Game Master say is what Commons says.
    assert.ok(plain(c.author).includes(plain(w.work.artist)), w.file + ': "' + w.work.artist
      + '" is not in the author Commons gives, "' + c.author + '"');
    // The title too - but for one painting whose Commons title misspells it.
    if (!TITLE_TYPO[w.file]) {
      assert.ok(plain(c.title).includes(plain(w.work.title)), w.file + ': "' + w.work.title
        + '" is not the title Commons gives, "' + c.title + '"');
    } else {
      assert.equal(c.title, TITLE_TYPO[w.file]);
    }
    assert.ok(String(w.work.year).split('\u2013').every((y) => String(c.date).includes(y)),
      w.file + ': ' + w.work.year + ' is not in the date Commons gives, "' + c.date + '"');
  });
});

// Found by its heading, up to the next section or the end: another game may
// add its own section after this one.
test('CREDITS.md has a Zoom In section, a row for every painting and no other', () => {
  const text = read('CREDITS.md');
  const at = text.indexOf('\n## Zoom In\n');
  assert.ok(at !== -1, 'no Zoom In section');
  const end = text.indexOf('\n## ', at + 1);
  const section = text.slice(at, end === -1 ? text.length : end);
  const rows = section.split('\n').filter((l) => /^\| `[^`]+\.jpg` \|/.test(l));
  assert.equal(rows.length, art.works.length, 'a row for a painting the game does not use');
  art.works.forEach((w) => {
    const c = creditOf(w.file);
    const row = section.split('\n').filter((l) => l.startsWith('| `' + w.file + '` |'))[0];
    assert.ok(row, w.file + ' has no row');
    assert.ok(row.includes(c.page), w.file + ': the row does not link its Commons page');
    assert.ok(row.endsWith('| ' + c.licence + ' |'), w.file + ': ' + row);
  });
});

// The 8x, 4x and 2x frames show a part of the picture around its focus. An
// engraving is signed in its bottom corners, so the zoomed frames stay out of
// the bottom 5% of every picture, and out of the outer 2% at the sides.
test('every zoomed frame lies inside the picture, clear of its signed bottom edge', () => {
  art.works.forEach((w) => {
    const [fx, fy] = w.focus;
    [8, 4, 2].forEach((s) => {
      const box = { left: fx - fx / s, right: fx + (1 - fx) / s, top: fy - fy / s, bottom: fy + (1 - fy) / s };
      assert.ok(box.bottom <= 0.95, w.id + ' at ' + s + 'x reaches the bottom edge');
      assert.ok(box.left >= 0.02 || s === 2, w.id + ' at ' + s + 'x reaches the left edge');
      assert.ok(box.right <= 0.98 || s === 2, w.id + ' at ' + s + 'x reaches the right edge');
    });
  });
});

// ---- The deck ----

test('the deck is valid, and is exactly what tools/make-zoom-in.js writes', () => {
  const errors = BG.validate.validate(deck()).errors;
  assert.deepEqual(errors, []);
  assert.equal(read('games', 'zoom-in', 'deck.js'), make.render(make.build()));
  const d = deck();
  assert.equal(d.id, 'zoom-in');
  assert.equal(d.idPrefix, 'zi');
  assert.deepEqual(d.languages, ['en']);
});

test('about thirty pictures, every one a different story, of every difficulty', () => {
  const ps = pictures();
  assert.ok(ps.length >= 26 && ps.length <= 36, ps.length + ' pictures');
  assert.equal(new Set(ps.map((p) => p.answer)).size, ps.length, 'two pictures of one story');
  assert.equal(new Set(ps.map((p) => p.img)).size, ps.length);
  ps.forEach((p) => assert.match(p.id, /^zi-\d\d$/));
  [1, 2, 3].forEach((d) => assert.ok(ps.filter((p) => p.difficulty === d).length >= 5, 'difficulty ' + d));
  // Both testaments, so the room is not guessing from which half it is in.
  assert.ok(art.works.filter((w) => w.book <= 39).length >= 10);
  assert.ok(art.works.filter((w) => w.book >= 40).length >= 10);
});

// ---- The stories, against the fetched text ----

const verse = (t, b, c, v) => source.verses.filter((x) => x.t === t && x.b === b && x.c === c && x.v === v)[0];
const flat = (s) => String(s).toLowerCase().replace(/[‘’]/g, "'").replace(/[–—]/g, '-');
const has = (text, needle) => new RegExp('(^|[^a-z])' + flat(needle).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .test(flat(text));
const inside = (w, at) => (at[0] > w.from[0] || (at[0] === w.from[0] && at[1] >= w.from[1]))
  && (at[0] < w.to[0] || (at[0] === w.to[0] && at[1] <= w.to[1]));

test('every story is shown by a verse inside its passage, word for word', () => {
  let checked = 0;
  art.works.forEach((w) => {
    assert.ok(w.proofs && w.proofs.length, w.id + ' has no proof');
    w.proofs.forEach((p) => {
      const v = verse(p.t || 'kjv', w.book, p.at[0], p.at[1]);
      assert.ok(v, w.id + ': ' + p.at + ' was not fetched');
      assert.ok(inside(w, p.at), w.id + ': ' + p.at + ' is outside its passage');
      p.needles.forEach((n) => {
        assert.ok(has(v.text, n), w.id + ': "' + n + '" is not in ' + v.book + ' ' + p.at.join(':'));
        checked += 1;
      });
    });
  });
  assert.ok(checked >= 60, checked + ' needles');
});

test('the fetched source is exactly the verses cited, each with the address it came from', () => {
  const cited = [];
  art.works.forEach((w) => w.proofs.forEach((p) => {
    const k = (p.t || 'kjv') + ':' + w.book + ':' + p.at[0] + ':' + p.at[1];
    if (cited.indexOf(k) === -1) { cited.push(k); }
  }));
  assert.deepEqual(source.verses.map((v) => v.t + ':' + v.b + ':' + v.c + ':' + v.v), cited);
  source.verses.forEach((v) => {
    assert.equal(v.url, 'https://api.getbible.net/v2/' + v.t + '/' + v.b + '/' + v.c + '.json');
  });
});

// ---- The screens ----

const item = (id) => {
  const d = BG.normalize.normalizeDeck(deck());
  const p = d.puzzles.filter((x) => x.id === id)[0];
  return { puzzle: p, variant: p.variants[0] };
};

test('five screens: 8x, 4x, 2x, the whole picture, then the answer - worth 4, 3, 2, 1, 1', () => {
  const id = art.works[0].id;
  const it = item(id);
  assert.equal(BG.views.stagesForItem(it), 4);
  const views = [0, 1, 2, 3, 4].map((s) => BG.views.viewForItem(it, s));
  assert.deepEqual(views.map((v) => v.kind), ['zoom', 'zoom', 'zoom', 'zoom', 'zoom']);
  assert.deepEqual(views.map((v) => v.zoom), [8, 4, 2, 1, 1]);
  assert.deepEqual(views.map((v) => v.points), [4, 3, 2, 1, 1]);
  assert.deepEqual(views.map((v) => !!v.answered), [false, false, false, false, true]);
  views.forEach((v) => {
    assert.deepEqual(v.focus, workOf(id).focus);
    assert.equal(v.img, workOf(id).file);
  });
  assert.equal(views[4].answered.answer, workOf(id).answer);
  assert.equal(views[4].answered.ref, pictures()[0].ref);
});

// ---- The team keys ----

const B = () => BG.boot.boards;
const T = () => BG.boot.teams;
const NIGHT0 = () => T().setCount(T().fresh(Date.UTC(2026, 11, 10, 19)), 3);

test('a team key gives what the level on screen is worth, once per picture, tagged with its id', () => {
  const it = item('zi-01');
  [[0, 4], [1, 3], [2, 2], [3, 1], [4, 1]].forEach(([stage, worth]) => {
    const view = BG.views.viewForItem(it, stage);
    const once = B().teamAward(NIGHT0(), 1, view, {});
    assert.deepEqual(once.night.scores.slice(0, 3), [0, worth, 0], 'stage ' + stage);
    assert.deepEqual(once.night.log, [{ team: 1, points: worth, tag: 'zi-01' }]);
    assert.deepEqual(once.states, { 'zi-01': { awarded: true, given: worth, furthest: 0 } });
    // Pressed again, by the same team or another: nothing more.
    const twice = B().teamAward(once.night, 2, view, once.states);
    assert.deepEqual(twice.night.scores.slice(0, 3), [0, worth, 0]);
  });
  // Another picture is still open.
  const first = B().teamAward(NIGHT0(), 0, BG.views.viewForItem(it, 0), {});
  const other = B().teamAward(first.night, 0, BG.views.viewForItem(item('zi-02'), 2), first.states);
  assert.deepEqual(other.night.scores.slice(0, 3), [6, 0, 0]);
});

test('Backspace takes the points back and opens that picture again', () => {
  const view = BG.views.viewForItem(item('zi-03'), 1);
  const given = B().teamAward(NIGHT0(), 2, view, {});
  const undone = B().undo(given.night, given.states);
  assert.deepEqual(undone.night.scores.slice(0, 3), [0, 0, 0]);
  assert.equal(undone.states['zi-03'].awarded, false);
  assert.equal(given.states['zi-03'].awarded, true, 'the states it was given are untouched');
  const again = B().teamAward(undone.night, 0, BG.views.viewForItem(item('zi-03'), 3), undone.states);
  assert.deepEqual(again.night.scores.slice(0, 3), [1, 0, 0]);
});

test('the other games score exactly as before', () => {
  // A board still gives its revealed total; anything else still gives 1, untagged.
  const board = { kind: 'board', id: 'ta-01', slots: [{ points: 30 }, { points: 20 }] };
  const states = { 'ta-01': B().reveal(B().fresh(2), 0) };
  const b = B().teamAward(NIGHT0(), 0, board, states);
  assert.deepEqual(b.night.scores.slice(0, 3), [30, 0, 0]);
  const undone = B().undo(b.night, b.states);
  assert.equal(undone.states['ta-01'].awarded, false);
  assert.deepEqual(undone.states['ta-01'].revealed, [true, false]);
  const p = B().teamAward(NIGHT0(), 2, { kind: 'emoji', id: 'es-001' }, {});
  assert.deepEqual(p.night.log, [{ team: 2, points: 1, tag: null }]);
  assert.ok(BG.boot.zooms.has(BG.normalize.normalizeDeck(deck())));
  assert.ok(!BG.boot.zooms.has({ puzzles: [{ variants: [{ type: 'board' }] }] }));
});

// ---- The validator ----

test('the validator turns away a picture with no focus, no maker or no passage', () => {
  const good = deck().puzzles[0];
  const v = (change) => BG.validate.validate(Object.assign({}, deck(), { sessionSize: 1,
    puzzles: [Object.assign({}, good, change)] })).errors;
  assert.deepEqual(v({}), []);
  assert.match(v({ img: undefined }).join(), /needs its img/);
  assert.match(v({ focus: undefined }).join(), /needs focus/);
  assert.match(v({ focus: [0.5, 1.2] }).join(), /needs focus/);
  assert.match(v({ focus: [0.5] }).join(), /needs focus/);
  assert.match(v({ work: { title: 'x' } }).join(), /needs work/);
  assert.match(v({ ref: undefined }).join(), /needs a ref/);
});

// ---- The projector ----

function fakeDom() {
  const make2 = (tag) => ({
    tagName: tag, className: '', textContent: '', children: [], style: {}, offsetWidth: 0,
    appendChild(c) { this.children.push(c); return c; },
    set innerHTML(v) { this.children = []; this.textContent = ''; },
  });
  globalThis.document = { createElement: make2, createElementNS: make2 };
  return make2('div');
}
const all = (n) => [n].concat(...n.children.map(all));
const texts = (n) => all(n).map((x) => x.textContent).join('|');
const byClass = (n, c) => all(n).filter((x) => (' ' + x.className + ' ').includes(' ' + c + ' '));

function paintOn(host, view) {
  require('../core/paint.js');
  globalThis.document = globalThis.document || {};
  BG.paint.render(host, view, (n) => 'images/' + n, { position: 1, total: 10, round: 1, stage: 0, stages: 5 });
}

test('the projector zooms one picture about its focus, and glides from level to level', () => {
  const host = fakeDom();
  const it = item('zi-01');
  const w = workOf('zi-01');
  paintOn(host, BG.views.viewForItem(it, 0));
  const img = byClass(host, 'zi-img')[0];
  assert.equal(img.src, 'images/' + w.file);
  assert.equal(img.style.transform, 'scale(8)');
  assert.equal(img.style.transformOrigin, (w.focus[0] * 100) + '% ' + (w.focus[1] * 100) + '%');
  assert.match(texts(host), /8×/);
  assert.match(texts(host), /4 points/);
  assert.ok(!texts(host).includes(w.answer), 'the answer is on screen early');
  // Next level: the SAME image, so the browser glides instead of reloading.
  paintOn(host, BG.views.viewForItem(it, 1));
  assert.equal(byClass(host, 'zi-img')[0], img);
  assert.equal(img.style.transform, 'scale(4)');
  assert.match(texts(host), /3 points/);
  // The answer: the whole picture with the story and its passage under it.
  paintOn(host, BG.views.viewForItem(it, 4));
  assert.equal(img.style.transform, 'scale(1)');
  assert.ok(texts(host).includes(w.answer));
  assert.ok(texts(host).includes(pictures()[0].ref));
  assert.equal(byClass(host, 'zi-level').length, 0);
  // Another picture starts at its own level, with no glide from the last.
  paintOn(host, BG.views.viewForItem(item('zi-02'), 0));
  const next = byClass(host, 'zi-img')[0];
  assert.notEqual(next, img);
  assert.equal(next.style.transform, 'scale(8)');
  delete globalThis.document;
});

const Z = () => BG.boot.zooms;

test('what a team key would award now: the level on screen, never more than the furthest shown', () => {
  const it = item('zi-01');
  // Fresh, stage by stage: 4, 3, 2, 1, and 1 at the answer.
  assert.deepEqual([0, 1, 2, 3, 4].map((s) => Z().onScreen(it, s, {}).points), [4, 3, 2, 1, 1]);
  assert.deepEqual([0, 1, 2, 3, 4].map((s) => Z().onScreen(it, s, {}).zoom), [8, 4, 2, 1, 1]);
  // Once 2x has been shown, stepping back to 8x is worth 2, not 4.
  let states = {};
  [0, 1, 2].forEach((s) => {
    const v = BG.views.viewForItem(it, s);
    states = Object.assign({}, states, { [v.id]: Z().seen(states[v.id], v) });
  });
  assert.equal(Z().onScreen(it, 0, states).points, 2);
  assert.equal(Z().onScreen(it, 0, states).zoom, 8, 'the picture is still drawn at 8x');
  assert.equal(Z().onScreen(it, 3, states).points, 1);
  // Not a picture: nothing.
  assert.equal(Z().onScreen({ puzzle: { id: 'x', answer: 'A' }, variant: { type: 'text', prompt: 'P' } }, 0, {}), null);
});

test('after a picture is scored its label says what was given, whatever level is up', () => {
  const it = item('zi-01');
  let states = {};
  const at4 = Z().onScreen(it, 1, states);                       // 4x, worth 3
  states = Object.assign({}, states, { [at4.id]: Z().seen(states[at4.id], at4) });
  const done = B().teamAward(NIGHT0(), 0, at4, states);
  assert.deepEqual(done.night.scores.slice(0, 3), [3, 0, 0]);
  const host = fakeDom();
  [0, 2, 4].forEach((stage) => {
    paintOn(host, Z().onScreen(it, stage, done.states));
    if (stage < 4) {
      assert.match(texts(host), /3 points given/, 'stage ' + stage);
      assert.ok(!/[124] points/.test(texts(host)), 'stage ' + stage + ': ' + texts(host));
    }
  });
  // Backspace: open again, and the label is the worth once more.
  const undone = B().undo(done.night, done.states);
  paintOn(host, Z().onScreen(it, 2, undone.states));
  assert.match(texts(host), /2 points/);
  assert.ok(!/given/.test(texts(host)));
  delete globalThis.document;
});

// A DOM that writes down every change to an image's transform and every time
// its layout is read, in order, so the glide itself can be checked.
function loggingDom(log) {
  const make2 = (tag) => {
    const node = {
      tagName: tag, className: '', textContent: '', children: [],
      appendChild(c) { this.children.push(c); return c; },
      set innerHTML(v) { this.children = []; this.textContent = ''; },
      get offsetWidth() { if (this.className === 'zi-img') { log.push('read'); } return 0; },
    };
    const style = {};
    node.style = {
      set transform(v) { if (node.className === 'zi-img') { log.push(v); } style.transform = v; },
      get transform() { return style.transform; },
      transformOrigin: '',
    };
    return node;
  };
  globalThis.document = { createElement: make2, createElementNS: make2 };
  return make2('div');
}

test('the projector glides: the old scale, a layout read, then the new scale', () => {
  const log = [];
  const host = loggingDom(log);
  const it = item('zi-01');
  paintOn(host, BG.views.viewForItem(it, 0));
  assert.deepEqual(log, ['scale(8)'], 'a new picture starts at its own level, no glide');
  log.length = 0;
  paintOn(host, BG.views.viewForItem(it, 1));
  assert.deepEqual(log, ['scale(8)', 'read', 'scale(4)']);
  log.length = 0;
  paintOn(host, BG.views.viewForItem(it, 1));
  assert.deepEqual(log, ['scale(4)'], 'the same level again does not move');
  log.length = 0;
  paintOn(host, BG.views.viewForItem(item('zi-02'), 0));
  assert.deepEqual(log, ['scale(8)']);
  delete globalThis.document;
});

// ---- The Game Master and the front page ----

test('the Game Master sees the story, the passage, the painting and its maker', () => {
  require('../core/gm.js');
  const rows = BG.gm.rows(deck());
  assert.equal(rows.length, pictures().length);
  const w = workOf('zi-01');
  const r = rows.filter((x) => x.id === 'zi-01')[0];
  assert.equal(r.answer, w.answer);
  assert.equal(r.ref, pictures()[0].ref);
  assert.equal(r.working, w.work.title + ' — ' + w.work.artist + ', ' + w.work.year);
  assert.deepEqual(r.pictures, [[w.file]]);
});

test('the game is on the front page under Guess from the screen, and on the Game Master page', () => {
  globalThis.window = globalThis;
  delete require.cache[require.resolve('../games.js')];
  require('../games.js');
  const entry = globalThis.GAMES.filter((g) => g.href === 'games/zoom-in/index.html')[0];
  assert.ok(entry, 'not on the front page');
  assert.equal(entry.group, 'guess');
  assert.equal(entry.status, 'ready');
  assert.match(read('gm.html'), /games\/zoom-in\/deck\.js/);
  assert.match(read('gm.html'), /slug: 'zoom-in'/);
  const page = read('games', 'zoom-in', 'index.html');
  assert.match(page, /<meta charset="utf-8">/);
  assert.match(page, /<script src="deck\.js"><\/script>/);
});
