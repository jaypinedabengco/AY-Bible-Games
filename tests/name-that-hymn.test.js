'use strict';
// Name That Hymn states four facts on every card: the tune (the notes it
// plays), the title, the number in the Seventh-day Adventist Hymnal (1985) and
// the first line. All four were FETCHED and committed (tools/name-that-hymn-
// source.json and the scores in tools/name-that-hymn-source/); these tests
// check the deck against them, and check that every hymn is in the public
// domain, from the score's own dates. Each check is written here from the
// source, not borrowed from the generator, so the generator cannot vouch for
// itself.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

require('../core/normalize.js');
require('../core/order.js');
require('../core/views.js');
require('../tools/validate.js');
const BG = globalThis.BibleGames;
const { parseTune, melody } = require('../tools/abc-melody.js');
const { build, render, HEADER } = require('../tools/make-name-that-hymn.js');

const ROOT = path.join(__dirname, '..');
const DECK_FILE = path.join(ROOT, 'games', 'name-that-hymn', 'deck.js');
const source = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'name-that-hymn-source.json'), 'utf8'));
const chosen = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'name-that-hymn-hymns.json'), 'utf8')).hymns;

function deck() {
  const g = { window: {} };
  g.window = g;
  new Function('window', fs.readFileSync(DECK_FILE, 'utf8'))(g);
  return g.DECK;
}
const sourceFor = (n) => source.hymns.filter((h) => h.number === n)[0];
const choiceFor = (n) => chosen.filter((c) => c.number === n)[0];

// A score is ISO-8859-1 where it has an accent and ASCII otherwise.
function score(hymn) {
  const bytes = fs.readFileSync(path.join(ROOT, hymn.abc.file));
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch (e) { return bytes.toString('latin1'); }
}
const tuneOf = (hymn) => melody(parseTune(score(hymn)));

