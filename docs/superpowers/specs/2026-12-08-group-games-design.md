# Group games — the room moves, mixes and competes

## Why

Every game in this repository so far is a screen the room answers: a picture,
a quote, a map, a number. Three people shout and twenty-seven watch. Hot Potato
was the first to make the *room* the game — an object passes, music stops,
somebody performs — and it is the one Jay pushed hardest on, away from trivia
and towards something "so that it can really be reusable".

This is the next step in that direction: games where the whole room **moves,
mixes into groups, and competes in teams**, with the projector running the
show. Jay's words: "like group dynamics, not just hymns".

## Who and where

An Adventist Youth group at San Fernando Adventist Church: **20 to 30 youth in
a small hall**, one projector, one person driving with the spacebar. Filipino
church, so English and Tagalog both matter. Nobody needs a phone; nobody needs
props beyond what is already in a church hall.

That sizes everything below: groups of 2 to 6, two or three teams, lines of
eight to ten, four corners that are reachable in a few steps.

## Goals

- As many group-dynamic games as can be built well in one overnight run, each
  one playable on its own the moment it lands.
- Games that are **not used up by being played** wherever the design allows:
  a performance, a choice or a mix is different every time.
- Every game reuses the existing engine — the start screen, round length,
  language picker, Game Master page, deck validator, error screen.

## Non-goals

- A combined "party night" app. The front page already lists games; each new
  game is one more card on it.
- Buzzers, phones, or anything the room has to hold.
- Real-time anything beyond the timers the engine already owns.

## Anti-goals — a game that does these has failed even if it works

- **Embarrasses or singles someone out.** The same pastoral rule as Hot
  Potato: the screen lands on whoever it lands on, including the shyest person
  there. No card asks one person to perform alone something they would dread,
  and nothing comments on anyone's body, looks, family or faith.
- **Sidelines people for the whole game.** Elimination is allowed only inside a
  short round that resets — Four Corners — never across an evening.
- **States a Bible fact from memory.** Every fact on screen is fetched from the
  text and carries a reference (see *Content accuracy*).
- **Changes how an existing game behaves by default.** New shared features
  arrive switched off.
- **Touches `games/object-trail/` or `package.json`.** Jay has uncommitted work
  in both. Nothing in this branch edits them.

## Constraints carried from the project

- Runs from a USB stick over `file://` and from a GitHub Pages subpath: plain
  `<script>` tags, relative paths only, no `fetch()` at runtime, no build step,
  no dependencies.
- `core/*.js` and inline page scripts are **ES5**. Tests are Node and may use
  modern syntax. `tests/pages.test.js` enforces both.
- Any text sized in `vmin` is also capped in `vw` — `font-size: min(Xvmin, Yvw)`
  — with a bare `vmin` declaration before it as the fallback. `.masked` in
  `core/theme.css` is the pattern. This repository has shipped the single-axis
  version twice and clipped text both times.
- Nothing strobes or flashes. A dark hall, a bright projector, a room of young
  people.
- Audio never blocks play. With no sound at all, every timer still fires.
- Layout claims are **measured** in the real page served over HTTP, not
  reasoned about.
- Tests are **mutation-checked**. This project has produced nine tests that
  passed under the exact bug they existed to catch.
- Pull requests go **directly to `main`**: GitHub Pages builds only from there.

## Approaches considered

**A. Each game is a new screen type on the existing engine, with the shared
pieces in core — chosen.** A game is a deck of items, each with stages, driven
by the spacebar; `views.js` says what each stage shows, `paint.js` draws it,
`boot.js` drives it. Hot Potato proved the engine can carry a screen that moves
on its own and plays music. Every game inherits the start screen, rounds,
language picker, Game Master page, validator and error screen for free.

**B. Each game as its own page with its own loop.** Rejected for the reason it
was rejected for Hot Potato: it either duplicates most of `boot.js` or ships
without the start screen, round memory and Game Master view.

**C. One combined "youth night" page that runs everything.** Rejected: one large
thing that lands all at once or not at all. Separate games can ship one by one
and fail one by one.

## Shared piece 1 — the countdown

Most of these games need the room to have *a fixed time to do something*:
scramble into groups, walk to a corner, act out a word, line up.

A view may carry `countdown: N` (seconds). The screen shows a large, draining
countdown alongside whatever else the stage shows. At zero it shows **TIME!**
and plays one short tone. It does **not** advance unless the view also says
`advanceAtZero: true`, so the person driving keeps control by default.

`boot.js` owns the clock, exactly as it owns the Hot Potato delay: it is the
only place timers live, and every timer it starts is cleared at the top of
`draw()` and on every route out — the same rule that stopped the Hot Potato
music outliving its screen. The tone is a new `sound.beep()`, silent and
harmless when audio is unavailable.

Today any view that asks for a self-advancing clock also gets **music**. That
coupling has to break: Pass It Down hides its verse after fifteen seconds and
must do so in silence. Music becomes something a view asks for separately.

## Shared piece 2 — teams and a scoreboard

