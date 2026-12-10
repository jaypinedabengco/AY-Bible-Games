'use strict';
// Bible Jeopardy's content. Every tile is a Bible fact a room can check, so
// none of it is recalled: each tile in tools/bible-jeopardy-boards.json names
// the verses that prove it, tools/bible-jeopardy-source.json is those verses as
// FETCHED, and these tests hold the deck to them - the needles, every form of
// every answer, every quoted line, every number as the KJV writes it - and to
// the repo files a fact was taken from. (The board's keys, awards and screens
// are tested in bible-jeopardy-engine.test.js.)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

require('../core/normalize.js');
require('../core/order.js');
require('../core/views.js');
require('../tools/validate.js');
require('../core/gm.js');
const BG = globalThis.BibleGames;
const { build, render, HEADER } = require('../tools/make-bible-jeopardy.js');

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const json = (...p) => JSON.parse(read(...p));
const DECK_FILE = path.join(ROOT, 'games', 'bible-jeopardy', 'deck.js');
const doc = json('tools', 'bible-jeopardy-boards.json');
const source = json('tools', 'bible-jeopardy-source.json');

function loadDeck(file) {
  const g = {};
  new Function('window', fs.readFileSync(file, 'utf8'))(g);
  return g.DECK;
}
const deck = () => loadDeck(DECK_FILE);

// Every tile of the boards file, with where it sits.
function tiles() {
  const out = [];
  doc.boards.forEach((b, bi) => b.categories.forEach((c, ci) => c.tiles.forEach((t) => {
    out.push(Object.assign({ where: 'board ' + (bi + 1) + ' ' + c.name + ' ' + t.value,
                             board: bi, category: c.name, ci: ci }, t));
  })));
  return out;
}

const key = (t, b, c, v) => (t || 'kjv') + ':' + b + ':' + c + ':' + v;
const verses = {};
source.verses.forEach((s) => { verses[key(s.t, s.b, s.c, s.v)] = s; });
const textOf = (p) => verses[key(p.t, p.b, p.c, p.v)] && verses[key(p.t, p.b, p.c, p.v)].text;

// For comparing words, not typography: case, curly or straight apostrophes,
// and a hyphen or dash inside a name (Beth–el, Abed-nego) do not matter.
function fold(s) {
  return String(s).toLowerCase().replace(/[‘’]/g, "'")
    .replace(/(\w)[‐-—-](\w)/g, '$1$2')
    .replace(/[¶\[\]]/g, '').replace(/\s+/g, ' ').trim();
}
function hasWord(text, word) {
  const t = ' ' + fold(text).replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const w = fold(word).replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
  return t.indexOf(' ' + w + ' ') !== -1;
}
// "Melita (Malta)" -> ["Melita", "Malta"]; "The Jordan" -> ["Jordan"].
function forms(answer) {
  return answer.split(/[()]/).map((s) => s.trim()).filter(Boolean)
    .map((s) => s.replace(/^(the|a|an)\s+/i, ''));
}
const numeric = (a) => /^[\d,]+$/.test(a);

// A number as the KJV writes it: "nine hundred sixty and nine",
// "an hundred and forty and four thousand", "thirty and eight".
const WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, threescore: 60, fourscore: 80 };
function kjvNumber(words) {
  let total = 0;
  let current = 0;
  words.toLowerCase().split(/\s+/).forEach((w) => {
    if (w === 'and') { return; }
    if (w === 'hundred') { current = (current || 1) * 100; return; }
    if (w === 'thousand') { total = (total + (current || 1)) * 1000; current = 0; return; }
    if (!(w in WORDS)) { throw new Error('not a number word: ' + w); }
    current += WORDS[w];
  });
  return total + current;
}

