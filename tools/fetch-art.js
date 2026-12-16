/*
 * Fetch Zoom In's paintings from Wikimedia Commons, with their credits.
 *
 *   node tools/fetch-art.js            # every picture not yet on disk
 *   node tools/fetch-art.js zi-07.jpg  # just this one (re-fetched)
 *   node tools/fetch-art.js --credits  # rewrite the credits only, no downloads
 *   node tools/fetch-art.js --meta     # ask Commons again about the files here
 *
 * A sibling of tools/fetch-images.js, which stays exactly as it is: that one
 * SEARCHES Commons for a clue picture; this one fetches the exact files named
 * in tools/zoom-in-art.json, because a painting is chosen by looking at it.
 *
 * For each picture it asks the Commons API for the file's licence and author
 * (never typed), accepts only public domain or CC0, and downloads a copy about
 * 1600 px on its long edge - enough for an 8x zoom on a projector, small
 * enough for a USB stick. An original under 1000 px on its long edge is turned
 * away, and a copy is never enlarged: macOS's `sips` only ever shrinks one
 * bigger than 1600 px, and re-encodes a copy over 500 KB at a lower JPEG
 * quality (normal, then low) to bring it down. What the API said is written to
 * tools/zoom-in-credits.json, and the Zoom In section of CREDITS.md is
 * rewritten from it, so the credits cannot drift from the files.
 *
 * Commons asks automated clients to be gentle: one request at a time, a pause
 * between them, a User-Agent that says what the tool is, and a long backoff
 * when it answers 429 (too many requests).
 */
'use strict';
const https = require('https');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const ART = path.join(__dirname, 'zoom-in-art.json');
const RECORD = path.join(__dirname, 'zoom-in-credits.json');
const IMAGES = path.join(ROOT, 'games', 'zoom-in', 'images');
const CREDITS = path.join(ROOT, 'CREDITS.md');
const LONG_EDGE = 1600;
const MIN_ORIGINAL = 1000;
const FALLBACK_WIDTH = 1280;
const MAX_BYTES = 500 * 1024;
const OK_LICENCE = /^public domain$|^pd|^cc0/i;
const UA = { 'User-Agent': 'AY-Bible-Games-fetch-art/1.1 (one-off fetch of public-domain paintings; Node.js)' };
const HEADING = '## Zoom In';

async function fetchBuffer(url, tries) {
  tries = tries || 0;
  try { return await fetchOnce(url); } catch (e) {
    if (!/HTTP 429/.test(e.message) || tries >= 4) { throw e; }
    await wait(60000 * (tries + 1));
    return fetchBuffer(url, tries + 1);
  }
}

function fetchOnce(url) {
  return new Promise((res, rej) => {
    https.get(url, { headers: UA }, (r) => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
        r.resume(); fetchOnce(new URL(r.headers.location, url).toString()).then(res, rej); return;
      }
      if (r.statusCode !== 200) { r.resume(); rej(new Error(url + ' -> HTTP ' + r.statusCode)); return; }
      const chunks = [];
      r.on('data', (c) => chunks.push(c));
      r.on('end', () => res(Buffer.concat(chunks)));
    }).on('error', rej);
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const text = (v) => (v && v.value ? String(v.value) : '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

async function info(title, width) {
  const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo'
    + '&iiprop=url|size|extmetadata' + (width ? '&iiurlwidth=' + width : '')
    + '&titles=' + encodeURIComponent(title);
  const body = (await fetchBuffer(url)).toString('utf8');
  let data;
  try { data = JSON.parse(body); } catch (e) { throw new Error('Commons said: ' + body.slice(0, 80)); }
  const page = Object.values(data.query.pages)[0];
  if (!page.imageinfo) { throw new Error(title + ' is not on Commons'); }
  return page.imageinfo[0];
}

// What Commons says about a file: who made it, when, what it is called, and
// under what licence. Only public domain or CC0 is accepted.
function described(work, meta) {
  const em = meta.extmetadata || {};
  const licence = text(em.LicenseShortName);
  if (!OK_LICENCE.test(licence)) { throw new Error(work.commons + ': licence is "' + licence + '"'); }
  return {
    file: work.file,
    commons: work.commons,
    page: meta.descriptionurl,
    title: text(em.ObjectName).replace(/(title|label) QS:.*$/, '').trim(),
    author: text(em.Artist),
    date: text(em.DateTimeOriginal).replace(/date QS:.*$/, '').trim(),
    licence: licence,
    original: meta.width + 'x' + meta.height,
  };
}

// The long edge of a JPEG on disk, as sips reads it.
function longEdge(file) {
  const out = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file], { encoding: 'utf8' });
  return Math.max.apply(null, (out.match(/pixel(?:Width|Height): (\d+)/g) || []).map((m) => +m.split(': ')[1]));
}

