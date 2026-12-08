/*
 * Group Up - the deck.
 *
 * HAND-WRITTEN. The mixer: music plays while everyone wanders, it stops
 * without warning, the screen shouts GROUPS OF N, everyone scrambles into
 * groups, and then each group does the short task on the next screen together.
 *
 * It is Hot Potato's `card` type with `group: N` on the variant, which turns
 * the STOP screen into GROUPS OF N with a silent ten-second countdown. The
 * countdown does NOT advance by itself: the driver waits for stragglers.
 *
 * THE RULE FOR A TASK: it is something the GROUP does together. Never one
 * person picked by a trait, and nothing about anyone's body, looks, family,
 * money, romance or faith journey that somebody might dread sharing. These are
 * icebreakers and light faith conversation - find something in common, agree
 * on a favourite story, make a shape, make a quick decision. No props, phones
 * or paper, and nothing that needs running in a small hall. Each is short
 * enough to read from the back of the hall, and each starts with a verb for the
 * group so no one is singled out.
 *
 * The text is in `answer` because a task IS its own identity: validate.js
 * rejects two puzzles with the same answer. At least five tasks at every size
 * from 2 to 6, because the size is what the screen shouts.
 */
window.DECK = {
  id: 'group-up',
  title: 'Group Up',
  idPrefix: 'gu',
  shuffle: true,
  // Never used up by being played: the same task is different with different people.
  remembers: false,
  // Teams make no sense when the groups reshuffle every round.
  teams: false,
  sessionSize: 10,
  languages: ['en'],
  // The range the music stops in, in seconds - drawn fresh every round.
  musicSeconds: [8, 25],
  howToPlay: [
    'Wander while the music plays. When it stops, join a group of the size on the screen.',
    'Then your group does the task on the next screen, together.',
  ],
  puzzles: [
    { id: 'gu-001', answer: 'Find one thing you all have in common',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-002', answer: 'Find three things you both like to eat',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-003', answer: 'Make the shape of a boat using only yourselves',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-004', answer: 'Find one thing all three of you have in common',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-005', answer: "Make the shape of Noah's ark using only yourselves",
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-006', answer: 'Agree on the best story Jesus told, and say why',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-007', answer: 'Pick a favourite parable of Jesus and tell each other why',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-008', answer: 'Find one thing all six of you have in common',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-009', answer: 'Agree on the best miracle in the Bible and say why',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-010', answer: 'Find two things every one of you likes',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-011', answer: 'Make the shape of a heart using only yourselves',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-012', answer: 'Find a Bible character you would both like to meet',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-013', answer: 'Agree on the best miracle Jesus did, and say why',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-014', answer: 'Make a statue of the three Hebrews in the fire, using only yourselves',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-015', answer: 'Agree on the bravest person in the Bible and say why',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-016', answer: 'Agree on a name for your group from a Bible place',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-017', answer: 'Together, think of a song you both know and hum it',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-018', answer: 'Act out the story of David and Goliath in thirty seconds, together',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-019', answer: 'Agree on a name for your group taken from the Bible',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-020', answer: 'Retell the feeding of the five thousand, one word each in turn',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-021', answer: 'Share a favourite Bible story and decide which one to retell to the room',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-022', answer: 'Find one place in the Philippines you have both been to',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-023', answer: 'Together, name as many of the twelve disciples as you can',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-024', answer: 'Find three foods all of you enjoy',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-025', answer: 'Come up with a group name and a group cheer',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-026', answer: 'Together, name all four Gospels and put them in order',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-027', answer: 'Agree on one thing to thank God for today',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-028', answer: 'Come up with a group name and a motion that goes with it',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-029', answer: 'Together, name the three gifts the wise men brought',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-030', answer: 'Agree on the most encouraging verse you know, and say it together',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-031', answer: 'Find a hymn or worship song you all know, and hum the chorus',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-032', answer: 'Tell each other your favourite Bible verse, then pick one to share with the room',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-033', answer: 'Agree on a short prayer of thanks, and say it together',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-034', answer: 'Agree on one way to be kind to someone this week',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-035', answer: 'Share where you each would most like to visit, then pick one for all of you',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-036', answer: 'Agree on one thing your group would pray for the church',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-037', answer: 'Find something you both did last week',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-038', answer: 'Make the shape of a mountain to remember the Sermon on the Mount',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-039', answer: 'Share your favourite Bible story and agree on a winner',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-040', answer: 'Make a human bridge shape to show how Jesus connects us to God',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-041', answer: 'Plan the perfect fellowship meal, with one dish from each of you',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-042', answer: 'Share what makes a good friend, then agree on one word for it',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-043', answer: 'Plan one kind thing your group can do for the church this month',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-044', answer: 'Think of a game or sport all three of you like to watch',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-045', answer: 'Agree on three words that describe Sabbath',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
  ],
};
