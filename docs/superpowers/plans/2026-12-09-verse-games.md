# Plan — the verse games (Disappearing Verse, Sword Drill)

Design: `docs/superpowers/specs/2026-12-09-eight-games-design.md`, sections 1
and 2. Branch `verse-games`. Pass It Down is the model throughout: fetch once,
commit the source, generate the deck deterministically, test that the committed
deck is exactly the generator's output and that every word on screen is the
fetched text.

## Tasks

1. **Shared verse fetch** — `tools/fetch-verses.js <game>` reads
   `tools/<game>-verses.json`, fetches KJV and `tagalog` chapters from
   getBible v2 by book number, cross-checks each English ref, and writes
   `tools/<game>-source.json`. `node tools/fetch-verses.js books` writes
   `tools/bible-books.json`: the 66 books in order, KJV and 1905 names, as
   getBible's `books.json` gives them. Aborts without writing on any failure.
   Pass It Down's fetch, list, source and deck are untouched.
   *Proof:* the deck tests check every quote against the committed source,
   and the book list against its own 66 entries (39 + 27, Malachi then
   Matthew).

2. **`fade` screen type** (Disappearing Verse) — `views.js` builds six
   screens: read it together; a quarter, half, three quarters, all hidden;
   the verse back. Which words hide is a seeded shuffle of the puzzle id, so
   it is the same every time and each stage hides a superset of the last.
   Punctuation stays; a blank carries its word's letter count so the paint
   keeps the width; a hidden word is not in the view at all.
   *Proof:* `tests/disappearing-verse.test.js` view tests — counts per stage,
   supersets, determinism, punctuation, no hidden word in the view, no
   countdown or auto-advance.

3. **`drill` screen type** (Sword Drill) — three screens: Attention (no
   reference), Charge! (the reference or the book, 30 s countdown, no
   advanceAtZero), then the verse text with "Your Bible may word it
   differently", or for a book card its place (testament, the books either
   side, its number of 66).
   *Proof:* `tests/sword-drill.test.js` view tests — nothing leaks before its
   stage, the clock is 30 and never advances, book cards show their place.

4. **Engine wiring** — `VARIANT_KEYS` + `normalizeVariant` (`book`,
   `bookPlace`), `validate.js` (TYPES + checks), `gm.js` `workingOf`,
   `views.test.js` `probeFor`, paint branches and `dv-` / `sd-` CSS.
   *Proof:* normalize, validate and gm tests for each new field and branch;
   the existing "nothing else advances itself" tests cover both new types.

5. **Decks** — `tools/make-disappearing-verse.js`, `tools/make-sword-drill.js`
   (deterministic, ids `dv-NN`, `sd-NNN`), pages, `games.js` entries in the new
   `word` group ("Into the Word", after `guess`, before `teams`), `gm.html`
   registration.
   *Proof:* deck tests (generator equality, source text, counts, difficulty
   rules, settings, registration) and `tests/pages.test.js`.

6. **Browser check** at 1920×1080, 1600×900, 1280×720, 1024×768, and once over
   `file://`.

Every new behaviour or content test is mutation-checked: break what it guards,
watch it fail, edit it back.
