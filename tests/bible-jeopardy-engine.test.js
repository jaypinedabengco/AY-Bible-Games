'use strict';
// Bible Jeopardy's board, as Top Answers' is, lives OUTSIDE the stage machine:
// which tile the cursor is on, which tile is open and how far (DOUBLE!, clue,
// answer), which tiles are used and which team was given each. All of it is a
// pure object per board id in core/boot.js (BibleGames.boot.jeopardy), so it
// is tested here by running it.
const test = require('node:test');
const assert = require('node:assert/strict');

require('../core/normalize.js');
require('../core/variants.js');
require('../core/order.js');
require('../core/machine.js');
require('../core/views.js');
require('../core/images.js');
require('../core/boot.js');
const BG = globalThis.BibleGames;
const J = () => BG.boot.jeopardy;
const T = () => BG.teams;
const NOW = Date.UTC(2026, 11, 9, 19, 0, 0);
const NIGHT0 = (n) => T().setCount(T().fresh(NOW), n || 2);

// Five categories of five, values 1-5; the Double is category 3, value 4.
function puzzle(double) {
  const categories = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].map((name, c) => ({
    name,
    tiles: [1, 2, 3, 4, 5].map((value) => ({
      value, clue: name + ' clue ' + value, answer: 'Ans' + c + value, ref: 'Ref ' + c + ':' + value })),
  }));
  return BG.normalize.normalizePuzzle({ id: 'bj-07', answer: 'Board seven',
    type: 'jeopardy', categories, double: double || { category: 3, value: 4 } });
}
const view0 = (p) => BG.views.byType.jeopardy.view(p || puzzle(), (p || puzzle()).variants[0], 0);
const board = () => view0().board;
const at = (c, v) => (c - 1) * 5 + (v - 1);          // 1-based category and value -> tile index

test('a fresh board: nothing used, nothing awarded, the cursor top left, no tile open', () => {
  const s = J().fresh(5, 5);
  assert.equal(s.used.length, 25);
  assert.ok(s.used.every((u) => u === false));
  assert.ok(s.awarded.every((a) => a === null));
  assert.equal(s.cursor, 0);
  assert.equal(s.open, null);
  assert.equal(s.phase, 'board');
  assert.equal(s.rows, 5);
  assert.equal(J().complete(s), false);
});

test('the cursor moves a tile at a time and stops at every edge rather than wrapping', () => {
  let s = J().fresh(5, 5);
  s = J().move(s, -1, 0); assert.equal(s.cursor, 0, 'left of the first column');
  s = J().move(s, 0, -1); assert.equal(s.cursor, 0, 'above the top row');
  s = J().move(s, 1, 0); assert.equal(s.cursor, at(2, 1), 'right moves to the next category');
  s = J().move(s, 0, 1); assert.equal(s.cursor, at(2, 2), 'down moves to the next value');
  for (let i = 0; i < 9; i += 1) { s = J().move(s, 1, 1); }
  assert.equal(s.cursor, at(5, 5), 'bottom right, and no further');
  s = J().move(s, 0, 1); assert.equal(s.cursor, at(5, 5));
  s = J().move(s, 1, 0); assert.equal(s.cursor, at(5, 5));
});

test('the cursor only moves on the board grid, never under an open tile', () => {
  const s = J().open(J().fresh(5, 5), at(2, 2), at(3, 4));
  assert.equal(s.phase, 'clue');
  assert.deepEqual(J().move(s, 1, 0), s);
});

test('opening a tile shows its clue, or DOUBLE! first when it is the Double', () => {
  const s = J().open(J().fresh(5, 5), at(1, 3), at(3, 4));
  assert.equal(s.open, at(1, 3));
  assert.equal(s.cursor, at(1, 3), 'the cursor follows a clicked tile');
  assert.equal(s.phase, 'clue');
  const d = J().open(J().fresh(5, 5), at(3, 4), at(3, 4));
  assert.equal(d.phase, 'double');
});

test('an awarded tile, a tile off the board, or a second tile while one is open does not open', () => {
  const fresh = J().fresh(5, 5);
  assert.deepEqual(J().open(fresh, 25, 0), fresh);
  assert.deepEqual(J().open(fresh, -1, 0), fresh);
  assert.deepEqual(J().open(fresh, 1.5, 0), fresh);
  assert.deepEqual(J().open(fresh, null, 0), fresh);
  const open = J().open(fresh, 0, 99);
  assert.deepEqual(J().open(open, 1, 99), open);
  let used = J().press(J().press(open, 'go', board()).state, 'go', board()).state;  // answer, board
  assert.equal(used.phase, 'board');
  assert.equal(used.used[0], true);
  // Used but given to nobody: it opens again, straight on its answer, so a
  // team key can still give it. Once given, it stays shut.
  const again = J().open(used, 0, 99);
  assert.equal(again.phase, 'answer', 'a used tile nobody was given opens on its answer');
  assert.equal(again.open, 0);
  const given = J().award(NIGHT0(), 1, 'bj-07', again, board()).state;
  const back = J().press(given, 'go', board()).state;
  assert.equal(back.phase, 'board');
  assert.deepEqual(J().open(back, 0, 99), back, 'an awarded tile stays shut');
});

