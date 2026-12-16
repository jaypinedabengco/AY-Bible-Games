/*
 * Fetch the passage behind every Bible Taboo card (KJV, or the WEB where a
 * card says so).
 *
 *   node tools/fetch-bible-taboo.js
 *
 * THE ONLY ONLINE STEP for this game, run by hand, rarely. Every card in
 * games/bible-taboo/deck.js names its passage ({ t, b, c, from, to }). This
 * writes the text of those verses, card by card, to
 * tools/bible-taboo-source.json, which is committed so the test
 * (tests/bible-taboo.test.js) can find every banned word offline.
 *
 * Scripture is FETCHED, never typed. The API is getBible v2, addressed by book
 * NUMBER (1-66; a named book is a 404). If any chapter fails to fetch, or a
 * verse is missing, this STOPS without writing anything. It never fills a gap.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const DECK = path.join(__dirname, '..', 'games', 'bible-taboo', 'deck.js');
const OUT = path.join(__dirname, 'bible-taboo-source.json');
const ROOT = 'https://api.getbible.net/v2/';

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
function chapter(url) {
  if (!cache[url]) { cache[url] = get(url); }
  return cache[url];
}

function loadDeck() {
  const g = {};
  g.window = g;
  new Function('window', fs.readFileSync(DECK, 'utf8'))(g);
  return g.DECK;
}

async function main() {
  const deck = loadDeck();
  const out = { source: 'King James Version (getBible: kjv), or the World English Bible (web) '
    + 'where a card\'s passage says so', passages: [] };
  for (const p of deck.puzzles) {
    const at = p.passage;
    const url = ROOT + at.t + '/' + at.b + '/' + at.c + '.json';
    const c = await chapter(url);
    if (c.book_nr !== at.b) { throw new Error(p.id + ': API returned book ' + c.book_nr); }
    const verses = [];
    for (let v = at.from; v <= at.to; v++) {
      const found = (c.verses || []).filter(function (x) { return x.verse === v; })[0];
      if (!found || typeof found.text !== 'string' || !found.text.trim()) {
        throw new Error(p.id + ': ' + at.t + ' book ' + at.b + ' ' + at.c + ':' + v + ' is missing');
      }
      verses.push({ v: v, text: found.text });
    }
    out.passages.push({ id: p.id, t: at.t, b: at.b, c: at.c, from: at.from, to: at.to,
                        book: c.book_name, url: url, verses: verses });
    console.log(p.id + ' ' + at.t + ' ' + c.book_name + ' ' + at.c + ':' + at.from + '-' + at.to);
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log('wrote ' + out.passages.length + ' passages to ' + path.relative(process.cwd(), OUT));
}

main().catch(function (e) { console.error('FAILED: ' + e.message); process.exit(1); });
