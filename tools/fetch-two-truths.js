/*
 * Fetch the verses behind every Two Truths and a Lie card (KJV, and the WEB
 * where a card says so).
 *
 *   node tools/fetch-two-truths.js
 *
 * THE ONLY ONLINE STEP for this game, run by hand, rarely. Every statement in
 * games/two-truths/deck.js names the verse(s) that settle it - a truth's verse
 * shows it, a lie's verse contradicts it - in `proofs` ({ b, c, v, t? }).
 * This writes the text of those verses, in the order the deck first cites them,
 * to tools/two-truths-source.json, which is committed so the test
 * (tests/two-truths.test.js) works offline.
 *
 * Scripture is FETCHED, never typed. The API is getBible v2, addressed by book
 * NUMBER (1-66; a named book is a 404). If any chapter fails to fetch, or a
 * verse is missing, this STOPS without writing anything. It never fills a gap.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const DECK = path.join(__dirname, '..', 'games', 'two-truths', 'deck.js');
const OUT = path.join(__dirname, 'two-truths-source.json');
const ROOT = 'https://api.getbible.net/v2/';
function base(t) { return ROOT + (t || 'kjv') + '/'; }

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
function chapter(t, b, c) {
  const url = base(t) + b + '/' + c + '.json';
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
  const out = { source: 'King James Version (getBible: kjv); the World English Bible (web) '
    + 'where a proof\'s `t` says so', verses: [] };
  const done = {};
  for (const p of deck.puzzles) {
    for (const s of p.variants[0].statements) {
      for (const proof of s.proofs) {
        const t = proof.t || 'kjv';
        const key = t + ':' + proof.b + ':' + proof.c + ':' + proof.v;
        if (done[key]) { continue; }
        done[key] = true;
        const c = await chapter(t, proof.b, proof.c);
        if (c.book_nr !== proof.b) { throw new Error(key + ': API returned book ' + c.book_nr); }
        const v = (c.verses || []).filter(function (x) { return x.verse === proof.v; })[0];
        if (!v || typeof v.text !== 'string' || !v.text.trim()) {
          throw new Error(p.id + ': ' + t + ' book ' + proof.b + ' ' + proof.c + ':' + proof.v + ' is missing');
        }
        out.verses.push({ t: t, b: proof.b, c: proof.c, v: proof.v, book: c.book_name,
                          url: base(t) + proof.b + '/' + proof.c + '.json', text: v.text });
        console.log(t + ' ' + c.book_name + ' ' + proof.c + ':' + proof.v);
      }
    }
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log('wrote ' + out.verses.length + ' verses to ' + path.relative(process.cwd(), OUT));
}

main().catch(function (e) { console.error('FAILED: ' + e.message); process.exit(1); });
