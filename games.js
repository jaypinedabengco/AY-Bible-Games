/*
 * The games on the front page.
 *
 * To add one: copy games/book-names/ to games/your-game/, edit its deck,
 * then add an entry here. That is the whole wiring - the engine handles any
 * "show a prompt, reveal in stages, move on" game.
 *
 * status: 'ready'  - a playable link
 *         'parked' - greyed out and not clickable
 *
 * group:  which heading it sits under on the front page - one of the keys in
 *         GAME_GROUPS below. A game with a missing or unknown group still
 *         shows, under "More games", so a typo never hides a game.
 *
 * The parked ones are not placeholders. docs/future-games.md sets out how each
 * is meant to work, which renderer it needs, what its deck looks like and what
 * would make it fail - written while the reasoning was fresh, so nobody has to
 * reconstruct it later.
 */
// The front page's headings, in the order they appear. Grouped by what the room
// is doing, because that is what the driver is choosing between on the night.
window.GAME_GROUPS = [
  {
    key: 'tools',
    title: 'Tools',
    blurb: 'Helpers for any activity: scores, music, timers, groups.',
  },
  {
    key: 'move',
    title: 'Get the room moving',
    blurb: 'Everyone on their feet. No teams, no scores - good for warming up.',
  },
  {
    key: 'guess',
    title: 'Guess from the screen',
    blurb: 'Something from the Bible on the screen. The room calls out the answer.',
  },
  // ---- Disappearing Verse + Sword Drill ----
  {
    key: 'word',
    title: 'Into the Word',
    blurb: 'Open your Bibles. Find it fast, learn it by heart.',
  },
  {
    key: 'teams',
    title: 'Team games',
    blurb: 'The room splits into teams or lines that play against each other.',
  },
];

