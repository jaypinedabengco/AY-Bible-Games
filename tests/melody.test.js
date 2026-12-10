'use strict';
// core/melody.js: Name That Hymn's player. One clean voice, notes as data,
// never a reason for the game to stop.
const test = require('node:test');
const assert = require('node:assert/strict');

require('../core/melody.js');
const M = globalThis.BibleGames.melody;

test('schedule: when each note starts and how long it sounds, in seconds', () => {
  // 120 quarter notes a minute: a beat is half a second.
  assert.deepEqual(M.schedule([[60, 1], [62, 2], [64, 0.5]], 120), [
    { midi: 60, at: 0, len: 0.5 },
    { midi: 62, at: 0.5, len: 1 },
    { midi: 64, at: 1.5, len: 0.25 },
  ]);
});

test('a rest takes its time and makes no sound', () => {
  assert.deepEqual(M.schedule([[60, 1], [null, 1], [62, 1]], 60), [
    { midi: 60, at: 0, len: 1 },
    { midi: 62, at: 2, len: 1 },
  ]);
});

test('seconds: the length of the whole thing, rests included', () => {
  assert.equal(M.seconds([[60, 1], [null, 1], [62, 2]], 120), 2);
  assert.equal(M.seconds([], 120), 0);
});

test('a missing or nonsense tempo plays at 100 rather than dividing by zero', () => {
  assert.equal(M.schedule([[60, 1], [62, 1]], 0)[1].at, 0.6);
  assert.equal(M.seconds([[60, 1]], undefined), 0.6);
});

test('with no AudioContext, play returns false and nothing throws', () => {
  assert.equal(globalThis.AudioContext, undefined);
  assert.equal(M.play([[60, 1]], 100), false);
  M.stop();
  M.stop();
});

// The player makes its AudioContext once and keeps it, so each test that
// brings its own fake loads a fresh copy of the file - otherwise it would be
// talking to the previous test's context and checking nothing.
function freshMelody(Context) {
  globalThis.AudioContext = Context;
  delete require.cache[require.resolve('../core/melody.js')];
  const saved = globalThis.BibleGames.melody;
  require('../core/melody.js');
  const fresh = globalThis.BibleGames.melody;
  globalThis.BibleGames.melody = saved;
  return fresh;
}

// Just enough of the Web Audio API to record what was asked of it.
function fakeAudio(log) {
  function param() {
    return { value: 0, events: [],
      setValueAtTime(v, t) { this.events.push(['set', v, t]); },
      linearRampToValueAtTime(v, t) { this.events.push(['ramp', v, t]); },
      cancelScheduledValues(t) { this.events.push(['cancel', t]); } };
  }
  function node(kind) {
    const n = { kind, connected: [], stopped: null, started: null, disconnected: false,
      connect(to) { this.connected.push(to); },
      disconnect() { this.disconnected = true; } };
    log.nodes.push(n);
    return n;
  }
  return function FakeContext() {
    this.currentTime = 10;
    this.state = 'running';
    this.destination = { kind: 'destination' };
    this.createGain = () => Object.assign(node('gain'), { gain: param() });
    this.createOscillator = () => Object.assign(node('osc'), {
      type: 'sine', frequency: param(),
      start(t) { this.started = t; },
      stop(t) { this.stopped = this.stopped === null ? t : this.stopped; log.stops.push(this); },
    });
  };
}

test('one oscillator per note, at the note\'s pitch, starting when it should', () => {
  const log = { nodes: [], stops: [] };
  const P = freshMelody(fakeAudio(log));
  try {
    assert.equal(P.play([[69, 1], [null, 1], [81, 2]], 60), true);
    const oscs = log.nodes.filter((n) => n.kind === 'osc');
    assert.equal(oscs.length, 2, 'a rest makes no oscillator');
    assert.equal(oscs[0].frequency.value, 440);
    assert.equal(oscs[1].frequency.value, 880);
    assert.equal(oscs[0].type, 'triangle');
    // Both start after the context's own clock, two beats (two seconds) apart.
    assert.ok(oscs[0].started > 10);
    assert.ok(Math.abs(oscs[1].started - oscs[0].started - 2) < 1e-9);
  } finally {
    P.stop();
    delete globalThis.AudioContext;
  }
});