function words(text) {
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/['\u2019`]/g, '').split(/[^a-z]+/).filter(Boolean);
}
// pow'r is power, ev'ry is every: the same word with letters left out.
function sameWord(a, b) {
  const inside = (s, l) => { let j = 0; for (const c of l) { if (c === s[j]) { j++; } } return j === s.length; };
  return a === b || (a[0] === b[0] && (inside(a, b) || inside(b, a)));
}

test('the committed deck is exactly what the generator produces', () => {
  assert.equal(fs.readFileSync(DECK_FILE, 'utf8'), render(build(), HEADER));
});

test('the deck validates', () => {
  const r = BG.validate.validate(deck());
  assert.deepEqual(r.errors, []);
});

test('every hymn chosen was fetched, in order, and the deck plays them all', () => {
  assert.deepEqual(source.hymns.map((h) => h.number), chosen.map((c) => c.number));
  assert.deepEqual(deck().puzzles.map((p) => p.number), chosen.map((c) => c.number));
  source.hymns.forEach((h) => {
    assert.ok(fs.existsSync(path.join(ROOT, h.abc.file)), h.abc.file + ' is not committed');
    assert.equal(h.abc.url, 'https://openhymnal.org/Abc/' + path.basename(h.abc.file));
  });
});

test('the index is the 1985 hymnal, all 695 hymns', () => {
  assert.equal(source.index.hymns, 695);
  assert.match(source.index.title, /Seventh-day Adventist Hymnal \(1985\)/);
});

test('every title and number is the hymnal page\'s, and no hymn is in twice', () => {
  const d = deck();
  d.puzzles.forEach((p) => {
    const h = sourceFor(p.number);
    assert.ok(h, p.id + ': number ' + p.number + ' was not fetched');
    assert.equal(p.answer, h.title, p.id);
    assert.match(h.page, new RegExp('/hymn-' + p.number + '-[a-z0-9-]+/index\\.html$'), p.id);
  });
  const numbers = d.puzzles.map((p) => p.number);
  assert.equal(new Set(numbers).size, numbers.length);
  const titles = d.puzzles.map((p) => p.answer);
  assert.equal(new Set(titles).size, titles.length);
});

test('every first line is the start of verse 1 on the hymnal page', () => {
  deck().puzzles.forEach((p) => {
    const h = sourceFor(p.number);
    const lines = choiceFor(p.number).lines;
    if (lines) {
      // The page runs this stanza's lines together, so the two lines are named
      // by hand - and must still be exactly how the verse starts.
      assert.ok(h.verse1.join(' ').indexOf(lines.join(' ')) === 0, p.id + ': ' + lines.join(' '));
      assert.equal(p.firstLine, lines[0], p.id);
    } else {
      assert.equal(p.firstLine, h.verse1[0], p.id);
    }
  });
});

test('every note is the score\'s melody, from the first note, at the score\'s tempo or 120 if that is slower', () => {
  deck().puzzles.forEach((p) => {
    const h = sourceFor(p.number);
    const mel = tuneOf(h);
    assert.equal(p.bpm, Math.min(parseTune(score(h)).tempo, MAX_BPM), p.id + ' tempo');
    assert.deepEqual(p.notes, mel.slice(0, p.notes.length).map((n) => [n.midi, n.beats]), p.id);
  });
});

test('the notes are the whole first line of the words - or two lines, where one is under ten notes', () => {
  deck().puzzles.forEach((p) => {
    const h = sourceFor(p.number);
    const lines = choiceFor(p.number).lines || h.verse1;
    const mel = tuneOf(h);
    const phrase = mel.slice(0, p.notes.length);
    // What verse 1 sings over those notes, word by word.
    const sung = words(phrase.map((n) => (n.syl || '') + (n.wordEnd ? ' ' : '')).join(''));
    const one = words(lines[0]);
    const two = words(lines[0] + ' ' + lines[1]);
    const sounding = phrase.filter((n) => n.midi !== null).length;
    const tryLine = (want) => sung.length === want.length && sung.every((w, k) => sameWord(w, want[k]));
    if (tryLine(one)) {
      assert.ok(sounding >= 10, p.id + ': one line is only ' + sounding + ' notes');
    } else {
      assert.ok(tryLine(two), p.id + ' sings "' + sung.join(' ') + '"');
      // Two lines only when one would have been too short.
      const firstEnd = phrase.findIndex((n, i) =>
        words(phrase.slice(0, i + 1).map((m) => (m.syl || '') + (m.wordEnd ? ' ' : '')).join('')).length >= one.length);
      assert.ok(firstEnd + 1 < 10, p.id + ': the first line alone was long enough');
    }
    // It stops where the line stops: the next note starts the next line.
    const next = mel[p.notes.length];
    assert.ok(!next || next.syl || next.midi === null, p.id + ' stops in the middle of a word');
    // ...and the last word is sung to its end: "almight" for "almighty" is
    // close enough for the word check above, but not for the room.
    const lastSung = phrase.filter((n) => n.syl).pop();
    assert.ok(lastSung && lastSung.wordEnd, p.id + ' cuts its last word short');
    assert.ok(phrase[phrase.length - 1].midi !== null, p.id + ' ends on a rest');
  });
});

// The fastest anything plays, in quarter notes a minute: the room needs time
// to place four notes heard cold.
const MAX_BPM = 120;

test('no opening plays faster than 120 quarter notes a minute; a slower score keeps its tempo', () => {
  const slower = [];
  deck().puzzles.forEach((p) => {
    assert.ok(p.bpm <= MAX_BPM, p.id + ' plays at ' + p.bpm);
    const marked = parseTune(score(sourceFor(p.number))).tempo;
    if (marked < MAX_BPM) { slower.push(p.id); assert.equal(p.bpm, marked, p.id); }
  });
  assert.ok(slower.length > 0, 'the cap is not the only tempo');
  // Azmon is marked a half note at 100: 200 quarter notes a minute.
  assert.equal(deck().puzzles.filter((p) => p.number === 250)[0].bpm, MAX_BPM);
});

test('every opening is the hymnal\'s own tune: same steps and the same rhythm', () => {
  // The fetch step compared the deck's opening with the hymnal's soprano and
  // kept only a fingerprint (the hymnal's notes have no licence to be copied
  // here): how many notes it compared, and a SHA-256 of the opening's shape -
  // each note's step in semitones from the first, each length as a multiple of
  // the first's, rounded to six places, the last length left out (it is held
  // to the breath). Computed again here from the deck's own notes.
  const crypto = require('crypto');
  const round = (x) => Math.round(x * 1e6) / 1e6;
  deck().puzzles.forEach((p) => {
    const sung = p.notes.filter((n) => n[0] !== null);
    const check = sourceFor(p.number).player;
    assert.equal(check.notes, sung.length,
      p.id + ': the hymnal was compared over ' + check.notes + ' notes, the deck plays ' + sung.length
      + ' - run tools/fetch-name-that-hymn.js again');
    const shape = {
      steps: sung.map((n) => n[0] - sung[0][0]),
      lengths: sung.slice(0, -1).map((n) => round(n[1] / sung[0][1])),
    };
    const print = crypto.createHash('sha256').update(JSON.stringify(shape)).digest('hex');
    assert.equal(print, check.opening, p.id + ' is not the tune the hymnal prints');
  });
});

test('no note of the hymnal\'s own melody is kept, and of its words only the lines the game uses', () => {
  source.hymns.forEach((h) => {
    assert.deepEqual(Object.keys(h.player).sort(), ['notes', 'opening', 'title', 'url'], h.number + '');
    assert.match(h.player.opening, /^[0-9a-f]{64}$/);
    assert.ok(Number.isInteger(h.player.notes) && h.player.notes >= 10, h.number + '');
    assert.equal(h.verse1.length, 2, h.number + ' keeps ' + h.verse1.length + ' lines');
  });
  assert.ok(!/"soprano"/.test(fs.readFileSync(path.join(ROOT, 'tools', 'name-that-hymn-source.json'), 'utf8')));
});

test('the Game Master\'s tune credit: the tune\'s name or names and who wrote it, no "untitled"', () => {
  const credit = (n) => deck().puzzles.filter((p) => p.number === n)[0].music;
  assert.equal(credit(73), 'Nicaea \u2014 John Bacchus Dykes, 1861');
  assert.equal(credit(530), 'It Is Well / Ville Du Havre \u2014 Philip P. Bliss, 1876');
  assert.equal(credit(499), 'Charles C. Converse, 1868');
  assert.equal(credit(190), 'William B. Bradbury, 1862');
  assert.equal(credit(154), 'Hamburg \u2014 Lowell Mason, 1824');
  // A Music line naming only the tune is finished by the next credit line.
  assert.equal(credit(21), 'St. Denio / Joanna / Palestrina \u2014 traditional Welsh found in '
    + '"Caniadau y Cyssegr" by John Roberts, 1839');
  deck().puzzles.forEach((p) => {
    assert.ok(!/untitled/i.test(p.music), p.id + ': ' + p.music);
    assert.ok(!/^'|^,|^by |\u2014 by |Setting/.test(p.music), p.id + ': ' + p.music);
    // Every year the score's Music line gives is still there.
    const line = /^C:.*?Music(?: and Setting)?:\s*(.*)$/m.exec(score(sourceFor(p.number)))[1].split(/Setting:/)[0];
    (line.match(/\b1\d{3}\b/g) || []).forEach((y) => assert.ok(p.music.includes(y), p.id + ' lost ' + y));
    // ...and every tune name it gives, except 'untitled'.
    (line.match(/'[^']*'/g) || []).map((q) => q.slice(1, -1)).filter((q) => q !== 'untitled')
      .forEach((name) => assert.ok(p.music.includes(name), p.id + ' lost the tune name ' + name));
  });
});

test('every hymn is public domain: tune and words before 1929, everyone dead more than 70 years', () => {
  const LAST_YEAR = 1928;
  const LAST_DEATH = 1955; // more than seventy years before 2026
  deck().puzzles.forEach((p) => {
    const text = score(sourceFor(p.number));
    assert.match(text, /^C: copyright: public domain\./m, p.id + ' does not say public domain');
    // The years the words and the tune were written, off the score's credit
    // lines - not the harmony's (Setting:), which the game does not play.
    const credits = text.split('\n').filter((l) => /^C:/.test(l) && !/copyright/.test(l))
      .map((l) => l.split(/Setting:/)[0]).join(' ');
    const years = (credits.match(/\b1\d{3}\b/g) || []).map(Number);
    assert.ok(years.length >= 1, p.id + ' gives no year');
    years.forEach((y) => assert.ok(y <= LAST_YEAR, p.id + ' was published in ' + y));
    // Everyone credited with the tune, the words or a translation, with dates.
    const people = [];
    ['COMPOSER', 'AUTHOR', 'TRANSLATOR', 'ARRANGER'].forEach((role) => {
      (text.match(new RegExp('%OH' + role + ' (.*)$', 'gm')) || []).forEach((line) => {
        line.replace(/^.*?%OH\w+ /, '').split(';').forEach((who) => people.push(who.trim()));
      });
    });
    assert.ok(people.length >= 2, p.id + ' names nobody');
    people.forEach((who) => {
      const dates = /\((\d{4})-(\d{4})\)/.exec(who);
      if (dates) {
        assert.ok(Number(dates[2]) <= LAST_DEATH, p.id + ': ' + who);
        return;
      }
      // No dates: not a person (none, unknown, a tradition, a songbook) - or
      // someone whose work is so old they cannot have died after 1955.
      const notAPerson = /^(none|unknown|Welsh|from )/.test(who) || /^unknown assumed/.test(who);
      assert.ok(notAPerson || Math.max.apply(null, years) <= LAST_DEATH - 100,
        p.id + ': ' + who + ' has no dates');
    });
  });
});

test('each round plays four notes, then eight, then the phrase: every phrase is longer than eight', () => {
  deck().puzzles.forEach((p) => {
    assert.ok(p.notes.filter((n) => n[0] !== null).length >= 10, p.id);
  });
});

test('about 25 hymns, ids nh-NN, a spread of difficulty', () => {
  const d = deck();
  assert.ok(d.puzzles.length >= 24 && d.puzzles.length <= 32, String(d.puzzles.length));
  const ids = d.puzzles.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach((id) => assert.match(id, /^nh-\d\d$/));
  const seen = { 1: 0, 2: 0, 3: 0 };
  d.puzzles.forEach((p) => { seen[p.difficulty]++; assert.equal(p.type, 'hymn', p.id); });
  [1, 2, 3].forEach((n) => assert.ok(seen[n] >= 7, 'only ' + seen[n] + ' of difficulty ' + n));
});

test('the deck is English, remembers what was played, allows teams, and credits its sources', () => {
  const d = deck();
  assert.deepEqual(d.languages, ['en']);
  assert.equal(d.remembers, undefined, 'a hymn once named is not a puzzle again the same season');
  assert.equal(d.teams, undefined, 'teams allowed, not required: Off or 2-5');
  assert.equal(d.idPrefix, 'nh');
  assert.equal(d.musicSeconds, undefined);
  assert.match(d.credits.en, /Open Hymnal/);
  assert.match(d.credits.en, /public domain/);
  assert.match(d.credits.en, /Seventh-day Adventist Hymnal \(1985\)/);
});

test('it is on the front page under Guess from the screen, and on the Game Master page', () => {
  const games = fs.readFileSync(path.join(ROOT, 'games.js'), 'utf8');
  const g = {};
  new Function('window', games)(g);
  const entry = g.GAMES.filter((x) => x.href === 'games/name-that-hymn/index.html')[0];
  assert.ok(entry, 'not in games.js');
  assert.equal(entry.group, 'guess');
  assert.equal(entry.status, 'ready');
  const gm = fs.readFileSync(path.join(ROOT, 'gm.html'), 'utf8');
  assert.ok(gm.includes('<script src="games/name-that-hymn/deck.js"></script>'));
  assert.ok(gm.includes("window.DECKS.push({ slug: 'name-that-hymn', deck: window.DECK })"));
});

test('the page loads the melody player before boot', () => {
  const html = fs.readFileSync(path.join(ROOT, 'games', 'name-that-hymn', 'index.html'), 'utf8');
  const at = (s) => html.indexOf(s);
  assert.ok(at('core/melody.js') > 0, 'no melody.js');
  assert.ok(at('core/melody.js') < at('core/boot.js'));
  assert.ok(/needed = \[[^\]]*'melody'/.test(html), 'the start-up check must name melody');
});