test('Space walks one tile through DOUBLE!, clue and answer, and back to the board', () => {
  let s = J().move(J().move(J().move(J().fresh(5, 5), 1, 0), 1, 0), 0, 3);   // category 3, value 4: the Double
  const go = (st) => J().press(st, 'go', board());
  let r = go(s);
  assert.equal(r.state.phase, 'double'); assert.equal(r.machine, null);
  r = go(r.state); assert.equal(r.state.phase, 'clue');
  assert.equal(r.state.used[at(3, 4)], false, 'reading the clue does not use the tile up');
  r = go(r.state); assert.equal(r.state.phase, 'answer');
  assert.equal(r.state.used[at(3, 4)], true, 'showing the answer does');
  r = go(r.state); assert.equal(r.state.phase, 'board');
  assert.equal(r.state.open, null);
  assert.equal(r.state.cursor, at(3, 4), 'the cursor stays where it was');
  r = go(r.state);
  assert.equal(r.state.phase, 'answer', 'Space on a used tile nobody was given reopens its answer, not DOUBLE!');
  assert.equal(r.machine, null);
  r = J().award(NIGHT0(), 0, 'bj-07', r.state, board());
  assert.equal(r.night.scores[0], 8, 'and the Double still gives twice');
  r = go(go(r.state).state);
  assert.equal(r.state.phase, 'board', 'Space on an awarded tile does nothing');
  assert.equal(r.machine, null);
});

test('Enter and Space are the same key on a board; a click opens the tile clicked', () => {
  const s = J().fresh(5, 5);
  assert.deepEqual(J().press(s, 'enter', board()), J().press(s, 'go', board()));
  const c = J().press(s, { click: at(4, 5) }, board());
  assert.equal(c.state.open, at(4, 5));
  assert.equal(c.state.phase, 'clue');
  const miss = J().press(s, { click: null }, board());
  assert.deepEqual(miss.state, s, 'a click beside the tiles opens nothing');
  assert.equal(miss.machine, null);
  // Once a tile is open a click anywhere is Space, as in every other game.
  assert.equal(J().press(c.state, { click: null }, board()).state.phase, 'answer');
  assert.equal(J().press(c.state, { click: at(1, 1) }, board()).state.phase, 'answer');
});

test('the arrows move the cursor on the grid, and ArrowLeft (back) is cursor-left there', () => {
  let s = J().fresh(5, 5);
  s = J().press(s, 'right', board()).state;
  s = J().press(s, 'down', board()).state;
  assert.equal(s.cursor, at(2, 2));
  const left = J().press(s, 'back', board());
  assert.equal(left.state.cursor, at(1, 2));
  assert.equal(left.machine, null, 'never leaves the board');
  const edge = J().press(left.state, 'back', board());
  assert.equal(edge.state.cursor, at(1, 2));
  assert.equal(edge.machine, null, 'not even from the left edge');
  assert.equal(J().press(J().press(s, 'up', board()).state, 'up', board()).state.cursor, at(2, 1));
});

test('off the grid ArrowLeft steps back one sub-screen, and the other arrows do nothing', () => {
  const go = (st) => J().press(st, 'go', board()).state;
  const clue = J().open(J().fresh(5, 5), at(2, 2), at(3, 4));
  const answer = go(clue);
  const back1 = J().press(answer, 'back', board());
  assert.equal(back1.state.phase, 'clue');
  assert.equal(back1.machine, null);
  assert.equal(back1.state.used[at(2, 2)], true, 'an answer once shown stays shown');
  const back2 = J().press(back1.state, 'back', board()).state;
  assert.equal(back2.phase, 'board');
  assert.equal(back2.open, null);
  // Backing out of a clue nobody has seen answered leaves the tile playable.
  const out = J().press(clue, 'back', board()).state;
  assert.equal(out.phase, 'board');
  assert.equal(out.used[at(2, 2)], false);
  const dbl = J().open(J().fresh(5, 5), at(3, 4), at(3, 4));
  assert.equal(J().press(dbl, 'back', board()).state.phase, 'board');
  ['up', 'down', 'right'].forEach((k) => assert.deepEqual(J().press(answer, k, board()).state, answer, k));
});

test('when every tile is used the board is complete: Space moves on to the standings, Enter and a click still open a tile nobody was given', () => {
  let s = J().fresh(5, 5);
  for (let i = 0; i < 25; i += 1) {
    s = J().open(s, i, at(3, 4));
    while (s.phase !== 'board') { s = J().press(s, 'go', board()).state; }
  }
  assert.equal(J().complete(s), true);
  assert.deepEqual(J().press(s, 'go', board()), { state: s, machine: 'advance' });
  assert.deepEqual(J().press(s, { click: null }, board()), { state: s, machine: null }, 'a click beside the tiles');
  // The cursor is on the last tile, which nobody was given.
  const enter = J().press(s, 'enter', board());
  assert.equal(enter.machine, null, 'Enter never leaves the board');
  assert.equal(enter.state.phase, 'answer');
  const click = J().press(s, { click: 3 }, board());
  assert.equal(click.machine, null);
  assert.equal(click.state.open, 3);
  assert.equal(click.state.phase, 'answer');
  const one = J().fresh(5, 5);
  assert.equal(J().press(one, 'go', board()).machine, null, 'an unfinished board never moves on');
});