async function one(work) {
  const meta = await info(work.commons);
  const record = described(work, meta);
  if (Math.max(meta.width, meta.height) < MIN_ORIGINAL) {
    throw new Error(work.commons + ' is only ' + record.original + ', too small to zoom 8x');
  }
  const landscape = meta.width >= meta.height;
  const width = landscape ? Math.min(LONG_EDGE, meta.width)
    : Math.min(meta.width, Math.round(LONG_EDGE * meta.width / meta.height));
  await wait(5000);
  const sized = await info(work.commons, width);
  const dest = path.join(IMAGES, work.file);
  // A picture no bigger than asked for is fetched as itself: the image server
  // turns away the "unscaled thumbnail" address it would otherwise give.
  const scaled = sized.thumburl && sized.thumbwidth < meta.width;
  // The tracking query Commons now adds to these addresses is dropped: the
  // file is the same without it.
  const from = (scaled ? sized.thumburl : meta.url).split('?')[0];
  let buf;
  try { buf = await fetchBuffer(from); } catch (e) {
    // Commons' image server may keep refusing a full-size original to a script
    // while it serves thumbnails: then take its 1280 px thumbnail, a real
    // downscale (still over 1000 px), never an enlargement.
    if (/\/thumb\//.test(from) || !/HTTP 429/.test(e.message) || meta.width <= FALLBACK_WIDTH) { throw e; }
    await wait(15000);
    const smaller = await info(work.commons, FALLBACK_WIDTH);
    await wait(5000);
    buf = await fetchBuffer(smaller.thumburl.split('?')[0]);
  }
  fs.writeFileSync(dest, buf);
  // Commons hands out thumbnails in fixed steps, so bound the long edge here -
  // only ever downwards: `sips -Z` would happily blow a small copy up.
  if (longEdge(dest) > LONG_EDGE) {
    execFileSync('sips', ['-Z', String(LONG_EDGE), dest, '--out', dest], { stdio: 'ignore' });
  }
  for (const quality of ['normal', 'low']) {
    if (fs.statSync(dest).size <= MAX_BYTES) { break; }
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', quality, dest, '--out', dest],
      { stdio: 'ignore' });
  }
  record.bytes = fs.statSync(dest).size;
  return record;
}

function creditsSection(record, works) {
  const byFile = {};
  record.forEach((r) => { byFile[r.file] = r; });
  const rows = works.filter((w) => byFile[w.file]).map((w) => {
    const r = byFile[w.file];
    return '| `' + r.file + '` | [' + r.commons.replace(/^File:/, '').replace(/\|/g, '') + '](' + r.page
      + ') | ' + r.author.split(' \u2013 ')[0].replace(/\|/g, '').slice(0, 80) + ' | ' + r.licence + ' |';
  });
  return [HEADING, '',
    'The paintings in `games/zoom-in/images/`, each copied from Wikimedia Commons at no more than',
    '1600 px on its long edge (never enlarged) by `tools/fetch-art.js`, which also wrote the author and licence',
    'below from what Commons says about the file (`tools/zoom-in-credits.json`).', '',
    '| File | Source | Author | Licence |', '|---|---|---|---|'].concat(rows).join('\n') + '\n';
}

// The Zoom In section is replaced where it stands - up to the next "## "
// heading or the end - so a section another game adds after it is kept. With
// no section yet, it goes at the end.
function writeCredits(record, works) {
  const now = fs.readFileSync(CREDITS, 'utf8');
  const at = now.indexOf('\n' + HEADING + '\n');
  if (at === -1) {
    fs.writeFileSync(CREDITS, now.replace(/\n*$/, '\n') + '\n' + creditsSection(record, works));
    return;
  }
  const next = now.indexOf('\n## ', at + 1);
  const head = now.slice(0, at).replace(/\n*$/, '\n');
  const tail = next === -1 ? '' : '\n' + now.slice(next + 1);
  fs.writeFileSync(CREDITS, head + '\n' + creditsSection(record, works) + tail);
}

async function main() {
  const art = JSON.parse(fs.readFileSync(ART, 'utf8'));
  const record = fs.existsSync(RECORD) ? JSON.parse(fs.readFileSync(RECORD, 'utf8')).files : [];
  const args = process.argv.slice(2);
  fs.mkdirSync(IMAGES, { recursive: true });
  if (args.indexOf('--meta') !== -1) {
    // Ask Commons again about the files already here, without downloading.
    for (const work of art.works) {
      const i = record.findIndex((x) => x.file === work.file);
      if (i === -1) { continue; }
      const r = described(work, await info(work.commons));
      r.bytes = record[i].bytes;
      record[i] = r;
      console.log('  meta  ' + work.file + '  ' + r.date + '  ' + r.author.slice(0, 40));
      await wait(5000);
    }
  } else if (args.indexOf('--credits') === -1) {
    const wanted = args.filter((a) => a.charAt(0) !== '-');
    for (const work of art.works) {
      const there = fs.existsSync(path.join(IMAGES, work.file));
      if (wanted.length ? wanted.indexOf(work.file) === -1 : there) { continue; }
      try {
        const r = await one(work);
        const i = record.findIndex((x) => x.file === r.file);
        if (i === -1) { record.push(r); } else { record[i] = r; }
        console.log('  ok    ' + work.file + '  ' + Math.round(r.bytes / 1024) + ' KB  ' + r.licence + '  ' + r.author);
      } catch (e) {
        console.log('  MISS  ' + work.file + '  ' + e.message);
      }
      await wait(15000);
    }
  }
  // Only what the deck uses, in the deck's order.
  const files = art.works.map((w) => w.file);
  const kept = files.map((f) => record.filter((r) => r.file === f)[0]).filter(Boolean);
  fs.writeFileSync(RECORD, JSON.stringify({
    note: 'Written by tools/fetch-art.js from the Commons API. Do not edit by hand.',
    files: kept }, null, 1) + '\n');
  writeCredits(kept, art.works);
  console.log(kept.length + ' credited');
}

main().catch((e) => { console.error('FAILED: ' + e.message); process.exit(1); });
