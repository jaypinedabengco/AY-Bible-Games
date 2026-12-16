/*
 * Drawing a view object into the DOM.
 *
 * Deliberately stupid: no game rules live here. Everything this function
 * draws was decided by views.js, which is unit-tested. If you are about to
 * write an `if` about how a game works, it belongs there, not here.
 */
(function (root) {
  'use strict';

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) { node.className = cls; }
    if (text !== undefined && text !== null) { node.textContent = text; }
    return node;
  }

  // The ring of people the potato is passed round. Eight small figures, a head
  // and shoulders each, set evenly on a circle (percentages of the ring box, so
  // the geometry lives in one place and the CSS sizes it). The potato rides a
  // container that steps between eight positions; see .hp-orbit in theme.css.
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var PEOPLE = 8;

  function svgNode(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }

  function personSvg() {
    var svg = svgNode('svg', { viewBox: '0 0 24 32', 'aria-hidden': 'true',
                               focusable: 'false' });
    svg.appendChild(svgNode('circle', { cx: '12', cy: '8', r: '6' }));
    svg.appendChild(svgNode('path',
      { d: 'M1 32 C1 21 5 16.5 12 16.5 C19 16.5 23 21 23 32 Z' }));
    return svg;
  }

  // A lumpy oval with a few eyes. Brown on the dark ground with a thin gold rim
  // so it stays the brightest thing on screen from the back of the hall.
  function potatoSvg() {
    var svg = svgNode('svg', { viewBox: '0 0 40 28', 'aria-hidden': 'true',
                               focusable: 'false' });
    svg.appendChild(svgNode('path', { 'class': 'hp-skin',
      stroke: 'currentColor', 'stroke-width': '1.2', 'stroke-linejoin': 'round',
      d: 'M5 15 C3 8 11 2.5 19 4 C25 1.5 34 4.5 35.5 12.5 C37.5 20 30.5 26.5 21 25 ' +
         'C14 27.5 6.5 23 5 15 Z' }));
    [[13, 11.5, 1.8, 1.2], [25, 8.5, 1.5, 1], [28, 17.5, 1.7, 1.1],
     [17.5, 19, 1.3, 0.9], [9.5, 17, 1.1, 0.8]].forEach(function (s) {
      svg.appendChild(svgNode('ellipse', { 'class': 'hp-eye',
        cx: String(s[0]), cy: String(s[1]), rx: String(s[2]), ry: String(s[3]) }));
    });
    return svg;
  }

  // Three wisps of steam: it is a HOT potato. Drawn as lines so they read as
  // vapour, and given their rim colour by CSS (stroke="currentColor"). Each
  // fades in and out slowly on its own delay; see .hp-wisp in theme.css.
  function steamSvg() {
    var svg = svgNode('svg', { 'class': 'hp-steam', viewBox: '0 0 30 20',
                               'aria-hidden': 'true', focusable: 'false' });
    [[7, 0], [15, 1], [23, 2]].forEach(function (w) {
      var x = w[0];
      svg.appendChild(svgNode('path', { 'class': 'hp-wisp hp-wisp-' + w[1],
        d: 'M' + x + ' 19 C' + (x - 4) + ' 14 ' + (x + 4) + ' 10 ' + x + ' 5 ' +
           'C' + (x - 2) + ' 3 ' + x + ' 1 ' + x + ' 0',
        fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8',
        'stroke-linecap': 'round' }));
    });
    return svg;
  }

  // `item` is an element to pass round instead of the potato (Music & Stop's
  // ball, Bible, typed word...). Absent, it is the potato with its steam, so
  // the Hot Potato game draws exactly what it always has.
  function passingRing(item) {
    var ring = el('div', 'hp-ring');
    var i, angle, person;
    for (i = 0; i < PEOPLE; i++) {
      angle = (i * 2 * Math.PI) / PEOPLE;
      person = el('div', 'hp-person');
      person.style.left = (50 + 38 * Math.sin(angle)).toFixed(2) + '%';
      person.style.top = (50 - 38 * Math.cos(angle)).toFixed(2) + '%';
      person.appendChild(personSvg());
      ring.appendChild(person);
    }
    // The potato rides three nested boxes. .hp-orbit steps round the ring;
    // .hp-hand is a zero-size anchor at the top figure; .hp-turn turns back the
    // other way in the same steps, so everything inside stays upright and its
    // offsets are in screen terms; .hp-hop is the toss, straight up the screen.
    // The steam is inside .hp-hop so it rises with the potato.
    var orbit = el('div', 'hp-orbit');
    var hand = el('div', 'hp-hand');
    var turn = el('div', 'hp-turn');
    var hop = el('div', 'hp-hop');
    if (item) {
      hop.appendChild(item);
    } else {
      hop.appendChild(steamSvg());
      hop.appendChild(potatoSvg());
    }
    turn.appendChild(hop);
    hand.appendChild(turn);
    orbit.appendChild(hand);
    ring.appendChild(orbit);
    return ring;
  }

  function clueCard(name, word, srcFor) {
    var card = el('div', 'clue');
    var src = srcFor(name);
    if (src) {
      var img = document.createElement('img');
      img.src = src;
      img.alt = '';
      card.appendChild(img);
    } else {
      // Loud on purpose: caught at setup rather than mid-service.
      card.appendChild(el('div', 'clue-missing', '?'));
    }
    if (word) { card.appendChild(el('div', 'clue-word', word)); }
    return card;
  }

  // A trail step: a row of objects. Unlike a rebus clue, a missing picture is
  // NOT an error here - the trail is written in words first and grows pictures
  // later, so an object with no image yet simply shows its word, larger. The
  // word is shown either way: it is not a secret, it IS the clue, and it stops
  // the room arguing about whether that is honey or oil.
  function trailRow(step, srcFor) {
    var pictures = step.pictures || [];
    var row = el('div', 'trail-row clues-' + Math.min(pictures.length, 4));
    pictures.forEach(function (pic, i) {
      if (i > 0) { row.appendChild(el('div', 'plus', '+')); }
      var card = el('div', 'trail-object');
      var src = pic.img ? srcFor(pic.img) : null;
      if (src) {
        var img = document.createElement('img');
        img.src = src;
        img.alt = '';
        card.appendChild(img);
      } else {
        card.classList.add('wordsonly');
      }
      if (pic.word) { card.appendChild(el('div', 'trail-word', pic.word)); }
      row.appendChild(card);
    });
    return row;
  }

  function clueRow(clues, srcFor) {
    // The count drives the size: one picture should fill a projector, four
    // must still fit side by side. CSS cannot count siblings, so say it here.
    var row = el('div', 'clue-row clues-' + Math.min(clues.length, 4));
    clues.forEach(function (c, i) {
      if (i > 0) { row.appendChild(el('div', 'plus', '+')); }
      row.appendChild(clueCard(c.img, c.word, srcFor));
    });
    return row;
  }

  // Pass It Down sets its verse by how long it is: "Jesus wept." fills the wall,
  // John 3:16 in Tagalog has to fit it. The edges are the game's own bands.
  function verseSize(text) {
    var n = String(text).length;
    return n < 60 ? 'pd-short' : (n < 120 ? 'pd-medium' : 'pd-long');
  }

  function answerBlock(a, cls) {
    var block = el('div', 'answer-block' + (cls ? ' ' + cls : ''));
    block.appendChild(el('div', 'answer', a.answer));
    // The same name in the other language, where the two differ. Small, because
    // the answer is the one in the language being played.
    if (a.alt) { block.appendChild(el('div', 'answer-alt', a.alt)); }
    if (a.ref) { block.appendChild(el('div', 'ref', a.ref)); }
    return block;
  }

  // ---- Disappearing Verse + Sword Drill ----
  // A verse sized by how long it is, in four bands, so a nine-word verse fills
  // the wall and a fifty-word Tagalog passage still fits it. `prefix` is the
  // game's own class prefix; the sizes live in theme.css.
  function lengthBand(prefix, n) {
    return prefix + (n < 80 ? 'short' : (n < 160 ? 'medium' : (n < 240 ? 'long' : 'longest')));
  }

  var FADE_CUES = {
    read: 'Read it together',
    again: 'Say it again \u2014 fill the gaps',
    heart: 'Now say it by heart',
    check: 'Did you have it?',
  };

  // One word of a fading verse: its punctuation as text, and the word itself
  // or a blank exactly that many characters wide. The word is not in the page
  // when it is hidden - the view never had it.
  function fadeWord(w) {
    var span = el('span', 'dv-word');
    if (w.lead) { span.appendChild(document.createTextNode(w.lead)); }
    if (w.blank) {
      var gap = el('span', 'dv-blank');
      gap.style.width = w.blank + 'ch';
      span.appendChild(gap);
    } else if (w.word) {
      span.appendChild(document.createTextNode(w.word));
    }
    if (w.trail) { span.appendChild(document.createTextNode(w.trail)); }
    return span;
  }

  function fadeLength(words) {
    var n = 0;
    words.forEach(function (w) {
      n += (w.lead || '').length + (w.blank || (w.word || '').length)
        + (w.trail || '').length + 1;
    });
    return n;
  }

  // One book on the shelf: its name, and under it, smaller, the same book in
  // the other language where that differs.
  function shelfItem(cls, name, alt) {
    var item = el('div', cls);
    item.appendChild(el('div', 'sd-name', name));
    if (alt) { item.appendChild(el('div', 'sd-name-alt', alt)); }
    return item;
  }

  // Where a book sits: its testament, then the book between its two neighbours.
  // A card that arrives with no place (the validator refuses one, but a screen
  // must never go blank in front of a room) shows the book alone.
  function bookPlace(view) {
    var wrap = el('div', 'sd-place');
    var place = view.place;
    if (!place) {
      wrap.appendChild(shelfItem('sd-shelf-book', view.book, view.alt));
      return wrap;
    }
    wrap.appendChild(el('div', 'sd-testament', place.testament));
    var row = el('div', 'sd-shelf');
    if (place.previous) {
      row.appendChild(shelfItem('sd-neighbour', place.previous, place.previousAlt));
      row.appendChild(el('div', 'sd-arrow', '\u2192'));
    }
    row.appendChild(shelfItem('sd-shelf-book', view.book, view.alt));
    if (place.next) {
      row.appendChild(el('div', 'sd-arrow', '\u2192'));
      row.appendChild(shelfItem('sd-neighbour', place.next, place.nextAlt));
    }
    wrap.appendChild(row);
    wrap.appendChild(el('div', 'sd-position', place.position));
    return wrap;
  }

  function render(host, view, srcFor, meta) {
    host.innerHTML = '';
    // Only worth showing when the deck actually asks in more than one
    // language. With a single language it is the same word on every card -
    // clutter on a projector, and it tells the room nothing.
    if (!meta || meta.showBadge !== false) {
      host.appendChild(el('div', 'badge', view.badge));
    }

    // The stamp is how the Game Master finds this puzzle on their phone: the
    // id names one puzzle no matter how the deck was shuffled, so nothing has
    // to be synchronised between the projector and the phone (spec 16).
    // Small and dim on purpose - the room should not be reading it.
    if (view.id || meta) {
      var stamp = el('div', 'stamp');
      if (view.id) { stamp.appendChild(el('span', 'stamp-id', '#' + view.id)); }
      // How far through this puzzle's own reveal we are. "3 / 3" means the next
      // press is the answer, which is the thing the person driving cannot
      // otherwise tell - a trail of two steps and a trail of four look
      // identical on the first screen. Dropped once the answer is up, because
      // the answer itself says so.
      if (meta && meta.stages > 1 && meta.stage < meta.stages) {
        stamp.appendChild(el('span', 'stamp-stage',
          (meta.stage + 1) + ' / ' + meta.stages));
      }
      if (meta && meta.total) {
        stamp.appendChild(el('span', 'stamp-pos',
          (meta.round > 1 ? 'R' + meta.round + '  ' : '')
          + meta.position + ' / ' + meta.total));
      }
      host.appendChild(stamp);
    }

    var body = el('div', 'body');
    var zoomTo = null;

    if (view.kind === 'rebus') {
      body.appendChild(clueRow(view.clues, srcFor));
      if (view.working) { body.appendChild(el('div', 'working', view.working)); }
    } else if (view.kind === 'image') {
      body.appendChild(clueRow([{ img: view.img, word: null }], srcFor));
    } else if (view.kind === 'text') {
      body.appendChild(el('div', 'prompt', view.prompt));
    } else if (view.kind === 'card') {
      if (view.phase === 'playing') {
        // An object going round, with no abrupt change in brightness. A dark
        // hall, a projector at full output and a room full of young people is
        // not a place to put a strobe.
        body.appendChild(passingRing());
      } else if (view.phase === 'groups') {
        body.appendChild(el('div', 'gu-groups', 'GROUPS OF ' + view.group));
        body.appendChild(el('div', 'gu-leftover', 'Left over? Join the nearest group.'));
      } else if (view.phase === 'stop') {
        body.appendChild(el('div', 'hp-stop', 'STOP'));
      } else {
        body.appendChild(el('div', 'hp-card', view.prompt));
      }
    } else if (view.kind === 'sides') {
      if (view.prompt) { body.appendChild(el('div', 'prompt', view.prompt)); }
      var sides = el('div', 'sides' + (view.why ? ' sides-why' : ''));
      var leftPanel = el('div', 'side');
      leftPanel.appendChild(el('div', 'side-wall', '\u2190 LEFT WALL'));
      leftPanel.appendChild(el('div', 'side-option', view.left));
      var rightPanel = el('div', 'side');
      rightPanel.appendChild(el('div', 'side-wall', 'RIGHT WALL \u2192'));
      rightPanel.appendChild(el('div', 'side-option', view.right));
      sides.appendChild(leftPanel);
      sides.appendChild(rightPanel);
      body.appendChild(sides);
      if (view.why) {
        body.appendChild(el('div', 'side-why', 'One person from each side: why?'));
      }
    } else if (view.kind === 'corners') {
      if (view.prompt) { body.appendChild(el('div', 'prompt', view.prompt)); }
      var grid = el('div', 'corners' + (view.sitDown ? ' revealed' : ''));
      view.corners.forEach(function (c) {
        var cls = 'corner corner-' + c.colour
          + (c.right === true ? ' right' : '') + (c.right === false ? ' wrong' : '');
        var box = el('div', cls);
        // The colour is always NAMED: colour must never be the only signal, for
        // a colour-blind player or a washed-out projector.
        box.appendChild(el('div', 'corner-name', c.colour.toUpperCase()));
        box.appendChild(el('div', 'corner-text', c.text));
        grid.appendChild(box);
      });
      body.appendChild(grid);
      if (view.sitDown) {
        body.appendChild(el('div', 'sit-down', 'WRONG CORNERS: SIT DOWN'));
      }
    } else if (view.kind === 'charades') {
      if (view.turnAround) {
        body.appendChild(el('div', 'rc-turn', 'GUESSER: TURN AROUND'));
        body.appendChild(el('div', 'rc-rule',
          'Your team acts it out \u2014 no words, no pointing at letters'));
      } else {
        body.appendChild(el('div', 'rc-category', view.category));
        body.appendChild(el('div', 'rc-word', view.word));
      }
    } else if (view.kind === 'whisper') {
      if (view.instructions) {
        body.appendChild(el('div', 'pd-instructions',
          'Make two or three lines. Everyone faces away from the screen '
          + 'except the front of each line.'));
      } else if (view.phase === 'whisper') {
        body.appendChild(el('div', 'pd-phase', 'WHISPER IT DOWN THE LINE'));
      } else if (view.phase === 'say') {
        body.appendChild(el('div', 'pd-phase', 'LAST IN EACH LINE: SAY IT OUT LOUD'));
      } else {
        // Sized by length, in CSS, so a long verse and a short one both fit.
        body.appendChild(el('div', 'pd-verse ' + verseSize(view.quote),
          '\u201c' + view.quote + '\u201d'));
      }
    } else if (view.kind === 'board') {
      // Top Answers. A hidden slot is its number and nothing else: its answer
      // is never put in the page, not hidden by CSS, so a projector, a
      // screenshot or a curious person's inspector cannot show it early.
      body.className = 'body body-board';
      body.appendChild(el('div', 'ta-prompt', view.prompt));
      var slots = el('div', 'ta-slots ' + (view.slots.length > 4
        ? 'ta-rows-' + Math.ceil(view.slots.length / 2) : 'ta-one'));
      view.slots.forEach(function (slot) {
        var cell = el('div', 'ta-slot' + (slot.shown ? ' shown' : ''));
        cell.appendChild(el('span', 'ta-number', String(slot.number)));
        if (slot.shown) {
          cell.appendChild(el('span', 'ta-text', slot.text));
          cell.appendChild(el('span', 'ta-points', String(slot.points)));
        }
        slots.appendChild(cell);
      });
      body.appendChild(slots);
      var status = el('div', 'ta-status');
      var strikes = el('div', 'ta-strikes');
      for (var s = 0; s < 3; s++) {
        var struck = s < (view.strikes || 0);
        strikes.appendChild(el('span', 'ta-strike' + (struck ? ' struck' : ''), struck ? 'X' : ''));
      }
      status.appendChild(strikes);
      if ((view.strikes || 0) >= 3) { status.appendChild(el('div', 'ta-steal', 'STEAL!')); }
      var total = el('div', 'ta-total');
      total.appendChild(el('span', 'ta-total-label', view.awarded ? 'SCORED' : 'POINTS'));
      total.appendChild(el('span', 'ta-total-number', String(view.total || 0)));
      status.appendChild(total);
      body.appendChild(status);
    } else if (view.kind === 'challenge') {
      if (view.go) { body.appendChild(el('div', 'tg-go', 'GO!')); }
      body.appendChild(el('div', 'tg-challenge', view.challenge));
      if (view.check) {
        body.appendChild(el('div', 'tg-check-label', 'Check it:'));
        body.appendChild(el('div', 'tg-check', view.check));
      }
    } else if (view.kind === 'trail') {
      // The count drives the size, the same way the rebus row does it: one step
      // can fill a projector, four have to share it with the answer and the
      // references underneath. CSS cannot count children, so say it here.
      var trail = el('div', 'trail steps-' + Math.min(view.steps.length, 4)
        + (view.answered ? ' answered' : ''));
      view.steps.forEach(function (step) {
        trail.appendChild(trailRow(step, srcFor));
      });
      body.appendChild(trail);
    } else if (view.kind === 'quote') {
      // Quotation marks are a claim that somebody said this. A deed is our
      // own sentence, so it gets none - see `spoken` in normalize.js.
      body.appendChild(view.spoken === false
        ? el('div', 'quote narrated', view.quote)
        : el('div', 'quote', '\u201c' + view.quote + '\u201d'));
      if (view.verse) { body.appendChild(el('div', 'verse', view.verse)); }
      if (view.clue) { body.appendChild(el('div', 'clue-text', view.clue)); }
    } else if (view.kind === 'binary') {
      if (view.img) { body.appendChild(clueRow([{ img: view.img, word: null }], srcFor)); }
      if (view.prompt) { body.appendChild(el('div', 'prompt', view.prompt)); }
      var opts = el('div', 'options');
      view.options.forEach(function (o) {
        var chosen = view.answered && view.answered.answer === o;
        opts.appendChild(el('div', chosen ? 'option option-correct' : 'option', o));
      });
      body.appendChild(opts);
    } else if (view.kind === 'map') {
      // A fixed-height body, so the map holds still while the verse, clue and
      // answer arrive beneath it - see .body-map in theme.css.
      body.className = 'body body-map';
      // hideLabelAt is the answer-protection rule: the map must not print the
      // name of the place under the pin. Five of the six named peaks ARE
      // puzzles, so without this the answer was on screen from beat one. See
      // hiddenLabels in atlas.js.
      var map = BibleGames.atlas.draw(view.extent, view.lang,
        { hideLabelAt: view.at });
      var wrap = el('div', 'mapwrap');
      wrap.appendChild(map);
      body.appendChild(wrap);
      // The pin goes in the group the atlas left empty for exactly this. The
      // guard is not paranoia: host.innerHTML has already been cleared by the
      // time we get here, so a throw leaves a black rectangle on a projector
      // mid-round. A map with no pin is a lesser failure than no map at all.
      var pins = map.querySelector && map.querySelector('.pins');
      var at = BibleGames.atlas.project(view.extent, view.at[0], view.at[1]);
      var z = BibleGames.atlas.sizes(view.extent);
      if (pins) {
        // The halo pulses. It is drawn at the origin of a group TRANSLATED to
        // the pin rather than at cx/cy, so the scale in the keyframes has the
        // pin as its origin without needing transform-box: fill-box - which an
        // older church laptop may not honour, and whose fallback scales the
        // halo about the middle of the whole map, forever, on a loop.
        var anchor = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        anchor.setAttribute('class', 'pin');
        anchor.setAttribute('transform', 'translate(' + at.x + ',' + at.y + ')');
        pins.appendChild(anchor);
        ['pin-halo', 'pin-dot'].forEach(function (cls) {
          var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          c.setAttribute('cx', 0);
          c.setAttribute('cy', 0);
          // In viewBox units, from the atlas: a fraction of the map's HEIGHT, so
          // the pin is the same size on screen on both maps. The pin is the
          // question, and it has to be seen from the back of a hall. A fixed
          // radius was 13 px on a projector on the close map (portrait, so it
          // is fitted by height and drawn small) and twice that on the wide one.
          c.setAttribute('r', cls === 'pin-halo' ? z.pinHalo : z.pinDot);
          if (cls === 'pin-dot') { c.setAttribute('stroke-width', z.pinRing); }
          c.setAttribute('class', cls);
          anchor.appendChild(c);
        });
      }
      if (view.verse) { body.appendChild(el('div', 'verse', view.verse)); }
      if (view.clue) { body.appendChild(el('div', 'clue-text', view.clue)); }
      // The first letter and a slot for each of the rest.
      if (view.masked) { body.appendChild(el('div', 'masked', view.masked)); }
    } else if (view.kind === 'order') {
      if (view.prompt) { body.appendChild(el('div', 'prompt', view.prompt)); }
      if (view.correct) {
        var list = el('div', 'order-list');
        view.correct.forEach(function (row, i) {
          var line = el('div', 'order-item');
          line.appendChild(el('span', 'order-rank', String(i + 1)));
          line.appendChild(el('span', 'order-label', row.label));
          // A date is optional: an ordering can be worth showing without one.
          line.appendChild(el('span', 'order-when', row.when || ''));
          list.appendChild(line);
        });
        body.appendChild(list);
      } else {
        // The scramble. A ROW rather than a list, and with no numbers at all -
        // a numbered column reads as an answer, and this one would be wrong.
        var scramble = el('div', 'order-scramble');
        (view.items || []).forEach(function (item) {
          scramble.appendChild(el('div', 'order-chip', item));
        });
        body.appendChild(scramble);
      }
    // ---- Disappearing Verse + Sword Drill ----
    } else if (view.kind === 'fade') {
      body.appendChild(el('div', 'dv-cue', FADE_CUES[view.phase] || ''));
      var fading = el('div', 'dv-verse ' + lengthBand('dv-', fadeLength(view.words)));
      view.words.forEach(function (w, i) {
        if (i > 0) { fading.appendChild(document.createTextNode(' ')); }
        fading.appendChild(fadeWord(w));
      });
      body.appendChild(fading);
      body.appendChild(el('div', 'dv-ref', view.ref));
    } else if (view.kind === 'drill') {
      if (view.attention) {
        body.appendChild(el('div', 'sd-call', 'ATTENTION!'));
        body.appendChild(el('div', 'sd-rule', 'Bibles closed, held high'));
      } else if (view.charge) {
        body.appendChild(el('div', 'sd-call', 'CHARGE!'));
        if (view.card === 'book') {
          body.appendChild(el('div', 'sd-find', 'Find the book of'));
          body.appendChild(el('div', 'sd-target', view.book));
        } else {
          body.appendChild(el('div', 'sd-target', view.ref));
        }
        // The other language's name for it, for whoever holds the other Bible.
        if (view.alt) { body.appendChild(el('div', 'sd-alt', view.alt)); }
      } else if (view.card === 'book') {
        body.appendChild(bookPlace(view));
      } else {
        body.appendChild(el('div', 'sd-quote ' + lengthBand('sd-', String(view.quote).length),
          '\u201c' + view.quote + '\u201d'));
        body.appendChild(el('div', 'sd-ref', view.ref));
        if (view.alt) { body.appendChild(el('div', 'sd-ref-alt', view.alt)); }
        if (view.differs) {
          body.appendChild(el('div', 'sd-note', 'Your Bible may word it differently'));
        }
      }
    // ---- Name That Hymn ----
    } else if (view.kind === 'hymn' && view.listen !== undefined) {
      // Listening. What the room hears is played by boot.js; the screen says
      // how much of the phrase that was, as a row of dots - one for every note
      // of the first line, the ones just played lit. Nothing moves or blinks.
      body.className = 'body body-hymn';
      body.appendChild(el('div', 'nh-note', '\u266b'));
      body.appendChild(el('div', 'nh-label', view.heard < view.total
        ? 'The first ' + view.heard + ' notes' : 'The whole first phrase'));
      var dots = el('div', 'nh-dots');
      for (var d = 0; d < view.total; d++) {
        dots.appendChild(el('span', 'nh-dot' + (d < view.heard ? ' heard' : '')));
      }
      body.appendChild(dots);
      body.appendChild(el('div', 'nh-again', 'Name that hymn!'));
    } else if (view.kind === 'truths') {
      // ---- Two Truths and a Lie + Bible Taboo ----
      // The person, then three numbered statements. At the reveal each row
      // gains its mark and its reference, and the lie what is true instead; until then the view carries neither,
      // so there is nothing in the page to give the lie away. The lie is marked
      // in words and in colour, never by colour alone, and nothing flashes.
      body.className = 'body body-truths';
      body.appendChild(el('div', 'tt-person', view.person));
      var ttList = el('div', 'tt-list');
      view.statements.forEach(function (s) {
        var cls = 'tt-row' + (s.lie === true ? ' tt-lie' : (s.lie === false ? ' tt-true' : ''));
        var row = el('div', cls);
        row.appendChild(el('span', 'tt-number', String(s.number)));
        var main = el('div', 'tt-main');
        main.appendChild(el('div', 'tt-text', s.text));
        // The lie's correction sits between it and its reference, so the
        // reference reads as the proof of what is true, not of the lie.
        if (s.fix) { main.appendChild(el('div', 'tt-fix', s.fix)); }
        if (s.ref) { main.appendChild(el('div', 'tt-ref', s.ref)); }
        row.appendChild(main);
        if (s.lie === true) { row.appendChild(el('span', 'tt-mark tt-mark-lie', 'LIE')); }
        if (s.lie === false) { row.appendChild(el('span', 'tt-mark tt-mark-true', 'TRUE')); }
        ttList.appendChild(row);
      });
      body.appendChild(ttList);
      if (view.vote) {
        body.appendChild(el('div', 'tt-vote', 'Vote \u2014 hold up 1, 2 or 3 fingers'));
      }
    } else if (view.kind === 'taboo') {
      body.className = 'body body-taboo';
      if (view.nextDescriber) {
        body.appendChild(el('div', 'tb-next', 'NEXT DESCRIBER TO THE FRONT'));
        body.appendChild(el('div', 'tb-rule', 'Your team: backs to the screen.'));
        body.appendChild(el('div', 'tb-rule tb-rule-dim',
          'Everyone else: watch. A banned word slips out? Shout BUZZ!'));
      } else {
        body.appendChild(el('div', 'tb-category', view.category));
        if (view.word) {
          body.appendChild(el('div', 'tb-word', view.word));
          body.appendChild(el('div', 'tb-label', 'Don\u2019t say'));
          var tbBanned = el('div', 'tb-banned');
          view.banned.forEach(function (w) { tbBanned.appendChild(el('span', 'tb-ban', w)); });
          body.appendChild(tbBanned);
          body.appendChild(el('div', 'tb-rule tb-rule-dim',
            '\u2026nor the word itself, or any word from it'));
        }
      }
    // ---- Bible Jeopardy ----
    } else if (view.kind === 'jeopardy') {
      // Draws only what boot.js's merge put in the view for THIS sub-screen:
      // the grid knows values, not clues; a clue is here only once its tile is
      // open, its answer only once Space shows it. An unmerged view (the whole
      // board, for the keys) has neither grid nor tile and draws nothing.
      body.className = 'body body-bj';
      if (view.phase === 'standings') {
        body.appendChild(el('div', 'bj-title', 'Standings'));
        var standings = el('div', 'bj-standings');
        (view.standings || []).forEach(function (row) {
          var line = el('div', 'bj-standing' + (row.leader ? ' leader' : ''));
          line.appendChild(el('span', 'bj-standing-name', row.name));
          line.appendChild(el('span', 'bj-standing-score', String(row.score)));
          standings.appendChild(line);
        });
        body.appendChild(standings);
      } else if (view.grid) {
        var cats = view.grid.categories.length;
        var rows = view.grid.rows;
        var gridEl = el('div', 'bj-grid bj-cols-' + cats);
        view.grid.categories.forEach(function (name) {
          gridEl.appendChild(el('div', 'bj-cat', name));
        });
        // Row by row, so the CSS grid lays the columns out as categories.
        for (var r = 0; r < rows; r++) {
          for (var c = 0; c < cats; c++) {
            var t = view.grid.tiles[c * rows + r];
            var cell = el('div', 'bj-tile' + (t.used ? ' used' : '') + (t.cursor ? ' cursor' : ''),
              t.used ? '' : String(t.value));
            // How a click finds its tile (boot.js tileFromTarget).
            cell.setAttribute('data-bj-tile', String(t.index));
            gridEl.appendChild(cell);
          }
        }
        body.appendChild(gridEl);
        if (view.complete) { body.appendChild(el('div', 'bj-complete', 'BOARD COMPLETE')); }
      } else if (view.tile) {
        var tile = view.tile;
        body.appendChild(el('div', 'bj-head', tile.category + '  \u00b7  ' + tile.points
          + (tile.points === 1 ? ' point' : ' points')));
        if (view.phase === 'double') {
          body.appendChild(el('div', 'bj-double', 'DOUBLE!'));
          body.appendChild(el('div', 'bj-worth', 'This tile is worth twice its value'));
        } else {
          body.appendChild(el('div', 'bj-clue' + (tile.answer ? ' bj-clue-small' : ''), tile.clue));
          if (tile.answer) {
            body.appendChild(answerBlock({ answer: tile.answer, ref: tile.ref }, 'bj-answer'));
          }
          if (tile.scored) {
            body.appendChild(el('div', 'bj-scored', '+' + tile.scored.points + '  ' + tile.scored.team));
          }
        }
      }
      if (view.hint) { body.appendChild(el('div', 'bj-hint', view.hint)); }
    // ---- Emoji Stories + Zoom In ----
    } else if (view.kind === 'emoji') {
      // The emoji are the question, so they are the biggest thing on the
      // screen; the count sets the size (CSS cannot count siblings), and they
      // step down at the reveal to make room for the answer under them.
      body.className = 'body body-emoji';
      if (view.category) { body.appendChild(el('div', 'es-category', view.category)); }
      var esLine = el('div', 'es-line es-n' + Math.max(1, Math.min(view.emoji.length, 5))
        + (view.answered ? ' es-revealed' : ''));
      view.emoji.forEach(function (glyph) { esLine.appendChild(el('span', 'es-emoji', glyph)); });
      body.appendChild(esLine);
      if (view.hint) { body.appendChild(el('div', 'es-hint', view.hint)); }
    } else if (view.kind === 'zoom') {
      // One painting in a fixed frame, scaled about its focus point: at 8x the
      // room sees a detail, at 1x the whole. Scaling about a point inside the
      // picture keeps that point still and the frame always full. The same
      // <img> is carried from one draw of this picture to the next, so the
      // browser glides from the old scale to the new one instead of reloading
      // and jumping; a new picture starts at its own level, without a glide.
      body.className = 'body body-zoom';
      var last = host.ziLast;
      var same = !!(last && last.id === view.id && last.img === view.img);
      var frame = same ? last.frame : el('div', 'zi-frame');
      var pic = same ? last.pic : null;
      if (!pic) {
        pic = el('img', 'zi-img');
        pic.alt = '';
        pic.src = srcFor(view.img);
        frame.appendChild(pic);
      }
      pic.style.transformOrigin = (view.focus[0] * 100) + '% ' + (view.focus[1] * 100) + '%';
      var from = same ? last.zoom : view.zoom;
      pic.style.transform = 'scale(' + from + ')';
      // The frame sits in a box of fixed height, so nothing on the screen moves
      // while the picture loads or when the answer appears under it.
      var stageBox = el('div', 'zi-stage');
      stageBox.appendChild(frame);
      body.appendChild(stageBox);
      if (!view.answered) {
        var level = el('div', 'zi-level');
        level.appendChild(el('span', 'zi-times', view.zoom + '\u00d7'));
        // Once scored, what was GIVEN - not the worth of the level now up.
        var shown = view.awarded ? view.given : view.points;
        level.appendChild(el('span', 'zi-points', shown + (shown === 1 ? ' point' : ' points')
          + (view.awarded ? ' given' : '')));
        body.appendChild(level);
      }
      host.ziLast = { id: view.id, img: view.img, zoom: view.zoom, frame: frame, pic: pic };
      zoomTo = from === view.zoom ? null : { pic: pic, zoom: view.zoom };
    }

    // A view that wants a clock gets its number here; boot.js finds it by class
    // and counts it down.
    if (view.countdown) { body.appendChild(el('div', 'countdown', String(view.countdown))); }

    // Binary and corners already show the right answer in place, lit, so only the
    // reference is added underneath: a second, 12vmin copy of it would not fit.
    // A board is the same: its answers are the board itself.
    var inPlace = view.kind === 'binary' || view.kind === 'corners' || view.kind === 'board';
    if (view.answered && !inPlace) {
      // A list card's answer is sized in CSS off these classes; .answer itself
      // is shared by every other game and is left alone. Two sizes, because
      // two different things arrive here: a handful of NAMES, and a whole
      // PASSAGE to read along with. Psalm 23 is 595 characters and will not
      // fit at the size a dozen names want. The split is by length rather
      // than by a deck field, so a card that grows is resized by the renderer
      // instead of needing someone to remember to re-flag it.
      var answerCls = null;
      if (view.list) {
        answerCls = String(view.answered.answer).length > 200
          ? 'answer-passage' : 'answer-list';
      }
      if (view.kind === 'whisper') { answerCls = 'pd-answer'; }
      // ---- Name That Hymn ----
      if (view.kind === 'hymn') { answerCls = 'nh-answer'; }
      body.appendChild(answerBlock(view.answered, answerCls));
      // ---- Name That Hymn ----
      // The first line under the title and number, so the room can sing it.
      if (view.kind === 'hymn' && view.firstLine) {
        body.appendChild(el('div', 'nh-line', '\u201c' + view.firstLine + '\u201d'));
      }
      // Where each object came from - after the answer, because the answer is
      // what the room is waiting for and this is the bit they read afterwards.
      if (view.kind === 'trail' && view.sources && view.sources.length) {
        var sources = el('div', 'sources');
        view.sources.forEach(function (src) {
          var line = el('div', 'source');
          line.appendChild(el('span', 'source-words', src.words));
          line.appendChild(el('span', 'source-verse', src.verse));
          sources.appendChild(line);
        });
        body.appendChild(sources);
      }
    } else if (view.answered && inPlace) {
      if (view.answered.ref) { body.appendChild(el('div', 'ref', view.answered.ref)); }
    }

    host.appendChild(body);
    // ---- Emoji Stories + Zoom In ----
    // Now the picture is on the page at its old scale, read its layout once so
    // the browser has drawn that, then ask for the new scale: the CSS
    // transition carries it across.
    if (zoomTo) {
      void zoomTo.pic.offsetWidth;
      zoomTo.pic.style.transform = 'scale(' + zoomTo.zoom + ')';
    }
  }

  root.BibleGames = root.BibleGames || {};
  root.BibleGames.paint = { render: render, passingRing: passingRing };
})(typeof globalThis !== 'undefined' ? globalThis : window);
