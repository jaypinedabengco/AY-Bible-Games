# Group Games Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seven group-dynamic games for 20–30 youth in a small hall, on two shared pieces — an on-screen countdown and teams with a scoreboard.

**Architecture:** Each game is a new screen type on the existing engine: `core/views.js` says what each stage shows, `core/paint.js` draws it, `core/boot.js` drives it and owns every timer. The two shared pieces live in core and are exported as pure functions so they are tested by running them. Group Up reuses Hot Potato's `card` type.

**Tech Stack:** Vanilla ES5 in IIFEs, plain `<script>` tags, no build step, no dependencies, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-08-group-games-design.md`

## Global Constraints

- Work only in the worktree `/Users/jay/Developer/Personal/AY-Bible-Games/.claude/worktrees/group-games`, branch `group-games`.
- **Never edit or stage `games/object-trail/` or `package.json`.** Jay has uncommitted work in both in his own checkout.
- **Never `git add -A` or `git add .`** Stage named paths only.
- **Never `git checkout -- <file>` to undo an experiment.** It has destroyed uncommitted work in this repository twice. Copy the file to the scratchpad first and copy it back, or commit before experimenting.
- `core/*.js` and inline page scripts are **ES5**: `var`, function expressions, no arrow functions, template literals, `const`/`let`, shorthand properties or default parameters. Tests are Node and may use modern syntax. `tests/pages.test.js` enforces this.
- Every core module is an IIFE ending `})(typeof globalThis !== 'undefined' ? globalThis : window);` and attaches to `root.BibleGames`.
- Relative paths only, no `fetch()` at runtime, no dependencies. Runs from a USB stick over `file://`.
- Any font size in `vmin` is written as a bare `vmin` declaration **followed by** `font-size: min(Xvmin, Yvw);`. `.masked` in `core/theme.css` is the pattern.
- Only colours defined in `:root` in `core/theme.css`. A new colour is a new `:root` token first.
- Nothing strobes or flashes; no repeating luminance change faster than about 3 Hz.
- Audio never blocks play: every `BibleGames.sound` call from shared code is guarded, and every path through `core/sound.js` returns rather than throws.
- A **new variant field** must be added both to `VARIANT_KEYS` and to the object `normalizeVariant` returns in `core/normalize.js`, and tested on both the `variants: [...]` path and the bare-puzzle path. A field missing from either is dropped silently.
- A **new screen type** must be added to `TYPES` in `tools/validate.js`, to `probeFor` in `tests/views.test.js`, to `workingOf` in `core/gm.js`, and to the `paint.js` branch chain.
- Every **Bible fact** shown on screen is fetched from `https://api.getbible.net/v2/<translation>/<book-number>/<chapter>.json` (`kjv`, `web`, `tagalog`; named-book URLs 404) and carries a `ref`. Where translations disagree on the word that matters, the answer carries both forms, as `Melita (Malta)`.
- **No card embarrasses or singles anyone out**: nothing about bodies, looks, family or faith; nothing one person must perform alone that a shy person would dread.
- Tests are **mutation-checked**: for each new assertion, break the code it guards, confirm the suite fails, restore. Choose expected values that the wrong code path cannot also produce.
- Layout is **measured**, not reasoned: serve the worktree over HTTP (`python3 -m http.server <port>` from the worktree root, any free port from 8765 up), open the game page, and compare `getBoundingClientRect()` against `window.innerHeight` at 1920×1080, 1600×900, 1280×720 and 1024×768. Browsers cache `core/*.js`; append `?v=<timestamp>` or hard-reload.
- Commit messages are a sentence saying what changed and why, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Every task ends with `node --test tests/` green and every populated deck printing `deck OK` (`for d in games/*/deck.js; do node tools/validate.js "$d" | tail -1; done`). `games/character-names` printing `0 playable puzzles` is deliberate.

## Review Focus

1. **A countdown ticking into the next screen.** Pressing Space, ArrowLeft, R, O, Home or S while a countdown runs must kill it; a stale interval would flip a later screen to TIME! or advance it. — Task 1.
2. **Storage that refuses.** `localStorage` can throw on `file://`, in private windows, or with storage blocked. Teams must still play, scores lasting until the page closes. — Task 2.
3. **Last week's scores.** A night older than twelve hours must never greet a new evening. — Task 2.
4. **Team keys in a game without teams.** A, B, C and Backspace in any game with teams off must do nothing at all: no scoreboard, no error. — Task 2.
5. **A key beyond the board.** Pressing 7 on a five-answer board, or a number after everything is revealed, must change nothing and throw nothing. — Task 9.

---

### Task 1: The countdown

**Files:**
- Modify: `core/sound.js` — add `beep()`
- Modify: `core/boot.js` — add exported `countdownPlan(view)`; run the countdown in `draw()`; clear it in `clearAuto()`
- Modify: `core/paint.js` — draw a countdown element when a view carries one
- Modify: `core/theme.css` — `.countdown` and `.countdown.done`
- Test: `tests/sound.test.js`, `tests/boot.test.js`, `tests/views.test.js`

**Interfaces:**
- Produces: a view may carry `countdown: <seconds>` and `advanceAtZero: true`.
- Produces: `BibleGames.boot.countdownPlan(view)` → `null` or `{ seconds: number, advanceAtZero: boolean }`.
- Produces: `BibleGames.sound.beep()` → `boolean` (whether a tone was started).
- Produces: `paint.render` appends `<div class="countdown">N</div>` to the body when `view.countdown` is set; `boot.js` finds it with `host.querySelector('.countdown')`.

`autoAdvance` is untouched: it still means *music and an unpredictable stop*, and only Hot Potato and Group Up use it. The countdown is a separate, silent mechanism, which is what lets Pass It Down hide its verse without music.

- [ ] **Step 1: Write the failing tests**

In `tests/boot.test.js`:

```js
test('countdownPlan reads only a view that asks for a countdown', () => {
  const { countdownPlan } = globalThis.BibleGames.boot;
  assert.equal(countdownPlan(null), null);
  assert.equal(countdownPlan({ kind: 'quote' }), null);
  assert.deepEqual(countdownPlan({ countdown: 10 }), { seconds: 10, advanceAtZero: false });
  assert.deepEqual(countdownPlan({ countdown: 15, advanceAtZero: true }),
                   { seconds: 15, advanceAtZero: true });
  // Only a literal true advances: a truthy string from a typo must not.
  assert.equal(countdownPlan({ countdown: 15, advanceAtZero: 'yes' }).advanceAtZero, false);
});

test('countdownPlan refuses a countdown that cannot be shown', () => {
  const { countdownPlan } = globalThis.BibleGames.boot;
  [0, -5, NaN, '10', Infinity, 601].forEach((bad) => {
    assert.equal(countdownPlan({ countdown: bad }), null, 'accepted ' + bad);
  });
  assert.deepEqual(countdownPlan({ countdown: 600 }), { seconds: 600, advanceAtZero: false });
});

test('every redraw clears the countdown before it paints', () => {
  const src = fs.readFileSync(path.join(ROOT, 'core', 'boot.js'), 'utf8');
  const clear = src.slice(src.indexOf('function clearAuto()'));
  assert.ok(/clearInterval\(/.test(clear.slice(0, clear.indexOf('\n    }'))),
    'clearAuto must clear the countdown interval as well as the music timer');
});
```

