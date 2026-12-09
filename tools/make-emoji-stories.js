/*
 * Build games/emoji-stories/deck.js from tools/emoji-stories-proofs.json.
 *
 *   node tools/make-emoji-stories.js
 *
 * GENERATED, so that a card and its proof cannot drift apart: the answer, the
 * emoji, the hint and the passage are written ONCE, in the proofs file, beside
 * the verses that show each of them. The reference on screen is built here from
 * the passage and the book's name as the API gave it
 * (tools/emoji-stories-source.json, fetched by tools/fetch-picture-verses.js),
 * so it is never typed either. tests/emoji-stories.test.js checks the deck
 * equals what this writes, and checks every proof against the fetched text.
 *
 * Deterministic: same input, same deck. An id is printed on the projector, so
 * a rebuild must not renumber anything that did not change - ids live in the
 * proofs file, not here.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PROOFS = path.join(ROOT, 'tools', 'emoji-stories-proofs.json');
const SOURCE = path.join(ROOT, 'tools', 'emoji-stories-source.json');
const TARGET = path.join(ROOT, 'games', 'emoji-stories', 'deck.js');

// The book's name as the reference shows it. The API calls the book of Psalms
// "Psalms" and Revelation "Revelation of John"; a reference says Psalm 23 and
// Revelation 1, as tools/fetch-pass-it-down.js does it.
function bookLabel(name) {
  if (name === 'Psalms') { return 'Psalm'; }
  if (name === 'Revelation of John') { return 'Revelation'; }
  return name;
}

// "Jonah 1:3-17", "Genesis 5:27", "Judges 14:5-16:29".
function refOf(book, from, to) {
  const start = from[0] + ':' + from[1];
  if (from[0] === to[0] && from[1] === to[1]) { return book + ' ' + start; }
  if (from[0] === to[0]) { return book + ' ' + start + '-' + to[1]; }
  return book + ' ' + start + '-' + to[0] + ':' + to[1];
}

function bookNames() {
  const src = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  const names = {};
  src.verses.forEach((v) => { names[v.b] = bookLabel(v.book); });
  return names;
}

function build() {
  const proofs = JSON.parse(fs.readFileSync(PROOFS, 'utf8'));
  const names = bookNames();
  return proofs.cards.map((c) => {
    if (!names[c.book]) { throw new Error(c.id + ': no fetched verse names book ' + c.book); }
    return {
      id: c.id,
      answer: c.answer,
      ref: refOf(names[c.book], c.from, c.to),
      difficulty: c.difficulty,
      type: 'emoji',
      category: c.category,
      emoji: c.emoji.slice(),
      hint: c.hint,
    };
  });
}

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function render(puzzles) {
  const lines = [];
  lines.push(HEADER);
  lines.push('window.DECK = {');
  lines.push("  id: 'emoji-stories',");
  lines.push("  title: 'Emoji Stories',");
  lines.push("  idPrefix: 'es',   // shown on the projector, so it must never hint the answer");
  lines.push('  shuffle: true,');
  lines.push('  sessionSize: 10,');
  lines.push("  languages: ['en'],");
  lines.push('  howToPlay: [');
  lines.push("    'A Bible story, person or parable, told in emoji. Shout what it is.',");
  lines.push("    'Stuck? The next click gives a hint, then the answer and where to read it.',");
  lines.push('  ],');
  lines.push('  credits: {');
  lines.push("    en: 'References from the King James Version \\u2014 public domain.',");
  lines.push('  },');
  lines.push('  puzzles: [');
  puzzles.forEach((p) => {
    lines.push("    { id: '" + p.id + "', answer: '" + esc(p.answer) + "', ref: '" + esc(p.ref)
      + "', difficulty: " + p.difficulty + ',');
    lines.push("      type: 'emoji', category: '" + esc(p.category) + "',");
    lines.push('      emoji: [' + p.emoji.map((e) => "'" + esc(e) + "'").join(', ') + "], hint: '"
      + esc(p.hint) + "' },");
  });
  lines.push('  ],');
  lines.push('};');
  return lines.join('\n') + '\n';
}

const HEADER = `/*
 * Emoji Stories - the deck.
 *
 * GENERATED. Do not edit by hand: change tools/emoji-stories-proofs.json, run
 *
 *     node tools/fetch-picture-verses.js emoji-stories   (only if a proof's verse changed)
 *     node tools/make-emoji-stories.js
 *
 * THE GAME. A Bible story, person or parable told in emoji: a fish, a wave, a
 * boat - Jonah. Three screens: what kind of thing it is with the emoji; a
 * one-word hint (a word from the passage, or its book); the answer and the
 * passage to read.
 *
 * WHAT HOLDS EVERY CARD UP. Each emoji stands for words that are IN the cited
 * passage (a great fish is a fish, never a whale), the answer is shown by a
 * verse, and the hint is a word of the passage - all checked by
 * tests/emoji-stories.test.js against verses fetched from the KJV (and the WEB
 * where its wording is the one the emoji shows). Every emoji is in Unicode's
 * own list for Emoji 13.0 (tools/emoji-13.0-fully-qualified.txt), so an older
 * projector laptop can draw it, and none carries a skin tone or a gender sign.
 * God and Jesus are never drawn as a face.
 */`;

if (require.main === module) {
  const puzzles = build();
  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, render(puzzles));
  const by = { 1: 0, 2: 0, 3: 0 };
  puzzles.forEach((p) => { by[p.difficulty]++; });
  console.log('wrote ' + puzzles.length + ' cards to ' + path.relative(ROOT, TARGET)
    + '  (easy ' + by[1] + ', medium ' + by[2] + ', hard ' + by[3] + ')');
}

module.exports = { build, render, refOf, bookLabel };
