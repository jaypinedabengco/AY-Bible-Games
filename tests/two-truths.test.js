'use strict';
// Two Truths and a Lie. A Bible person and three statements; two are true, one
// is not. The engine half of this file runs the pure pieces - the view, the
// once-per-team scoring, the validator - and the deck half checks every
// statement against verses that were FETCHED and committed
// (tools/fetch-two-truths.js -> tools/two-truths-source.json).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

require('../core/normalize.js');
require('../core/order.js');
require('../core/views.js');
require('../core/boot.js');
require('../core/gm.js');
require('../tools/validate.js');
const BG = globalThis.BibleGames;
const { normalizePuzzle } = BG.normalize;
const { byType } = BG.views;

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');

// ---- The screen -------------------------------------------------------------

const CARD = () => normalizePuzzle({
  id: 'tt-901', answer: 'Aaron', difficulty: 1,
  variants: [{ type: 'truths', lie: 2, statements: [
    { text: 'He spoke for Moses', ref: 'Exodus 4:16' },
    { text: 'His sister was Deborah', ref: 'Exodus 15:20', fix: 'His sister was Miriam' },
    { text: 'His rod budded', ref: 'Numbers 17:8' },
  ] }],
});

test('three screens: the statements, the vote under a fifteen-second clock, the reveal', () => {
  const p = CARD();
  const v = p.variants[0];
  assert.equal(byType.truths.stages(v, p), 2);
  const read0 = byType.truths.view(p, v, 0);
  assert.equal(read0.kind, 'truths');
  assert.equal(read0.id, 'tt-901');
  assert.equal(read0.person, 'Aaron');
  assert.deepEqual(read0.statements.map((s) => s.number), [1, 2, 3]);
  assert.deepEqual(read0.statements.map((s) => s.text),
    ['He spoke for Moses', 'His sister was Deborah', 'His rod budded']);
  assert.equal(read0.countdown, undefined, 'nobody votes before they have read');
  assert.equal(read0.vote, undefined);
  const vote = byType.truths.view(p, v, 1);
  assert.equal(vote.vote, true);
  assert.equal(vote.countdown, 15);
  assert.equal(vote.advanceAtZero, undefined, 'the driver reveals when the room has voted');
  assert.equal(vote.autoAdvance, undefined);
  assert.equal(vote.statements.length, 3, 'the statements stay up while the room votes');
  const reveal = byType.truths.view(p, v, 2);
  assert.equal(reveal.countdown, undefined);
  assert.deepEqual(reveal.statements.map((s) => s.lie), [false, true, false]);
  assert.deepEqual(reveal.statements.map((s) => s.ref), ['Exodus 4:16', 'Exodus 15:20', 'Numbers 17:8']);
  assert.deepEqual(reveal.statements.map((s) => s.fix), [undefined, 'His sister was Miriam', undefined],
    'the lie shows what is true instead');
  assert.equal(reveal.answered, null, 'the statements are the answer; nothing is printed twice');
});

test('which statement is the lie, and every reference, are not in the view before the reveal', () => {
  const p = CARD();
  [0, 1].forEach((stage) => {
    const view = byType.truths.view(p, p.variants[0], stage);
    view.statements.forEach((s) => {
      assert.deepEqual(Object.keys(s).sort(), ['number', 'text'], 'stage ' + stage);
    });
    const json = JSON.stringify(view);
    assert.doesNotMatch(json, /Exodus|Numbers|Miriam|"lie"/, 'stage ' + stage + ': ' + json);
  });
});

test('every card says a team may score only once on it', () => {
  const p = CARD();
  [0, 1, 2].forEach((s) => assert.equal(byType.truths.view(p, p.variants[0], s).oncePerTeam, true));
});

// ---- Scoring: each team once per card ---------------------------------------

const B = () => BG.boot.boards;
const NIGHT0 = () => BG.boot.teams.setCount(BG.boot.teams.fresh(0), 3);
const TT = (id) => ({ kind: 'truths', id: id, oncePerTeam: true });