In `tests/sound.test.js`, following the file's existing fake-context and `freshSound()` pattern:

```js
test('beep returns false and throws nothing without an AudioContext', () => { /* … */ });
test('beep returns false and throws nothing when the context constructor throws', () => { /* … */ });
test('beep starts exactly one oscillator and schedules its own stop', () => {
  // with the existing fake context: one createOscillator, one start(), and a
  // stop(t) whose t is later than start's - a tone that never stops is a drone
});
test('beep does not disturb a playing loop', () => {
  // play(), then beep(), then stop(): stop must tear down the loop's nodes as
  // before, and the beep's own node must not be in the loop's tracked set
});
```

In `tests/views.test.js`, next to `NO OTHER TYPE advances itself`:

```js
test('no existing type asks for a countdown', () => {
  // Countdowns arrive with the new games. Every type that existed before them
  // must keep painting exactly what it painted.
  const existing = ['rebus', 'image', 'text', 'quote', 'binary', 'trail', 'order', 'map', 'card'];
  const offenders = [];
  existing.forEach((kind) => {
    for (let stage = 0; stage < 5; stage += 1) {
      const p = probeFor(kind);
      const v = byType[kind].view(p, p.variants[0], stage);
      if (v && v.countdown) { offenders.push(kind + ' at stage ' + stage); }
    }
  });
  assert.deepEqual(offenders, [], offenders.join('\n'));
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `node --test tests/boot.test.js tests/sound.test.js tests/views.test.js`
Expected: FAIL — `countdownPlan is not a function`, `beep is not a function`, and the `clearInterval` assertion.

- [ ] **Step 3: Implement**

- `countdownPlan(view)` in `core/boot.js`, outside `play()`, beside `autoDelayMs`, exported on `BG.boot`. Accepts only a finite number from 1 to 600.
- In `play()`: a `countdownTimer` handle beside `autoTimer`. `clearAuto()` clears both. In `draw()`, after `BG.paint.render`, if `countdownPlan(view)` is not null, tick every 250 ms, writing the whole seconds remaining into the `.countdown` element. At zero: write `TIME!`, add class `done`, call `BG.sound.beep()` behind a guard, and if `advanceAtZero` then `machine.advance(); draw();`. The countdown must start counting from when the screen is drawn, so time is measured with `Date.now()`, not by counting ticks.
- `beep()` in `core/sound.js`: a single short tone, about 0.25 s, from its own oscillator and gain, never added to the loop's tracked graph. Reuses the module's cached context.
- In `core/paint.js`, after the kind-specific branch chain and before the answer block: `if (view.countdown) { body.appendChild(el('div', 'countdown', String(view.countdown))); }`.
- In `core/theme.css`: `.countdown` large and centred, sized on both axes with a bare fallback; `.countdown.done` in `var(--accent)`. No animation on either.

- [ ] **Step 4: Run them to verify they pass**

Run: `node --test tests/`
Expected: PASS, all tests.

- [ ] **Step 5: Mutation-check**

Each must fail the suite, then be restored from a scratch copy:
- `clearAuto` without `clearInterval`
- `countdownPlan` accepting `0`
- `countdownPlan` treating any truthy `advanceAtZero` as true
- `beep` adding its oscillator to the loop's tracked graph

- [ ] **Step 6: Commit**

```bash
git add core/sound.js core/boot.js core/paint.js core/theme.css tests/sound.test.js tests/boot.test.js tests/views.test.js
git commit
```

---

### Task 2: Teams and the scoreboard

**Files:**
- Modify: `core/boot.js` — exported `teams`; Teams choice and standing scores on the start screen; scoreboard and team keys in `play()`
- Modify: `core/controls.js` — new keys
- Modify: `core/theme.css` — `.scoreboard`, `.start-teams`
- Modify: `tools/validate.js` — deck-level `teams` must be `undefined`, `false` or `'required'`
- Test: `tests/boot.test.js`, `tests/controls.test.js`, `tests/validate.test.js`

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces: `BibleGames.boot.teams`, all functions pure, returning new objects rather than mutating:
  - `NIGHT_MS` — `43200000` (twelve hours)
  - `NAMES` — `['A', 'B', 'C']`
  - `fresh(nowMs)` → `{ count: 0, scores: [0, 0, 0], log: [], began: nowMs }`
  - `load(raw, nowMs)` → a night. `raw` is the stored string or `null`. Unparseable, malformed, or `began` older than `NIGHT_MS` → `fresh(nowMs)`.
  - `setCount(night, count)` → `count` clamped to `0`, `2` or `3`; scores kept.
  - `award(night, team, points, tag)` → `team` is `0`–`2`; adds `points` to that score and pushes `{ team, points, tag }` onto `log`. `tag` is `null` for a plain point, a board id for Task 9.
  - `undo(night)` → `{ night, undone }`; `undone` is the popped log entry or `null`.
  - `applyChoice(night, deckTeams, chosen)` → `{ night, playCount }`. `deckTeams === false` → playCount `0`, night unchanged. `deckTeams === 'required'` → playCount is `chosen` if 2 or 3, else 2; the night's count changes only if it was already non-zero. Otherwise playCount is `chosen` and the night's count becomes `chosen`.
- Produces: `BibleGames.boot.teamActions(playCount, onAward, onUndo)` → the actions to merge into `controls.attach`. With `playCount` 0 it returns `{}`; with 2, `teamA`, `teamB` and `undo`; with 3, also `teamC`. `teamA()` calls `onAward(0)`, and so on.
- Produces: `BibleGames.boot.teamStore(storage)` → `{ read(nowMs), write(night) }`. `read` returns `teams.load(...)` of the stored string, or a fresh night if `storage.getItem` throws. `write` returns `true`, or `false` if `storage.setItem` throws. Neither ever throws.
- Produces: `BibleGames.controls.actionFor` maps `a`→`teamA`, `b`→`teamB`, `c`→`teamC`, `backspace`→`undo`.
- Produces: the start screen's choice object gains `teams: <playCount>`.
- Produces: storage key `teams:night`, holding `JSON.stringify(night)`.

- [ ] **Step 1: Write the failing tests**

In `tests/boot.test.js`:

```js
const T = () => globalThis.BibleGames.boot.teams;
const NOW = Date.UTC(2026, 11, 6, 19, 0, 0);