// "Psalm 119:105" -> { book: 'Psalms', c: 119, v: 105 } as getBible names the book.
const BOOK_NAMES = { Psalm: 'Psalms', Revelation: 'Revelation of John' };
function firstVerse(ref) {
  const m = /^((?:\d )?[A-Za-z ]+?) (\d+)(?::(\d+))?/.exec(ref);
  const book = BOOK_NAMES[m[1]] || m[1];
  return m[3] ? { book, c: +m[2], v: +m[3] } : { book, c: 1, v: +m[2] };   // "3 John 2"
}
// Every verse a ref names: "Acts 17:10-11", "Acts 16:12, 26", "Exodus 4:14-16; 4:30".
// A range across chapters is not expanded (its length is not known here).
function refVerses(ref) {
  const m = /^((?:\d )?[A-Za-z ]+?) (.+)$/.exec(ref);
  const book = BOOK_NAMES[m[1]] || m[1];
  const out = [];
  let c = null;
  m[2].split(/[;,]\s*/).forEach((part) => {
    const [from, to] = part.split('-');
    let v;
    if (from.indexOf(':') !== -1) { [c, v] = from.split(':').map(Number); } else { v = Number(from); }
    if (to && to.indexOf(':') !== -1) { throw new Error('a range across chapters: ' + ref); }
    for (let x = v; x <= (to ? Number(to) : v); x += 1) { out.push({ book, c, v: x }); }
  });
  return out;
}

test('the committed deck is exactly what the generator produces', () => {
  assert.equal(fs.readFileSync(DECK_FILE, 'utf8'), render(build(), HEADER));
});

test('the deck validates, six boards of five categories, one board a round, teams required, English', () => {
  const d = deck();
  assert.deepEqual(BG.validate.validate(d).errors, []);
  assert.equal(d.puzzles.length, 6);
  assert.equal(d.sessionSize, 1);
  assert.equal(d.teams, 'required');
  assert.deepEqual(d.languages, ['en']);
  d.puzzles.forEach((p, i) => {
    assert.equal(p.id, 'bj-0' + (i + 1));
    assert.equal(p.type, 'jeopardy');
    assert.equal(p.categories.length, 5, p.id);
    p.categories.forEach((c) => assert.deepEqual(c.tiles.map((t) => t.value), [1, 2, 3, 4, 5]));
  });
});

test('the fetched source holds exactly the verses the tiles cite, each with its URL and text', () => {
  const cited = {};
  tiles().forEach((t) => t.proofs.forEach((p) => { cited[key(p.t, p.b, p.c, p.v)] = true; }));
  const fetched = source.verses.map((s) => key(s.t, s.b, s.c, s.v));
  assert.deepEqual(fetched.slice().sort(), Object.keys(cited).sort());
  assert.equal(new Set(fetched).size, fetched.length, 'a verse fetched twice');
  source.verses.forEach((s) => {
    assert.equal(s.url, 'https://api.getbible.net/v2/' + s.t + '/' + s.b + '/' + s.c + '.json');
    assert.ok(typeof s.text === 'string' && s.text.trim(), s.url + ' ' + s.v + ' is empty');
    assert.ok(['kjv', 'web'].indexOf(s.t) !== -1, s.t);
  });
});

test('every needle is in the verse it was fetched from, word for word', () => {
  tiles().forEach((t) => {
    assert.ok(t.proofs.length, t.where + ' has no proof');
    t.proofs.forEach((p) => {
      const text = textOf(p);
      assert.ok(text, t.where + ': ' + key(p.t, p.b, p.c, p.v) + ' was not fetched');
      assert.ok(p.needles.length, t.where + ' has a proof with no needles');
      p.needles.forEach((n) => assert.ok(text.indexOf(n) !== -1,
        t.where + ': "' + n + '" is not in ' + key(p.t, p.b, p.c, p.v) + ': ' + text));
    });
  });
});

test('every tile cites, as a KJV proof, the first verse of its own reference', () => {
  tiles().forEach((t) => {
    const f = firstVerse(t.ref);
    const hit = t.proofs.some((p) => !p.t && p.c === f.c && p.v === f.v
      && verses[key(p.t, p.b, p.c, p.v)].book === f.book);
    assert.ok(hit, t.where + ': no KJV proof at ' + t.ref);
  });
});

test('every form of every answer is in the tile\'s own needles, as a whole word', () => {
  // In a NEEDLE, not just somewhere in the verse: a needle is the words chosen
  // to prove the clue, so a wrong name that merely appears in a proof verse
  // (Israel in 1 Kings 6:1, for Solomon) does not pass.
  tiles().filter((t) => !numeric(t.answer)).forEach((t) => {
    const needles = [];
    t.proofs.forEach((p) => p.needles.forEach((n) => needles.push(n)));
    forms(t.answer).forEach((f) => assert.ok(needles.some((x) => hasWord(x, f)),
      t.where + ': "' + f + '" is in none of its needles'));
  });
});

