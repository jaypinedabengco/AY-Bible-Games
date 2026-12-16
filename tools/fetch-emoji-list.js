/*
 * Fetch the list of emoji that existed in Unicode Emoji 12.0.
 *
 *   node tools/fetch-emoji-list.js
 *
 * THE ONLY ONLINE STEP for Emoji Stories' emoji, run by hand, rarely. An older
 * projector laptop draws an emoji only if its font knows it, so the deck keeps
 * to Emoji 12.0 or older (Windows 10's emoji font stops about there; 13.0
 * glyphs such as a rock or a coin came with Windows 11) - and which emoji those are is FETCHED from Unicode's
 * own emoji-test.txt for that version, never remembered.
 *
 * Writes tools/emoji-12.0-fully-qualified.txt: a short header (where it came
 * from, its version line, the SHA-256 of the whole file as fetched) and then
 * its group and subgroup headings and every `fully-qualified` line of it,
 * verbatim, except those carrying a skin
 * tone (U+1F3FB to U+1F3FF): the deck may not use one, so leaving them out
 * halves the file and makes the rule part of the list. That is everything the test
 * (tests/emoji-stories.test.js) needs, and it is committed so the test works
 * offline. If the file does not say it is version 12.0, this stops without
 * writing anything.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');

const URL = 'https://unicode.org/Public/emoji/12.0/emoji-test.txt';
const OUT = path.join(__dirname, 'emoji-12.0-fully-qualified.txt');

function get(url) {
  return new Promise(function (resolve, reject) {
    https.get(url, { headers: { 'User-Agent': 'AY-Bible-Games/1.0 (church game)' } }, function (res) {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        get(new (require('url').URL)(res.headers.location, url).toString()).then(resolve, reject);
        return;
      }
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

async function main() {
  const raw = await get(URL);
  const text = raw.toString('utf8');
  const version = (text.match(/^# Version: (.*)$/m) || [])[1];
  if (version !== '12.0') { throw new Error('expected "# Version: 12.0", got ' + JSON.stringify(version)); }
  const all = text.split('\n').filter(function (l) { return /; fully-qualified\s+#/.test(l); });
  if (all.length < 2500) { throw new Error('only ' + all.length + ' fully-qualified lines'); }
  // The group and subgroup headings are kept, in place, so a test can tell an
  // emoji that draws a face or a person from one that draws a thing.
  const lines = text.split('\n').filter(function (l) {
    if (/^# (sub)?group: /.test(l)) { return true; }
    return /; fully-qualified\s+#/.test(l) && !/\b1F3F[B-F]\b/.test(l.split(';')[0]);
  });
  const kept = lines.filter(function (l) { return l.charAt(0) !== '#'; }).length;
  const sha = crypto.createHash('sha256').update(raw).digest('hex');
  const header = [
    '# The fully-qualified lines of Unicode emoji-test.txt, version 12.0, verbatim,',
    '# leaving out every line with a skin tone (U+1F3FB to U+1F3FF): ' + (all.length - kept) + ' of ' + all.length + '.',
    '# Its "# group:" and "# subgroup:" headings are kept where they stand.',
    '# Source: ' + URL,
    '# Version: ' + version,
    '# SHA-256 of the whole file as fetched: ' + sha,
    '# Written by tools/fetch-emoji-list.js - do not edit by hand.',
  ];
  fs.writeFileSync(OUT, header.concat(lines).join('\n') + '\n');
  console.log('wrote ' + kept + ' fully-qualified emoji to ' + path.relative(process.cwd(), OUT));
}

main().catch(function (e) { console.error('FAILED: ' + e.message); process.exit(1); });
