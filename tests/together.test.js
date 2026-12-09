'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

function deck() {
  const g = { window: {} };
  g.window = g;
  new Function('window', fs.readFileSync(
    path.join(ROOT, 'games', 'together', 'deck.js'), 'utf8'))(g);
  return g.DECK;
}
const cards = () => deck().puzzles.map((p) => ({ p, v: p.variants[0] }));

test('the deck validates', () => {
  require('../core/normalize.js');
  require('../core/order.js');
  require('../tools/validate.js');
  const { validate } = globalThis.BibleGames.validate;
  assert.deepEqual(validate(deck()).errors, []);
});

test('at least 30 challenges, one challenge variant each, every one with a check', () => {
  assert.ok(cards().length >= 30, 'only ' + cards().length);
  cards().forEach(({ p, v }) => {
    assert.equal(p.variants.length, 1, p.id);
    assert.equal(v.type, 'challenge', p.id);
    assert.ok(typeof v.check === 'string' && v.check.trim().length > 10, p.id + ' has no check');
    assert.ok(typeof p.answer === 'string' && p.answer.trim(), p.id + ' has no challenge');
  });
});

test('ids are unique and carry the tg prefix', () => {
  const ids = cards().map(({ p }) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach((id) => assert.match(id, /^tg-\d+$/));
});

test('no two challenges are the same', () => {
  const seen = new Set();
  cards().forEach(({ p }) => {
    const k = p.answer.toLowerCase();
    assert.ok(!seen.has(k), 'duplicate: ' + p.answer);
    seen.add(k);
  });
});

test('the deck settings: a session of eight, never used up, teams left on the default', () => {
  const d = deck();
  assert.equal(d.id, 'together');
  assert.equal(d.idPrefix, 'tg');
  assert.equal(d.sessionSize, 8);
  assert.equal(d.remembers, false);
  assert.equal(d.teams, undefined);
});

test('nothing needs running, lifting, props or touching', () => {
  const bad = /\b(run|running|lift|lifting|carry|carrying|piggyback|chair|chairs|ball|blindfold|blindfolded|touch|touching|hold hands|holding hands|hug|hugging)\b/i;
  cards().forEach(({ p, v }) => {
    // "Without touching" and "no touching" are the rule being kept, not broken.
    const text = (p.answer + ' ' + v.check).replace(/\b(without|no|never|not|nobody)\s+touching\b/ig, '');
    assert.ok(!bad.test(text), p.id + ': ' + text);
  });
});

// What no card may line people up by: the body, the family, the home, the
// trip to church, the time someone wakes, school, money, or prayer and Bible
// reading.
const PRIVATE = /\b(siblings?|brothers? and sisters?|brothers?|sisters?|minutes?|hours?|walking|jeepney|tricycle|bus|car|cars|woke|wake|waking|commute|commuting|trip|trips|travel|travelled|traveled|distance|barangay|address|home|house|allowance|rich|poor|school|schools|subject|subjects|class|classmate|classmates|height|tall|tallest|shortest|weight|heavy|age|older|oldest|youngest|grade|grades|marks|money|allowance|savings|pray|prayer|prays|read(s)? the bible|bible reading)\b/i;

test('nothing lines people up by their body, or by anything private', () => {
  const bad = PRIVATE;
  cards().forEach(({ p, v }) => {
    assert.ok(!bad.test(p.answer + ' ' + v.check), p.id + ': ' + p.answer);
  });
});

test('any time a challenge sets is within the validator range', () => {
  cards().forEach(({ p, v }) => {
    if (v.seconds !== undefined) {
      assert.ok(v.seconds >= 10 && v.seconds <= 300, p.id);
    }
  });
});

test('the deck\'s own rules call nothing fine that a card may not use', () => {
  // The header once called "brothers and sisters" and "how long the trip to
  // church took" fine - the very things the list above bans.
  const src = fs.readFileSync(path.join(ROOT, 'games', 'together', 'deck.js'), 'utf8');
  const header = src.slice(0, src.indexOf('window.DECK'));
  const fine = header.slice(header.indexOf(' *  - Fine:'));
  const line = fine.slice(0, fine.indexOf(' *  - ', 6)).replace(/\s*\*\s*/g, ' ');
  assert.match(line, /Fine:/);
  assert.doesNotMatch(line, PRIVATE, line);
  assert.doesNotMatch(header, /brothers and sisters, how long the trip/);
});

test('a find-your-group check allows an extra person or two, and never asks who', () => {
  ['tg-033', 'tg-034', 'tg-035'].forEach((id) => {
    const card = cards().filter(({ p }) => p.id === id)[0];
    assert.match(card.v.check, /an extra person or two who joined it; do not ask who\./, id);
    assert.doesNotMatch(card.v.check, /one extra person/, id);
  });
});
