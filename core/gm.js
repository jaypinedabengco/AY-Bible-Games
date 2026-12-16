/*
 * The Game Master view's data and its gate.
 *
 * The room watches the projector; whoever runs the game needs the answers on
 * their own phone. Every puzzle carries a stable id which the projector prints
 * in a corner, so the GM looks up one row and never needs to know the running
 * order. Reshuffling costs nothing and they can join halfway through.
 */
(function (root) {
  'use strict';

  // NOT captured at load time. Every other core module reads root.BibleGames
  // where it uses it; this one took a reference as the file was evaluated, so
  // it depended on gm.js being loaded after normalize.js and views.js and on
  // nothing ever replacing root.BibleGames afterwards. There is no build step
  // to keep script tags in order, and the failure would be a Game Master page
  // that shows no answers in a dark hall.
  function bg() { return root.BibleGames; }

  // FNV-1a, 32-bit. NOT cryptographic and not pretending to be: knowing the
  // code is the whole gate, and the threat model is a curious teenager with a
  // phone. The hash exists so the code is not sitting in plain text in a public
  // repository, which would defeat the one purpose it has.
  function hashCode(text) {
    var s = String(text == null ? '' : text).trim().toLowerCase();
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }

  function clean(v) { return String(v == null ? '' : v).trim(); }

  // The two fields are hashed TOGETHER, so the stored number reveals nothing
  // about either one on its own and the fields cannot be swapped.
  function credentials(user, pass) {
    return hashCode(clean(user) + '\u0000' + clean(pass));
  }

  function matchesLogin(user, pass, hash) {
    // A blank field must never open the answers, even if someone stores the
    // hash of two blanks - otherwise a bare Enter is the password.
    if (!clean(user) || !clean(pass)) { return false; }
    return credentials(user, pass) === hash;
  }

  function workingOf(variant, answer) {
    // A quote puzzle's working IS the line on screen: it is what the game
    // master needs to match against what the room is staring at.
    if (variant.type === 'quote') { return variant.quote || null; }
    // A trail's is the objects in order, so the row still reads as something
    // rather than a bare name.
    if (variant.type === 'trail') {
      var steps = (variant.items || []).map(function (step) {
        return (step.pictures || []).map(function (pic) { return pic.word; })
          .filter(Boolean).join(' + ');
      }).filter(Boolean);
      return steps.length ? steps.join(' \u2192 ') : null;
    }
    // A binary puzzle's working is the question, because that is what the room
    // is staring at. The answer itself is the row's own answer line.
    if (variant.type === 'binary') { return variant.prompt || null; }
    // A sides row's working is the two options, because that is what the room
    // is staring at; there is no answer to check them against.
    if (variant.type === 'sides') {
      return variant.options && variant.options.length === 2
        ? variant.options[0] + ' / ' + variant.options[1] : null;
    }

    // A corners row's working is the colour of the right corner and its answer,
    // because that is where the room is about to be standing.
    if (variant.type === 'corners') {
      var at = (variant.options || []).indexOf(variant.answer || answer);
      return at === -1 ? null
        : ['RED', 'BLUE', 'GREEN', 'YELLOW'][at] + ': ' + (variant.answer || answer);
    }

    // A challenge row's working is how to tell the room did it: that is what
    // the Game Master is asked to judge.
    if (variant.type === 'challenge') { return variant.check || null; }

    // A whisper row's working is the verse the front of each line was shown:
    // that is what the Game Master compares the last person's version against.
    if (variant.type === 'whisper') { return variant.quote || null; }

    // A board row's working is every answer with its points: the Game Master
    // is asked "is that on the board?", and the whole board answers it. A fact
    // board is shorter than its list, so the true answers it leaves off follow:
    // a guess that is right but not on the board must not be marked wrong.
    if (variant.type === 'board') {
      var onBoard = (variant.answers || []).map(function (a) {
        return a.text + ' ' + a.points;
      }).join(' \u00b7 ');
      if (!onBoard) { return null; }
      var also = variant.alsoRight || [];
      return also.length
        ? onBoard + ' \u2014 also right, not on the board: ' + also.join(', ')
        : onBoard;
    }

    // A charades row's working is what the team is looking at.
    if (variant.type === 'charades') {
      return (variant.category ? variant.category + ': ' : '') + (answer || '');
    }

    // An ordering puzzle's working is the SEQUENCE. The game master is being
    // asked "was the room right?", and the only way to answer that is to see
    // the order, so a row showing anything else is useless here.
    if (variant.type === 'order') {
      var seq = (variant.correct || []).map(function (entry) {
        return typeof entry === 'string' ? entry : entry.label;
      });
      return seq.length ? seq.join(' \u2192 ') : null;
    }
    // A map puzzle's working is the CLUE, because the game master is looking
    // at a page of text while the room looks at a dot - the clue is the only
    // thing that connects the two.
    if (variant.type === 'map') { return variant.clue || variant.verse || null; }
    // ---- Disappearing Verse + Sword Drill ----
    // A fading verse's working is the whole verse: the room is saying it from
    // memory and the Game Master is the one who can tell them what they missed.
    if (variant.type === 'fade') { return variant.quote || null; }
    // A drill's is what the reader should be reading out, or for a book card
    // where the book is, so the Game Master can check the first one standing.
    if (variant.type === 'drill') {
      if (variant.book) {
        var place = bg().views.drillPlaceText(variant.bookPlace);
        return place ? variant.book + ': ' + place : variant.book;
      }
      return variant.quote || null;
    }
    // ---- Name That Hymn ----
    // A hymn row's working is what lets the Game Master judge a shout: the
    // number in the hymnal, the first line (a room often sings it rather than
    // naming the title), and whose tune it is.
    if (variant.type === 'hymn') {
      var bits = [];
      if (variant.number) { bits.push('SDA Hymnal ' + variant.number); }
      if (variant.firstLine) { bits.push('“' + variant.firstLine + '”'); }
      if (variant.music) { bits.push('Tune: ' + variant.music); }
      return bits.length ? bits.join(' · ') : null;
    }

    // ---- Two Truths and a Lie + Bible Taboo ----
    // A Two Truths row says which one is the lie and the verse that shows it
    // is not so, then where each truth is: the Game Master is asked "how do you
    // know?", and the verse answers it.
    if (variant.type === 'truths') {
      var st = variant.statements || [];
      var lie = st[variant.lie - 1];
      if (!lie) { return null; }
      var truths = [];
      st.forEach(function (s, i) {
        if (i !== variant.lie - 1) { truths.push((i + 1) + ' ' + s.ref); }
      });
      return 'LIE is ' + variant.lie + ': ' + lie.text
        + (lie.fix ? ' \u2014 ' + lie.fix : '') + ' (' + lie.ref + ')'
        + ' \u00b7 true: ' + truths.join(', ');
    }
    // A Taboo row's working is what the describer may not say.
    if (variant.type === 'taboo') {
      return (variant.category ? variant.category + ' \u00b7 ' : '')
        + 'not: ' + (variant.banned || []).join(', ');
    }
    // ---- Bible Jeopardy ----
    // A board's working is its categories, in the order the projector shows
    // them; every clue is in the row's `jeopardy` list, drawn as its own block.
    if (variant.type === 'jeopardy') {
      var names = (variant.categories || []).map(function (c) { return c.name; });
      return names.length ? names.join(' \u00b7 ') : null;
    }
    // ---- Emoji Stories + Zoom In ----
    // An emoji row's working is the line the room is looking at, and its hint.
    if (variant.type === 'emoji') {
      var glyphs = (variant.emoji || []).join(' ');
      if (!glyphs) { return null; }
      return variant.hint ? glyphs + '  \u00b7  hint: ' + variant.hint : glyphs;
    }
    // A painting's working is what it is and who painted it.
    if (variant.type === 'zoom' && variant.work) {
      var w = variant.work;
      return w.title + ' \u2014 ' + w.artist + (w.year ? ', ' + w.year : '');
    }
    if (!variant.clues) { return null; }
    return variant.clues.map(function (c) { return c.word; }).join(' + ');
  }

  function rows(deck) {
    var BG = bg();
    var normalized = BG.normalize.normalizeDeck(deck);
    return normalized.puzzles.map(function (p) {
      var flags = [];
      p.variants.forEach(function (v) {
        if (v.flag && flags.indexOf(v.flag) === -1) { flags.push(v.flag); }
      });
      // The projector draws ONE variant and the GM cannot know which, so carry
      // every working a puzzle might ask.
      var workings = p.variants.map(function (v) {
        return workingOf(v, p.answer);
      }).filter(Boolean);
      return {
        id: p.id,
        answer: p.answer,
        ref: BG.views.formatRef(p.ref),
        working: workings.length ? workings[0] : null,
        workings: workings,
        pictures: p.variants.map(function (v) {
          return v.clues ? v.clues.map(function (c) { return c.img; }) : (v.img ? [v.img] : []);
        }),
        // The name in each language the puzzle is asked in. A game master
        // running a Tagalog round needs PEDRO, not PETER, and needs it where
        // they can read it off a phone in a dark hall - not in small print
        // inside a quote block. A name identical in both is listed once.
        names: (function () {
          var out = {};
          p.variants.forEach(function (v) {
            var lang = v.lang || p.lang || 'en';
            var name = v.answer || p.answer;
            if (!name) { return; }
            if (out[lang] === undefined) { out[lang] = name; }
          });
          Object.keys(out).forEach(function (lang) {
            if (lang !== 'en' && out[lang] === out.en) { delete out[lang]; }
          });
          return out;
        })(),
        // Every line this puzzle might ask, in either language, including the
        // ones still waiting for their text - the game master should be able
        // to see what is missing as easily as what is there.
        quotes: p.variants.filter(function (v) { return v.type === 'quote'; })
          .map(function (v) {
            return {
              quote: v.quote,
              verse: v.verse,
              clue: v.clue,
              lang: v.lang || p.lang || 'en',
              answer: v.answer || p.answer,
              waiting: !v.quote,
              spoken: v.spoken !== false,
            };
          }),
        // Each trail as the game master needs it: the objects of every step
        // with the verse they came from, so they can answer "where is that
        // from" without leaving the page.
        // Every way this puzzle can be asked, with the right option marked -
        // a bet and a guess have DIFFERENT answers for the same number, so a
        // single answer line on the row would be wrong half the time.
        choices: p.variants.filter(function (v) { return v.type === 'binary'; })
          .map(function (v) {
            return {
              prompt: v.prompt || null,
              lang: v.lang || 'en',
              answer: v.answer || p.answer,
              options: (v.options || []).slice(),
              ref: v.ref || null,
            };
          }),
        // Where the pin is, and on which map, so an argument can be settled
        // from this page without opening the deck.
        places: p.variants.filter(function (v) { return v.type === 'map'; })
          .map(function (v) {
            return {
              lang: v.lang || 'en',
              answer: v.answer || p.answer,
              extent: v.extent,
              at: v.at && v.at.slice(),
              verse: v.verse || null,
              clue: v.clue || null,
            };
          }),
        // The sequence with its dates, so an argument in the room can be
        // settled from this page without opening the deck file.
        orders: p.variants.filter(function (v) { return v.type === 'order'; })
          .map(function (v) {
            return {
              prompt: v.prompt || null,
              steps: (v.correct || []).map(function (entry) {
                return typeof entry === 'string'
                  ? { label: entry, when: null }
                  : { label: entry.label, when: entry.when || null };
              }),
            };
          }),
        trails: p.variants.filter(function (v) { return v.type === 'trail'; })
          .map(function (v) {
            return (v.items || []).map(function (step) {
              return {
                words: (step.pictures || []).map(function (pic) { return pic.word; })
                  .filter(Boolean).join(' + '),
                verse: step.verse || null,
                // Whatever pictures have been sourced. A trail grows them one
                // at a time, so a step with none is normal, not missing.
                imgs: (step.pictures || []).map(function (pic) { return pic.img; })
                  .filter(Boolean),
              };
            });
          }),
        // ---- Bible Jeopardy ----
        // Every clue on the board with its answer, value and reference, by
        // category as the projector lays them out, and which tile is the
        // Double - so the Game Master can follow the whole board from a phone.
        jeopardy: p.variants.filter(function (v) { return v.type === 'jeopardy'; })
          .map(function (v) {
            var d = v.double || {};
            return (v.categories || []).map(function (c, ci) {
              return {
                name: c.name,
                tiles: (c.tiles || []).map(function (t) {
                  return { value: t.value, clue: t.clue, answer: t.answer, ref: t.ref || null,
                           double: d.category === ci + 1 && d.value === t.value };
                }),
              };
            });
          }),
        flags: flags,
      };
    }).sort(function (a, b) {
      return String(a.id) < String(b.id) ? -1 : (String(a.id) > String(b.id) ? 1 : 0);
    });
  }

  // Everything "Ask them all again" forgets for one deck on this device: the
  // record of what was asked, and anything else that would carry a round over.
  function roundMemoryKeys(deckId) {
    var id = deckId || 'deck';
    return [
      'asked:' + id,
      // Bible Jeopardy: the tiles of a board left half-played. Without this a
      // fresh start would deal that board with its tiles still dark.
      'jeopardy:' + id,
    ];
  }

  root.BibleGames = root.BibleGames || {};
  root.BibleGames.gm = {
    roundMemoryKeys: roundMemoryKeys,
    hashCode: hashCode,
    credentials: credentials,
    matchesLogin: matchesLogin,
    rows: rows,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
