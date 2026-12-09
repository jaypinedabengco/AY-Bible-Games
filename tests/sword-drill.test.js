'use strict';
// Sword Drill: Bibles held high, a reference on the screen, the first to find
// it reads it aloud, and then the screen shows the verse so the room can check
// the reader. Every verse is FETCHED and committed
// (tools/sword-drill-source.json), and every book card's place - its
// testament and the books either side - is read off the books list getBible
// gives (tools/bible-books.json). These tests check the deck against both,
// and check that nothing is on the screen before its moment: no reference on
// ATTENTION, no verse under CHARGE!.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

require('../core/normalize.js');
require('../core/order.js');
require('../core/views.js');
require('../core/gm.js');
require('../tools/validate.js');
const BG = globalThis.BibleGames;
const gen = require('../tools/make-sword-drill.js');
const { clean } = require('../tools/make-pass-it-down.js');

const ROOT = path.join(__dirname, '..');
const DECK_FILE = path.join(ROOT, 'games', 'sword-drill', 'deck.js');
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', f), 'utf8'));
const source = read('sword-drill-source.json');
const verses = read('sword-drill-verses.json');
const books = read('bible-books.json');
const bookCards = read('sword-drill-books.json');

function deck() {
  const g = { window: {} };
  g.window = g;
  new Function('window', fs.readFileSync(DECK_FILE, 'utf8'))(g);
  return g.DECK;
}
const en = (p) => p.variants.filter((v) => v.lang !== 'fil')[0];
const fil = (p) => p.variants.filter((v) => v.lang === 'fil')[0];
const isBook = (p) => !!p.variants[0].book;
const verseCards = () => deck().puzzles.filter((p) => !isBook(p));
const bookCardsIn = () => deck().puzzles.filter(isBook);
const drill = BG.views.byType.drill;
const normalized = () => BG.normalize.normalizeDeck(deck());
const bookNo = (ref) => verses.filter((v) => v.ref === ref)[0].book;

// ---- The fetched book list ----

test('the fetched book list is the 66 books, 39 then 27, in both languages', () => {
  assert.equal(books.books.length, 66);
  books.books.forEach((b, i) => {
    assert.equal(b.number, i + 1);
    assert.ok(b.en && b.fil, 'book ' + b.number + ' has no name');
  });
  // The testament line in make-sword-drill.js is a number; this is the check
  // that the fetched list agrees with it.
  assert.equal(gen.OLD_TESTAMENT_BOOKS, 39);
  assert.equal(books.books[38].en, 'Malachi');
  assert.equal(books.books[39].en, 'Matthew');
  assert.equal(books.books[30].en, 'Obadiah');
  assert.equal(books.books[30].fil, 'Obadias');
  assert.match(books.sources.fil, /Ang Dating Biblia \(1905\)/);
});

// ---- The deck against its sources ----

test('the committed deck is exactly what the generator produces', () => {
  assert.equal(fs.readFileSync(DECK_FILE, 'utf8'), gen.render(gen.build(), gen.HEADER));
});

test('the deck validates', () => {
  assert.deepEqual(BG.validate.validate(deck()).errors, []);
});

test('every verse card is the fetched KJV and 1905 text, under the fetched references', () => {
  const cards = verseCards();
  assert.deepEqual(cards.map((p) => p.answer), verses.map((v) => v.ref));
  assert.deepEqual(source.verses.map((s) => s.ref), verses.map((v) => v.ref));
  cards.forEach((p, i) => {
    const s = source.verses[i];
    assert.equal(en(p).quote, clean(s.en.text), p.id + ' English');
    assert.equal(en(p).verse, s.en.ref, p.id);
    assert.equal(fil(p).quote, clean(s.fil.text), p.id + ' Tagalog');
    assert.equal(fil(p).verse, s.fil.ref, p.id + ' keeps the 1905 book name');
    assert.equal(fil(p).answer, s.fil.ref, p.id);
    assert.notEqual(en(p).quote, fil(p).quote, p.id);
  });
  // A drill is one verse: the reader reads ONE out.
  verses.forEach((v) => assert.equal(v.from, v.to, v.ref + ' is more than one verse'));
});

