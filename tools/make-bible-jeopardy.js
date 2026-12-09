/*
 * Build games/bible-jeopardy/deck.js from tools/bible-jeopardy-boards.json.
 *
 *   node tools/make-bible-jeopardy.js
 *
 * GENERATED, for the reason the other scripture decks are: a room notices a
 * Bible fact that is wrong. The boards are written by hand in
 * tools/bible-jeopardy-boards.json, each tile with the verses that prove it;
 * tools/fetch-bible-jeopardy.js fetches those verses; this turns the boards
 * into the deck offline, dropping the proofs (they are for the test, not the
 * projector). tests/bible-jeopardy.test.js checks the deck is exactly this
 * output and every tile against the fetched verses.
 *
 * One board is one puzzle (bj-01, bj-02, ...), and a round is one board.
 * Deterministic: same input, same deck, same ids.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BOARDS = path.join(ROOT, 'tools', 'bible-jeopardy-boards.json');
const TARGET = path.join(ROOT, 'games', 'bible-jeopardy', 'deck.js');

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function pad(n) { return (n < 10 ? '0' : '') + n; }

function build() {
  const doc = JSON.parse(fs.readFileSync(BOARDS, 'utf8'));
  return doc.boards.map((b, i) => ({
    id: 'bj-' + pad(i + 1),
    answer: 'Board ' + (i + 1),
    difficulty: 2,
    double: { category: b.double.category, value: b.double.value },
    categories: b.categories.map((c) => ({
      name: c.name,
      tiles: c.tiles.map((t) => ({ value: t.value, clue: t.clue, answer: t.answer, ref: t.ref })),
    })),
  }));
}

function render(puzzles, header) {
  const lines = [];
  lines.push(header);
  lines.push('window.DECK = {');
  lines.push("  id: 'bible-jeopardy',");
  lines.push("  title: 'Bible Jeopardy',");
  lines.push("  idPrefix: 'bj',   // shown on the projector, so it must never hint the answer");
  lines.push('  shuffle: true,');
  lines.push('  // One board is a whole round.');
  lines.push('  sessionSize: 1,');
  lines.push("  // The game is two or more teams, and every tile is scored to one of them.");
  lines.push("  teams: 'required',");
  lines.push("  languages: ['en'],");
  lines.push('  howToPlay: [');
  lines.push("    'Teams take turns choosing a tile: a category and a value from 1 to 5. Arrows and Enter, or a click, open it.',");
  lines.push("    'Read the clue. The first team to answer right gets the points: the driver presses its letter. One tile is a Double, worth twice.',");
  lines.push('  ],');
  lines.push('  versions: {');
  lines.push("    en: 'King James Version',");
  lines.push('  },');
  lines.push('  credits: {');
  lines.push("    en: 'Scripture taken from the King James Version \\u2014 public domain.',");
  lines.push('  },');
  lines.push('  puzzles: [');
  puzzles.forEach((p) => {
    lines.push('    {');
    lines.push("      id: '" + p.id + "', answer: '" + esc(p.answer) + "', difficulty: " + p.difficulty + ',');
    lines.push("      type: 'jeopardy',");
    lines.push('      double: { category: ' + p.double.category + ', value: ' + p.double.value + ' },');
    lines.push('      categories: [');
    p.categories.forEach((c) => {
      lines.push("        { name: '" + esc(c.name) + "', tiles: [");
      c.tiles.forEach((t) => {
        lines.push('          { value: ' + t.value + ", clue: '" + esc(t.clue) + "',");
        lines.push("            answer: '" + esc(t.answer) + "', ref: '" + esc(t.ref) + "' },");
      });
      lines.push('        ] },');
    });
    lines.push('      ],');
    lines.push('    },');
  });
  lines.push('  ],');
  lines.push('};');
  return lines.join('\n') + '\n';
}

const HEADER = `/*
 * Bible Jeopardy - the deck.
 *
 * GENERATED. Do not edit by hand: run
 *
 *     node tools/make-bible-jeopardy.js
 *
 * after changing tools/bible-jeopardy-boards.json (the boards, and the verses
 * that prove each tile), and re-run tools/fetch-bible-jeopardy.js if a proof
 * changed. A test checks every tile against the verses it fetched.
 *
 * THE GAME. A board of five categories, each with five tiles worth 1 to 5.
 * A team picks a tile; the driver opens it (arrows and Enter, or a click),
 * reads the clue, shows the answer and its reference, and gives the tile's
 * value to the team that got it with A, B, C... One tile on each board is the
 * Double: a DOUBLE! screen first, and it scores twice. Backspace takes back the
 * last award. When every tile is used, the standings.
 *
 * THE RULES FOR A BOARD
 *  - Within a category, a higher value is a harder clue.
 *  - Every clue is from the KJV: a quoted line is the KJV word for word, and a
 *    clue in our own words says only what its verses say.
 *  - No answer twice on a board; no clue twice in the deck.
 *  - The Double is never on a 1 or a 2.
 */`;

if (require.main === module) {
  const puzzles = build();
  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, render(puzzles, HEADER));
  console.log('wrote ' + puzzles.length + ' boards to ' + path.relative(ROOT, TARGET));
}

module.exports = { build, render, HEADER };