test('a fresh night has no teams and no scores', () => {
  assert.deepEqual(T().fresh(NOW), { count: 0, scores: [0, 0, 0], log: [], began: NOW });
});

test('a stored night survives, and last week does not', () => {
  const night = T().award(T().setCount(T().fresh(NOW), 2), 1, 4, null);
  const raw = JSON.stringify(night);
  assert.deepEqual(T().load(raw, NOW + 60000).scores, [0, 4, 0]);
  // Eleven hours later is still tonight; thirteen is next time.
  assert.deepEqual(T().load(raw, NOW + 11 * 3600000).scores, [0, 4, 0]);
  assert.deepEqual(T().load(raw, NOW + 13 * 3600000).scores, [0, 0, 0]);
});

test('anything unreadable in storage starts a fresh night', () => {
  [null, '', 'not json', '{}', '{"count":2}', '{"scores":"x","began":1}'].forEach((raw) => {
    assert.deepEqual(T().load(raw, NOW), T().fresh(NOW), 'accepted ' + raw);
  });
});

test('award adds to one team and undo takes exactly that back', () => {
  let n = T().setCount(T().fresh(NOW), 3);
  n = T().award(n, 0, 1, null);
  n = T().award(n, 2, 7, 'ta-03');
  assert.deepEqual(n.scores, [1, 0, 7]);
  const u = T().undo(n);
  assert.deepEqual(u.night.scores, [1, 0, 0]);
  assert.deepEqual(u.undone, { team: 2, points: 7, tag: 'ta-03' });
  assert.equal(T().undo(T().fresh(NOW)).undone, null);
});

test('award does not mutate the night it was given', () => {
  const n = T().fresh(NOW);
  T().award(n, 0, 5, null);
  assert.deepEqual(n.scores, [0, 0, 0]);
});

test('changing the team count keeps the scores', () => {
  let n = T().award(T().setCount(T().fresh(NOW), 3), 2, 6, null);
  n = T().setCount(n, 2);
  assert.equal(n.count, 2);
  assert.deepEqual(n.scores, [0, 0, 6], 'team C keeps its score in case it comes back');
  assert.equal(T().setCount(n, 5).count, 3);
  assert.equal(T().setCount(n, 1).count, 0);
});

test('a required deck plays with teams without overwriting an Off night', () => {
  const off = T().fresh(NOW);
  const r = T().applyChoice(off, 'required', 0);
  assert.equal(r.playCount, 2);
  assert.equal(r.night.count, 0, 'the saved choice stays Off');
  const three = T().setCount(off, 3);
  assert.equal(T().applyChoice(three, 'required', 3).playCount, 3);
  assert.equal(T().applyChoice(three, false, 3).playCount, 0);
  assert.equal(T().applyChoice(off, undefined, 2).night.count, 2);
});

test('with teams off, the team keys do nothing at all', () => {
  // controls.attach ignores a key whose action is missing, so returning no
  // actions is how "A in a game without teams" stays a no-op.
  const { teamActions } = globalThis.BibleGames.boot;
  const calls = [];
  const award = (t) => calls.push(['award', t]);
  const undo = () => calls.push(['undo']);
  assert.deepEqual(Object.keys(teamActions(0, award, undo)), []);
  assert.deepEqual(Object.keys(teamActions(2, award, undo)).sort(), ['teamA', 'teamB', 'undo']);
  assert.deepEqual(Object.keys(teamActions(3, award, undo)).sort(),
                   ['teamA', 'teamB', 'teamC', 'undo']);
  const three = teamActions(3, award, undo);
  three.teamC(); three.teamA(); three.undo();
  assert.deepEqual(calls, [['award', 2], ['award', 0], ['undo']],
    'C is team index 2 and A is 0 - not the same index');
});

