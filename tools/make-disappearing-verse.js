/*
 * Build games/disappearing-verse/deck.js from tools/disappearing-verse-source.json.
 *
 *   node tools/make-disappearing-verse.js
 *
 * GENERATED, as Pass It Down is, and for the same reason: the room is about to
 * say this verse from memory, so the one thing that must not be wrong is the
 * verse. The references are chosen in tools/disappearing-verse-verses.json, the
 * text is FETCHED by `node tools/fetch-verses.js disappearing-verse` and
 * committed, and this turns the one into the other offline. The test compares
 * every quote in the deck against the source.
 *
 * Each passage becomes ONE puzzle with two variants, English (KJV) and Tagalog
 * (Ang Dating Biblia, 1905). The puzzle's answer is the English reference; the
 * Tagalog variant's answer and reference keep the 1905 book name ("Juan 3:16").
 *
 * DIFFICULTY is how much there is to learn: the number of words in the ENGLISH
 * text - 15 or fewer is 1, 30 or fewer is 2, more is 3. The Tagalog variant of a
 * passage carries the same difficulty: it is the same puzzle.
 *
 * Deterministic: same input, same deck, same ids. An id is printed on the
 * projector and also SEEDS which words disappear, so a rebuild must not
 * renumber anything that did not change.
 */
'use strict';
const fs = require('fs');
const path = require('path');
// Pass It Down's cleaning, imported rather than copied, so the two games can
// never disagree about what counts as an edit to scripture.
const { clean } = require('./make-pass-it-down.js');

const ROOT = path.join(__dirname, '..');
const SOURCE = path.join(ROOT, 'tools', 'disappearing-verse-source.json');
const TARGET = path.join(ROOT, 'games', 'disappearing-verse', 'deck.js');

function wordCount(text) { return String(text).split(/\s+/).filter(Boolean).length; }

function bandOf(text) {
  const n = wordCount(text);
  return n <= 15 ? 1 : (n <= 30 ? 2 : 3);
}

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function pad(n) { return (n < 10 ? '0' : '') + n; }

function build() {
  const src = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  return src.verses.map((v, i) => {
    const en = clean(v.en.text);
    const fil = clean(v.fil.text);
    const difficulty = bandOf(en);
    return {
      id: 'dv-' + pad(i + 1),
      answer: v.en.ref,
      difficulty: difficulty,
      variants: [
        { type: 'fade', difficulty: difficulty, quote: en, verse: v.en.ref },
        { type: 'fade', lang: 'fil', answer: v.fil.ref, difficulty: difficulty,
          quote: fil, verse: v.fil.ref },
      ],
    };
  });
}

function render(puzzles, header) {
  const lines = [];
  lines.push(header);
  lines.push('window.DECK = {');
  lines.push("  id: 'disappearing-verse',");
  lines.push("  title: 'Disappearing Verse',");
  lines.push("  idPrefix: 'dv',   // shown on the projector, and it seeds which words hide");
  lines.push('  shuffle: true,');
  lines.push('  sessionSize: 5,');
  lines.push("  languages: ['en', 'fil'],");
  lines.push('  // A verse is learned by saying it again, so nothing is used up: every');
  lines.push('  // night can play any verse. Nothing is remembered between rounds.');
  lines.push('  remembers: false,');
  lines.push('  // The whole room says it together. Nobody wins a memory verse.');
  lines.push('  teams: false,');
  lines.push('  howToPlay: [');
  lines.push("    'A memory verse on the screen. Everyone reads it out loud together.',");
  lines.push("    'Each click hides more of its words. Say it again, filling the gaps.',");
  lines.push("    'When every word is gone, say it by heart. Then the whole verse comes back.',");
  lines.push('  ],');
  lines.push('  versions: {');
  lines.push("    en: 'King James Version',");
  lines.push("    fil: 'Ang Dating Biblia (1905)',");
  lines.push('  },');
  lines.push('  credits: {');
  lines.push("    en: 'Scripture taken from the King James Version \\u2014 public domain.',");
  lines.push("    fil: 'Ang Dating Biblia (1905) \\u2014 public domain.',");
  lines.push('  },');
  lines.push('  puzzles: [');
  puzzles.forEach((p) => {
    lines.push('    {');
    lines.push("      id: '" + p.id + "', answer: '" + esc(p.answer) + "', difficulty: " + p.difficulty + ',');
    lines.push('      variants: [');
    p.variants.forEach((v) => {
      lines.push("        { type: 'fade', " + (v.lang ? "lang: '" + v.lang + "', answer: '" + esc(v.answer) + "', " : '')
        + 'difficulty: ' + v.difficulty + ',');
      lines.push("          quote: '" + esc(v.quote) + "',");
      lines.push("          verse: '" + esc(v.verse) + "' },");
    });
    lines.push('      ],');
    lines.push('    },');
  });
  lines.push('  ],');
  lines.push('};');
  return lines.join('\n') + '\n';
}

const HEADER = `/*
 * Disappearing Verse - the deck.
 *
 * GENERATED. Do not edit by hand: run
 *
 *     node tools/make-disappearing-verse.js
 *
 * after changing tools/disappearing-verse-verses.json (which verses) or
 * re-running \`node tools/fetch-verses.js disappearing-verse\` (the text). Every
 * quote below was fetched from the KJV and from Ang Dating Biblia (1905), both
 * public domain, and none was typed. A test compares each one against
 * tools/disappearing-verse-source.json.
 *
 * THE GAME. The whole room reads a memory verse aloud together. Each click
 * hides more of its words - a quarter, a half, three quarters, all of them -
 * and the room says it again each time, filling the gaps from memory. Then the
 * whole verse comes back. Six screens. Which words hide is fixed by the
 * puzzle's id, so going back shows the same blanks, and each screen hides
 * everything the one before it did.
 *
 * DIFFICULTY is the number of words in the English passage (15 or fewer 1, 30
 * or fewer 2, more 3); the Tagalog variant of a passage carries the same.
 */`;

if (require.main === module) {
  const puzzles = build();
  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, render(puzzles, HEADER));
  const by = { 1: 0, 2: 0, 3: 0 };
  puzzles.forEach((p) => { by[p.difficulty]++; });
  console.log('wrote ' + puzzles.length + ' puzzles to ' + path.relative(ROOT, TARGET)
    + '  (short ' + by[1] + ', medium ' + by[2] + ', long ' + by[3] + ')');
}

module.exports = { build, render, bandOf, wordCount, HEADER };
