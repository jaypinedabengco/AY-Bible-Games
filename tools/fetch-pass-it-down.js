/*
 * Fetch the Pass It Down verses in English (KJV) and Tagalog (Ang Dating
 * Biblia, 1905).
 *
 *   node tools/fetch-pass-it-down.js
 *
 * THE ONLY ONLINE STEP for this game, run by hand, rarely. Its output,
 * tools/pass-it-down-source.json, is committed so that make-pass-it-down.js -
 * and the test that the deck matches the source - work offline.
 *
 * Scripture is FETCHED, never typed: a verse recalled from memory is wrong
 * often enough to matter, and here the room is about to garble it on purpose.
 *
 * The API is getBible v2, addressed by book NUMBER (1-66; a named book is a
 * 404). Both Bibles are public domain. Each chapter is fetched once, and the
 * verse text is stored exactly as the API gave it: cleaning (whitespace,
 * pilcrows) is the generator's job, so the source stays as fetched.
 *
 * If any chapter fails to fetch, or a verse is missing, this STOPS without
 * writing anything. It never fills a gap.
 *
 * Each entry in tools/pass-it-down-verses.json carries the English reference
 * as a label; the fetch checks the API agrees with it, which is what catches a
 * wrong book number before it becomes a wrong verse.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const VERSES = path.join(__dirname, 'pass-it-down-verses.json');
const OUT = path.join(__dirname, 'pass-it-down-source.json');
const BASE = 'https://api.getbible.net/v2/';
const ENGLISH_NAMES = { 'Psalms': 'Psalm', 'Revelation of John': 'Revelation' };
const BIBLES = { en: 'kjv', fil: 'tagalog' };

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
  // The API names two English books differently from every deck here and every
  // church bulletin. The only renames in this file, and English only: Tagalog
  // names are used exactly as the 1905 Bible gives them.
  const book = bible === BIBLES.en ? (ENGLISH_NAMES[c.book_name] || c.book_name) : c.book_name;
  return {
    ref: book + ' ' + entry.chapter + ':' + range(entry.from, entry.to),
    text: parts.join(' '),
  };
}

async function main() {
  const entries = JSON.parse(fs.readFileSync(VERSES, 'utf8'));
  const out = { sources: { en: 'King James Version (getBible: kjv)',
                           fil: 'Ang Dating Biblia (1905) (getBible: tagalog)' },
                verses: [] };
  for (const entry of entries) {
    const en = await pull(BIBLES.en, entry);
    if (en.ref !== entry.ref) {
      throw new Error('book ' + entry.book + ' came back as "' + en.ref
        + '", expected "' + entry.ref + '"');
    }
    const fil = await pull(BIBLES.fil, entry);
    out.verses.push({ ref: entry.ref, en: en, fil: fil });
    console.log(entry.ref + '  /  ' + fil.ref);
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log('wrote ' + out.verses.length + ' verses to ' + path.relative(process.cwd(), OUT));
}

main().catch(function (e) { console.error('FAILED: ' + e.message); process.exit(1); });
