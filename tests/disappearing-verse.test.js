'use strict';
// Disappearing Verse: the room reads a memory verse together and then says it
// again as its words disappear. The verse is the one thing that must not be
// wrong, so the deck is generated from verses FETCHED and committed
// (tools/disappearing-verse-source.json), and these tests check the deck
// against that source and the generator. The hiding is checked by running it:
// the same blanks every time, each screen a superset of the last, punctuation
// always on screen, and a hidden word never in the view at all.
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
const { build, render, HEADER, wordCount } = require('../tools/make-disappearing-verse.js');
const { clean } = require('../tools/make-pass-it-down.js');

const ROOT = path.join(__dirname, '..');
const DECK_FILE = path.join(ROOT, 'games', 'disappearing-verse', 'deck.js');
const source = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'tools', 'disappearing-verse-source.json'), 'utf8'));
const verses = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'tools', 'disappearing-verse-verses.json'), 'utf8'));

function deck() {
  const g = { window: {} };
  g.window = g;
  new Function('window', fs.readFileSync(DECK_FILE, 'utf8'))(g);
  return g.DECK;
}
const en = (p) => p.variants.filter((v) => v.lang !== 'fil')[0];
const fil = (p) => p.variants.filter((v) => v.lang === 'fil')[0];
const sourceFor = (ref) => source.verses.filter((s) => s.en.ref === ref)[0];
const fade = BG.views.byType.fade;
const normalized = () => BG.normalize.normalizeDeck(deck());

// ---- The deck against its source ----

test('the committed deck is exactly what the generator produces', () => {
  assert.equal(fs.readFileSync(DECK_FILE, 'utf8'), render(build(), HEADER));
});

test('the deck validates', () => {
  assert.deepEqual(BG.validate.validate(deck()).errors, []);
});

test('every English quote is the fetched KJV text, every Tagalog quote the fetched 1905 text', () => {
  deck().puzzles.forEach((p) => {
    const s = sourceFor(p.answer);
    assert.ok(s, p.id + ': ' + p.answer + ' is not in the fetched source');
    assert.equal(en(p).quote, clean(s.en.text), p.id + ' English');
    assert.equal(en(p).verse, s.en.ref, p.id);
    assert.equal(fil(p).quote, clean(s.fil.text), p.id + ' Tagalog');
    assert.equal(fil(p).verse, s.fil.ref, p.id);
    assert.equal(fil(p).answer, s.fil.ref, p.id);
  });
});

test('every verse chosen was fetched, in the order chosen, and nothing else is in the source', () => {
  assert.deepEqual(source.verses.map((s) => s.ref), verses.map((v) => v.ref));
  assert.deepEqual(deck().puzzles.map((p) => p.answer), verses.map((v) => v.ref));
  source.verses.forEach((s) => {
    assert.ok(s.en.text.trim() && s.fil.text.trim(), s.ref + ' has an empty text');
  });
  assert.match(source.sources.en, /King James/);
  assert.match(source.sources.fil, /Ang Dating Biblia \(1905\)/);
});

test('the verses this church holds dear are in it', () => {
  const refs = deck().puzzles.map((p) => p.answer);
  ['Exodus 20:8', 'Exodus 20:11', 'Revelation 14:12', 'John 14:1', 'John 14:2-3',
   '3 John 1:2'].forEach((r) => assert.ok(refs.indexOf(r) !== -1, r + ' is missing'));
  // The fourth commandment in the words that are memorised.
  assert.match(en(deck().puzzles.filter((p) => p.answer === 'Exodus 20:8')[0]).quote,
    /^Remember the sabbath day, to keep it holy\.$/);
});

test('a passage is at most two verses and about fifty words, so it reads at the back of a hall', () => {
  verses.forEach((v) => assert.ok(v.to - v.from <= 1, v.ref + ' is more than two verses'));
  deck().puzzles.forEach((p) => {
    assert.ok(wordCount(en(p).quote) <= 55, p.id + ' is ' + wordCount(en(p).quote) + ' words');
  });
});

test('about thirty verses, every one in both languages, with dv- ids', () => {
  const d = deck();
  assert.ok(d.puzzles.length >= 28 && d.puzzles.length <= 36, String(d.puzzles.length));
  d.puzzles.forEach((p) => {
    assert.equal(p.variants.length, 2, p.id);
    assert.ok(en(p).quote && fil(p).quote, p.id);
    assert.notEqual(en(p).quote, fil(p).quote, p.id + ' Tagalog is the English');
    p.variants.forEach((v) => assert.equal(v.type, 'fade', p.id));
  });
  const ids = d.puzzles.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach((id) => assert.match(id, /^dv-\d\d$/));
});