test('every book card names its book and its place exactly as the fetched list does', () => {
  const cards = bookCardsIn();
  assert.equal(cards.length, bookCards.length);
  cards.forEach((p, i) => {
    const n = bookCards[i].book;
    const b = books.books[n - 1];
    const prev = books.books[n - 2];
    const next = books.books[n];
    assert.equal(p.answer, b.en, p.id);
    assert.equal(en(p).book, b.en, p.id);
    assert.equal(fil(p).book, b.fil, p.id + ' in the 1905 name');
    assert.equal(fil(p).answer, b.fil, p.id);
    [[en(p), 'en'], [fil(p), 'fil']].forEach(([v, lang]) => {
      assert.equal(v.bookPlace.position, n, p.id);
      assert.equal(v.bookPlace.testament, n <= 39 ? 'Old' : 'New', p.id);
      // As fetched, but for the one display rename: "Revelation of John" is
      // printed "Revelation", as every reference in the project prints it.
      const name = (b) => (b ? gen.bookName(b, lang) : null);
      assert.equal(v.bookPlace.previous, name(prev), p.id + ' ' + lang);
      assert.equal(v.bookPlace.next, name(next), p.id + ' ' + lang);
    });
  });
  // Spot-check one against the design's own example.
  const ob = cards.filter((p) => p.answer === 'Obadiah')[0];
  assert.deepEqual(en(ob).bookPlace, { testament: 'Old', position: 31, previous: 'Amos', next: 'Jonah' });
  assert.deepEqual(fil(ob).bookPlace, { testament: 'Old', position: 31, previous: 'Amos', next: 'Jonas' });
  assert.equal(gen.bookName({ en: 'Revelation of John', fil: 'Pahayag' }, 'en'), 'Revelation');
  assert.equal(gen.bookName({ en: 'Psalms', fil: 'Mga Awit' }, 'en'), 'Psalms', 'the book is Psalms');
  assert.equal(gen.bookName({ en: 'Revelation of John', fil: 'Pahayag' }, 'fil'), 'Pahayag');
  const jude = cards.filter((p) => p.answer === 'Jude')[0];
  assert.equal(en(jude).bookPlace.next, 'Revelation');
});

test('about sixty verse cards over the whole Bible, and fifteen book cards', () => {
  assert.ok(verseCards().length >= 55 && verseCards().length <= 75, String(verseCards().length));
  assert.equal(bookCardsIn().length, 15);
  const per = {};
  verses.forEach((v) => {
    const d = gen.divisionOf(v.book);
    per[d] = (per[d] || 0) + 1;
  });
  gen.DIVISIONS.forEach(([name]) => assert.ok(per[name] >= 1, 'nothing from ' + name));
  const old = verses.filter((v) => v.book <= 39).length;
  assert.ok(old >= 25 && verses.length - old >= 25, old + ' Old, ' + (verses.length - old) + ' New');
});

test('ids: verse cards sd-001 on, book cards sd-101 on, every one unique', () => {
  const ids = deck().puzzles.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  verseCards().forEach((p, i) => assert.equal(p.id, 'sd-' + String(i + 1).padStart(3, '0')));
  bookCardsIn().forEach((p, i) => assert.equal(p.id, 'sd-' + (101 + i)));
});

test('difficulty is how hard the BOOK is to find, not how famous the verse is', () => {
  // The design's own anchors.
  assert.equal(gen.bookDifficulty(19), 1, 'Psalms');
  assert.equal(gen.bookDifficulty(43), 1, 'John');
  assert.equal(gen.bookDifficulty(1), 1, 'Genesis');
  [35, 31, 57, 65].forEach((n) => assert.equal(gen.bookDifficulty(n), 3, books.books[n - 1].en));
  for (let n = 28; n <= 39; n += 1) {
    assert.equal(gen.bookDifficulty(n), 3, books.books[n - 1].en + ' is a minor prophet');
  }
  [6, 9, 18, 27, 48, 58, 59].forEach((n) => assert.equal(gen.bookDifficulty(n), 2, books.books[n - 1].en));
  const seen = { 1: 0, 2: 0, 3: 0 };
  verseCards().forEach((p) => {
    const want = gen.bookDifficulty(bookNo(p.answer));
    assert.equal(p.difficulty, want, p.id + ' ' + p.answer);
    p.variants.forEach((v) => assert.equal(v.difficulty, want, p.id));
    seen[want]++;
  });
  bookCardsIn().forEach((p) => {
    assert.equal(p.difficulty, gen.bookDifficulty(en(p).bookPlace.position), p.id);
  });
  [1, 2, 3].forEach((d) => assert.ok(seen[d] >= 10, 'only ' + seen[d] + ' verse cards of difficulty ' + d));
});

