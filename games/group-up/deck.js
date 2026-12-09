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
    { id: 'gu-002', answer: 'Find a snack everyone in your group likes',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-003', answer: 'Standing where you are, make a boat shape using only your arms, with no touching',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-004', answer: 'Find a hobby you all enjoy',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-005', answer: "Make the shape of Noah's ark using only your arms, standing where you are, with no touching",
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-006', answer: 'Agree on the best story Jesus told, and say why',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-007', answer: 'Agree on a mascot for the youth group and what to name it',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-008', answer: 'Find one thing every one of you is looking forward to this month',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-009', answer: 'Agree on the Bible meal you would most like to have shared in',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-010', answer: 'Find two things every one of you likes',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-011', answer: 'Together, make a heart shape with your arms, standing where you are, with no touching',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-012', answer: 'Find a Bible character you would all like to meet',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-013', answer: 'Which miracle of Jesus would you all want to see again? Agree, and say why',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-014', answer: 'Show the fiery furnace of Daniel 3 using only your arms, standing where you are, with no touching',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-015', answer: 'Agree on the bravest person in the Bible and say why',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-016', answer: 'Agree on a name for your group from a Bible place',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-017', answer: 'Together, think of a song everyone knows and hum it',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-018', answer: 'Act out the story of David and Goliath in thirty seconds, together',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-019', answer: 'Pick an animal from the Bible and make it your group name',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-020', answer: 'Retell the feeding of the five thousand, one word each in turn',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-021', answer: 'Take turns saying a favourite Bible story, passing is fine, and notice which comes up most',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-022', answer: 'Find one place in the Philippines you would all love to visit',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-023', answer: 'Together, name as many of the twelve disciples as you can',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-024', answer: 'Find three foods all of you enjoy',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-025', answer: 'Come up with a group cheer using just three words',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-026', answer: 'Name as many of the Gospel writers as you can, together',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-027', answer: 'Agree on which animal you would most like to have seen go into the ark, and why',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-028', answer: 'Create a group name and a motion that goes with it',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-029', answer: 'Together, recall as many gifts of the wise men as you can',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-030', answer: 'Daniel was thrown to the lions and God shut their mouths. Agree on what that story teaches',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-031', answer: 'Find a hymn or worship song you all know, and hum the chorus',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-032', answer: 'Invent a group handshake using only hand signals, with no touching',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-033', answer: 'Agree on one thing you are all thankful for, and say it together',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-034', answer: 'Agree on one way to be kind to someone this week',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-035', answer: 'Make up a title for a worship song about creation, together',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-036', answer: 'Decide what your group would pray for the church',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-037', answer: 'Make up a harmless rule for the hall that everyone would love',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-038', answer: 'With your arms, standing where you are, make a mountain shape, with no touching',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-039', answer: 'Rank these together, best first: sunrise, sunset, rainbow, starry night',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-040', answer: 'Together, choose a Bible story and agree on its one-sentence lesson',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
    { id: 'gu-041', answer: 'Plan the perfect fellowship meal, with one dish from each of you',
      variants: [{ type: 'card', kind: 'task', group: 4 }] },
    { id: 'gu-042', answer: 'David and Jonathan were best friends, even when it cost Jonathan the throne. Agree on one thing that made them good friends',
      variants: [{ type: 'card', kind: 'task', group: 2 }] },
    { id: 'gu-043', answer: 'Plan one kind thing your group can do for the church this month',
      variants: [{ type: 'card', kind: 'task', group: 6 }] },
    { id: 'gu-044', answer: 'Agree on a two-minute plan to welcome a visitor next Sabbath',
      variants: [{ type: 'card', kind: 'task', group: 3 }] },
    { id: 'gu-045', answer: 'Agree on three words that describe Sabbath',
      variants: [{ type: 'card', kind: 'task', group: 5 }] },
  ],
};
