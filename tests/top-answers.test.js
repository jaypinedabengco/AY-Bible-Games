'use strict';
// Top Answers' points are a designer's judgement and are never a survey; its
// Bible-fact boards are lists (the disciples, the plagues), and the one thing
// that must not be wrong is membership. Membership is checked against verses
// that were FETCHED and committed: tools/top-answers-members.json says which
// verse shows each answer, tools/top-answers-source.json is what the API gave
// (tools/fetch-top-answers.js), and these tests compare the two with the deck.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

require('../core/normalize.js');
require('../core/order.js');
require('../core/views.js');
require('../tools/validate.js');
const BG = globalThis.BibleGames;

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const members = JSON.parse(read('tools', 'top-answers-members.json'));
const source = JSON.parse(read('tools', 'top-answers-source.json'));

function deck() {
  const g = { window: {} };
  g.window = g;
  new Function('window', read('games', 'top-answers', 'deck.js'))(g);
  return g.DECK;
}
const boards = () => deck().puzzles;

test('the deck validates and is set up as a two-or-three-team game that does not wear out', () => {
  const d = deck();
  assert.deepEqual(BG.validate.validate(d).errors, []);
  assert.equal(d.id, 'top-answers');
  assert.equal(d.idPrefix, 'ta');
  assert.equal(d.teams, 'required');
  assert.equal(d.remembers, false);
  assert.equal(d.sessionSize, 6);
});

test('at least 25 boards, each of four to eight answers, every one a board', () => {
  assert.ok(boards().length >= 25, 'only ' + boards().length);
  const ids = boards().map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length);
  boards().forEach((b) => {
    assert.match(b.id, /^ta-\d{3}$/);
    assert.equal(b.type, 'board', b.id);
    assert.ok(b.answers.length >= 4 && b.answers.length <= 8, b.id + ' has ' + b.answers.length);
    assert.ok(b.prompt.length <= 70, b.id + ' prompt is long');
    b.answers.forEach((a) => assert.ok(a.text.length <= 30, b.id + ': ' + a.text + ' is long'));
  });
});

test('each board is sorted by points, highest first, with whole positive points and no answer twice', () => {
  boards().forEach((b) => {
    b.answers.forEach((a, i) => {
      assert.ok(Number.isInteger(a.points) && a.points > 0, b.id + ' ' + a.text);
      if (i > 0) {
        assert.ok(a.points < b.answers[i - 1].points,
          b.id + ': ' + a.text + ' is not below ' + b.answers[i - 1].text);
      }
    });
    const texts = b.answers.map((a) => a.text.toLowerCase());
    assert.equal(new Set(texts).size, texts.length, b.id);
  });
});

test('nothing calls the points a survey or says anybody was asked', () => {
  const strings = [];
  (function walk(x) {
    if (typeof x === 'string') { strings.push(x); }
    else if (Array.isArray(x)) { x.forEach(walk); }
    else if (x && typeof x === 'object') { Object.keys(x).forEach((k) => walk(x[k])); }
  })(deck());
  assert.ok(strings.length > 100);
  const banned = /\b(survey|surveyed|survey says|polled|people said|we asked|of people|top answer according)\b/i;
  strings.forEach((s) => assert.doesNotMatch(s, banned, s));
  // The page a player reads says the same.
  assert.doesNotMatch(read('games', 'top-answers', 'index.html'), banned);
});

test('the life boards keep to what suits Filipino Adventist youth', () => {
  const banned = new RegExp('\\b(pork|bacon|ham|lechon|adobo|shrimp|prawn|crab|squid|shellfish|coffee|caffeine|'
    + 'cola|soda|beer|alcohol|liquor|cinema|movie|movies|film|magic|spell|lotto|gambl\\w*|bet|bets|betting|'
    + 'dating|date|boyfriend|girlfriend|romance|crush|rich|wealth\\w*|beauty|handsome|pretty|body|bodies|'
    + 'skin|weight|fat|thin)\\b', 'i');
  boards().filter((b) => !b.ref).forEach((b) => {
    [b.prompt, b.answer].concat(b.answers.map((a) => a.text))
      .forEach((s) => assert.doesNotMatch(s, banned, b.id + ': ' + s));
  });
});

