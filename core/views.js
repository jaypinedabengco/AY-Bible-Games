/*
 * Turning a puzzle into a description of what belongs on screen.
 *
 * Pure functions, no DOM. paint.js draws whatever these return, which is
 * what lets every renderer be unit-tested without a browser.
 *
 * Every view carries a `badge` naming the language being asked. That is not
 * decoration: a crown is KINGS in English and HARI in Filipino, so a room
 * shouting the right answer to the wrong question would be a bug we had
 * designed in.
 */
(function (root) {
  'use strict';

  var BOOKS_IN_BIBLE = 66;
  // "Tagalog", not "Filipino": it is what the start screen's picker says and
  // what the room calls it.
  var BADGES = { en: 'English', fil: 'Tagalog' };

  function formatRef(ref) {
    if (!ref) { return null; }
    if (typeof ref === 'string') { return ref; }
    var bits = [];
    if (ref.testament) { bits.push(ref.testament + ' Testament'); }
    if (ref.division) { bits.push(ref.division); }
    if (ref.position) {
      bits.push('book ' + ref.position + ' of ' + BOOKS_IN_BIBLE);
    }
    return bits.length ? bits.join(' · ') : null;
  }

  function badgeFor(lang) { return BADGES[lang] || BADGES.en; }

  function answered(puzzle, stage, revealAt, variant) {
    if (stage < revealAt) { return null; }
    // The VARIANT's answer wins where it has one, for the same reason the
    // badge reads the variant: in a bilingual deck the answer is a different
    // word in each language. It matters more here than it looks - the binary
    // renderer marks the correct option by comparing this string against the
    // options, which are also per-variant, so an answer taken off the puzzle
    // matches nothing and the reveal highlights NOTHING at all.
    return {
      answer: (variant && variant.answer) || puzzle.answer,
      ref: formatRef((variant && variant.ref) || puzzle.ref),
    };
  }

  function base(kind, puzzle, variant) {
    // `id` rides on every view because the projector prints it in a corner:
    // it is how the Game Master finds this puzzle's answer on their phone
    // without needing to know the running order at all (spec 16).
    //
    // The badge reads the VARIANT's language first. Language lives on the
    // variant in every bilingual game - PEDRO and PETER are one puzzle - so
    // taking it off the puzzle labelled a Tagalog round ENGLISH. That was
    // fixed once inside the quote renderer alone, and came straight back the
    // next time a bilingual game was built on a different one. It belongs
    // here, where no renderer can forget it.
    return {
      kind: kind,
      id: puzzle.id,
      badge: badgeFor((variant && variant.lang) || puzzle.lang),
    };
  }

  // The same person's name in the OTHER language, when it differs. A bilingual
  // room half-knows one form and half the other, so showing both at the reveal
  // saves anyone wondering whether they were right. Derived from the sibling
  // variants rather than stored twice.
  function otherName(puzzle, variant) {
    var shown = variant.answer || puzzle.answer;
    var lang = variant.lang || puzzle.lang || 'en';
    var names = [];
    (puzzle.variants || []).forEach(function (other) {
      var otherLang = other.lang || puzzle.lang || 'en';
      if (otherLang === lang) { return; }
      var name = other.answer || puzzle.answer;
      if (name && name !== shown && names.indexOf(name) === -1) { names.push(name); }
    });
    if (!names.length) { return null; }
    // The pairing is the PERSON's two names, so the puzzle's own answer wins
    // over a name set on one quote. Otherwise the Damascus-road quote, whose
    // answer was SAUL, made a Tagalog reveal read "PABLO / SAUL" - as though
    // Saul were the English for Pablo, and colliding with Saul the king.
    if (names.indexOf(puzzle.answer) !== -1) { return puzzle.answer; }
    return names[0];
  }

  function revealStage(variant) {
    return 1 + (variant.verse ? 1 : 0) + (variant.clue ? 1 : 0);
  }

  // The first letter of each SPACE-SEPARATED word, every other LETTER an
  // underscore. A hyphen deliberately does NOT start a new word - BETH-SHAN
  // masks to B___-____, not B___-S___ - because the second half of a compound
  // name is usually the half that gives it away. The count is part of the hint,
  // so runs are not collapsed; spaces, apostrophes and hyphens stay as they
  // are. A letter is anything with a case, which is how to say so without a
  // Unicode-aware regex in code that has to run in ES5.
  function maskAnswer(answer) {
    if (!answer) { return null; }
    return String(answer).split(' ').map(function (word) {
      return word.split('').map(function (ch, i) {
        var letter = ch.toLowerCase() !== ch.toUpperCase();
        return (i === 0 || !letter) ? ch : '_';
      }).join('');
    }).join(' ');
  }

  // The masked beat, or null when there is no point in having one. UR masks to
  // U_ and AI to A_: half the name, handed over for free, on a beat that is
  // supposed to be a hint held back. Three letters or fewer and the beat is
  // skipped altogether - one beat FEWER, exactly as a place with no clue
  // written yet already produces, rather than a beat that does nothing.
  //
  // Counting LETTERS, not characters, so a name with a hyphen or an apostrophe
  // is judged on the part that gets hidden.
  var MIN_MASKABLE = 4;
  function maskBeat(puzzle, variant) {
    // The VARIANT's answer where it has one, as everywhere else: JERICO masks
    // as J_____ and not as JERICHO.
    var answer = (variant && variant.answer) || (puzzle && puzzle.answer);
    if (!answer) { return null; }
    var letters = 0;
    String(answer).split('').forEach(function (ch) {
      if (ch.toLowerCase() !== ch.toUpperCase()) { letters += 1; }
    });
    return letters >= MIN_MASKABLE ? maskAnswer(answer) : null;
  }

  // Whether a card has something to give back on a fourth screen. A knowledge
  // card does: a question, then its answer. A LIST card does too, and is laid
  // out the same way, but it is a different thing - a constrained-recall
  // challenge ("name a king of Israel whose name starts with J"), then the
  // valid answers, there to settle "does that count?" rather than to be
  // learned. `knowledge` is kept, unrenamed, for any deck that still uses it.
  function hasAnswer(variant) {
    return !!variant && (variant.kind === 'knowledge' || variant.kind === 'list');
  }

  // Front left, front right, back left, back right: the order of the room.
  var CORNER_COLOURS = ['red', 'blue', 'green', 'yellow'];

  var byType = {
    rebus: {
      stages: function () { return 2; },
      view: function (puzzle, variant, stage) {
        var v = base('rebus', puzzle, variant);
        var words = variant.clues.map(function (c) { return c.word; });
        v.clues = variant.clues.map(function (c) {
          return { img: c.img, word: stage >= 1 ? c.word : null };
        });
        v.working = stage >= 1 ? words.join(' + ') : null;
        v.answered = answered(puzzle, stage, 2, variant);
        return v;
      },
    },
    image: {
      stages: function () { return 1; },
      view: function (puzzle, variant, stage) {
        var v = base('image', puzzle, variant);
        v.img = variant.img;
        v.answered = answered(puzzle, stage, 1, variant);
        return v;
      },
    },
    text: {
      stages: function () { return 1; },
      view: function (puzzle, variant, stage) {
        var v = base('text', puzzle, variant);
        v.prompt = variant.prompt;
        v.answered = answered(puzzle, stage, 1, variant);
        return v;
      },
    },
    quote: {
      // Four screens by default - quote, verse, clue, answer - but a puzzle
      // that holds its verse back or has no clue written yet simply has fewer.
      // The machine asks the variant, so nothing here is special-cased there.
      stages: function (variant) { return revealStage(variant); },
      view: function (puzzle, variant, stage) {
        var v = base('quote', puzzle, variant);
        // Language lives on the VARIANT here, so the badge has to read it from
        // there - taking it off the puzzle labelled a Tagalog round ENGLISH.
        var lang = variant.lang || puzzle.lang || 'en';
        var clueAt = variant.verse ? 2 : 1;
        v.quote = variant.quote;
        // Whether to put quotation marks round it - see `spoken` in
        // normalize.js. A deed is our own sentence, not a quotation.
        v.spoken = variant.spoken !== false;
        // Dropped again at the reveal: the answer block prints the verse
        // under the name, and showing it twice on one screen reads as a
        // mistake from the back of a hall.
        v.verse = (variant.verse && stage >= 1 && stage < revealStage(variant))
          ? variant.verse : null;
        v.clue = (variant.clue && stage >= clueAt) ? variant.clue : null;
        // The verse belongs to the QUOTE, not to the person: Peter's two lines
        // are in different chapters. And the answer can differ by language -
        // PEDRO, not PETER - so the variant's wins when it has one.
        v.answered = stage >= revealStage(variant)
          ? {
              answer: variant.answer || puzzle.answer,
              alt: otherName(puzzle, variant),
              ref: variant.verse || null,
            }
          : null;
        return v;
      },
    },
    binary: {
      stages: function () { return 1; },
      view: function (puzzle, variant, stage) {
        var v = base('binary', puzzle, variant);
        v.prompt = variant.prompt;
        v.img = variant.img;
        v.options = variant.options;
        v.answered = answered(puzzle, stage, 1, variant);
        return v;
      },
    },
    // The object trail. Objects from one story, a step at a time, getting
    // easier - and a step is a ROW of pictures, because one object alone is
    // usually ambiguous. Honey is vague; a lion is Daniel or David; honey
    // beside a lion is exactly one story, and neither picture names him.
    //
    // Not a rebus, though it renders like one: a rebus picture is a PUN and
    // stands for a sound, whereas a trail picture is a THING from the story.
    // Honey means honey, which is why any clear picture of honey will do.
    trail: {
      stages: function (variant) { return (variant.items || []).length; },
      view: function (puzzle, variant, stage) {
        var v = base('trail', puzzle, variant);
        var steps = variant.items || [];
        var done = stage >= steps.length;

        // Every step up to and including this one, so the trail accumulates
        // on screen rather than replacing itself.
        v.steps = steps.slice(0, Math.min(stage + 1, steps.length)).map(function (s) {
          return {
            pictures: (s.pictures || []).map(function (pic) {
              return { word: pic.word || null, img: pic.img || null };
            }),
          };
        });

        // Where each object came from - held back until the answer. A
        // reference beside step one names the book, and the book is very
        // nearly the answer: a room that knows Judges knows who the strong
        // man is.
        v.sources = done
          ? steps.filter(function (s) { return s.verse; }).map(function (s) {
              return {
                verse: s.verse,
                words: (s.pictures || []).map(function (pic) { return pic.word; })
                  .filter(Boolean).join(' + '),
              };
            })
          : null;

        v.answered = answered(puzzle, stage, steps.length, variant);
        return v;
      },
    },
    // Three things on the screen; the room shouts which order they go in. Two
    // beats: the scramble, then the sequence with its dates.
    //
    // Chosen over a two-way "before or after" because a binary question is a
    // coin flip - half a hall shouts each way and somebody is always right by
    // luck, so there is never the moment where the room converges and KNOWS.
    // Three items have six orderings, which cannot be flukes.
    order: {
      stages: function () { return 1; },
      view: function (puzzle, variant, stage) {
        var v = base('order', puzzle, variant);
        var done = stage >= 1;
        // Without this the screen is three words and no task.
        v.prompt = variant.prompt || null;
        v.items = variant.items;
        // Numbering the SCRAMBLE would assert an order, and the order it
        // asserts is the wrong one. The numbers arrive with the answer.
        v.numbered = done;
        v.correct = done ? (variant.correct || []).map(orderRow) : null;
        // No answer block. The ordered list is the answer; puzzle.answer
        // exists only to give the game master page a row label, and printing
        // it underneath at projector size would say the same thing worse.
        v.answered = null;
        return v;
      },
    },
    // Name the Place. A pin drops on the map and the room shouts where it is.
    // Five beats at most - pin, verse, clue, the first letter with the rest
    // hidden, then the name - and the map is on screen for all of them,
    // because the pin IS the question and the room is still looking at it
    // when the answer lands.
    //
    // A place with no clue written yet has one beat FEWER, not one blank one:
    // the count comes from revealStage, exactly as the quote games do it. The
    // masked beat needs nothing from the deck - it is derived from the answer -
    // so it is there for every name long enough to be worth masking. See
    // maskBeat: UR would mask to U_, and that is not a beat.
    //
    // stages() takes the PUZZLE as well, because in a bilingual deck the
    // English variant carries no answer of its own and the length of the name
    // is what decides the count.
    map: {
      stages: function (variant, puzzle) {
        return revealStage(variant) + (maskBeat(puzzle, variant) ? 1 : 0);
      },
      view: function (puzzle, variant, stage) {
        var v = base('map', puzzle, variant);
        var mask = maskBeat(puzzle, variant);
        var maskAt = mask ? revealStage(variant) : -1;
        var reveal = revealStage(variant) + (mask ? 1 : 0);
        var clueAt = variant.verse ? 2 : 1;
        v.extent = variant.extent;
        v.at = variant.at;
        // The map names its own water in the language being played.
        v.lang = variant.lang || puzzle.lang || 'en';
        // Dropped at the reveal, as on the quote games: the answer block
        // prints it under the name, and twice on one screen reads as a mistake.
        v.verse = (variant.verse && stage >= 1 && stage < reveal) ? variant.verse : null;
        v.clue = (variant.clue && stage >= clueAt) ? variant.clue : null;
        // On its own beat only. Earlier it would give the answer's shape away
        // for free; at the reveal the answer itself has replaced it.
        v.masked = stage === maskAt ? mask : null;
        v.answered = answered(puzzle, stage, reveal, variant);
        if (v.answered) {
          // JERICHO / JERICO for free, and the verse moves down here.
          v.answered.alt = otherName(puzzle, variant);
          v.answered.ref = v.answered.ref || variant.verse || null;
        }
        return v;
      },
    },
    card: {
      // Three screens for a task - music, STOP, the card - and a fourth for a
      // knowledge or list card, which has an answer to give back. The quote type
      // already varies its stage count per variant; this is the same idea, and
      // for the same reason: a beat that would say nothing is not shown.
      //
      // Without that fourth screen a knowledge card's answer lives only on the
      // Game Master's phone, and nobody opens a phone for a filler game.
      stages: function (variant) {
        return hasAnswer(variant) ? 3 : 2;
      },
      view: function (puzzle, variant, stage) {
        var v = base('card', puzzle, variant);
        v.phase = stage === 0 ? 'playing' : (stage === 1 ? 'stop' : 'card');
        // Group Up: the STOP screen becomes GROUPS OF N with a silent clock.
        // advanceAtZero is deliberately NOT set - the driver waits for
        // stragglers and presses the key when the room is ready.
        if (stage === 1 && variant && variant.group) {
          v.phase = 'groups';
          v.group = variant.group;
          v.countdown = 10;
        }
        // The ONLY screen in this project that moves without a keypress. This
        // function stays pure and says only THAT it wants a clock; boot.js
        // owns the clock, because the deck - and so the range - is in scope
        // there and the randomness must not leak into a view builder every
        // other test in this file assumes is deterministic.
        v.autoAdvance = stage === 0;
        // A task card IS its answer. "Recite two verses from memory" is both
        // the instruction on screen and the identity validate.js dedupes on,
        // so it is written once, in `answer`, and read back here.
        v.prompt = stage >= 2
          ? (hasAnswer(variant) ? variant.prompt : puzzle.answer)
          : null;
        v.answered = answered(puzzle, stage, 3, variant);
        // A list's answer is a LIST of names, not one word, so the renderer
        // sets it smaller than every other answer in the project. Said only
        // when true, so a task or knowledge view is exactly what it was.
        if (variant && variant.kind === 'list') { v.list = true; }
        return v;
      },
    },
    sides: {
      // Two screens: everyone walks to a wall, then one person from each side
      // says why. There is no right side, so nothing is ever revealed and
      // `answered` stays null - the puzzle's `answer` ('<left> or <right>') is
      // only its identity.
      stages: function () { return 1; },
      view: function (puzzle, variant, stage) {
        var v = base('sides', puzzle, variant);
        v.prompt = variant.prompt || null;
        v.left = variant.options[0];
        v.right = variant.options[1];
        if (stage === 0) {
          // A silent clock for the walk. advanceAtZero is deliberately NOT set:
          // the driver waits for stragglers and presses the key.
          v.countdown = 10;
        } else {
          v.why = true;
        }
        v.answered = null;
        return v;
      },
    },
    // Four Corners. Two screens: everyone walks to the corner they believe, then
    // the right corner lights. The corner order is the ROOM's, fixed: front
    // left, front right, back left, back right. A silent clock for the walk;
    // advanceAtZero is deliberately NOT set - the driver waits for stragglers.
    corners: {
      stages: function () { return 1; },
      view: function (puzzle, variant, stage) {
        var v = base('corners', puzzle, variant);
        v.prompt = variant.prompt || null;
        var right = (variant.answer || puzzle.answer);
        v.corners = variant.options.map(function (text, i) {
          var c = { colour: CORNER_COLOURS[i], text: text };
          // Said only at the reveal, so nothing before it can be read off the
          // view - including by a renderer that mistakes absent for false.
          if (stage >= 1) { c.right = text === right; }
          return c;
        });
        if (stage === 0) {
          v.countdown = 10;
        } else {
          v.sitDown = true;
        }
        v.answered = answered(puzzle, stage, 1, variant);
        return v;
      },
    },
    // Reverse Charades. Three screens: the guesser turns round (and the word is
    // NOT in the view - this is the screen they may still be facing), the team
    // acts it out against the clock, then the word for the guesser.
    // advanceAtZero is deliberately not set: the driver scores and presses on.
    charades: {
      stages: function () { return 2; },
      view: function (puzzle, variant, stage) {
        var v = base('charades', puzzle, variant);
        v.answered = null;
        if (stage === 0) {
          v.turnAround = true;
          return v;
        }
        v.word = puzzle.answer;
        v.category = variant.category;
        if (stage === 1) { v.countdown = variant.seconds || 60; }
        return v;
      },
    },
    // Pass It Down. Five screens: how to line up; the verse, read by the front
    // of each line under a fifteen-second clock that moves the game on BY ITSELF
    // at zero; then two screens with no verse on them at all - the whisper, and
    // the last in each line saying it aloud - and the verse and its reference
    // at the end. The verse is left OUT of the view at stages 0, 2 and 3, not
    // hidden by the renderer, so nothing can show it by mistake. It is the one
    // screen that sets advanceAtZero, and it sets no autoAdvance: the clock is
    // silent but for the beep, and nothing plays music while a verse is read.
    whisper: {
      stages: function () { return 4; },
      view: function (puzzle, variant, stage) {
        var v = base('whisper', puzzle, variant);
        v.answered = null;
        if (stage === 0) {
          v.instructions = true;
        } else if (stage === 1) {
          v.quote = variant.quote;
          v.countdown = 15;
          v.advanceAtZero = true;
        } else if (stage === 2) {
          v.phase = 'whisper';
        } else if (stage === 3) {
          v.phase = 'say';
        } else {
          v.quote = variant.quote;
          // The reference is the answer, in the language of the card.
          v.answered = { answer: variant.answer || puzzle.answer, ref: null };
        }
        return v;
      },
    },
    // Top Answers. Two screens: the board in play, then every answer shown. The
    // view ALWAYS carries each answer's text and points, so a key can reveal one
    // without another trip to the deck; `shown` says whether the renderer may
    // draw them. boot.js merges the live state (what was revealed, the strikes,
    // whether it was awarded) into the view before painting at stage 0, and
    // paint.js puts text in the page ONLY for a shown slot. The reference shows
    // with the whole board, the way every other Bible game shows its reference
    // at the reveal; a church-life board has none, so shows nothing more.
    board: {
      stages: function () { return 1; },
      view: function (puzzle, variant, stage) {
        var v = base('board', puzzle, variant);
        v.answered = answered(puzzle, stage, 1, variant);
        v.prompt = variant.prompt;
        v.slots = (variant.answers || []).map(function (a, i) {
          return { number: i + 1, text: a.text, points: a.points, shown: stage >= 1 };
        });
        return v;
      },
    },
    // Together. Three screens: read the challenge (no clock - nobody starts
    // until GO), GO! with the clock, then how to tell whether the room did it.
    // advanceAtZero is deliberately not set: the driver moves on when the room
    // is ready, not when a timer says so.
    challenge: {
      stages: function () { return 2; },
      view: function (puzzle, variant, stage) {
        var v = base('challenge', puzzle, variant);
        v.answered = null;
        v.challenge = puzzle.answer;
        if (stage === 1) {
          v.go = true;
          v.countdown = variant.seconds || 60;
        } else if (stage >= 2) {
          v.check = variant.check;
        }
        return v;
      },
    },
    // ---- Disappearing Verse + Sword Drill ----
    // Disappearing Verse. Six screens: the whole verse, read together; then a
    // quarter, half, three quarters and all of its words gone, the room saying
    // it again each time; then the whole verse back. A hidden word is a blank
    // the width of the word and its punctuation stays, so the shape of the line
    // is still there to remember by. WHICH words go is fixed per puzzle (see
    // fadeOrder), so going back and forward shows the same blanks, and each
    // screen hides everything the last one did and more. A hidden word is not
    // in the view at all - only its length - so nothing can show it early.
    fade: {
      stages: function () { return FADE_STEPS + 1; },
      view: function (puzzle, variant, stage) {
        var v = base('fade', puzzle, variant);
        v.answered = null;
        var tokens = fadeTokens(variant.quote);
        var step = stage >= 1 && stage <= FADE_STEPS ? stage : 0;
        var hidden = fadeHidden(puzzle.id, tokens, step);
        v.phase = stage === 0 ? 'read' : (stage > FADE_STEPS ? 'check'
          : (stage === FADE_STEPS ? 'heart' : 'again'));
        v.step = step;
        v.steps = FADE_STEPS;
        v.words = tokens.map(function (t, i) {
          if (!hidden[i]) { return { lead: t.lead, word: t.word, trail: t.trail }; }
          return { lead: t.lead, blank: fadeLetters(t.word), trail: t.trail };
        });
        // The reference is not a secret: the room read the whole verse on the
        // first screen. It stays, because it is part of what is learned.
        v.ref = variant.verse || variant.answer || puzzle.answer;
        return v;
      },
    },
    // Sword Drill. Three screens: ATTENTION, Bibles closed and held high (and
    // nothing to look up yet - the reference is not in the view); CHARGE!, the
    // reference big under a thirty-second clock that beeps and says TIME! but
    // does not move on, because the driver waits for the reader; then the text,
    // so the room can check the one who read it. A book card asks for a book
    // and ends with where that book sits instead of a verse.
    drill: {
      stages: function () { return 2; },
      view: function (puzzle, variant, stage) {
        var v = base('drill', puzzle, variant);
        v.answered = null;
        var isBook = !!variant.book;
        v.card = isBook ? 'book' : 'verse';
        if (stage === 0) {
          v.attention = true;
          return v;
        }
        if (isBook) { v.book = variant.book; } else { v.ref = variant.verse; }
        // The same book in the OTHER language, under it and smaller: a Tagalog
        // round still has youth holding English Bibles, and "Mangangaral" is no
        // help to someone thumbing for Ecclesiastes. Null when the two read
        // the same, as "Daniel 12:3" does.
        var other = drillSibling(puzzle, variant);
        v.alt = other ? differs(isBook ? other.book : other.verse, isBook ? v.book : v.ref) : null;
        if (stage === 1) {
          v.charge = true;
          v.countdown = DRILL_SECONDS;
          return v;
        }
        if (isBook) {
          v.place = drillPlace(variant.bookPlace, other && other.bookPlace);
        } else {
          v.quote = variant.quote;
          v.differs = true;
        }
        return v;
      },
    },
    // ---- Name That Hymn ----
    // Four screens: the first four notes, the first eight, the whole first
    // phrase, then the title, its number in the hymnal and the first line. Each
    // listening screen carries the notes it plays and boot.js plays them as it
    // draws (and again on P); the answer screen plays the whole phrase once
    // more, so the room can sing it. The title, number and first line are left
    // OUT of the view until the answer, so nothing can show them early.
    hymn: {
      stages: function () { return 3; },
      view: function (puzzle, variant, stage) {
        var v = base('hymn', puzzle, variant);
        var all = variant.notes || [];
        v.bpm = variant.bpm || null;
        v.total = sounding(all);
        if (stage < 3) {
          v.listen = stage;
          v.notes = hymnNotes(all, HYMN_CUTS[stage]);
          v.heard = sounding(v.notes);
          v.answered = null;
          return v;
        }
        v.notes = all;
        v.heard = v.total;
        v.firstLine = variant.firstLine || null;
        v.answered = {
          answer: variant.answer || puzzle.answer,
          ref: variant.number ? 'SDA Hymnal ' + variant.number : null,
        };
        return v;
      },
    },
    // ---- Two Truths and a Lie + Bible Taboo ----
    // Two Truths and a Lie. Three screens: the person and three numbered
    // statements; the same with the vote under a fifteen-second clock; the
    // reveal, the lie marked and every statement with its reference. Which one
    // is the lie, and the references (a reference says which ones were checked
    // against a verse), are left OUT of the view until the reveal, not hidden
    // by the renderer. advanceAtZero is deliberately not set: the driver
    // reveals when the room has voted. Every screen says a team may score only
    // once on this card - boot.js reads that off the view.
    truths: {
      stages: function () { return 2; },
      view: function (puzzle, variant, stage) {
        var v = base('truths', puzzle, variant);
        v.answered = null;
        v.oncePerTeam = true;
        v.person = variant.answer || puzzle.answer;
        v.statements = (variant.statements || []).map(function (s, i) {
          var row = { number: i + 1, text: s.text };
          if (stage >= 2) {
            row.lie = (i + 1) === variant.lie;
            row.ref = s.ref || null;
            if (row.lie && s.fix) { row.fix = s.fix; }
          }
          return row;
        });
        if (stage === 1) {
          v.vote = true;
          v.countdown = 15;
        }
        return v;
      },
    },
    // Bible Taboo. Three screens: the next describer comes to the front while
    // their team turns its back (the word is NOT in the view - the team may
    // still be facing the screen); the word, its four banned words and a
    // 45-second clock; the word and its passage for everyone. advanceAtZero is
    // deliberately not set: the driver scores and presses on.
    taboo: {
      stages: function () { return 2; },
      view: function (puzzle, variant, stage) {
        var v = base('taboo', puzzle, variant);
        v.answered = null;
        if (stage === 0) {
          v.nextDescriber = true;
          return v;
        }
        v.category = variant.category;
        if (stage === 1) {
          v.word = variant.answer || puzzle.answer;
          v.banned = (variant.banned || []).slice();
          v.countdown = 45;
          return v;
        }
        v.answered = answered(puzzle, stage, 2, variant);
        return v;
      },
    },
    // ---- Bible Jeopardy ----
    // Two screens for the machine: the board, and the night's standings once
    // it is done. Everything that happens ON the board - the cursor, a tile's
    // DOUBLE!, clue and answer - is live state that boot.js keeps per board
    // and lays over this view (BibleGames.boot.jeopardy.merge) before it is
    // painted, as it does for Top Answers. So stage 0 carries the WHOLE board,
    // for the keys to act on; the merge decides what any one sub-screen may
    // show, and the painter only ever sees that.
    jeopardy: {
      stages: function () { return 1; },
      view: function (puzzle, variant, stage) {
        var v = base('jeopardy', puzzle, variant);
        v.answered = null;
        if (stage >= 1) {
          v.phase = 'standings';
          return v;
        }
        var cats = variant.categories || [];
        var rows = cats.length ? cats[0].tiles.length : 0;
        var d = variant.double;
        v.phase = 'board';
        v.board = {
          rows: rows,
          // The Double as a tile index, or -1 for a board with none.
          double: d ? (d.category - 1) * rows + (d.value - 1) : -1,
          categories: cats.map(function (c) {
            return {
              name: c.name,
              tiles: c.tiles.map(function (t) {
                return { value: t.value, clue: t.clue, answer: t.answer, ref: t.ref || null };
              }),
            };
          }),
        };
        return v;
      },
    },
    // ---- Emoji Stories + Zoom In ----
    // Emoji Stories. Three screens: what kind of thing it is (a story, a
    // person, a parable) with the emoji line; the same with a one-word hint;
    // then the answer and its reference, with the line still up so the room
    // can see how it was told. A card with no hint has one screen fewer, as a
    // quote with no clue does. The hint is left OUT of the view before its
    // screen and dropped again at the reveal, where the answer replaces it.
    emoji: {
      stages: function (variant) { return variant.hint ? 2 : 1; },
      view: function (puzzle, variant, stage) {
        var v = base('emoji', puzzle, variant);
        var reveal = variant.hint ? 2 : 1;
        v.category = variant.category || null;
        v.emoji = (variant.emoji || []).slice();
        v.hint = (variant.hint && stage >= 1 && stage < reveal) ? variant.hint : null;
        v.answered = answered(puzzle, stage, reveal, variant);
        return v;
      },
    },
    // Zoom In. One painting, first at 8x on a detail, then 4x, 2x and the whole
    // thing, then the answer. Each level is worth less to the team that names
    // it: 4, 3, 2, 1 - and 1 at the answer, for a team that got there as it
    // went up. The level and its worth ride on the view so boot.js awards what
    // the room was looking at, and the painter zooms to it.
    zoom: {
      stages: function () { return ZOOMS.length; },
      view: function (puzzle, variant, stage) {
        var v = base('zoom', puzzle, variant);
        var level = Math.max(0, Math.min(stage, ZOOMS.length - 1));
        v.img = variant.img;
        v.focus = (variant.focus || [0.5, 0.5]).slice();
        v.zoom = ZOOMS[level];
        // Which of the five screens this is, 0 (8x) to 4 (the answer). boot.js
        // keeps the furthest one shown, so going back cannot raise the worth.
        v.step = Math.max(0, Math.min(stage, ZOOMS.length));
        v.points = zoomPoints(v.step);
        v.work = variant.work || null;
        v.answered = answered(puzzle, stage, ZOOMS.length, variant);
        return v;
      },
    },
  };

  // ---- Disappearing Verse + Sword Drill ----
  var FADE_STEPS = 4;
  var DRILL_SECONDS = 30;

  function isLetter(ch) {
    return ch.toLowerCase() !== ch.toUpperCase() || (ch >= '0' && ch <= '9');
  }

  // A verse as words, each split into what comes before its first letter, the
  // word itself, and what comes after its last: `“so”:` is “ + so + ”:. Only
  // the middle part is ever hidden, so punctuation always stays on screen. A
  // "word" with no letter in it (a dash on its own) is all lead and never hides.
  function fadeTokens(text) {
    return String(text || '').split(/\s+/).filter(Boolean).map(function (w) {
      var first = -1;
      var last = -1;
      for (var i = 0; i < w.length; i++) {
        if (isLetter(w.charAt(i))) {
          if (first === -1) { first = i; }
          last = i;
        }
      }
      if (first === -1) { return { lead: w, word: '', trail: '' }; }
      return { lead: w.slice(0, first), word: w.slice(first, last + 1),
               trail: w.slice(last + 1) };
    });
  }

  // How wide the blank is: the word's length in characters, which the renderer
  // turns into the same number of `ch`, so the line keeps its shape.
  function fadeLetters(word) { return String(word).length; }

  // 32-bit multiply without Math.imul, which is newer than ES5.
  function mul32(a, b) {
    var ah = (a >>> 16) & 0xffff;
    var al = a & 0xffff;
    var bh = (b >>> 16) & 0xffff;
    var bl = b & 0xffff;
    return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0)) | 0;
  }

  // FNV-1a over the puzzle id, then mulberry32. Not random at all, on purpose:
  // the same verse loses its words in the same order every night, and going
  // back a screen shows exactly the blanks the room just saw.
  function seedOf(id) {
    var s = String(id == null ? '' : id);
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = mul32(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  function seededRandom(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = mul32(t ^ (t >>> 15), t | 1);
      t ^= t + mul32(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The order the words disappear in: every token that has a word, shuffled by
  // the puzzle id. Each screen hides a PREFIX of this one list, which is what
  // makes every screen a superset of the one before it.
  function fadeOrder(id, tokens) {
    var order = [];
    tokens.forEach(function (t, i) { if (t.word) { order.push(i); } });
    var rnd = seededRandom(seedOf(id));
    for (var i = order.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }
    return order;
  }

  // Which tokens are hidden at a step: none at 0, a quarter (rounded up) at 1,
  // a half at 2, three quarters at 3, every word at 4.
  function fadeHidden(id, tokens, step) {
    var hidden = tokens.map(function () { return false; });
    var order = fadeOrder(id, tokens);
    var n = Math.ceil(order.length * Math.max(0, Math.min(step, FADE_STEPS)) / FADE_STEPS);
    for (var i = 0; i < n; i++) { hidden[order[i]] = true; }
    return hidden;
  }

  // Where a book sits, as the lines the last screen of a book card prints:
  // its testament, the books either side of it, and its number of 66.
  // `other` is the same place in the other language, for the neighbours'
  // second names; it may be absent.
  function drillPlace(place, other) {
    if (!place) { return null; }
    var near = [];
    if (place.previous) { near.push('after ' + place.previous); }
    if (place.next) { near.push('before ' + place.next); }
    return {
      testament: place.testament === 'New' ? 'New Testament' : 'Old Testament',
      neighbours: near.join(', '),
      position: 'book ' + place.position + ' of ' + BOOKS_IN_BIBLE,
      previous: place.previous || null,
      next: place.next || null,
      previousAlt: other ? differs(other.previous, place.previous) : null,
      nextAlt: other ? differs(other.next, place.next) : null,
    };
  }

  // The card's sibling in the other language - the same card, the way
  // otherName() pairs PEDRO with PETER. Only a sibling of the same kind counts:
  // a book card's partner is a book card.
  function drillSibling(puzzle, variant) {
    var lang = variant.lang || puzzle.lang || 'en';
    var found = null;
    (puzzle.variants || []).forEach(function (o) {
      if (found || o === variant || o.type !== 'drill') { return; }
      if ((o.lang || puzzle.lang || 'en') === lang) { return; }
      if (!!o.book !== !!variant.book) { return; }
      found = o;
    });
    return found;
  }

  // The other language's form, or null when there is none or it reads the same.
  function differs(otherForm, form) {
    return otherForm && otherForm !== form ? otherForm : null;
  }

  function drillPlaceText(place) {
    var p = drillPlace(place);
    if (!p) { return null; }
    return [p.testament, p.neighbours, p.position].filter(Boolean).join(' \u00b7 ');
  }

  // ---- Name That Hymn ----
  // How many notes each listening screen plays: four, eight, then all of them.
  var HYMN_CUTS = [4, 8, Infinity];

  function sounding(notes) {
    return notes.filter(function (n) { return n[0] !== null; }).length;
  }

  // The notes up to and including the count-th note that sounds. A rest before
  // it comes too: it is part of the rhythm. One after it does not.
  function hymnNotes(notes, count) {
    var out = [];
    var heard = 0;
    for (var i = 0; i < notes.length && heard < count; i++) {
      out.push(notes[i]);
      if (notes[i][0] !== null) { heard += 1; }
    }
    return out;
  }

  // ---- Emoji Stories + Zoom In ----
  var ZOOMS = [8, 4, 2, 1];
  var ZOOM_POINTS = [4, 3, 2, 1];
  // What a picture is worth at a step: 4, 3, 2, 1, and 1 at the answer.
  function zoomPoints(step) { return step >= ZOOMS.length ? 1 : ZOOM_POINTS[step]; }

  // An ordered item is a label and, usually, a date. A plain string is still
  // accepted: it is an item with no date, not a crash.
  function orderRow(entry) {
    return typeof entry === 'string'
      ? { label: entry, when: null }
      : { label: entry.label, when: entry.when || null };
  }

  function stagesForItem(item) {
    // The puzzle goes too: a bilingual deck keeps the answer on the puzzle for
    // the language it was written in, and Name the Place's beat count depends
    // on how long that answer is. Every other type ignores the second argument.
    return byType[item.variant.type].stages(item.variant, item.puzzle);
  }

  function viewForItem(item, stage) {
    return byType[item.variant.type].view(item.puzzle, item.variant, stage);
  }

  root.BibleGames = root.BibleGames || {};
  root.BibleGames.views = {
    formatRef: formatRef,
    badgeFor: badgeFor,
    byType: byType,
    maskAnswer: maskAnswer,
    stagesForItem: stagesForItem,
    viewForItem: viewForItem,
    // ---- Disappearing Verse + Sword Drill ----
    fadeTokens: fadeTokens,
    fadeHidden: fadeHidden,
    drillPlaceText: drillPlaceText,
    // ---- Name That Hymn ----
    hymnNotes: hymnNotes,
    // ---- Emoji Stories + Zoom In ----
    zoomPoints: zoomPoints,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
