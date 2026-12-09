# Tools for the room — design

Date: 2026-12-09. Status: approved in conversation (approach, scope, shared scoreboard); this document written for the plan.

## Why

Jay runs AY nights for 20–30 Filipino Adventist youth in a small hall, alone at one laptop driving a projector. Not everything on a night is a deck game: a real hot potato, musical chairs, a skit with two minutes to plan, splitting the room into groups, picking who reads. Today the music, the countdown, the "groups of N" screen and the team scoreboard exist only *inside* games. Jay wants them as plain **Tools** he can open on their own, and wants a scoreboard where he sets how many groups there are.

Success: on a night, Jay opens the front page, picks a tool, and the room can read it from the back of the hall; points scored in a physical game and points scored in Charades or Top Answers end up in **one** set of totals.

## Goals

Five tools, each its own page, listed under a new **Tools** heading on the front page:

1. **Scoreboard** — 2 to 5 teams, big readable totals, add and take away points. Shares the night's totals with the team games (decided by Jay: *shared*).
2. **Music & Stop** — the built-in music plays and stops at a random moment; a big STOP when it does.
3. **Countdown** — big digits, quick presets, a beep at zero.
4. **Group maker** — how many people, how big a group → how many groups and their sizes; optionally names shuffled into groups.
5. **Random picker** — a number from 1 to N, or a name from a list.

And, because the scoreboard is shared: **the team games go from 2–3 teams to 2–5** (keys A–E).

## Non-goals

- No buzzer: one keyboard at the front, the room cannot reach it.
- No tool inside a game (an overlay such as "T opens the scoreboard"): considered and set aside, see Approaches.
- Coin flip / dice, big message screen and a microphone cheer meter: later, not now.
- No accounts, no sync between laptops, no server.

## Anti-goals (would be a failure even if it works)

- **A night's scores lost by accident.** One stray key must never wipe the totals. Resetting is deliberate and confirmed.
- **A tool that needs the internet, a file download, or audio files.** It must run from the USB stick over `file://`, like every game.
- **A team game that behaves differently for 2 or 3 teams than it does today.** Going to 5 teams must not change what a 2- or 3-team night looks or plays like, beyond the fixes listed below.
- **Small text.** If the back row cannot read it, it does not work.
- **Names kept anywhere but this laptop.** Names typed into the group maker or picker stay in this browser's local storage only.

## Constraints (from the project as it is)

- Vanilla ES5, IIFEs ending `})(typeof globalThis !== 'undefined' ? globalThis : window);`, plain `<script>` tags, no build step, no dependencies. Tests are `node --test tests/`.
- Everything works over `file://` (USB stick) and on GitHub Pages (built from `main` only).
- Sizes in `vmin`, colours from `core/theme.css`, so the projector and a phone both work.
- No audio files: music and beeps come from `core/sound.js` (oscillators). Audio never blocks: a muted or blocked laptop still runs every timer.
- Randomness: the music stop uses `Math.random` on purpose (unpredictable is the mechanic). Group shuffles and picks also use `Math.random`: a reshuffle should give a different result.
- **Keys on a tool page (my call):** each tool binds its own `keydown` handler and does not use `core/controls.js`, so tools never touch the key map the games run on (the only change there is adding D and E for the games). The handler ignores keys while a text box or input has focus, and ignores keys with Ctrl/Cmd/Alt held. Space on a focused button must not fire both the button and the key action: the handler calls `preventDefault` for the keys it uses, and buttons are not left focused after a click.
- Shared keys across the project: **S** start screen / front page, **F** fullscreen, **?** help, **Space** the main action, **Backspace** undo. A tool keeps those meanings.
- PRs go straight to `main`.

## Approaches considered

1. **One page per tool (chosen by Jay).** `toolkit/<tool>/index.html` each, listed on the front page. They reuse `core/sound.js`, `core/theme.css`, the countdown logic, and the night's totals moved into a small shared file. Each tool is small, separately testable, cannot break another. Cost: switching tools goes via the front page.
2. **One toolbox page with tabs** (1–5 to switch). Faster switching, but one growing page whose keys must dodge the tab keys.
3. **Tools inside every game** (e.g. T opens the scoreboard over a game). Most seamless, but changes the engine every game runs on, the riskiest place. Only worth it later, for the scoreboard, if missed.

Chosen: **1**, because it matches how the project already works (one page per game) and isolates risk.

## The design

### Shared: the night's totals, 2–5 teams

Today `core/boot.js` keeps one "night" in `localStorage` under `teams:night`: `{ count: 0|2|3, scores: [a, b, c], log: [{team, points, tag}], began }`, forgotten 12 hours after it began. Teams are named A, B, C.