test('the pure board functions do not change what they are given', () => {
  const s = J().fresh(5, 5);
  const copy = JSON.parse(JSON.stringify(s));
  J().move(s, 1, 1); J().open(s, 3, 3); J().press(s, 'go', board()); J().press(s, 'back', board());
  J().award(NIGHT0(), 0, 'bj-07', J().open(s, 3, 99), board());
  assert.deepEqual(s, copy);
});

// ---- Points ----

test('a team key on an open tile gives that tile\'s value once, tagged with the board, category and value', () => {
  const clue = J().open(J().fresh(5, 5), at(2, 3), at(3, 4));
  const a = J().award(NIGHT0(), 1, 'bj-07', clue, board());
  assert.deepEqual(a.night.scores, [0, 3, 0, 0, 0]);
  assert.deepEqual(a.night.log, [{ team: 1, points: 3, tag: 'bj-07:2:3' }]);
  assert.equal(a.state.awarded[at(2, 3)], 1);
  assert.equal(a.state.used[at(2, 3)], true, 'a tile given away is used, even before its answer shows');
  const again = J().award(a.night, 0, 'bj-07', a.state, board());
  assert.deepEqual(again.night.scores, [0, 3, 0, 0, 0], 'once per tile, whoever asks');
  const answer = J().press(a.state, 'go', board()).state;
  assert.deepEqual(J().award(a.night, 0, 'bj-07', answer, board()).night.scores, [0, 3, 0, 0, 0]);
});

test('the Double gives twice its value, and only from its clue or answer, never from DOUBLE!', () => {
  const dbl = J().open(J().fresh(5, 5), at(3, 4), at(3, 4));
  const early = J().award(NIGHT0(), 0, 'bj-07', dbl, board());
  assert.deepEqual(early.night.scores, [0, 0, 0, 0, 0], 'nobody has heard the clue yet');
  const clue = J().press(dbl, 'go', board()).state;
  const a = J().award(NIGHT0(), 0, 'bj-07', clue, board());
  assert.deepEqual(a.night.scores, [8, 0, 0, 0, 0]);
  assert.equal(a.night.log[0].tag, 'bj-07:3:4');
});

test('a team key with no tile open gives nothing at all - not even the plain point', () => {
  const s = J().fresh(5, 5);
  const a = J().award(NIGHT0(), 0, 'bj-07', s, board());
  assert.deepEqual(a.night.scores, [0, 0, 0, 0, 0]);
  assert.equal(a.night.log.length, 0);
  const view = Object.assign(view0(), {});
  const t = BG.boot.boards.teamAward(NIGHT0(), 0, view, { 'bj-07': s });
  assert.deepEqual(t.night.scores, [0, 0, 0, 0, 0]);
});

test('teamAward awards an open tile of the board on screen, and leaves the state it was given alone', () => {
  const view = view0();
  const states = { 'bj-07': J().open(J().fresh(5, 5), at(5, 5), at(3, 4)) };
  const r = BG.boot.boards.teamAward(NIGHT0(3), 2, view, states);
  assert.deepEqual(r.night.scores, [0, 0, 5, 0, 0]);
  assert.equal(r.states['bj-07'].awarded[at(5, 5)], 2);
  assert.equal(states['bj-07'].awarded[at(5, 5)], null);
  // With no state yet the board is fresh: nothing open, nothing given.
  assert.deepEqual(BG.boot.boards.teamAward(NIGHT0(), 0, view, {}).night.scores, [0, 0, 0, 0, 0]);
});

test('Backspace takes back the last award and reopens that tile\'s award, and only that tile\'s', () => {
  let s = J().open(J().fresh(5, 5), at(1, 1), at(3, 4));
  let a = J().award(NIGHT0(), 0, 'bj-07', s, board());
  s = J().press(J().press(a.state, 'go', board()).state, 'go', board()).state;    // answer, board
  s = J().open(s, at(4, 2), at(3, 4));
  const b = J().award(a.night, 1, 'bj-07', s, board());
  const u = BG.boot.boards.undo(b.night, { 'bj-07': b.state });
  assert.deepEqual(u.night.scores, [1, 0, 0, 0, 0]);
  assert.deepEqual(u.undone, { team: 1, points: 2, tag: 'bj-07:4:2' });
  assert.equal(u.states['bj-07'].awarded[at(4, 2)], null, 'that tile can be given again');
  assert.equal(u.states['bj-07'].awarded[at(1, 1)], 0, 'the other stays given');
  assert.equal(u.states['bj-07'].used[at(4, 2)], true, 'the tile itself stays used');
  const re = J().award(u.night, 0, 'bj-07', u.states['bj-07'], board());
  assert.deepEqual(re.night.scores, [3, 0, 0, 0, 0]);
  // A Top Answers board tag is undone exactly as before.
  const ta = { 'ta-01': BG.boot.boards.setAwarded(BG.boot.boards.fresh(5), true) };
  const tn = T().award(NIGHT0(), 0, 30, 'ta-01');
  assert.equal(BG.boot.boards.undo(tn, ta).states['ta-01'].awarded, false);
  // A tag for a board that is no longer in play (a new round) only takes the points back.
  const gone = BG.boot.boards.undo(b.night, {});
  assert.deepEqual(gone.night.scores, [1, 0, 0, 0, 0]);
  assert.deepEqual(gone.states, {});
});

