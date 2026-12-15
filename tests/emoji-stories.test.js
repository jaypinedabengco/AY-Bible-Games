'use strict';
// Emoji Stories. Every card is a claim about the Bible three times over - its
// answer, its hint, and what each emoji stands for - and every one of those is
// checked here against verses that were FETCHED and committed:
// tools/emoji-stories-proofs.json says which verse shows what,
// tools/emoji-stories-source.json is what the API gave
// (tools/fetch-picture-verses.js), and the deck is generated from the two
// (tools/make-emoji-stories.js). Every emoji is held to Unicode's own list for
// Emoji 12.0, also fetched (tools/fetch-emoji-list.js) - 12.0 because the
// church laptop may run Windows 10, whose emoji font stops about there.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

require('../core/normalize.js');
require('../core/order.js');
require('../core/views.js');
require('../tools/validate.js');
const BG = globalThis.BibleGames;

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const proofs = JSON.parse(read('tools', 'emoji-stories-proofs.json'));
const source = JSON.parse(read('tools', 'emoji-stories-source.json'));
const make = require('../tools/make-emoji-stories.js');

function deck() {
  const g = { window: {} };
  g.window = g;
  new Function('window', read('games', 'emoji-stories', 'deck.js'))(g);
  return g.DECK;
}
const cards = () => deck().puzzles;
const proofOf = (id) => proofs.cards.filter((c) => c.id === id)[0];

// ---- The Unicode list ----