window.GAMES = [
  {
    title: 'Scoreboard',
    group: 'tools',
    href: 'toolkit/scoreboard/index.html',
    blurb: 'Big team totals for the whole night. Points from the team games add up here too.',
    meta: 'Tool',
    status: 'ready',
  },
  {
    title: 'Music & Stop',
    group: 'tools',
    href: 'toolkit/music-stop/index.html',
    blurb: 'Music that stops when it likes. For a real hot potato, musical chairs or freeze.',
    meta: 'Tool',
    status: 'ready',
  },
  {
    title: 'Countdown',
    group: 'tools',
    href: 'toolkit/countdown/index.html',
    blurb: 'Big timer for the whole room. Beeps at zero.',
    meta: 'Tool',
    status: 'ready',
  },
  {
    title: 'Group Maker',
    group: 'tools',
    href: 'toolkit/group-maker/index.html',
    blurb: 'How many groups, and how big. Or shuffle a list of names into groups.',
    meta: 'Tool',
    status: 'ready',
  },
  {
    title: 'Random Picker',
    group: 'tools',
    href: 'toolkit/picker/index.html',
    blurb: 'Pick a number or a name. Nobody twice until everyone has had a turn.',
    meta: 'Tool',
    status: 'ready',
  },
  {
    title: 'Bible Book Names',
    group: 'guess',
    href: 'games/book-names/index.html',
    blurb: 'Picture clues combine into a book of the Bible. Jeans + sis. XO + dos.',
    meta: 'Ready to play',
    status: 'ready',
  },
  {
    title: 'Who Said It?',
    group: 'guess',
    href: 'games/who-said-it/index.html',
    blurb: 'A line someone in the Bible said. The room says who said it.',
    meta: 'Ready to play',
    status: 'ready',
  },
  {
    title: 'Who Did It?',
    group: 'guess',
    href: 'games/who-did-it/index.html',
    blurb: 'A deed instead of a line. Cut off a soldier’s ear. Climbed a tree.',
    meta: '46 people · English and Tagalog',
    status: 'ready',
  },
  {
    // Playable in words now; the pictures arrive object by object through the
    // deck manager, and nothing else changes when they do.
    title: 'The Object Trail',
    group: 'guess',
    href: 'games/object-trail/index.html',
    blurb: 'Honey and a lion. Objects from one story, a step at a time, until the room has it.',
    meta: 'Ready to play',
    status: 'ready',
  },
  {
    // The one game here with a gambling shape: the room commits before it
    // knows - which is exactly why a two-way question is right here and was
    // wrong for What Came First?.
    title: 'Higher or Lower',
    group: 'guess',
    href: 'games/higher-or-lower/index.html',
    blurb: 'A number from scripture, then a second one to bet on. Noah or Methuselah?',
    meta: '34 numbers · English',
    status: 'ready',
  },
  {
    // Grew out of the "Before or After" proposal, and outgrew its name: a
    // two-way question is a coin flip, so it asks for an ORDER of three.
    title: 'What Came First?',
    group: 'guess',
    href: 'games/what-came-first/index.html',
    blurb: 'Three things from the Bible, scrambled. The room puts them in order.',
    meta: '50 puzzles · English and Tagalog',
    status: 'ready',
  },
  {
    // Built and wired, deliberately greyed out: the deck is empty until it has
    // pictures. Set status to 'ready' once it can fill a round.
    title: 'Bible Character Names',
    group: 'guess',
    href: 'games/character-names/index.html',
    blurb: 'Picture clues combine into a person from a story. Same game, new answers.',
    meta: 'Collecting pictures',
    status: 'parked',
  },
  {
    // The first game with a map. Two extents, and the deck picks the tighter
    // one automatically from each place's coordinates.
    title: 'Name the Place',
    group: 'guess',
    href: 'games/name-the-place/index.html',
    blurb: 'A dot on the map of the Bible world. The room says what place it is.',
    meta: '53 places · English and Tagalog',
    status: 'ready',
  },
  {
    // The first deck here that is not used up by being played. The room
    // supplies the performance; the deck supplies only the prompt.
    title: 'Hot Potato',
    group: 'move',
    href: 'games/hot-potato/index.html',
    blurb: 'Pass something round while the music plays. It stops when it likes.',
    meta: '162 cards · English',
    status: 'ready',
  },
  {
    // The mixer: music, then GROUPS OF N, then a short task for each group.
    title: 'Group Up',
    group: 'move',
    href: 'games/group-up/index.html',
    blurb: 'Wander while the music plays. When it stops, find your group.',
    meta: '45 tasks · English',
    status: 'ready',
  },
  {
    // No right answer: two choices, the room walks to a wall, one person from
    // each side says why.
    title: 'Pick a Side',
    group: 'move',
    href: 'games/pick-a-side/index.html',
    blurb: 'Two choices. Walk to the left wall or the right. Then say why.',
    meta: '51 pairs · English',
    status: 'ready',
  },
  {
    // Teams: the guesser faces away, the team acts the word out, A/B/C score.
    title: 'Reverse Charades',
    group: 'teams',
    href: 'games/charades/index.html',
    blurb: 'One guesser turns their back. Their team acts out the Bible word.',
    meta: '104 cards · English',
    status: 'ready',
  },
  {
    // Everyone walks to the corner they believe; the wrong corners sit down.
    title: 'Four Corners',
    group: 'move',
    href: 'games/four-corners/index.html',
    blurb: 'A question, four answers, four corners of the hall. Walk to the one you believe.',
    meta: '48 questions · English',
    status: 'ready',
  },
  {
    // The whole room against the clock: line up silently, count with no pattern.
    title: 'Together',
    group: 'move',
    href: 'games/together/index.html',
    blurb: 'One challenge for the whole room, against the clock. No talking, no touching.',
    meta: '36 challenges · English',
    status: 'ready',
  },
  {
    // Telephone with scripture: the front of each line sees a verse for fifteen
    // seconds, then it hides itself and is whispered down the line.
    title: 'Pass It Down',
    group: 'teams',
    href: 'games/pass-it-down/index.html',
    blurb: 'A verse for fifteen seconds, then it hides. Whisper it down the line.',
    meta: '45 verses · English and Tagalog',
    status: 'ready',
  },
  {
    // Two or three teams call out answers to a prompt; the driver reveals them.
    title: 'Top Answers',
    group: 'teams',
    href: 'games/top-answers/index.html',
    blurb: 'A prompt, a board of hidden answers worth points. Teams call them out; the driver reveals.',
    meta: '45 boards · English',
    status: 'ready',
  },
  // ---- Disappearing Verse + Sword Drill ----
  {
    // A memory verse read together, then said again as its words disappear.
    title: 'Disappearing Verse',
    group: 'word',
    href: 'games/disappearing-verse/index.html',
    blurb: 'Read a memory verse together. Its words disappear until you say it by heart.',
    meta: '31 verses · English and Tagalog',
    status: 'ready',
  },
  {
    // The Pathfinder drill: Bibles held high, a reference, first to find it reads.
    title: 'Sword Drill',
    group: 'word',
    href: 'games/sword-drill/index.html',
    blurb: 'Bibles closed and held high. CHARGE! First to find the verse stands and reads it.',
    meta: '83 cards · English and Tagalog',
    status: 'ready',
  },
  // ---- Name That Hymn ----
  {
    // The laptop plays the opening notes; the room names the hymn. Every tune
    // and every hymn number is fetched (tools/fetch-name-that-hymn.js), and
    // every hymn is public domain, tune and words.
    title: 'Name That Hymn',
    group: 'guess',
    href: 'games/name-that-hymn/index.html',
    blurb: 'The opening notes of a hymn from our hymnal. Name it before the next notes play.',
    meta: '28 hymns · English',
    status: 'ready',
  },
  // ---- Two Truths and a Lie + Bible Taboo ----
  {
    // A Bible person, three statements, one of them false. Teams vote with
    // their fingers; every team that found the lie scores, once.
    title: 'Two Truths and a Lie',
    group: 'teams',
    href: 'games/two-truths/index.html',
    blurb: 'A Bible person and three things about them. Two are true. Which one is the lie?',
    meta: '45 people · English',
    status: 'ready',
  },
  {
    // The describer sees a word and four banned words; their team faces away
    // and guesses; the other teams shout BUZZ! at a slip.
    title: 'Bible Taboo',
    group: 'teams',
    href: 'games/bible-taboo/index.html',
    blurb: 'Describe the Bible word to your team without saying any of the four banned words.',
    meta: '80 cards · English',
    status: 'ready',
  },
  // ---- Bible Jeopardy ----
  {
    // Five categories, tiles worth 1 to 5; teams pick a tile and race to answer.
    title: 'Bible Jeopardy',
    group: 'teams',
    href: 'games/bible-jeopardy/index.html',
    blurb: 'Five categories, tiles worth 1 to 5, one hidden Double. Teams pick a tile and race to answer.',
    meta: '6 boards · English',
    status: 'ready',
  },
  // ---- Emoji Stories + Zoom In ----
  {
    // A story, a person or a parable told in emoji, each emoji standing for
    // words that are in the passage itself.
    title: 'Emoji Stories',
    group: 'guess',
    href: 'games/emoji-stories/index.html',
    blurb: 'A Bible story told in emoji. ⛵ 🌊 🐟 — who is it?',
    meta: '54 stories, people and parables · English',
    status: 'ready',
  },
  {
    // A famous painting, first very close up, then further and further out;
    // the sooner a team names the story, the more it is worth.
    title: 'Zoom In',
    group: 'guess',
    href: 'games/zoom-in/index.html',
    blurb: 'A famous Bible painting, starting very close up. Name the story before it zooms out.',
    meta: '31 famous paintings · English',
    status: 'ready',
  },
];