test('storage that throws still lets teams play', () => {
  const { teamStore, teams } = globalThis.BibleGames.boot;
  const broken = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceededError'); },
  };
  const store = teamStore(broken);
  assert.deepEqual(store.read(NOW), teams.fresh(NOW));
  assert.equal(store.write(teams.fresh(NOW)), false);

  const mem = {};
  const ok = teamStore({ getItem: (k) => (k in mem ? mem[k] : null),
                         setItem: (k, v) => { mem[k] = String(v); } });
  const night = teams.award(teams.setCount(teams.fresh(NOW), 2), 1, 3, null);
  assert.equal(ok.write(night), true);
  assert.ok('teams:night' in mem, 'stored under the agreed key');
  assert.deepEqual(ok.read(NOW + 1000).scores, [0, 3, 0]);
});
```

In `tests/controls.test.js`:

```js
test('team keys map to team actions, any case', () => {
  const { actionFor } = globalThis.BibleGames.controls;
  assert.equal(actionFor('a'), 'teamA');
  assert.equal(actionFor('B'), 'teamB');
  assert.equal(actionFor('c'), 'teamC');
  assert.equal(actionFor('Backspace'), 'undo');
});
```

In `tests/validate.test.js`: a deck with `teams: 'required'` and one with `teams: false` validate; one with `teams: true` or `teams: 'yes'` is rejected with a message naming the field.

- [ ] **Step 2: Run them to verify they fail**

Run: `node --test tests/boot.test.js tests/controls.test.js tests/validate.test.js`
Expected: FAIL — `teams` undefined, `actionFor('a')` is `null`, validation accepts `teams: true`.

- [ ] **Step 3: Implement**

- `teams` and `teamStore` in `core/boot.js`, outside `play()`, exported on `BG.boot`.
- Start screen (`drawStart`): read the raw `deck.teams`. Unless it is `false`, add a **Teams** row after the round-size row: *Off / 2 teams / 3 teams*, or *2 teams / 3 teams* when required, preselected from the night. Below it, when any score is non-zero, the standing scores — `A 3 · B 5` — and *since 7:02 pm*, and a **New night** button that stops propagation, replaces the night with `fresh(Date.now())`, saves it and redraws. The returned choice gains `teams`.
- `play()`: compute `playCount` with `applyChoice` and save the night through `teamStore(localStorage)`, guarding the case where `localStorage` itself is undefined. When `playCount > 0`, append a `.scoreboard` element to `document.body` showing `Team A 0 · Team B 0` (and C when three). Merge `teamActions(playCount, onAward, onUndo)` into the actions given to `controls.attach`. Each one updates the night, saves it, and redraws the scoreboard. Remove the scoreboard in the `setup` action alongside the legend and back link.
- `core/controls.js`: add the four keys to `KEYS` and update the comment that says nothing else is bound.
- `core/theme.css`: `.scoreboard` fixed at the top centre, clear of the top-left badge and the bottom-right stamp, sized on both axes with a fallback.

- [ ] **Step 4: Run and verify**

Run: `node --test tests/` — Expected: PASS. Validate every deck — Expected: unchanged.

- [ ] **Step 5: Check it in a browser**

Serve the worktree and open `games/who-said-it/index.html`. Confirm the Teams row appears and defaults to *Off*; with *Off*, pressing A and Backspace does nothing visible; with *2 teams*, A and B add points, Backspace undoes, and the scoreboard sits clear of the badge and the stamp at all four viewport sizes. Reload: the scores are still there.

- [ ] **Step 6: Mutation-check**

Each must fail the suite: `load` ignoring `began`; `award` mutating its input; `undo` popping without returning the entry; `applyChoice` saving the count for a required deck on an Off night; `setCount` zeroing the scores.

- [ ] **Step 7: Commit**

```bash
git add core/boot.js core/controls.js core/theme.css tools/validate.js tests/boot.test.js tests/controls.test.js tests/validate.test.js
git commit
```

---

### Task 3: Group Up

**Files:**
- Modify: `core/normalize.js` — variant field `group`
- Modify: `core/views.js` — the `card` view's stage 1 when `variant.group` is set
- Modify: `core/paint.js` — draw the `groups` phase
- Modify: `core/theme.css` — `.gu-groups`, `.gu-leftover`
- Modify: `tools/validate.js` — `group` must be an integer from 2 to 6 when present
- Create: `games/group-up/index.html`, `games/group-up/deck.js`
- Modify: `games.js`, `gm.html`
- Test: `tests/normalize.test.js`, `tests/views.test.js`, `tests/validate.test.js`, `tests/group-up.test.js`

**Interfaces:**
- Consumes: `countdown` from Task 1.
- Produces: a `card` variant with `group: N` has the same three stages as a Hot Potato task, but stage 1's view is `{ phase: 'groups', group: N, countdown: 10 }` instead of `{ phase: 'stop' }`.

- [ ] **Step 1: Write the failing tests**

In `tests/normalize.test.js`: `group` survives on both paths —

```js
test('a card variant keeps its group size, written either way', () => {
  const withVariants = normalizePuzzle({ id: 'gu-01', answer: 'Find one thing in common',
    variants: [{ type: 'card', kind: 'task', group: 4 }] });
  assert.equal(withVariants.variants[0].group, 4);
  const bare = normalizePuzzle({ id: 'gu-02', answer: 'Name your group',
    type: 'card', kind: 'task', group: 3 });
  assert.equal(bare.variants[0].group, 3);
  const none = normalizePuzzle({ id: 'x-01', answer: 'A', variants: [{ type: 'card', kind: 'task' }] });
  assert.equal(none.variants[0].group, null);
});
```

In `tests/views.test.js`:

```js
test('a group card shouts the group size where Hot Potato says STOP', () => {
  const p = normalizePuzzle({ id: 'gu-01', answer: 'Find one thing in common',
    variants: [{ type: 'card', kind: 'task', group: 5 }] });
  const v = p.variants[0];
  assert.equal(byType.card.stages(v), 2);
  const stop = byType.card.view(p, v, 1);
  assert.equal(stop.phase, 'groups');
  assert.equal(stop.group, 5);
  assert.equal(stop.countdown, 10);
  assert.notEqual(stop.advanceAtZero, true, 'the driver waits for stragglers');
  assert.equal(byType.card.view(p, v, 0).autoAdvance, true, 'the music still stops by itself');
  assert.equal(byType.card.view(p, v, 2).prompt, 'Find one thing in common');
});

