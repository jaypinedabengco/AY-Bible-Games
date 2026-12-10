# Two Truths and a Lie, and Bible Taboo — plan

Design: `docs/superpowers/specs/2026-12-09-eight-games-design.md`, sections 5
and 6. Branch `truths-and-taboo`. English only. Both under *Team games*.

## Two Truths and a Lie (`games/two-truths/`, type `truths`, ids `tt-NNN`)

Files: `core/views.js` (byType.truths), `core/paint.js` (branch, inPlace),
`core/theme.css` (`tt-` classes), `core/normalize.js` (`statements`, `lie`),
`tools/validate.js` (TYPES, checkVariant, the lie-position balance),
`core/gm.js` (workingOf), `core/boot.js` (a team scores once per card),
`tests/views.test.js` (probeFor), `games/two-truths/{deck.js,index.html}`,
`tools/fetch-two-truths.js`, `tools/two-truths-source.json`, `games.js`,
`gm.html`, `tests/two-truths.test.js`.

1. View: three stages — the person and three numbered statements; the same
   with *Vote — hold up 1, 2 or 3 fingers* and a 15 s countdown (no
   advanceAtZero); the reveal, the lie marked LIE and every statement with its
   reference. Which one is the lie, and any reference, are left OUT of the view
   before the reveal. Test: stage count, countdown, nothing leaks at 0 and 1.
2. Scoring: a team key on a Two Truths card gives +1 tagged with the card id,
   and only once per team per card (another team may still score); Backspace
   takes it back and frees that team. Pure function in boot.js, tested by
   running it. Test: once, other team, undo, other cards untouched, plain
   games still +1 each press.
3. Validator: `truths` needs a person, exactly three statements with text and
   ref, and `lie` 1-3; a deck of 6+ truths cards has no lie position above 40%.
4. Deck: ~40 people. Every truth proved by needles in a fetched verse; every
   lie carries the fetched verse that contradicts it, with needles showing the
   contradiction, and a `fix` sentence for the Game Master. Tests: every proof
   fetched, every needle present, every shown ref equals the fetched book and
   verses, the source is exactly what is cited, the balance, ids, settings.
5. Registration (games.js, gm.html), Game Master working, page.

## Bible Taboo (`games/bible-taboo/`, type `taboo`, ids `tb-NNN`)

Files: as above plus `tools/fetch-bible-taboo.js`,
`tools/bible-taboo-source.json`, `tests/bible-taboo.test.js`.

1. View: three stages — *Next describer to the front*, your team backs to the
   screen (the word is NOT in the view); category, the word, its four banned
   words, the rule (not the word or any part of it) and a 45 s countdown (no
   advanceAtZero); the word and its reference for everyone.
2. Validator: `taboo` needs a category and four distinct banned words, none
   the word itself.
3. Deck: ~80 cards (people, places, objects, events), `teams: 'required'`,
   `remembers: false`. Every banned word found as a word in the card's cited,
   fetched passage; never the word or a part of it; no two banned words the
   same word inflected; a person's or place's name is itself in the passage.
4. Registration, Game Master working (the banned words), page.

## Checks

Full `npm test` before every commit; every new content or behaviour test
mutation-checked (break it, watch it fail, edit it back). Pages checked at
1920×1080, 1600×900, 1280×720, 1024×768 and over `file://`.