test('a team key on a card gives that team one point, once; another team can still score', () => {
  const states = {};
  const a = B().teamAward(NIGHT0(), 0, TT('tt-001'), states);
  assert.deepEqual(a.night.scores, [1, 0, 0, 0, 0]);
  assert.deepEqual(a.night.log, [{ team: 0, points: 1, tag: 'tt-001' }]);
  assert.equal(a.states, states, 'no board state is touched');
  const again = B().teamAward(a.night, 0, TT('tt-001'), a.states);
  assert.deepEqual(again.night.scores, [1, 0, 0, 0, 0], 'a second press for the same team does nothing');
  assert.equal(again.night.log.length, 1);
  const c = B().teamAward(again.night, 2, TT('tt-001'), again.states);
  assert.deepEqual(c.night.scores, [1, 0, 1, 0, 0], 'every team that was right scores');
  const next = B().teamAward(c.night, 0, TT('tt-002'), c.states);
  assert.deepEqual(next.night.scores, [2, 0, 1, 0, 0], 'the next card is a fresh chance');
});

test('Backspace takes the last point back and lets that team be scored on the card again', () => {
  let n = B().teamAward(NIGHT0(), 1, TT('tt-001'), {}).night;
  n = B().teamAward(n, 0, TT('tt-001'), {}).night;
  const u = B().undo(n, {});
  assert.deepEqual(u.undone, { team: 0, points: 1, tag: 'tt-001' });
  assert.deepEqual(u.night.scores, [0, 1, 0, 0, 0]);
  const back = B().teamAward(u.night, 0, TT('tt-001'), u.states);
  assert.deepEqual(back.night.scores, [1, 1, 0, 0, 0], 'the undone team can be given its point again');
  const still = B().teamAward(back.night, 1, TT('tt-001'), back.states);
  assert.deepEqual(still.night.scores, [1, 1, 0, 0, 0], 'team B was not undone and still has its one');
});

test('a plain team game still gives a point on every press, untagged', () => {
  let n = NIGHT0();
  n = B().teamAward(n, 0, { kind: 'charades', id: 'rc-001' }, {}).night;
  n = B().teamAward(n, 0, { kind: 'charades', id: 'rc-001' }, {}).night;
  assert.deepEqual(n.scores, [2, 0, 0, 0, 0]);
  assert.deepEqual(n.log.map((e) => e.tag), [null, null]);
});

test('points given elsewhere on the night, or a plain point, do not block a card', () => {
  let n = BG.boot.teams.award(NIGHT0(), 0, 1, null);
  n = BG.boot.teams.award(n, 0, 40, 'ta-001');
  const a = B().teamAward(n, 0, TT('tt-001'), {});
  assert.deepEqual(a.night.scores, [42, 0, 0, 0, 0]);
});

// ---- The validator ----------------------------------------------------------

function deckOf(puzzles) {
  return { id: 'x', title: 'x', puzzles: puzzles };
}
function card(id, lie, extra) {
  return Object.assign({ id: id, answer: 'Person ' + id, difficulty: 1,
    variants: [{ type: 'truths', lie: lie, statements: [
      { text: 'One', ref: 'John 1:1' }, { text: 'Two', ref: 'John 1:2' }, { text: 'Three', ref: 'John 1:3' }] }] }, extra);
}
const errorsOf = (d) => BG.validate.validate(d).errors;

test('the validator wants three statements, each with its reference, and a lie numbered 1 to 3', () => {
  assert.deepEqual(errorsOf(deckOf([card('tt-1', 1)])), []);
  assert.match(errorsOf(deckOf([card('tt-1', 4)])).join('\n'), /lie must be 1, 2 or 3/);
  assert.match(errorsOf(deckOf([card('tt-1', 0)])).join('\n'), /lie must be 1, 2 or 3/);
  const two = card('tt-1', 1);
  two.variants[0].statements.pop();
  assert.match(errorsOf(deckOf([two])).join('\n'), /exactly three statements/);
  const noRef = card('tt-1', 1);
  noRef.variants[0].statements[2] = { text: 'Three' };
  assert.match(errorsOf(deckOf([noRef])).join('\n'), /statement 3 needs its text and its ref/);
  const blank = card('tt-1', 1);
  blank.variants[0].statements[0] = { text: ' ', ref: 'John 1:1' };
  assert.match(errorsOf(deckOf([blank])).join('\n'), /statement 1 needs its text and its ref/);
});