test('difficulty is the number of English words, in both languages', () => {
  const seen = { 1: 0, 2: 0, 3: 0 };
  deck().puzzles.forEach((p) => {
    const n = wordCount(en(p).quote);
    const want = n <= 15 ? 1 : (n <= 30 ? 2 : 3);
    assert.equal(p.difficulty, want, p.id + ' is ' + n + ' words');
    assert.equal(en(p).difficulty, want, p.id);
    assert.equal(fil(p).difficulty, want, p.id + ' Tagalog carries the same difficulty');
    seen[want]++;
  });
  [1, 2, 3].forEach((d) => assert.ok(seen[d] >= 4, 'only ' + seen[d] + ' of difficulty ' + d));
});

test('the deck is bilingual, evergreen, has no teams, plays five a round and names its Bibles', () => {
  const d = deck();
  assert.deepEqual(d.languages, ['en', 'fil']);
  assert.equal(d.remembers, false, 'a verse is learned by saying it again');
  assert.equal(d.teams, false, 'the whole room says it together');
  assert.equal(d.sessionSize, 5);
  assert.equal(d.idPrefix, 'dv');
  assert.equal(d.musicSeconds, undefined);
  assert.match(d.versions.en, /King James/);
  assert.match(d.versions.fil, /Ang Dating Biblia \(1905\)/);
  assert.match(d.credits.en, /public domain/);
  assert.match(d.credits.fil, /public domain/);
});

// ---- The hiding ----

const shownWords = (view) => view.words.filter((w) => w.word).length;
const blanks = (view) => view.words.map((w, i) => (w.blank ? i : -1)).filter((i) => i !== -1);
const rebuilt = (view) => view.words.map((w) => w.lead + (w.word || '') + w.trail).join(' ');

test('six screens: read it, four of hiding, and the whole verse back', () => {
  const p = normalized().puzzles[0];
  const v = p.variants[0];
  assert.equal(fade.stages(v, p), 5);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((s) => fade.view(p, v, s).phase),
    ['read', 'again', 'again', 'again', 'heart', 'check']);
});

test('every verse, in both languages: a quarter, a half, three quarters, then all of it hidden', () => {
  let checked = 0;
  normalized().puzzles.forEach((p) => p.variants.forEach((v) => {
    const words = fade.view(p, v, 0).words.filter((w) => w.word).length;
    assert.ok(words > 0, p.id);
    [0, 1, 2, 3, 4].forEach((s) => {
      const want = Math.ceil(words * s / 4);
      assert.equal(blanks(fade.view(p, v, s)).length, want,
        p.id + ' ' + (v.lang || 'en') + ' stage ' + s);
    });
    assert.equal(blanks(fade.view(p, v, 5)).length, 0, p.id + ' the verse comes back whole');
    checked += 1;
  }));
  assert.ok(checked >= 56, 'only ' + checked + ' verses checked');
});

test('each screen hides everything the one before it did', () => {
  normalized().puzzles.forEach((p) => p.variants.forEach((v) => {
    for (let s = 1; s <= 4; s += 1) {
      const before = blanks(fade.view(p, v, s - 1));
      const now = blanks(fade.view(p, v, s));
      before.forEach((i) => assert.ok(now.indexOf(i) !== -1,
        p.id + ': word ' + i + ' came back at stage ' + s));
    }
  }));
});

test('the same blanks every time: going back shows exactly what the room saw', () => {
  normalized().puzzles.forEach((p) => p.variants.forEach((v) => {
    [1, 2, 3].forEach((s) => {
      assert.deepEqual(fade.view(p, v, s), fade.view(p, v, s), p.id + ' stage ' + s);
    });
  }));
});

test('which words hide is seeded by the puzzle id', () => {
  const p = normalized().puzzles.filter((x) => x.answer === 'John 3:16')[0];
  const v = p.variants[0];
  const other = Object.assign({}, p, { id: 'dv-99' });
  assert.notDeepEqual(blanks(fade.view(p, v, 2)), blanks(fade.view(other, v, 2)),
    'a different id hides different words');
  // And not simply the words in order - a quarter of John 3:16 is not its start.
  const firstQuarter = blanks(fade.view(p, v, 1));
  assert.notDeepEqual(firstQuarter, firstQuarter.map((_, i) => i));
});

test('a hidden word is not in the view, only its length; its punctuation stays', () => {
  normalized().puzzles.forEach((p) => p.variants.forEach((v) => {
    const whole = fade.view(p, v, 0).words;
    assert.equal(rebuilt(fade.view(p, v, 0)), v.quote, p.id + ' the words rebuild the verse');
    [1, 2, 3, 4].forEach((s) => {
      fade.view(p, v, s).words.forEach((w, i) => {
        assert.equal(w.lead, whole[i].lead, p.id + ' punctuation before word ' + i);
        assert.equal(w.trail, whole[i].trail, p.id + ' punctuation after word ' + i);
        if (w.blank) {
          assert.equal(w.word, undefined, p.id + ' a hidden word is in the view');
          assert.equal(w.blank, whole[i].word.length, p.id + ' the blank is the width of the word');
        }
      });
    });
    assert.equal(shownWords(fade.view(p, v, 4)), 0, p.id + ' a word survived the last stage');
  }));
});

