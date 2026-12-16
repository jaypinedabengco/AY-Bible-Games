/*
 * Putting a session together.
 *
 * buildSession holds all the rules and no DOM, so it can be tested. start()
 * is the thin browser wrapper: real image probing, machine, painter, keys.
 *
 * Every image is resolved up front. That is what makes variant eligibility
 * decidable (a variant is only eligible if its pictures exist) and makes
 * everything after it synchronous, so a reveal never waits on a decode.
 */
(function (root) {
  'use strict';

  var BG = root.BibleGames;
  if (!BG.teams && typeof require === 'function') { require('./teams.js'); }
  if (!BG.teams) { throw new Error('core/teams.js must load before core/boot.js'); }
  if (!BG.countdown && typeof require === 'function') { require('./countdown.js'); }
  if (!BG.countdown) { throw new Error('core/countdown.js must load before core/boot.js'); }

  function imageNames(variant) {
    if (variant.clues) {
      return variant.clues.map(function (c) { return c.img; });
    }
    // A trail keeps its pictures inside its steps, not at the top of the
    // variant. Leaving them out here meant they were never resolved, so
    // uploaded pictures sat in the folder while the game went on showing
    // words - with nothing to say anything was wrong.
    if (variant.items) {
      var names = [];
      variant.items.forEach(function (step) {
        (step.pictures || []).forEach(function (pic) {
          if (pic.img) { names.push(pic.img); }
        });
      });
      return names;
    }
    return variant.img ? [variant.img] : [];
  }

  function variantKey(puzzle, index) { return puzzle.id + '#' + index; }

  // The dropdown on the start screen. Round numbers only, never more than the
  // deck can actually fill, and always an "all" option so a small deck is
  // playable end to end. A deck of 3 offers only "All (3)": offering 5 when
  // there are 3 would give a round of 3 anyway and look like a bug.
  var SIZE_STEPS = [5, 10, 15, 20, 25, 30];

  function sizeOptions(playable, preferred) {
    if (playable <= 0) { return []; }
    var out = [];
    // A deck whose own round is smaller than the smallest step offers it
    // first: a round of Bible Jeopardy is ONE board, and a dropdown that
    // started at 5 would quietly turn a round into five boards.
    if (typeof preferred === 'number' && preferred > 0 && preferred < SIZE_STEPS[0]
        && preferred < playable) {
      out.push({ value: preferred, label: String(preferred) });
    }
    SIZE_STEPS.forEach(function (n) {
      if (n < playable) { out.push({ value: n, label: String(n) }); }
    });
    out.push({ value: playable, label: 'All (' + playable + ')' });
    return out;
  }

  // Only offer a language there is something to play in. A deck whose Tagalog
  // quotes are all still waiting for their text offers English alone, rather
  // than a choice that leads to an empty round.
  var LANG_NAMES = { en: 'English', fil: 'Tagalog' };

  function langOptions(languages, playableByLang) {
    var live = (languages || []).filter(function (l) {
      return (playableByLang[l] || 0) > 0;
    });
    if (live.length < 2) { return []; }
    return live.map(function (l) {
      return { value: l, label: (LANG_NAMES[l] || l) + ' (' + playableByLang[l] + ')' };
    });
  }

  // What has already been asked, remembered between sessions.
  //
  // The in-memory set only ever lasted one evening, so reloading the page - or
  // running the game a fortnight later - started the whole deck again. A
  // programme that meets weekly wants the deck walked through over weeks, so
  // this is written to localStorage and read back on start. All three accessors
  // are wrapped: a private window throws on the first touch.
  // The key is shared with the game master page, which is where the record can
  // be CLEARED. Clearing throws away weeks of a programme's progress, so it
  // sits behind the sign-in rather than one click away on a projector in a room
  // full of people.
  function askedKey(deckId) { return 'asked:' + (deckId || 'deck'); }

  // Most decks here are CONSUMED by being played: Who Said It? holds 322
  // quotes and the room should work through them rather than hear the same
  // one twice, so what has been asked is remembered across evenings.
  //
  // An EVERGREEN deck is the opposite. Hot Potato's cards are performances -
  // "give two verses that have helped you" is a different answer every time
  // because it is a different person - so remembering them does not prevent a
  // repeat, it just empties the deck. After 162 cards the game would report
  // itself finished and stop, which is exactly wrong for a game whose whole
  // point is that it never runs out. Such a deck sets `remembers: false`.
  function remembers(deck) { return !deck || deck.remembers !== false; }

  function loadAsked(deckId) {
    try {
      var raw = localStorage.getItem(askedKey(deckId));
      var list = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(list) ? list : []);
    } catch (e) { return new Set(); }
  }

  function saveAsked(deckId, seen) {
    try {
      var list = [];
      seen.forEach(function (k) { list.push(k); });
      localStorage.setItem(askedKey(deckId), JSON.stringify(list));
    } catch (e) { /* private window: the record just does not persist */ }
  }

  function forgetAsked(deckId) {
    try { localStorage.removeItem(askedKey(deckId)); }
    catch (e) { /* nothing to do; the caller clears its own copy anyway */ }
  }

  // Language is asked of the VARIANT, falling back to the puzzle's, which
  // falls back to English. That keeps the two picture games - whose puzzles
  // carry lang and whose variants do not - working exactly as before.
  function langOf(puzzle, variant) { return variant.lang || puzzle.lang || 'en'; }

  function buildSession(deck, resolve, rng, opts) {
    var seen = (opts && opts.seen) || null;
    var normalized = BG.normalize.normalizeDeck(deck);
    var want = (opts && opts.lang) || null;
    var pool = normalized.puzzles.filter(function (p) {
      return normalized.languages.indexOf(p.lang) !== -1;
    });

    var wanted = [];
    pool.forEach(function (p) {
      p.variants.forEach(function (v) {
        imageNames(v).forEach(function (n) {
          if (wanted.indexOf(n) === -1) { wanted.push(n); }
        });
      });
    });

    return Promise.all(wanted.map(resolve)).then(function (urls) {
      var resolved = {};
      wanted.forEach(function (name, i) { resolved[name] = urls[i]; });

      function srcFor(name) {
        return Object.prototype.hasOwnProperty.call(resolved, name)
          ? resolved[name] : null;
      }

      function available(variant) {
        // A quote with no text yet is DORMANT, exactly as a variant whose
        // picture is missing is: it waits, and is never drawn. Without this it
        // gets picked and paints the word "null" on the projector - which it
        // did, in front of a test round.
        if (variant.type === 'quote' && !variant.quote) { return false; }
        // A trail is the opposite case, and the distinction matters: it is
        // written in words and GROWS pictures, so a missing one is expected
        // rather than broken. Requiring them would make every unfinished trail
        // vanish from the deck.
        if (variant.type === 'trail') { return (variant.items || []).length > 0; }
        // A map with no extent or no pin is dormant for the same reason. This
        // one is not reachable from the generated deck - the extent is derived
        // and the coordinate is checked - but the deck manager can hand-author
        // a map puzzle, and the failure is ugly: paint.js throws AFTER
        // host.innerHTML has been cleared, and draw() has no try/catch, so the
        // room gets a black rectangle in the middle of a round.
        if (variant.type === 'map') { return !!(variant.extent && variant.at); }
        var names = imageNames(variant);
        if (!names.length) { return true; }   // text and order need no picture
        return names.every(function (n) { return srcFor(n) !== null; });
      }

      var playable = [];
      pool.forEach(function (p) {
        // Language first: a puzzle with nothing in the chosen language is not
        // in this round at all. That is different from a puzzle whose pictures
        // are missing, which IS kept below so the gap is visible - a person
        // whose Tagalog line has not been written yet is not a fault to show,
        // it is simply not part of a Tagalog round.
        var inLang = p.variants.filter(function (v) {
          return !want || langOf(p, v) === want;
        });
        if (!inLang.length) { return; }

        var options = BG.variants.eligible(p, available).filter(function (v) {
          return inLang.indexOf(v) !== -1;
        });
        if (want && !options.length) { return; }

        // Rounds: prefer a variant this evening has not shown yet. Only
        // RESOLVABLE variants are considered, so a placeholder waiting for its
        // picture never drags its book into a later round just to be dropped.
        var chosen;
        if (seen) {
          var fresh = options.filter(function (v) {
            return !seen.has(variantKey(p, p.variants.indexOf(v)));
          });
          if (!fresh.length) { return; }          // nothing new to show
          chosen = BG.variants.pick(fresh, rng);
        } else {
          // If nothing resolved, keep the first variant anyway so the card
          // renders a loud placeholder. Dropping the puzzle would hide a
          // missing file, and this site is published - a silent gap online is
          // far harder to notice than a red question mark.
          chosen = options.length ? BG.variants.pick(options, rng) : inLang[0];
        }
        playable.push({ puzzle: p, variant: chosen });
      });

      // buildOrder reads slot and difficulty off the objects it is given, but
      // slot belongs to the puzzle and difficulty to the variant - so hand it
      // a carrier exposing both, then map back to the pair.
      var carriers = playable.map(function (pair) {
        return {
          slot: pair.puzzle.slot,
          difficulty: pair.variant.difficulty,
          pair: pair,
        };
      });

      if (!carriers.length) {
        return { deck: normalized, items: [], keys: [], srcFor: srcFor };
      }

      var ordered = BG.order.buildOrder(carriers, {
        rng: rng,
        shuffle: normalized.shuffle,
        // The start screen's choice wins over the deck's own default.
        sessionSize: (opts && opts.sessionSize) || normalized.sessionSize,
      });

      var items = ordered.map(function (c) { return c.pair; });
      return {
        deck: normalized,
        items: items,
        // What this round used, so the caller can exclude it from the next one.
        keys: items.map(function (pair) {
          return variantKey(pair.puzzle, pair.puzzle.variants.indexOf(pair.variant));
        }),
        srcFor: srcFor,
      };
    });
  }

  // Whether this screen is one that moves on its own, and for how long.
  // Pure, and deliberately OUTSIDE draw(): draw is a closure inside play()
  // that no test in this project can reach, and "only a view that asks gets
  // a clock" is the behaviour all seven existing games depend on. That is
  // worth one exported function to be able to assert by running it.
  function autoDelayMs(view, deck) {
    if (!view || !view.autoAdvance) { return null; }
    // core/sound.js is loaded by ONE page. Without it the game runs silently
    // and still advances - audio never blocks play.
    var snd = root.BibleGames && root.BibleGames.sound;
    return snd ? snd.delayMs(deck && deck.musicSeconds) : 12000;
  }

  // ---- Name That Hymn ----
  // The tune a screen plays as it is drawn, and again on P: its notes and
  // tempo, or null for a screen with nothing to play. Pure and exported for the
  // same reason autoDelayMs is: draw() cannot be reached by a test.
  function melodyFor(view) {
    if (!view || view.kind !== 'hymn' || !view.notes || !view.notes.length) { return null; }
    return { notes: view.notes, bpm: view.bpm };
  }

  // Whether a deck plays tunes (Name That Hymn). Asked of the normalized deck.
  function hasHymns(normalized) {
    return normalized.puzzles.some(function (p) {
      return p.variants.some(function (v) { return v.type === 'hymn'; });
    });
  }

  // A fixed time for the room to do something, shown as a number and counted
  // down, lives in core/countdown.js (shared with the Countdown tool).
  var countdownPlan = BG.countdown.plan;
  var countdownState = BG.countdown.state;

  // The night's teams live in core/teams.js. These are the local names.
  var T = BG.teams;
  var setTeamCount = T.setCount;
  var awardPoints = T.award;
  var undoAward = T.undo;
  var scoreText = T.scoreText;

  // What this game plays with, given the deck's own say and the start screen's.
  // A deck that forbids teams plays without and leaves the night alone. One
  // that requires them plays with at least two, but only an already-chosen
  // count is saved: forcing a game must not turn tomorrow's Off into 2 teams.
  function applyChoice(night, deckTeams, chosen) {
    if (deckTeams === false) { return { night: night, playCount: 0 }; }
    if (deckTeams === 'required') {
      var count = (chosen >= 2 && chosen <= T.MAX) ? chosen : 2;
      return {
        night: night.count !== 0 ? setTeamCount(night, count) : night,
        playCount: count
      };
    }
    return { night: setTeamCount(night, chosen), playCount: setTeamCount(night, chosen).count };
  }

  // The in-game scoreboard's line. "Team A 3 · Team B 5" for two or three
  // teams under their letters, as it always was; with four or five teams, or
  // any team renamed, the names stand alone ("Lions 3 · B 5") so the line
  // stays short enough to fit the top of the screen.
  function boardParts(night, count) {
    var labels = teamLabels(night, count);
    var out = [];
    for (var i = 0; i < count; i++) { out.push(labels[i] + ' ' + night.scores[i]); }
    return out;
  }

  // Each team as the scoreboard names it: "Team A" while there are two or
  // three unrenamed teams, else the bare name. Bible Jeopardy's standings and
  // its "+4  Team B" line use the same, so the room reads one name throughout.
  function teamLabels(night, count) {
    var renamed = false;
    var i;
    for (i = 0; i < count; i++) {
      if (T.nameOf(night, i) !== T.LETTERS[i]) { renamed = true; }
    }
    var prefix = count > 3 || renamed ? '' : 'Team ';
    var out = [];
    for (i = 0; i < count; i++) { out.push(prefix + T.nameOf(night, i)); }
    return out;
  }

  function boardText(night, count) {
    return boardParts(night, count).join(' \u00b7 ');
  }

  // What the start screen's Teams menu offers, and what it starts on. A deck
  // that requires teams has no Off. The night's count wins; a required deck on
  // an Off night starts on the count the scoreboard would show, so a team that
  // already has points is not hidden.
  function teamOptions(deckTeams) {
    var out = deckTeams === 'required' ? [] : [{ value: 0, label: 'Off' }];
    for (var n = 2; n <= T.MAX; n++) { out.push({ value: n, label: n + ' teams' }); }
    return out;
  }

  function teamPreselect(night, deckTeams) {
    if (deckTeams === 'required' && night.count === 0) { return T.shown(night); }
    return night.count;
  }

  // The keys a game with teams adds. With none, no actions at all: attach()
  // ignores a key whose action is missing, so A and Backspace do nothing.
  function teamActions(playCount, onAward, onUndo) {
    var out = {};
    if (!playCount) { return out; }
    function award(team) { return function () { onAward(team); }; }
    out.teamA = award(0);
    out.teamB = award(1);
    if (playCount >= 3) { out.teamC = award(2); }
    if (playCount >= 4) { out.teamD = award(3); }
    if (playCount >= 5) { out.teamE = award(4); }
    out.undo = function () { onUndo(); };
    return out;
  }

  // Top Answers. The state of a board - what has been said, the wrong guesses,
  // whether its points have been given out - lives HERE, per puzzle id, outside
  // the stage machine, so going back to an earlier board finds it as it was
  // left. Every function is pure and returns a new state.
  var MAX_STRIKES = 3;

  function copyBoard(s) {
    return { revealed: s.revealed.slice(), strikes: s.strikes, awarded: s.awarded };
  }

  function freshBoard(size) {
    var revealed = [];
    for (var i = 0; i < size; i++) { revealed.push(false); }
    return { revealed: revealed, strikes: 0, awarded: false };
  }

  // 0-based. A key with no answer behind it (7 on a five-answer board), or one
  // already showing, changes nothing. A board that has been awarded is closed:
  // its points were given for what was showing then, and a late reveal or
  // strike would leave the screen saying a total nobody was given. Backspace
  // reopens it.
  function revealSlot(state, index) {
    var next = copyBoard(state);
    if (next.awarded) { return next; }
    if (typeof index === 'number' && index % 1 === 0
        && index >= 0 && index < next.revealed.length) {
      next.revealed[index] = true;
    }
    return next;
  }

  function strikeBoard(state) {
    var next = copyBoard(state);
    if (next.awarded) { return next; }
    next.strikes = Math.min(MAX_STRIKES, next.strikes + 1);
    return next;
  }

  function revealAllSlots(state) {
    var next = copyBoard(state);
    next.revealed = next.revealed.map(function () { return true; });
    return next;
  }

  function setBoardAwarded(state, flag) {
    var next = copyBoard(state);
    next.awarded = flag === true;
    return next;
  }

  // What the team is owed: the points of the answers that were SAID.
  function boardTotal(state, answers) {
    var sum = 0;
    for (var i = 0; i < answers.length; i++) {
      if (state.revealed[i]) { sum += answers[i].points; }
    }
    return sum;
  }

  // The state laid over the view, for painting. A copy: the view comes fresh
  // from views.js every time and the renderer must not be able to change it.
  function mergeBoard(view, state) {
    if (!view || view.kind !== 'board') { return view; }
    var merged = Object.assign({}, view);
    merged.slots = view.slots.map(function (slot, i) {
      return Object.assign({}, slot, { shown: slot.shown || state.revealed[i] === true });
    });
    merged.strikes = state.strikes;
    merged.awarded = state.awarded;
    merged.total = boardTotal(state, view.slots);
    return merged;
  }

  // A team key. On a board it gives the board's revealed total, once; anywhere
  // else it is the plain point it always was. A board with nothing revealed is
  // owed nothing, so it is not marked awarded - a stray keypress must not lock
  // the board before anything has been said.
  function awardBoard(night, team, id, state, answers) {
    var total = boardTotal(state, answers);
    if (state.awarded || total === 0) { return { night: night, state: state }; }
    return { night: awardPoints(night, team, total, id),
             state: setBoardAwarded(state, true) };
  }

  // ---- Two Truths and a Lie ----
  // A card where every team that was right scores, but each only once: the
  // driver presses A, then C, and a second A changes nothing. No new state is
  // kept - the night's own log already says it, because the point is tagged
  // with the card's id. Backspace pops that entry, so an undone team can be
  // given its point again, and a new night forgets every card.
  function scoredOnCard(night, team, id) {
    return (night.log || []).some(function (e) { return e.team === team && e.tag === id; });
  }

  function awardOnce(night, team, id) {
    if (scoredOnCard(night, team, id)) { return night; }
    return awardPoints(night, team, 1, id);
  }

  function teamAward(night, team, view, states) {
    // ---- Two Truths and a Lie ----
    if (view && view.oncePerTeam && view.id) {
      return { night: awardOnce(night, team, view.id), states: states };
    }
    if (view && view.kind === 'jeopardy') { return jeopardyTeamAward(night, team, view, states); }
    if (view && view.kind === 'zoom') { return zoomAward(night, team, view, states); }
    if (!view || view.kind !== 'board') {
      return { night: awardPoints(night, team, 1, null), states: states };
    }
    var state = states[view.id] || freshBoard(view.slots.length);
    var done = awardBoard(night, team, view.id, state, view.slots);
    var next = Object.assign({}, states);
    next[view.id] = done.state;
    return { night: done.night, states: next };
  }

  // Backspace. It takes back the last score change, whatever board it was on,
  // and frees THAT board to be awarded again - the tag says which.
  function undoBoard(night, states) {
    var u = undoAward(night);
    var next = Object.assign({}, states);
    if (u.undone && u.undone.tag && next[u.undone.tag]) {
      next[u.undone.tag] = next[u.undone.tag].revealed
        ? setBoardAwarded(next[u.undone.tag], false)
        : Object.assign({}, next[u.undone.tag], { awarded: false, given: 0 });
    }
    // Bible Jeopardy: a tile's tag is its board, category and value.
    if (u.undone && u.undone.tag) { next = jeopardyReopen(next, u.undone.tag); }
    return { night: u.night, states: next, undone: u.undone };
  }

  // ---- Bible Jeopardy ----
  //
  // A board of categories, each a column of tiles worth 1 to 5. As Top
  // Answers' board does, it keeps its live state HERE, per board id, outside
  // the stage machine: where the cursor is, which tile is open and how far
  // (DOUBLE!, its clue, its answer), which tiles are used, and which team was
  // given each. The machine sees two screens - the board, and the standings
  // when it is done - and everything between happens on the first. Every
  // function is pure and returns a new state.
  //
  // A tile is numbered down its column: index = category * rows + row, where
  // row 0 is the tile worth 1 (validate.js holds every column to 1..5 in
  // order, so a tile's value is its row + 1).

  function jeopardyFresh(cats, rows) {
    var used = [];
    var awarded = [];
    for (var i = 0; i < cats * rows; i++) { used.push(false); awarded.push(null); }
    return { kind: 'jeopardy', used: used, awarded: awarded, rows: rows, cursor: 0,
             open: null, phase: 'board' };
  }

  function jeopardyCopy(s) {
    return { kind: 'jeopardy', used: s.used.slice(), awarded: s.awarded.slice(), rows: s.rows,
             cursor: s.cursor, open: s.open, phase: s.phase };
  }

  // A board's state as it was saved, if it is still one this board can use:
  // the right size, every field the right type. Anything else is a fresh
  // board - a stale or hand-edited record must not crash a youth night.
  function jeopardyRestore(saved, cats, rows) {
    var n = cats * rows;
    var ok = saved && typeof saved === 'object' && saved.kind === 'jeopardy' && saved.rows === rows
      && Array.isArray(saved.used) && saved.used.length === n
      && Array.isArray(saved.awarded) && saved.awarded.length === n
      && typeof saved.cursor === 'number' && saved.cursor >= 0 && saved.cursor < n
      && (saved.open === null || (typeof saved.open === 'number' && saved.open >= 0 && saved.open < n))
      && ['board', 'double', 'clue', 'answer'].indexOf(saved.phase) !== -1
      && (saved.phase === 'board') === (saved.open === null);
    if (!ok) { return jeopardyFresh(cats, rows); }
    var s = jeopardyCopy(saved);
    for (var i = 0; i < n; i++) {
      s.used[i] = s.used[i] === true;
      if (typeof s.awarded[i] !== 'number') { s.awarded[i] = null; }
    }
    return s;
  }

  // One step on the grid, stopping at every edge: a cursor that wraps from the
  // last column to the first sends a driver hunting across the screen.
  function jeopardyMove(state, dc, dr) {
    var next = jeopardyCopy(state);
    if (next.phase !== 'board') { return next; }
    var rows = next.rows;
    var cats = next.used.length / rows;
    var c = Math.floor(next.cursor / rows) + dc;
    var r = (next.cursor % rows) + dr;
    c = Math.max(0, Math.min(cats - 1, c));
    r = Math.max(0, Math.min(rows - 1, r));
    next.cursor = c * rows + r;
    return next;
  }

  // Only from the grid, only a tile that is there and not yet awarded. An
  // unused tile opens on its clue (the Double says so first). A used tile
  // nobody has been given - its answer was shown, or its award was taken back
  // with Backspace - opens straight on its answer, where a team key can give
  // it: that is how a point given to the wrong team reaches the right one. A
  // tile already given to a team stays shut.
  function jeopardyOpenable(state, index) {
    return typeof index === 'number' && index % 1 === 0 && index >= 0
      && index < state.used.length && state.awarded[index] === null;
  }

  function jeopardyOpen(state, index, doubleIndex) {
    var next = jeopardyCopy(state);
    if (next.phase !== 'board' || !jeopardyOpenable(next, index)) { return next; }
    next.open = index;
    next.cursor = index;
    if (next.used[index]) { next.phase = 'answer'; }
    else { next.phase = index === doubleIndex ? 'double' : 'clue'; }
    return next;
  }

  function jeopardyComplete(state) {
    return state.used.every(function (u) { return u === true; });
  }

  // Forward one sub-screen: DOUBLE! -> clue -> answer -> the board. Showing
  // the answer is what uses a tile up; reading its clue is not, so a tile
  // opened by mistake and backed out of stays playable.
  function jeopardyStep(state) {
    var next = jeopardyCopy(state);
    if (next.phase === 'double') { next.phase = 'clue'; }
    else if (next.phase === 'clue') { next.phase = 'answer'; next.used[next.open] = true; }
    else if (next.phase === 'answer') { next.phase = 'board'; next.open = null; }
    return next;
  }

  // Back one sub-screen: answer -> clue -> the board; DOUBLE! -> the board.
  // An answer once shown stays shown: the tile stays used.
  function jeopardyStepBack(state) {
    var next = jeopardyCopy(state);
    if (next.phase === 'answer') { next.phase = 'clue'; }
    else if (next.phase === 'clue' || next.phase === 'double') {
      next.phase = 'board';
      next.open = null;
    }
    return next;
  }

  // Every key and click a board takes, decided in one place. `action` is
  // 'go' (Space), 'enter', 'up', 'down', 'right', 'back' (ArrowLeft) or
  // { click: tileIndex | null }. `board` is the view's board: its categories,
  // its rows and which tile is the Double. `machine` is 'advance' when the
  // stage machine should move on (a complete board, to its standings), else
  // null: nothing on a board ever moves the machine BACK, so leaning on
  // ArrowLeft on the grid cannot drop the room out of the game.
  function jeopardyPress(state, action, board) {
    var click = action && typeof action === 'object';
    if (state.phase === 'board') {
      if (action === 'up') { return { state: jeopardyMove(state, 0, -1), machine: null }; }
      if (action === 'down') { return { state: jeopardyMove(state, 0, 1), machine: null }; }
      if (action === 'right') { return { state: jeopardyMove(state, 1, 0), machine: null }; }
      if (action === 'back') { return { state: jeopardyMove(state, -1, 0), machine: null }; }
      // Space on a complete board goes on to the standings. Enter always
      // means "open the tile under the cursor", so on a complete board it can
      // still reopen a tile whose award was taken back; it never leaves.
      if (jeopardyComplete(state) && action === 'go') {
        return { state: state, machine: 'advance' };
      }
      if (action === 'go' || action === 'enter') {
        return { state: jeopardyOpen(state, state.cursor, board.double), machine: null };
      }
      // A click opens the tile it landed on. A click beside the tiles does
      // nothing: a stray tap must not open a clue in front of the room.
      if (click) {
        return { state: action.click === null ? state
          : jeopardyOpen(state, action.click, board.double), machine: null };
      }
      return { state: state, machine: null };
    }
    if (action === 'go' || action === 'enter' || click) {
      return { state: jeopardyStep(state), machine: null };
    }
    if (action === 'back') { return { state: jeopardyStepBack(state), machine: null }; }
    return { state: state, machine: null };
  }

  function jeopardyTile(board, index) {
    var c = Math.floor(index / board.rows);
    var r = index % board.rows;
    var cat = board.categories[c];
    return { category: cat.name, tile: cat.tiles[r], c: c, r: r,
             double: index === board.double };
  }

  function jeopardyPoints(board, index) {
    var t = jeopardyTile(board, index);
    return t.tile.value * (t.double ? 2 : 1);
  }

  // A team key on an open tile - its clue or its answer, never DOUBLE!, which
  // nobody has heard yet - gives its value, twice it on the Double, once.
  // With no tile open it gives nothing at all: not the plain point a team key
  // gives in other games, which on a board would be points for nothing.
  function jeopardyAward(night, team, id, state, board) {
    var i = state.open;
    if (i === null || (state.phase !== 'clue' && state.phase !== 'answer')
        || state.awarded[i] !== null) {
      return { night: night, state: state };
    }
    var t = jeopardyTile(board, i);
    var next = jeopardyCopy(state);
    next.awarded[i] = team;
    next.used[i] = true;
    var tag = id + ':' + (t.c + 1) + ':' + t.tile.value;
    return { night: awardPoints(night, team, jeopardyPoints(board, i), tag), state: next };
  }

  function jeopardyTeamAward(night, team, view, states) {
    var b = view.board;
    var state = states[view.id] || jeopardyFresh(b.categories.length, b.rows);
    var done = jeopardyAward(night, team, view.id, state, b);
    var next = Object.assign({}, states);
    next[view.id] = done.state;
    return { night: done.night, states: next };
  }

  // Backspace undid an award tagged "bj-07:2:3": that tile may be given again.
  // It stays used - its answer was seen - and opens on its answer. Only a tag
  // naming a bj- board whose state is a Jeopardy board's is read: any other
  // game's tag, whatever its shape, changes nothing here.
  function jeopardyReopen(states, tag) {
    var m = /^(bj-[^:]+):(\d+):(\d+)$/.exec(String(tag));
    if (!m || !states[m[1]] || states[m[1]].kind !== 'jeopardy'
        || !Array.isArray(states[m[1]].awarded)) { return states; }
    var s = states[m[1]];
    var index = (Number(m[2]) - 1) * s.rows + (Number(m[3]) - 1);
    if (index < 0 || index >= s.awarded.length) { return states; }
    var next = Object.assign({}, states);
    var copy = jeopardyCopy(s);
    copy.awarded[index] = null;
    next[m[1]] = copy;
    return next;
  }

  // The night's teams, highest first (ties in team order), leaders marked.
  function jeopardyStandings(night, count) {
    var top = T.leaders(night, count);
    var labels = teamLabels(night, count);
    var out = [];
    for (var i = 0; i < count; i++) {
      out.push({ name: labels[i], score: night.scores[i], leader: top.indexOf(i) !== -1, i: i });
    }
    out.sort(function (a, b) { return b.score - a.score || a.i - b.i; });
    return out.map(function (r) { return { name: r.name, score: r.score, leader: r.leader }; });
  }

  // The state laid over the view, for painting: what THIS sub-screen may show
  // and nothing more. The view from views.js carries the whole board so a key
  // can act without another trip to the deck; it never reaches the painter.
  // The grid knows values, not clues, and not which tile is the Double. A clue
  // is in the page only once its tile is open, an answer only once Space shows
  // it. `opts`: keys ("A B C", for the hint), names (each team's name) and,
  // on the standings screen, standings.
  function jeopardyMerge(view, state, opts) {
    if (!view || view.kind !== 'jeopardy') { return view; }
    var o = opts || {};
    var out = { kind: 'jeopardy', id: view.id, badge: view.badge, answered: null };
    if (view.phase === 'standings') {
      out.phase = 'standings';
      out.standings = o.standings || [];
      out.hint = 'Space: next';
      return out;
    }
    var b = view.board;
    out.phase = state.phase;
    if (state.phase === 'board') {
      out.complete = jeopardyComplete(state);
      out.grid = {
        categories: b.categories.map(function (c) { return c.name; }),
        rows: b.rows,
        tiles: state.used.map(function (u, i) {
          return { index: i, value: b.categories[Math.floor(i / b.rows)].tiles[i % b.rows].value,
                   used: u, cursor: i === state.cursor };
        }),
      };
      out.hint = out.complete ? 'Board complete · Space: standings'
        : 'Arrows move · Enter or click opens a tile';
      return out;
    }
    var t = jeopardyTile(b, state.open);
    var tile = { category: t.category, value: t.tile.value,
                 points: jeopardyPoints(b, state.open), double: t.double };
    var given = state.awarded[state.open];
    var award = given === null && o.keys
      ? o.keys + ': score ' + tile.points + ' · ' : '';
    if (state.phase === 'double') {
      out.hint = 'Space: the clue';
    } else {
      tile.clue = t.tile.clue;
      if (state.phase === 'answer') {
        tile.answer = t.tile.answer;
        tile.ref = t.tile.ref || null;
        out.hint = award + 'Space: back to the board';
      } else {
        out.hint = award + 'Space: the answer';
      }
      if (given !== null) {
        tile.scored = { team: (o.names && o.names[given]) || T.LETTERS[given], points: tile.points };
      }
    }
    out.tile = tile;
    return out;
  }

  // Whether a deck plays Jeopardy boards. Asked of the normalized deck.
  function hasJeopardy(normalized) {
    return normalized.puzzles.some(function (p) {
      return p.variants.some(function (v) { return v.type === 'jeopardy'; });
    });
  }

  // Each Jeopardy board's tiles, saved per deck under its board id, so a
  // reload does not lose a board half-played. Wrapped: a private window
  // throws on the first touch, and then the board simply is not saved.
  function jeopardyKey(deckId) { return 'jeopardy:' + (deckId || 'deck'); }

  function loadJeopardy(deckId) {
    try {
      var raw = localStorage.getItem(jeopardyKey(deckId));
      var all = raw ? JSON.parse(raw) : {};
      return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
    } catch (e) { return {}; }
  }

  function saveJeopardy(deckId, id, state) {
    try {
      var all = loadJeopardy(deckId);
      if (state) { all[id] = state; } else { delete all[id]; }
      localStorage.setItem(jeopardyKey(deckId), JSON.stringify(all));
    } catch (e) { /* private window: the board just does not persist */ }
  }

  // The tile a click landed on, found by walking up from the element clicked
  // to the host. paint.js marks each tile with data-bj-tile.
  function tileFromTarget(node, stopAt) {
    while (node && node !== stopAt) {
      var v = node.getAttribute ? node.getAttribute('data-bj-tile') : null;
      if (v !== null && v !== undefined && v !== '') { return Number(v); }
      node = node.parentNode;
    }
    return null;
  }
  // ---- end Bible Jeopardy ----

  // ---- Emoji Stories + Zoom In ----
  // Zoom In. A picture is worth what the FURTHEST-OUT level already shown says
  // - 4 at 8x down to 1 at the answer - so stepping back to a closer level
  // cannot raise it. It is given once, tagged with the picture's id, so
  // Backspace takes it back and opens that picture again. Its state is
  // { awarded, given, furthest }: whether it has been scored, how many points
  // were given (the label shows that, not the worth of the level now on
  // screen), and the furthest step shown. All pure.
  function zoomState(s) {
    return Object.assign({ awarded: false, given: 0, furthest: 0 }, s || {});
  }

  function zoomSeen(state, view) {
    var s = zoomState(state);
    s.furthest = Math.max(s.furthest, view.step || 0);
    return s;
  }

  function zoomMerge(view, state) {
    var s = zoomState(state);
    var step = Math.max(view.step || 0, s.furthest);
    return Object.assign({}, view, {
      points: BG.views.zoomPoints(step), awarded: s.awarded, given: s.given });
  }

  // What a team key would award now: the picture at the stage on screen, with
  // what has been shown and given laid over it. Null for anything else.
  function zoomOnScreen(item, stage, states) {
    var v = BG.views.viewForItem(item, stage);
    if (!v || v.kind !== 'zoom') { return null; }
    return zoomMerge(v, zoomSeen(states[v.id], v));
  }

  function zoomAward(night, team, view, states) {
    var state = zoomState(states[view.id]);
    if (state.awarded || !(view.points > 0)) { return { night: night, states: states }; }
    var next = Object.assign({}, states);
    next[view.id] = Object.assign(state, { awarded: true, given: view.points });
    return { night: awardPoints(night, team, view.points, view.id), states: next };
  }

  // Whether a deck plays zoomed pictures (Zoom In). Asked of the normalized deck.
  function hasZooms(normalized) {
    return normalized.puzzles.some(function (p) {
      return p.variants.some(function (v) { return v.type === 'zoom'; });
    });
  }

  var teamStore = T.store;
  var browserStore = T.browserStore;

  // What the key legend lists, as [key, meaning] pairs. The board keys only in
  // a game with a board and the team keys only with teams on - a key the
  // legend names must do something - and C only when there is a team C.
  function legendItems(playCount, hasBoard, night, hasTune, hasGrid) {
    var out = [['Space', 'reveal'], ['\u2190', 'back'], ['R', 'shuffle'],
               ['O', 'deck order'], ['F', 'fullscreen'], ['Home', 'restart'],
               ['S', 'start screen']];
    // ---- Bible Jeopardy ----
    // A board of tiles: the arrows choose, Enter opens, Space walks a tile
    // through to its answer and back, and ArrowLeft is "back" only once a
    // tile is open. Each screen also says in small print what Space does
    // there, because on this game it does four different things.
    if (hasGrid) {
      out.splice(0, 2, ['\u2190 \u2191 \u2192 \u2193', 'choose a tile'],
                 ['Enter', 'open it'], ['Space', 'clue \u2192 answer \u2192 board'],
                 ['\u2190', 'back a step, once a tile is open']);
    }
    if (hasBoard) {
      out.push(['1\u20138', 'show answer']);
      out.push(['X', 'not on board']);
    }
    // ---- Name That Hymn ----
    if (hasTune) { out.push(['P', 'play again']); }
    if (playCount > 0) {
      var letters = T.LETTERS.slice(0, playCount);
      var renamed = night && letters.some(function (l, i) {
        return T.nameOf(night, i) !== l;
      });
      if (renamed) {
        letters.forEach(function (l, i) { out.push([l, T.nameOf(night, i)]); });
      } else {
        out.push([letters.join(' '), 'score']);
      }
      out.push(['\u232b', 'undo']);
    }
    out.push(['?', 'this']);
    return out;
  }

  // Whether a deck plays boards (Top Answers). Asked of the normalized deck.
  function hasBoards(normalized) {
    return normalized.puzzles.some(function (p) {
      return p.variants.some(function (v) { return v.type === 'board'; });
    });
  }

  // Playing one evening: the rounds, the painting, the keys. Split out of
  // start() because start() now has a job before this one - showing the start
  // screen and asking how long the round should be and in which language.
  function play(deck, host, resolver, rng, choice, toStart) {
    var deckId = (deck && deck.id) || 'deck';
    var seen = remembers(deck) ? loadAsked(deckId) : new Set();
    var round = 0;

    // Set when this game is left for the start screen, and never unset: a new
    // game is a new play(). Anything still in flight when the room left - a
    // round being dealt, the done card being counted, a clock - checks it and
    // does nothing, so a game that has gone cannot paint over the one after.
    var stopped = false;

    // Teams: what the start screen chose, bent by what the deck allows. The
    // deck's own field is read from the RAW deck - normalizeDeck does not
    // carry it, as it does not carry `remembers`.
    var store = browserStore();
    var applied = applyChoice(
      store.read(Date.now()), deck && deck.teams, choice.teams || 0);
    var night = applied.night;
    var playCount = applied.playCount;
    store.write(night);
    var board = null;

    function drawBoard() {
      if (!board) { return; }
      // One span per team, so a long line wraps between teams, never
      // between a team and its score.
      var parts = boardParts(night, Math.max(playCount, T.shown(night)));
      board.textContent = '';
      parts.forEach(function (part, i) {
        if (i > 0) { board.appendChild(document.createTextNode(' \u00b7 ')); }
        var span = document.createElement('span');
        span.className = 'scoreboard-team';
        span.textContent = part;
        board.appendChild(span);
      });
    }

    // Top Answers: what each board has had done to it, by puzzle id. Reset by a
    // new round, a reshuffle, the original order and a restart; kept across
    // ArrowLeft and across every redraw. currentView() and redraw() are filled
    // in once the session exists - until then there is no screen to ask.
    var boardStates = {};
    // A deck of boards scores ONLY by awarding a board: A on its round-done
    // card gave a meaningless +1. Set once the session exists.
    var boardDeck = false;
    // ---- Emoji Stories + Zoom In ----
    // A deck of zoomed pictures scores the same way: by the picture on screen.
    var zoomDeck = false;
    var currentView = function () { return null; };
    var redraw = function () {};
    // ---- Two Truths and a Lie ----
    // The card on screen when it is one a team scores on once (it says so with
    // oncePerTeam), or null - including on the round-done card, where a late
    // press must not give a point that belongs to no card. Filled in with
    // currentView once the session exists.
    var onceDeck = false;
    var currentOnce = function () { return null; };

    function onAward(team) {
      if (stopped) { return; }
      var view = currentView() || currentOnce();
      if ((boardDeck || zoomDeck) && !view) { return; }
      if (onceDeck && !view) { return; }
      // Read the night as it is NOW, not as it was when the game began: the
      // Scoreboard tool in another tab may have given points or names since.
      night = T.change(store, Date.now(), function (current) {
        var done = teamAward(current, team, view, boardStates);
        boardStates = done.states;
        return done.night;
      });
      drawBoard();
      if (view && (view.kind === 'board' || view.kind === 'jeopardy' || view.kind === 'zoom')) { redraw(); }
    }

    function onUndo() {
      if (stopped) { return; }
      // One log for the night: Backspace takes back its latest entry, wherever
      // it was given. A board is reopened only when that entry was its own.
      night = T.change(store, Date.now(), function (current) {
        var done = undoBoard(current, boardStates);
        boardStates = done.states;
        return done.night;
      });
      drawBoard();
      var view = currentView();
      if (view && (view.kind === 'board' || view.kind === 'jeopardy' || view.kind === 'zoom')) { redraw(); }
    }

    // Points given in another tab (the Scoreboard tool) show here as they land.
    function onStorage(e) {
      if (stopped) { return; }
      if (e && e.key && e.key !== T.KEY) { return; }
      night = store.read(Date.now());
      drawBoard();
    }
    var listens = typeof root.addEventListener === 'function';

    if (playCount > 0) {
      board = document.createElement('div');
      board.className = 'scoreboard';
      document.body.appendChild(board);
      drawBoard();
      if (listens) { root.addEventListener('storage', onStorage); }
    }

    return buildSession(deck, resolver, rng, {
      seen: seen, sessionSize: choice.size, lang: choice.lang,
    }).then(function (session) {
    var items = session.items;
    round = 1;
    boardDeck = hasBoards(session.deck) || hasJeopardy(session.deck);
    zoomDeck = hasZooms(session.deck);
    // ---- Name That Hymn ----
    var tuneDeck = hasHymns(session.deck);
    var machine = BG.machine.createMachine(items, BG.views.stagesForItem);

    // When the deck runs out, say so. Clamping silently at the last card
    // leaves the host pressing space at a screen that never changes,
    // wondering whether the game has frozen in front of everyone.
    var finished = false;
    var deckEmpty = false;

    // The board on screen, or null. Asked at stage 0, where the slots carry
    // their text and points whether or not they are shown.
    currentView = function () {
      if (finished) { return null; }
      var v = BG.views.viewForItem(machine.state().item, 0);
      // Zoom In: the picture as it is NOW, since its worth falls stage by stage.
      if (v && v.kind === 'zoom') {
        return zoomOnScreen(machine.state().item, machine.state().stage, boardStates);
      }
      return v && (v.kind === 'board' || v.kind === 'jeopardy') ? v : null;
    };
    // ---- Two Truths and a Lie ----
    onceDeck = session.deck.puzzles.some(function (p) {
      return p.variants.some(function (v) { return v.type === 'truths'; });
    });
    currentOnce = function () {
      if (finished) { return null; }
      var v = BG.views.viewForItem(machine.state().item, 0);
      return v && v.oncePerTeam ? v : null;
    };

    // The only timer in this project. It belongs to whichever screen is up,
    // and dies with it: a timer that outlives its screen fires into a room
    // that has already moved on.
    var autoTimer = null;
    var countdownTimer = null;

    function clearAuto() {
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
      // Guarded because core/sound.js is loaded by ONE page. Every other game
      // would throw on its first draw if this reached for it unconditionally.
      if (BG.sound) { BG.sound.stop(); }
      if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
      // ---- Name That Hymn ----
      // A hymn's notes stop with their screen, by every route off it: the next
      // screen, ArrowLeft, a new round, R, the start screen.
      if (BG.melody) { BG.melody.stop(); }
    }

    function drawDone(nextCount) {
      if (stopped) { return; }
      clearAuto();
      finished = true;
      host.innerHTML = '';
      var box = document.createElement('div');
      box.className = 'done';
      var h = document.createElement('div');
      h.className = 'done-title';
      var n = document.createElement('div');
      n.className = 'done-count';
      var hint = document.createElement('div');
      hint.className = 'done-hint';

      if (nextCount > 0) {
        h.textContent = 'Round ' + round + ' done';
        // No noun: three games about different things show this card, and it
        // said "books" in the one about people. The count is of puzzles that
        // could still be drawn - which includes a person who has another line
        // the room has not heard.
        n.textContent = nextCount + ' more still to come';
        // A deck can say what the next round needs instead of the count: Four
        // Corners has everyone seated by now. Read off the RAW deck, as
        // `remembers` is - normalizeDeck does not carry it.
        if (deck && deck.roundDoneHint) { n.textContent = deck.roundDoneHint; }
        hint.textContent = 'Space for round ' + (round + 1);
      } else {
        deckEmpty = true;
        h.textContent = 'All ' + seen.size + ' played';
        n.textContent = 'the whole deck, no repeats';
        hint.textContent = 'R for a fresh set  \u00b7  Home to replay this round';
      }
      box.appendChild(h); box.appendChild(n); box.appendChild(hint);
      host.appendChild(box);
    }

    // How much could still fill another round. It ASKS buildSession rather
    // than re-deriving the rules, because the copy that lived here drifted:
    // it only checked pictures, so every dormant Tagalog quote counted as
    // still to come and the card promised all 71 when 67 could be drawn.
    function remaining() {
      return buildSession(deck, resolver, rng, {
        seen: seen, sessionSize: 9999, lang: choice.lang,
      }).then(function (rest) { return rest.items.length; });
    }

    // One deal, with one retry for a deck that does not remember. Such a deck
    // is meant to be played forever, so running out WITHIN an evening is the
    // same false promise as running out between them: the in-memory `seen`
    // still fills up as cards are shown. When it empties the deck, forget it
    // and deal again rather than telling a room of 162 cards that there are
    // none left. A deck that DOES remember keeps its ending, which is the
    // point of remembering.
    function dealing(d) {
      return buildSession(d || deck, resolver, rng, {
        seen: seen, sessionSize: choice.size, lang: choice.lang,
      }).then(function (next) {
        if (next.items.length || remembers(deck)) { return next; }
        seen.clear();
        return buildSession(d || deck, resolver, rng, {
          seen: seen, sessionSize: choice.size, lang: choice.lang,
        });
      });
    }

    function nextRound() {
      // The choice made on the start screen holds for the evening, so every
      // round after the first is the length the host asked for - not the
      // deck's own default, which is what round 2 quietly reverted to.
      clearAuto();
      boardStates = {};
      return dealing().then(function (next) {
        if (stopped) { return; }
        if (!next.items.length) { drawDone(0); return; }
        round++;
        items = next.items;
        session.srcFor = next.srcFor;
        machine = BG.machine.createMachine(items, BG.views.stagesForItem);
        finished = false;
        draw();
      });
    }

    function draw() {
      if (stopped) { return; }
      clearAuto();
      finished = false;
      var s = machine.state();

      // Marked when it REACHES THE SCREEN, not when the round is drawn. Drawing
      // marked all twenty at once, so starting a round of twenty and playing one
      // puzzle burned the other nineteen for good - which is exactly what it
      // looked like: a count jumping by a round instead of by one.
      var key = s.item.puzzle.id + '#' + s.item.puzzle.variants.indexOf(s.item.variant);
      var view = BG.views.viewForItem(s.item, s.stage);
      // A Jeopardy board is a whole evening's worth of play, so it is marked
      // when it is FINISHED - the moment its last answer shows, whether or
      // not anyone has taken it to its standings yet - not when it first
      // appears. A reload, S, R or O halfway through leaves it unasked, and
      // its tiles (saved below) come back as they were when it is dealt again.
      // A finished board is never dealt again, even if the night ends before
      // its standings: every point on it is already in the night's scores.
      var unfinished = false;
      if (view.kind === 'jeopardy' && view.board) {
        if (!boardStates[view.id]) {
          boardStates[view.id] = jeopardyRestore(
            remembers(deck) ? loadJeopardy(deckId)[view.id] : null,
            view.board.categories.length, view.board.rows);
        }
        unfinished = !jeopardyComplete(boardStates[view.id]);
      }
      if (!unfinished && !seen.has(key)) {
        seen.add(key);
        // Still tracked WITHIN the evening, so one round does not show the
        // same card twice - only not written down for the next one.
        if (remembers(deck)) { saveAsked(deckId, seen); }
      }

      if (view.kind === 'board') {
        var id = view.id;
        if (!boardStates[id]) { boardStates[id] = freshBoard(view.slots.length); }
        view = mergeBoard(view, boardStates[id]);
      }
      // ---- Emoji Stories + Zoom In ----
      // Zoom In: note how far out this picture has been shown, and lay what
      // it is worth and what was given over the view, for its label.
      if (view.kind === 'zoom') {
        boardStates[view.id] = zoomSeen(boardStates[view.id], view);
        view = zoomMerge(view, boardStates[view.id]);
      }
      // Bible Jeopardy: the board's own state, or the night's standings.
      // An unfinished board's tiles are saved as they change, for a deck that
      // remembers. The record is dropped once the board is finished, and is
      // not written again when the driver goes back to it from the standings.
      if (view.kind === 'jeopardy') {
        if (remembers(deck)) {
          saveJeopardy(deckId, view.id, unfinished ? boardStates[view.id] : null);
        }
        var showing = Math.max(playCount, T.shown(night));
        view = jeopardyMerge(view, boardStates[view.id], {
          keys: T.LETTERS.slice(0, playCount).join(' '),
          names: teamLabels(night, showing),
          standings: jeopardyStandings(night, showing),
        });
      }
      BG.paint.render(host, view, session.srcFor, {
        position: s.index + 1,
        total: items.length,
        round: round,
        stage: s.stage,
        stages: s.stages,
        showBadge: session.deck.languages.length > 1,
      });

      // The one screen that moves without a keypress. The view says only THAT
      // it wants a clock; the length is drawn here, where the deck is in
      // scope, and is re-rolled every single time this runs - including when
      // ArrowLeft brings the room back to it. A driver who backs up has
      // usually done so because the round went wrong, and replaying the same
      // interval would be worse than no interval at all.
      var wait = autoDelayMs(view, deck);
      if (wait !== null) {
        if (BG.sound) { BG.sound.play(); }
        autoTimer = setTimeout(function () {
          autoTimer = null;
          // A game that has been left must not stop the NEXT game's music.
          if (stopped) { return; }
          if (BG.sound) { BG.sound.stop(); }
          machine.advance();
          draw();
        }, wait);
      }

      // ---- Name That Hymn ----
      // A hymn screen plays its notes as it arrives. clearAuto() at the top of
      // this function stopped whatever the last screen was playing.
      var tune = melodyFor(view);
      if (tune && BG.melody) { BG.melody.play(tune.notes, tune.bpm); }

      // A silent clock for the screens that ask for one. Measured against
      // Date.now() from the moment the screen was drawn, not by counting
      // ticks: browser timers drift, and a tab in the background runs them late.
      var plan = countdownPlan(view);
      var readout = plan ? host.querySelector('.countdown') : null;
      if (plan && readout) {
        var startedAt = Date.now();
        // Applies countdownState and decides nothing itself.
        countdownTimer = setInterval(function () {
          if (stopped) { clearInterval(countdownTimer); countdownTimer = null; return; }
          var st = countdownState(plan, startedAt, Date.now());
          readout.textContent = st.text;
          if (!st.done) { return; }
          clearInterval(countdownTimer);
          countdownTimer = null;
          readout.className = 'countdown done';
          if (BG.sound) { BG.sound.beep(); }
          if (st.advance) {
            machine.advance();
            draw();
          }
        }, 250);
      }
    }

    redraw = draw;

    function rebuild(shuffle) {
      var d = Object.assign({}, deck, { shuffle: shuffle });
      // R draws a different set from whatever is still unasked. It does not
      // hand anything back, because only the puzzles actually SHOWN are
      // recorded - the ones this round had not reached were never marked.
      deckEmpty = false;
      clearAuto();
      boardStates = {};
      return dealing(d).then(function (next) {
        if (stopped) { return; }
        // Nothing left to deal. Say so instead of building a round out of an
        // empty list - which crashed on the next keypress, and was reached by
        // pressing the very key the deck-empty card tells you to press.
        if (!next.items.length) { drawDone(0); return; }
        items = next.items;
        machine = BG.machine.createMachine(items, BG.views.stagesForItem);
        session.srcFor = next.srcFor;
        draw();
      });
    }

    // The keys are useless if nobody knows they exist, but a permanent
    // legend is clutter the ROOM reads rather than the host. So: show it at
    // the start, fade it out, and let "?" bring it back.
    var legend = document.createElement('div');
    legend.className = 'legend';
    legendItems(playCount, hasBoards(session.deck), night, tuneDeck, hasJeopardy(session.deck)).forEach(function (pair) {
      var item = document.createElement('span');
      var k = document.createElement('kbd');
      k.textContent = pair[0];
      item.appendChild(k);
      item.appendChild(document.createTextNode(' ' + pair[1]));
      legend.appendChild(item);
    });
    document.body.appendChild(legend);

    // A way back to the front page. Sits OUTSIDE the host element on purpose:
    // the host's click handler advances the puzzle, and a link inside it
    // would reveal the answer on the way out. Dim like the id stamp, because
    // the room should not be reading it.
    var back = document.createElement('div');
    back.className = 'back-link';

    // Back to THIS game's own start screen. "All games" was the only way out,
    // which meant leaving the game entirely just to change the round length or
    // the language - and then finding the card again on the front page.
    var toSetup = document.createElement('a');
    toSetup.href = '#';
    toSetup.textContent = '\u2190 start screen';
    toSetup.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      leave();
    });
    back.appendChild(toSetup);

    back.appendChild(document.createTextNode(' \u00b7 '));

    var toIndex = document.createElement('a');
    toIndex.href = '../../index.html';
    toIndex.textContent = 'all games';
    back.appendChild(toIndex);

    document.body.appendChild(back);

    // It stays until the game actually starts. A timer was wrong: the host
    // is still plugging in the projector while it counts down, looks up, and
    // the legend has already gone. Fading on the first reveal means they get
    // it for exactly as long as they need it.
    var fadeTimer = null;
    function showLegend(ms) {
      legend.classList.remove('faded');
      if (fadeTimer) { clearTimeout(fadeTimer); }
      if (ms) {
        fadeTimer = setTimeout(function () { legend.classList.add('faded'); }, ms);
      }
    }
    function hideLegend() {
      if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = null; }
      legend.classList.add('faded');
    }
    showLegend(0);

    // Leaving for the start screen, by S or by the link: the one way out, so
    // the two cannot drift apart. The game STOPS here - its keys and clicks are
    // detached, its timers cleared, and `stopped` turns away whatever is still
    // in flight when it lands. Without this every trip to the start screen left
    // the old game listening underneath the new one.
    var detach = function () {};
    function leave() {
      if (stopped) { return; }
      stopped = true;
      detach();
      clearAuto();
      hideLegend();
      legend.remove();
      back.remove();
      if (board) { board.remove(); }
      if (listens) { root.removeEventListener('storage', onStorage); }
      toStart();
    }

    // 1-8 and X. Each acts only when a board is on screen and then redraws; on
    // any other screen they do nothing at all.
    function onBoard(change) {
      return function () {
        var view = currentView();
        // A Jeopardy board is not a Top Answers board: 1-8 and X do nothing.
        if (!view || view.kind !== 'board') { return; }
        var state = boardStates[view.id] || freshBoard(view.slots.length);
        boardStates[view.id] = change(state);
        draw();
      };
    }
    // ---- Name That Hymn ----
    // P plays the screen's notes again. Only in a deck of hymns: anywhere else
    // the key is not passed in, so it does nothing.
    function tuneActions() {
      if (!tuneDeck) { return {}; }
      return {
        replay: function () {
          if (finished || stopped) { return; }
          var s = machine.state();
          var tune = melodyFor(BG.views.viewForItem(s.item, s.stage));
          if (tune && BG.melody) { BG.melody.play(tune.notes, tune.bpm); }
        },
      };
    }

    function boardActions() {
      var out = { strike: onBoard(strikeBoard) };
      [1, 2, 3, 4, 5, 6, 7, 8].forEach(function (n) {
        out['reveal' + n] = onBoard(function (state) { return revealSlot(state, n - 1); });
      });
      return out;
    }

    // ---- Bible Jeopardy ----
    // A key or click on a board, handed to jeopardyPress, which decides. True
    // when a board was on screen and took it; false for every other screen,
    // which then does what it always did.
    function onGrid(action) {
      if (finished) { return false; }
      var s = machine.state();
      if (s.stage !== 0) { return false; }
      var view = currentView();
      if (!view || view.kind !== 'jeopardy') { return false; }
      var b = view.board;
      var state = boardStates[view.id] || jeopardyFresh(b.categories.length, b.rows);
      var r = jeopardyPress(state, action, b);
      boardStates[view.id] = r.state;
      if (r.machine === 'advance') {
        if (machine.state().atEnd) { remaining().then(drawDone); return true; }
        machine.advance();
      }
      draw();
      return true;
    }
    function gridActions() {
      if (!hasJeopardy(session.deck)) { return {}; }
      return {
        gridUp: function () { onGrid('up'); },
        gridDown: function () { onGrid('down'); },
        gridRight: function () { onGrid('right'); },
        // Enter is Space on a board. Anywhere else (the standings, the
        // round-done card) it is Space too, so the driver never has to
        // change keys.
        gridOpen: function () { if (!onGrid('enter')) { actions.advance(); } },
      };
    }

    var actions = Object.assign({
      help: function () {
        if (legend.classList.contains('faded')) { showLegend(0); }
        else { hideLegend(); }
      },
      advance: function (e) {
        hideLegend();
        if (e && e.type === 'click'
            && onGrid({ click: tileFromTarget(e.target, host) })) { return; }
        if (!e && onGrid('go')) { return; }
        if (finished) {
          // On the round-done card, space starts the next round. On the
          // deck-empty card it does nothing - R is the way out, which the
          // card says.
          if (!deckEmpty) { nextRound(); }
          return;
        }
        // drawDone() turns itself away if the game was left meanwhile.
        if (machine.state().atEnd) { remaining().then(drawDone); return; }
        machine.advance();
        draw();
      },
      back: function () { if (onGrid('back')) { return; } machine.back(); draw(); },
      restart: function () { boardStates = {}; machine.restart(); draw(); },
      reshuffle: function () { rebuild(true); },
      originalOrder: function () { rebuild(false); },
      fullscreen: function () { BG.controls.toggleFullscreen(document.body); },
      // Back to the start screen to change the round length or the language.
      // It starts the evening over rather than resuming: a round of a
      // different length, or in another language, is a different round.
      setup: function () { leave(); },
    }, boardActions(), tuneActions(), teamActions(playCount, onAward, onUndo), gridActions());
    detach = BG.controls.attach(host, actions);

    draw();
    });
  }

  function start(deck, host) {
    var resolver = BG.images.makeResolver(
      (deck.imageDirs || ['images/']),
      BG.images.browserLoad
    );
    var rng = Math.random;
    var normalized = BG.normalize.normalizeDeck(deck);

    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) { n.className = cls; }
      if (text !== undefined && text !== null) { n.textContent = text; }
      return n;
    }

    function remembered(key, fallback) {
      try {
        var raw = localStorage.getItem(key + ':' + normalized.id);
        return raw === null ? fallback : raw;
      } catch (e) { return fallback; }   // private window
    }

    function remember(key, value) {
      try { localStorage.setItem(key + ':' + normalized.id, String(value)); }
      catch (e) { /* private window: the choice just does not persist */ }
    }

    // How many puzzles each language could actually field. Counted by building
    // a throwaway session per language rather than by inspecting the deck,
    // because "playable" means pictures resolved and quotes written - which is
    // exactly what buildSession already decides.
    function countByLang(seen) {
      var langs = normalized.languages.length > 1 ? normalized.languages : [null];
      return Promise.all(langs.map(function (l) {
        return Promise.all([
          buildSession(deck, resolver, rng, { lang: l, sessionSize: 9999, seen: seen })
            .then(function (s) { return s.items.length; }),
          buildSession(deck, resolver, rng, { lang: l, sessionSize: 9999 })
            .then(function (s) { return s.items.length; }),
        ]);
      })).then(function (pairs) {
        var left = {};
        var all = {};
        langs.forEach(function (l, i) {
          var k = l === null ? 'en' : l;
          left[k] = pairs[i][0];
          all[k] = pairs[i][1];
        });
        return { left: left, all: all };
      });
    }

    // The scripture permission notice for the language being played. It is a
    // requirement on the page rather than something the room reads, so it is
    // tiny, dim, and fixed to the bottom.
    var creditEl = null;
    function showCredit(lang) {
      var text = (normalized.credits || {})[lang || 'en'] || null;
      if (!text) { if (creditEl) { creditEl.remove(); creditEl = null; } return; }
      if (!creditEl) {
        creditEl = el('p', 'credit');
        document.body.appendChild(creditEl);
      }
      creditEl.textContent = text;
    }

    function drawStart(counts) {
      var byLang = counts.left;
      var everything = counts.all;
      // Read everything BEFORE clearing the screen. This function once threw
      // between the clear and the redraw, and the result was a black
      // rectangle in front of a room. Anything that throws up here now leaves
      // the previous screen standing, which is always the better failure.
      var langs = langOptions(normalized.languages, byLang);
      host.innerHTML = '';
      var card = el('div', 'startcard');
      card.appendChild(el('div', 'start-church', 'San Fernando Adventist Church'));
      card.appendChild(el('div', 'start-title', normalized.title || 'Bible game'));
      normalized.howToPlay.forEach(function (line) {
        card.appendChild(el('div', 'start-how', line));
      });

      var lang = langs.length
        ? remembered('round-lang', langs[0].value)
        : (normalized.languages.length > 1 ? normalized.languages[0] : null);
      if (langs.length && !langs.some(function (o) { return o.value === lang; })) {
        lang = langs[0].value;
      }
      showCredit(lang);

      var playable = byLang[lang || 'en'] || 0;
      var total = everything[lang || 'en'] || 0;
      var asked = total - playable;

      if (!playable) {
        // Two different nothings, and telling them apart matters: an empty deck
        // needs puzzles adding, whereas a deck that has all been asked needs
        // the record clearing - and saying "no puzzles yet" to someone holding
        // a full deck would send them looking for a fault that is not there.
        if (total) {
          card.appendChild(el('div', 'start-empty',
            'All ' + total + ' have been asked already. Clear the record from '
            + 'the Game Master page to ask them again.'));
        } else {
          card.appendChild(el('div', 'start-empty',
            'This deck has no puzzles yet. Add some with the deck manager.'));
        }
        host.appendChild(card);
        return null;
      }

      var langSel = null;
      if (langs.length) {
        var lrow = el('div', 'start-row');
        lrow.appendChild(el('label', 'start-label', 'Language'));
        langSel = document.createElement('select');
        langSel.className = 'start-pick';
        langs.forEach(function (o) {
          var node = document.createElement('option');
          node.value = o.value;
          node.textContent = o.label;
          if (o.value === lang) { node.selected = true; }
          langSel.appendChild(node);
        });
        // The host element advances the game on click, so a click meant for
        // the dropdown must stop there.
        langSel.addEventListener('click', function (e) { e.stopPropagation(); });
        langSel.addEventListener('change', function () {
          remember('round-lang', langSel.value);
          // A different language means a different count, so the size dropdown
          // is rebuilt rather than left showing a stale one.
          //
          // `counts`, not `byLang`: byLang is one FIELD of counts, and passing
          // it meant the redraw read counts.left off a plain map, got
          // undefined, and threw - after the screen had already been cleared.
          // Changing the language blanked the projector.
          chosen = drawStart(counts);
        });
        lrow.appendChild(langSel);
        card.appendChild(lrow);
      }

      // Which translation the room is about to hear. The notice at the foot of
      // the screen is the legal one - small and dim on purpose - so the person
      // starting the game should not have to squint at it to find out.
      var version = (normalized.versions || {})[lang || 'en'];
      if (version) {
        card.appendChild(el('div', 'start-version', version));
      }

      var opts = sizeOptions(playable, normalized.sessionSize);
      var wantSize = Number(remembered('round-size', normalized.sessionSize || playable));
      var srow = el('div', 'start-row');
      srow.appendChild(el('label', 'start-label', 'Puzzles this round'));
      var sizeSel = document.createElement('select');
      sizeSel.className = 'start-pick';
      opts.forEach(function (o) {
        var node = document.createElement('option');
        node.value = String(o.value);
        node.textContent = o.label;
        if (o.value === wantSize) { node.selected = true; }
        sizeSel.appendChild(node);
      });
      sizeSel.addEventListener('click', function (e) { e.stopPropagation(); });
      srow.appendChild(sizeSel);
      card.appendChild(srow);

      // Teams. Absent from a deck that says `teams: false`. Preselected from
      // the night, so the choice survives a reload and a change of game.
      var teamSel = null;
      var deckTeams = deck && deck.teams;
      var tnight = browserStore().read(Date.now());
      if (deckTeams !== false) {
        var trow = el('div', 'start-row');
        trow.appendChild(el('label', 'start-label', 'Teams'));
        teamSel = document.createElement('select');
        teamSel.className = 'start-pick';
        var topts = teamOptions(deckTeams);
        var tpre = teamPreselect(tnight, deckTeams);
        topts.forEach(function (o) {
          var node = document.createElement('option');
          node.value = String(o.value);
          node.textContent = o.label;
          if (o.value === tpre) { node.selected = true; }
          teamSel.appendChild(node);
        });
        teamSel.addEventListener('click', function (e) { e.stopPropagation(); });
        trow.appendChild(teamSel);
        card.appendChild(trow);

        if (tnight.scores.some(function (n) { return n !== 0; })) {
          var standing = el('div', 'start-teams');
          var since = new Date(tnight.began).toLocaleTimeString([],
            { hour: 'numeric', minute: '2-digit' }).toLowerCase();
          standing.appendChild(el('span', 'start-teams-scores',
            scoreText(tnight, T.shown(tnight), '')));
          standing.appendChild(el('span', 'start-teams-since', 'since ' + since));
          var fresher = document.createElement('button');
          fresher.type = 'button';
          fresher.className = 'start-clear';
          fresher.textContent = 'New night';
          fresher.addEventListener('click', function (e) {
            e.stopPropagation();
            browserStore().write(T.fresh(Date.now()));
            chosen = drawStart(counts);
          });
          standing.appendChild(fresher);
          card.appendChild(standing);
        }
      }

      // A button, not the whole screen. The host element advances the game on
      // click, and inheriting that here meant a stray tap on a projector
      // started the round before anyone was ready.
      var go = document.createElement('button');
      go.type = 'button';
      go.className = 'start-button';
      go.textContent = 'Start';
      go.addEventListener('click', function (e) { e.stopPropagation(); begin(); });
      card.appendChild(go);
      card.appendChild(el('div', 'start-go', 'or press Space'));

      // Nothing to say about a deck that does not remember: none of its cards
      // is ever "not coming back".
      if (asked > 0 && remembers(deck)) {
        card.appendChild(el('div', 'start-asked',
          asked + ' of ' + total + ' already asked, and not coming back.'));
      }

      host.appendChild(card);

      // The same way back the game itself has. Outside the card, because the
      // card's click starts the round and a link inside it would start a game
      // on the way out.
      if (!document.querySelector('.back-link')) {
        var back = document.createElement('a');
        back.className = 'back-link';
        back.href = '../../index.html';
        back.textContent = '\u2190 all games';
        back.addEventListener('click', function (e) { e.stopPropagation(); });
        document.body.appendChild(back);
      }

      return function () {
        return {
          size: Number(sizeSel.value),
          lang: langSel ? langSel.value : (normalized.languages.length > 1 ? lang : null),
          teams: teamSel ? Number(teamSel.value) : 0,
        };
      };
    }

    var chosen = null;
    // Set once the start screen is listening, so its button can reach the same
    // code the spacebar does.
    var begin = function () {};

    function toStart() {
      return countByLang(remembers(deck) ? loadAsked(normalized.id) : new Set()).then(function (counts) {
        chosen = drawStart(counts);
        if (!chosen) { return null; }   // nothing to play; the card says so
        return new Promise(function (resolve) {
          function start() {
            var choice = chosen();
            // play() puts up its own back link; drop this one so they do not
            // stack up every time S is pressed.
            var stale = document.querySelector('.back-link');
            if (stale) { stale.remove(); }
            remember('round-size', choice.size);
            if (choice.lang) { remember('round-lang', choice.lang); }
            showCredit(choice.lang);
            document.removeEventListener('keydown', onKey);
            begin = function () {};
            resolve(play(deck, host, resolver, rng, choice, toStart));
          }
          function onKey(e) {
            if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start(); }
          }
          document.addEventListener('keydown', onKey);
          begin = start;
        });
      });
    }

    return toStart();
  }

  BG.boot = {
    buildSession: buildSession,
    teams: {
      NIGHT_MS: T.NIGHT_MS,
      NAMES: T.LETTERS,
      fresh: T.fresh,
      load: T.load,
      setCount: setTeamCount,
      award: awardPoints,
      undo: undoAward,
      applyChoice: applyChoice,
      shown: T.shown
    },
    teamActions: teamActions,
    teamOptions: teamOptions,
    teamPreselect: teamPreselect,
    legendItems: legendItems,
    boardText: boardText,
    boards: {
      fresh: freshBoard,
      reveal: revealSlot,
      strike: strikeBoard,
      revealAll: revealAllSlots,
      total: boardTotal,
      setAwarded: setBoardAwarded,
      merge: mergeBoard,
      award: awardBoard,
      teamAward: teamAward,
      undo: undoBoard,
      // ---- Two Truths and a Lie ----
      scoredOnCard: scoredOnCard,
      awardOnce: awardOnce
    },
    // Bible Jeopardy's board state; see "Bible Jeopardy" above.
    jeopardy: {
      fresh: jeopardyFresh,
      restore: jeopardyRestore,
      move: jeopardyMove,
      open: jeopardyOpen,
      press: jeopardyPress,
      complete: jeopardyComplete,
      award: jeopardyAward,
      merge: jeopardyMerge,
      standings: jeopardyStandings,
      tileFromTarget: tileFromTarget,
      hasJeopardy: hasJeopardy
    },
    // ---- Emoji Stories + Zoom In ----
    zooms: {
      award: zoomAward,
      has: hasZooms,
      seen: zoomSeen,
      merge: zoomMerge,
      onScreen: zoomOnScreen
    },
    teamStore: teamStore,
    autoDelayMs: autoDelayMs,
    // ---- Name That Hymn ----
    melodyFor: melodyFor,
    countdownPlan: countdownPlan,
    countdownState: countdownState,
    sizeOptions: sizeOptions,
    langOptions: langOptions,
    start: start,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