test('undo reads only a bj- board\'s tag on a Jeopardy state: no other game\'s tag of the same shape can reopen anything', () => {
  const given = J().award(NIGHT0(), 0, 'bj-07', J().open(J().fresh(5, 5), at(2, 3), 99), board()).state;
  const states = { 'bj-07': given, 'xx-07': given };
  // The same shape under another id, or a bj- id whose state is not a Jeopardy board's.
  const other = T().award(NIGHT0(), 0, 3, 'xx-07:2:3');
  assert.equal(BG.boot.boards.undo(other, states).states['xx-07'].awarded[at(2, 3)], 0);
  const notJ = { 'bj-07': Object.assign({}, given, { kind: undefined }) };
  const tagged = T().award(NIGHT0(), 0, 3, 'bj-07:2:3');
  assert.equal(BG.boot.boards.undo(tagged, notJ).states['bj-07'].awarded[at(2, 3)], 0);
  assert.equal(BG.boot.boards.undo(tagged, states).states['bj-07'].awarded[at(2, 3)], null, 'its own tag still reopens it');
});

test('a saved board state comes back as it was; anything stale or malformed comes back as a fresh board', () => {
  let s = J().open(J().fresh(5, 5), at(2, 3), 99);
  s = J().award(NIGHT0(), 1, 'bj-07', s, board()).state;
  const saved = JSON.parse(JSON.stringify(s));
  assert.deepEqual(J().restore(saved, 5, 5), s);
  const fresh = J().fresh(5, 5);
  assert.deepEqual(J().restore(null, 5, 5), fresh);
  assert.deepEqual(J().restore('junk', 5, 5), fresh);
  assert.deepEqual(J().restore(saved, 4, 5), J().fresh(4, 5), 'a board of another size');
  assert.deepEqual(J().restore(Object.assign({}, saved, { kind: 'board' }), 5, 5), fresh);
  assert.deepEqual(J().restore(Object.assign({}, saved, { phase: 'nonsense' }), 5, 5), fresh);
  assert.deepEqual(J().restore(Object.assign({}, saved, { cursor: 99 }), 5, 5), fresh);
  assert.deepEqual(J().restore(Object.assign({}, saved, { phase: 'board', open: 3 }), 5, 5), fresh, 'an open tile on the grid');
  assert.deepEqual(J().restore(Object.assign({}, saved, { used: saved.used.slice(1) }), 5, 5), fresh);
});

// ---- What each sub-screen may show ----

const textOf = (x) => JSON.stringify(x);