test('a card without a group still says STOP', () => {
  const p = normalizePuzzle({ id: 'hp-01', answer: 'Sing', variants: [{ type: 'card', kind: 'task' }] });
  const stop = byType.card.view(p, p.variants[0], 1);
  assert.equal(stop.phase, 'stop');
  assert.equal(stop.countdown, undefined);
});
```

In `tests/validate.test.js`: `group` of 2 and 6 accepted; 1, 7, 2.5 and `'4'` rejected.

`tests/group-up.test.js`, in the style of `tests/hot-potato.test.js`:
- the deck validates;
- every card is `type: 'card'`, `kind: 'task'`, with `group` from 2 to 6;
- every size from 2 to 6 appears at least five times;
- at least 40 cards;
- `remembers: false` and `teams: false`;
- no card mentions anything the hall will not have (`/\b(phone|paper|pen|marker|ball|chair)\b/i`);
- every task is something the **group** does together, never one named individual: each `answer` starts with a verb addressed to the group, or with *"As a group"*, *"Together"*, or *"Everyone in your group"*. Assert that none contains *"the shyest"*, *"the youngest"*, *"the oldest"*, *"the tallest"* or *"the shortest"* — choosing a person by a trait singles them out.

- [ ] **Step 2: Run to verify they fail**

Run: `node --test tests/`
Expected: FAIL — `group` is `undefined`, phase is `'stop'`, no `group-up` deck.

- [ ] **Step 3: Implement**

- `group` in `VARIANT_KEYS` and in `normalizeVariant`'s returned object, defaulting to `null`.
- `views.js` `card.view`: at stage 1, when `variant.group`, set `phase: 'groups'`, `group`, `countdown: 10`.
- `paint.js`: phase `groups` draws **GROUPS OF N** large, and under it, smaller, *Left over? Join the nearest group.* The countdown element comes from Task 1's generic code.
- `games/group-up/deck.js`: header comment in the style of `games/hot-potato/deck.js`; `id: 'group-up'`, `title: 'Group Up'`, `idPrefix: 'gu'`, `shuffle: true`, `sessionSize: 10`, `languages: ['en']`, `remembers: false`, `teams: false`, `musicSeconds: [8, 25]`, a two-line `howToPlay`. At least 40 tasks, at least five at each size from 2 to 6. Tasks are icebreakers and light faith conversation — *find one thing you all have in common*, *agree on the best story Jesus told and say why*, *make the shape of the ark using only yourselves* — never a contest that leaves someone out.
- `games/group-up/index.html`: copy `games/hot-potato/index.html` and change only the `<title>`.
- `games.js`: a catalogue entry, `status: 'ready'`, in the style of the Hot Potato entry.
- `gm.html`: the deck tag and its `window.DECKS.push({ slug: 'group-up', deck: window.DECK })` pair, matching the existing entries exactly.

- [ ] **Step 4: Run and verify**

Run: `node --test tests/` and `node tools/validate.js games/group-up/deck.js`
Expected: PASS and `deck OK`.

- [ ] **Step 5: Measure in a browser**

Measure **GROUPS OF 6** with its countdown and the left-over line at all four viewport sizes: nothing clipped, nothing overlapping the scoreboard area at the top.

- [ ] **Step 6: Mutation-check and commit**

Mutations: drop `group` from `VARIANT_KEYS` only; drop it from the returned object only; set `advanceAtZero: true` on the groups stage. Each must fail.

```bash
git add core/normalize.js core/views.js core/paint.js core/theme.css tools/validate.js games/group-up games.js gm.html tests/normalize.test.js tests/views.test.js tests/validate.test.js tests/group-up.test.js
git commit
```

---

### Task 4: Pick a Side

**Files:**
- Modify: `core/views.js` — new type `sides`
- Modify: `core/paint.js`, `core/theme.css` — two panels, left and right
- Modify: `tools/validate.js`, `core/gm.js`
- Create: `games/pick-a-side/index.html`, `games/pick-a-side/deck.js`
- Modify: `games.js`, `gm.html`
- Test: `tests/views.test.js`, `tests/validate.test.js`, `tests/gm.test.js`, `tests/pick-a-side.test.js`

**Interfaces:**
- Consumes: `countdown` from Task 1.
- Produces: type `sides`. A variant carries `options: [left, right]` and an optional `prompt` lead, such as *Would you rather…*. The puzzle's `answer` is its identity, written `'<left> or <right>'`.
- `byType.sides.stages()` → `1`. Stage 0: `{ kind: 'sides', prompt, left, right, countdown: 10 }`. Stage 1: `{ kind: 'sides', prompt, left, right, why: true }`, with no countdown.

- [ ] **Step 1: Write the failing tests**

In `tests/views.test.js`, add `sides` to `probeFor` and:

```js
test('pick a side: move first, then say why', () => {
  const p = normalizePuzzle({ id: 'ps-01', answer: 'Lions or fire',
    variants: [{ type: 'sides', prompt: 'Would you rather face…',
                 options: ["the lions' den", 'the fiery furnace'] }] });
  const v = p.variants[0];
  assert.equal(byType.sides.stages(v), 1);
  const move = byType.sides.view(p, v, 0);
  assert.equal(move.left, "the lions' den");
  assert.equal(move.right, 'the fiery furnace');
  assert.equal(move.countdown, 10);
  assert.equal(move.why, undefined);
  const why = byType.sides.view(p, v, 1);
  assert.equal(why.why, true);
  assert.equal(why.countdown, undefined, 'nobody is moving any more');
  assert.equal(why.answered, null, 'there is no right side');
});
```

`tests/validate.test.js`: `sides` needs exactly two non-empty options.
`tests/gm.test.js`: a `sides` row's working is `"<left> / <right>"`.
`tests/pick-a-side.test.js`: validates; at least 50 cards; every card `type: 'sides'` with two options; `remembers: false`, `teams: false`; no option over 60 characters, since each must be read from across the hall; no two cards with the same pair in either order.

- [ ] **Step 2: Run to verify they fail**

Expected: FAIL — `byType.sides` is undefined, and `probeFor` has no shape for it.

- [ ] **Step 3: Implement**

- The `sides` view, paint branch and CSS: two large panels side by side, labelled **← LEFT WALL** and **RIGHT WALL →**; on the *why* stage both dimmed, with *One person from each side: why?* below.
- `TYPES`, the option check, and `workingOf`.
- Deck: `id: 'pick-a-side'`, `idPrefix: 'ps'`, `sessionSize: 10`, `remembers: false`, `teams: false`. At least 50 pairs, about half Bible and half everyday. Bible premises must be true as stated: write *great fish*, not *whale*, for Jonah. Everyday pairs are food, places, weather and silly hypotheticals — nothing about anyone's body, money, family or romance.
- Page, catalogue entry and `gm.html` pair as in Task 3.

- [ ] **Step 4: Run, verify, measure, mutation-check, commit**

Measure the longest option pair at all four viewport sizes. Mutations: `stages` returning 0; the *why* stage keeping the countdown. Commit the named files.

---

### Task 5: Reverse Charades

**Files:**
- Modify: `core/normalize.js` — variant fields `category` and `seconds`
- Modify: `core/views.js`, `core/paint.js`, `core/theme.css` — new type `charades`
- Modify: `tools/validate.js`, `core/gm.js`
- Create: `games/charades/index.html`, `games/charades/deck.js`
- Modify: `games.js`, `gm.html`
- Test: `tests/normalize.test.js`, `tests/views.test.js`, `tests/validate.test.js`, `tests/gm.test.js`, `tests/charades.test.js`

**Interfaces:**
- Consumes: `countdown` from Task 1; teams from Task 2.
- Produces: type `charades`. The puzzle's `answer` is the word; the variant carries `category`, one of `'Character'`, `'Story'`, `'Object'`, `'Place'`, and an optional `seconds`.
- `byType.charades.stages()` → `2`. Stage 0: `{ turnAround: true }`, no word. Stage 1: `{ word, category, countdown: seconds || 60 }`. Stage 2: `{ word, category }`, no countdown.

- [ ] **Step 1: Write the failing tests**

In `tests/normalize.test.js`: `category` and `seconds` each survive both paths and default to `null`. Task 7 relies on `seconds` too.

In `tests/views.test.js`, add `charades` to `probeFor` and:

```js
test('charades never shows the word before the guesser has turned around', () => {
  const p = normalizePuzzle({ id: 'rc-01', answer: 'Noah',
    variants: [{ type: 'charades', category: 'Character' }] });
  const v = p.variants[0];
  const first = byType.charades.view(p, v, 0);
  assert.equal(first.turnAround, true);
  assert.equal(first.word, undefined, 'the word must not be on screen yet');
  const act = byType.charades.view(p, v, 1);
  assert.equal(act.word, 'Noah');
  assert.equal(act.category, 'Character');
  assert.equal(act.countdown, 60);
  assert.equal(byType.charades.view(p, v, 2).countdown, undefined);
});