test('a ref read the way a youth would read it: every verse a ref names is one of the tile\'s KJV proofs', () => {
  assert.deepEqual(refVerses('Acts 16:12, 26').map((r) => r.v), [12, 26]);
  assert.deepEqual(refVerses('Exodus 4:14-16; 4:30').map((r) => r.c + ':' + r.v), ['4:14', '4:15', '4:16', '4:30']);
  tiles().filter((t) => t.refNote).forEach((t) => {
    refVerses(t.ref).forEach((r) => assert.ok(t.proofs.some((p) => !p.t && p.c === r.c && p.v === r.v
      && verses[key(p.t, p.b, p.c, p.v)].book === r.book), t.where + ': ' + r.c + ':' + r.v + ' of ' + t.ref + ' is not a proof'));
  });
});

test('no answer is named in another clue on its board', () => {
  doc.boards.forEach((b, bi) => {
    const all = [];
    b.categories.forEach((c) => c.tiles.forEach((t) => all.push({ c: c.name, t })));
    all.forEach((x) => all.forEach((y) => {
      if (x === y || numeric(x.t.answer)) { return; }
      forms(x.t.answer).forEach((f) => assert.ok(!hasWord(y.t.clue, f),
        'board ' + (bi + 1) + ': "' + f + '" (' + x.c + ' ' + x.t.value + ') is named in ' + y.c + ' ' + y.t.value));
    }));
  });
});

test('every number is the one the KJV writes, in the tile\'s own verses', () => {
  const nums = tiles().filter((t) => numeric(t.answer));
  assert.equal(nums.length, 25);
  nums.forEach((t) => {
    assert.ok(t.says, t.where + ' has no `says`');
    assert.equal(kjvNumber(t.says), Number(t.answer.replace(/,/g, '')), t.where);
    assert.ok(t.proofs.map(textOf).some((x) => hasWord(x, t.says)),
      t.where + ': "' + t.says + '" is in none of its verses');
  });
});

test('the KJV number reader reads the forms the boards use', () => {
  assert.equal(kjvNumber('nine hundred sixty and nine'), 969);
  assert.equal(kjvNumber('an hundred and seven and twenty'), 127);
  assert.equal(kjvNumber('an hundred and forty and four thousand'), 144000);
  assert.equal(kjvNumber('thirty and eight'), 38);
  assert.equal(kjvNumber('three thousand'), 3000);
  assert.throws(() => kjvNumber('many'));
});

test('every quoted line in a clue is the KJV word for word, with its blank filled by the answer', () => {
  let quoted = 0;
  tiles().forEach((t) => {
    const joined = t.proofs.map(textOf).map(fold).join(' ');
    const re = /“([^”]+)”/g;
    let m;
    while ((m = re.exec(t.clue))) {
      quoted++;
      const line = fold(m[1].replace(/___/g, forms(t.answer)[0]))
        .replace(/[.,;:!?]+$/, '');
      assert.ok(joined.indexOf(line) !== -1, t.where + ': "' + m[1] + '" is not in its verses');
    }
    assert.ok(!/___/.test(t.clue.replace(/“[^”]*”/g, '')),
      t.where + ': a blank outside a quotation');
  });
  assert.ok(quoted >= 40, 'only ' + quoted + ' quoted lines');
});

test('every WHO SAID IT? and FINISH THE VERSE clue is a quotation, and every blank is in one', () => {
  tiles().filter((t) => t.category === 'WHO SAID IT?' || t.category === 'FINISH THE VERSE')
    .forEach((t) => {
      assert.match(t.clue, /“[^”]+”/, t.where);
      if (t.category === 'FINISH THE VERSE') { assert.match(t.clue, /“[^”]*___[^”]*”/, t.where); }
    });
});

