/*
 * Fetch the verses behind Bible Jeopardy's tiles (KJV).
 *
 *   node tools/fetch-bible-jeopardy.js
 *
 * THE ONLY ONLINE STEP for this game, run by hand, rarely. Every tile in
 * tools/bible-jeopardy-boards.json names the verse(s) that prove its clue and
 * its answer, and the words that must be in them. A proof is from the KJV
 * unless its `t` names another getBible translation (web): that is how the
 * second form of a two-form answer, as Melita (Malta), is shown.
 * This writes the text of those verses to tools/bible-jeopardy-source.json,
 * which is committed so the test (tests/bible-jeopardy.test.js) works offline.
 *
 * Scripture is FETCHED, never typed. The API is getBible v2, addressed by book
 * NUMBER (1-66; a named book is a 404). If any chapter fails to fetch, or a
 * verse is missing, this STOPS without writing anything. It never fills a gap.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const BOARDS = path.join(__dirname, 'bible-jeopardy-boards.json');
const OUT = path.join(__dirname, 'bible-jeopardy-source.json');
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

async function main() {
  const doc = JSON.parse(fs.readFileSync(BOARDS, 'utf8'));
  const out = { source: 'King James Version (getBible: kjv); a second form of an answer from '
    + 'the World English Bible (web) where `t` says so',
                verses: [] };
  const done = {};
  for (const board of doc.boards) {
    for (const category of board.categories) {
      for (const tile of category.tiles) {
        for (const p of tile.proofs) {
          const t = p.t || 'kjv';
          const key = t + ':' + p.b + ':' + p.c + ':' + p.v;
          if (done[key]) { continue; }
          done[key] = true;
          const c = await chapter(t, p.b, p.c);
          const v = (c.verses || []).filter(function (x) { return x.verse === p.v; })[0];
          if (!v || typeof v.text !== 'string' || !v.text.trim()) {
            throw new Error(t + ' book ' + p.b + ' ' + p.c + ':' + p.v + ' is missing');
          }
          if (c.book_nr !== p.b) { throw new Error(key + ': API returned book ' + c.book_nr); }
          out.verses.push({ t: t, b: p.b, c: p.c, v: p.v, book: c.book_name,
                            url: base(t) + p.b + '/' + p.c + '.json', text: v.text });
          console.log(t + ' ' + c.book_name + ' ' + p.c + ':' + p.v);
        }
      }
    }
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log('wrote ' + out.verses.length + ' verses to ' + path.relative(process.cwd(), OUT));
}

main().catch(function (e) { console.error('FAILED: ' + e.message); process.exit(1); });
