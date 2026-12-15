/*
 * Build games/name-that-hymn/deck.js from what fetch-name-that-hymn.js fetched.
 *
 *   node tools/make-name-that-hymn.js
 *
 * GENERATED, because every part of a card is a fact: the notes, the number in
 * the hymnal, the title and the first line. Nothing here is typed in. The
 * hymns are chosen in tools/name-that-hymn-hymns.json; their scores and their
 * hymnal pages were fetched and committed; this turns them into a deck
 * offline. tests/name-that-hymn.test.js checks the result against the sources
 * independently.
 *
 * THE NOTES are the Open Hymnal score's melody, converted by abc-melody.js,
 * from the first note up to the end of the FIRST LINE OF THE WORDS - found by
 * reading verse 1 under the notes until the hymnal's first line has been sung.
 * A first line shorter than ten notes is too little to stand as "the whole
 * first phrase" after an eight-note stage, so the phrase runs on to the end of
 * the second line. Notes still held after the last word (a tie, a melisma) are
 * part of the phrase. The game plays the first four notes, then eight, then
 * the phrase.
 *
 * THE NUMBER, TITLE AND FIRST LINE are the hymnal's, from its own page. The
 * tempo is the score's (Q:), in quarter notes a minute, capped at MAX_BPM.
 *
 * This STOPS rather than build a card that might be wrong: if verse 1 in the
 * score does not sing the hymnal's first line, there is no phrase to cut.
 *
 * Deterministic: same input, same deck, same ids. An id is printed on the
 * projector, so a rebuild must not renumber anything that did not change.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { parseTune, melody } = require('./abc-melody.js');

const ROOT = path.join(__dirname, '..');
const HYMNS = path.join(ROOT, 'tools', 'name-that-hymn-hymns.json');
const SOURCE = path.join(ROOT, 'tools', 'name-that-hymn-source.json');
const TARGET = path.join(ROOT, 'games', 'name-that-hymn', 'deck.js');

const MIN_PHRASE = 10;
// The fastest a phrase is played, in quarter notes a minute. A score's tempo
// is an editor's marking, and some are brisk for a congregation in full voice
// (Azmon: a half note at 100, which is 200 here). A room hearing four notes
// cold needs time to place them, so nothing plays faster than this; a slower
// score keeps its own tempo.
const MAX_BPM = 120;

// The scores are ISO-8859-1 where they need an accent (blessèd) and plain ASCII
// otherwise; a score that is valid UTF-8 is read as UTF-8.
function decode(buffer) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buffer); }
  catch (e) { return buffer.toString('latin1'); }
}

function readScore(file) {
  return decode(fs.readFileSync(path.join(ROOT, file)));
}

// Words as the room sings them, for comparing two printings of one line:
// lower case, no accents, no punctuation, no apostrophes.
function words(text) {
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/['\u2019`]/g, '').replace(/[^a-z]+/g, ' ').trim().split(' ').filter(Boolean);
}

// Two printings of one word: the same, or one is the other with letters left
// out - pow'r for power, ev'ry for every. A different word is not the same.
function sameWord(a, b) {
  function within(short, long) {
    let j = 0;
    for (const c of long) { if (c === short[j]) { j++; } }
    return j === short.length;
  }
  return a === b || (a[0] === b[0] && (within(a, b) || within(b, a)));
}

// How many notes of the melody it takes to sing `line` (words). Throws if the
// score's verse 1 sings something else.
function notesToSing(mel, line, label) {
  const want = words(line);
  const sung = [];
  let current = '';
  for (let i = 0; i < mel.length; i++) {
    const n = mel[i];
    if (n.syl) {
      current += n.syl;
      if (n.wordEnd) { words(current).forEach(function (w) { sung.push(w); }); current = ''; }
    }
    if (sung.length >= want.length) {
      const got = sung.slice(0, want.length);
      if (!got.every(function (w, k) { return sameWord(w, want[k]); })) {
        throw new Error(label + ': the score sings "' + got.join(' ') + '", the hymnal "'
          + want.join(' ') + '"');
      }
      let end = i + 1;
      while (end < mel.length && !mel[end].syl && mel[end].midi !== null) { end++; }
      return end;
    }
  }
  throw new Error(label + ': the score runs out before "' + line + '" is sung');
}

function sounding(notes) { return notes.filter(function (n) { return n.midi !== null; }).length; }

// Who wrote the tune and when, as the score credits it, for the Game Master:
// the tune's name (or names), then the rest of the Music line up to where the
// harmony (the Setting) is credited. "Nicaea - John Bacchus Dykes, 1861";
// "It Is Well / Ville Du Havre - Philip P. Bliss, 1876". A tune the score
// calls 'untitled' is credited to its composer alone. A Music line that names
// the tune and nobody else is finished by the score's next credit line, which
// says where it came from ("traditional Welsh ...").
function musicCredit(abcText) {
  const lines = abcText.split(/\r?\n/);
  let at = -1;
  let rest = null;
  lines.forEach(function (l, i) {
    const m = /^C:.*?Music(?: and Setting)?:\s*(.*)$/.exec(l);
    if (m && at === -1) { at = i; rest = m[1]; }
  });
  if (at === -1) { throw new Error('a score with no Music line'); }
  const tidy = function (s) { return s.split(/\s+Setting:/)[0].replace(/\s+/g, ' ').trim().replace(/\.$/, ''); };
  let text = tidy(rest);
  const names = [];
  for (;;) {
    const m = /^'([^']*)'\s*(?:(?:or|,)\s*(?=')|,\s*)?/.exec(text);
    if (!m) { break; }
    if (m[1].toLowerCase() !== 'untitled') { names.push(m[1]); }
    text = text.slice(m[0].length).trim();
  }
  text = text.replace(/^by\s+/, '');
  if (!text && /^C:/.test(lines[at + 1] || '') && !/copyright|Words:|Setting:/.test(lines[at + 1])) {
    text = tidy(lines[at + 1].replace(/^C:\s*/, ''));
  }
  const tune = names.join(' / ');
  if (!tune && !text) { throw new Error('a Music line that credits nothing'); }
  return tune && text ? tune + ' \u2014 ' + text : (tune || text);
}

