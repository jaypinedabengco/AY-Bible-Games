/*
 * A tune, played as one clean voice: Name That Hymn's opening notes.
 *
 * Not core/sound.js. That file is the party music - three dance tunes in a
 * closed list, each held to strict rules by its tests, played by Hot Potato
 * and Music & Stop. A hymn is none of those things: any key, any metre, no
 * drums. So it has this small player of its own, and the party tunes are left
 * exactly as they are.
 *
 * Notes are data: [MIDI pitch, length in quarter notes], with null for a rest,
 * played at a tempo in quarter notes a minute. Each note is its own oscillator
 * with a soft start and a soft end - a plain, round tone (a triangle wave,
 * like a quiet organ flute), so the room hears the tune and nothing else.
 *
 * Audio NEVER blocks play. If AudioContext is missing, blocked, or throws,
 * play() returns false and the game goes on in silence. stop() is safe to call
 * when nothing is playing, and boot.js calls it on every redraw and on every
 * way out of a screen, so a tune cannot outlive the screen that started it.
 * Leaving the page (pagehide - including a page put away in the back/forward
 * cache) cuts it off too.
 *
 * Nothing ends with a hard cut, which a hall's speakers turn into a click:
 * each note fades out over a few milliseconds inside its own length, and
 * stop() fades the whole tune out the same way before letting it go.
 */
(function (root) {
  'use strict';

  var GAIN = 0.28;
  var ATTACK_S = 0.02;
  // Each note stops a little short of the next, so repeated notes - holy,
  // holy, holy - are heard as separate notes, not one long one.
  var LEGATO = 0.9;
  // The fade at the end of each note, inside its sounding time.
  var RELEASE_S = 0.015;
  // The fade when a tune is stopped part-way (Space, P, leaving the screen).
  var FADE_S = 0.015;
  var LEAD_S = 0.06;

  // When each note starts and how long it sounds, in seconds. Pure, so the
  // arithmetic can be tested without a sound card. Rests take time and make
  // no sound, so they are not in the list.
  function schedule(notes, bpm) {
    var beat = 60 / (bpm > 0 ? bpm : 100);
    var at = 0;
    var out = [];
    (notes || []).forEach(function (n) {
      var len = n[1] * beat;
      if (n[0] !== null && n[0] !== undefined) {
        out.push({ midi: n[0], at: at, len: len });
      }
      at += len;
    });
    return out;
  }

  // How long the whole thing takes, in seconds.
  function seconds(notes, bpm) {
    var beat = 60 / (bpm > 0 ? bpm : 100);
    return (notes || []).reduce(function (sum, n) { return sum + n[1] * beat; }, 0);
  }

  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  var ctx = null;
  function context() {
    if (ctx) { return ctx; }
    var Ctor = root.AudioContext || root.webkitAudioContext;
    if (!Ctor) { return null; }
    try { ctx = new Ctor(); } catch (e) { ctx = null; }
    return ctx;
  }

  // The tune now playing: its context, its output gain and every node it made.
  var playing = null;

  function letGo(nodes, when) {
    nodes.forEach(function (node) {
      // An oscillator already stopped, or never started, may throw. Expected.
      try { if (typeof node.stop === 'function') { node.stop(when); } } catch (e) { /* already stopping */ }
      try { node.disconnect(); } catch (e) { /* already gone */ }
    });
  }

  // Silence now, with no fade: for a page being left, and for a tune that
  // failed part-way through being built.
  function cut() {
    if (!playing) { return; }
    var dead = playing;
    playing = null;
    letGo(dead.nodes, 0);
  }

  // Fade the tune out over FADE_S, then let its nodes go. Nothing is playing
  // from the moment this returns, so play() can start the next tune at once.
  function stop() {
    if (!playing) { return; }
    var dead = playing;
    playing = null;
    try {
      var at = dead.ctx.currentTime;
      dead.out.gain.cancelScheduledValues(at);
      dead.out.gain.setValueAtTime(1, at);
      dead.out.gain.linearRampToValueAtTime(0, at + FADE_S);
      setTimeout(function () { letGo(dead.nodes, 0); }, Math.ceil(FADE_S * 1000) + 30);
    } catch (e) {
      letGo(dead.nodes, 0);
    }
  }

  function play(notes, bpm) {
    stop();
    try {
      var c = context();
      if (!c) { return false; }
      // Browsers suspend a context created outside a key press. The key that
      // drew this screen IS the press, so this resume is the one that counts.
      if (c.state === 'suspended' && c.resume) {
        var resumed = c.resume();
        if (resumed && resumed.catch) { resumed.catch(function () {}); }
      }
      var out = c.createGain();
      var nodes = [out];
      playing = { ctx: c, out: out, nodes: nodes };
      out.gain.value = 1;
      out.connect(c.destination);
      var start = c.currentTime + LEAD_S;
      schedule(notes, bpm).forEach(function (n) {
        var t = start + n.at;
        // How long it sounds: most of its length, never past it.
        var sound = Math.min(Math.max(n.len * LEGATO, 0.08), n.len);
        var attack = Math.min(ATTACK_S, sound / 3);
        var release = Math.min(RELEASE_S, sound / 3);
        var osc = c.createOscillator();
        var amp = c.createGain();
        osc.type = 'triangle';
        osc.frequency.value = hz(n.midi);
        amp.gain.setValueAtTime(0, t);
        amp.gain.linearRampToValueAtTime(GAIN, t + attack);
        amp.gain.setValueAtTime(GAIN, t + sound - release);
        amp.gain.linearRampToValueAtTime(0, t + sound);
        osc.connect(amp);
        amp.connect(out);
        osc.start(t);
        osc.stop(t + sound);
        nodes.push(osc, amp);
      });
      return true;
    } catch (e) {
      cut();
      return false;
    }
  }

  // A page put away (or into the back/forward cache) takes its tune with it.
  if (typeof root.addEventListener === 'function') {
    root.addEventListener('pagehide', cut);
  }

  root.BibleGames = root.BibleGames || {};
  root.BibleGames.melody = { schedule: schedule, seconds: seconds, play: play, stop: stop };
})(typeof globalThis !== 'undefined' ? globalThis : window);
