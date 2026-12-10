# Bible Jeopardy — build plan (branch `bible-jeopardy`)

Design: section 7 of `docs/superpowers/specs/2026-12-09-eight-games-design.md`.

## Shape

- One puzzle is one board (`bj-NN`, type `jeopardy`): five categories, tiles
  worth 1 to 5, one tile marked `double`. A round is one board
  (`sessionSize: 1`), English, `teams: 'required'`, remembers per board.
- The stage machine sees two screens per board: 0 = the board (every
  sub-screen of it), 1 = the night's standings. Everything that happens on
  the board — the cursor, which tile is open, DOUBLE! / clue / answer, which
  tiles are used and who was given each — lives OUTSIDE the machine, in a
  pure state object per board id exported from `core/boot.js`
  (`BibleGames.boot.jeopardy`), as Top Answers' boards do.
- Keys: on the board grid the arrows move a visible cursor and Enter (or
  Space) opens the tile; ArrowLeft keeps its engine name `back`, and boot
  turns it into "cursor left" only while the grid is showing. Elsewhere in a
  board ArrowLeft steps back one sub-screen. ArrowUp/Down/Right and Enter go
  in a separate grid-key table in `core/controls.js` that only a game
  supplying grid actions answers to, so no existing game's keys change.
  A click on a tile opens it (the click event now reaches `advance`).
- A team key on an open tile (clue or answer) awards its value, twice it on
  the Double, once per tile, tagged `bj-NN:<category>:<value>`; Backspace
  takes it back and reopens that tile's award. No deductions.

## Tasks (test-first, mutation-checked)

1. Engine — pure state (`tests/bible-jeopardy-engine.test.js`): fresh, move
   (clamped), open, step, stepBack, award (value, Double x2, once per tile,
   tag), undo reopening exactly that tile, complete, merge (a sub-screen's
   view carries only what that sub-screen may show), standings.
2. Engine — wiring: `views.js` `byType.jeopardy`, `paint.js` branch + CSS
   (`bj-` classes), `normalize.js` (`categories`, `double`), `validate.js`
   (TYPES + checks), `gm.js` (working + `jeopardy` rows), `gm.html` block,
   `controls.js` grid keys, `boot.js` legend + size option of 1,
   `tests/views.test.js` probe. Tests: controls (no existing key changes),
   validate, gm rows, paint (no hidden text in the page), legend.
3. Content: `tools/bible-jeopardy-boards.json` (hand-written: every tile with
   its clue, answer, ref, where it came from, and the verses + needles that
   prove it), `tools/fetch-bible-jeopardy.js` -> `tools/bible-jeopardy-source.json`,
   `tools/make-bible-jeopardy.js` -> `games/bible-jeopardy/deck.js`. Clues
   reuse facts the repo already holds (bible-questions.json, Who Did It?,
   Who Said It? refs re-quoted in the fetched KJV, Name the Place,
   numbers.json) keeping each source's ref. Tests
   (`tests/bible-jeopardy.test.js`): deck = generator output; every needle in
   the fetched verse; every answer form in the cited text; numbers parsed from
   the KJV words; source cross-checks; no clue repeated; clue <= 120 chars;
   nothing shown before the answer contains it; one Double per board.
4. Page + registration: `games/bible-jeopardy/index.html`, `games.js`,
   `gm.html`. Browser check at 1920x1080, 1600x900, 1280x720, 1024x768 and
   over `file://`.