The start screen gains a **Teams** choice: *Off*, *2 teams*, *3 teams*. When
teams are on, a slim scoreboard sits along the top of every screen: **Team A**,
**Team B**, and **Team C** when there are three.

- **A**, **B**, **C** add a point to that team. **Backspace** undoes the last
  change. None of these keys is bound today.
- Scores persist in `localStorage` across games for the evening, so a youth
  night can run as a tournament across several games. The start screen shows
  the standing scores and a **New night** button that clears them.
- Every `localStorage` touch is wrapped: a browser that refuses storage still
  plays, with scores that last until the page closes.
- **Off by default, everywhere.** It is available on every game's start screen
  — including the existing ones, without editing their decks — and a deck that
  makes no sense with teams says `teams: false` to hide the choice. A deck that
  cannot be played without them says `teams: 'required'`: its choice offers
  only *2 teams* and *3 teams*, defaulting to 2.

**Storage.** One global key, `teams:night`, holds the night: the team count,
the scores, an undo log, and when the night began. The team count belongs to
the night, not to a game, because a tournament uses the same teams in every
game. Changing the count keeps existing scores; a team dropped from view keeps
its score in case it comes back. A required deck reached while the night is
*Off* plays with 2 teams **without** changing the saved choice.

**The evening ends by itself.** A night older than twelve hours is replaced by a
fresh one when a start screen is drawn, so last week's scores never greet this
week's group. **New night** on the start screen does the same on demand. The
start screen shows the standing scores and when the night began.

The scoring logic lives **inside `core/boot.js`**, as pure functions exported
on `BibleGames.boot.teams`, not in a new file. Every game page already loads
`boot.js`, so teams reach every game — Object Trail included — without editing
a single existing page; a separate `core/teams.js` would have needed a script
tag in each, including Object Trail's. The functions are pure and are tested by
running them, the way `autoDelayMs` and `buildSession` already are.

The scoreboard is a body-level element owned by `boot.js`, like the back link
and the key legend, so it survives `paint.render` clearing the host on every
screen.

## The games

Each game is a deck under `games/<slug>/`, a page copied from an existing game
page, a catalogue entry in `games.js`, a Game Master entry in `gm.html`, and its
own test file.

### 1. Group Up

The mixer. Music plays while everyone wanders; it stops without warning and the
screen shouts **GROUPS OF 4!** with a ten-second countdown to scramble. Then a
short task for each group to do together: *"Find one thing all of you have in
common."* *"Agree on the best Bible story — one of you says why."*

- Built on the Hot Potato `card` engine: same music, same unpredictable stop.
  A variant with `group: N` turns the STOP screen into **GROUPS OF N** plus a
  ten-second countdown. Three stages, as in Hot Potato: music; **GROUPS OF N**
  with the countdown, which beeps and shows **TIME!** at zero but does not move
  on by itself, so the driver can wait for stragglers; then the group task.
- Group sizes 2 to 6, which all work for 20 to 30 people. Whoever is left over
  joins the nearest group; the screen says so. **No elimination** — mixing is
  the point, and knocking people out sidelines the shy ones first.
- Evergreen: `remembers: false`. Teams make no sense here: `teams: false`.

### 2. Four Corners

A question with four answers, one per corner of the hall, colour-coded **red,
blue, green, yellow** so the leader can tape coloured paper in the corners.
Everyone walks to the corner they believe; the reveal lights the right one and
tells the wrong corners to sit down.

- A new `corners` screen type: the four answers in a 2×2 grid laid out like the
  room, a countdown to walk, then the reveal.
- Elimination lasts one **round**, and a round here is short: the deck's
  default is **5 questions**, so nobody sits for more than four. Wrong corners
  sit down at each reveal; the last people standing win the round. The
  round-done screen tells everyone to stand up again, through a new optional
  deck field, `roundDoneHint`, that replaces the default line on that card.
- Stages: the question, the four corners and a ten-second countdown to walk;
  then the reveal.
- **Distractors.** The right answer is fetched and referenced. Each wrong
  answer is checked against the same passage to confirm it is *not* also right,
  and all four are the same kind of thing — four kings, four places — so the
  question cannot be answered by spotting the odd one out.
- The questions are facts, so every one is fetched and referenced.
- Individual, not teams: `teams: false`.

### 3. Pick a Side

*"Lions' den or fiery furnace?"* Left wall or right wall. No right answer, so
everyone plays, including people who know no Bible trivia at all. After the
move, one person from each side says why.

- A new `sides` screen type, two stages: the two options with a ten-second
  countdown to move; then *why?* with the options still shown, dimmed.
- A mix of Bible and everyday choices. Bible choices are premises, not quiz
  facts, but the premise must still be right — no "Jonah's whale" if the deck's
  verification says "great fish".
- Evergreen: `remembers: false`, `teams: false`.

### 4. Together

Group challenges against the clock, with the whole room cooperating.
*"Line up by birthday, January to December — without talking."* *"Line up by
how many siblings you have."* *"As one group, count to twenty out loud, one
person at a time, no pattern — if two people speak at once, start again."*