- Move the night functions (`freshNight`, `loadNight`, `setTeamCount`, `awardPoints`, `undoAward`, `shownTeams`, `scoreText`, the store) out of `core/boot.js` into **`core/teams.js`**, loaded by every game page and every tool page. `boot.js` keeps exporting the same names (pointing at the new file) so existing callers and tests keep working.
- **Loading (my call):** every page loads `core/teams.js` with a `<script>` tag before `core/boot.js`. In node, `boot.js` does `require('./teams.js')` when `BibleGames.teams` is absent, so existing tests need no change. On a page, a missing `teams.js` is a bug: `boot.js` throws a clear error naming the missing file rather than limping on, and `tests/pages.test.js` checks every game page and tool page has the tag in the right order.
- **Up to five teams.** `count` is `0` or `2`–`5`; `scores` always has 5 entries. A stored night with 3 scores (written by today's code) loads by padding to 5 zeros, not by being thrown away: someone may update mid-evening.
- **Keys D and E** join A, B, C as `teamD`, `teamE` in `core/controls.js` (both are free today; F is fullscreen, which is why the cap is 5). They step aside for modifiers like the other team keys.
- **Which teams are visible — one rule everywhere (my call):** the teams shown are `shownTeams(night)`: the night's count, plus any team that has points, never fewer than two. The scoreboard tool, the leader highlight, the start screen and the in-game scoreboard and legend all use it. So a team with points is never hidden; lowering the count below a team that has points is not offered (that button is disabled, with "Team D has points" beside it). A hidden team has no points, so it can never lead.
- **Scores can go below zero (my call):** −1 on a team at 0 gives −1, shown with a minus sign. It is a normal log entry, so Backspace undoes it.
- **Team names (my call).** The night gets an optional `names: [5 strings]`, default `'A'`–`'E'`. Names belong to the night: a new night (by the button or the 12-hour expiry) starts with A–E again, because the teams are formed afresh each week. The scoreboard tool lets Jay rename a team ("Lions"); games and the start screen show the name where they show the letter today. The key is still the letter, so the legend reads `A Lions`. Names are trimmed and capped at 16 characters. A night without `names` loads with the defaults.
- **Games:** the start-screen team picker offers Off (where allowed), 2, 3, 4, 5 teams; `teamActions` adds D and E when there are that many; the in-game scoreboard and key legend list all playing teams; Top Answers awards a board with A–E. A 2- or 3-team night looks and plays exactly as today.
- **Fixed on the way (parked from the last build):** after a required-teams game on an Off night, the start screen showed only A and B even when C had scored. `shownTeams` already counts teams that scored; the start screen must use it everywhere it lists teams.

### The front page

`games.js` gets a `tools` group in `GAME_GROUPS`, shown **first** (my call: tools are used alongside everything else, so they should be at hand), with the blurb "Helpers for any activity: scores, music, timers, groups." The five tools are entries in `GAMES` with `group: 'tools'`, `status: 'ready'`, `href: 'toolkit/<tool>/index.html'`. The existing grouping test covers them.

### Every tool page

- Loads `core/theme.css`, and only the `core/*.js` it needs.
- **S** goes back to the front page (`../../index.html`), **F** toggles fullscreen, **?** shows its keys on screen. Keys are listed in a small legend at the bottom, as in the games.
- Settings a driver chooses (preset, range, group size) are remembered in `localStorage` under `tool:<name>`; a bad stored value falls back to the default, never breaks the page.
- Clicking works for everything a key does, so a driver with a mouse or a touchscreen is not stuck.

### 1. Scoreboard (`toolkit/scoreboard/`)

```
   LIONS        EAGLES       DOVES
    12            9           15
  [A] +1        [B] +1      [C] +1
```
- Shows the night's teams as large tiles, one per team, totals in very large digits.
- **How many teams:** 2, 3, 4 or 5, chosen with on-screen buttons only (no key: the number keys and letters already mean other things). If the night is Off, the page asks for a count first. Changing the count never deletes scores: going from 4 to 3 hides team D's tile, and D's points come back if it returns to 4 the same night.
- **A–E** add 1 point to that team. **Backspace** undoes the last award (any game's or the tool's — it is one log). Each tile also has click buttons **+1, +5, −1**. A −1 is an award of −1 in the log, so Backspace undoes it like any other.
- **Rename:** click a team's name to edit it (Enter saves, Esc cancels). While editing, letter keys type into the name and do not score.
- **New night:** a button that asks "Start a new night? This sets every score to 0." with Yes / No on screen. No key does it.
- The leader's tile is highlighted (ties: all leaders; nobody is highlighted while every score is 0).
- **Never overwrite points scored elsewhere (my call):** every action re-reads the stored night, applies the change, and writes it back, so it never works from a stale copy. The page also redraws on the `storage` event and on focus, so points scored in a game in another tab appear live.
- **An Off night:** if the night's count is 0 and nobody has points, the page asks how many teams first. If a required-teams game already scored on an Off night, the page shows the teams that have points (the rule above) and sets the count to that number.

### 2. Music & Stop (`toolkit/music-stop/`)

- **Space** starts the music; it stops by itself after a random time; the screen shows a huge **STOP!** and a beep. Space again starts the next round.
- **Space while playing** stops it at once (the driver's override).
- **Length**: Short (5–15 s), Normal (8–25 s, the default, same as Group Up), Long (15–45 s), chosen on the page. Uses `sound.delayMs(range)`, which already validates and clamps to 1–60 s.
- While playing the screen shows a calm "Pass it on…" state; nothing on screen hints at when it will stop (no countdown, no progress bar).
- If audio is unavailable the timer still runs and STOP still shows (silent mode), with a small note "Sound is off on this laptop".
- **Added 2026-12-09 at Jay's request:** the page shows the ring of people passing the item round, as the Hot Potato game does, and the ring freezes on whoever holds it when the music stops. Jay chooses **what is passed** (Potato, Ball, Bible, Gift, Teddy bear, Shoe, Pineapple, or a typed word) and **the tune** (Bounce — today's — plus two new original loops, March and Island). The Hot Potato and Group Up games keep today's potato and tune.

### 3. Countdown (`toolkit/countdown/`)

- Presets **30 s, 1, 2, 3, 5 min** (buttons, and keys **1–5** pick them). **↑ / ↓** add or take 10 seconds before starting (or while paused). **Space** start / pause / resume. **Home** resets to the chosen time.
- Digits fill most of the screen as `M:SS`. The last 10 seconds turn the accent colour; at 0 it shows **TIME!** and beeps three times: three `sound.beep` calls about 0.4 s apart, scheduled with timers. If the page is hidden when zero comes, TIME! is shown when it is next seen; missed beeps are not replayed.
- Reuses the countdown's timing logic (`countdownState` / `countdownPlan` from `core/boot.js`, or a shared pure function if the plan prefers) rather than a second timer implementation. Time is computed from a start timestamp, never by counting ticks, so a slow laptop does not drift.

### 4. Group maker (`toolkit/group-maker/`)

Two modes on one page, switched with on-screen tabs:

- **By count (default):** inputs "People here" (2–99) and "Group size" (2–12) *or* "Number of groups" (a toggle between the two). Shows the result in huge type, e.g. **"5 groups: 3 of 6 and 2 of 5"**, plus a row of group numbers to count off by ("Count off 1 to 5"). Sizes are as even as possible: never two groups differing by more than one person.
  - **By group size** (2–12): the groups number ⌊people ÷ size⌋ or ⌈people ÷ size⌉ (never more than ⌊people ÷ 2⌋, so no group is under 2), the people spread evenly over them (sizes differ by at most one), and the count whose groups come closest to the size asked wins — the smallest largest |group − size|; a tie keeps the fewer groups (26 people, size 4 → 6 groups: 2 of 5 and 4 of 4; 23 people, size 8 → 3 groups: 2 of 8 and 1 of 7). If ⌊people ÷ size⌋ is under 2 (people < 2 × size), it says "Too few people for groups of 6" instead. (changed 2026-12-09 after review: a leader asking for groups of 8 expects about 8)
  - **By number of groups:** from 2 to ⌊people ÷ 2⌋, so no group is smaller than 2; the control does not offer more. Sizes are people ÷ groups, spread evenly (26 people, 4 groups → 2 of 7 and 2 of 6).
- **By names:** a text box, one name per line (blank lines and duplicates trimmed). Same group-size / number-of-groups choice. **Space** shuffles and shows the groups as columns ("Group 1 … Group 5"), large enough to read from the back for up to 30 names. Space again reshuffles. Names are kept in `localStorage` (`tool:names`) so the picker can reuse them, with a "Clear names" button.

### 5. Random picker (`toolkit/picker/`)

- **Numbers (default):** "From 1 to N" (N 2–99). **Space** picks: a short shuffle animation (about 1 second of numbers flicking) then the pick, huge.
- **Names:** uses the same saved names list as the group maker (editable here too). Space picks a name the same way.
- **No repeats (on by default):** a picked number or name is not picked again until everyone has been, then it starts over, and the screen says "Everyone has had a turn — starting again". A "Reset" button starts over early.
- **Who has had a turn is remembered (my call)** in `localStorage` for 12 hours like the night's scores, so reloading the page mid-night does not let someone be picked twice. It resets when N changes or the names list changes.
- No animation if the system asks for reduced motion; the pick just appears.

## Testing

- `core/teams.js`: the pure night functions with 2–5 teams, loading a stored 3-score night (padded, not lost), names defaulting and trimming, undo of a −1, count changes keeping hidden teams' points.
- Controls: D and E map to team actions only when that many teams play; modifiers step aside.
- Games: a 2- and 3-team game's start screen, legend and scoreboard text unchanged; 4 and 5 teams appear when chosen; Top Answers awards with D and E; the parked start-screen bug has a test.
- Each tool's logic is pure and tested in node (group sizes for counts 2–99 × sizes 2–12 never differ by more than one, and match the count; picker without repeats visits everyone once per cycle; countdown from timestamps; music range presets). DOM wiring is checked by loading each page in a browser over `http` and `file://`.
- The front page test covers the Tools group automatically.

## Left to the builder

- Exact visual styling within the existing theme; tile colours for 5 teams (they must stay distinguishable for colour-blind players — always show the name too).
- Whether `countdownState` moves to a shared file or the countdown page loads `core/boot.js`'s export.
- How the order of tasks splits the work (teams first is expected, since the scoreboard depends on it).
