/*
 * Build games/sword-drill/deck.js from the fetched verses and the fetched list
 * of the Bible's books.
 *
 *   node tools/make-sword-drill.js
 *
 * GENERATED, as Pass It Down is. Three committed inputs, none typed:
 *   tools/sword-drill-source.json  the verse text, KJV and 1905 Tagalog, from
 *                                  `node tools/fetch-verses.js sword-drill`
 *   tools/sword-drill-verses.json  which verses, with each one's book number
 *   tools/bible-books.json         the 66 books in order, both languages, from
 *                                  `node tools/fetch-verses.js books`
 * and one chosen list, tools/sword-drill-books.json: the books asked for on a
 * book card, each by name and number.
 *
 * Two kinds of card. A VERSE card (sd-001 on) is a reference to find and the
 * text to check the reader against. A BOOK card (sd-101 on) is a book to open
 * to anywhere, for younger or newer readers, and ends with where that book
 * sits: its testament, the books either side, its number of 66 - all read off
 * the fetched book list, never typed.
 *
 * DIFFICULTY is how hard the BOOK is to find, not how famous the verse is.
 * Rule 2 of docs/future-games.md: difficulty measures how fast the room gets
 * there, and in a sword drill that is the thumbing through. See BOOK_DIFFICULTY.
 *
 * Deterministic: same input, same deck, same ids. An id is printed on the
 * projector, so a rebuild must not renumber anything that did not change.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { clean } = require('./make-pass-it-down.js');

const ROOT = path.join(__dirname, '..');
const TOOLS = path.join(ROOT, 'tools');
const SOURCE = path.join(TOOLS, 'sword-drill-source.json');
const VERSES = path.join(TOOLS, 'sword-drill-verses.json');
const BOOKS = path.join(TOOLS, 'bible-books.json');
const BOOK_CARDS = path.join(TOOLS, 'sword-drill-books.json');
const TARGET = path.join(ROOT, 'games', 'sword-drill', 'deck.js');

// The Old Testament is books 1 to 39 of the 66; the test checks that the
// fetched list agrees (39 is Malachi, 40 is Matthew).
const OLD_TESTAMENT_BOOKS = 39;

// The one display rename, English only, as Pass It Down's fetch makes it for
// references. "Psalms" stays "Psalms": it is the BOOK's name, and only a
// reference to one psalm says "Psalm".
const ENGLISH_BOOK_NAMES = { 'Revelation of John': 'Revelation' };

// How hard each book is to FIND with a closed Bible in your hands - this
// game's own judgement, by book number, not a fact about the Bible.
//   1  big, or a landmark everyone knows: the first two books, Psalms and
//      Proverbs in the middle, Isaiah, the four Gospels, Acts, Romans, the last
//   3  small and buried: Lamentations, the twelve minor prophets, and the short
//      letters at the back - 2 Thessalonians, Titus, Philemon, 2 and 3 John, Jude
//   2  everything else
const EASY = [1, 2, 19, 20, 23, 40, 41, 42, 43, 44, 45, 66];
const HARD = [25, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 53, 56, 57, 63, 64, 65];

function bookDifficulty(number) {
  if (EASY.indexOf(number) !== -1) { return 1; }
  if (HARD.indexOf(number) !== -1) { return 3; }
  return 2;
}

// The usual grouping of the 66, used only by the test that the verse cards are
// spread over the whole Bible.
const DIVISIONS = [
  ['Law', 1, 5], ['History', 6, 17], ['Poetry', 18, 22],
  ['Major Prophets', 23, 27], ['Minor Prophets', 28, 39],
  ['Gospels', 40, 43], ['Acts', 44, 44], ["Paul's letters", 45, 58],
  ['General letters', 59, 65], ['Revelation', 66, 66],
];

function divisionOf(number) {
  const d = DIVISIONS.filter((x) => number >= x[1] && number <= x[2])[0];
  return d ? d[0] : null;
}

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }

function bookName(book, lang) {
  return lang === 'fil' ? book.fil : (ENGLISH_BOOK_NAMES[book.en] || book.en);
}

// Where a book sits, in one language: { testament, position, previous, next }.
function placeOf(books, number, lang) {
  const at = (n) => books.filter((b) => b.number === n)[0];
  const prev = at(number - 1);
  const next = at(number + 1);
  return {
    testament: number <= OLD_TESTAMENT_BOOKS ? 'Old' : 'New',
    position: number,
    previous: prev ? bookName(prev, lang) : null,
    next: next ? bookName(next, lang) : null,
  };
}

function pad3(n) { return ('00' + n).slice(-3); }

function build() {
  const src = readJson(SOURCE);
  const chosen = readJson(VERSES);
  const books = readJson(BOOKS).books;
  const cards = readJson(BOOK_CARDS);

  const verseCards = src.verses.map((v, i) => {
    const entry = chosen[i];
    if (!entry || entry.ref !== v.ref) {
      throw new Error('sword-drill-source.json and sword-drill-verses.json disagree at '
        + (i + 1) + ': ' + v.ref);
    }
    const difficulty = bookDifficulty(entry.book);
    return {
      id: 'sd-' + pad3(i + 1),
      answer: v.en.ref,
      difficulty: difficulty,
      variants: [
        { type: 'drill', difficulty: difficulty, verse: v.en.ref, quote: clean(v.en.text) },
        { type: 'drill', lang: 'fil', answer: v.fil.ref, difficulty: difficulty,
          verse: v.fil.ref, quote: clean(v.fil.text) },
      ],
    };
  });

  const bookCards = cards.map((c, i) => {
    const book = books.filter((b) => b.number === c.book)[0];
    if (!book || bookName(book, 'en') !== c.name) {
      throw new Error('book card ' + c.name + ' is not book ' + c.book + ' in bible-books.json');
    }
    const difficulty = bookDifficulty(c.book);
    return {
      id: 'sd-' + pad3(101 + i),
      answer: c.name,
      difficulty: difficulty,
      variants: [
        { type: 'drill', difficulty: difficulty, book: c.name,
          bookPlace: placeOf(books, c.book, 'en') },
        { type: 'drill', lang: 'fil', answer: bookName(book, 'fil'), difficulty: difficulty,
          book: bookName(book, 'fil'), bookPlace: placeOf(books, c.book, 'fil') },
      ],
    };
  });

  return verseCards.concat(bookCards);
}

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function str(s) { return s === null ? 'null' : "'" + esc(s) + "'"; }

function render(puzzles, header) {
  const lines = [];
  lines.push(header);
  lines.push('window.DECK = {');
  lines.push("  id: 'sword-drill',");
  lines.push("  title: 'Sword Drill',");
  lines.push("  idPrefix: 'sd',   // shown on the projector, so it must never hint the answer");
  lines.push('  shuffle: true,');
  lines.push('  sessionSize: 10,');
  lines.push("  languages: ['en', 'fil'],");
  lines.push('  howToPlay: [');
  lines.push("    'Everyone holds a closed Bible up high. No peeking, no thumbs in the pages.',");
  lines.push("    'CHARGE! shows a verse or a book. The first to find it stands and reads it out.',");
  lines.push("    'Then the screen shows the verse, so the room can check. With teams, press the reader\\'s team.',");
  lines.push('  ],');
  lines.push('  versions: {');
  lines.push("    en: 'King James Version',");
  lines.push("    fil: 'Ang Dating Biblia (1905)',");
  lines.push('  },');
  lines.push('  credits: {');
  lines.push("    en: 'Scripture taken from the King James Version \\u2014 public domain.',");
  lines.push("    fil: 'Ang Dating Biblia (1905) \\u2014 public domain.',");
  lines.push('  },');
  lines.push('  puzzles: [');
  puzzles.forEach((p) => {
    lines.push('    {');
    lines.push("      id: '" + p.id + "', answer: '" + esc(p.answer) + "', difficulty: " + p.difficulty + ',');
    lines.push('      variants: [');
    p.variants.forEach((v) => {
      lines.push("        { type: 'drill', " + (v.lang ? "lang: '" + v.lang + "', answer: '" + esc(v.answer) + "', " : '')
        + 'difficulty: ' + v.difficulty + ',');
      if (v.book) {
        const bp = v.bookPlace;
        lines.push("          book: '" + esc(v.book) + "',");
        lines.push("          bookPlace: { testament: '" + bp.testament + "', position: " + bp.position
          + ', previous: ' + str(bp.previous) + ', next: ' + str(bp.next) + ' } },');
      } else {
        lines.push("          verse: '" + esc(v.verse) + "',");
        lines.push("          quote: '" + esc(v.quote) + "' },");
      }
    });
    lines.push('      ],');
    lines.push('    },');
  });
  lines.push('  ],');
  lines.push('};');
  return lines.join('\n') + '\n';
}

const HEADER = `/*
 * Sword Drill - the deck.
 *
 * GENERATED. Do not edit by hand: run
 *
 *     node tools/make-sword-drill.js
 *
 * after changing tools/sword-drill-verses.json or tools/sword-drill-books.json,
 * or re-running tools/fetch-verses.js. Every verse below was fetched from the
 * KJV and from Ang Dating Biblia (1905), both public domain, and every book's
 * place was read off the books list getBible gives for each; none was typed.
 * A test compares the deck against those files.
 *
 * THE GAME. The old Pathfinder drill. Everyone holds a closed Bible up high.
 * ATTENTION; then CHARGE!, with a reference big on the screen and thirty
 * seconds on the clock; the first to find it stands and reads it aloud; then
 * the verse, so the room can check the reader (their Bible may word it
 * differently). A book card asks for a book instead, and ends with where it
 * sits. With teams on, the driver presses the first finder's team.
 *
 * DIFFICULTY is how hard the BOOK is to find - Psalms 1, Habakkuk 3 - not how
 * famous the verse is. Verse cards are sd-001 on; book cards are sd-101 on.
 */`;

if (require.main === module) {
  const puzzles = build();
  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, render(puzzles, HEADER));
  const by = { 1: 0, 2: 0, 3: 0 };
  puzzles.forEach((p) => { by[p.difficulty]++; });
  const books = puzzles.filter((p) => p.variants[0].book).length;
  console.log('wrote ' + puzzles.length + ' cards (' + (puzzles.length - books) + ' verses, '
    + books + ' books) to ' + path.relative(ROOT, TARGET)
    + '  (easy ' + by[1] + ', medium ' + by[2] + ', hard ' + by[3] + ')');
}

module.exports = { build, render, bookDifficulty, divisionOf, placeOf, bookName,
                   DIVISIONS, OLD_TESTAMENT_BOOKS, HEADER };