test('repeated notes stay separate: each falls silent before the next, inside its own length', () => {
  const log = { nodes: [], stops: [] };
  const P = freshMelody(fakeAudio(log));
  try {
    // Holy, holy: the same pitch twice, back to back, no rest between.
    P.play([[62, 1], [62, 1], [66, 0.25]], 60);
    const oscs = log.nodes.filter((n) => n.kind === 'osc');
    assert.equal(oscs.length, 3);
    [[0, 1], [1, 1], [2, 0.25]].forEach(([i, len]) => {
      const o = oscs[i];
      const amp = o.connected[0];
      const ev = amp.gain.events;
      // Soft start: from nothing.
      assert.deepEqual(ev[0].slice(0, 2), ['set', 0]);
      assert.equal(ev[0][2], o.started);
      // Soft end: back to nothing when the oscillator stops...
      const last = ev[ev.length - 1];
      assert.deepEqual(last.slice(0, 2), ['ramp', 0], 'note ' + (i + 1) + ' ends with a fade');
      assert.ok(Math.abs(last[2] - o.stopped) < 1e-9, 'note ' + (i + 1) + ' stops before its fade ends');
      // ...after a short fade (about 15 ms, never a long tail)...
      const held = ev[ev.length - 2];
      assert.equal(held[0], 'set');
      const fade = last[2] - held[2];
      assert.ok(fade > 0.005 && fade <= 0.02, 'note ' + (i + 1) + ' fades over ' + fade + ' s');
      // ...and all of it inside the note's own length.
      assert.ok(o.stopped <= o.started + len + 1e-9, 'note ' + (i + 1) + ' rings past its length');
    });
    assert.ok(oscs[0].stopped < oscs[1].started, 'two holys ran into one');
    assert.ok(oscs[1].stopped < oscs[2].started);
  } finally {
    P.stop();
    delete globalThis.AudioContext;
  }
});

const later = (ms) => new Promise((r) => setTimeout(r, ms));

test('stop fades the tune out, then lets every note go; playing again stops the last tune first', async () => {
  const log = { nodes: [], stops: [] };
  const P = freshMelody(fakeAudio(log));
  try {
    P.play([[60, 1], [62, 1], [64, 1]], 100);
    const first = log.nodes.slice();
    assert.equal(first.filter((n) => n.kind === 'osc').length, 3, 'three notes, three oscillators');
    const out = first[0];
    P.play([[67, 1]], 100);
    // Faded, not cut: the first tune's output ramps to nothing in about 15 ms.
    const ramp = out.gain.events[out.gain.events.length - 1];
    assert.deepEqual(ramp.slice(0, 2), ['ramp', 0]);
    assert.ok(ramp[2] - 10 > 0.005 && ramp[2] - 10 <= 0.02, 'fades over ' + (ramp[2] - 10) + ' s');
    await later(80);
    first.forEach((n) => assert.ok(n.disconnected, n.kind + ' of the first tune still connected'));
    const second = log.nodes.slice(first.length);
    assert.equal(second.filter((n) => n.kind === 'osc').length, 1);
    second.forEach((n) => assert.ok(!n.disconnected, 'the second tune was cut off as it started'));
    P.stop();
    await later(80);
    second.forEach((n) => assert.ok(n.disconnected, n.kind + ' of the second tune still connected'));
    P.stop();
  } finally {
    delete globalThis.AudioContext;
  }
});

test('leaving the page (pagehide, the back/forward cache) silences the tune at once', () => {
  const log = { nodes: [], stops: [] };
  const heard = {};
  globalThis.addEventListener = (type, fn) => { (heard[type] = heard[type] || []).push(fn); };
  let P;
  try {
    P = freshMelody(fakeAudio(log));
    assert.equal((heard.pagehide || []).length, 1, 'the player does not listen for pagehide');
    P.play([[60, 1], [62, 1]], 100);
    heard.pagehide[0]({});
    assert.ok(log.nodes.length > 0);
    log.nodes.forEach((n) => assert.ok(n.disconnected, n.kind + ' still connected after pagehide'));
  } finally {
    delete globalThis.addEventListener;
    delete globalThis.AudioContext;
  }
});

test('a context that throws makes play return false, not throw', () => {
  const fresh = freshMelody(function () { throw new Error('blocked'); });
  try {
    assert.equal(fresh.play([[60, 1]], 100), false);
    fresh.stop();
  } finally {
    delete globalThis.AudioContext;
  }
});

test('a context that fails halfway through a tune: play returns false and what it made is let go', () => {
  const log = { nodes: [], stops: [] };
  const Fake = fakeAudio(log);
  const fresh = freshMelody(function () {
    Fake.call(this);
    let made = 0;
    const make = this.createOscillator;
    this.createOscillator = () => { made += 1; if (made === 2) { throw new Error('no more'); } return make(); };
  });
  try {
    assert.equal(fresh.play([[60, 1], [62, 1], [64, 1]], 100), false);
    assert.ok(log.nodes.length > 0);
    assert.ok(log.nodes.every((n) => n.disconnected), 'the half-made tune was left connected');
    fresh.stop();
  } finally {
    delete globalThis.AudioContext;
  }
});