test('a charades card can set its own time', () => {
  const p = normalizePuzzle({ id: 'rc-02', answer: 'The Exodus',
    variants: [{ type: 'charades', category: 'Story', seconds: 90 }] });
  assert.equal(byType.charades.view(p, p.variants[0], 1).countdown, 90);
});
```

`tests/validate.test.js`: `category` must be one of the four.
`tests/gm.test.js`: the row shows `"<category>: <word>"`.
`tests/charades.test.js`: validates; at least 80 cards; all four categories present, at least 10 each; `teams: 'required'`; `remembers: false`; every difficulty 1–3 represented; no `answer` over 40 characters.

- [ ] **Step 2–3: Fail, then implement**

- Stage 0 shows **GUESSER: TURN AROUND** large and *Your team acts it out — no words, no pointing at letters* smaller. Stage 1 shows the category small above the word large, and the countdown. Stage 2 shows the word for the guesser.
- Deck: `id: 'charades'`, `idPrefix: 'rc'`, `sessionSize: 10`, `teams: 'required'`, `remembers: false`. At least 80 cards: well-known characters, stories, objects and places. Obscurity sets difficulty. Nothing that cannot be acted without touching someone else; nothing violent to act out — *Goliath's defeat*, not *the beheading of John*.

- [ ] **Step 4: Run, verify, measure, mutation-check, commit**

Mutations: showing `word` on stage 0; `category` dropped from `VARIANT_KEYS`. Commit the named files.

---

### Task 6: Four Corners

**Files:**
- Modify: `core/views.js`, `core/paint.js`, `core/theme.css` — new type `corners`, with four `:root` colour tokens
- Modify: `core/boot.js` — `drawDone` uses the raw deck's `roundDoneHint`
- Modify: `tools/validate.js`, `core/gm.js`
- Create: `games/four-corners/index.html`, `games/four-corners/deck.js`
- Modify: `games.js`, `gm.html`
- Test: `tests/views.test.js`, `tests/validate.test.js`, `tests/gm.test.js`, `tests/boot.test.js`, `tests/four-corners.test.js`

**Interfaces:**
- Consumes: `countdown` from Task 1.
- Produces: type `corners`. A variant carries `prompt`, `options` (exactly four), and the puzzle's `answer`, which is one of the options, and `ref`.
- Corner order is fixed and matches the room: index 0 front-left **RED**, 1 front-right **BLUE**, 2 back-left **GREEN**, 3 back-right **YELLOW**.
- `byType.corners.stages()` → `1`. Stage 0: `{ prompt, corners: [{ colour, text }] × 4, countdown: 10 }`. Stage 1: the same corners, each with `right: true|false`, plus `answered` and `sitDown: true`.
- Produces: a deck-level `roundDoneHint`, a string that replaces the done card's count line when more rounds remain.

- [ ] **Step 1: Write the failing tests**

In `tests/views.test.js`, add `corners` to `probeFor` and:

```js
test('four corners: walk first, then the right corner lights', () => {
  const p = normalizePuzzle({ id: 'fc-01', answer: 'Belshazzar', ref: 'Daniel 5:1-5',
    variants: [{ type: 'corners', prompt: 'Which king saw the writing on the wall?',
      options: ['Nebuchadnezzar', 'Belshazzar', 'Darius', 'Cyrus'] }] });
  const v = p.variants[0];
  const walk = byType.corners.view(p, v, 0);
  assert.deepEqual(walk.corners.map((c) => c.colour), ['red', 'blue', 'green', 'yellow']);
  assert.equal(walk.countdown, 10);
  assert.ok(walk.corners.every((c) => c.right === undefined), 'nothing is marked before the reveal');
  const reveal = byType.corners.view(p, v, 1);
  assert.deepEqual(reveal.corners.map((c) => c.right), [false, true, false, false]);
  assert.equal(reveal.sitDown, true);
  assert.equal(reveal.answered.ref, 'Daniel 5:1-5');
});
```

The right answer here is deliberately not the first option, so a renderer that always marks corner 0 fails.

`tests/validate.test.js`: exactly four options; `answer` is one of them; `ref` present; no two options identical.
`tests/gm.test.js`: the row shows `"<COLOUR>: <answer>"`.
`tests/boot.test.js`: `drawDone` reads `roundDoneHint` from the raw deck — a source check that the done card's count line uses it when it is set.
`tests/four-corners.test.js`: validates; at least 40 questions; `sessionSize: 5`; `teams: false`; a `roundDoneHint` telling everyone to stand; **the right answer is spread across all four corners**, each corner holding between 20% and 30% of the answers, so the room cannot learn that red is usually right; every question has a `ref`.

- [ ] **Step 2–3: Fail, then implement**

- Four `:root` tokens: `--corner-red`, `--corner-blue`, `--corner-green`, `--corner-yellow`, distinguishable on a projector and from one another for colour-blind players. The colour **name** is always printed in its box, so colour is never the only signal.
- Paint: the prompt above a 2×2 grid laid out as the room is. On reveal, the right box at full strength with a heavy border, the others dimmed, and **WRONG CORNERS: SIT DOWN** below.
- Deck: `id: 'four-corners'`, `idPrefix: 'fc'`, `sessionSize: 5`, `teams: false`, `roundDoneHint: 'Everyone stand up — new round!'`. At least 40 questions.
- **Content accuracy**, the heart of this task:
  - Start from `tools/bible-questions.json`, which holds 29 questions already verified against fetched KJV and WEB text, then add more.
  - Fetch every question's passage. The answer must be **stated** in it, not inferred.
  - Check each wrong option against the same passage to confirm it is **not** also right.
  - All four options are the same kind of thing: four kings, four places, four numbers.
  - Record the fetched phrase for each question in the task report.

- [ ] **Step 4: Run, verify, measure, mutation-check, commit**

Measure the longest prompt with four long options at all four viewport sizes. Mutations: marking corner 0 right regardless; dropping `sitDown`; `drawDone` ignoring `roundDoneHint`. Commit the named files.

---

### Task 7: Together

**Files:**
- Modify: `core/normalize.js` — variant field `check` (`seconds` arrived in Task 5)
- Modify: `core/views.js`, `core/paint.js`, `core/theme.css` — new type `challenge`
- Modify: `tools/validate.js`, `core/gm.js`
- Create: `games/together/index.html`, `games/together/deck.js`
- Modify: `games.js`, `gm.html`
- Test: `tests/normalize.test.js`, `tests/views.test.js`, `tests/validate.test.js`, `tests/gm.test.js`, `tests/together.test.js`

**Interfaces:**
- Consumes: `countdown` from Task 1.
- Produces: type `challenge`. The puzzle's `answer` is the challenge itself, like a Hot Potato task; the variant carries `check` and an optional `seconds`.
- `byType.challenge.stages()` → `2`. Stage 0: `{ challenge }`, no countdown. Stage 1: `{ challenge, go: true, countdown: seconds || 60 }`. Stage 2: `{ challenge, check }`.

- [ ] **Step 1: Write the failing tests**

`check` survives both normalize paths. In `tests/views.test.js`, add `challenge` to `probeFor` and:

```js
test('together: read it, go, then check it', () => {
  const p = normalizePuzzle({ id: 'tg-01', answer: 'Line up by birthday, January to December, without talking',
    variants: [{ type: 'challenge', seconds: 90,
                 check: 'Start at one end and say your birthdays out loud.' }] });
  const v = p.variants[0];
  assert.equal(byType.challenge.view(p, v, 0).countdown, undefined, 'nobody starts until GO');
  const go = byType.challenge.view(p, v, 1);
  assert.equal(go.go, true);
  assert.equal(go.countdown, 90);
  const done = byType.challenge.view(p, v, 2);
  assert.equal(done.check, 'Start at one end and say your birthdays out loud.');
  assert.equal(done.countdown, undefined);
});
```

`tests/validate.test.js`: `check` required and non-empty; `seconds` from 10 to 300 when present.
`tests/gm.test.js`: the row's working is the `check`.
`tests/together.test.js`: validates; at least 30 challenges; every one has a `check`; `remembers: false`; nothing that needs running, lifting, props, or physical contact beyond standing next to someone (`/\b(run|lift|carry|piggyback|chair|ball|blindfold)\b/i` rejected).

- [ ] **Step 2–3: Fail, then implement**

- Stage 1 shows **GO!** above the challenge with the countdown; stage 2 shows *Check it:* and the check text.
- Deck: `id: 'together'`, `idPrefix: 'tg'`, `sessionSize: 8`, `remembers: false`; teams left on the default. At least 30 challenges: silent line-ups by birthday, first name, number of siblings or distance travelled to church today; counting to twenty without a pattern; the whole group making a shape; *find someone who…* chains. **No line-up by height, weight or age**, which turns someone's body into the ranking.

- [ ] **Step 4: Run, verify, measure, mutation-check, commit**

Mutations: a countdown on stage 0; `check` dropped from the returned object. Commit the named files.

---

### Task 8: Pass It Down

**Files:**
- Create: `tools/pass-it-down-verses.json` — the hand-chosen references
- Create: `tools/fetch-pass-it-down.js` — the only online step: fetches each reference in KJV and the 1905 Tagalog Bible and writes `tools/pass-it-down-source.json`
- Create: `tools/pass-it-down-source.json` — committed, so everything after runs offline
- Create: `tools/make-pass-it-down.js` — offline generator for the deck
- Modify: `core/views.js`, `core/paint.js`, `core/theme.css` — new type `whisper`
- Modify: `tools/validate.js`, `core/gm.js`
- Create: `games/pass-it-down/index.html`, `games/pass-it-down/deck.js` (generated)
- Modify: `games.js`, `gm.html`
- Test: `tests/views.test.js`, `tests/validate.test.js`, `tests/gm.test.js`, `tests/pass-it-down.test.js`

**Interfaces:**
- Consumes: `countdown` and `advanceAtZero` from Task 1.
- Produces: type `whisper`. A variant carries `quote` (the verse text) and `verse` (its reference); a Tagalog variant has `lang: 'fil'` and its own `quote`, `verse` and `answer`. The puzzle's `answer` is the English reference.
- `byType.whisper.stages()` → `4`. Stage 0: `{ instructions: true }`. Stage 1: `{ quote, countdown: 15, advanceAtZero: true }`. Stage 2: `{ phase: 'whisper' }`, with no quote. Stage 3: `{ phase: 'say' }`, no quote. Stage 4: `{ quote, answered }`.
- Produces: `make-pass-it-down.js` exports `{ build, render, HEADER }`, in the pattern of `tools/make-higher-or-lower.js`.

- [ ] **Step 1: Write the failing tests**

In `tests/views.test.js`, add `whisper` to `probeFor` and:

```js
test('pass it down hides the verse by itself and keeps it hidden until the end', () => {
  const p = normalizePuzzle({ id: 'pd-01', answer: 'John 11:35',
    variants: [{ type: 'whisper', quote: 'Jesus wept.', verse: 'John 11:35' }] });
  const v = p.variants[0];
  assert.equal(byType.whisper.stages(v), 4);
  const show = byType.whisper.view(p, v, 1);
  assert.equal(show.quote, 'Jesus wept.');
  assert.equal(show.countdown, 15);
  assert.equal(show.advanceAtZero, true);
  assert.equal(show.autoAdvance, undefined, 'no music while the verse is read');
  [0, 2, 3].forEach((s) => {
    assert.equal(byType.whisper.view(p, v, s).quote, undefined, 'the verse leaked at stage ' + s);
  });
  assert.equal(byType.whisper.view(p, v, 4).quote, 'Jesus wept.');
});
```

`tests/pass-it-down.test.js`:
- the committed deck equals `render(build(), HEADER)`, comparing against the generator's own `HEADER` and not one sliced out of the file under test;
- every English `quote` equals the KJV text in `tools/pass-it-down-source.json` for its reference, and every Tagalog `quote` equals the Tagalog text — the deck cannot drift from the fetched source;
- at least 40 verses, every one present in both languages;
- difficulty follows length: under 60 characters is 1, under 120 is 2, longer is 3. Assert the three bands are all present;
- `languages: ['en', 'fil']`, `remembers: false`.

- [ ] **Step 2–3: Fail, then implement**

- `tools/pass-it-down-verses.json`: at least 40 well-known references, about a third each short, medium and long. Single verses or short ranges.
- Run `node tools/fetch-pass-it-down.js` once and commit its output. If a fetch fails, stop and report it; never fill a gap from memory.
- Stage 0: *Make two or three lines. Everyone faces away from the screen except the front of each line.* Stage 2: **WHISPER IT DOWN THE LINE.** Stage 3: **LAST IN EACH LINE: SAY IT OUT LOUD.** Stage 4: the verse and its reference.
- Deck metadata: `id: 'pass-it-down'`, `idPrefix: 'pd'`, `sessionSize: 6`, `languages: ['en', 'fil']`, `remembers: false`, and `versions` naming KJV and *Ang Dating Biblia (1905)*, both public domain.

- [ ] **Step 4: Run, verify, measure, mutation-check, commit**

Measure the longest verse in each language on stage 1 and stage 4. Mutations: showing `quote` at stage 2; `advanceAtZero` dropped; a deck quote edited by hand so it no longer matches the source. Commit the named files.

---

### Task 9: Top Answers

**Files:**
- Modify: `core/normalize.js` — variant field `answers`
- Modify: `core/boot.js` — exported `boards`; board keys in `play()`; board state merged into the view before painting
- Modify: `core/controls.js` — `1`–`8` and `x`
- Modify: `core/views.js`, `core/paint.js`, `core/theme.css` — new type `board`
- Modify: `tools/validate.js`, `core/gm.js`
- Create: `games/top-answers/index.html`, `games/top-answers/deck.js`
- Modify: `games.js`, `gm.html`
- Test: `tests/normalize.test.js`, `tests/boot.test.js`, `tests/controls.test.js`, `tests/views.test.js`, `tests/validate.test.js`, `tests/gm.test.js`, `tests/top-answers.test.js`

**Interfaces:**
- Consumes: teams from Task 2, including `award(night, team, points, tag)` and `undo(night)`.
- Produces: `BibleGames.boot.boards`, all pure:
  - `fresh(size)` → `{ revealed: [false × size], strikes: 0, awarded: false }`
  - `reveal(state, index)` → `index` is 0-based; out of range or already revealed returns an equal state
  - `strike(state)` → strikes up to a maximum of 3
  - `revealAll(state)`
  - `total(state, answers)` → the sum of the revealed answers' `points`
  - `setAwarded(state, flag)`
- Produces: `actionFor` maps `'1'`–`'8'` to `'reveal1'`–`'reveal8'`, and `'x'` to `'strike'`.
- Produces: type `board`. A variant carries `prompt`, `answers: [{ text, points }]` with four to eight entries, and an optional `ref`. `byType.board.stages()` → `1`. The view gives `prompt` and `slots: [{ number, text, points, shown }]`. It always carries every slot's text and points; `shown` is `false` for every slot at stage 0 and `true` at stage 1. At stage 0, `boot.js` merges the live board state into the view before painting — `shown` from `revealed`, plus `strikes` and `awarded` — and `paint.js` draws text and points **only for a shown slot**, so a hidden answer is never in the DOM.

- [ ] **Step 1: Write the failing tests**

In `tests/boot.test.js`:

```js
const B = () => globalThis.BibleGames.boot.boards;
const ANSWERS = [{ text: 'Peter', points: 30 }, { text: 'John', points: 20 },
                 { text: 'Judas', points: 15 }, { text: 'Thomas', points: 10 },
                 { text: 'Matthew', points: 5 }];