test('the board grid carries categories and values only - no clue, answer or reference, and not which tile is Double', () => {
  let s = J().fresh(5, 5);
  s = J().move(s, 1, 2);
  const m = J().merge(view0(), s, { keys: 'A B', names: ['A', 'B'] });
  assert.equal(m.phase, 'board');
  assert.deepEqual(m.grid.categories, ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE']);
  assert.equal(m.grid.tiles.length, 25);
  assert.deepEqual(m.grid.tiles.slice(0, 5).map((t) => t.value), [1, 2, 3, 4, 5]);
  assert.equal(m.grid.tiles.filter((t) => t.cursor).length, 1);
  assert.equal(m.grid.tiles[at(2, 3)].cursor, true);
  assert.equal(m.board, undefined, 'the whole board does not ride along to the painter');
  assert.doesNotMatch(textOf(m), / clue \d|Ans\d|Ref \d|double/i);
  assert.equal(m.complete, false);
  assert.match(m.hint, /Arrows/);
});

test('DOUBLE! names the category and the doubled worth, and nothing of the clue', () => {
  const s = J().open(J().fresh(5, 5), at(3, 4), at(3, 4));
  const m = J().merge(view0(), s, { keys: 'A B', names: ['A', 'B'] });
  assert.equal(m.phase, 'double');
  assert.equal(m.tile.category, 'THREE');
  assert.equal(m.tile.points, 8);
  assert.equal(m.tile.double, true);
  assert.equal(m.grid, undefined);
  assert.doesNotMatch(textOf(m), / clue \d|Ans\d|Ref \d/);
  assert.match(m.hint, /Space/);
});

test('the clue shows the clue and holds back the answer and reference; the answer screen shows both', () => {
  const s = J().open(J().fresh(5, 5), at(2, 3), at(3, 4));
  const clue = J().merge(view0(), s, { keys: 'A B', names: ['A', 'B'] });
  assert.equal(clue.tile.clue, 'TWO clue 3');
  assert.equal(clue.tile.points, 3);
  assert.equal(clue.tile.double, false);
  assert.doesNotMatch(textOf(clue), /Ans\d|Ref \d/);
  assert.match(clue.hint, /A B/);
  assert.match(clue.hint, /Space/);
  const answer = J().merge(view0(), J().press(s, 'go', board()).state, { keys: 'A B', names: ['A', 'B'] });
  assert.equal(answer.tile.answer, 'Ans13');
  assert.equal(answer.tile.ref, 'Ref 1:3');
  assert.equal(answer.tile.clue, 'TWO clue 3', 'the clue stays up, so the room can check');
  assert.equal(answer.answered, null, 'not the generic answer block: the tile draws its own');
});

test('a given tile says who got it and for how much; the board says when it is complete', () => {
  const s = J().open(J().fresh(5, 5), at(2, 3), at(3, 4));
  const a = J().award(NIGHT0(), 1, 'bj-07', s, board());
  const m = J().merge(view0(), a.state, { keys: 'A B', names: ['A', 'Lions'] });
  assert.deepEqual(m.tile.scored, { team: 'Lions', points: 3 });
  assert.doesNotMatch(m.hint, /A B/, 'no award hint once it is given');
  let done = J().fresh(5, 5);
  for (let i = 0; i < 25; i += 1) { done = J().open(done, i, 99); done = J().press(J().press(done, 'go', board()).state, 'go', board()).state; }
  const full = J().merge(view0(), done, { keys: 'A B', names: ['A', 'B'] });
  assert.equal(full.complete, true);
  assert.ok(full.grid.tiles.every((t) => t.used));
  assert.match(full.hint, /standings/i);
});

test('the standings list every team playing, highest first, with the leaders marked', () => {
  let n = NIGHT0(3);
  n = T().award(n, 2, 7, null);
  n = T().award(n, 0, 7, null);
  n = T().award(n, 1, 2, null);
  n = T().rename(n, 2, 'Lions');
  assert.deepEqual(J().standings(n, 3), [
    { name: 'A', score: 7, leader: true },
    { name: 'Lions', score: 7, leader: true },
    { name: 'B', score: 2, leader: false },
  ]);
  assert.deepEqual(J().standings(NIGHT0(2), 2).map((r) => r.leader), [false, false], 'nobody leads at 0');
  // Named as the scoreboard names them: "Team A" for two or three unrenamed
  // teams, the bare name once any team is renamed or there are four or more.
  assert.deepEqual(J().standings(T().award(NIGHT0(2), 1, 3, null), 2).map((r) => r.name), ['Team B', 'Team A']);
  assert.deepEqual(J().standings(NIGHT0(4), 4).map((r) => r.name), ['A', 'B', 'C', 'D']);
  const v1 = BG.views.byType.jeopardy.view(puzzle(), puzzle().variants[0], 1);
  const m = J().merge(v1, J().fresh(5, 5), { standings: J().standings(n, 3) });
  assert.equal(m.phase, 'standings');
  assert.equal(m.standings.length, 3);
  assert.equal(m.grid, undefined);
  assert.equal(m.tile, undefined);
});

test('a jeopardy view passes through the Top Answers merge, and a board through this one, untouched', () => {
  const v = view0();
  assert.equal(BG.boot.boards.merge(v, BG.boot.boards.fresh(5)), v);
  const ta = { kind: 'board', slots: [] };
  assert.equal(J().merge(ta, J().fresh(5, 5), {}), ta);
});

// ---- Keys: a grid for this game, and nothing changed for any other ----

require('../core/controls.js');

// The table every game played by before this one, as it was.
const OLD_KEYS = { ' ': 'advance', ArrowLeft: 'back', r: 'reshuffle', o: 'originalOrder',
  f: 'fullscreen', Home: 'restart', '?': 'help', s: 'setup', a: 'teamA', b: 'teamB',
  c: 'teamC', d: 'teamD', e: 'teamE', Backspace: 'undo', x: 'strike',
  1: 'reveal1', 2: 'reveal2', 3: 'reveal3', 4: 'reveal4', 5: 'reveal5', 6: 'reveal6',
  7: 'reveal7', 8: 'reveal8' };

test('the key table every other game plays by is unchanged: Enter and the arrows are still unbound in it', () => {
  const C = BG.controls;
  Object.keys(OLD_KEYS).forEach((k) => assert.equal(C.actionFor(k), OLD_KEYS[k], k));
  ['Enter', 'ArrowUp', 'ArrowDown', 'ArrowRight'].forEach((k) => assert.equal(C.actionFor(k), null, k));
  Object.keys(OLD_KEYS).forEach((k) => assert.equal(C.actionForEvent({ key: k }), OLD_KEYS[k], k));
});

test('the grid keys: up, down, right and Enter, any case, stepping aside for a modifier', () => {
  const C = BG.controls;
  assert.equal(C.actionForEvent({ key: 'ArrowUp' }), 'gridUp');
  assert.equal(C.actionForEvent({ key: 'ArrowDown' }), 'gridDown');
  assert.equal(C.actionForEvent({ key: 'ArrowRight' }), 'gridRight');
  assert.equal(C.actionForEvent({ key: 'Enter' }), 'gridOpen');
  assert.equal(C.gridActionFor('enter'), 'gridOpen');
  assert.equal(C.actionForEvent({ key: 'ArrowLeft' }), 'back', 'left is still back; boot makes it cursor-left on a grid');
  ['metaKey', 'ctrlKey', 'altKey'].forEach((m) => {
    ['ArrowUp', 'ArrowDown', 'ArrowRight', 'Enter'].forEach((k) => {
      assert.equal(C.actionForEvent({ key: k, [m]: true }), null, m + ' with ' + k);
    });
  });
  assert.equal(C.gridActionFor('g'), null);
});

function listenerHost() {
  const on = {};
  return {
    on,
    addEventListener(type, fn) { (on[type] = on[type] || []).push(fn); },
    removeEventListener(type, fn) { on[type] = (on[type] || []).filter((f) => f !== fn); },
    send(type, e) { (on[type] || []).slice().forEach((f) => f(e)); },
  };
}

test('a game without a grid hears nothing from Enter or the arrows, and the browser keeps them', () => {
  const doc = listenerHost();
  const host = listenerHost();
  globalThis.document = doc;
  try {
    const calls = [];
    const actions = {};
    // Every action any game without a grid supplies.
    ['advance', 'back', 'reshuffle', 'originalOrder', 'fullscreen', 'restart', 'help', 'setup',
     'teamA', 'teamB', 'teamC', 'teamD', 'teamE', 'undo', 'strike',
     'reveal1', 'reveal2', 'reveal3', 'reveal4', 'reveal5', 'reveal6', 'reveal7', 'reveal8']
      .forEach((n) => { actions[n] = () => calls.push(n); });
    const detach = BG.controls.attach(host, actions);
    let prevented = 0;
    const key = (k) => ({ key: k, preventDefault() { prevented += 1; } });
    ['Enter', 'ArrowUp', 'ArrowDown', 'ArrowRight'].forEach((k) => doc.send('keydown', key(k)));
    assert.deepEqual(calls, []);
    assert.equal(prevented, 0, 'Enter and the arrows still scroll and submit as the browser does');
    doc.send('keydown', key('ArrowLeft'));
    assert.deepEqual(calls, ['back']);
    detach();
  } finally {
    delete globalThis.document;
  }
});

test('a game with a grid hears them, and a click reaches advance with the event', () => {
  const doc = listenerHost();
  const host = listenerHost();
  globalThis.document = doc;
  try {
    const calls = [];
    const detach = BG.controls.attach(host, {
      advance: (e) => calls.push(['advance', e && e.type]),
      gridUp: () => calls.push(['up']), gridDown: () => calls.push(['down']),
      gridRight: () => calls.push(['right']), gridOpen: () => calls.push(['open']),
    });
    const key = (k) => ({ key: k, preventDefault() {} });
    ['ArrowUp', 'ArrowDown', 'ArrowRight', 'Enter', ' '].forEach((k) => doc.send('keydown', key(k)));
    host.send('click', { type: 'click', target: null });
    assert.deepEqual(calls, [['up'], ['down'], ['right'], ['open'], ['advance', undefined], ['advance', 'click']]);
    detach();
  } finally {
    delete globalThis.document;
  }
});

test('a click finds its tile by walking up to the host, and a click beside the tiles finds none', () => {
  const host = { getAttribute: () => '3', parentNode: null };
  const tile = { getAttribute: (n) => (n === 'data-bj-tile' ? '12' : null), parentNode: host };
  const value = { getAttribute: () => null, parentNode: tile };
  assert.equal(J().tileFromTarget(value, host), 12);
  assert.equal(J().tileFromTarget(tile, host), 12);
  assert.equal(J().tileFromTarget({ getAttribute: () => null, parentNode: host }, host), null);
  assert.equal(J().tileFromTarget(host, host), null, 'never reads the host itself');
  assert.equal(J().tileFromTarget(null, host), null);
  assert.equal(J().tileFromTarget({ parentNode: null }, host), null, 'a text node has no attributes');
});

test('the key legend on a Jeopardy deck says what the arrows, Enter and Space do; elsewhere it is unchanged', () => {
  const { legendItems } = BG.boot;
  const night = T().fresh(NOW);
  const grid = legendItems(2, false, night, false, true);
  assert.deepEqual(grid.slice(0, 4), [['← ↑ → ↓', 'choose a tile'], ['Enter', 'open it'],
    ['Space', 'clue → answer → board'], ['←', 'back a step, once a tile is open']]);
  assert.ok(grid.some((p) => p[0] === 'A B' && p[1] === 'score'));
  assert.ok(!grid.some((p) => p[0] === '1–8'), 'no Top Answers keys');
  assert.deepEqual(legendItems(2, false, night, false, false), legendItems(2, false, night));
  assert.deepEqual(legendItems(2, true, night, undefined, undefined), legendItems(2, true, night));
});

test('the round-length menu offers a round of one board, and nothing changes for any other deck', () => {
  const { sizeOptions } = BG.boot;
  assert.deepEqual(sizeOptions(6, 1).map((o) => o.value), [1, 5, 6]);
  assert.equal(sizeOptions(6, 1)[0].label, '1');
  assert.deepEqual(sizeOptions(1, 1).map((o) => o.label), ['All (1)'], 'never 1 and All (1) both');
  assert.deepEqual(sizeOptions(6, 6).map((o) => o.value), [5, 6]);
  assert.deepEqual(sizeOptions(45, 6).map((o) => o.value), [5, 10, 15, 20, 25, 30, 45]);
  assert.deepEqual(sizeOptions(100, 20).map((o) => o.value), [5, 10, 15, 20, 25, 30, 100]);
  assert.deepEqual(sizeOptions(6).map((o) => o.value), [5, 6]);
  // Every existing deck's default is 5 or more, so none of them sees a new option.
  const fs = require('fs');
  const path = require('path');
  const games = path.join(__dirname, '..', 'games');
  fs.readdirSync(games).filter((g) => g !== 'bible-jeopardy').forEach((g) => {
    const f = path.join(games, g, 'deck.js');
    if (!fs.existsSync(f)) { return; }
    const w = {}; w.window = w;
    new Function('window', fs.readFileSync(f, 'utf8'))(w);
    if (w.DECK.sessionSize) { assert.ok(w.DECK.sessionSize >= 5, g); }
  });
});

test('on a Jeopardy board the Top Answers keys (1-8, X) do nothing: they ask for a board first', () => {
  // onBoard() lives inside play(), which no test can reach; it must turn away
  // anything that is not a Top Answers board, or 3 on a Jeopardy board would
  // treat its state as a Top Answers one and throw.
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'core', 'boot.js'), 'utf8');
  const body = src.slice(src.indexOf('function onBoard(change)'), src.indexOf('function boardActions()'));
  assert.match(body, /view\.kind !== 'board'/);
});