const LIST = read('tools', 'emoji-12.0-fully-qualified.txt');
// emoji -> { name, group, subgroup }, keyed by the code points the
// line gives, NOT by the glyph in its comment, so the two cannot disagree.
const UNICODE = (function () {
  const out = {};
  let group = null;
  let subgroup = null;
  LIST.split('\n').forEach((line) => {
    let m = line.match(/^# group: (.*)$/);
    if (m) { group = m[1]; return; }
    m = line.match(/^# subgroup: (.*)$/);
    if (m) { subgroup = m[1]; return; }
    if (!line || line.charAt(0) === '#') { return; }
    const parts = line.split(';');
    const status = parts[1].split('#')[0].trim();
    assert.equal(status, 'fully-qualified', line);
    const cps = parts[0].trim().split(/\s+/).map((h) => parseInt(h, 16));
    // 12.0's lines are "# <glyph> <name>"; later lists add "E<version>" before the name.
    const meta = line.match(/#\s+\S+\s+(?:E\d+\.\d+\s+)?(.*)$/);
    out[String.fromCodePoint(...cps)] = { name: meta[1], group, subgroup };
  });
  return out;
})();

test('the emoji list is Unicode\'s own, for version 12.0, as fetched', () => {
  assert.match(LIST, /^# Source: https:\/\/unicode\.org\/Public\/emoji\/12\.0\/emoji-test\.txt$/m);
  assert.match(LIST, /^# Version: 12\.0$/m);
  assert.match(LIST, /^# SHA-256 of the whole file as fetched: [0-9a-f]{64}$/m);
  assert.ok(Object.keys(UNICODE).length > 1700, 'the list looks cut short');
  assert.ok(UNICODE['\u{1F41F}'], 'a fish is on it');
  assert.equal(UNICODE['\u{1F41F}'].name, 'fish');
  // Nothing newer than 12.0 is on a 12.0 list: Emoji 13.0's rock and coin are not.
  assert.equal(UNICODE['\u{1FAA8}'], undefined);
  assert.equal(UNICODE['\u{1FA99}'], undefined);
});

test('every emoji in the deck is a fully-qualified Emoji 12.0 sequence', () => {
  const missing = [];
  let seen = 0;
  cards().forEach((c) => c.emoji.forEach((e) => {
    seen += 1;
    if (!UNICODE[e]) {
      missing.push(c.id + ' ' + e + ' ' + Array.from(e).map((ch) => ch.codePointAt(0).toString(16)).join(' '));
    }
  }));
  assert.ok(seen >= 150, 'only ' + seen + ' emoji');
  assert.deepEqual(missing, [], 'not fully-qualified in Emoji 12.0:\n' + missing.join('\n'));
});

test('no emoji carries a skin tone or a gender', () => {
  cards().forEach((c) => c.emoji.forEach((e) => {
    Array.from(e).forEach((ch) => {
      const cp = ch.codePointAt(0);
      assert.ok(!(cp >= 0x1F3FB && cp <= 0x1F3FF), c.id + ' ' + e + ' has a skin tone');
      assert.ok(cp !== 0x2640 && cp !== 0x2642, c.id + ' ' + e + ' has a gender sign');
    });
    // A role joined to MAN or WOMAN (man farmer, woman farmer) is a gendered
    // form of a neutral one (farmer).
    if (e.indexOf('‍') !== -1) {
      const first = e.codePointAt(0);
      assert.ok(first !== 0x1F468 && first !== 0x1F469, c.id + ' ' + e + ' is the gendered form');
    }
  }));
});

// Every emoji that draws a face or a person, by card, and who it is. God and
// Jesus are never drawn as a face, and this is how that stays true: a new face
// anywhere in the deck fails here until someone has said who it is.
const FACES = {
  'es-006': ['\u{1F476} the baby in the basket', '\u{1F478} the daughter of Pharaoh'],
  'es-010': ['\u{1F634} Jacob asleep', '\u{1F47C} the angels on the ladder'],
  'es-019': ['\u{1F620} Nebuchadnezzar, full of fury'],
  'es-017': ['\u{1F475} Naomi, too old'],
  'es-022': ['\u{1F476} Naaman\'s flesh, like a little child\'s'],
  'es-023': ['\u{1F476} a man born again'],
  'es-028': ['\u{1F469} the first woman', '\u{1F469} the second woman', '\u{1F476} the living child'],
  'es-030': ['\u{1F910} Zacharias, dumb', '\u{1F476} the child John'],
  'es-032': ['\u{1F5E3}️ the builders\' one language'],
  'es-042': ['\u{1F47C} the angel at the tomb'],
  'es-045': ['\u{1F47C} the angel who came to the shepherds'],
  'es-046': ['\u{1F915} the man who was wounded'],
  'es-052': ['\u{1F634} the virgins asleep'],
};

function drawsSomeone(e) {
  const u = UNICODE[e];
  if (!u) { return false; }
  if (u.group === 'Smileys & Emotion') { return /^face-/.test(u.subgroup); }
  if (u.group === 'People & Body') {
    return !/^hand|^hands$|^body-parts$/.test(u.subgroup);
  }
  return false;
}

test('every face or person drawn is someone named, and never God or Jesus', () => {
  const found = {};
  cards().forEach((c) => c.emoji.forEach((e) => {
    if (drawsSomeone(e)) { (found[c.id] = found[c.id] || []).push(e); }
  }));
  const named = {};
  Object.keys(FACES).forEach((id) => { named[id] = FACES[id].map((s) => s.split(' ')[0]); });
  assert.deepEqual(found, named);
  Object.keys(FACES).forEach((id) => FACES[id].forEach((who) => {
    assert.doesNotMatch(who, /\b(God|Jesus|Christ|Lord|Spirit)\b/, id + ': ' + who);
  }));
  // The probe is looking: a known face and a known thing.
  assert.equal(drawsSomeone('\u{1F634}'), true);
  assert.equal(drawsSomeone('\u{1F41F}'), false);
  assert.equal(drawsSomeone('\u{1F64F}'), false, 'folded hands are hands');
});

// ---- The deck ----

test('the deck validates and is set up as an English guessing game that remembers', () => {
  const d = deck();
  assert.deepEqual(BG.validate.validate(d).errors, []);
  assert.equal(d.id, 'emoji-stories');
  assert.equal(d.idPrefix, 'es');
  assert.deepEqual(d.languages, ['en']);
  assert.equal(d.remembers, undefined, 'a card is used up by being guessed');
  assert.equal(d.teams, undefined, 'teams are allowed, not required');
  assert.ok(d.sessionSize >= 5 && d.sessionSize <= 20);
});

test('the deck is exactly what the generator writes from the proofs', () => {
  assert.equal(read('games', 'emoji-stories', 'deck.js'), make.render(make.build()));
});

test('about fifty cards: stories, people and parables, easy to hard', () => {
  const all = cards();
  assert.ok(all.length >= 45 && all.length <= 60, all.length + ' cards');
  const ids = all.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  all.forEach((c) => {
    assert.match(c.id, /^es-\d{3}$/);
    assert.equal(c.type, 'emoji');
    assert.ok(c.emoji.length >= 2 && c.emoji.length <= 5, c.id + ' has ' + c.emoji.length + ' emoji');
    assert.ok(c.hint && c.hint.length <= 18, c.id + ' hint');
  });
  const by = (k, v) => all.filter((c) => c[k] === v).length;
  assert.ok(by('category', 'A person') >= 15);
  assert.ok(by('category', 'A story') >= 8);
  assert.ok(by('category', 'A parable') >= 6);
  [1, 2, 3].forEach((d) => assert.ok(by('difficulty', d) >= 6, d + ': ' + by('difficulty', d)));
  // No two cards are the same answer.
  const answers = all.map((c) => c.answer.toLowerCase());
  assert.equal(new Set(answers).size, answers.length);
});

test('no two cards tell their story with the same line', () => {
  const lines = cards().map((c) => c.emoji.slice().sort().join(''));
  assert.equal(new Set(lines).size, lines.length);
});

// ---- Every claim, against the fetched text ----

const tr = (p) => p.t || 'kjv';
const verseOf = (card, p) => source.verses.filter((v) =>
  v.t === tr(p) && v.b === card.book && v.c === p.at[0] && v.v === p.at[1])[0];
// Curly apostrophes and en dashes as the API sends them; needles are typed.
const plain = (s) => String(s).replace(/[‘’]/g, "'").replace(/[–—]/g, '-');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// At the start of a word, so "sea" is not found in "seasons".
const holds = (text, needle) => new RegExp('(^|[^a-z])' + esc(plain(needle).toLowerCase()))
  .test(plain(text).toLowerCase());
const within = (card, at) => {
  const n = (cv) => cv[0] * 1000 + cv[1];
  return n(at) >= n(card.from) && n(at) <= n(card.to);
};

test('the needle matcher finds words from their start, never inside one', () => {
  assert.equal(holds('the sea wrought', 'sea'), true);
  assert.equal(holds('into his house', 'use'), false);
  assert.equal(holds('the bowl', 'bow'), true, 'a prefix: the reason needles are chosen with care');
  assert.equal(holds('he prayed', 'pray'), true);
  assert.equal(holds('Beth–el', 'Beth-el'), true);
  assert.equal(holds('camel’s hair', "camel's"), true);
});

test('the proofs and the deck are the same cards', () => {
  assert.deepEqual(proofs.cards.map((c) => c.id), cards().map((c) => c.id));
  proofs.cards.forEach((c) => {
    assert.ok(c.book >= 1 && c.book <= 66, c.id);
    const n = (cv) => cv[0] * 1000 + cv[1];
    assert.ok(n(c.from) <= n(c.to), c.id + ' passage runs backwards');
  });
});

test('every proof is in the fetched text', () => {
  let proved = 0;
  proofs.cards.forEach((c) => c.proofs.forEach((p) => {
    const v = verseOf(c, p);
    assert.ok(v, c.id + ': ' + tr(p) + ' ' + c.book + ' ' + p.at + ' was not fetched');
    assert.ok(p.needles.length >= 1, c.id + ' ' + p.of);
    p.needles.forEach((needle) => {
      proved += 1;
      assert.ok(holds(v.text, needle),
        c.id + ' ' + p.of + ': "' + needle + '" is not in ' + v.book + ' ' + v.c + ':' + v.v + ' (' + v.text + ')');
    });
  }));
  assert.ok(proved >= 220, 'only ' + proved + ' needles');
});

test('every emoji stands for words of its own passage, and every one is proved', () => {
  proofs.cards.forEach((c) => {
    const proved = c.proofs.filter((p) => p.of !== 'answer' && p.of !== 'hint');
    proved.forEach((p) => {
      assert.ok(c.emoji.indexOf(p.of) !== -1, c.id + ' proves ' + p.of + ', which is not on the card');
      assert.ok(within(c, p.at), c.id + ' ' + p.of + ' cites ' + p.at + ', outside the passage');
      assert.ok(p.means && p.means.trim().length >= 4, c.id + ' ' + p.of + ' does not say what it shows');
    });
    c.emoji.forEach((e) => assert.ok(proved.some((p) => p.of === e), c.id + ': ' + e + ' is not proved'));
  });
});

// What an emoji IS is Unicode's name for it, not ours. Saying so beside what
// it stands for is how a whale passed off as a great fish gets caught: the
// whale's name is "spouting whale", and "a fish: the great fish" does not say
// whale anywhere.
function namesItself(e, means) {
  const u = UNICODE[e];
  if (!u) { return false; }
  const key = u.name.match(/^keycap: (.+)$/);
  if (key) { return means.indexOf('keycap ' + key[1]) === 0; }
  return u.name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 2)
    .some((w) => means.toLowerCase().indexOf(w) !== -1);
}

test('what each emoji stands for begins from what Unicode says it is', () => {
  assert.equal(namesItself('\u{1F40B}', 'a fish: the great fish'), false, 'a whale is not a fish');
  assert.equal(namesItself('\u{1F41F}', 'a fish: the great fish'), true);
  assert.equal(namesItself('3\uFE0F\u20E3', 'three: thrice'), false);
  assert.equal(namesItself('3\uFE0F\u20E3', 'keycap 3: thrice'), true);
  proofs.cards.forEach((c) => c.proofs.filter((p) => p.means).forEach((p) => {
    assert.ok(namesItself(p.of, p.means),
      c.id + ' ' + p.of + ' is "' + (UNICODE[p.of] || {}).name + '", but means says "' + p.means + '"');
  }));
});

test('every answer is shown by a verse inside its passage, a name by the name itself', () => {
  proofs.cards.forEach((c) => {
    const ans = c.proofs.filter((p) => p.of === 'answer');
    assert.ok(ans.some((p) => within(c, p.at)), c.id + ': no answer proof inside the passage');
    if (c.category !== 'A person') { return; }
    // PAUL (SAUL): each name the card gives is in a proof. LOT'S WIFE: Lot is.
    c.answer.split(/\s*[()]\s*/).filter(Boolean).forEach((form) => {
      const name = form.split(' ')[0].replace(/'s$/, '');
      assert.ok(ans.some((p) => p.needles.some((n) => holds(n, name))),
        c.id + ': ' + name + ' is not among the answer\'s needles');
    });
  });
});

test('a hint is a word of the passage, or the name of its book, and never the answer', () => {
  const names = {};
  source.verses.forEach((v) => { names[v.b] = make.bookLabel(v.book); });
  proofs.cards.forEach((c) => {
    const hp = c.proofs.filter((p) => p.of === 'hint');
    if (c.hint.indexOf('Book of ') === 0) {
      assert.equal(c.hint, 'Book of ' + names[c.book], c.id);
      assert.equal(hp.length, 0, c.id + ': a book hint needs no proof');
    } else {
      assert.equal(hp.length, 1, c.id + ': the hint is not proved');
      assert.ok(within(c, hp[0].at), c.id + ': the hint comes from outside the passage');
      assert.ok(hp[0].needles.some((n) => n.toLowerCase() === c.hint.toLowerCase()),
        c.id + ': the proof is not of the hint as shown (' + c.hint + ')');
    }
    c.answer.split(/\s*[()]\s*/).filter(Boolean).forEach((form) => {
      assert.ok(c.hint.toLowerCase().indexOf(form.toLowerCase()) === -1, c.id + ': the hint gives it away');
    });
  });
});

test('each reference is the passage, written with the book name the API gave', () => {
  assert.equal(make.refOf('Jonah', [1, 3], [1, 17]), 'Jonah 1:3-17');
  assert.equal(make.refOf('Genesis', [5, 27], [5, 27]), 'Genesis 5:27');
  assert.equal(make.refOf('Judges', [14, 5], [16, 29]), 'Judges 14:5-16:29');
  const d = cards();
  assert.equal(d.filter((c) => c.id === 'es-001')[0].ref, 'Jonah 1:3-17');
  assert.equal(d.filter((c) => c.id === 'es-004')[0].ref, '1 Samuel 17:34-36');
  proofs.cards.forEach((c) => {
    const card = d.filter((x) => x.id === c.id)[0];
    const fetched = source.verses.filter((v) => v.b === c.book)[0];
    assert.ok(card.ref.indexOf(make.bookLabel(fetched.book) + ' ') === 0, c.id + ' ' + card.ref);
  });
});

test('the fetched source is exactly the verses cited, each with the address it came from', () => {
  const cited = [];
  proofs.cards.forEach((c) => c.proofs.forEach((p) => {
    const k = tr(p) + ':' + c.book + ':' + p.at[0] + ':' + p.at[1];
    if (cited.indexOf(k) === -1) { cited.push(k); }
  }));
  assert.deepEqual(source.verses.map((v) => v.t + ':' + v.b + ':' + v.c + ':' + v.v), cited);
  source.verses.forEach((v) => {
    assert.ok(['kjv', 'web'].indexOf(v.t) !== -1, v.t);
    assert.equal(v.url, 'https://api.getbible.net/v2/' + v.t + '/' + v.b + '/' + v.c + '.json');
  });
});

// A line must not SPELL its answer: if every word of the title is the name of
// one of its emoji, the room is reading, not guessing.
const SMALL = ['the', 'of', 'and', 'a', 'an'];
test('no line spells its answer word for word', () => {
  const words = (s) => s.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/)
    .filter((w) => w && SMALL.indexOf(w) === -1);
  const spells = (c) => {
    const names = c.emoji.map((e) => (UNICODE[e] ? UNICODE[e].name : '')).join(' ').toLowerCase();
    return words(c.answer).every((w) => names.indexOf(w.replace(/s$/, '')) !== -1);
  };
  assert.equal(spells({ answer: 'The Lost Sheep', emoji: ['\u{1F50D}', '\u{1F411}'] }), false,
    'magnifying glass + ewe does not name both words');
  assert.equal(spells({ answer: 'Fire Fish', emoji: ['\u{1F525}', '\u{1F41F}'] }), true);
  cards().forEach((c) => assert.equal(spells(c), false, c.id + ' spells ' + c.answer));
});

// ---- Screens ----

const item = (id) => {
  const p = BG.normalize.normalizeDeck(deck()).puzzles.filter((x) => x.id === id)[0];
  return { puzzle: p, variant: p.variants[0] };
};

test('three screens: the line, then the hint, then the answer with its passage', () => {
  const it = item('es-001');
  assert.equal(BG.views.stagesForItem(it), 2);
  const v0 = BG.views.viewForItem(it, 0);
  assert.equal(v0.kind, 'emoji');
  assert.equal(v0.category, 'A person');
  assert.deepEqual(v0.emoji, ['⛵', '\u{1F30A}', '\u{1F41F}']);
  assert.equal(v0.hint, null, 'no hint on the first screen');
  assert.equal(v0.answered, null);
  const v1 = BG.views.viewForItem(it, 1);
  assert.equal(v1.hint, 'Tarshish');
  assert.equal(v1.answered, null);
  const v2 = BG.views.viewForItem(it, 2);
  assert.deepEqual(v2.answered, { answer: 'Jonah', ref: 'Jonah 1:3-17' });
  assert.equal(v2.hint, null, 'the answer replaces the hint');
  assert.deepEqual(v2.emoji, v0.emoji, 'the line stays up at the reveal');
  [0, 1, 2].forEach((s) => {
    const v = BG.views.viewForItem(it, s);
    assert.equal(v.countdown, undefined);
    assert.equal(v.autoAdvance, undefined);
  });
});

test('a card with no hint has two screens and still reveals', () => {
  const p = BG.normalize.normalizePuzzle({ id: 'es-900', answer: 'Jonah', ref: 'Jonah 1:17',
    type: 'emoji', category: 'A person', emoji: ['\u{1F41F}', '\u{1F30A}'] });
  const it = { puzzle: p, variant: p.variants[0] };
  assert.equal(BG.views.stagesForItem(it), 1);
  assert.equal(BG.views.viewForItem(it, 0).answered, null);
  assert.equal(BG.views.viewForItem(it, 1).answered.answer, 'Jonah');
});

test('the validator turns away a card that would show or spoil itself', () => {
  const base = { id: 'es-901', answer: 'Paul (Saul)', ref: 'Acts 9:3', type: 'emoji',
    category: 'A person', emoji: ['\u{1F4A1}'], hint: 'Damascus' };
  const v = (over) => BG.validate.validate({ id: 't', puzzles: [Object.assign({}, base, over)] }).errors;
  assert.deepEqual(v({}), []);
  assert.match(v({ hint: 'Saul of Tarsus' }).join(), /hint .* contains the answer/);
  assert.match(v({ emoji: [] }).join(), /needs its emoji/);
  assert.match(v({ emoji: ['\u{1F4A1}', ''] }).join(), /needs its emoji/);
  assert.match(v({ category: 'A place' }).join(), /emoji category/);
  assert.match(v({ ref: undefined }).join(), /needs a ref/);
});

// Just enough of a DOM for paint.render.
function fakeDom() {
  const make2 = () => ({
    className: '', textContent: '', children: [], style: {},
    appendChild(c) { this.children.push(c); return c; },
    set innerHTML(v) { this.children = []; this.textContent = ''; },
  });
  globalThis.document = { createElement: make2, createElementNS: make2 };
  return make2();
}
const everything = (n) => [n.textContent].concat(...n.children.map(everything));
const classes = (n) => [n.className].concat(...n.children.map(classes)).join(' ');

function paint(view) {
  require('../core/paint.js');
  const host = fakeDom();
  BG.paint.render(host, view, null, { position: 1, total: 10, round: 1, stage: 0, stages: 3 });
  delete globalThis.document;
  return host;
}

test('the projector draws each emoji large, and nothing of the answer before the reveal', () => {
  const it = item('es-012');                                  // Judas: four emoji
  const first = paint(BG.views.viewForItem(it, 0));
  const text = everything(first);
  ['3️⃣', '0️⃣', '\u{1F4B0}', '\u{1F48B}'].forEach((e) => assert.ok(text.includes(e), e));
  assert.match(classes(first), /\bes-line es-n4\b/);
  assert.equal(classes(first).split(' ').filter((c) => c === 'es-emoji').length, 4);
  assert.ok(text.includes('A person'));
  assert.ok(!text.join('|').includes('Judas'), 'the answer is on screen early');
  assert.ok(!text.includes('Betray'), 'the hint is on screen early');
  const hinted = everything(paint(BG.views.viewForItem(it, 1)));
  assert.ok(hinted.includes('Betray'));
  assert.ok(!hinted.join('|').includes('Judas'));
  const reveal = paint(BG.views.viewForItem(it, 2));
  assert.ok(everything(reveal).includes('Judas'));
  assert.ok(everything(reveal).includes('Matthew 26:14-49'));
  assert.match(classes(reveal), /\bes-revealed\b/);
});

test('the Game Master sees the answer, the passage, and the line the room is looking at', () => {
  require('../core/gm.js');
  const rows = BG.gm.rows(deck());
  assert.equal(rows.length, cards().length);
  const jonah = rows.filter((r) => r.id === 'es-001')[0];
  assert.equal(jonah.answer, 'Jonah');
  assert.equal(jonah.ref, 'Jonah 1:3-17');
  assert.equal(jonah.working, '⛵ \u{1F30A} \u{1F41F}  ·  hint: Tarshish');
});

test('the game is on the front page under Guess from the screen, and on the Game Master page', () => {
  globalThis.window = globalThis;
  delete require.cache[require.resolve('../games.js')];
  require('../games.js');
  const entry = globalThis.GAMES.filter((g) => g.href === 'games/emoji-stories/index.html')[0];
  assert.ok(entry, 'not on the front page');
  assert.equal(entry.group, 'guess');
  assert.equal(entry.status, 'ready');
  assert.match(read('gm.html'), /games\/emoji-stories\/deck\.js/);
  assert.match(read('gm.html'), /slug: 'emoji-stories'/);
  const page = read('games', 'emoji-stories', 'index.html');
  assert.match(page, /<meta charset="utf-8">/, 'the page must declare UTF-8 or the emoji are mojibake');
});
