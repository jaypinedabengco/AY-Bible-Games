'use strict';
// Bible Taboo. The describer sees a word and four words they may not say; their
// team sits with backs to the screen. The engine half of this file runs the
// view and the validator; the deck half checks every banned word against the
// card's passage as it was FETCHED and committed
// (tools/fetch-bible-taboo.js -> tools/bible-taboo-source.json).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

require('../core/normalize.js');
require('../core/order.js');
require('../core/views.js');
require('../core/gm.js');
require('../tools/validate.js');
const BG = globalThis.BibleGames;
const { normalizePuzzle } = BG.normalize;
const { byType } = BG.views;

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');

// ---- The screen -------------------------------------------------------------

const CARD = () => normalizePuzzle({
  id: 'tb-901', answer: 'Noah', difficulty: 1, ref: 'Genesis 7:1-12',
  variants: [{ type: 'taboo', category: 'Person', banned: ['ark', 'flood', 'rain', 'animals'] }],
});

test('three screens: the describer comes up, the word against a 45-second clock, the word for all', () => {
  const p = CARD();
  const v = p.variants[0];
  assert.equal(byType.taboo.stages(v, p), 2);
  const up = byType.taboo.view(p, v, 0);
  assert.equal(up.kind, 'taboo');
  assert.equal(up.nextDescriber, true);
  assert.equal(up.countdown, undefined);
  const play = byType.taboo.view(p, v, 1);
  assert.equal(play.word, 'Noah');
  assert.equal(play.category, 'Person');
  assert.deepEqual(play.banned, ['ark', 'flood', 'rain', 'animals']);
  assert.equal(play.countdown, 45);
  assert.equal(play.advanceAtZero, undefined, 'the driver scores and presses on');
  assert.equal(play.autoAdvance, undefined);
  assert.equal(play.answered, null);
  const all = byType.taboo.view(p, v, 2);
  assert.equal(all.countdown, undefined);
  assert.deepEqual(all.answered, { answer: 'Noah', ref: 'Genesis 7:1-12' });
});

test('the first screen carries neither the word nor its banned words: the team may still be facing it', () => {
  const p = CARD();
  const json = JSON.stringify(byType.taboo.view(p, p.variants[0], 0));
  assert.doesNotMatch(json, /Noah|ark|flood|rain|animals|Genesis/, json);
});

test('the view hands the renderer a copy of the banned words, not the deck\'s own list', () => {
  const p = CARD();
  const play = byType.taboo.view(p, p.variants[0], 1);
  play.banned.push('boat');
  assert.equal(p.variants[0].banned.length, 4);
});

// ---- The validator ----------------------------------------------------------

function deckOf(puzzles) { return { id: 'x', title: 'x', teams: 'required', puzzles: puzzles }; }
function card(answer, banned, category) {
  return { id: 'tb-1', answer: answer, difficulty: 1,
    variants: [{ type: 'taboo', category: category || 'Object', banned: banned }] };
}
const errorsOf = (d) => BG.validate.validate(d).errors;

test('the validator wants a category and four different banned words, none of them the word', () => {
  assert.deepEqual(errorsOf(deckOf([card('Burning bush', ['fire', 'Moses', 'shoes', 'holy'])])), []);
  assert.match(errorsOf(deckOf([card('Burning bush', ['fire', 'Moses', 'shoes'])])).join('\n'),
    /exactly four banned words/);
  assert.match(errorsOf(deckOf([card('Burning bush', ['fire', 'Moses', 'shoes', 'Fire'])])).join('\n'),
    /Fire twice/);
  assert.match(errorsOf(deckOf([card('Burning bush', ['fire', 'Moses', 'shoes', 'bush'])])).join('\n'),
    /bush is the word itself, or part of it/);
  assert.match(errorsOf(deckOf([card('Manna', ['bread', 'heaven', 'morning', 'manna'])])).join('\n'),
    /manna is the word itself/);
  assert.match(errorsOf(deckOf([card('Manna', ['bread', 'heaven', 'morning', ' '])])).join('\n'),
    /must be non-empty text/);
  assert.match(errorsOf(deckOf([card('Manna', ['bread', 'heaven', 'morning', 'dew'], 'Food')])).join('\n'),
    /taboo category must be one of Person, Place, Object, Event/);
});