// ---- Painting: what is in the page on each sub-screen ----

function fakeDom() {
  const make = () => ({
    className: '', textContent: '', children: [], attrs: {}, style: {},
    appendChild(c) { this.children.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = v; },
    set innerHTML(v) { this.children = []; this.textContent = ''; },
  });
  globalThis.document = { createElement: make, createElementNS: make };
  return make();
}
const texts = (n) => [n.textContent].concat(...n.children.map(texts));
const nodes = (n) => [n].concat(...n.children.map(nodes));
function paint(view) {
  require('../core/paint.js');
  const host = fakeDom();
  try {
    BG.paint.render(host, view, null, { position: 1, total: 1, round: 1, stage: 0, stages: 1, showBadge: false });
  } finally {
    delete globalThis.document;
  }
  return host;
}
const OPTS = { keys: 'A B', names: ['A', 'B'] };

test('the painted grid: a header per category, a tile per value with its index, no clue in the page', () => {
  const s = J().move(J().fresh(5, 5), 1, 0);
  const host = paint(J().merge(view0(), s, OPTS));
  const all = texts(host).join('|');
  assert.doesNotMatch(all, / clue \d|Ans\d|Ref \d/);
  const tiles = nodes(host).filter((n) => /\bbj-tile\b/.test(n.className));
  assert.equal(tiles.length, 25);
  // Laid out row by row: the first row is every category's 1.
  assert.deepEqual(tiles.slice(0, 5).map((t) => t.attrs['data-bj-tile']), ['0', '5', '10', '15', '20']);
  assert.deepEqual(tiles.slice(0, 5).map((t) => t.textContent), ['1', '1', '1', '1', '1']);
  assert.equal(tiles.filter((t) => /\bcursor\b/.test(t.className)).length, 1);
  assert.equal(tiles[1].className, 'bj-tile cursor');
  assert.deepEqual(nodes(host).filter((n) => n.className === 'bj-cat').map((n) => n.textContent),
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE']);
  assert.ok(!all.includes('BOARD COMPLETE'));
});

test('a used tile goes dark and shows no number; a full board says BOARD COMPLETE', () => {
  let s = J().open(J().fresh(5, 5), at(1, 1), 99);
  s = J().press(J().press(s, 'go', board()).state, 'go', board()).state;
  const host = paint(J().merge(view0(), s, OPTS));
  const first = nodes(host).filter((n) => n.attrs && n.attrs['data-bj-tile'] === '0')[0];
  assert.match(first.className, /\bused\b/);
  assert.equal(first.textContent, '');
  for (let i = 1; i < 25; i += 1) { s = J().open(s, i, 99); s = J().press(J().press(s, 'go', board()).state, 'go', board()).state; }
  assert.ok(texts(paint(J().merge(view0(), s, OPTS))).includes('BOARD COMPLETE'));
});

test('DOUBLE! then the clue then the answer, each painting only its own text', () => {
  let s = J().open(J().fresh(5, 5), at(3, 4), at(3, 4));
  let all = texts(paint(J().merge(view0(), s, OPTS))).join('|');
  assert.ok(all.includes('DOUBLE!'));
  assert.ok(all.includes('THREE  ·  8 points'));
  assert.doesNotMatch(all, /THREE clue 4|Ans24|Ref 2:4/);
  s = J().press(s, 'go', board()).state;
  all = texts(paint(J().merge(view0(), s, OPTS))).join('|');
  assert.ok(all.includes('THREE clue 4'));
  assert.ok(!all.includes('DOUBLE!'));
  assert.doesNotMatch(all, /Ans24|Ref 2:4/);
  s = J().press(s, 'go', board()).state;
  const host = paint(J().merge(view0(), s, OPTS));
  all = texts(host).join('|');
  assert.ok(all.includes('THREE clue 4') && all.includes('Ans24') && all.includes('Ref 2:4'));
  assert.ok(nodes(host).some((n) => /\bbj-answer\b/.test(n.className)));
  assert.ok(nodes(host).some((n) => n.className === 'bj-hint' && /SCORE 8|score 8/.test(n.textContent)));
});

test('a single point says point; a given tile says to whom', () => {
  const s = J().open(J().fresh(5, 5), at(2, 1), 99);
  const a = J().award(NIGHT0(), 1, 'bj-07', s, board());
  const all = texts(paint(J().merge(view0(), a.state, { keys: 'A B', names: ['A', 'Lions'] }))).join('|');
  assert.ok(all.includes('TWO  ·  1 point|'), all);
  assert.ok(all.includes('+1  Lions'));
});

test('the standings screen lists the teams, leaders marked', () => {
  let n = T().award(NIGHT0(2), 1, 4, null);
  const v1 = BG.views.byType.jeopardy.view(puzzle(), puzzle().variants[0], 1);
  const host = paint(J().merge(v1, undefined, { standings: J().standings(n, 2) }));
  const rows = nodes(host).filter((x) => /^bj-standing( |$)/.test(x.className));
  assert.deepEqual(rows.map((r) => texts(r).join(' ').trim()), ['Team B 4', 'Team A 0']);
  assert.match(rows[0].className, /leader/);
  assert.doesNotMatch(rows[1].className, /leader/);
});

test('an unmerged board view paints no clue, answer or reference', () => {
  const all = texts(paint(view0())).join('|');
  assert.doesNotMatch(all, / clue \d|Ans\d|Ref \d/);
});

// ---- The validator ----

require('../tools/validate.js');
function deckOf(mutate) {
  const cats = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].map((name, c) => ({
    name, tiles: [1, 2, 3, 4, 5].map((value) => ({ value, clue: name + ' clue ' + value, answer: 'Ans' + c + value, ref: 'R' })) }));
  const p = { id: 'bj-01', answer: 'Board 1', type: 'jeopardy', double: { category: 3, value: 4 }, categories: cats };
  if (mutate) { mutate(p); }
  return { id: 'x', languages: ['en'], puzzles: [p] };
}
const errs = (m) => BG.validate.validate(deckOf(m)).errors;

