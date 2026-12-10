/*
 * Fetch everything Name That Hymn states as fact.
 *
 *   node tools/fetch-name-that-hymn.js
 *
 * THE ONLY ONLINE STEP for this game, run by hand, rarely. What it writes is
 * committed, so make-name-that-hymn.js - and the tests that check the deck
 * against its sources - work offline.
 *
 * A hymn's notes, its number and its first line are fetched, never typed in
 * from memory. Three sources, each for one job:
 *
 *  1. THE NOTES: the Open Hymnal Project's ABC score of the tune,
 *     https://openhymnal.org/Abc/<file>. Saved byte for byte in
 *     tools/name-that-hymn-source/, because the deck's notes are converted
 *     from it (tools/abc-melody.js) and the tests convert it again to check.
 *     Every score states its own copyright and the dates of its composer,
 *     author and translator, which is what the public-domain rule is checked
 *     against. The project's copying page: https://openhymnal.org/copying.html
 *
 *  2. THE NUMBER AND THE WORDS: the Advent Hymnals project's copy of the
 *     Seventh-day Adventist Hymnal (1985) - its index of all 695 hymns, and
 *     each hymn's own page (title, verse 1, and the tune the hymnal names).
 *     Read from the project's GitHub Pages repository,
 *     adventHymnals/adventhymnals.github.io. hymnary.org refuses scripts, so it
 *     is not used.
 *
 *  3. THE CHECK THAT IT IS THE SAME TUNE: the same project's practice-player
 *     data for the hymnal, adventHymnals/player.adventhymnals.org
 *     data/SDAH/<n>.json - the hymnal's own soprano line, note by note. That
 *     repository states no licence, so NONE OF ITS NOTES ARE KEPT. What is
 *     kept is a fingerprint (see openingPrint): how many notes were compared
 *     and a SHA-256 of the shape of the hymnal's opening - each note's step
 *     from the first and each length against the first. The tests take the
 *     same fingerprint of the deck's notes, so a hymn whose tune in the
 *     church's hymnal is not the Open Hymnal's cannot get into the deck. When
 *     the two differ, this prints where, note by note.
 *
 * Of the hymnal page's words, only the lines the game uses are kept: the first
 * line, which the answer shows, and the second, which ends the phrase where
 * the first is too short.
 *
 * If anything fails to fetch, or is not where it should be, this STOPS
 * without writing anything. It never fills a gap.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const { phraseOf, decode } = require('./make-name-that-hymn.js');

const HYMNS = path.join(__dirname, 'name-that-hymn-hymns.json');
const OUT = path.join(__dirname, 'name-that-hymn-source.json');
const ABC_DIR = path.join(__dirname, 'name-that-hymn-source');

const OPEN_HYMNAL = 'https://openhymnal.org/Abc/';
const SITE = 'https://raw.githubusercontent.com/adventHymnals/adventhymnals.github.io/master/';
const INDEX = SITE + 'seventh-day-adventist-hymnal/index.html';
const PLAYER = 'https://raw.githubusercontent.com/adventHymnals/player.adventhymnals.org/main/data/SDAH/';

function get(url) {
  return new Promise(function (resolve, reject) {
    https.get(url, { headers: { 'User-Agent': 'ay-bible-games-fetch/1.0' } }, function (res) {
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(url + ' -> HTTP ' + res.statusCode));
        return;
      }
      const chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('end', function () { resolve(Buffer.concat(chunks)); });
    }).on('error', reject);
  });
}

function decodeEntities(s) {
  return s.replace(/&#x([0-9a-f]+);/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(Number(d)); })
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

// The index: every hymn's number, title and page, off the hymnal's own page.
function readIndex(html) {
  const title = decodeEntities((/<title>([^<]*)<\/title>/.exec(html) || [])[1] || '');
  const pages = {};
  const re = /href="\/seventh-day-adventist-hymnal\/(hymn-(\d+)-[a-z0-9-]+)\/"/g;
  let m;
  while ((m = re.exec(html))) { pages[Number(m[2])] = m[1]; }
  return { title: title, pages: pages };
}

// A hymn's page: the schema.org record (number, title, words) and the
// heading's Words / Music / Tune.
function readHymnPage(html, number) {
  const records = [];
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) { records.push(JSON.parse(m[1])); }
  const rec = records.filter(function (r) { return r['@type'] === 'MusicComposition'; })[0];
  if (!rec) { throw new Error('hymn ' + number + ': no MusicComposition record'); }
  if (Number(rec.position) !== number) {
    throw new Error('hymn ' + number + ': the page says it is number ' + rec.position);
  }
  if (!rec.lyrics || !rec.lyrics.text) { throw new Error('hymn ' + number + ': no words'); }
  const text = decodeEntities(html.replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '|')).replace(/\|+/g, '|');
  function heading(label) {
    const h = new RegExp('\\|' + label + ': \\|([^|]*)\\|').exec(text);
    return h ? h[1].trim() : null;
  }
  const stanzas = rec.lyrics.text.split(/\n\s*\n/);
  return {
    title: rec.name,
    words: heading('Words'),
    music: heading('Music'),
    tune: heading('Tune'),
    verse1: stanzas[0].split('\n').map(function (l) { return l.trim(); }).filter(Boolean),
  };
}

// The hymnal's soprano, [{p: MIDI pitch, d: length in quarter notes}], with a
// note that continues the syllable before it on the same pitch, straight
// after it, joined to it (that is a tie).
function readPlayer(json, number) {
  const d = JSON.parse(json);
  if (String(d.number) !== String(number) || d.book !== 'SDAH') {
    throw new Error('player data for ' + number + ' is for ' + d.book + ' ' + d.number);
  }
  const s = d.voices && d.voices.S;
  const words = d.verses && d.verses[0];
  if (!s || !s.length || !words) { throw new Error('player data for ' + number + ' has no soprano'); }
  const out = [];
  s.forEach(function (n, i) {
    const w = words[i];
    const last = out[out.length - 1];
    if (last && !(w && w.t) && last.p === n.p && Math.abs(last.q + last.d - n.q) < 1e-9) {
      last.d += n.d;
      return;
    }
    out.push({ p: n.p, q: n.q, d: n.d });
  });
  return { title: d.title, soprano: out };
}

// The shape of an opening, which is all the tune check needs: each note's
// step in semitones from the first, and each length as a multiple of the
// first's (rounded to six places), leaving out the last note's length - it is
// held to the breath and printings differ. A different key or note value
// gives the same shape; a different tune does not. Hashed, so the hymnal's
// notes are not kept. tests/name-that-hymn.test.js computes the same thing
// from the deck's notes, independently.
function shape(notes) {
  const round = function (x) { return Math.round(x * 1e6) / 1e6; };
  return {
    steps: notes.map(function (n) { return n.p - notes[0].p; }),
    lengths: notes.slice(0, -1).map(function (n) { return round(n.d / notes[0].d); }),
  };
}
function openingPrint(notes) {
  return crypto.createHash('sha256').update(JSON.stringify(shape(notes))).digest('hex');
}

// Where two openings part, for the person running this - the fingerprint
// alone cannot say.
function compare(ours, theirs, label) {
  const a = shape(ours);
  const b = shape(theirs);
  for (let i = 0; i < ours.length; i++) {
    if (a.steps[i] !== b.steps[i] || (i < ours.length - 1 && a.lengths[i] !== b.lengths[i])) {
      console.log('  TUNE DIFFERS: ' + label + ', note ' + (i + 1) + ': score ' + a.steps[i] + '/'
        + a.lengths[i] + ', hymnal ' + b.steps[i] + '/' + b.lengths[i] + ' (step/length)');
      return;
    }
  }
}

async function main() {
  const chosen = JSON.parse(fs.readFileSync(HYMNS, 'utf8')).hymns;
  const index = readIndex((await get(INDEX)).toString('utf8'));
  const count = Object.keys(index.pages).length;
  if (count !== 695) { throw new Error('the index lists ' + count + ' hymns, not 695'); }
  if (!/Seventh-day Adventist Hymnal \(1985\)/.test(index.title)) {
    throw new Error('the index is not the 1985 hymnal: "' + index.title + '"');
  }

  const out = {
    sources: {
      notes: 'The Open Hymnal Project, https://openhymnal.org/ (scores in ABC, '
        + OPEN_HYMNAL + '<file>; copying: https://openhymnal.org/copying.html)',
      hymnal: 'Advent Hymnals, Seventh-day Adventist Hymnal (1985): ' + INDEX,
      melodyCheck: 'Advent Hymnals practice-player data: ' + PLAYER + '<number>.json'
        + ' - not kept. player.notes is how many opening notes were compared; player.opening'
        + ' is the SHA-256 of JSON {steps, lengths}: each note\'s step in semitones from the'
        + ' first, and each length divided by the first\'s (rounded to 6 places), the last'
        + ' note\'s length left out.',
    },
    index: { url: INDEX, title: index.title, hymns: count },
    hymns: [],
  };
  const files = [];
  for (const h of chosen) {
    const slug = index.pages[h.number];
    if (!slug) { throw new Error('hymn ' + h.number + ' is not in the index'); }
    const pageUrl = SITE + 'seventh-day-adventist-hymnal/' + slug + '/index.html';
    const page = readHymnPage((await get(pageUrl)).toString('utf8'), h.number);
    const playerUrl = PLAYER + h.number + '.json';
    const player = readPlayer((await get(playerUrl)).toString('utf8'), h.number);
    const abcUrl = OPEN_HYMNAL + h.file;
    const abc = await get(abcUrl);
    if (!/^X:/m.test(abc.toString('latin1'))) { throw new Error(abcUrl + ' is not an ABC score'); }
    files.push({ file: h.file, bytes: abc });
    // The lines the game uses. Where the hymnal page runs a stanza together,
    // name-that-hymn-hymns.json gives them, and they must be how it starts.
    let lines = page.verse1.slice(0, 2);
    if (h.lines) {
      if (page.verse1.join(' ').indexOf(h.lines.join(' ')) !== 0) {
        throw new Error('hymn ' + h.number + ': verse 1 does not start "' + h.lines.join(' ') + '"');
      }
      lines = h.lines;
    }
    // How many notes the deck will play, and the hymnal's opening to match.
    const phrase = phraseOf({ title: page.title, verse1: lines }, h, decode(abc)).phrase
      .filter(function (n) { return n.midi !== null; })
      .map(function (n) { return { p: n.midi, d: n.beats }; });
    const opening = player.soprano.slice(0, phrase.length);
    if (opening.length < phrase.length) { throw new Error('the hymnal data for ' + h.number + ' is too short'); }
    compare(phrase, opening, h.number + ' ' + page.title);
    out.hymns.push({
      number: h.number,
      title: page.title,
      page: pageUrl,
      words: page.words,
      music: page.music,
      tune: page.tune,
      verse1: lines,
      abc: { url: abcUrl, file: 'tools/name-that-hymn-source/' + h.file },
      player: { url: playerUrl, title: player.title, notes: phrase.length, opening: openingPrint(opening) },
    });
    console.log(h.number + '  ' + page.title + '  <-  ' + h.file);
  }
  // Nothing is written until everything has been fetched.
  fs.mkdirSync(ABC_DIR, { recursive: true });
  files.forEach(function (f) { fs.writeFileSync(path.join(ABC_DIR, f.file), f.bytes); });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log('wrote ' + out.hymns.length + ' hymns to ' + path.relative(process.cwd(), OUT));
}

main().catch(function (e) { console.error('FAILED: ' + e.message); process.exit(1); });
