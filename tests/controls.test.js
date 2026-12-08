'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../core/controls.js');
const { actionFor } = globalThis.BibleGames.controls;

test('every documented key maps to its action', () => {
  assert.equal(actionFor(' '), 'advance');
  assert.equal(actionFor('ArrowLeft'), 'back');
  assert.equal(actionFor('r'), 'reshuffle');
  assert.equal(actionFor('o'), 'originalOrder');
  assert.equal(actionFor('f'), 'fullscreen');
  assert.equal(actionFor('Home'), 'restart');
  assert.equal(actionFor('?'), 'help');
});

test('letter keys are case-insensitive', () => {
  // Caps lock must not break the game halfway through a service.
  assert.equal(actionFor('R'), 'reshuffle');
  assert.equal(actionFor('O'), 'originalOrder');
  assert.equal(actionFor('F'), 'fullscreen');
});

test('undocumented keys map to nothing', () => {
  // Escape is deliberately unbound: browsers already leave fullscreen on it.
  ['d', 'Enter', 'ArrowRight', 'Escape', '9', '0', 'Tab', '/'].forEach((k) => {
    assert.equal(actionFor(k), null, `${k} should not be bound`);
  });
});

test('S opens the start screen, and case does not matter', () => {
  assert.equal(actionFor('s'), 'setup');
  assert.equal(actionFor('S'), 'setup');
});

test('team keys map to team actions, any case', () => {
  assert.equal(actionFor('a'), 'teamA');
  assert.equal(actionFor('B'), 'teamB');
  assert.equal(actionFor('c'), 'teamC');
  assert.equal(actionFor('Backspace'), 'undo');
});

test('1 to 8 reveal an answer, X strikes, and nothing else numeric is bound', () => {
  for (let n = 1; n <= 8; n += 1) { assert.equal(actionFor(String(n)), 'reveal' + n); }
  assert.equal(actionFor('9'), null);
  assert.equal(actionFor('0'), null);
  assert.equal(actionFor('x'), 'strike');
  assert.equal(actionFor('X'), 'strike');
});

test('a modifier key turns the board keys off, so Cmd+1 and Cmd+X stay the browser\'s', () => {
  const { actionForEvent } = globalThis.BibleGames.controls;
  assert.equal(actionForEvent({ key: '3' }), 'reveal3');
  assert.equal(actionForEvent({ key: 'x' }), 'strike');
  ['metaKey', 'ctrlKey', 'altKey'].forEach((m) => {
    assert.equal(actionForEvent({ key: '3', [m]: true }), null, m + ' with 3');
    assert.equal(actionForEvent({ key: 'x', [m]: true }), null, m + ' with x');
  });
  // The existing keys are exactly as they were: this task does not touch them.
  assert.equal(actionForEvent({ key: 'a', metaKey: true }), 'teamA');
  assert.equal(actionForEvent({ key: ' ' }), 'advance');
});
