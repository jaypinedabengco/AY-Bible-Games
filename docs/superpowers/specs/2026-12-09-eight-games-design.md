# Eight more games

## Why

Jay asked for "other fun church related games", was shown eight, and said
"Make them all". The eight cover what the site is missing: **team games**
(only three today), games that put a **real Bible in people's hands**, a
**calm closer** for the end of a night, and one that is **musical and
Adventist** — the hymnal.

Jay then said "proceed" to my picks on the one open question, so every call
below that is not quoted from Jay is mine, marked as such, and open to
correction.

## Who and where

Unchanged from every other game here: an Adventist Youth group at San
Fernando Adventist Church, **20 to 30 youth in a small hall**, one projector,
one driver at the laptop. Filipino church. Nobody needs a phone.

## Goals

- All eight games playable, each on its own the moment it lands.
- Every game reuses the engine: start screen, rounds, language picker where it
  has one, teams and the night scoreboard, Game Master page, validator.
- Built in parallel and shipped as five pull requests to `main`, each
  playable on its own (my call; Jay asked to "finish as many as you can"):
  1. **Disappearing Verse** and **Sword Drill** — the verse games
  2. **Emoji Stories** and **Zoom In** — the picture games
  3. **Two Truths and a Lie** and **Bible Taboo** — team games
  4. **Bible Jeopardy** — its board is the largest single piece
  5. **Name That Hymn** — its sources are the least certain

## Non-goals

- Tagalog for every game. **My call, which Jay accepted with "proceed":**
  English for all eight; Sword Drill and Disappearing Verse also in Tagalog,
  from the public-domain 1905 Ang Dating Biblia that Pass It Down already uses.
  Taboo, Two Truths and Jeopardy are writing-heavy and Taboo does not
  translate (its banned words would have to be re-chosen), so they are English.
- Buzzers, phones, printed cards, or props beyond the youth's own Bibles.
- Changing how any existing game behaves.

## Anti-goals — a game that does these has failed even if it works

- **States a Bible fact from memory.** Every fact on screen is fetched and
  referenced (see *Content accuracy*). This includes a hymn's number and its
  notes.
- **Embarrasses or singles someone out.** Describers and readers are
  volunteers or rotate; nothing asks one person to perform alone something
  they would dread. A lie in Two Truths is never mocking.
- **Shows anything unfit for a church hall.** Zoom In's art has no gore and no
  nudity; Emoji Stories never draws God or Jesus as a face.
- **Lets one game swamp the night's scoreboard.** Points stay on the same
  scale as the other team games (see Jeopardy).
- **Touches `games/object-trail/` or `package.json`.** Jay has uncommitted work
  in both.

## Constraints carried from the project

- Works from a USB stick over `file://` and from a GitHub Pages subpath: plain
  `<script>` tags, relative paths, no runtime `fetch()`, no build step, no
  dependencies. Nothing fetched at build time ships except the data it yields.
- `core/*.js` and inline page scripts are ES5; tests are Node.
- Text sized in `vmin` is also capped in `vw` (`font-size: min(Xvmin, Yvw)`,
  bare `vmin` fallback first). Layout is measured in the real page at
  1920×1080, 1600×900, 1280×720 and 1024×768.
- Nothing strobes or flashes. Audio never blocks play.
- Tests are mutation-checked.
- Pull requests go directly to `main`.

## Approaches considered

