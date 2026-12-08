/*
 * One hand on a laptop, in front of a room.
 *
 * Space/click advance - ArrowLeft back - R reshuffle - O original order
 * F fullscreen - Home restart - ? show the key legend again - S back to the
 * start screen to change the round length or the language.
 *
 * 1-8 reveal an answer on a Top Answers board and X marks a wrong guess.
 *
 * A, B and C score a point for that team and Backspace takes the last one
 * back - but only in a game that has teams switched on, which is the only one
 * that passes those actions in.
 *
 * Nothing else is bound. Every extra binding is a chance to derail a service
 * by leaning on the keyboard. Escape is deliberately absent: browsers already
 * leave fullscreen on it, and binding it would only fight them.
 *
 * The key-to-action table is pure so it can be unit-tested; the DOM wiring
 * below it cannot be, so the table does all the deciding.
 */
(function (root) {
  'use strict';

  var KEYS = {
    ' ': 'advance',
    'arrowleft': 'back',
    'r': 'reshuffle',
    'o': 'originalOrder',
    'f': 'fullscreen',
    'home': 'restart',
    '?': 'help',
    's': 'setup',
    'a': 'teamA',
    'b': 'teamB',
    'c': 'teamC',
    'backspace': 'undo',
    // Top Answers: a number reveals that answer, X is a wrong guess. Only a
    // board does anything with them; every other game does not provide them.
    '1': 'reveal1', '2': 'reveal2', '3': 'reveal3', '4': 'reveal4',
    '5': 'reveal5', '6': 'reveal6', '7': 'reveal7', '8': 'reveal8',
    'x': 'strike',
  };

  function actionFor(key) {
    if (key === ' ') { return KEYS[' ']; }
    // Case-insensitive so caps lock cannot break the game mid-service.
    var found = KEYS[String(key).toLowerCase()];
    return found || null;
  }

  // The board keys step aside for a modifier, so Cmd+1 (switch tab) and Cmd+X
  // (cut) stay the browser's. The older keys are deliberately left as they were.
  function actionForEvent(e) {
    var name = actionFor(e.key);
    if (name && (e.metaKey || e.ctrlKey || e.altKey)
        && (name === 'strike' || name.indexOf('reveal') === 0)) {
      return null;
    }
    return name;
  }

  function toggleFullscreen(el) {
    var doc = document;
    var active = doc.fullscreenElement || doc.webkitFullscreenElement;
    if (active) {
      (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
    } else {
      (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    }
  }

  function attach(host, actions) {
    host.addEventListener('click', function () { actions.advance(); });
    document.addEventListener('keydown', function (e) {
      var name = actionForEvent(e);
      if (!name || !actions[name]) { return; }
      e.preventDefault();
      actions[name]();
    });
  }

  root.BibleGames = root.BibleGames || {};
  root.BibleGames.controls = {
    actionFor: actionFor,
    actionForEvent: actionForEvent,
    attach: attach,
    toggleFullscreen: toggleFullscreen,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
