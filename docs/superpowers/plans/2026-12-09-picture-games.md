# Plan — the picture games (Emoji Stories, Zoom In)

Branch `picture-games`. Design: `docs/superpowers/specs/2026-12-09-eight-games-design.md`
sections 3 and 4. English only, both under *Guess from the screen* (`guess`).

## Emoji Stories (`games/emoji-stories/`, ids `es-NNN`)

- New screen type `emoji` (my call: the idle `text` renderer has one beat and
  sets its prompt at 5.5vmin; this needs three beats and glyphs far larger, so a
  type of its own leaves `text` exactly as it is). Stages: 0 the category and
  the emoji line; 1 adds the hint; 2 the answer and reference (the line stays).
- Variant fields `emoji` (array, one sequence per entry) and `hint`, added to
  `VARIANT_KEYS` and `normalizeVariant`; `category` already exists.
- `tools/fetch-emoji-list.js` fetches Unicode's `emoji-test.txt` for 13.0 and
  commits its fully-qualified lines (`tools/emoji-13.0-fully-qualified.txt`).
- `tools/emoji-stories-proofs.json`: per card the passage, the verses that
  prove the answer (needles) and, for every emoji, the words it stands for
  (needles) — all in the cited passage. `tools/fetch-picture-verses.js` fetches
  them from getBible into `tools/emoji-stories-source.json`.
- Tests (`tests/emoji-stories.test.js`): validates; ~50 cards, mix of
  difficulty and categories; every emoji fully-qualified in the 13.0 list, no
  skin-tone or gender modifiers; every answer and every emoji's needles in the
  fetched passage; ref formatted from the fetched book name and the proof span;
  hint and emoji never contain the answer; views per stage; GM row; registration.

## Zoom In (`games/zoom-in/`, type `zoom`, ids `zi-NN`)

- New type `zoom`: stages 0-3 are 8x, 4x, 2x, 1x on the deck's `focus: [x, y]`
  (fractions of the picture), stage 4 the answer. Each view carries `zoom` and
  `points` (4, 3, 2, 1; 1 at the answer). Paint scales the picture about the
  focus point (transform-origin there, so the frame is never left empty) and
  animates from the scale it last drew for the same picture, under a second,
  reusing the decoded image so nothing flashes.
- boot.js: `teamAward` learns the `zoom` kind — awards `view.points` once per
  picture, tagged with the puzzle id; `undoBoard` reopens a zoom picture by its
  tag. Every other kind awards exactly what it did. `currentView()` also returns
  the zoom view at its CURRENT stage; the board-only keys ignore it.
- `tools/fetch-art.js` (a sibling of fetch-images.js, which is untouched) fetches
  named Commons files listed in `tools/zoom-in-art.json` at about 1600 px long
  edge, records licence and author from the API into the same file, and writes
  the Zoom In section at the end of CREDITS.md.
- Stories proved against getBible text the same way (`tools/zoom-in-proofs.json`
  -> `tools/zoom-in-source.json`).
- Tests (`tests/zoom-in.test.js`): validates; ~30 pictures; every image on disk,
  under ~500 KB, credited, public domain; focus in range; views per stage with
  their zoom and points; award / undo by running the pure functions; GM row
  shows story, ref, title and artist; registration.

## Shared files (my block at the end of each list)

games.js, gm.html, tools/validate.js, core/normalize.js, core/views.js,
core/paint.js, core/theme.css, core/gm.js, core/boot.js, tests/views.test.js.

Every new test is mutation-checked; full suite green before every commit.