**A. Each game is a deck plus a screen type on the existing engine — chosen.**
The same approach every game since the rebuild has used: `views.js` says what
each stage shows, `paint.js` draws it, `boot.js` drives it. Free start screen,
rounds, teams, Game Master page and validator. Where a game needs state
outside the stage machine (Jeopardy's board), it follows the pattern Top
Answers set: a pure object exported from `boot.js`, tested by running it.

**B. Jeopardy as a stand-alone page like the Tools.** Considered because a
board is not "reveal in stages". Rejected: it would lose the Game Master page,
the validator and the language-free start screen for no gain — Top Answers
already proved a board fits the engine.

**C. One shared "quiz" screen type for Two Truths, Taboo and Jeopardy's
clues.** Rejected: the three differ in exactly the parts a shared type would
have to switch on (three statements and a lie; a word and four banned words; a
clue and a value), so it would be three types behind one name.

## Shared pieces

**Verse text.** Sword Drill and Disappearing Verse both need verse text in KJV
and the 1905 Tagalog, fetched from `api.getbible.net/v2/` exactly as Pass It
Down does (`tools/fetch-pass-it-down.js`). One fetch tool serves both decks
(builder's call whether it generalises the existing script or is a sibling);
Pass It Down's output must not change.

**Points with a value.** `core/teams.js` `award(night, team, points, tag)`
already takes a number of points. Zoom In and Jeopardy award more than one
point per press; every other game keeps awarding one.

**A new front-page group, "Into the Word"** (my call): *Open your Bibles. Find
it fast, learn it by heart.* Sword Drill and Disappearing Verse go there.
Emoji Stories, Zoom In and Name That Hymn go under *Guess from the screen*;
Two Truths, Taboo and Jeopardy under *Team games*.

## The games

### 1. Disappearing Verse

The whole room reads a memory verse aloud together. Each press hides more of
its words; the room reads it again, filling the gaps from memory, until every
word is gone and they say it by heart. Then the whole verse comes back.

- A new `fade` screen type. Stages: the full verse and reference, *Read it
  together*; four hiding stages (a quarter, half, three quarters, all of the
  words hidden); the full verse again, *Did you have it?*
- A hidden word becomes a blank the width of the word, so the shape of the
  line stays. Punctuation stays visible.
- Which words hide is **deterministic per verse** (seeded by the puzzle id), so
  going back and forward shows the same blanks, and each stage hides a superset
  of the last.
- About 30 well-known memory verses, including verses this church holds dear
  (the fourth commandment, Revelation 14:12, John 14:1-3, 3 John 2), all
  fetched. A passage is at most two verses and about 50 words, so it reads at
  the back of the hall.
- English and Tagalog. Evergreen (`remembers: false`: a verse is learned by
  repeating it). `teams: false`. A round defaults to 5 verses.

### 2. Sword Drill

The old Pathfinder drill. Everyone holds a closed Bible up. The screen shows a
reference; the first to find it stands and reads it aloud.

- A new `drill` screen type. Stages: **Attention — Bibles closed, held high**;
  **Charge!** with the reference big and a 30-second countdown (beeps and shows
  TIME! at zero; does not advance itself); the verse text, so the room can
  check the reader, with the line *Your Bible may word it differently*.
- Two kinds of card: a **verse** (*John 3:16*) and a **book** (*Find the book
  of Obadiah* — open to any page of it), the second for younger or newer
  readers. A book card's last stage names the book's place in the Bible
  (testament, neighbours) instead of verse text.
- About 60 verse cards spread across the whole Bible and 15 book cards.
  Difficulty is how hard the book is to find, not how famous the verse is:
  Psalms and John are 1, Habakkuk and Philemon are 3. Verses are chosen to be
  worth reading aloud. All text fetched.
- English and Tagalog (the reference is the same in any Bible; the language
  sets the reveal text). Teams allowed: the driver presses the first finder's
  team. Remembers what has been asked (the default).

### 3. Emoji Stories

A Bible story, person or parable told in emoji. 🐟🌊🙏 — Jonah.

- Stages: the category (*A story*, *A person*, *A parable*) and the emoji
  line; a hint (the book, or one word); the answer and its reference.
  Builder's call whether this is a new type or the idle `text` renderer.
- **Every emoji must match the text's own wording**: a great fish is 🐟, not
  🐋. The emoji line must not spell the answer, and must not point harder at
  somebody else in the deck (rule 5 of `docs/future-games.md`).
- Emoji only from Unicode 13 or older, so an older projector laptop draws them.
  No skin-tone or gender modifiers. Never God or Jesus as a face.
- About 50 cards, each with a verified reference. English. Remembers. Teams
  allowed.

### 4. Zoom In

A famous painting of a Bible scene, so close up it is a smudge. Each press
pulls back; the first team to name the story scores — more points the earlier
they get it.

- A new `zoom` screen type. Stages: 8×, 4×, 2× and 1× zoom on a focal point
  the deck gives for each picture; then the answer and reference. The pull-back
  is a smooth CSS transform under a second; nothing flashes.
- Pressing a team key awards the current level's value: **4, 3, 2, 1**
  points; 1 at the answer stage. One award per picture (as Top Answers awards
  a board once); Backspace undoes it.
- About 30 public-domain works from Wikimedia Commons — Doré's 1866 Bible
  engravings, Schnorr von Carolsfeld's *Bible in Pictures*, Tissot — fetched
  with `tools/fetch-images.js` and credited in `CREDITS.md`. Each must show its
  story unmistakably at 1×, carry no caption or lettering in the zoomed frames,
  and pass the church-hall rule. Each story is verified with its reference.
- English. Remembers. Teams allowed.

### 5. Two Truths and a Lie

A Bible person and three statements about them. Two are true; one is not.

- A new `truths` screen type. Stages: the person and three numbered
  statements; a 15-second countdown, *Vote — hold up 1, 2 or 3 fingers* (teams
  agree one number); the reveal — the lie marked **LIE**, each truth with its
  reference. The driver presses every team that was right.
- **A truth** is a fact fetched and referenced, in our own words.
- **A lie** is about the same person, plausible, and **contradicted by a cited
  verse** — never merely something the Bible is silent about, and never a
  popular misreading some Bibles word differently (no "swallowed by a whale").
  The Game Master page shows the verse that contradicts it.
- The lie's position is fixed in the deck and balanced across 1, 2 and 3; the
  validator checks the balance.
- About 40 people. English. Remembers. Teams allowed (and the natural way to
  play).

### 6. Bible Taboo

The describer sees a word and four words they may not say. Their team sits
with backs to the screen; every other team watches and shouts **Buzz!** if a
banned word slips out.

- A new `taboo` screen type. Stages: *Next describer to the front — your team,
  backs to the screen*; the word, its four banned words and a 45-second
  countdown (beeps at zero, does not advance); the word for everyone. The
  driver presses the team's key if they got it. One card per turn, teams
  taking turns — the host says whose turn, as in Reverse Charades.
- **Every banned word appears in the cited passage**, so each card is
  checkable against the text, and the word itself is never also a banned word.
  The describer may also not say the word or any part of it (the screen says
  so).
- About 80 cards: people, places, objects and events. English.
  `remembers: false` (a turn is a performance). `teams: 'required'`.

### 7. Bible Jeopardy

A board of five categories, five clues each. Teams take turns choosing.

- A new `jeopardy` board. The board is one puzzle; a round is one board.
  - The board screen shows the categories and the tile values; used tiles go
    dark. The driver chooses with the arrow keys and Enter, or clicks a tile.
  - An opened tile shows its clue; Space reveals the answer and reference; a
    team key awards the tile's value; Space returns to the board.
  - One tile per board is a **Double**: it says *DOUBLE!* before the clue and
    awards twice its value.
  - When every tile is used the board says so and shows the night's standings.
- **Tiles are worth 1 to 5, not 100 to 500.** The scoreboard is shared by the
  whole night, and hundreds would swamp every other game. No deductions for a
  wrong answer.
- **Board state lives outside the stage machine**, as Top Answers' does: which
  tiles are used and awarded, per board id, in a pure object exported from
  `boot.js`. Backspace undoes the last award like any other score change.
- Six boards to start. Clues come preferably from facts this repository has
  already verified (`tools/bible-questions.json`, Who Said It?, Who Did It?,
  Name the Place, Higher or Lower, the chronology), each keeping its
  reference; new clues follow the accuracy rule. Builder's call whether boards
  are generated from those sources or written by hand.
- English. Remembers per board. `teams: 'required'`.

### 8. Name That Hymn

The laptop plays the opening notes of a hymn from the Seventh-day Adventist
Hymnal. Who can name it first?

- A new `hymn` screen type. Stages: the first few notes; more notes; the whole
  first phrase; then the title, its number in the SDA Hymnal (1985) and the
  first line of the words. **P** plays the current stage's notes again. The
  melody is a single clean voice through `core/sound.js`, which already plays
  tunes stored as data (MIDI pitch and length per note); the hymn melodies are
  added as data in that format.
- **Only hymns whose tune and words are both in the public domain** —
  published before 1929, with composer and author dead more than 70 years.
- **The notes are fetched, not recalled**: converted by a tool script from a
  public-domain score (MusicXML, ABC or MIDI from a source such as CPDL, IMSLP,
  Mutopia or Wikisource). hymnary.org refuses scripts, so it cannot be the
  source. **The hymn number is cited from a fetched index of the 1985
  hymnal.** If no index can be fetched, the numbers are left off and Jay checks
  them against the church's own hymnal before they are added.
- About 25 hymns. English. Remembers. Teams allowed.
- If no usable melody source can be fetched, the game ships **parked** on the
  front page with the reason written in its deck, rather than with notes from
  memory.

## The Game Master page

| Game | The Game Master sees |
| --- | --- |
| Disappearing Verse | the full verse and reference |
| Sword Drill | the reference and the full verse (or the book's place) |
| Emoji Stories | the answer and reference |
| Zoom In | the story, reference and the work's title and artist |
| Two Truths | which is the lie, and the verse that contradicts it; each truth's reference |
| Taboo | the word and its banned words |
| Jeopardy | every clue on the board with its answer, value and reference; which tile is the Double |
| Name That Hymn | title, hymnal number, first line |

## Content accuracy

- **Every Bible fact is fetched, not recalled**, from
  `api.getbible.net/v2/<translation>/<book-number>/<chapter>.json` (KJV, WEB;
  `tagalog` for the 1905 Ang Dating Biblia). Each fact carries a `ref`.
- Where translations disagree on the word that matters, the answer carries both
  forms, as elsewhere in this project.
- Hymn notes, hymn numbers and the credits of every picture are sourced the
  same way: fetched and recorded, never remembered.
- Opinion content (Taboo's choice of banned words, Two Truths' lie) is not a
  fact claim, but its premises are, and each is checked against its passage.

## Left to the builder

- Exact colours and sizes, within the sizing and no-strobe rules.
- The wording of every card, within the anti-goals.
- Exact deck sizes, near the numbers above.
- New screen type or an existing type with a field, where this design leaves
  it open, provided the existing games are untouched and the result is tested.