test('a board reveals what was said, and nothing beyond the board', () => {
  let s = B().fresh(5);
  s = B().reveal(s, 2);
  assert.deepEqual(s.revealed, [false, false, true, false, false]);
  assert.equal(B().total(s, ANSWERS), 15);
  assert.deepEqual(B().reveal(s, 6), s, 'key 7 on a five-answer board');
  assert.deepEqual(B().reveal(s, -1), s);
  assert.deepEqual(B().reveal(s, 2), s, 'already showing');
});

test('three strikes and no more', () => {
  let s = B().fresh(5);
  for (let i = 0; i < 5; i += 1) { s = B().strike(s); }
  assert.equal(s.strikes, 3);
});

test('the board total counts only what has been revealed', () => {
  let s = B().reveal(B().reveal(B().fresh(5), 0), 4);
  assert.equal(B().total(s, ANSWERS), 35, 'Peter and Matthew, not the whole board');
  assert.equal(B().total(B().revealAll(s), ANSWERS), 80);
});

test('the pure board functions do not mutate', () => {
  const s = B().fresh(5);
  B().reveal(s, 0); B().strike(s); B().revealAll(s);
  assert.deepEqual(s, B().fresh(5));
});
```

The values are chosen so the wrong totals differ: revealed-only is 35, the whole board is 80, and the third answer alone is 15.

In `tests/controls.test.js`: `'1'` maps to `'reveal1'`, `'8'` to `'reveal8'`, `'9'` and `'0'` to `null`, `'x'` and `'X'` to `'strike'`.

`answers` survives both normalize paths and defaults to `null`.

In `tests/views.test.js`, add `board` to `probeFor` and:

```js
test('a board starts with every answer hidden and ends with all of them shown', () => {
  const p = normalizePuzzle({ id: 'ta-01', answer: 'Disciples',
    variants: [{ type: 'board', prompt: 'Name one of the twelve disciples', answers: ANSWERS }] });
  const v = p.variants[0];
  const play = byType.board.view(p, v, 0);
  assert.equal(play.slots.length, 5);
  assert.deepEqual(play.slots.map((x) => x.shown), [false, false, false, false, false]);
  assert.deepEqual(play.slots.map((x) => x.number), [1, 2, 3, 4, 5]);
  assert.equal(play.slots[2].text, 'Judas', 'the text travels with the view so a key can reveal it');
  assert.deepEqual(byType.board.view(p, v, 1).slots.map((x) => x.shown),
                   [true, true, true, true, true]);
});
```

with `ANSWERS` as defined in the `tests/boot.test.js` block above. Hiding is then `paint.js`'s job: a slot whose `shown` is false must contribute no answer text to the DOM — check that in the browser step.

`tests/validate.test.js`: four to eight answers; each with non-empty `text` and a positive integer `points`; no two `text` values equal.
`tests/gm.test.js`: the row lists every answer with its points.

`tests/top-answers.test.js`:
- validates; at least 25 boards; `teams: 'required'`; `remembers: false`;
- **nothing calls the points a survey**: no string in the deck matches `/\b(surveyed|survey says|people said|of people)\b/i`;
- each board's answers are sorted by points, highest first;
- every board that asks for a fact — a list of disciples, plagues, tribes — carries a `ref`, and every answer on it is a genuine member of that list, verified against fetched text.

- [ ] **Step 2–3: Fail, then implement**

- `boards` in `core/boot.js`, outside `play()`, exported.
- `play()` keeps a map from puzzle id to board state. It is reset by a new round, reshuffle, original order, restart and the start screen, and kept across ArrowLeft and redraws. When the current view is a `board`, the actions do the following, then redraw:
  - `reveal1`–`reveal8` reveal that slot
  - `strike` adds a strike
  - `teamA`, `teamB`, `teamC` award `total` to that team with the board id as `tag`, once only
  - `undo` undoes the last team change, and if the undone entry's `tag` is this board's id, clears `awarded`
- The first Space on a board advances to stage 1, which reveals everything; the second moves on.
- Paint: a board of numbered slots. Hidden slots show their number; revealed ones show the text and its points. Strikes are drawn as **X** marks, and **STEAL!** appears at three. The board total sits beside them.
- Deck: `id: 'top-answers'`, `idPrefix: 'ta'`, `sessionSize: 6`, `teams: 'required'`, `remembers: false`. At least 25 boards. The points are the designer's judgement of how well known each answer is, labelled only as points.

- [ ] **Step 4: Run, verify, check in a browser, mutation-check, commit**

In a browser with two teams: reveal three answers, strike twice, award to B, and confirm B's score rose by exactly the revealed total; award again and confirm nothing changes; Backspace and confirm the board can be awarded again; press 8 on a five-answer board and confirm nothing changes. Measure an eight-answer board at all four viewport sizes.

Mutations: `total` summing every answer; `award` firing twice; `reveal` accepting index 6 on a five-answer board. Commit the named files.
