/*
 * Build games/pass-it-down/deck.js from tools/pass-it-down-source.json.
 *
 *   node tools/make-pass-it-down.js
 *
 * GENERATED, for the reason What Came First? is: scripture is the one thing a
 * room will notice you got wrong, and the game is about it being garbled on
 * purpose. So nothing here is written by hand. The references are chosen in
 * tools/pass-it-down-verses.json, the text is FETCHED by
 * tools/fetch-pass-it-down.js and committed, and this turns the one into the
 * other offline. The test compares every quote in the deck against the source.
 *
 * Each verse becomes ONE puzzle with two variants, English (KJV) and Tagalog
 * (Ang Dating Biblia, 1905), so a round never asks for the same verse twice.
 * The puzzle's answer is the English reference; the Tagalog variant's answer is
 * the reference as the 1905 Bible names its book ("Juan 11:35").
 *
 * DIFFICULTY follows the length of the ENGLISH text, and the Tagalog variant of
 * the same verse carries the same difficulty: it is the same puzzle.
 *
 * Deterministic: same input, same deck, same ids. An id is printed on the
 * projector, so a rebuild must not renumber anything that did not change.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SOURCE = path.join(ROOT, 'tools', 'pass-it-down-source.json');
const TARGET = path.join(ROOT, 'games', 'pass-it-down', 'deck.js');

// The ONLY edits made to fetched scripture: whitespace is normalised, and the
// pilcrow (paragraph) and square-bracket (italic) marks some editions carry are
// removed. Words are never touched. Exported, so the test cleans the source
// with this same function rather than a copy that could drift from it.
function clean(text) {
  return String(text).replace(/[\u00b6\[\]]/g, '').replace(/\s+/g, ' ').trim();
}

// Under 60 characters is 1, under 120 is 2, longer is 3.
function bandOf(text) {
  const n = text.length;
  return n < 60 ? 1 : (n < 120 ? 2 : 3);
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
      id: 'pd-' + pad(i + 1),
      answer: v.en.ref,
      difficulty: difficulty,
      variants: [
        { type: 'whisper', difficulty: difficulty, quote: en, verse: v.en.ref },
        { type: 'whisper', lang: 'fil', answer: v.fil.ref, difficulty: difficulty,
          quote: fil, verse: v.fil.ref },
      ],
    };
  });
}

function render(puzzles, header) {
  const lines = [];
  lines.push(header);
  lines.push('window.DECK = {');
  lines.push("  id: 'pass-it-down',");
  lines.push("  title: 'Pass It Down',");
  lines.push("  idPrefix: 'pd',   // shown on the projector, so it must never hint the answer");
  lines.push('  shuffle: true,');
  lines.push('  sessionSize: 6,');
  lines.push("  languages: ['en', 'fil'],");
  lines.push('  // A verse is not used up by being played: a youth night plays this one');
  lines.push('  // with different lines every time. Nothing is remembered between rounds.');
  lines.push('  remembers: false,');
  lines.push('  howToPlay: [');
  lines.push("    'Make two or three lines. Only the front of each line may look at the screen.',");
  lines.push("    'A verse shows for 15 seconds, then hides itself. Whisper it down the line.',");
  lines.push("    'The last person in each line says it out loud. Then see how close it was.',");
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
      lines.push("        { type: 'whisper', " + (v.lang ? "lang: '" + v.lang + "', answer: '" + esc(v.answer) + "', " : '')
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
 * Pass It Down - the deck.
 *
 * GENERATED. Do not edit by hand: run
 *
 *     node tools/make-pass-it-down.js
 *
 * after changing tools/pass-it-down-verses.json (which verses) or re-running
 * tools/fetch-pass-it-down.js (the text). Every quote below was fetched from
 * the KJV and from Ang Dating Biblia (1905), both public domain, and none was
 * typed. A test compares each one against tools/pass-it-down-source.json.
 *
 * THE GAME. The room makes two or three lines. Only the front person of each
 * line looks at the screen, which shows a verse for fifteen seconds and then
 * hides it BY ITSELF - the only screen in the suite that moves on at zero.
 * The verse is whispered down the line, the last person says it out loud, and
 * the screen shows what it really was. Five screens: how to line up, the
 * verse, whisper, say it, the reveal.
 *
 * DIFFICULTY follows the length of the English verse (under 60 characters 1,
 * under 120 2, longer 3), and the Tagalog variant of a verse carries the same.
 *
 * No music: the clock is silent but for one beep, so the front of each line
 * knows the time is up.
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

module.exports = { build, render, clean, bandOf, HEADER };
