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