test('there is a mix of Bible-fact boards and church-life boards', () => {
  const bible = boards().filter((b) => b.ref);
  assert.ok(bible.length >= 10, bible.length + ' Bible-fact boards');
  assert.ok(boards().length - bible.length >= 10);
});

// ---- Bible-fact boards: every answer a genuine member, against fetched text ----

const verseOf = (p) => source.verses.filter((v) => v.b === p.b && v.c === p.c && v.v === p.v)[0];
const textOf = (v) => (v.book + ' ' + v.text).toLowerCase();

test('a board carries a ref exactly when it is a Bible-fact board, and the ref is the one that was checked', () => {
  const withRef = boards().filter((b) => b.ref).map((b) => b.id);
  assert.deepEqual(withRef, members.boards.map((m) => m.id));
  members.boards.forEach((m) => {
    assert.equal(boards().filter((b) => b.id === m.id)[0].ref, m.ref, m.id);
  });
});

test('every answer on a Bible-fact board is in the checked list, and the list holds nothing the deck lacks', () => {
  members.boards.forEach((m) => {
    const b = boards().filter((x) => x.id === m.id)[0];
    assert.deepEqual(b.answers.map((a) => a.text).sort(), m.answers.map((a) => a.text).sort(), m.id);
  });
});

test('every answer is shown by the fetched verses it cites', () => {
  let proofs = 0;
  members.boards.forEach((m) => m.answers.forEach((a) => {
    assert.ok(a.proofs.length >= 1, m.id + ' ' + a.text + ' cites nothing');
    a.proofs.forEach((p) => {
      proofs += 1;
      const v = verseOf(p);
      assert.ok(v, m.id + ' ' + a.text + ': verse ' + p.b + ':' + p.c + ':' + p.v + ' was not fetched');
      assert.ok(p.needles.length >= 1);
      p.needles.forEach((n) => assert.ok(textOf(v).includes(n.toLowerCase()),
        m.id + ' ' + a.text + ': "' + n + '" is not in ' + v.book + ' ' + v.c + ':' + v.v + ' (' + v.text + ')'));
    });
  }));
  assert.ok(proofs >= 80, 'only ' + proofs + ' proofs');
});

test('a list that is a run of whole books keeps every answer inside that run of the Bible', () => {
  const ranged = members.boards.filter((m) => m.bookRange);
  assert.deepEqual(ranged.map((m) => m.id), ['ta-004', 'ta-008', 'ta-012']);
  ranged.forEach((m) => m.answers.forEach((a) => a.proofs.forEach((p) => {
    assert.ok(p.b >= m.bookRange[0] && p.b <= m.bookRange[1],
      m.id + ' ' + a.text + ' is book ' + p.b + ', outside ' + m.bookRange);
  })));
});

test('the fetched source is exactly the verses cited, each with the address it came from', () => {
  const cited = [];
  members.boards.forEach((m) => m.answers.forEach((a) => a.proofs.forEach((p) => {
    const k = p.b + ':' + p.c + ':' + p.v;
    if (cited.indexOf(k) === -1) { cited.push(k); }
  })));
  assert.deepEqual(source.verses.map((v) => v.b + ':' + v.c + ':' + v.v), cited);
  source.verses.forEach((v) => {
    assert.equal(v.url, 'https://api.getbible.net/v2/kjv/' + v.b + '/' + v.c + '.json');
    assert.ok(v.text.trim() && v.book.trim());
  });
});

test('the game is on the front page and the Game Master page', () => {
  assert.match(read('games.js'), /games\/top-answers\/index\.html/);
  assert.match(read('gm.html'), /games\/top-answers\/deck\.js/);
  assert.match(read('gm.html'), /slug: 'top-answers'/);
});

