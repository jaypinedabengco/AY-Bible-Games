/*
 * The scoreboard: the night's teams as big tiles. The pure helpers sit first
 * so node can test them; the page wiring below only runs in a browser.
 *
 * Every change goes through teams.change (read the stored night, apply, write),
 * so points scored in a game in another tab are never overwritten by a stale
 * copy. This file never writes storage directly.
 */
(function (root) {
  'use strict';

  var BG = root.BibleGames = root.BibleGames || {};
  var T = BG.teams;

  // Buttons 2-5; a count below a team that has points is off, and says why.
  function countButtons(night) {
    var min = T.minCount(night);
    var out = [];
    for (var c = 2; c <= T.MAX; c++) {
      var enabled = c >= min;
      var reason = '';
      if (!enabled) {
        var top = 0;
        for (var i = 0; i < night.scores.length; i++) {
          if (night.scores[i] !== 0) { top = i; }
        }
        reason = 'Team ' + T.nameOf(night, top) + ' has points';
      }
      out.push({ count: c, enabled: enabled, reason: reason });
    }
    return out;
  }

  function tiles(night) {
    var n = T.shown(night);
    var lead = T.leaders(night, n);
    var out = [];
    for (var i = 0; i < n; i++) {
      out.push({
        team: i,
        letter: T.LETTERS[i],
        name: T.nameOf(night, i),
        score: night.scores[i],
        leader: lead.indexOf(i) !== -1
      });
    }
    return out;
  }

  // An Off night nobody has scored on: the page asks "How many teams?".
  function asking(night) {
    return night.count === 0 && T.minCount(night) === 2 &&
      night.scores.every(function (s) { return s === 0; });
  }

  // A point to a team, or nothing: not while the page is asking how many
  // teams there are, and not to a team that is not on the board.
  function addPoints(night, team, pts) {
    if (asking(night) || team >= T.shown(night)) { return night; }
    return T.award(night, team, pts, null);
  }

  BG.scoreboard = { countButtons: countButtons, tiles: tiles, asking: asking, addPoints: addPoints };

  if (typeof document === 'undefined') { return; }

  var tool = BG.tool;
  var store = T.browserStore();
  var board = document.getElementById('board');
  // Distinct accents per team; the letter and name are always printed too.
  var ACCENTS = ['#5aa9e6', '#e87a5a', '#5fbf7f', '#b58ae8', '#e8d35a'];
  var editing = -1;
  var confirming = false;

  function now() { return Date.now(); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }

  function change(fn) {
    T.change(store, now(), fn);
    draw();
  }

  function give(team, pts) {
    change(function (n) { return addPoints(n, team, pts); });
  }

  function undoLast() {
    if (editing !== -1) { return; }
    change(function (n) { return T.undo(n).night; });
  }

  function setCount(c) {
    change(function (n) { return T.setCount(n, c); });
  }

  function startRename(team) {
    editing = team;
    draw();
    var input = board.querySelector('input.sb-name');
    if (input) { input.focus(); input.select(); }
  }

  function nameField(tile, night) {
    if (editing !== tile.team) {
      var b = el('button', 'sb-name', tile.name);
      b.type = 'button';
      b.title = 'Click to rename';
      b.addEventListener('click', function () { startRename(tile.team); });
      return b;
    }
    var input = el('input', 'sb-name');
    input.type = 'text';
    input.maxLength = 16;
    input.value = tile.name;
    input.setAttribute('aria-label', 'Name for team ' + tile.letter);
    var done = false;
    function finish(save) {
      if (done) { return; }
      done = true;
      editing = -1;
      if (save) {
        var v = input.value;
        change(function (n) { return T.rename(n, tile.team, v); });
      } else { draw(); }
    }
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('blur', function () { finish(true); });
    return input;
  }

  function drawTile(tile, night) {
    var d = el('div', 'sb-tile' + (tile.leader ? ' leader' : ''));
    d.style.setProperty('--tile', ACCENTS[tile.team]);
    d.appendChild(el('div', 'sb-lead', tile.leader ? 'Leading' : ''));
    d.appendChild(el('div', 'sb-letter', 'Team ' + tile.letter));
    d.appendChild(nameField(tile, night));
    d.appendChild(el('div', 'sb-score', String(tile.score)));
    var pts = el('div', 'sb-pts');
    [['+1', 1], ['+5', 5], ['−1', -1]].forEach(function (p) {
      pts.appendChild(tool.button(p[0], function () { give(tile.team, p[1]); }));
    });
    d.appendChild(pts);
    return d;
  }

  function drawAsk() {
    board.appendChild(el('div', 'sb-ask', 'How many teams?'));
    var row = el('div', 'tool-row sb-counts');
    for (var c = 2; c <= T.MAX; c++) {
      row.appendChild(tool.button(String(c), (function (n) { return function () { setCount(n); }; })(c)));
    }
    board.appendChild(row);
  }

  function drawBar(night) {
    var bar = el('div', 'sb-bar');
    bar.appendChild(el('span', 'label', 'Teams'));
    var why = '';
    countButtons(night).forEach(function (cb) {
      var b = tool.button(String(cb.count), function () { setCount(cb.count); });
      if (cb.count === T.shown(night)) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); }
      if (!cb.enabled) { b.disabled = true; why = cb.reason; }
      bar.appendChild(b);
    });
    if (why) { bar.appendChild(el('span', 'sb-why', why)); }
    if (confirming) {
      bar.appendChild(el('span', 'sb-confirm', 'Start a new night? This sets every score to 0.'));
      bar.appendChild(tool.button('Yes', function () {
        confirming = false;
        change(function () { return T.fresh(now()); });
      }));
      bar.appendChild(tool.button('No', function () { confirming = false; draw(); }));
    } else {
      bar.appendChild(tool.button('New night', function () { confirming = true; draw(); }));
    }
    board.appendChild(bar);
  }

  function draw() {
    var night = store.read(now());
    board.textContent = '';
    if (asking(night)) {
      drawAsk();
      return;
    }
    var row = el('div', 'sb-tiles');
    tiles(night).forEach(function (t) { row.appendChild(drawTile(t, night)); });
    board.appendChild(row);
    drawBar(night);
  }

  // A required-teams game that scored on an Off night leaves the count at 0:
  // make it the number of teams actually shown.
  (function adopt() {
    var n = store.read(now());
    if (n.count === 0 && !n.scores.every(function (s) { return s === 0; })) {
      T.change(store, now(), function (night) { return T.setCount(night, T.shown(night)); });
    }
  })();

  var keys = {
    backspace: undoLast
  };
  T.LETTERS.forEach(function (L, i) {
    keys[L.toLowerCase()] = function () { give(i, 1); };
  });
  tool.onKeys(keys);
  tool.legend(document.getElementById('legend'), [
    ['A–E', 'point to a team'], ['Backspace', 'undo'], ['S', 'front page'], ['F', 'fullscreen']
  ]);

  root.addEventListener('storage', function (e) {
    if (!e || e.key === null || e.key === T.KEY) { if (editing === -1) { draw(); } }
  });
  root.addEventListener('focus', function () { if (editing === -1) { draw(); } });
  // Back/forward cache restores the page as it was left: read the night again.
  root.addEventListener('pageshow', function () { if (editing === -1) { draw(); } });
  draw();
})(typeof globalThis !== 'undefined' ? globalThis : window);
