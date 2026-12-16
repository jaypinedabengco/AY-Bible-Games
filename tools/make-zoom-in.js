/*
 * Build games/zoom-in/deck.js from tools/zoom-in-art.json.
 *
 *   node tools/make-zoom-in.js
 *
 * GENERATED, for the same reason as Emoji Stories' deck: each painting's story,
 * passage, focus point and maker are written ONCE, in the art file, beside the
 * verse that shows the story and the Commons file it came from. The reference
 * is built from the passage and the book's name as the API gave it
 * (tools/zoom-in-source.json, fetched by tools/fetch-picture-verses.js).
 * tests/zoom-in.test.js checks the deck equals what this writes.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { refOf, bookLabel } = require('./make-emoji-stories.js');

const ROOT = path.join(__dirname, '..');
const ART = path.join(ROOT, 'tools', 'zoom-in-art.json');
const SOURCE = path.join(ROOT, 'tools', 'zoom-in-source.json');
const TARGET = path.join(ROOT, 'games', 'zoom-in', 'deck.js');

function bookNames() {
  const src = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  const names = {};
  src.verses.forEach((v) => { names[v.b] = bookLabel(v.book); });
  return names;
}

function build() {
  const art = JSON.parse(fs.readFileSync(ART, 'utf8'));
  const names = bookNames();
  return art.works.map((w) => {
    if (!names[w.book]) { throw new Error(w.id + ': no fetched verse names book ' + w.book); }
    return {
      id: w.id,
      answer: w.answer,
      ref: refOf(names[w.book], w.from, w.to),
      difficulty: w.difficulty,
      type: 'zoom',
      img: w.file,
      focus: w.focus.slice(),
      work: { title: w.work.title, artist: w.work.artist, year: w.work.year },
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
  lines.push("  id: 'zoom-in',");
  lines.push("  title: 'Zoom In',");
  lines.push("  idPrefix: 'zi',   // shown on the projector, so it must never hint the answer");
  lines.push('  shuffle: true,');
  lines.push('  sessionSize: 10,');
  lines.push("  languages: ['en'],");
  lines.push("  imageDirs: ['images/'],");
  lines.push('  howToPlay: [');
  lines.push("    'A famous painting of a Bible story, starting very close up. Name the story.',");
  lines.push("    'Each click zooms out: 4 points at the closest, then 3, 2, and 1 for the whole picture.',");
  lines.push('  ],');
  lines.push('  credits: {');
  lines.push("    en: 'Paintings from Wikimedia Commons, all public domain \\u2014 see CREDITS.md. "
    + "References from the King James Version.',");
  lines.push('  },');
  lines.push('  puzzles: [');
  puzzles.forEach((p) => {
    lines.push("    { id: '" + p.id + "', answer: '" + esc(p.answer) + "', ref: '" + esc(p.ref)
      + "', difficulty: " + p.difficulty + ',');
    lines.push("      type: 'zoom', img: '" + esc(p.img) + "', focus: [" + p.focus.join(', ') + '],');
    lines.push("      work: { title: '" + esc(p.work.title) + "', artist: '" + esc(p.work.artist)
      + "', year: '" + esc(p.work.year) + "' } },");
  });
  lines.push('  ],');
  lines.push('};');
  return lines.join('\n') + '\n';
}

const HEADER = `/*
 * Zoom In - the deck.
 *
 * GENERATED. Do not edit by hand: change tools/zoom-in-art.json, run
 *
 *     node tools/fetch-art.js                         (only for a new painting)
 *     node tools/fetch-picture-verses.js zoom-in      (only if a proof's verse changed)
 *     node tools/make-zoom-in.js
 *
 * THE GAME. A famous painting of a Bible story, first at 8x on one detail
 * (its focus, as fractions of the width and height), then 4x, 2x and the whole
 * picture, then the answer. A team that names it scores what the level on
 * screen is worth: 4, 3, 2, then 1.
 *
 * WHAT HOLDS EVERY PICTURE UP. Every painting is public domain on Wikimedia
 * Commons, its author and licence recorded from the Commons API
 * (tools/zoom-in-credits.json, CREDITS.md); every one was looked at, whole and
 * at its focus, before it was kept; and every story is shown by a verse of the
 * passage, fetched from the KJV - checked by tests/zoom-in.test.js.
 */`;

if (require.main === module) {
  const puzzles = build();
  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, render(puzzles));
  const by = { 1: 0, 2: 0, 3: 0 };
  puzzles.forEach((p) => { by[p.difficulty]++; });
  console.log('wrote ' + puzzles.length + ' pictures to ' + path.relative(ROOT, TARGET)
    + '  (easy ' + by[1] + ', medium ' + by[2] + ', hard ' + by[3] + ')');
}

module.exports = { build, render };
