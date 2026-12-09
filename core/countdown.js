/*
 * The countdown's pure functions, shared by Pass It Down (via boot.js) and the
 * Countdown tool. No DOM and no clock: the time is always an argument, which is
 * what lets the end of a countdown be tested by running it.
 */
(function (root) {
  'use strict';

  var BG = root.BibleGames = root.BibleGames || {};

  // A fixed time for the room to do something, shown as a number and counted
  // down. Separate from autoAdvance, which means music and an unpredictable
  // stop. Anything that is not a finite number from 1 to 600 is no countdown
  // at all, and only a literal true for advanceAtZero moves the screen on.
  var COUNTDOWN_MAX = 600;

  function plan(view) {
    if (!view) { return null; }
    var n = view.countdown;
    if (typeof n !== 'number' || !isFinite(n) || n < 1 || n > COUNTDOWN_MAX) { return null; }
    return { seconds: n, advanceAtZero: view.advanceAtZero === true };
  }

  // What a countdown shows at a moment in time. Rounds UP: a 10 second
  // countdown shows 10 the instant it starts and 1 through its last second, and
  // reads TIME! exactly when the time is up. Rounding down would show 9 at the
  // start and a 0 for a whole second before anything happened.
  function state(p, startedMs, nowMs) {
    var left = p.seconds * 1000 - (nowMs - startedMs);
    var remaining = left > 0 ? Math.ceil(left / 1000) : 0;
    var done = remaining === 0;
    return {
      remaining: remaining,
      text: done ? 'TIME!' : String(remaining),
      done: done,
      advance: done && p.advanceAtZero === true
    };
  }

  // Seconds as M:SS: 90 -> 1:30, 5 -> 0:05, 600 -> 10:00.
  function clock(seconds) {
    var s = Math.max(0, Math.floor(seconds));
    var r = s % 60;
    return Math.floor(s / 60) + ':' + (r < 10 ? '0' : '') + r;
  }

  BG.countdown = { plan: plan, state: state, clock: clock };
})(typeof globalThis !== 'undefined' ? globalThis : window);
