/*
 * The melody of an ABC tune, note by note, with the first verse under it.
 *
 *   const { parseTune, melody } = require('./abc-melody.js');
 *
 * Name That Hymn plays the opening of a hymn, so it needs the TUNE as data: a
 * pitch and a length for every note. Those notes are converted from a
 * public-domain score (the Open Hymnal's ABC files, see
 * fetch-name-that-hymn.js), never typed in from memory. This file is the
 * conversion. It is pure - text in, notes out - so the tests can run it on the
 * committed scores and check the deck against what comes out.
 *
 * It reads the subset of ABC 2.1 those scores use, and STOPS on anything else
 * rather than guess: a guessed note is a wrong note in front of a room.
 *
 *  - The melody is the FIRST voice the header declares (the Open Hymnal's
 *    soprano). Where that voice is written in chords - two parts on one staff -
 *    the melody is the top note.
 *  - Pitch: C is middle C (MIDI 60), c an octave up, `,` and `'` move octaves.
 *    The key signature (K:) applies unless an accidental is written; a written
 *    accidental holds to the end of its bar for that letter in that octave; a
 *    note tied across a bar line keeps the pitch it was tied from.
 *  - Length: the L: unit times the written multiplier (2, /, //, 3/2, /4 ...),
 *    broken rhythm (> <) and triplets (3. Lengths are fractions of a whole
 *    note, kept exact.
 *  - Words: the first `w:` line under each line of melody is verse 1. Each
 *    syllable goes to the next note; `*` skips a note, `_` holds the last
 *    syllable over one, `-` splits a word, `~` joins words under one note,
 *    `|` jumps to the next bar. That alignment is what decides where the
 *    first line of the words - the first phrase - ends.
 */
'use strict';

const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ORDER_OF_SHARPS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const TONIC_FIFTHS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7,
  F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 };
const MODE_SHIFT = { '': 0, maj: 0, ion: 0, m: -3, min: -3, aeo: -3, mix: -1,
  dor: -2, phr: -4, lyd: 1, loc: -5 };

// ---- fractions -------------------------------------------------------------
function gcd(a, b) { return b ? gcd(b, a % b) : Math.abs(a); }
function frac(n, d) {
  if (d === 0) { throw new Error('a length divided by zero'); }
  const g = gcd(n, d) || 1;
  return [n / g * (d < 0 ? -1 : 1), Math.abs(d / g)];
}
function mul(a, b) { return frac(a[0] * b[0], a[1] * b[1]); }
function add(a, b) { return frac(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); }
function value(f) { return f[0] / f[1]; }

function parseFraction(text) {
  const m = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(text);
  if (!m) { throw new Error('not a fraction: "' + text + '"'); }
  return frac(Number(m[1]), Number(m[2]));
}

