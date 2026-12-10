'use strict';
// The conversion from a score to the notes Name That Hymn plays. Every case is
// written out by hand here, with the answer worked out by hand, so the tests
// do not share anything with the code they check except the input.
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseTune, melody, keySignature, tempoOf, lyricEvents } = require('../tools/abc-melody.js');

function tune(body, head) {
  return ['X: 1', 'T: Test', 'M: 4/4', 'L: 1/4', 'Q: 1/4=100',
    'V: S1V1 clef=treble', 'V: S2V1 clef=bass', head || 'K: C', body].join('\n');
}
const pitches = (t) => melody(parseTune(t)).map((n) => n.midi);
const beats = (t) => melody(parseTune(t)).map((n) => n.beats);

test('pitch: C is middle C, lower case an octave up, commas and apostrophes move octaves', () => {
  assert.deepEqual(pitches(tune('[V: S1V1] C D E F | G A B c | c\' C, B,, |')),
    [60, 62, 64, 65, 67, 69, 71, 72, 84, 48, 47]);
});

test('the key signature sharpens and flattens, in major and minor and the modes', () => {
  assert.deepEqual(keySignature('D % key signature'), { F: 1, C: 1 });
  assert.deepEqual(keySignature('Eb'), { B: -1, E: -1, A: -1 });
  assert.deepEqual(keySignature('Am'), {});
  assert.deepEqual(keySignature('Dmin'), { B: -1 });
  assert.deepEqual(keySignature('Gmix'), {});
  assert.deepEqual(keySignature('Db'), { B: -1, E: -1, A: -1, D: -1, G: -1 });
  assert.throws(() => keySignature('H'), /not understood/);
  assert.deepEqual(pitches(tune('[V: S1V1] F C B E |', 'K: D')), [66, 61, 71, 64]);
  assert.deepEqual(pitches(tune('[V: S1V1] B E A D |', 'K: Ab')), [70, 63, 68, 61]);
});

test('a written accidental holds to the bar line, for that letter in that octave only', () => {
  assert.deepEqual(pitches(tune('[V: S1V1] ^F F f F | F =F F _B | B |', 'K: C')),
    [66, 66, 77, 66, 65, 65, 65, 70, 71]);
  // In D, =F cancels the key's sharp until the bar ends.
  assert.deepEqual(pitches(tune('[V: S1V1] =F F | F |', 'K: D')), [65, 65, 66]);
});

test('a note tied over a bar line keeps its pitch, accidental and all', () => {
  const m = melody(parseTune(tune('[V: S1V1] A B ^c2- | c2 d2 |', 'K: C')));
  assert.deepEqual(m.map((n) => n.midi), [69, 71, 73, 74]);
  assert.deepEqual(m.map((n) => n.beats), [1, 1, 4, 2]);
});

test('a tie joins two notes into one; a tie between different notes is refused', () => {
  assert.deepEqual(beats(tune('[V: S1V1] G2- G A | B4 |')), [3, 1, 4]);
  // Holy, Holy, Holy writes its tie with a dot in front: B.- B
  assert.deepEqual(beats(tune('[V: S1V1] B.- B B B |')), [2, 1, 1]);
  assert.throws(() => melody(parseTune(tune('[V: S1V1] G- A |'))), /different notes/);
});

test('lengths: the unit, multipliers, slashes and fractions', () => {
  assert.deepEqual(beats(tune('[V: S1V1] C2 C3/2 C/ C// C/4 C3/4 C3 |')),
    [2, 1.5, 0.5, 0.25, 0.25, 0.75, 3]);
  assert.deepEqual(beats(tune('[V: S1V1] C C2 |').replace('L: 1/4', 'L: 1/8')), [0.5, 1]);
});

test('broken rhythm and triplets', () => {
  assert.deepEqual(beats(tune('[V: S1V1] C>D E<F |')), [1.5, 0.5, 0.5, 1.5]);
  const t = beats(tune('[V: S1V1] (3CDE F |'));
  t.slice(0, 3).forEach((b) => assert.ok(Math.abs(b - 2 / 3) < 1e-12, String(b)));
  assert.equal(t[3], 1);
});

