/*
 * The night's teams.
 *
 * Two to five groups in the room score against each other over the evening,
 * across every game and tool: the night is stored once, under one key, and
 * forgotten twelve hours after it began so next week starts at nothing.
 * Everything here is pure and returns a NEW night - the time is an argument,
 * never read from a clock, which is what makes the expiry testable.
 */
(function (root) {
  'use strict';

  var BG = root.BibleGames = root.BibleGames || {};

  var MAX = 5;
  var NIGHT_MS = 43200000;
  var KEY = 'teams:night';
  var LETTERS = ['A', 'B', 'C', 'D', 'E'];
  var NAME_MAX = 16;

  function isNum(v) { return typeof v === 'number' && isFinite(v); }

  function cloneNight(n) {
    return {
      count: n.count,
      scores: n.scores.slice(),
      names: n.names.slice(),
      log: n.log.slice(),
      began: n.began
    };
  }

  function fresh(nowMs) {
    return { count: 0, scores: [0, 0, 0, 0, 0], names: LETTERS.slice(), log: [], began: nowMs };
  }

  // A name is trimmed and cut; nothing left means the team's letter.
  function cleanName(name, team) {
    var s = typeof name === 'string' ? name.trim().slice(0, NAME_MAX) : '';
    return s === '' ? LETTERS[team] : s;
  }

  // Anything that is not exactly a night - or that began too long ago - is a
  // fresh one. Storage is shared with whatever else wrote to this origin, so
  // it is checked rather than trusted. Scores of length 3 are last week's
  // nights and are padded.
  function load(raw, nowMs) {
    var n;
    try { n = raw ? JSON.parse(raw) : null; } catch (e) { return fresh(nowMs); }
    if (!n || typeof n !== 'object' || !isNum(n.began)) { return fresh(nowMs); }
    if (!Array.isArray(n.scores) || (n.scores.length !== 3 && n.scores.length !== MAX) ||
        !n.scores.every(isNum)) {
      return fresh(nowMs);
    }
    if (n.count !== 0 && !(n.count >= 2 && n.count <= MAX && n.count % 1 === 0)) {
      return fresh(nowMs);
    }
    if (!Array.isArray(n.log)) { return fresh(nowMs); }
    if (nowMs - n.began > NIGHT_MS) { return fresh(nowMs); }
    var scores = n.scores.slice();
    while (scores.length < MAX) { scores.push(0); }
    var names = [];
    for (var i = 0; i < MAX; i++) {
      names.push(cleanName(Array.isArray(n.names) ? n.names[i] : null, i));
    }
    return { count: n.count, scores: scores, names: names, log: n.log.filter(isEntry), began: n.began };
  }

  // A log entry undo can take back: a team 0-4 and a number of points. Any
  // other entry is dropped, or undoing it would make NaN or a sixth score.
  function isEntry(e) {
    return !!e && typeof e === 'object' && isNum(e.team) && e.team % 1 === 0 &&
      e.team >= 0 && e.team < MAX && isNum(e.points);
  }

  function setCount(night, count) {
    var next = cloneNight(night);
    if (isNum(count) && count % 1 === 0 && count >= 2) { next.count = count > MAX ? MAX : count; }
    else { next.count = 0; }
    return next;
  }

  // `tag` is null for a plain point; a board's id when a whole board is awarded.
  function award(night, team, points, tag) {
    var next = cloneNight(night);
    next.scores[team] += points;
    next.log.push({ team: team, points: points, tag: tag });
    return next;
  }

  function undo(night) {
    var next = cloneNight(night);
    var undone = next.log.pop() || null;
    if (undone) { next.scores[undone.team] -= undone.points; }
    return { night: next, undone: undone };
  }

  function rename(night, team, name) {
    var next = cloneNight(night);
    next.names[team] = cleanName(name, team);
    return next;
  }

  function nameOf(night, team) {
    return night.names && night.names[team] ? night.names[team] : LETTERS[team];
  }

  function highestScored(night) {
    var top = 0;
    for (var i = 0; i < night.scores.length; i++) {
      if (night.scores[i] !== 0) { top = i + 1; }
    }
    return top;
  }

  // How many teams to show: the night's own count, unless a required-teams
  // game scored on an Off night - which plays with teams but leaves the count
  // at 0 - in which case every team that scored, and never fewer than two. A
  // team that never existed is not shown as 0.
  function shown(night) {
    var n = Math.max(night.count, highestScored(night));
    return n < 2 ? 2 : n;
  }

  // The lowest count the scoreboard may offer: not below a team with points.
  function minCount(night) {
    return Math.max(2, highestScored(night));
  }

  // Indexes among the first `count` teams holding the top score; none when
  // everyone is on 0.
  function leaders(night, count) {
    var top = 0;
    var i;
    for (i = 0; i < count; i++) { if (night.scores[i] > top) { top = night.scores[i]; } }
    var out = [];
    if (top === 0) { return out; }
    for (i = 0; i < count; i++) { if (night.scores[i] === top) { out.push(i); } }
    return out;
  }

  // "Team A 3 · Team B 5", for the start screen and the scoreboard.
  function scoreText(night, count, prefix) {
    var parts = [];
    for (var i = 0; i < count; i++) {
      parts.push(prefix + nameOf(night, i) + ' ' + night.scores[i]);
    }
    return parts.join(' · ');
  }

  // Read the night as it is now, change it, save it. Every writer goes
  // through here so a second tab's points are never overwritten by a stale copy.
  function change(store, nowMs, fn) {
    var next = fn(store.read(nowMs));
    store.write(next);
    return next;
  }

  // The last night a write could NOT save. A browser that refuses storage still
  // plays, and the night must survive going back to the start screen and into
  // another game - each of which builds a new store and reads again. So when a
  // write fails the night is kept here, shared by every store, and read in
  // preference to whatever storage holds (which would be stale, or nothing).
  // A write that succeeds makes storage the truth again and clears it.
  var unsaved = null;

  function store(storage) {
    return {
      read: function (nowMs) {
        if (unsaved && nowMs - unsaved.began <= NIGHT_MS) { return cloneNight(unsaved); }
        try { return load(storage.getItem(KEY), nowMs); }
        catch (e) { return fresh(nowMs); }
      },
      write: function (night) {
        try {
          storage.setItem(KEY, JSON.stringify(night));
          unsaved = null;
          return true;
        } catch (e) {
          unsaved = cloneNight(night);
          return false;
        }
      }
    };
  }

  // localStorage itself may be undefined, or throw on the first touch.
  function browserStore() {
    try { return store(localStorage); }
    catch (e) { return store({ getItem: function () { return null; },
                               setItem: function () { throw e; } }); }
  }

  BG.teams = {
    MAX: MAX,
    NIGHT_MS: NIGHT_MS,
    KEY: KEY,
    LETTERS: LETTERS,
    fresh: fresh,
    load: load,
    setCount: setCount,
    award: award,
    undo: undo,
    rename: rename,
    nameOf: nameOf,
    shown: shown,
    minCount: minCount,
    leaders: leaders,
    scoreText: scoreText,
    change: change,
    store: store,
    browserStore: browserStore
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