// ---- key signatures --------------------------------------------------------
// The accidental each letter carries in a key: { F: 1, C: 1 } for D major.
function keySignature(text) {
  const t = String(text).replace(/%.*$/, '').trim();
  if (t === '' || /^none$/i.test(t)) { return {}; }
  const m = /^([A-G])([#b]?)\s*([A-Za-z]*)\s*$/.exec(t);
  if (!m) { throw new Error('key signature not understood: "' + text + '"'); }
  const tonic = m[1] + m[2];
  const mode = m[3].toLowerCase().slice(0, 3);
  const shift = MODE_SHIFT[mode === 'm' || m[3] === 'm' ? 'm' : mode];
  if (shift === undefined) { throw new Error('mode not understood: "' + text + '"'); }
  if (TONIC_FIFTHS[tonic] === undefined) { throw new Error('tonic not understood: "' + text + '"'); }
  const fifths = TONIC_FIFTHS[tonic] + shift;
  const out = {};
  if (fifths > 0) {
    ORDER_OF_SHARPS.slice(0, fifths).forEach(function (l) { out[l] = 1; });
  } else if (fifths < 0) {
    ORDER_OF_SHARPS.slice().reverse().slice(0, -fifths).forEach(function (l) { out[l] = -1; });
  }
  return out;
}

// Q: as quarter notes a minute. "1/4=110" is 110; "1/2=60" is 120; a bare
// number counts in units of L.
function tempoOf(text, unit) {
  const t = String(text).replace(/%.*$/, '').replace(/"[^"]*"/g, '').trim();
  let m = /^(\d+\s*\/\s*\d+)\s*=\s*(\d+)$/.exec(t);
  if (m) { return Number(m[2]) * value(parseFraction(m[1])) * 4; }
  m = /^(\d+)$/.exec(t);
  if (m) { return Number(m[1]) * value(unit) * 4; }
  throw new Error('tempo not understood: "' + text + '"');
}

// ---- the words -------------------------------------------------------------
// One w: line as a list of events, each taking one note unless it is a bar.
function lyricEvents(text) {
  const out = [];
  let syl = null;
  let prev = ' ';
  function end(wordEnd) {
    if (syl !== null) { out.push({ syl: syl, wordEnd: wordEnd }); syl = null; return true; }
    return false;
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\' && text[i + 1] === '-') { syl = (syl || '') + '-'; i++; prev = 'x'; continue; }
    if (/\s/.test(ch)) { end(true); prev = ch; continue; }
    if (ch === '-') {
      // After a syllable it splits the word; after a space or another hyphen
      // it is a note with no new syllable.
      if (!end(false) && (prev === '-' || /\s/.test(prev))) { out.push({ skip: true }); }
      prev = ch; continue;
    }
    if (ch === '_') { end(true); out.push({ hold: true }); prev = ch; continue; }
    if (ch === '*') { end(true); out.push({ skip: true }); prev = ch; continue; }
    if (ch === '|') { end(true); out.push({ bar: true }); prev = ch; continue; }
    if (ch === '~') { syl = (syl || '') + ' '; prev = ch; continue; }
    syl = (syl || '') + ch;
    prev = ch;
  }
  end(true);
  return out;
}

// A verse number ("1.") is printed before the first syllable; it is not sung.
function stripVerseNumber(syl) { return syl.replace(/^\d+\.\s*/, ''); }

// ---- the music -------------------------------------------------------------
function bodyLineNotes(line, state) {
  const notes = [];
  let i = 0;
  let tuplet = null;     // { left, ratio }
  let broken = null;     // multiplier waiting for the next note
  function lengthAt() {
    const m = /^(\d*)((?:\/+)(\d*))?/.exec(line.slice(i));
    i += m[0].length;
    let f = frac(m[1] ? Number(m[1]) : 1, 1);
    if (m[2]) {
      const slashes = /\/+/.exec(m[2])[0].length;
      if (m[3]) {
        if (slashes !== 1) { throw new Error('length not understood near "' + line.slice(i - 6, i + 6) + '"'); }
        f = mul(f, frac(1, Number(m[3])));
      } else {
        f = mul(f, frac(1, Math.pow(2, slashes)));
      }
    }
    return f;
  }
  function pitchAt() {
    const m = /^(\^\^|\^|__|_|=)?([A-Ga-g])([,']*)/.exec(line.slice(i));
    if (!m) { return null; }
    i += m[0].length;
    const upper = m[2].toUpperCase();
    let octave = m[2] === upper ? 0 : 1;
    m[3].split('').forEach(function (c) { octave += c === "'" ? 1 : -1; });
    const slot = upper + octave;
    let acc;
    if (m[1]) {
      acc = { '^^': 2, '^': 1, '__': -2, '_': -1, '=': 0 }[m[1]];
      state.barAccidentals[slot] = acc;
    } else if (state.barAccidentals[slot] !== undefined) {
      acc = state.barAccidentals[slot];
    } else {
      acc = state.key[upper] || 0;
    }
    return { slot: slot, midi: 60 + 12 * octave + LETTER[upper] + acc, explicit: !!m[1] };
  }
  function place(note) {
    let len = mul(note.len, state.unit);
    if (broken) { len = mul(len, broken); broken = null; }
    if (tuplet) {
      len = mul(len, tuplet.ratio);
      tuplet.left -= 1;
      if (tuplet.left === 0) { tuplet = null; }
    }
    note.len = len;
    note.bar = state.bar;
    // A note tied over a bar line keeps the pitch it was tied from, even with
    // no accidental written: ABC's rule, and the only reading that is a tie.
    const from = state.tiedOverBar;
    if (from && note.midi !== null && !note.explicit && from.slot === note.slot) {
      note.midi = from.midi;
    }
    state.tiedOverBar = null;
    notes.push(note);
    state.last = note;
  }
  while (i < line.length) {
    const ch = line[i];
    if (/\s/.test(ch) || ch === '`' || ch === 'y' || ch === '$') { i++; continue; }
    if (ch === '%') { break; }
    if (ch === '\\') { i++; continue; }
    if (ch === '"') { const j = line.indexOf('"', i + 1); if (j < 0) { throw new Error('unclosed "'); } i = j + 1; continue; }
    if (ch === '!' || ch === '+') {
      const j = line.indexOf(ch, i + 1);
      if (j < 0) { throw new Error('unclosed decoration'); }
      i = j + 1; continue;
    }
    if (ch === '{') { const j = line.indexOf('}', i); i = j + 1; continue; }
    if (/[HIJKLMNOPQRSTUVWXYuv~.]/.test(ch)) {
      // Decorations and staccato dots: nothing to play.
      i++; continue;
    }
    if (ch === '(') {
      const m = /^\((\d)(?::(\d*))?(?::(\d*))?/.exec(line.slice(i));
      if (m) {
        const p = Number(m[1]);
        const q = m[2] ? Number(m[2]) : ({ 2: 3, 3: 2, 4: 3, 6: 2 })[p];
        if (!q) { throw new Error('tuplet not understood: ' + m[0]); }
        tuplet = { left: m[3] ? Number(m[3]) : p, ratio: frac(q, p) };
        i += m[0].length; continue;
      }
      i++; continue;
    }
    if (ch === ')') { i++; continue; }
    if (ch === '-') {
      if (!state.last) { throw new Error('a tie with no note before it'); }
      state.last.tie = true;
      i++; continue;
    }
    if (ch === '>' || ch === '<') {
      let n = 0;
      while (line[i] === ch) { n++; i++; }
      const longer = frac(Math.pow(2, n + 1) - 1, Math.pow(2, n));
      const shorter = frac(1, Math.pow(2, n));
      if (!state.last) { throw new Error('broken rhythm with no note before it'); }
      // The note before has already been placed at its written length.
      state.last.len = mul(state.last.len, ch === '>' ? longer : shorter);
      broken = ch === '>' ? shorter : longer;
      continue;
    }
    if (ch === '[' && /^\[[A-Za-z]:/.test(line.slice(i))) {
      const j = line.indexOf(']', i);
      inlineField(line.slice(i + 1, j), state);
      i = j + 1; continue;
    }
    if (ch === '[' && /^\[\d/.test(line.slice(i))) {
      throw new Error('a numbered ending in the melody: not read');
    }
    if (ch === '|' || ch === ':' || (ch === '[' && line[i + 1] === '|')) {
      const m = /^(\[\||:*\|+[\]:]*|::|:+)/.exec(line.slice(i));
      if (/:/.test(m[0])) { state.repeats = true; }
      i += m[0].length;
      if (/^\d/.test(line.slice(i))) { throw new Error('a numbered ending in the melody: not read'); }
      state.bar += 1;
      state.barAccidentals = {};
      if (state.last && state.last.tie) { state.tiedOverBar = state.last; }
      continue;
    }
    if (ch === '[') {
      // A chord: two parts on one staff. The melody is the top note.
      i++;
      const chord = [];
      while (line[i] !== ']') {
        if (i >= line.length) { throw new Error('unclosed chord'); }
        if (line[i] === '-') { chord.tie = true; i++; continue; }
        const p = pitchAt();
        if (!p) { throw new Error('chord not understood near "' + line.slice(i, i + 8) + '"'); }
        p.len = lengthAt();
        chord.push(p);
      }
      i++;
      const outer = lengthAt();
      const top = chord.reduce(function (a, b) { return b.midi > a.midi ? b : a; });
      const note = { midi: top.midi, slot: top.slot, explicit: top.explicit,
        len: mul(chord[0].len, outer), chord: true };
      place(note);
      if (chord.tie) { note.tie = true; }
      continue;
    }
    if (ch === 'z' || ch === 'x') {
      i++;
      place({ midi: null, slot: null, len: lengthAt() });
      continue;
    }
    if (ch === 'Z') { throw new Error('a multi-bar rest in the melody: not read'); }
    if (/[\^_=A-Ga-g]/.test(ch)) {
      const p = pitchAt();
      if (!p) { throw new Error('note not understood near "' + line.slice(i, i + 8) + '"'); }
      p.len = lengthAt();
      place(p);
      continue;
    }
    throw new Error('not understood: "' + ch + '" in "' + line.trim().slice(0, 60) + '"');
  }
  if (tuplet) { throw new Error('a triplet runs past the end of a line'); }
  return notes;
}

function inlineField(text, state) {
  const m = /^([A-Za-z]):\s*(.*)$/.exec(text.trim());
  if (!m) { return; }
  const field = m[1];
  const rest = m[2];
  if (field === 'Q') { if (state.tempo === null) { state.tempo = tempoOf(rest, state.unit); } }
  else if (field === 'K') { state.key = keySignature(rest); }
  else if (field === 'L') { state.unit = parseFraction(rest.replace(/%.*$/, '')); }
  else if (field === 'V') { state.voice = rest.trim().split(/\s+/)[0]; }
}

function parseTune(text) {
  const lines = String(text).replace(/\r/g, '').split('\n');
  const start = lines.findIndex(function (l) { return /^X:/.test(l); });
  if (start < 0) { throw new Error('no X: line'); }
  const header = { title: null, meter: null };
  const state = { unit: null, key: null, tempo: null, voice: null, bar: 0,
    barAccidentals: {}, last: null, tiedOverBar: null, repeats: false };
  let melodyVoice = null;
  let i = start + 1;
  // The header: everything up to and including K:.
  for (; i < lines.length; i++) {
    const l = lines[i];
    const m = /^([A-Za-z]):\s*(.*)$/.exec(l);
    if (!m) { continue; }
    if (m[1] === 'T' && header.title === null) { header.title = m[2].trim(); }
    if (m[1] === 'M') { header.meter = m[2].replace(/%.*$/, '').trim(); }
    if (m[1] === 'L') { state.unit = parseFraction(m[2].replace(/%.*$/, '')); }
    if (m[1] === 'Q') { state.tempo = tempoOf(m[2], state.unit || frac(1, 8)); }
    if (m[1] === 'V' && melodyVoice === null) { melodyVoice = m[2].trim().split(/\s+/)[0]; }
    if (m[1] === 'K') { state.key = keySignature(m[2]); i++; break; }
  }
  if (!state.key) { throw new Error('no K: line'); }
  if (!state.unit) { state.unit = frac(1, 8); }
  const notes = [];
  let lineNotes = null;   // the melody's notes on the most recent line
  let verseTaken = true;  // whether that line's verse 1 has been read
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*$/.test(l)) { continue; }
    if (/^X:/.test(l)) { break; }
    if (/^%/.test(l)) { continue; }
    if (/^w:/.test(l)) {
      if (lineNotes && !verseTaken) { align(lineNotes, lyricEvents(l.slice(2))); verseTaken = true; }
      continue;
    }
    const field = /^([A-Za-z]):\s*(.*)$/.exec(l);
    if (field) {
      if (field[1] === 'V') { state.voice = field[2].trim().split(/\s+/)[0]; }
      else if (field[1] === 'K' || field[1] === 'L' || field[1] === 'Q') {
        inlineField(field[1] + ':' + field[2], state);
      }
      continue;
    }
    // A music line, perhaps starting with [V: ...].
    let body = l;
    const v = /^\s*\[V:\s*([^\]\s]+)[^\]]*\]/.exec(body);
    if (v) { state.voice = v[1]; body = body.slice(v[0].length); }
    if (melodyVoice !== null && state.voice !== melodyVoice) { lineNotes = null; continue; }
    // Bars and accidentals belong to the melody voice alone.
    const got = bodyLineNotes(body, state);
    got.forEach(function (n) { notes.push(n); });
    lineNotes = got;
    verseTaken = false;
  }
  if (state.tempo === null) { throw new Error('no tempo (Q:)'); }
  return { title: header.title, meter: header.meter, tempo: state.tempo,
    repeats: state.repeats, voice: melodyVoice, notes: notes };
}

// Puts verse 1 under a line's notes. A rest takes no syllable.
function align(notes, events) {
  const sung = notes.filter(function (n) { return n.midi !== null; });
  let k = 0;
  let last = null;
  events.forEach(function (e) {
    if (e.bar) {
      if (k === 0) { return; }
      const bar = sung[k - 1].bar;
      while (k < sung.length && sung[k].bar === bar) { k++; }
      return;
    }
    if (k >= sung.length) { throw new Error('more words than notes on a line'); }
    if (e.syl !== undefined) {
      sung[k].syl = stripVerseNumber(e.syl);
      sung[k].wordEnd = e.wordEnd;
      last = sung[k];
    } else if (e.hold) {
      sung[k].held = last ? last.syl : null;
    }
    k++;
  });
}

// The notes as they are PLAYED: ties joined into one note, lengths in quarter
// notes (beats), each with the syllable sung on it, if any.
function melody(tune) {
  const out = [];
  let joining = null;
  tune.notes.forEach(function (n) {
    if (joining) {
      if (n.midi !== joining.midi) { throw new Error('a tie between two different notes'); }
      joining.len = add(joining.len, n.len);
      if (!n.tie) { joining = null; }
      return;
    }
    const note = { midi: n.midi, len: n.len, syl: n.syl || null, wordEnd: !!n.wordEnd };
    out.push(note);
    if (n.tie) { joining = note; }
  });
  return out.map(function (n) {
    return { midi: n.midi, beats: value(n.len) * 4, syl: n.syl, wordEnd: n.wordEnd };
  });
}

module.exports = { parseTune, melody, keySignature, tempoOf, lyricEvents };
