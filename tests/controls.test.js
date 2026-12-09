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
  ['g', 'Enter', 'ArrowRight', 'Escape', '9', '0', 'Tab', '/'].forEach((k) => {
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
  assert.equal(actionForEvent({ key: ' ' }), 'advance');
});

test('a modifier turns the team keys off too, so Cmd+A, Cmd+C and Alt+Backspace never score', () => {
  const { actionForEvent } = globalThis.BibleGames.controls;
  assert.equal(actionForEvent({ key: 'a' }), 'teamA');
  assert.equal(actionForEvent({ key: 'B' }), 'teamB');
  assert.equal(actionForEvent({ key: 'c' }), 'teamC');
  assert.equal(actionForEvent({ key: 'Backspace' }), 'undo');
  ['metaKey', 'ctrlKey', 'altKey'].forEach((m) => {
    ['a', 'b', 'c', 'C', 'Backspace'].forEach((k) => {
      assert.equal(actionForEvent({ key: k, [m]: true }), null, m + ' with ' + k);
    });
  });
  // The keys that were on main before teams are exactly as they were.
  assert.equal(actionForEvent({ key: 'r', metaKey: true }), 'reshuffle');
  assert.equal(actionForEvent({ key: 's', ctrlKey: true }), 'setup');
  assert.equal(actionForEvent({ key: 'f', metaKey: true }), 'fullscreen');
  assert.equal(actionForEvent({ key: ' ', altKey: true }), 'advance');
});

// Just enough of a page for attach(): something that holds listeners and can
// be sent an event. A game left for the start screen must stop hearing keys.
function listenerHost() {
  const on = {};
  return {
    on,
    addEventListener(type, fn) { (on[type] = on[type] || []).push(fn); },
    removeEventListener(type, fn) { on[type] = (on[type] || []).filter((f) => f !== fn); },
    send(type, e) { (on[type] || []).slice().forEach((f) => f(e)); },
  };
}

test('detach() takes the keys and the click off again, and only this game\'s', () => {
  const { attach } = globalThis.BibleGames.controls;
  const doc = listenerHost();
  const host = listenerHost();
  globalThis.document = doc;
  try {
    const calls = [];
    const key = (k) => ({ key: k, preventDefault() {} });
    const actions = (tag) => ({
      advance: () => calls.push(tag + ':advance'),
      reshuffle: () => calls.push(tag + ':reshuffle'),
      teamA: () => calls.push(tag + ':teamA'),
    });
    const detachOld = attach(host, actions('old'));
    assert.equal(typeof detachOld, 'function');
    doc.send('keydown', key('r'));
    host.send('click', {});
    assert.deepEqual(calls, ['old:reshuffle', 'old:advance'], 'attached, it hears both');

    detachOld();
    const detachNew = attach(host, actions('new'));
    calls.length = 0;
    [' ', 'r', 'a'].forEach((k) => doc.send('keydown', key(k)));
    host.send('click', {});
    assert.deepEqual(calls, ['new:advance', 'new:reshuffle', 'new:teamA', 'new:advance'],
      'the detached game hears nothing; the new one hears everything once');
    assert.equal(doc.on.keydown.length, 1, 'one keydown listener, not one per game');
    assert.equal(host.on.click.length, 1, 'one click listener, not one per game');

    detachNew();
    calls.length = 0;
    doc.send('keydown', key(' '));
    host.send('click', {});
    assert.deepEqual(calls, []);
  } finally {
    delete globalThis.document;
  }
});

test('D and E score for teams four and five, and step aside for a modifier', () => {
  const { actionFor, actionForEvent } = globalThis.BibleGames.controls;
  assert.equal(actionFor('d'), 'teamD');
  assert.equal(actionFor('E'), 'teamE');
  ['metaKey', 'ctrlKey', 'altKey'].forEach((m) => {
    assert.equal(actionForEvent({ key: 'd', [m]: true }), null, m + ' with d');
    assert.equal(actionForEvent({ key: 'e', [m]: true }), null, m + ' with e');
  });
});