test('a word is split from its punctuation, and a word with no letters never hides', () => {
  const t = BG.views.fadeTokens('“so”: Sapagka\'t — Taga-Filipos 4:13.');
  assert.deepEqual(t[0], { lead: '“', word: 'so', trail: '”:' });
  assert.deepEqual(t[1], { lead: '', word: 'Sapagka\'t', trail: '' });
  assert.deepEqual(t[2], { lead: '—', word: '', trail: '' });
  assert.deepEqual(t[3], { lead: '', word: 'Taga-Filipos', trail: '' });
  assert.deepEqual(t[4], { lead: '', word: '4:13', trail: '.' });
  const hidden = BG.views.fadeHidden('dv-01', t, 4);
  assert.deepEqual(hidden, [true, true, false, true, true]);
});

test('the reference is on every screen, and nothing has a clock or moves by itself', () => {
  normalized().puzzles.forEach((p) => p.variants.forEach((v) => {
    for (let s = 0; s <= 5; s += 1) {
      const view = fade.view(p, v, s);
      assert.equal(view.ref, v.verse, p.id + ' stage ' + s);
      assert.equal(view.countdown, undefined, p.id + ' stage ' + s);
      assert.equal(view.autoAdvance, undefined, p.id + ' stage ' + s);
      assert.equal(view.advanceAtZero, undefined, p.id + ' stage ' + s);
      assert.equal(view.answered, null, p.id + ' stage ' + s);
    }
    assert.equal(fade.view(p, v, 0).badge, v.lang === 'fil' ? 'Tagalog' : 'English');
  }));
});

// ---- Painting: blanks keep the shape, and the hidden word is not drawn ----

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

function paint(view) {
  require('../core/paint.js');
  const host = fakeDom();
  BG.paint.render(host, view, null, { position: 1, total: 5, round: 1, stage: 1, stages: 5 });
  delete globalThis.document;
  return flat(host);
}

test('painted, a hidden word is a blank as many characters wide, and is not in the page', () => {
  const p = normalized().puzzles.filter((x) => x.answer === 'John 3:16')[0];
  const v = p.variants[0];
  const view = fade.view(p, v, 2);
  const nodes = paint(view);
  const gaps = nodes.filter((n) => n.className === 'dv-blank');
  assert.equal(gaps.length, blanks(view).length);
  gaps.forEach((g, k) => {
    const w = view.words[blanks(view)[k]];
    assert.equal(g.style.width, w.blank + 'ch');
  });
  const text = nodes.map((n) => n.textContent).join('');
  assert.ok(text.includes('John 3:16'), 'the reference is drawn');
  assert.ok(text.includes('Say it again'), 'the cue is drawn');
  // The longest hidden word is nowhere in the page (it is not repeated unhidden).
  const fullWords = fade.view(p, v, 0).words;
  const gone = blanks(view).map((i) => fullWords[i].word)
    .filter((w) => fullWords.filter((x) => x.word === w).length === 1)
    .sort((a, b) => b.length - a.length)[0];
  assert.ok(gone && gone.length > 3, 'a distinctive hidden word to look for');
  assert.ok(!text.includes(gone), gone + ' is in the page while hidden');
  assert.ok(paint(fade.view(p, v, 5)).map((n) => n.textContent).join('').includes(gone));
});

// ---- Registration and the Game Master page ----

test('on the front page under Into the Word, which sits after Guess and before Team games', () => {
  globalThis.window = globalThis;
  require(path.join(ROOT, 'games.js'));
  const keys = globalThis.GAME_GROUPS.map((g) => g.key);
  assert.equal(keys.indexOf('word'), keys.indexOf('guess') + 1);
  assert.equal(keys.indexOf('teams'), keys.indexOf('word') + 1);
  const word = globalThis.GAME_GROUPS.filter((g) => g.key === 'word')[0];
  assert.equal(word.title, 'Into the Word');
  assert.equal(word.blurb, 'Open your Bibles. Find it fast, learn it by heart.');
  const game = globalThis.GAMES.filter((g) => g.href === 'games/disappearing-verse/index.html')[0];
  assert.ok(game, 'not on the front page');
  assert.equal(game.group, 'word');
  assert.equal(game.status, 'ready');
  assert.match(game.meta, new RegExp('^' + deck().puzzles.length + ' verses'));
});

test('the Game Master sees the reference and the whole verse, in both languages', () => {
  const rows = BG.gm.rows(deck());
  assert.equal(rows.length, deck().puzzles.length);
  rows.forEach((r) => {
    const p = deck().puzzles.filter((x) => x.id === r.id)[0];
    assert.equal(r.answer, p.answer);
    assert.equal(r.names.fil, fil(p).answer);
    assert.deepEqual(r.workings, [en(p).quote, fil(p).quote], r.id);
  });
});
