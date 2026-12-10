# Name That Hymn — build plan

Design: `docs/superpowers/specs/2026-12-09-eight-games-design.md`, section 8.
Branch `name-that-hymn`. Screen type `hymn`, ids `nh-NN`, group `guess`.

## Sources (checked before planning: all three can be fetched by script)

- **Notes — the Open Hymnal Project** (`https://openhymnal.org/`), edition
  2026.11: one ABC file of every hymn (`OpenHymnal2026.11.abc`). Its copying
  page puts the project's own work in the public domain, and every score says
  its own copyright status (`C: copyright: public domain.`) and carries the
  composer's, author's and translator's dates (`%OHCOMPOSER Dykes, John
  Bacchus (1823-1876)`). The melody is the first voice (`S1V1`) with verse 1
  under it (`w:`).
- **Hymn numbers — the Advent Hymnals project's 1985 hymnal index**, on GitHub:
  `adventHymnals/seventh-day-adventist-hymnal-v4` `01.indices/index.md` (695
  numbered titles) and its per-hymn files (verse 1, line by line).
- **Cross-check that the tune is the hymnal's tune** — the same project's
  practice-player data, `adventHymnals/player.adventhymnals.org`
  `data/SDAH/<n>.json`: the 1985 hymnal's soprano line, note by note. Used
  ONLY to check; the deck's notes come from the Open Hymnal. A hymn whose
  first phrase does not match the hymnal's, interval for interval and in
  rhythm, is left out.
- hymnary.org refuses scripts; not used.

## Public-domain rule (checked by test, from the committed source)

Tune and words published before 1929 (years on the score's `C:` lines), and
composer, author and translator all died 1955 or earlier (more than 70 years
before 2026). A traditional melody or anonymous text has no death date and
passes on its publication year.

## Tasks

1. **Tools.** `tools/name-that-hymn-hymns.json` (the chosen pairs: hymnal
   number + Open Hymnal tune number). `tools/fetch-name-that-hymn.js` (the only
   online step) writes `tools/name-that-hymn-source.json`: each tune's ABC
   block, its hymnal index row, verse-1 lines, and the hymnal's soprano line.
   `tools/abc-melody.js` turns a tune's ABC into notes with verse-1 syllables
   (pure). `tools/make-name-that-hymn.js` builds `games/name-that-hymn/deck.js`
   deterministically.
   Tests: the parser on hand-made ABC (key signature, bar accidentals, ties,
   lengths, broken rhythm, triplets, lyric alignment with `*` `_` `-` `~`);
   committed deck == generator output; every deck note list equals the
   conversion of the committed ABC; the phrase's syllables spell the hymnal's
   first line(s); the phrase matches the hymnal's soprano in intervals and
   relative rhythm; number and title equal the committed index row; PD dates.
2. **Melody player** `core/melody.js`: `schedule(notes, bpm)` (pure: start and
   length of each note in seconds), `play(notes, bpm)`, `stop()`. One sine/
   triangle voice, never throws without AudioContext.
   Tests: schedule arithmetic, rests silent, play returns false with no
   AudioContext, play/stop with a fake AudioContext stops every node.
3. **Engine.** `hymn` in views (stages 0-3: 4 notes, 8 notes, whole first
   phrase, reveal title + "SDA Hymnal N" + first line), paint branch + `nh-`
   CSS, normalize keys (`notes`, `bpm`, `number`, `firstLine`), validate
   TYPES + checkVariant, gm.js workingOf, controls `p` -> `replay`, boot:
   `clearAuto()` stops the melody, `draw()` plays a hymn view's notes, `replay`
   action, legend `P`. Tests: view stages withhold title/number/first line
   before the reveal; notes per stage; probeFor shape; controls key; boot
   wiring (source checks like the existing music tests).
4. **Game.** `games/name-that-hymn/index.html`, deck, `games.js` entry,
   `gm.html` registration, CREDITS section. Browser check at four sizes and
   over `file://`.
