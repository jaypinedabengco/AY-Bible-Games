/*
 * Deck validator.
 *
 *   node tools/validate.js games/book-names/deck.js
 *
 * Errors fail the deck. Notices print and pass: a pun flagged risky is a
 * decision rather than a defect, but it should be in front of you on every
 * run, because nobody has playtested these yet.
 */
(function (root) {
  'use strict';

  var TYPES = ['rebus', 'image', 'text', 'binary', 'order', 'quote', 'trail',
               'map', 'card', 'sides', 'charades', 'corners', 'challenge', 'whisper', 'board',
               // ---- Disappearing Verse + Sword Drill ----
               'fade', 'drill',
               // ---- Name That Hymn ----
               'hymn',
               // ---- Two Truths and a Lie + Bible Taboo ----
               'truths', 'taboo',
               // ---- Bible Jeopardy ----
               'jeopardy',
               // ---- Emoji Stories + Zoom In ----
               'emoji', 'zoom'];
  var CHARADES_CATEGORIES = ['Character', 'Story', 'Object', 'Place'];
  // ---- Two Truths and a Lie + Bible Taboo ----
  var TABOO_CATEGORIES = ['Person', 'Place', 'Object', 'Event'];
  // A room that spots the lie is always statement 2 stops reading and starts
  // guessing. Past this share of the cards in one place, the deck is refused;
  // under this many cards there is no balance to speak of.
  var TRUTHS_MAX_SHARE = 0.4;
  var TRUTHS_BALANCE_FROM = 6;
  // ---- Emoji Stories + Zoom In ----
  var EMOJI_CATEGORIES = ['A story', 'A person', 'A parable'];

  // task  - something to DO; three screens; its text lives in puzzle.answer
  // list  - a recall challenge, then the valid answers; four screens
  // knowledge - a question, then its answer; four screens
  var CARD_KINDS = ['task', 'list', 'knowledge'];
  var LANGS = ['en', 'fil'];
  var SLOTS = ['early', 'middle', 'late', 'anywhere'];

  function sortedCopy(list) { return list.slice().sort(); }

  // The atlas, but only when it actually carries extents. "Not loaded" and
  // "loaded but empty" are the same thing to every check below, and treating
  // them as one is what lets the report say plainly that the map checks were
  // skipped rather than reporting every real extent as unknown.
  function atlasHere() {
    var atlas = root.BibleGames && root.BibleGames.atlas;
    return (atlas && atlas.extents && Object.keys(atlas.extents).length)
      ? atlas : null;
  }

  function checkVariant(p, v, i, errors) {
    var where = '"' + p.answer + '" variant ' + (i + 1);
    if (TYPES.indexOf(v.type) === -1) {
      errors.push(where + ': unknown type "' + v.type + '"');
      return;
    }
    // A card's KIND decides how many screens it has and where its on-screen
    // text comes from. Nothing else checked it, so a typo - kind: 'lst' - was
    // accepted here and then played as a TASK: the list of valid answers would
    // have been shown as the challenge, in front of a room, with every test
    // green. The deck's own tests catch it for the deck that has them; this
    // catches it for whoever writes the next one.
    if (v.type === 'card' && CARD_KINDS.indexOf(v.kind) === -1) {
      errors.push(where + ': unknown card kind "' + v.kind
        + '" (expected ' + CARD_KINDS.join(', ') + ')');
    }
    if ([1, 2, 3].indexOf(v.difficulty) === -1) {
      errors.push(where + ': difficulty must be 1, 2 or 3 (got ' + v.difficulty + ')');
    }
    // A weight of 0 would make pick() degenerate silently: total is 0, the
    // cumulative subtraction never goes negative, and the floating-point
    // backstop returns the last variant every time regardless of the draw.
    // Catch it here, where deck-authoring mistakes belong, rather than
    // guarding the hot path.
    if (typeof v.weight !== 'number' || !(v.weight > 0)) {
      errors.push(where + ': weight must be a positive number (got ' + v.weight + ')');
    }
    if (v.group !== null && v.group !== undefined
        && !(Number.isInteger(v.group) && v.group >= 2 && v.group <= 6)) {
      errors.push(where + ': group must be an integer from 2 to 6 (got ' + v.group + ')');
    }
    if (v.type === 'rebus') {
      if (!v.clues || !v.clues.length) {
        errors.push(where + ': rebus needs a non-empty clues array');
      } else {
        v.clues.forEach(function (c, j) {
          if (!c.img) { errors.push(where + ' clue ' + (j + 1) + ': missing img'); }
          if (!c.word) { errors.push(where + ' clue ' + (j + 1) + ': missing word'); }
        });
      }
    }
    if (v.type === 'image' && !v.img) {
      errors.push(where + ': image needs img');
    }
    if (v.type === 'text' && !v.prompt) {
      errors.push(where + ': text needs prompt');
    }
    if (v.type === 'binary') {
      if (!v.prompt && !v.img) { errors.push(where + ': binary needs prompt or img'); }
      // Two options for a bet, three for a guess. The renderer always drew any
      // number of them - this check was the only thing insisting on two, and
      // it was written before anything used the type at all.
      if (!v.options || v.options.length < 2) {
        errors.push(where + ': binary needs at least 2 options');
      } else {
        // The VARIANT's answer where it has one. The options are per-variant
        // too - LONGER/SHORTER against MAS MAHABA/MAS MAIKLI - so checking a
        // puzzle-level answer against them fails on every bilingual deck.
        var ans = v.answer || p.answer;
        if (v.options.indexOf(ans) === -1) {
          errors.push(where + ': answer "' + ans + '" is not one of its options');
        }
        var dupes = v.options.filter(function (o, i) {
          return v.options.indexOf(o) !== i;
        });
        if (dupes.length) {
          errors.push(where + ': the same option twice (' + dupes[0] + ')');
        }
      }
    }
    if (v.type === 'sides') {
      // Two walls, two options: a third has nowhere to stand, and a blank or
      // repeated one is a wall with nothing on it.
      var sideOpts = v.options;
      if (!Array.isArray(sideOpts) || sideOpts.length !== 2) {
        errors.push(where + ': sides needs exactly 2 options');
      } else if (sideOpts.some(function (o) {
        return typeof o !== 'string' || !o.trim();
      })) {
        errors.push(where + ': sides options must be non-empty text');
      } else if (sideOpts[0].trim() === sideOpts[1].trim()) {
        errors.push(where + ': sides options are the same (' + sideOpts[0] + ')');
      }
    }
    if (v.type === 'corners') {
      // Four corners of the hall, four options: a fifth has nowhere to stand.
      // The answer is one of them (a corner must light) and the ref is how the
      // Game Master settles an argument, so it is required here.
      var cOpts = v.options;
      if (!Array.isArray(cOpts) || cOpts.length !== 4) {
        errors.push(where + ': corners needs exactly 4 options');
      } else if (cOpts.some(function (o) {
        return typeof o !== 'string' || !o.trim();
      })) {
        errors.push(where + ': corners options must be non-empty text');
      } else {
        var cAns = v.answer || p.answer;
        if (cOpts.indexOf(cAns) === -1) {
          errors.push(where + ': answer "' + cAns + '" is not one of its options');
        }
        var cDupes = cOpts.filter(function (o, i) { return cOpts.indexOf(o) !== i; });
        if (cDupes.length) {
          errors.push(where + ': the same option twice (' + cDupes[0] + ')');
        }
      }
      if (!v.ref && !p.ref) { errors.push(where + ': corners needs a ref'); }
    }
    if (v.type === 'charades') {
      if (CHARADES_CATEGORIES.indexOf(v.category) === -1) {
        errors.push(where + ': charades category must be one of '
          + CHARADES_CATEGORIES.join(', ') + ' (got ' + v.category + ')');
      }
      if (v.seconds !== undefined && v.seconds !== null
          && !(typeof v.seconds === 'number' && v.seconds % 1 === 0
               && v.seconds >= 1 && v.seconds <= 600)) {
        errors.push(where + ': charades seconds must be a whole number from 1 to 600');
      }
    }
    if (v.type === 'challenge') {
      // The check is how the Game Master tells whether the room did it; a
      // challenge with none cannot be judged. Guarded for type: a number or an
      // array here must report, not throw on .trim().
      if (typeof v.check !== 'string' || !v.check.trim()) {
        errors.push(where + ': a challenge needs a check (non-empty text)');
      }
      if (v.seconds !== undefined && v.seconds !== null
          && !(typeof v.seconds === 'number' && v.seconds % 1 === 0
               && v.seconds >= 10 && v.seconds <= 300)) {
        errors.push(where + ': challenge seconds must be a whole number from 10 to 300');
      }
    }
    if (v.type === 'whisper') {
      // Both are shown to the room, the verse first and its reference when it
      // is revealed, so unlike a quote there is no dormant form: a whisper with
      // no text has nothing to read to the front of the line. Guarded for type:
      // a number or an array here must report, not throw on .trim().
      if (typeof v.quote !== 'string' || !v.quote.trim()) {
        errors.push(where + ': a whisper needs its quote (the verse text)');
      }
      if (typeof v.verse !== 'string' || !v.verse.trim()) {
        errors.push(where + ': a whisper needs its verse (the reference)');
      }
    }
    if (v.type === 'board') {
      // The projector draws one numbered slot per answer, and keys 1 to 8 reveal
      // them: fewer than four is not a board and more than eight has no key.
      // Each answer is read aloud and judged at a glance, so it needs its text
      // and whole points, and two the same would be two slots for one guess.
      if (typeof v.prompt !== 'string' || !v.prompt.trim()) {
        errors.push(where + ': a board needs its prompt');
      }
      var boardAnswers = v.answers;
      if (!Array.isArray(boardAnswers) || boardAnswers.length < 4 || boardAnswers.length > 8) {
        errors.push(where + ': a board needs answers: four to eight of them');
      } else {
        var seenText = {};
        boardAnswers.forEach(function (a, n) {
          var at = where + ' answer ' + (n + 1);
          if (!a || typeof a !== 'object') {
            errors.push(at + ': a board answer must be { text, points }');
            return;
          }
          if (typeof a.text !== 'string' || !a.text.trim()) {
            errors.push(at + ': text must be non-empty');
          } else if (seenText[a.text.trim()]) {
            errors.push(at + ': the same text twice (' + a.text + ')');
          } else {
            seenText[a.text.trim()] = true;
          }
          if (typeof a.points !== 'number' || a.points % 1 !== 0 || !(a.points > 0)) {
            errors.push(at + ': points must be a positive whole number');
          }
        });
      }
      // The true answers a fact board leaves off, for the Game Master. Each a
      // name, and never one that IS on the board - that would tell the Game
      // Master a revealed answer is missing.
      if (v.alsoRight !== null && v.alsoRight !== undefined) {
        if (!Array.isArray(v.alsoRight) || !v.alsoRight.length) {
          errors.push(where + ': alsoRight must be a list of answers');
        } else {
          v.alsoRight.forEach(function (t, n) {
            if (typeof t !== 'string' || !t.trim()) {
              errors.push(where + ' alsoRight ' + (n + 1) + ': must be non-empty text');
            } else if (Array.isArray(boardAnswers) && boardAnswers.some(function (a) {
              return a && typeof a.text === 'string'
                && a.text.trim().toLowerCase() === t.trim().toLowerCase();
            })) {
              errors.push(where + ' alsoRight ' + (n + 1) + ': ' + t + ' is on the board');
            }
          });
        }
      }
    }
    // ---- Bible Jeopardy ----
    if (v.type === 'jeopardy') { checkJeopardy(v, where, errors); }
    if (v.type === 'quote') {
      // A quote with no text is DORMANT, not broken - it is a scaffold waiting
      // for a line to be pasted in, the same way a variant whose picture is
      // missing waits for its file. It is only an error when there is nothing
      // to identify it by either.
      if (!v.quote && !v.verse) {
        errors.push(where + ': a quote variant needs its text, or at least a '
          + 'verse if it is a scaffold waiting for one');
      }
    }

    if (v.type === 'trail') {
      var steps = v.items || [];
      if (steps.length < 2) {
        errors.push(where + ': a trail needs at least two steps');
      }
      steps.forEach(function (step, si) {
        var pics = (step.pictures || []);
        if (!pics.length) {
          errors.push(where + ' step ' + (si + 1) + ': no objects');
        }
        if (pics.length > 3) {
          errors.push(where + ' step ' + (si + 1) + ': more than three objects in one step');
        }
        pics.forEach(function (pic) {
          // A picture is OPTIONAL - the trail is written in words first and
          // plays that way. A word is not: without it the step is blank.
          if (!pic.word) {
            errors.push(where + ' step ' + (si + 1) + ': an object with no word');
          }
        });
      });
    }

    if (v.type === 'map') {
      var atlas = atlasHere();
      var known = atlas && atlas.extents[v.extent];
      if (!v.extent) {
        errors.push(where + ': map needs an extent');
      } else if (atlas && !known) {
        // Only checkable where the atlas is loaded (the CLI loads it). The name
        // is looked up rather than listed here so the two cannot drift.
        errors.push(where + ': unknown map extent "' + v.extent + '"');
      }
      var goodAt = false;
      if (!v.at || v.at.length !== 2) {
        errors.push(where + ': map needs at [lon, lat]');
      } else if (typeof v.at[0] !== 'number' || typeof v.at[1] !== 'number'
          || !isFinite(v.at[0]) || !isFinite(v.at[1])) {
        errors.push(where + ': map at must be two finite numbers (got ' +
          JSON.stringify(v.at) + ')');
      } else {
        goodAt = true;
      }
      // THE PIN HAS TO BE ON THE MAP. Babylon on the close map - a perfectly
      // well-formed extent and a perfectly well-formed coordinate - drew a map
      // with no pin anywhere on it, and nothing said a word.
      //
      // Containment only, NOT equality with atlas.fits(): a hand-written deck
      // may legitimately ask a close-map place on the wide map (a journey that
      // wants the whole Mediterranean in one picture). Asking for a place that
      // is not in the picture at all is the mistake.
      if (known && goodAt) {
        var w = known.window;
        if (!(v.at[0] >= w[0] && v.at[0] <= w[1]
              && v.at[1] >= w[2] && v.at[1] <= w[3])) {
          errors.push(where + ': at [' + v.at + '] is outside the "' + v.extent
            + '" map, whose window is [' + w + ']'
            + ' - the map would be drawn with no pin on it');
        }
      }
    }

    if (v.type === 'order') {
      if (!v.items || !v.correct) {
        errors.push(where + ': order needs items and correct');
      } else {
        // An entry is a label with a date, or a bare label. Compare on the
        // label: an item missing from the answer, or an answer inventing one,
        // is a puzzle that cannot be got right.
        var labels = v.correct.map(function (c) {
          return typeof c === 'string' ? c : c.label;
        });
        if (String(sortedCopy(v.items)) !== String(sortedCopy(labels))) {
          errors.push(where + ': correct is not a permutation of items');
        }
        // Showing the answer and asking for it gives the game away.
        if (String(v.items) === String(labels)) {
          errors.push(where + ': the scramble IS the answer');
        }
        // Two rows printing the same date, with numbers beside them claiming
        // an order, read from the back of a hall as a mistake.
        var shown = v.correct.map(function (c) {
          return typeof c === 'string' ? null : c.when;
        }).filter(Boolean);
        if (shown.length && sortedCopy(shown).some(function (w, i, a) {
          return i > 0 && a[i - 1] === w;
        })) {
          errors.push(where + ': two items show the same date');
        }
      }
    }

    // ---- Emoji Stories + Zoom In ----
    if (v.type === 'emoji') {
      // The line is the whole question. Each entry is one emoji, so a test can
      // hold every one of them to the Unicode list it must come from.
      if (!Array.isArray(v.emoji) || !v.emoji.length || v.emoji.some(function (e) {
        return typeof e !== 'string' || !e.trim();
      })) {
        errors.push(where + ': an emoji story needs its emoji, a list of them');
      }
      if (EMOJI_CATEGORIES.indexOf(v.category) === -1) {
        errors.push(where + ': emoji category must be one of '
          + EMOJI_CATEGORIES.join(', ') + ' (got ' + v.category + ')');
      }
      // The hint is shown before the answer, so it must not contain it - in
      // any of its forms: PAUL (SAUL) is given away by either name.
      var forms = String(v.answer || p.answer).split(/\s*[()]\s*/).filter(Boolean);
      if (v.hint && forms.some(function (f) {
        return String(v.hint).toLowerCase().indexOf(f.toLowerCase()) !== -1;
      })) {
        errors.push(where + ': the hint "' + v.hint + '" contains the answer');
      }
      if (!v.ref && !p.ref) { errors.push(where + ': an emoji story needs a ref'); }
    }

    if (v.type === 'zoom') {
      if (!v.img) { errors.push(where + ': a zoom picture needs its img'); }
      // The point the picture zooms in on, as fractions of its width and
      // height. Outside the picture there is nothing to zoom into.
      var f = v.focus;
      if (!Array.isArray(f) || f.length !== 2 || f.some(function (n) {
        return typeof n !== 'number' || !(n >= 0 && n <= 1);
      })) {
        errors.push(where + ': a zoom picture needs focus: [x, y], each from 0 to 1');
      }
      if (!v.work || !v.work.title || !v.work.artist) {
        errors.push(where + ': a zoom picture needs work: { title, artist, year }');
      }
      if (!v.ref && !p.ref) { errors.push(where + ': a zoom picture needs a ref'); }
    }
    // ---- Disappearing Verse + Sword Drill ----
    if (v.type === 'fade') {
      // The verse is the whole game and its reference stays on every screen.
      // Guarded for type: a number or an array must report, not throw.
      if (typeof v.quote !== 'string' || !v.quote.trim()) {
        errors.push(where + ': a fade needs its quote (the verse text)');
      } else {
        // Four screens hide a quarter, a half, three quarters and all of the
        // words. Under four words with a letter in them, two of those screens
        // are the same screen, and a quote of punctuation alone hides nothing.
        var hideable = v.quote.split(/\s+/).filter(function (w) {
          for (var c = 0; c < w.length; c++) {
            var ch = w.charAt(c);
            if (ch.toLowerCase() !== ch.toUpperCase() || (ch >= '0' && ch <= '9')) { return true; }
          }
          return false;
        }).length;
        if (hideable < 4) {
          errors.push(where + ': a fade needs at least four words to hide (got '
            + hideable + ')');
        }
      }
      if (typeof v.verse !== 'string' || !v.verse.trim()) {
        errors.push(where + ': a fade needs its verse (the reference)');
      }
    }
    if (v.type === 'drill') {
      // A verse card is a reference and the text to check the reader against.
      // A book card is a book and where it sits. Never both: the screen would
      // ask for one and reveal the other.
      var hasBook = v.book !== null && v.book !== undefined;
      if (hasBook) {
        var bp = v.bookPlace;
        if (typeof v.book !== 'string' || !v.book.trim()) {
          errors.push(where + ': a book card needs its book (non-empty text)');
        }
        if (v.verse || v.quote) {
          errors.push(where + ': a drill is a book card or a verse card, not both');
        }
        if (!bp || typeof bp !== 'object') {
          errors.push(where + ': a book card needs bookPlace { testament, position, previous, next }');
        } else {
          if (bp.testament !== 'Old' && bp.testament !== 'New') {
            errors.push(where + ': bookPlace testament must be Old or New');
          }
          if (!(typeof bp.position === 'number' && bp.position % 1 === 0
                && bp.position >= 1 && bp.position <= 66)) {
            errors.push(where + ': bookPlace position must be a whole number from 1 to 66');
          } else if ((bp.testament === 'Old' || bp.testament === 'New')
              && (bp.position <= 39) !== (bp.testament === 'Old')) {
            // Books 1-39 are the Old Testament (Malachi is 39, Matthew 40).
            errors.push(where + ': bookPlace says book ' + bp.position + ' is in the '
              + bp.testament + ' Testament');
          }
          if (!bp.previous && !bp.next) {
            errors.push(where + ': bookPlace needs at least one neighbouring book');
          }
        }
      } else {
        if (typeof v.verse !== 'string' || !v.verse.trim()) {
          errors.push(where + ': a drill needs its verse (the reference) or a book');
        }
        if (typeof v.quote !== 'string' || !v.quote.trim()) {
          errors.push(where + ': a verse card needs its quote (the verse text)');
        }
      }
    }
    // ---- Name That Hymn ----
    // Notes the room can hear: a real pitch or a rest, a length that takes
    // time, and enough of them that four, then eight, then the whole phrase
    // are three different things. A number in the 1985 hymnal (1-695) if it
    // has one, and the first line to show at the answer.
    if (v.type === 'hymn') {
      var notes = v.notes || [];
      var sung = notes.filter(function (n) { return n && n[0] !== null; }).length;
      var badNote = notes.some(function (n) {
        return !n || n.length !== 2 || !(n[1] > 0)
          || (n[0] !== null && !(n[0] === Math.round(n[0]) && n[0] >= 36 && n[0] <= 96));
      });
      if (badNote) { errors.push(where + ': hymn notes must be [MIDI 36-96 or null, beats > 0]'); }
      if (sung < 10) { errors.push(where + ': hymn needs at least 10 notes, has ' + sung); }
      if (!(v.bpm >= 30 && v.bpm <= 240)) { errors.push(where + ': hymn bpm must be 30-240'); }
      if (v.number !== null && !(v.number === Math.round(v.number) && v.number >= 1 && v.number <= 695)) {
        errors.push(where + ': hymn number must be 1-695');
      }
      if (!v.firstLine) { errors.push(where + ': hymn needs its first line'); }
    }
    // ---- Two Truths and a Lie + Bible Taboo ----
    if (v.type === 'truths') {
      // Three numbered statements, each read aloud and each with the verse that
      // settles it, and the number of the one that is not true. Guarded for
      // type: a number or an array here must report, not throw on .trim().
      var st = v.statements;
      if (!Array.isArray(st) || st.length !== 3) {
        errors.push(where + ': two truths needs exactly three statements');
      } else {
        st.forEach(function (s, n) {
          if (!s || typeof s.text !== 'string' || !s.text.trim()
              || typeof s.ref !== 'string' || !s.ref.trim()) {
            errors.push(where + ' statement ' + (n + 1) + ' needs its text and its ref');
          }
        });
      }
      if ([1, 2, 3].indexOf(v.lie) === -1) {
        errors.push(where + ': the lie must be 1, 2 or 3 (got ' + v.lie + ')');
      }
    }
    if (v.type === 'taboo') {
      if (TABOO_CATEGORIES.indexOf(v.category) === -1) {
        errors.push(where + ': taboo category must be one of '
          + TABOO_CATEGORIES.join(', ') + ' (got ' + v.category + ')');
      }
      // Four words the describer may not say: each a word, no two the same, and
      // never the word on the card or a word of it - the describer may not say
      // those anyway, so banning one wastes a slot.
      var banned = v.banned;
      var word = String(v.answer || p.answer || '').toLowerCase();
      var parts = word.split(/[^a-z']+/).filter(Boolean);
      if (!Array.isArray(banned) || banned.length !== 4) {
        errors.push(where + ': taboo needs exactly four banned words');
      } else {
        var seenBan = {};
        banned.forEach(function (b, n) {
          var at = where + ' banned word ' + (n + 1);
          if (typeof b !== 'string' || !b.trim()) {
            errors.push(at + ' must be non-empty text');
            return;
          }
          var low = b.trim().toLowerCase();
          if (seenBan[low]) { errors.push(at + ': ' + b + ' twice'); }
          seenBan[low] = true;
          if (low === word || parts.indexOf(low) !== -1) {
            errors.push(at + ': ' + b + ' is the word itself, or a word from it');
          }
        });
      }
    }
  }

  // ---- Bible Jeopardy ----
  // A board is two to six categories, each a column of five tiles worth 1 to
  // 5 in that order (the engine numbers a tile by its row, and the tag that
  // lets Backspace reopen a tile names its value), and exactly one Double on a
  // tile that exists. Every tile has a clue and an answer, and - rule 4 of
  // docs/future-games.md - the clue and the category, both shown before the
  // answer, never contain it. An answer may carry a second form in brackets,
  // "Melita (Malta)"; each form is checked as a whole word.
  var JEOPARDY_VALUES = [1, 2, 3, 4, 5];

  function answerForms(answer) {
    return String(answer).split(/\s*[()]\s*/).map(function (f) {
      return f.replace(/^(the|a|an)\s+/i, '').trim();
    }).filter(Boolean);
  }

  function containsWord(text, word) {
    var esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(^|[^a-z0-9])' + esc + '($|[^a-z0-9])', 'i').test(text);
  }

  function checkJeopardy(v, where, errors) {
    var cats = v.categories;
    if (!Array.isArray(cats) || cats.length < 2 || cats.length > 6) {
      errors.push(where + ': a Jeopardy board needs two to six categories');
      return;
    }
    cats.forEach(function (c, ci) {
      var at = where + ' category ' + (ci + 1);
      if (!c || typeof c.name !== 'string' || !c.name.trim()) {
        errors.push(at + ': needs a name');
      }
      var tiles = c && c.tiles;
      if (!Array.isArray(tiles) || tiles.length !== JEOPARDY_VALUES.length) {
        errors.push(at + ': needs five tiles, worth 1 to 5');
        return;
      }
      tiles.forEach(function (t, ti) {
        var tat = at + ' tile ' + (ti + 1);
        if (!t || t.value !== JEOPARDY_VALUES[ti]) {
          errors.push(tat + ': must be worth ' + JEOPARDY_VALUES[ti] + ' (tiles go 1 to 5, in order)');
        }
        if (!t || typeof t.clue !== 'string' || !t.clue.trim()) {
          errors.push(tat + ': needs a clue');
          return;
        }
        if (typeof t.answer !== 'string' || !t.answer.trim()) {
          errors.push(tat + ': needs an answer');
          return;
        }
        answerForms(t.answer).forEach(function (form) {
          if (containsWord(t.clue, form)) {
            errors.push(tat + ': the clue contains its own answer "' + form + '"');
          }
          if (typeof c.name === 'string' && containsWord(c.name, form)) {
            errors.push(tat + ': the category contains the answer "' + form + '"');
          }
        });
      });
    });
    var d = v.double;
    if (!d || typeof d !== 'object' || !(d.category >= 1 && d.category <= cats.length
        && d.category % 1 === 0) || JEOPARDY_VALUES.indexOf(d.value) === -1) {
      errors.push(where + ': a Jeopardy board needs one Double, { category, value }, on a tile it has');
    }
  }

  function validate(deck) {
    var BG = root.BibleGames;
    var normalized = BG.normalize.normalizeDeck(deck);
    var errors = [];
    var notices = [];
    var seen = {};

    // Deck-level, and read from the raw deck: normalizeDeck does not carry it.
    // false turns teams off for this game; 'required' makes them part of it.
    if (deck.teams !== undefined && deck.teams !== false && deck.teams !== 'required') {
      errors.push('teams must be false or "required" (got ' + JSON.stringify(deck.teams) + ')');
    }

    // Structural checks run over EVERY puzzle; playability checks run over the
    // ones this session would actually play.
    //
    // The distinction matters. A typo'd lang like 'es' silently drops a puzzle
    // out of the pool, so validating only the pool would hide exactly the
    // mistake most worth catching: the author sees a deck that passes and a
    // puzzle that never appears. A deliberate 'fil' puzzle in an English-only
    // deck is a different thing - uncounted, not unchecked.
    var pool = normalized.puzzles.filter(function (p) {
      return normalized.languages.indexOf(p.lang) !== -1;
    });

    var seenIds = {};

    normalized.puzzles.forEach(function (p) {
      if (!p.answer) { errors.push('a puzzle is missing its answer'); return; }
      if (!p.id) {
        errors.push('"' + p.answer + '": missing id');
      } else {
        if (seenIds[p.id]) { errors.push('duplicate id "' + p.id + '"'); }
        seenIds[p.id] = true;
        // The id is displayed on a projector in front of the room, so an id
        // that contains its own answer hands the answer over. See spec 16.
        if (p.id.toLowerCase().indexOf(String(p.answer).toLowerCase()) !== -1) {
          errors.push('id "' + p.id + '" contains its own answer "' + p.answer +
                      '" and would leak it on screen');
        }
      }
      if (LANGS.indexOf(p.lang) === -1) {
        errors.push('"' + p.answer + '": unknown lang "' + p.lang + '"');
      }
      if (SLOTS.indexOf(p.slot) === -1) {
        errors.push('"' + p.answer + '": unknown slot "' + p.slot + '"');
      }
      if ([1, 2, 3].indexOf(p.difficulty) === -1) {
        errors.push('"' + p.answer + '": difficulty must be 1, 2 or 3');
      }
      // Two puzzles must not be the same puzzle twice. What makes them the
      // same depends on the kind: normally the ANSWER is the identity, but a
      // `list` card's answer is a reference list that several cards share on
      // purpose - "name two judges" and "name four judges" both show the same
      // fourteen names and are plainly different cards. For those the identity
      // is the CHALLENGE. Narrowed to list cards so nothing else changes.
      var listPrompt = null;
      p.variants.forEach(function (v) {
        if (v.type === 'card' && v.kind === 'list' && v.prompt && !listPrompt) {
          listPrompt = v.prompt;
        }
      });
      var ident = listPrompt || p.answer;
      var key = p.lang + '::' + ident;
      if (seen[key]) {
        errors.push('duplicate ' + (listPrompt ? 'challenge' : 'answer')
          + ' "' + ident + '" in ' + p.lang);
      }
      seen[key] = true;

      p.variants.forEach(function (v, i) { checkVariant(p, v, i, errors); });

      p.variants.forEach(function (v) {
        if (v.flag === 'risky') {
          notices.push('"' + p.answer + '" is flagged risky - playtest before a service');
        }
      });
    });

    // A green report must not be mistaken for a checked one. Every map check in
    // checkVariant - the extent name, and whether the pin falls on that map at
    // all - is skipped when the atlas is not loaded, and in the browser it
    // often is not. Say so rather than passing quietly.
    var maps = 0;
    normalized.puzzles.forEach(function (p) {
      p.variants.forEach(function (v) { if (v.type === 'map') { maps += 1; } });
    });
    if (maps && !atlasHere()) {
      notices.push(maps + ' map variants were NOT checked against the atlas - it '
        + 'is not loaded here, so neither the extent name nor whether the pin '
        + 'lands on that map was verified. Run: node tools/validate.js <deck>');
    }

    // Drafted scripture is not checked scripture, and a half-translated deck
    // is a normal state to be in. Both are notices rather than errors: nobody
    // should have to remember how far through either job they are, and neither
    // stops the deck playing.
    var quotes = 0;
    var unverified = 0;
    var waiting = 0;
    pool.forEach(function (p) {
      p.variants.forEach(function (v) {
        if (v.type !== 'quote') { return; }
        quotes++;
        if (v.flag === 'unverified') { unverified++; }
        if (!v.quote) { waiting++; }
      });
    });
    // What "unverified" means depends on where the words came from. In Who
    // Said It? the line IS scripture, so the whole sentence has to be checked.
    // In Who Did It? the sentence is ours and only the reference is a claim
    // about the Bible - a far smaller job, and saying so stops it looking
    // like the same mountain of work.
    if (unverified) {
      notices.push(unverified + ' of ' + quotes + ' ' + (deck.quoteNoun || 'quotes')
        + ' still unverified - '
        + (deck.verifyJob || 'check the wording against the Bible before a service'));
    }
    if (waiting) {
      notices.push(waiting + ' quotes waiting for their text - dormant until '
        + 'the line is pasted in, so they are never drawn');
    }

    // From here down the session is what matters, so these use the pool.
    var playable = pool.length;
    var size = normalized.sessionSize || playable;
    if (normalized.sessionSize && normalized.sessionSize > playable) {
      errors.push('sessionSize ' + normalized.sessionSize +
                  ' exceeds ' + playable + ' playable puzzles');
    }

    SLOTS.forEach(function (zone) {
      if (zone === 'anywhere') { return; }
      var pinned = pool.filter(function (p) { return p.slot === zone; }).length;
      if (!pinned) { return; }
      var range = BG.order.zoneRange(zone, Math.min(size, playable));
      var room = range[1] - range[0];
      if (pinned > room) {
        errors.push('zone "' + zone + '" over-subscribed: ' + pinned +
                    ' puzzles for ' + room + ' slots at session size ' + size);
      }
    });

    // ---- Two Truths and a Lie + Bible Taboo ----
    // Where the lie sits, counted over the whole deck: no one place may hold
    // more than its share, or the room learns the place instead of the Bible.
    var liesAt = { 1: 0, 2: 0, 3: 0 };
    var truthsCards = 0;
    normalized.puzzles.forEach(function (p) {
      p.variants.forEach(function (v) {
        if (v.type === 'truths' && liesAt[v.lie] !== undefined) {
          liesAt[v.lie] += 1;
          truthsCards += 1;
        }
      });
    });
    if (truthsCards >= TRUTHS_BALANCE_FROM) {
      [1, 2, 3].forEach(function (n) {
        if (liesAt[n] > truthsCards * TRUTHS_MAX_SHARE) {
          errors.push('the lie is statement ' + n + ' on ' + liesAt[n] + ' of '
            + truthsCards + ' cards - no place may hold more than '
            + Math.round(TRUTHS_MAX_SHARE * 100) + '%');
        }
      });
    }

    return { errors: errors, notices: notices, playable: playable };
  }

  root.BibleGames = root.BibleGames || {};
  root.BibleGames.validate = { validate: validate };
})(typeof globalThis !== 'undefined' ? globalThis : window);

// --- CLI -------------------------------------------------------------------
if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
  (function () {
    'use strict';
    var path = require('path');
    var fs = require('fs');
    var target = process.argv[2];
    if (!target) {
      console.error('usage: node tools/validate.js <deck.js> [--files <imageDir>]');
      process.exit(2);
    }
    require(path.resolve(__dirname, '../core/normalize.js'));
    require(path.resolve(__dirname, '../core/order.js'));
    globalThis.window = globalThis;          // deck.js assigns window.DECK
    // Loaded so a map's extent can be checked against the names the atlas
    // actually has. Drawing needs a document; nothing here draws.
    ['atlas-holyland', 'atlas-bibleworld', 'atlas'].forEach(function (f) {
      require(path.resolve(__dirname, '../core/' + f + '.js'));
    });
    require(path.resolve(process.cwd(), target));

    var result = globalThis.BibleGames.validate.validate(globalThis.DECK);
    console.log('playable puzzles: ' + result.playable);
    result.notices.forEach(function (n) { console.log('notice: ' + n); });

    var filesFlag = process.argv.indexOf('--files');
    if (filesFlag !== -1 && process.argv[filesFlag + 1]) {
      var dir = process.argv[filesFlag + 1];
      var missing = [];
      globalThis.DECK.puzzles.forEach(function (p) {
        (p.variants || [p]).forEach(function (v) {
          var names = v.clues ? v.clues.map(function (c) { return c.img; })
                              : (v.img ? [v.img] : []);
          names.forEach(function (n) {
            if (!/^(https?:|data:)/i.test(n) && !fs.existsSync(path.join(dir, n))) {
              missing.push(n);
            }
          });
        });
      });
      if (missing.length) {
        console.log('images not yet in ' + dir + ': ' + missing.join(', '));
      }
    }

    if (result.errors.length) {
      result.errors.forEach(function (e) { console.error('error: ' + e); });
      process.exit(1);
    }
    console.log('deck OK');
  })();
}
