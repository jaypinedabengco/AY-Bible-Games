/*
 * Fetch the verses behind Top Answers' Bible-fact boards (KJV).
 *
 *   node tools/fetch-top-answers.js
 *
 * THE ONLY ONLINE STEP for this game, run by hand, rarely. For every answer on
 * a Bible-fact board, tools/top-answers-members.json names the verse(s) that
 * show it is a genuine member of the list, and the words that must be in them.
 * This writes the text of those verses to tools/top-answers-source.json, which
 * is committed so the test (tests/top-answers.test.js) works offline.
 *
 * Scripture is FETCHED, never typed. The API is getBible v2, addressed by book
 * NUMBER (1-66; a named book is a 404). If any chapter fails to fetch, or a
 * verse is missing, this STOPS without writing anything. It never fills a gap.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const MEMBERS = path.join(__dirname, 'top-answers-members.json');
const OUT = path.join(__dirname, 'top-answers-source.json');
const BASE = 'https://api.getbible.net/v2/kjv/';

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
function chapter(b, c) {
  const url = BASE + b + '/' + c + '.json';
  if (!cache[url]) { cache[url] = get(url); }
  return cache[url];
}

async function main() {
  const members = JSON.parse(fs.readFileSync(MEMBERS, 'utf8'));
  const out = { source: 'King James Version (getBible: kjv)', verses: [] };
  const done = {};
  for (const board of members.boards) {
    for (const answer of board.answers) {
      for (const p of answer.proofs) {
        const key = p.b + ':' + p.c + ':' + p.v;
        if (done[key]) { continue; }
        done[key] = true;
        const c = await chapter(p.b, p.c);
        const v = (c.verses || []).filter(function (x) { return x.verse === p.v; })[0];
        if (!v || typeof v.text !== 'string' || !v.text.trim()) {
          throw new Error('book ' + p.b + ' ' + p.c + ':' + p.v + ' is missing');
        }
        if (c.book_nr !== p.b) { throw new Error(key + ': API returned book ' + c.book_nr); }
        out.verses.push({ b: p.b, c: p.c, v: p.v, book: c.book_name,
                          url: BASE + p.b + '/' + p.c + '.json', text: v.text });
        console.log(c.book_name + ' ' + p.c + ':' + p.v);
      }
    }
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log('wrote ' + out.verses.length + ' verses to ' + path.relative(process.cwd(), OUT));
}

main().catch(function (e) { console.error('FAILED: ' + e.message); process.exit(1); });