function firstLines(hymn, chosen) {
  if (chosen.lines) { return chosen.lines; }
  return hymn.verse1.slice(0, 2);
}

function pad(n) { return (n < 10 ? '0' : '') + n; }

// The first phrase of a hymn: its melody from the first note to the end of
// the first line of the words, or of the second where the first is under ten
// notes. `hymn` is its fetched record (title, verse1), `choice` its entry in
// name-that-hymn-hymns.json, `text` its score. Used here and by the fetch
// step, which needs to know how many notes to check against the hymnal.
function phraseOf(hymn, choice, text) {
  const tune = parseTune(text);
  const mel = melody(tune);
  const lines = firstLines(hymn, choice);
  const label = choice.number + ' ' + hymn.title;
  let end = notesToSing(mel, lines[0], label);
  if (sounding(mel.slice(0, end)) < MIN_PHRASE) {
    end = notesToSing(mel, lines[0] + ' ' + lines[1], label);
  }
  const phrase = mel.slice(0, end);
  if (sounding(phrase) < MIN_PHRASE) { throw new Error(label + ': the first phrase is too short'); }
  return { tune: tune, lines: lines, phrase: phrase };
}

function build() {
  const chosen = JSON.parse(fs.readFileSync(HYMNS, 'utf8')).hymns;
  const src = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  return chosen.map(function (c, i) {
    const hymn = src.hymns.filter(function (h) { return h.number === c.number; })[0];
    if (!hymn) { throw new Error('hymn ' + c.number + ' was not fetched'); }
    const text = readScore(hymn.abc.file);
    const got = phraseOf(hymn, c, text);
    return {
      id: 'nh-' + pad(i + 1),
      answer: hymn.title,
      difficulty: c.difficulty,
      number: c.number,
      firstLine: got.lines[0],
      music: musicCredit(text),
      // The score's tempo, but never faster than the room can follow.
      bpm: Math.min(got.tune.tempo, MAX_BPM),
      notes: got.phrase.map(function (n) { return [n.midi, n.beats]; }),
    };
  });
}

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function render(puzzles, header) {
  const lines = [];
  lines.push(header);
  lines.push('window.DECK = {');
  lines.push("  id: 'name-that-hymn',");
  lines.push("  title: 'Name That Hymn',");
  lines.push("  idPrefix: 'nh',   // shown on the projector, so it must never hint the answer");
  lines.push('  shuffle: true,');
  lines.push('  sessionSize: 8,');
  lines.push("  languages: ['en'],");
  lines.push('  howToPlay: [');
  lines.push("    'Listen. The first few notes of a hymn from our hymnal play. Shout its name when you know it.',");
  lines.push("    'Space plays more of it, then the whole first line, then the answer. P plays the notes again.',");
  lines.push('  ],');
  lines.push('  credits: {');
  lines.push("    en: 'Melodies from the Open Hymnal Project \\u2014 public domain. Numbers from the Seventh-day Adventist Hymnal (1985).',");
  lines.push('  },');
  lines.push('  puzzles: [');
  puzzles.forEach(function (p) {
    lines.push("    { id: '" + p.id + "', answer: '" + esc(p.answer) + "', difficulty: " + p.difficulty + ',');
    lines.push("      type: 'hymn', number: " + p.number + ', bpm: ' + p.bpm + ',');
    lines.push("      firstLine: '" + esc(p.firstLine) + "',");
    lines.push("      music: '" + esc(p.music) + "',");
    lines.push('      notes: ' + JSON.stringify(p.notes) + ' },');
  });
  lines.push('  ],');
  lines.push('};');
  return lines.join('\n') + '\n';
}

const HEADER = `/*
 * Name That Hymn - the deck.
 *
 * GENERATED. Do not edit by hand: run
 *
 *     node tools/make-name-that-hymn.js
 *
 * after changing tools/name-that-hymn-hymns.json (which hymns) or re-running
 * tools/fetch-name-that-hymn.js (the sources). Nothing below was typed in:
 *
 *  - notes: [MIDI pitch, length in quarter notes], the melody of the Open
 *    Hymnal Project's score, from the first note to the end of the first line
 *    of the words (or the second, where the first is under ten notes). The
 *    scores are committed in tools/name-that-hymn-source/.
 *  - bpm: the score's own tempo, in quarter notes a minute - but never more
 *    than 120, so no opening rushes past the room.
 *  - number, answer, firstLine: the Seventh-day Adventist Hymnal (1985), from
 *    the Advent Hymnals project's copy of it.
 *  - music: the tune's name and its composer, as the score credits them. For
 *    the Game Master.
 *
 * Every hymn here is in the public domain, tune and words: published before
 * 1929, by a composer, author and translator who died more than seventy years
 * ago. tests/name-that-hymn.test.js checks that from each score's own dates,
 * checks every note against the score, and checks the opening against the
 * hymnal's own melody, so a hymn the church sings to a different tune cannot
 * slip in.
 */`;

if (require.main === module) {
  const deck = render(build(), HEADER);
  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, deck);
  console.log('wrote ' + path.relative(process.cwd(), TARGET));
}

module.exports = { build, render, HEADER, words, sameWord, decode, musicCredit, phraseOf, MAX_BPM };
