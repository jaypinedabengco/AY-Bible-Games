/*
 * Music & Stop: the simple hot potato. Music plays, stops at a random moment,
 * nobody can see it coming. The pure parts sit first so node can test them;
 * the page wiring below only runs in a browser.
 *
 * The delay comes from sound.delayMs, which is deliberately unseeded, and is
 * re-rolled every round. Nothing on screen may hint at it.
 */
(function (root) {
  'use strict';

  var BG = root.BibleGames = root.BibleGames || {};

  var RANGES = { short: [5, 15], normal: [8, 25], long: [15, 45] };
  var LENGTHS = ['short', 'normal', 'long'];
  var LABELS = { short: 'Short', normal: 'Normal', long: 'Long' };

  function rangeFor(name) {
    var known = typeof name === 'string' && Object.prototype.hasOwnProperty.call(RANGES, name);
    return (known ? RANGES[name] : RANGES.normal).slice();
  }

  function next(state, event) {
    if (event === 'space') {
      if (state === 'ready' || state === 'stopped') { return 'playing'; }
      if (state === 'playing') { return 'stopped'; }
    }
    if (event === 'timeup' && state === 'playing') { return 'stopped'; }
    return state;
  }

  BG.musicStop = { RANGES: RANGES, rangeFor: rangeFor, next: next };

  if (typeof document === 'undefined') { return; }

  var sound = BG.sound;
  var tool = BG.tool;
  var prefs = tool.prefs('music-stop', { length: 'normal' }, function (v) {
    return v && LENGTHS.indexOf(v.length) !== -1 ? { length: v.length } : null;
  });
  var length = prefs.read().length;
  var state = 'ready';
  var timer = null;
  var silent = false;

  var main = document.getElementById('main');
  var lengthBar = document.getElementById('length');
  var buttons = {};

  function clearTimer() {
    if (timer !== null) { clearTimeout(timer); timer = null; }
  }

  function el(cls, text) {
    var e = document.createElement('div');
    e.className = cls;
    e.textContent = text;
    return e;
  }

  function draw() {
    main.textContent = '';
    main.className = 'ms-main ms-' + state;
    if (state === 'ready') {
      main.appendChild(el('ms-line', 'Press Space to start the music'));
    } else if (state === 'playing') {
      main.appendChild(el('ms-pass', 'Pass it on…'));
    } else {
      main.appendChild(el('ms-stop', 'STOP!'));
      main.appendChild(el('ms-small', 'Space for the next round'));
    }
    if (silent && state !== 'ready') {
      main.appendChild(el('ms-note', 'Sound is off on this laptop'));
    }
    LENGTHS.forEach(function (n) {
      buttons[n].setAttribute('aria-pressed', n === length ? 'true' : 'false');
      buttons[n].disabled = state === 'playing';
    });
  }

  function go(event) {
    var from = state;
    state = next(state, event);
    if (state === from) { return; }
    clearTimer();
    if (state === 'playing') {
      silent = !sound.play();
      timer = setTimeout(function () { go('timeup'); }, sound.delayMs(rangeFor(length)));
    } else {
      sound.stop();
      sound.beep();
    }
    draw();
  }

  function leave() {
    clearTimer();
    sound.stop();
  }

  LENGTHS.forEach(function (n) {
    buttons[n] = tool.button(LABELS[n], function () {
      if (state === 'playing') { return; }
      length = n;
      prefs.write({ length: n });
      draw();
    });
    lengthBar.appendChild(buttons[n]);
  });

  main.addEventListener('click', function () { go('space'); });
  window.addEventListener('pagehide', leave);
  tool.onKeys({
    space: function () { go('space'); },
    s: function () { leave(); window.location.href = '../../index.html'; }
  });
  tool.legend(document.getElementById('legend'), [
    ['Space', 'start / stop'], ['S', 'home'], ['F', 'fullscreen']
  ]);
  draw();
})(typeof globalThis !== 'undefined' ? globalThis : window);