test('decorations, slurs, chord names and grace notes are not notes', () => {
  assert.deepEqual(pitches(tune('[V: S1V1] !fermata!C "G7"D (E F) {g}G .A HB !()!c |')),
    [60, 62, 64, 65, 67, 69, 71, 72]);
});

test('a rest is a note with no pitch, and takes no syllable', () => {
  const m = melody(parseTune(tune('[V: S1V1] C z D2 |\nw: one two')));
  assert.deepEqual(m.map((n) => n.midi), [60, null, 62]);
  assert.deepEqual(m.map((n) => n.syl), ['one', null, 'two']);
});

test('the melody is the first voice; other voices and their words are ignored', () => {
  const t = tune(['[V: S1V1] C D |', 'w: 1.~Ho- ly', 'w: 2.~Ve- ry',
    '[V: S2V1] C,, D,, |', '[V: S1V1] E F |', 'w: Lord God', 'w: dif- ferent'].join('\n'));
  const m = melody(parseTune(t));
  assert.deepEqual(m.map((n) => n.midi), [60, 62, 64, 65]);
  assert.deepEqual(m.map((n) => n.syl), ['Ho', 'ly', 'Lord', 'God']);
  assert.deepEqual(m.map((n) => n.wordEnd), [false, true, true, true]);
});

test('two parts on one staff: the melody is the top note of each chord', () => {
  const t = ['X: 1', 'T: T', 'L: 1/4', 'Q: 1/4=100', 'V: S1', 'V: S2', 'K: F',
    '[V: S1] [Ac] | [A3/2c3/2] [G/B/] [FA] |', 'w: A- way in a'].join('\n');
  const m = melody(parseTune(t));
  assert.deepEqual(m.map((n) => n.midi), [72, 72, 70, 69]);
  assert.deepEqual(m.map((n) => n.beats), [1, 1.5, 0.5, 1]);
  assert.deepEqual(m.map((n) => n.syl), ['A', 'way', 'in', 'a']);
});

test('words: hyphen splits a word, * skips a note, _ holds, ~ joins, | jumps a bar', () => {
  assert.deepEqual(lyricEvents('A- maz- ing * grace!'), [
    { syl: 'A', wordEnd: false }, { syl: 'maz', wordEnd: false }, { syl: 'ing', wordEnd: true },
    { skip: true }, { syl: 'grace!', wordEnd: true }]);
  assert.deepEqual(lyricEvents('1.~Ho- ly_ go'), [
    { syl: '1. Ho', wordEnd: false }, { syl: 'ly', wordEnd: true }, { hold: true },
    { syl: 'go', wordEnd: true }]);
  const m = melody(parseTune(tune('[V: S1V1] C D E F | G A B c |\nw: 1.~one two | three')));
  assert.deepEqual(m.map((n) => n.syl), ['one', 'two', null, null, 'three', null, null, null]);
});

test('a verse number is not sung', () => {
  const m = melody(parseTune(tune('[V: S1V1] C D |\nw: 1.~Je- sus')));
  assert.equal(m[0].syl, 'Je');
});

test('more words than notes on a line is refused, not shifted onto the next line', () => {
  assert.throws(() => parseTune(tune('[V: S1V1] C D |\nw: one two three')), /more words than notes/);
});

test('tempo: quarter notes a minute, whatever note the score counts in', () => {
  assert.equal(tempoOf('1/4=110'), 110);
  assert.equal(tempoOf('1/2=60'), 120);
  assert.equal(tempoOf('3/8=60'), 90);
  assert.equal(tempoOf('120', [1, 8]), 60);
  assert.equal(parseTune(tune('[V: S1V1] [Q:1/2=50] C |').replace('Q: 1/4=100\n', '')).tempo, 100);
  assert.throws(() => parseTune(tune('[V: S1V1] C |').replace('Q: 1/4=100\n', '')), /no tempo/);
});

test('what it cannot read, it refuses rather than guesses', () => {
  assert.throws(() => parseTune(tune('[V: S1V1] C D |1 E :|2 F |')), /numbered ending/);
  assert.throws(() => parseTune(tune('[V: S1V1] C & D |')), /not understood/);
  assert.throws(() => parseTune(tune('[V: S1V1] Z4 |')), /multi-bar rest/);
});
