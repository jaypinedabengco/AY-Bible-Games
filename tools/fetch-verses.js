/*
 * Fetch the verses for Disappearing Verse and Sword Drill, in English (KJV) and
 * Tagalog (Ang Dating Biblia, 1905), and the Bible's own list of its 66 books.
 *
 *   node tools/fetch-verses.js disappearing-verse
 *   node tools/fetch-verses.js sword-drill
 *   node tools/fetch-verses.js books
 *
 * THE ONLY ONLINE STEP for these two games, run by hand, rarely. Its output is
 * committed - tools/<game>-source.json and tools/bible-books.json - so that the
 * generators, and the tests that the decks match the source, work offline.
 *
 * A sibling of tools/fetch-pass-it-down.js, not a replacement: it does the same
 * thing the same way, for a list named on the command line, and Pass It Down's
 * script, list and output are left exactly as they were.
 *
 * Scripture is FETCHED, never typed. The API is getBible v2, addressed by book
 * NUMBER (1-66; a named book is a 404). Both Bibles are public domain. Each
 * chapter is fetched once, and the text is stored exactly as the API gave it:
 * cleaning (whitespace, pilcrows) is the generator's job.
 *
 * The book list is fetched for the same reason the verses are. Sword Drill's
 * book cards say where a book sits - its testament and the books either side -
 * and a list of 66 names typed from memory is exactly the kind of thing that
 * comes out with two minor prophets swapped.
 *
 * If anything fails to fetch, or a verse is missing, this STOPS without writing.
 * Each entry in tools/<game>-verses.json carries the English reference as a
 * label; the fetch checks the API agrees with it, which catches a wrong book
 * number before it becomes a wrong verse.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const BASE = 'https://api.getbible.net/v2/';
const ENGLISH_NAMES = { 'Psalms': 'Psalm', 'Revelation of John': 'Revelation' };
const BIBLES = { en: 'kjv', fil: 'tagalog' };
const GAMES = ['disappearing-verse', 'sword-drill'];
const SOURCES = { en: 'King James Version (getBible: kjv)',
                  fil: 'Ang Dating Biblia (1905) (getBible: tagalog)' };

function get(url) {
  return new Promise(function (resolve, reject) {
    https.get(url, function (res) {
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(url + ' -> HTTP ' + res.statusCode));
        return;
      }
      const chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('end', function () {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
        catch (e) { reject(new Error(url + ' -> not JSON: ' + e.message)); }
      });
    }).on('error', reject);
  });
}

const cache = {};
function chapter(bible, book, ch) {
  const key = bible + '/' + book + '/' + ch;
  if (!cache[key]) { cache[key] = get(BASE + bible + '/' + book + '/' + ch + '.json'); }
  return cache[key];
}

function range(from, to) { return from === to ? String(from) : from + '-' + to; }

async function pull(bible, entry) {
  const c = await chapter(bible, entry.book, entry.chapter);
  const parts = [];
  for (let n = entry.from; n <= entry.to; n++) {
    const v = (c.verses || []).filter(function (x) { return x.verse === n; })[0];
    if (!v || typeof v.text !== 'string' || !v.text.trim()) {
      throw new Error(bible + ' ' + entry.ref + ': verse ' + n + ' is missing');
    }
    parts.push(v.text);
  }
  // The same two English renames as Pass It Down, and English only: Tagalog
  // names are used exactly as the 1905 Bible gives them.
  const book = bible === BIBLES.en ? (ENGLISH_NAMES[c.book_name] || c.book_name) : c.book_name;
  return {
    ref: book + ' ' + entry.chapter + ':' + range(entry.from, entry.to),
    text: parts.join(' '),
  };
}

async function verses(game) {
  const list = path.join(__dirname, game + '-verses.json');
  const out = path.join(__dirname, game + '-source.json');
  const entries = JSON.parse(fs.readFileSync(list, 'utf8'));
  const result = { sources: SOURCES, verses: [] };
  for (const entry of entries) {
    const en = await pull(BIBLES.en, entry);
    if (en.ref !== entry.ref) {
      throw new Error('book ' + entry.book + ' came back as "' + en.ref
        + '", expected "' + entry.ref + '"');
    }
    const fil = await pull(BIBLES.fil, entry);
    result.verses.push({ ref: entry.ref, en: en, fil: fil });
    console.log(entry.ref + '  /  ' + fil.ref);
  }
  fs.writeFileSync(out, JSON.stringify(result, null, 1) + '\n');
  console.log('wrote ' + result.verses.length + ' verses to ' + path.relative(process.cwd(), out));
}

// The 66 books in the order the Bible gives them, each with its KJV and 1905
// name exactly as getBible's books.json has them ("Psalms", "Revelation of
// John", "Mga Awit"). Renaming for display is the generator's job.
async function books() {
  const out = path.join(__dirname, 'bible-books.json');
  const en = await get(BASE + BIBLES.en + '/books.json');
  const fil = await get(BASE + BIBLES.fil + '/books.json');
  const list = [];
  for (let n = 1; n <= 66; n++) {
    const e = en[String(n)];
    const f = fil[String(n)];
    if (!e || !f || e.nr !== n || f.nr !== n || !e.name || !f.name) {
      throw new Error('book ' + n + ' is missing or misnumbered in books.json');
    }
    list.push({ number: n, en: e.name, fil: f.name });
  }
  if (Object.keys(en).length !== 66 || Object.keys(fil).length !== 66) {
    throw new Error('expected 66 books, got ' + Object.keys(en).length + ' and '
      + Object.keys(fil).length);
  }
  fs.writeFileSync(out, JSON.stringify({ sources: SOURCES, books: list }, null, 1) + '\n');
  console.log('wrote ' + list.length + ' books to ' + path.relative(process.cwd(), out));
}

function main() {
  const what = process.argv[2];
  if (what === 'books') { return books(); }
  if (GAMES.indexOf(what) !== -1) { return verses(what); }
  return Promise.reject(new Error('usage: node tools/fetch-verses.js <'
    + GAMES.concat('books').join('|') + '>'));
}

main().catch(function (e) { console.error('FAILED: ' + e.message); process.exit(1); });
