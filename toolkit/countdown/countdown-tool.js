/*
 * Countdown: a big timer for the whole room. The pure parts sit first so node
 * can test them; the page wiring below only runs in a browser.
 *
 * A timer is { total, startedAt, leftMs }. While running, startedAt is the
 * moment it (re)started and leftMs what was left then; while not, startedAt is
 * null and leftMs is what is left. What is on screen is always worked out from
 * the clock (view), never by counting ticks, so a slow tick cannot drift it.
 */
(function (root) {
  'use strict';

  var BG = root.BibleGames = root.BibleGames || {};

  var PRESETS = [30, 60, 120, 180, 300];
  var MIN = 10;
  var MAX = 5999;
  var WARN = 10;

  function create(total) {
    var n = typeof total === 'number' && isFinite(total) ? Math.round(total) : 60;
    n = Math.min(MAX, Math.max(MIN, n));
    return { total: n, startedAt: null, leftMs: n * 1000 };
  }

  function running(t) { return t.startedAt !== null; }

  // A finished timer starts again from the total.
  function start(t, now) {
    if (running(t)) { return t; }
    var left = t.leftMs > 0 ? t.leftMs : t.total * 1000;
    return { total: t.total, startedAt: now, leftMs: left };
  }

  function pause(t, now) {
    if (!running(t)) { return t; }
    return {
      total: t.total, startedAt: null,
      leftMs: Math.max(0, t.leftMs - (now - t.startedAt))
    };
  }

  // Ignored while running. Before starting (or after a reset, or when done) it
  // changes the total. Paused part-way it keeps the total and moves what is
  // left, never below 1 s or above MAX.
  function adjust(t, deltaSeconds) {
    if (running(t)) { return t; }
    if (t.leftMs > 0 && t.leftMs < t.total * 1000) {
      var left = Math.min(MAX * 1000, Math.max(1000, t.leftMs + deltaSeconds * 1000));
      return { total: t.total, startedAt: null, leftMs: left };
    }
    return create(t.total + deltaSeconds);
  }

  // Beep only if zero is noticed close to when it was due. A page that was
  // hidden when zero came shows TIME! when next seen, silently.
  var BEEP_WINDOW_MS = 1000;
  function shouldBeep(t, nowMs) {
    if (!running(t)) { return false; }
    return nowMs - (t.startedAt + t.leftMs) <= BEEP_WINDOW_MS;
  }

  function reset(t) { return create(t.total); }

  // Rounds up exactly as countdown.state does, by calling it.
  function view(t, now) {
    var left = running(t) ? t.leftMs - (now - t.startedAt) : t.leftMs;
    var s = BG.countdown.state({ seconds: left / 1000 }, 0, 0);
    return {
      text: s.done ? 'TIME!' : BG.countdown.clock(s.remaining),
      remaining: s.remaining,
      warning: s.remaining <= WARN && !s.done,
      done: s.done
    };
  }

  var PREF_DEFAULTS = { total: 60 };

  function cleanPrefs(v) {
    var n = v && typeof v === 'object' ? v.total : null;
    return PRESETS.indexOf(n) !== -1 ? { total: n } : { total: PREF_DEFAULTS.total };
  }

  function presetLabel(s) { return s < 60 ? s + ' s' : (s / 60) + ' min'; }

  BG.countdownTool = {
    PRESETS: PRESETS, MIN: MIN, MAX: MAX,
    shouldBeep: shouldBeep, create: create, start: start, pause: pause, adjust: adjust, reset: reset,
    view: view, cleanPrefs: cleanPrefs, presetLabel: presetLabel
  };

  if (typeof document === 'undefined') { return; }

  var tool = BG.tool;
  var sound = BG.sound;
  var prefs = tool.prefs('countdown', PREF_DEFAULTS, cleanPrefs);
  var t = create(prefs.read().total);
  var interval = null;
  var beeps = [];
  var beeped = false;   // the three beeps fire once per completion
  var buttons = {};

  var digits = document.getElementById('digits');
  var hint = document.getElementById('hint');

  function clearBeeps() {
    beeps.forEach(function (id) { clearTimeout(id); });
    beeps = [];
  }

  function stopTicking() {
    if (interval !== null) { clearInterval(interval); interval = null; }
  }

  function leave() { stopTicking(); clearBeeps(); }

  function render() {
    var v = view(t, Date.now());
    digits.textContent = v.text;
    digits.className = 'tool-big cd-digits' + (v.warning ? ' cd-warn' : '') + (v.done ? ' cd-done' : '');
    digits.setAttribute('aria-label', v.done ? 'Time is up' : v.text + ' left');
    var run = running(t);
    PRESETS.forEach(function (p) {
      buttons[p].setAttribute('aria-pressed', p === t.total ? 'true' : 'false');
      buttons[p].disabled = run;
    });
    hint.textContent = v.done ? 'Space to reset'
      : run ? 'Space to pause'
      : t.leftMs < t.total * 1000 ? 'Space to resume' : 'Space to start';
    if (run) { buttons.go.textContent = 'Pause'; }
    else if (v.done) { buttons.go.textContent = 'Reset'; }
    else { buttons.go.textContent = t.leftMs < t.total * 1000 ? 'Resume' : 'Start'; }
    buttons.minus.disabled = run;
    buttons.plus.disabled = run;
    if (v.done && !beeped) {
      beeped = true;
      stopTicking();
      var loud = shouldBeep(t, Date.now());
      t = pause(t, Date.now());
      if (loud) {
        [0, 400, 800].forEach(function (ms) {
          beeps.push(setTimeout(function () { sound.beep(); }, ms));
        });
      }
    }
  }

  function tick() { render(); }

  function space() {
    var now = Date.now();
    if (running(t)) {
      t = pause(t, now);
      stopTicking();
    } else if (t.leftMs <= 0) {
      t = reset(t);
      beeped = false;
      clearBeeps();
    } else {
      t = start(t, now);
      beeped = false;
      stopTicking();
      interval = setInterval(tick, 200);
    }
    render();
  }

  function home() {
    stopTicking();
    clearBeeps();
    beeped = false;
    t = reset(t);
    render();
  }

  function pick(total) {
    if (running(t)) { return; }
    t = create(total);
    beeped = false;
    clearBeeps();
    prefs.write({ total: total });
    render();
  }

  function nudge(d) {
    if (running(t)) { return; }
    t = adjust(t, d);
    render();
  }

  var controlBar = document.getElementById('controls');
  buttons.minus = tool.button('−10 s', function () { nudge(-10); });
  buttons.go = tool.button('Start', space);
  buttons.plus = tool.button('+10 s', function () { nudge(10); });
  buttons.reset = tool.button('Reset', home);
  [buttons.minus, buttons.go, buttons.plus, buttons.reset].forEach(function (b) {
    controlBar.appendChild(b);
  });
  digits.addEventListener('click', space);

  var presetBar = document.getElementById('presets');
  PRESETS.forEach(function (p) {
    buttons[p] = tool.button(presetLabel(p), function () { pick(p); });
    presetBar.appendChild(buttons[p]);
  });

  var keys = {
    space: space, home: home,
    arrowup: function () { nudge(10); },
    arrowdown: function () { nudge(-10); },
    s: function () { leave(); window.location.href = '../../index.html'; }
  };
  PRESETS.forEach(function (p, i) { keys[String(i + 1)] = function () { pick(p); }; });
  tool.onKeys(keys);
  window.addEventListener('pagehide', leave);
  // Back/forward cache restores a page with its timers cleared: pick up again.
  window.addEventListener('pageshow', function () {
    stopTicking();
    if (running(t)) { interval = setInterval(tick, 200); }
    render();
  });
  tool.legend(document.getElementById('legend'), [
    ['Space', 'start / pause'], ['↑ ↓', '±10 s'], ['1–5', 'presets'],
    ['Home', 'reset'], ['S', 'home'], ['F', 'fullscreen']
  ]);
  render();
})(typeof globalThis !== 'undefined' ? globalThis : window);