- A new `challenge` screen type, three stages: read the challenge with no
  clock; **GO!** with the countdown running; how to check the result. At zero
  the countdown shows **TIME!** and beeps, and the driver moves on when the room
  is ready.
- Small-hall safe: nothing that needs running, lifting or props.
- Evergreen. Teams allowed: any line-up can be raced team against team.

### 5. Pass It Down

Telephone with scripture. The room makes two or three lines and everyone faces
away from the screen except the front person of each line. The screen shows a
verse for fifteen seconds, then hides it **by itself**. It is whispered down the
line; the last person says it out loud; the screen reveals what it really was.

- A new `whisper` screen type: instructions; the verse with a fifteen-second
  countdown that **advances at zero** and plays **no music** — it does beep, so
  the front of each line knows time is up; *Whisper it down the line*; *Last
  person: say it out loud*; the reveal with its reference. This is the only
  screen in the suite that advances itself at zero.
- Verse text fetched from the KJV, so it cannot be misquoted. The 1905 Tagalog
  Bible is public domain on the same source; if it fetches cleanly, the deck is
  bilingual. Difficulty follows length.
- Each line can be a team: teams allowed.

### 6. Reverse Charades

One guesser from a team faces away from the screen. The screen shows a Bible
character, story or object; the guesser's team acts it out without words
against a sixty-second clock. The guesser shouts; the driver presses **A** or
**B** to score.

- A new `charades` screen type, three stages: *Guesser, turn around*; the word,
  its category and a sixty-second countdown; then the word again for the
  guesser to see. The driver scores with **A**, **B** or **C** whenever a
  guess lands.
- Names and well-known stories only. Obscurity sets the difficulty.
- Teams on by default: `teams: 'required'`.

### 7. Top Answers

Family Feud, without pretending to have run a survey. *"Name one of the twelve
disciples"* — the board has six to eight hidden answers, each worth points.
Teams take turns guessing; the driver reveals the answer that was said with its
number key; a wrong guess is a strike; three strikes and the other team can
steal; the driver awards the board's points with **A** or **B**.

- A new `board` screen type. **1** to **8** reveal that answer, **X** adds a
  strike, **A**/**B**/**C** award the revealed points to a team. Space moves to
  the next board.
- **Board state lives outside the stage machine.** Revealed answers, strikes
  and whether the board has been awarded are kept per board, by puzzle id, in a
  pure object exported from `boot.js` and tested by running it. ArrowLeft back
  to an earlier board finds it as it was left; a new round, reshuffle, restart
  or start screen begins clean.
- **Two stages:** the board in play; then every remaining answer revealed. The
  first Space reveals the rest, the second moves on.
- **Award once.** A board's points go to one team. A second award is ignored;
  **Backspace** undoes the award like any other score change, and that frees
  the board to be awarded again.
- **The screen does not run turns.** It shows the strikes, and at three it
  shows **STEAL!** as a cue. Whose turn it is, and who steals, is the host's
  call, said out loud.
- **The points are points, never "people surveyed".** There is no survey, and
  presenting invented numbers as one would be a fabricated record. Points
  reflect how well known an answer is — a designer's call, labelled as points.
- Where an answer is a fact (the disciples, the plagues), it is verified.
- `teams: 'required'`.

## The Game Master page

`gm.html` lists every deck. For each new type, its row shows what the person
running the game needs and nothing more:

| Type | The Game Master sees |
| --- | --- |
| `corners` | the right corner's colour, the answer and its reference |
| `sides` | the two options |
| `challenge` | how to check the result |
| `whisper` | the full verse and its reference |
| `charades` | the word and its category |
| `board` | every answer with its points |

Group Up rides on `card`, which the page already handles.

## Content accuracy

The rule that has cost this project the most, and found real errors every time
it was applied:

- **Every Bible fact is fetched, not recalled**, from
  `api.getbible.net/v2/<translation>/<book-number>/<chapter>.json` (KJV and WEB;
  the named-book URLs 404). Each fact carries a `ref`.
- Where translations disagree on the word that matters, the answer carries both
  forms — `Melita (Malta)`, `Mount Sinai (Horeb)` — because the Game Master sees
  only the answer string.
- Nothing fetched ships with the game. The game stays offline.
- Opinion content — Pick a Side, Group Up tasks, Together challenges, Top
  Answers points — is not a fact claim, but its premises are.

## Build order

Highest value for lowest cost first, so that if the night runs short, what has
landed is the best of it:

1. The countdown
2. Teams and the scoreboard
3. Group Up
4. Pick a Side
5. Reverse Charades
6. Four Corners
7. Together
8. Pass It Down
9. Top Answers

## Left to the builder

- Exact colours and sizes, within the sizing and no-strobe rules. Every size is
  measured at 1920×1080, 1600×900, 1280×720 and 1024×768.
- The wording of every card, within the anti-goals.
- How many cards each deck holds — enough that an evening does not repeat.
- Whether a game's stages are best expressed as a new type or an existing type
  with a field, provided the result is tested and the existing games are
  untouched.
