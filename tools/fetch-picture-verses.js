/*
 * Fetch the verses behind the picture games (KJV, and the WEB where a proof
 * says so).
 *
 *   node tools/fetch-picture-verses.js emoji-stories
 *   node tools/fetch-picture-verses.js zoom-in
 *
 * THE ONLY ONLINE STEP for these games' scripture, run by hand, rarely. Every
 * card of Emoji Stories (tools/emoji-stories-proofs.json) and every picture of
 * Zoom In (tools/zoom-in-art.json) names the verses that prove it - its answer,
 * its hint, and each emoji the words it stands for. This writes the text of
 * exactly those verses, with the book's name as the API gives it, to
 * tools/<game>-source.json, which is committed so the tests work offline.
 *
 * Scripture is FETCHED, never typed. The API is getBible v2, addressed by book
 * NUMBER (1-66; a named book is a 404). If any chapter fails to fetch, or a
 * verse is missing, this STOPS without writing anything. It never fills a gap.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = 'https://api.getbible.net/v2/';
const GAMES = {
  'emoji-stories': { file: 'emoji-stories-proofs.json', list: 'cards' },
  'zoom-in': { file: 'zoom-in-art.json', list: 'works' },
};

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
  const url = ROOT + t + '/' + b + '/' + c + '.json';
  if (!cache[url]) { cache[url] = get(url); }
  return cache[url];
}

async function main() {
  const game = process.argv[2];
  const conf = GAMES[game];
  if (!conf) { throw new Error('usage: node tools/fetch-picture-verses.js ' + Object.keys(GAMES).join('|')); }
  const proofs = JSON.parse(fs.readFileSync(path.join(__dirname, conf.file), 'utf8'));
  const out = { source: 'King James Version (getBible: kjv); the World English Bible (web) '
    + 'where a proof\'s `t` says so', verses: [] };
  const done = {};
  for (const entry of proofs[conf.list]) {
    for (const p of entry.proofs) {
      const t = p.t || 'kjv';
      const b = entry.book;
      const c = p.at[0];
      const v = p.at[1];
      const key = t + ':' + b + ':' + c + ':' + v;
      if (done[key]) { continue; }
      done[key] = true;
      const ch = await chapter(t, b, c);
      const found = (ch.verses || []).filter(function (x) { return x.verse === v; })[0];
      if (!found || typeof found.text !== 'string' || !found.text.trim()) {
        throw new Error(t + ' book ' + b + ' ' + c + ':' + v + ' is missing');
      }
      if (ch.book_nr !== b) { throw new Error(key + ': API returned book ' + ch.book_nr); }
      out.verses.push({ t: t, b: b, c: c, v: v, book: ch.book_name,
                        url: ROOT + t + '/' + b + '/' + c + '.json', text: found.text });
      console.log(t + ' ' + ch.book_name + ' ' + c + ':' + v);
    }
  }
  const dest = path.join(__dirname, game + '-source.json');
  fs.writeFileSync(dest, JSON.stringify(out, null, 1) + '\n');
  console.log('wrote ' + out.verses.length + ' verses to ' + path.relative(process.cwd(), dest));
}

main().catch(function (e) { console.error('FAILED: ' + e.message); process.exit(1); });