test('every Bible-fact board reads as plain points on the Game Master page', () => {
  require('../core/gm.js');
  const rows = BG.gm.rows(deck());
  assert.equal(rows.length, boards().length);
  const first = rows[0];
  assert.equal(first.ref, 'Matthew 10:2-4');
  assert.match(first.working, /^Peter 30 · Judas Iscariot 24 /);
});

// ---- Painting: a hidden answer is not in the page at all ----

// Just enough of a DOM for paint.render: elements with a class, text and
// children, flattened to every piece of text and every class that was drawn.
function fakeDom() {
  const make = () => ({
    className: '', textContent: '', children: [],
    appendChild(c) { this.children.push(c); return c; },
    set innerHTML(v) { this.children = []; this.textContent = ''; },
  });
  globalThis.document = { createElement: make, createElementNS: make };
  return make();
}
const everything = (n) => [n.textContent].concat(...n.children.map(everything));
const classes = (n) => [n.className].concat(...n.children.map(classes)).join(' ');

function paintBoard(view) {
  require('../core/paint.js');
  const host = fakeDom();
  BG.paint.render(host, view, null, { position: 1, total: 6, round: 1, stage: 0, stages: 1 });
  delete globalThis.document;
  return host;
}

test('a hidden answer is never put in the page, and a revealed one is, with its points', () => {
  require('../core/boot.js');
  const b = BG.normalize.normalizeDeck(deck()).puzzles[0];          // the disciples
  const item = { puzzle: b, variant: b.variants[0] };
  const view = BG.views.viewForItem(item, 0);
  let state = BG.boot.boards.reveal(BG.boot.boards.fresh(view.slots.length), 1);   // Judas Iscariot
  state = BG.boot.boards.strike(state);
  const host = paintBoard(BG.boot.boards.merge(view, state));
  const text = everything(host).join('|');
  assert.ok(text.includes('Judas Iscariot'), 'the revealed answer shows');
  assert.ok(text.includes('24'), 'and its points');
  ['Peter', 'Thomas', 'Philip', 'Andrew'].forEach((name) => {
    assert.ok(!text.includes(name), name + ' is in the page while hidden');
  });
  // (8, 6 and 4 points would collide with the slot numbers, which always show.)
  [30, 20, 14, 10].forEach((pts) => {
    assert.ok(!everything(host).includes(String(pts)), pts + ' points are in the page while hidden');
  });
  assert.ok(text.includes('Name one of the twelve disciples'));
  assert.ok(!classes(host).includes('ta-steal'), 'one strike is not three');
  assert.equal(classes(host).split('ta-strike struck').length - 1, 1);
});

test('three strikes show STEAL!, and the reveal-everything stage shows the whole board', () => {
  require('../core/boot.js');
  const b = BG.normalize.normalizeDeck(deck()).puzzles[0];
  const item = { puzzle: b, variant: b.variants[0] };
  let state = BG.boot.boards.fresh(8);
  for (let i = 0; i < 3; i += 1) { state = BG.boot.boards.strike(state); }
  const steal = everything(paintBoard(BG.boot.boards.merge(BG.views.viewForItem(item, 0), state)));
  assert.ok(steal.includes('STEAL!'));
  [1, 2].forEach((n) => {
    let s = BG.boot.boards.fresh(8);
    for (let i = 0; i < n; i += 1) { s = BG.boot.boards.strike(s); }
    const text = everything(paintBoard(BG.boot.boards.merge(BG.views.viewForItem(item, 0), s)));
    assert.ok(!text.includes('STEAL!'), 'STEAL! after only ' + n);
    assert.equal(text.filter((x) => x === 'X').length, n, n + ' strikes drawn as X marks');
  });
  assert.equal(steal.filter((x) => x === 'X').length, 3);
  const all = everything(paintBoard(BG.boot.boards.merge(
    BG.views.viewForItem(item, 1), BG.boot.boards.fresh(8)))).join('|');
  ['Peter', 'Judas Iscariot', 'Philip'].forEach((n) => assert.ok(all.includes(n), n));
});