test('the deck is bilingual, allows teams, remembers what was asked and names its Bibles', () => {
  const d = deck();
  assert.deepEqual(d.languages, ['en', 'fil']);
  assert.equal('teams' in d, false, 'teams allowed: the driver presses the first finder\'s team');
  assert.equal('remembers' in d, false, 'remembers what has been asked, the default');
  assert.equal(d.idPrefix, 'sd');
  assert.ok(d.sessionSize >= 5 && d.sessionSize <= verseCards().length);
  assert.match(d.versions.en, /King James/);
  assert.match(d.versions.fil, /Ang Dating Biblia \(1905\)/);
  assert.match(d.credits.en, /public domain/);
  assert.match(d.credits.fil, /public domain/);
});

test('every verse card is a whole sentence, so the reader never stops on a comma', () => {
  verseCards().forEach((p) => {
    assert.match(en(p).quote, /[.?!][\u2019\u201d'")]*$/, p.id + ' ' + p.answer + ' ends mid-sentence');
  });
});

// ---- The three screens ----

test('ATTENTION shows nothing to look up; CHARGE! shows the reference and a 30 second clock', () => {
  let checked = 0;
  normalized().puzzles.forEach((p) => p.variants.forEach((v) => {
    assert.equal(drill.stages(v, p), 2, p.id);
    const att = drill.view(p, v, 0);
    assert.equal(att.attention, true, p.id);
    const shown = JSON.stringify(att);
    [v.verse, v.book, v.quote && v.quote.slice(0, 20)].filter(Boolean).forEach((secret) => {
      assert.ok(shown.indexOf(secret) === -1, p.id + ' shows ' + secret + ' before CHARGE!');
    });
    assert.equal(att.countdown, undefined, p.id);

    const charge = drill.view(p, v, 1);
    assert.equal(charge.charge, true, p.id);
    assert.equal(charge.countdown, 30, p.id);
    assert.equal(charge.advanceAtZero, undefined, p.id + ' the driver waits for the reader');
    if (v.book) {
      assert.equal(charge.book, v.book, p.id);
      assert.equal(charge.place, undefined, p.id + ' the place gives the book away');
    } else {
      assert.equal(charge.ref, v.verse, p.id);
      assert.ok(JSON.stringify(charge).indexOf(v.quote.slice(0, 20)) === -1, p.id + ' verse under CHARGE!');
    }
    checked += 1;
  }));
  assert.equal(checked, deck().puzzles.length * 2);
});

test('the last screen: the verse with its reference and a note, or the book\'s place', () => {
  normalized().puzzles.forEach((p) => p.variants.forEach((v) => {
    const end = drill.view(p, v, 2);
    assert.equal(end.countdown, undefined, p.id);
    assert.equal(end.answered, null, p.id);
    if (v.book) {
      assert.equal(end.card, 'book');
      assert.equal(end.book, v.book);
      assert.equal(end.place.testament, v.bookPlace.testament + ' Testament');
      assert.equal(end.place.position, 'book ' + v.bookPlace.position + ' of 66');
      assert.equal(end.place.previous, v.bookPlace.previous);
      assert.equal(end.place.next, v.bookPlace.next);
      assert.equal(end.quote, undefined);
    } else {
      assert.equal(end.card, 'verse');
      assert.equal(end.quote, v.quote, p.id);
      assert.equal(end.ref, v.verse, p.id);
      assert.equal(end.differs, true, p.id + ' your Bible may word it differently');
    }
  }));
});

test('no screen moves by itself or plays music', () => {
  normalized().puzzles.forEach((p) => p.variants.forEach((v) => {
    for (let s = 0; s <= 2; s += 1) {
      const view = drill.view(p, v, s);
      assert.equal(view.autoAdvance, undefined, p.id + ' stage ' + s);
      assert.equal(view.advanceAtZero, undefined, p.id + ' stage ' + s);
    }
  }));
});

test('the badge names the language, and a Tagalog card asks in the 1905 book name', () => {
  const p = normalized().puzzles.filter((x) => x.answer === 'John 3:16')[0];
  assert.equal(drill.view(p, p.variants[0], 1).badge, 'English');
  const t = drill.view(p, p.variants[1], 1);
  assert.equal(t.badge, 'Tagalog');
  assert.equal(t.ref, 'Juan 3:16');
});

test('every card also names its book in the other language, from CHARGE! on, never before', () => {
  let alts = 0;
  normalized().puzzles.forEach((p) => p.variants.forEach((v) => {
    const other = p.variants.filter((o) => (o.lang || 'en') !== (v.lang || 'en'))[0];
    const mine = v.book || v.verse;
    const theirs = other.book || other.verse;
    const want = theirs !== mine ? theirs : null;
    const att = JSON.stringify(drill.view(p, v, 0));
    assert.ok(att.indexOf(theirs) === -1, p.id + ' names the book on ATTENTION');
    assert.equal(drill.view(p, v, 1).alt, want, p.id + ' ' + (v.lang || 'en') + ' CHARGE!');
    assert.equal(drill.view(p, v, 2).alt, want, p.id + ' ' + (v.lang || 'en') + ' reveal');
    if (want) { alts += 1; }
  }));
  assert.ok(alts > 100, 'only ' + alts + ' cards show a second name');
});

test('a Tagalog CHARGE! names both Bibles\' books; a name that is the same is not repeated', () => {
  const find = (ref) => normalized().puzzles.filter((x) => x.answer === ref)[0];
  const eccl = find('Ecclesiastes 9:10');
  const t = drill.view(eccl, eccl.variants[1], 1);
  assert.equal(t.ref, 'Mangangaral 9:10');
  assert.equal(t.alt, 'Ecclesiastes 9:10');
  assert.equal(drill.view(eccl, eccl.variants[0], 1).alt, 'Mangangaral 9:10', 'and the other way round');
  const dan = find('Daniel 12:3');
  assert.equal(drill.view(dan, dan.variants[1], 1).alt, null, 'Daniel 12:3 is Daniel 12:3');
  const gal = find('Galatians');
  const charge = drill.view(gal, gal.variants[1], 1);
  assert.equal(charge.book, 'Mga Taga-Galacia');
  assert.equal(charge.alt, 'Galatians');
  const shelf = drill.view(gal, gal.variants[1], 2).place;
  assert.equal(shelf.previous, '2 Mga Corinto');
  assert.equal(shelf.previousAlt, '2 Corinthians');
  assert.equal(shelf.next, 'Mga Efeso');
  assert.equal(shelf.nextAlt, 'Ephesians');
  const ob = find('Obadiah');
  const obShelf = drill.view(ob, ob.variants[1], 2).place;
  assert.equal(obShelf.previousAlt, null, 'Amos is Amos in both');
  assert.equal(obShelf.nextAlt, 'Jonah');
});

// ---- Painting ----

function fakeDom() {
  const make = () => ({
    className: '', textContent: '', children: [], style: {},
    appendChild(c) { this.children.push(c); return c; },
    set innerHTML(v) { this.children = []; this.textContent = ''; },
  });
  globalThis.document = {
    createElement: make, createElementNS: make,
    createTextNode: (t) => ({ className: '', textContent: t, children: [], style: {} }),
  };
  return make();
}
const flat = (n) => [n].concat(...n.children.map(flat));
function painted(view) {
  require('../core/paint.js');
  const host = fakeDom();
  BG.paint.render(host, view, null, { position: 1, total: 10, round: 1, stage: 0, stages: 2 });
  delete globalThis.document;
  return flat(host);
}
const textOf = (nodes) => nodes.map((n) => n.textContent).join('|');

test('painted: ATTENTION, then CHARGE! with the reference and its clock, then the verse', () => {
  const p = normalized().puzzles.filter((x) => x.answer === 'John 3:16')[0];
  const v = p.variants[0];
  const att = textOf(painted(drill.view(p, v, 0)));
  assert.ok(att.includes('ATTENTION!') && att.includes('Bibles closed, held high'));
  assert.ok(!att.includes('John 3:16'));
  const charge = painted(drill.view(p, v, 1));
  assert.ok(textOf(charge).includes('CHARGE!'));
  assert.ok(textOf(charge).includes('John 3:16'));
  assert.equal(charge.filter((n) => n.className === 'countdown')[0].textContent, '30');
  assert.ok(!textOf(charge).includes('loved the world'));
  const end = textOf(painted(drill.view(p, v, 2)));
  assert.ok(end.includes('For God so loved the world'));
  assert.ok(end.includes('Your Bible may word it differently'));
});

test('painted: a book card asks for the book, then shows it between its neighbours', () => {
  const p = normalized().puzzles.filter((x) => x.answer === 'Obadiah')[0];
  const charge = textOf(painted(drill.view(p, p.variants[0], 1)));
  assert.ok(charge.includes('Find the book of') && charge.includes('Obadiah'));
  assert.ok(!charge.includes('Amos') && !charge.includes('Jonah'));
  const end = painted(drill.view(p, p.variants[0], 2));
  const order = end.map((n) => n.textContent).filter((t) => ['Amos', 'Obadiah', 'Jonah'].indexOf(t) !== -1);
  assert.deepEqual(order, ['Amos', 'Obadiah', 'Jonah']);
  assert.ok(textOf(end).includes('Old Testament'));
  assert.ok(textOf(end).includes('book 31 of 66'));
});

test('painted: a Tagalog card shows the English name under CHARGE!, the reveal and the shelf', () => {
  const find = (ref) => normalized().puzzles.filter((x) => x.answer === ref)[0];
  const eccl = find('Ecclesiastes 9:10');
  const charge = painted(drill.view(eccl, eccl.variants[1], 1));
  assert.equal(charge.filter((n) => n.className === 'sd-target')[0].textContent, 'Mangangaral 9:10');
  assert.equal(charge.filter((n) => n.className === 'sd-alt')[0].textContent, 'Ecclesiastes 9:10');
  const end = painted(drill.view(eccl, eccl.variants[1], 2));
  assert.equal(end.filter((n) => n.className === 'sd-ref-alt')[0].textContent, 'Ecclesiastes 9:10');
  const gal = find('Galatians');
  const shelf = textOf(painted(drill.view(gal, gal.variants[1], 2)));
  ['2 Mga Corinto', '2 Corinthians', 'Mga Taga-Galacia', 'Galatians', 'Mga Efeso', 'Ephesians']
    .forEach((name) => assert.ok(shelf.includes(name), name));
  const dan = find('Daniel 12:3');
  assert.equal(painted(drill.view(dan, dan.variants[1], 1)).filter((n) => n.className === 'sd-alt').length, 0);
});

test('painted: a book card with no place shows the book instead of throwing', () => {
  const p = BG.normalize.normalizePuzzle({ id: 'sd-999', answer: 'Obadiah',
    variants: [{ type: 'drill', book: 'Obadiah' }] });
  let nodes;
  assert.doesNotThrow(() => { nodes = painted(drill.view(p, p.variants[0], 2)); });
  assert.ok(textOf(nodes).includes('Obadiah'));
});

// ---- The engine pieces this game added ----

test('book and bookPlace survive both the variants path and the bare path', () => {
  const place = { testament: 'Old', position: 31, previous: 'Amos', next: 'Jonah' };
  const v = BG.normalize.normalizePuzzle({ id: 'x', answer: 'Obadiah',
    variants: [{ type: 'drill', book: 'Obadiah', bookPlace: place }] }).variants[0];
  assert.equal(v.book, 'Obadiah');
  assert.deepEqual(v.bookPlace, place);
  const b = BG.normalize.normalizePuzzle({ id: 'x', answer: 'Obadiah', type: 'drill',
    book: 'Obadiah', bookPlace: place }).variants[0];
  assert.equal(b.book, 'Obadiah');
  assert.deepEqual(b.bookPlace, place);
  const none = BG.normalize.normalizePuzzle({ id: 'x', answer: 'A' }).variants[0];
  assert.equal(none.book, null);
  assert.equal(none.bookPlace, null);
});

test('the validator knows both new types and what each card needs', () => {
  const errs = (variants) => BG.validate.validate({ puzzles: [{ id: 'x-01', answer: 'Q', variants }] }).errors;
  const place = { testament: 'Old', position: 31, previous: 'Amos', next: 'Jonah' };
  const verse = 'Rejoice in the Lord alway: and again I say, Rejoice.';
  assert.deepEqual(errs([{ type: 'fade', quote: verse, verse: 'Philippians 4:4' }]), []);
  // Four screens hide a quarter to all of the words: fewer than four words, and
  // two of them are the same screen; punctuation alone hides nothing at all.
  assert.deepEqual(errs([{ type: 'fade', quote: 'Love one another \u2014 always.', verse: 'X 1:1' }]), []);
  assert.equal(errs([{ type: 'fade', quote: 'Jesus wept.', verse: 'John 11:35' }]).length, 1);
  assert.equal(errs([{ type: 'fade', quote: 'One two three \u2014 ;', verse: 'X 1:1' }]).length, 1);
  assert.equal(errs([{ type: 'fade', quote: '\u2014 ... ; :', verse: 'X 1:1' }]).length, 1);
  assert.deepEqual(errs([{ type: 'drill', quote: 'Jesus wept.', verse: 'John 11:35' }]), []);
  assert.deepEqual(errs([{ type: 'drill', book: 'Obadiah', bookPlace: place }]), []);
  assert.equal(errs([{ type: 'fade', verse: 'John 11:35' }]).length, 1);
  assert.equal(errs([{ type: 'fade', quote: verse }]).length, 1);
  assert.equal(errs([{ type: 'drill', verse: 'John 11:35' }]).length, 1, 'a verse card with no text');
  assert.equal(errs([{ type: 'drill', quote: 'Jesus wept.' }]).length, 1, 'no reference and no book');
  assert.equal(errs([{ type: 'drill', book: 'Obadiah' }]).length, 1, 'a book with no place');
  assert.equal(errs([{ type: 'drill', book: 'Obadiah', bookPlace: place, verse: 'Obadiah 1:1' }]).length, 1);
  assert.equal(errs([{ type: 'drill', book: 'Obadiah',
    bookPlace: Object.assign({}, place, { testament: 'Middle' }) }]).length, 1);
  assert.equal(errs([{ type: 'drill', book: 'Obadiah',
    bookPlace: Object.assign({}, place, { position: 67 }) }]).length, 1);
  assert.equal(errs([{ type: 'drill', book: 'Obadiah',
    bookPlace: { testament: 'Old', position: 31 } }]).length, 1);
  // The testament has to agree with the position: 39 is Malachi, 40 Matthew.
  assert.equal(errs([{ type: 'drill', book: 'Obadiah',
    bookPlace: Object.assign({}, place, { testament: 'New' }) }]).length, 1);
  assert.equal(errs([{ type: 'drill', book: 'Matthew',
    bookPlace: { testament: 'Old', position: 40, previous: 'Malachi', next: 'Mark' } }]).length, 1);
  assert.deepEqual(errs([{ type: 'drill', book: 'Malachi',
    bookPlace: { testament: 'Old', position: 39, previous: 'Zechariah', next: 'Matthew' } }]), []);
  assert.deepEqual(errs([{ type: 'drill', book: 'Matthew',
    bookPlace: { testament: 'New', position: 40, previous: 'Malachi', next: 'Mark' } }]), []);
});

// ---- Registration and the Game Master page ----

test('on the front page under Into the Word', () => {
  globalThis.window = globalThis;
  require(path.join(ROOT, 'games.js'));
  const game = globalThis.GAMES.filter((g) => g.href === 'games/sword-drill/index.html')[0];
  assert.ok(game, 'not on the front page');
  assert.equal(game.group, 'word');
  assert.equal(game.status, 'ready');
  assert.match(game.meta, new RegExp('^' + deck().puzzles.length + ' cards'));
});

test('the Game Master sees the reference and the verse, or the book and its place', () => {
  const rows = BG.gm.rows(deck());
  assert.equal(rows.length, deck().puzzles.length);
  const john = rows.filter((r) => r.answer === 'John 3:16')[0];
  assert.equal(john.names.fil, 'Juan 3:16');
  assert.equal(john.workings.length, 2);
  assert.match(john.workings[0], /^For God so loved the world/);
  assert.match(john.workings[1], /^Sapagka't gayon na lamang/);
  const ob = rows.filter((r) => r.answer === 'Obadiah')[0];
  assert.equal(ob.names.fil, 'Obadias');
  assert.equal(ob.workings[0], 'Obadiah: Old Testament · after Amos, before Jonah · book 31 of 66');
  assert.equal(ob.workings[1], 'Obadias: Old Testament · after Amos, before Jonas · book 31 of 66');
});