test('the validator passes a good board and names each way a board can be wrong', () => {
  assert.deepEqual(errs(), []);
  assert.match(errs((p) => { p.categories = p.categories.slice(0, 1); }).join(), /two to six categories/);
  assert.match(errs((p) => { p.categories[1].name = ' '; }).join(), /category 2: needs a name/);
  assert.match(errs((p) => { p.categories[0].tiles.pop(); }).join(), /five tiles/);
  assert.match(errs((p) => { p.categories[0].tiles[1].value = 3; }).join(), /tile 2: must be worth 2/);
  assert.match(errs((p) => { p.categories[0].tiles[0].clue = ''; }).join(), /needs a clue/);
  assert.match(errs((p) => { p.categories[0].tiles[0].answer = ''; }).join(), /needs an answer/);
  assert.match(errs((p) => { delete p.double; }).join(), /one Double/);
  assert.match(errs((p) => { p.double = { category: 6, value: 1 }; }).join(), /one Double/);
  assert.match(errs((p) => { p.double = { category: 2, value: 0 }; }).join(), /one Double/);
});

test('a clue or category that contains its own answer, in either form, is an error', () => {
  assert.match(errs((p) => { p.categories[0].tiles[2].clue = 'It was Ans03, of course'; }).join(), /clue contains its own answer "Ans03"/);
  assert.match(errs((p) => {
    p.categories[1].tiles[0].answer = 'Melita (Malta)';
    p.categories[1].tiles[0].clue = 'Paul was shipwrecked on Malta';
  }).join(), /"Malta"/);
  assert.match(errs((p) => { p.categories[4].name = 'ALL ABOUT ANS41'; }).join(), /category contains the answer/);
  // A whole word only, and a leading article does not count: "The Jordan" is "Jordan".
  assert.deepEqual(errs((p) => { p.categories[0].tiles[0].answer = 'Dan'; p.categories[0].tiles[0].clue = 'Daniel was there'; }), []);
  assert.match(errs((p) => { p.categories[0].tiles[0].answer = 'The Jordan'; p.categories[0].tiles[0].clue = 'Baptized in the Jordan?'; }).join(), /"Jordan"/);
  assert.match(errs((p) => { p.categories[0].tiles[0].answer = '30'; p.categories[0].tiles[0].clue = 'Judas took 30 pieces'; }).join(), /"30"/);
});

// ---- The Game Master page ----

test('the Game Master row carries every clue with its answer, value and reference, and marks the Double', () => {
  require('../core/gm.js');
  const rows = BG.gm.rows(deckOf());
  assert.equal(rows.length, 1);
  assert.equal(rows[0].working, 'ONE · TWO · THREE · FOUR · FIVE');
  const cats = rows[0].jeopardy[0];
  assert.equal(cats.length, 5);
  assert.deepEqual(cats[2].tiles[3], { value: 4, clue: 'THREE clue 4', answer: 'Ans24', ref: 'R', double: true });
  const doubles = [].concat(...cats.map((c) => c.tiles)).filter((t) => t.double);
  assert.equal(doubles.length, 1);
  // Other decks' rows carry an empty list.
  assert.deepEqual(BG.gm.rows({ id: 'y', puzzles: [{ id: 'q-1', answer: 'X', type: 'text', prompt: 'P' }] })[0].jeopardy, []);
});