test('the validator keeps the lie from sitting in one place too often', () => {
  const at = (positions) => deckOf(positions.map((l, i) => card('tt-' + i, l)));
  assert.deepEqual(errorsOf(at([1, 2, 3, 1, 2, 3, 1, 2, 3, 1])), []);
  assert.match(errorsOf(at([1, 1, 1, 1, 1, 2, 3, 2, 3, 2])).join('\n'),
    /the lie is statement 1 on 5 of 10 cards/);
  // Too few cards to speak of a balance.
  assert.deepEqual(errorsOf(at([1, 1, 2])), []);
});

// ---- The deck ---------------------------------------------------------------

const source = JSON.parse(read('tools', 'two-truths-source.json'));
function deck() {
  const g = { window: {} };
  g.window = g;
  new Function('window', read('games', 'two-truths', 'deck.js'))(g);
  return g.DECK;
}
const cards = () => deck().puzzles.map((p) => ({ p, v: p.variants[0] }));

test('the deck validates and is set up as a team game that remembers what was asked', () => {
  const d = deck();
  assert.deepEqual(BG.validate.validate(d).errors, []);
  assert.equal(d.id, 'two-truths');
  assert.equal(d.idPrefix, 'tt');
  assert.equal(d.teams, undefined, 'teams allowed, not required');
  assert.equal(d.remembers, undefined, 'a card answered is used up');
  assert.deepEqual(d.languages, ['en']);
  assert.equal(d.sessionSize, 10);
  assert.match(d.howToPlay.join(' '), /presses A, B or C for every team/);
});

test('about forty people, each once, each a truths card of three statements', () => {
  assert.ok(cards().length >= 40, 'only ' + cards().length);
  const ids = cards().map(({ p }) => p.id);
  assert.deepEqual(ids, ids.map((_, i) => 'tt-' + String(i + 1).padStart(3, '0')));
  cards().forEach(({ p, v }) => {
    assert.equal(p.variants.length, 1, p.id);
    assert.equal(v.type, 'truths', p.id);
    assert.equal(v.statements.length, 3, p.id);
    assert.ok(p.answer.length <= 30, p.id + ' name is long');
    v.statements.forEach((s) => {
      assert.ok(s.text.length <= 80, p.id + ': "' + s.text + '" is ' + s.text.length + ' long');
      assert.doesNotMatch(s.text, /\.$/, p.id + ': a statement on a projector needs no full stop');
    });
  });
  const people = cards().map(({ p }) => p.answer.toLowerCase());
  assert.equal(new Set(people).size, people.length);
});

test('every difficulty is used, and the lie sits in each place on no more than 40% of the cards', () => {
  const diff = {};
  const at = { 1: 0, 2: 0, 3: 0 };
  cards().forEach(({ p, v }) => {
    diff[p.difficulty] = (diff[p.difficulty] || 0) + 1;
    at[v.lie] += 1;
  });
  assert.deepEqual(Object.keys(diff).sort(), ['1', '2', '3']);
  const n = cards().length;
  [1, 2, 3].forEach((k) => assert.ok(at[k] <= 0.4 * n, 'the lie is ' + k + ' on ' + at[k] + ' of ' + n));
  [1, 2, 3].forEach((k) => assert.ok(at[k] >= 0.25 * n, 'the lie is ' + k + ' on only ' + at[k] + ' of ' + n));
});

test('every lie says what is true instead, for the Game Master, and no truth does', () => {
  cards().forEach(({ p, v }) => v.statements.forEach((s, i) => {
    if (i + 1 === v.lie) {
      assert.ok(typeof s.fix === 'string' && s.fix.trim().length > 5, p.id + ' lie has no fix');
    } else {
      assert.equal(s.fix, undefined, p.id + ' statement ' + (i + 1) + ' is true but has a fix');
    }
  }));
});