test('a fact taken from the repo matches where it was taken from', () => {
  const bq = json('tools', 'bible-questions.json').questions;
  const numbers = json('tools', 'numbers.json').numbers;
  const places = json('tools', 'places.json').places;
  const wd = loadDeck(path.join(ROOT, 'games', 'who-did-it', 'deck.js')).puzzles;
  const qs = loadDeck(path.join(ROOT, 'games', 'who-said-it', 'deck.js')).puzzles;
  const en = (p) => p.variants.filter((v) => v.lang !== 'fil')[0];
  const seen = {};
  // A tile shows its source's verse, unless the source's verse is not where
  // the fact is (or does not name the answer): then it carries a refNote
  // saying why, and every verse of its own ref is a proof (checked above).
  const sameRef = (t, verse) => {
    if (t.refNote) { assert.notEqual(t.ref, verse, t.where + ': a refNote on a ref that did not change'); }
    else { assert.equal(t.ref, verse, t.where); }
  };
  tiles().forEach((t) => {
    const [kind, id] = t.from.split(':');
    seen[kind] = (seen[kind] || 0) + 1;
    if (kind === 'new') { assert.ok(!t.refNote, t.where + ': a refNote with no source'); return; }
    if (kind === 'bible-questions') {
      const q = bq[Number(id)];
      assert.deepEqual([t.clue, t.answer, t.ref], [q.question, q.answer, q.ref], t.where);
    } else if (kind === 'numbers') {
      const n = numbers.filter((x) => x.id === id)[0];
      assert.ok(n, t.where + ': no number ' + id);
      assert.equal(Number(t.answer.replace(/,/g, '')), n.value, t.where);
      sameRef(t, n.verse);
    } else if (kind === 'places') {
      const pl = places.filter((x) => x.id === id)[0];
      assert.ok(pl, t.where + ': no place ' + id);
      assert.ok(pl.label.indexOf(t.answer.toUpperCase()) !== -1, t.where + ': ' + pl.label);
      sameRef(t, pl.verse);
    } else if (kind === 'who-did-it' || kind === 'who-said-it') {
      const p = (kind === 'who-did-it' ? wd : qs).filter((x) => x.id === id)[0];
      assert.ok(p, t.where + ': no ' + t.from);
      assert.ok(p.answer.indexOf(forms(t.answer)[0].toUpperCase()) !== -1, t.where + ': ' + p.answer);
      sameRef(t, en(p).verse);
    } else {
      assert.fail(t.where + ': unknown source ' + t.from);
    }
  });
  ['bible-questions', 'numbers', 'places', 'who-did-it', 'who-said-it', 'new']
    .forEach((k) => assert.ok(seen[k] > 0, 'nothing from ' + k));
});

test('each board: five different categories, no answer twice, one Double, never on a 1 or 2', () => {
  doc.boards.forEach((b, i) => {
    const names = b.categories.map((c) => c.name);
    assert.equal(new Set(names).size, 5, 'board ' + (i + 1));
    const answers = [];
    b.categories.forEach((c) => c.tiles.forEach((t) => answers.push(fold(forms(t.answer)[0]))));
    assert.equal(new Set(answers).size, answers.length, 'board ' + (i + 1) + ' repeats an answer');
    assert.ok(b.double.value >= 3 && b.double.value <= 5, 'board ' + (i + 1));
    assert.ok(b.double.category >= 1 && b.double.category <= 5, 'board ' + (i + 1));
  });
});

test('no clue twice in the deck; clues short enough to read from the back, answers short', () => {
  const clues = tiles().map((t) => fold(t.clue));
  assert.equal(new Set(clues).size, clues.length);
  tiles().forEach((t) => {
    assert.ok(t.clue.length <= 120, t.where + ': clue is ' + t.clue.length + ' characters');
    assert.ok(t.answer.length <= 30, t.where + ': answer is ' + t.answer.length);
  });
});

test('Bible Jeopardy is on the front page and the Game Master page', () => {
  assert.match(read('games.js'), /games\/bible-jeopardy\/index\.html/);
  assert.match(read('gm.html'), /games\/bible-jeopardy\/deck\.js/);
  assert.match(read('gm.html'), /slug: 'bible-jeopardy'/);
  assert.match(read('games', 'bible-jeopardy', 'index.html'), /core\/teams\.js/);
  assert.match(read('games', 'bible-jeopardy', 'index.html'), /src="deck\.js"/);
});

test('the Game Master rows carry every tile of every board, the Double marked', () => {
  const r = BG.gm.rows(deck());
  assert.equal(r.length, 6);
  r.forEach((row, i) => {
    const b = doc.boards[i];
    assert.equal(row.jeopardy[0].length, 5);
    const flat = [];
    row.jeopardy[0].forEach((c) => c.tiles.forEach((t) => flat.push(t)));
    assert.equal(flat.length, 25);
    assert.deepEqual(flat.filter((t) => t.double).map((t) => t.value), [b.double.value]);
    assert.equal(row.jeopardy[0][b.double.category - 1].tiles[b.double.value - 1].double, true);
    flat.forEach((t) => assert.ok(t.clue && t.answer && t.ref));
  });
});
