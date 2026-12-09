'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

function fakeStorage() {
  const data = {};
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); }
  };
}
globalThis.localStorage = fakeStorage();
require('../core/tool.js');
const tool = globalThis.BibleGames.tool;

test('keyName maps space and lower-cases the rest', () => {
  assert.equal(tool.keyName({ key: ' ' }), 'space');
  assert.equal(tool.keyName({ key: 'ArrowUp' }), 'arrowup');
  assert.equal(tool.keyName({ key: 'Backspace' }), 'backspace');
  assert.equal(tool.keyName({ key: 'A' }), 'a');
  assert.equal(tool.keyName({ key: '?' }), '?');
  assert.equal(tool.keyName({ key: '1' }), '1');
});

test('shouldIgnore: text fields and modifiers', () => {
  assert.equal(tool.shouldIgnore({ target: { tagName: 'INPUT' } }), true);
  assert.equal(tool.shouldIgnore({ target: { tagName: 'TEXTAREA' } }), true);
  assert.equal(tool.shouldIgnore({ target: { tagName: 'SELECT' } }), true);
  assert.equal(tool.shouldIgnore({ target: { isContentEditable: true } }), true);
  assert.equal(tool.shouldIgnore({ metaKey: true, target: { tagName: 'BODY' } }), true);
  assert.equal(tool.shouldIgnore({ ctrlKey: true, target: { tagName: 'BODY' } }), true);
  assert.equal(tool.shouldIgnore({ altKey: true, target: { tagName: 'BODY' } }), true);
  assert.equal(tool.shouldIgnore({ target: { tagName: 'BODY' } }), false);
  assert.equal(tool.shouldIgnore({}), false);
});

test('prefs falls back to defaults on anything bad', () => {
  const clean = (c) => (c.a > 0 ? c : null);
  const p = tool.prefs('x', { a: 1 }, clean);
  assert.deepEqual(p.read(), { a: 1 });
  localStorage.setItem('tool:x', '{"a":5}');
  assert.deepEqual(p.read(), { a: 5 });
  localStorage.setItem('tool:x', '{"a":-1}');
  assert.deepEqual(p.read(), { a: 1 });
  localStorage.setItem('tool:x', 'not json');
  assert.deepEqual(p.read(), { a: 1 });
  localStorage.setItem('tool:x', 'null');
  assert.deepEqual(p.read(), { a: 1 });
  const thrower = tool.prefs('x', { a: 1 }, () => { throw new Error('boom'); });
  localStorage.setItem('tool:x', '{"a":5}');
  assert.deepEqual(thrower.read(), { a: 1 });
});

test('prefs.read returns a fresh copy; write round-trips', () => {
  const p = tool.prefs('y', { a: 1 }, (c) => c);
  const one = p.read();
  one.a = 99;
  assert.deepEqual(p.read(), { a: 1 });
  p.write({ a: 7 });
  assert.equal(localStorage.data['tool:y'], '{"a":7}');
  assert.deepEqual(p.read(), { a: 7 });
});

test('prefs survive a localStorage that throws', () => {
  const saved = globalThis.localStorage;
  globalThis.localStorage = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); }
  };
  const p = tool.prefs('z', { a: 1 }, (c) => c);
  assert.deepEqual(p.read(), { a: 1 });
  assert.doesNotThrow(() => p.write({ a: 2 }));
  globalThis.localStorage = saved;
});

test('names.parse trims, drops blanks and duplicates, cuts to 40, keeps 60', () => {
  assert.deepEqual(tool.names.parse(' Ana \n\nBen\nana\n' + 'x'.repeat(50)), ['Ana', 'Ben', 'x'.repeat(40)]);
  const seventy = [];
  for (let i = 0; i < 70; i++) seventy.push('n' + i);
  assert.equal(tool.names.parse(seventy.join('\n')).length, 60);
  assert.deepEqual(tool.names.parse(''), []);
  assert.deepEqual(tool.names.parse('a\r\nb\r\n'), ['a', 'b']);
});

test('names read/write use tool:names and tolerate junk', () => {
  tool.names.write(['Ana', 'Ben']);
  assert.deepEqual(tool.names.read(), ['Ana', 'Ben']);
  localStorage.setItem('tool:names', 'not json');
  assert.deepEqual(tool.names.read(), []);
  localStorage.setItem('tool:names', '{"a":1}');
  assert.deepEqual(tool.names.read(), []);
});

test('onKeys: handled, unhandled, typing, modifiers, repeat, detach', () => {
  let listener = null;
  let removed = null;
  const savedDoc = globalThis.document;
  globalThis.document = {
    addEventListener: (type, fn) => { if (type === 'keydown') listener = fn; },
    removeEventListener: (type, fn) => { if (type === 'keydown') removed = fn; },
    body: { classList: { toggle() {} } }
  };
  try {
    const calls = [];
    const detach = tool.onKeys({ a: () => calls.push('a') });
    const ev = (o) => Object.assign({ key: 'a', target: { tagName: 'BODY' }, prevented: 0,
      preventDefault() { this.prevented++; } }, o);

    let e = ev({});
    listener(e);
    assert.deepEqual(calls, ['a']);
    assert.equal(e.prevented, 1);

    e = ev({ key: 'z' });
    listener(e);
    assert.deepEqual(calls, ['a']);
    assert.equal(e.prevented, 0);

    listener(ev({ target: { tagName: 'INPUT' } }));
    listener(ev({ ctrlKey: true }));
    listener(ev({ metaKey: true }));
    listener(ev({ repeat: true }));
    assert.deepEqual(calls, ['a']);

    detach();
    assert.equal(removed, listener);
  } finally {
    globalThis.document = savedDoc;
  }
});