// Matching is on the fetched text, ignoring case, with curly apostrophes read
// as straight ones and the KJV's dashed names (Bath–sheba) read as hyphens.
const plain = (s) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[–—]/g, '-');
const tr = (pr) => pr.t || 'kjv';
const verseOf = (pr) => source.verses.filter((x) =>
  x.t === tr(pr) && x.b === pr.b && x.c === pr.c && x.v === pr.v)[0];

// A room learns a pattern fast: once one lie has put someone on Mount Sinai,
// the next Sinai is spotted by habit, not by knowing the Bible. So no two lies
// name the same person, place or tribe. A few names only set the scene in a
// lie and are not what makes it false; those are left out.
const SCENE = ['Jesus', 'God', 'King', 'Israel', 'Jordan', 'Jerusalem'];
test('no two lies make their claim with the same name', () => {
  const seen = {};
  cards().forEach(({ p, v }) => {
    const lie = v.statements[v.lie - 1].text;
    lie.split(/[^A-Za-z’']+/).slice(1)
      .filter((w) => /^[A-Z]/.test(w))
      .map((w) => w.replace(/[’'].*$/, ''))
      .filter((w) => SCENE.indexOf(w) === -1)
      .forEach((w) => {
        assert.ok(!seen[w], w + ' is in the lie on ' + seen[w] + ' and on ' + p.id);
        seen[w] = p.id;
      });
  });
});

test('every statement, true or false, is settled by the fetched verses it cites', () => {
  let needles = 0;
  cards().forEach(({ p, v }) => v.statements.forEach((s, i) => {
    const where = p.id + ' statement ' + (i + 1);
    assert.ok(Array.isArray(s.proofs) && s.proofs.length >= 1, where + ' cites nothing');
    s.proofs.forEach((pr) => {
      const verse = verseOf(pr);
      assert.ok(verse, where + ': ' + tr(pr) + ' ' + pr.b + ' ' + pr.c + ':' + pr.v + ' was not fetched');
      assert.ok(pr.needles.length >= 1, where);
      pr.needles.forEach((n) => {
        needles += 1;
        assert.ok(plain(verse.text).includes(plain(n)),
          where + ': "' + n + '" is not in ' + verse.book + ' ' + verse.c + ':' + verse.v + ' (' + verse.text + ')');
      });
    });
  }));
  assert.ok(needles >= 200, 'only ' + needles + ' needles');
});

// The API's names for two books differ from the ones a room says.
const BOOK_SAYS = { Psalms: 'Psalm', 'Revelation of John': 'Revelation' };

test('every reference on screen names exactly the verses that were checked', () => {
  cards().forEach(({ p, v }) => v.statements.forEach((s, i) => {
    const where = p.id + ' statement ' + (i + 1) + ' (' + s.ref + ')';
    const m = s.ref.match(/^(.+) (\d+):(\d+)(?:-(\d+))?$/);
    assert.ok(m, where + ' is not "Book C:V" or "Book C:V-W"');
    const verses = s.proofs.map((pr) => pr.v);
    s.proofs.forEach((pr) => {
      const verse = verseOf(pr);
      assert.equal(BOOK_SAYS[verse.book] || verse.book, m[1], where + ': the verse is in ' + verse.book);
      assert.equal(pr.c, Number(m[2]), where);
    });
    assert.equal(Number(m[3]), Math.min(...verses), where + ' starts at the wrong verse');
    assert.equal(m[4] === undefined ? Number(m[3]) : Number(m[4]), Math.max(...verses), where + ' ends at the wrong verse');
    if (m[4] !== undefined) { assert.ok(Number(m[4]) > Number(m[3]), where); }
  }));
});

test('the fetched source is exactly the verses cited, each with the address it came from', () => {
  const cited = [];
  cards().forEach(({ v }) => v.statements.forEach((s) => s.proofs.forEach((pr) => {
    const k = tr(pr) + ':' + pr.b + ':' + pr.c + ':' + pr.v;
    if (cited.indexOf(k) === -1) { cited.push(k); }
  })));
  assert.deepEqual(source.verses.map((x) => x.t + ':' + x.b + ':' + x.c + ':' + x.v), cited);
  source.verses.forEach((x) => {
    assert.ok(['kjv', 'web'].indexOf(x.t) !== -1, x.t);
    assert.equal(x.url, 'https://api.getbible.net/v2/' + x.t + '/' + x.b + '/' + x.c + '.json');
    assert.ok(x.text.trim() && x.book.trim());
  });
});

test('the reveal on a real card marks its lie and gives every reference', () => {
  const norm = BG.normalize.normalizeDeck(deck()).puzzles;
  const aaron = norm.filter((p) => p.id === 'tt-016')[0];
  const shown = byType.truths.view(aaron, aaron.variants[0], 2);
  assert.equal(shown.person, 'Aaron');
  assert.deepEqual(shown.statements.map((s) => s.lie), [false, true, false]);
  assert.deepEqual(shown.statements.map((s) => s.ref), ['Exodus 7:2', 'Numbers 26:59', 'Numbers 17:8']);
  assert.equal(shown.statements[1].fix, 'Amram’s children were Aaron, Moses and their sister Miriam');
});

test('the reveal puts what is true under the lie, before its reference', () => {
  require('../core/paint.js');
  const make = () => ({
    className: '', textContent: '', children: [],
    appendChild(c) { this.children.push(c); return c; },
    set innerHTML(v) { this.children = []; this.textContent = ''; },
  });
  const flat = (n) => [n].concat(...n.children.map(flat));
  const paint = (stage) => {
    globalThis.document = { createElement: make, createElementNS: make };
    const host = make();
    try {
      BG.paint.render(host, byType.truths.view(CARD(), CARD().variants[0], stage), null,
        { position: 1, total: 1, round: 1, stage: stage, stages: 2 });
    } finally { delete globalThis.document; }
    return flat(host).filter((n) => n.className).map((n) => n.className + '=' + n.textContent);
  };
  const shown = paint(2);
  const fix = shown.indexOf('tt-fix=His sister was Miriam');
  assert.ok(fix !== -1, shown.join('\n'));
  assert.equal(shown[fix - 1], 'tt-text=His sister was Deborah');
  assert.equal(shown[fix + 1], 'tt-ref=Exodus 15:20');
  assert.equal(shown.filter((c) => /^tt-fix/.test(c)).length, 1, 'only the lie has a correction');
  assert.ok(!paint(1).some((c) => /^tt-fix|Miriam/.test(c)), 'nothing of it before the reveal');
});

test('the Game Master sees which is the lie, the verse against it, and where each truth is', () => {
  const rows = BG.gm.rows(deck());
  assert.equal(rows.length, cards().length);
  const aaron = rows.filter((r) => r.id === 'tt-016')[0];
  assert.equal(aaron.answer, 'Aaron');
  assert.equal(aaron.working, 'LIE is 2: His sister’s name was Deborah — Amram’s children were Aaron, '
    + 'Moses and their sister Miriam (Numbers 26:59) · true: 1 Exodus 7:2, 3 Numbers 17:8');
  rows.forEach((r) => assert.match(r.working, /^LIE is [123]: .+ \(.+\) · true: [123] .+, [123] .+$/, r.id));
});

test('the game is on the front page under Team games, and on the Game Master page', () => {
  globalThis.window = globalThis;
  delete require.cache[require.resolve('../games.js')];
  require('../games.js');
  const g = globalThis.GAMES.filter((x) => x.href === 'games/two-truths/index.html')[0];
  assert.ok(g, 'not in games.js');
  assert.equal(g.group, 'teams');
  assert.equal(g.status, 'ready');
  assert.match(g.meta, new RegExp('^' + cards().length + ' people · English$'));
  assert.match(read('gm.html'), /games\/two-truths\/deck\.js/);
  assert.match(read('gm.html'), /slug: 'two-truths'/);
  const page = read('games', 'two-truths', 'index.html');
  ['teams.js', 'countdown.js', 'boot.js'].forEach((f) => assert.match(page, new RegExp('core/' + f.replace('.', '\\.'))));
});
