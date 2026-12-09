/*
 * Together - the deck.
 *
 * HAND-WRITTEN. The whole room works on one challenge against the clock:
 * read it, GO!, then the Game Master checks it. Teams are available, so a
 * line-up can be raced team against team.
 *
 * THE RULES FOR A CHALLENGE
 *  - No ranking by body: no line-up by height, weight or age.
 *  - No ranking by anything private: nothing about family (how many brothers
 *    and sisters), home, how far or how long the trip to church is, what time
 *    someone wakes, school or marks, money, or how often someone prays or reads
 *    the Bible. tests/together.test.js holds the full list of words a card may
 *    not use.
 *  - Fine: birthday month, first name, a favourite (animal, food, song, book
 *    of the Bible).
 *  - A small hall, and no contact: no running, lifting, carrying, props or
 *    blindfolds, and nothing that needs people to touch. The group is mixed.
 *  - Every challenge has a clear way to tell whether the room did it: the
 *    `check`, shown on the last screen and in the Game Master's list.
 *  - No Bible fact is stated as a claim; the Bible challenges lean only on the
 *    canonical order, Genesis first and Revelation last.
 *
 * The challenge is the puzzle's `answer`; the variant carries the `check` and
 * an optional `seconds`.
 */
window.DECK = {
  id: 'together',
  title: 'Together',
  idPrefix: 'tg',
  shuffle: true,
  // A challenge is not used up by being played.
  remembers: false,
  sessionSize: 8,
  languages: ['en'],
  howToPlay: [
    'Read the challenge. Nobody starts until the screen says GO!',
    'The whole room works on it together against the clock. Then the Game Master checks it.',
  ],
  puzzles: [
    { id: 'tg-001', answer: 'Line up by birthday, January to December, without talking',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Start at the January end and ask each person to say their birthday out loud: every month must come at or after the one before it.' }] },
    { id: 'tg-002', answer: 'Line up by first name, A to Z, without talking',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'Start at the A end and ask each person to say their first name: every name must come at or after the one before it in the alphabet.' }] },
    { id: 'tg-003', answer: 'Line up by how many letters are in your first name, fewest to most, without talking',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'Start at the fewest end and ask each person to say their name and count its letters aloud: the counts must never go down.' }] },
    { id: 'tg-004', answer: 'Line up by your favourite fruit, A to Z, without talking',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'Start at the A end and ask each person to say their favourite fruit: every one must come at or after the one before it in the alphabet. The same fruit twice is fine.' }] },
    { id: 'tg-005', answer: 'Line up by the last letter of your first name, A to Z, without talking',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'Start at the A end and ask each person to say their first name: the last letters must never go back in the alphabet.' }] },
    { id: 'tg-006', answer: 'Line up by your favourite colour in rainbow order, red first and violet last, without talking',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'Walk down the line and ask each person to say their colour: red, orange, yellow, green, blue, indigo, violet, never going back. A colour that is not in the rainbow goes where its nearest rainbow colour is.' }] },
    { id: 'tg-007', answer: 'Line up by your favourite number from 1 to 100, smallest to biggest, without talking',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'Walk down the line and ask each person to say their number: it must never go down.' }] },
    { id: 'tg-008', answer: 'Line up by the day of the month you were born, from the 1st to the 31st, without talking',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Start at the 1st and ask each person to say their day of the month: the days must never go down. The month does not matter.' }] },
    { id: 'tg-009', answer: 'Line up by how many languages you can speak, fewest to most, without talking',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'Walk down the line and ask each person to say how many: the numbers must never go down. Filipino and English both count.' }] },
    { id: 'tg-010', answer: 'Line up by your favourite book of the Bible, Genesis first and Revelation last, without talking',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Ask each person to say their favourite book: every one must come at or after the one before it in the Bible. The same book twice is fine.' }] },
    { id: 'tg-011', answer: 'Stand in a circle in birthday order, January round to December, clockwise, without talking',
      variants: [{ type: 'challenge', seconds: 120,
        check: 'Start at the person nearest the front and go clockwise, asking each to say their birthday: the months must never go back, and December must sit next to January.' }] },
    { id: 'tg-012', answer: 'Make two lines and race them: each line sorts itself by birthday, January to December, without talking',
      variants: [{ type: 'challenge', seconds: 120,
        check: 'Check one line at a time, asking each person to say their birthday. The line with the fewest people out of order wins; if both are right, the first one finished wins.' }] },
    { id: 'tg-013', answer: 'Count to twenty out loud as one group, one person at a time, no pattern. If two people speak at once, start again',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'The group must reach twenty with no two people speaking at once and no one taking turns in an order round the room. The Game Master makes the call on any pattern.' }] },
    { id: 'tg-014', answer: 'Count down from twenty to one out loud as one group, one person at a time, no pattern. If two speak at once, start again',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'They must reach one with no two voices at once and no pattern. The Game Master listens for the turns and restarts them if two speak together.' }] },
    { id: 'tg-015', answer: 'Sit where you are with your eyes closed and count to fifteen out loud, one person at a time. If two speak at once, start again',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'They must reach fifteen with nobody speaking at the same time as another person and nobody peeking.' }] },
    { id: 'tg-016', answer: 'Say the alphabet out loud, A to Z, one person per letter, no pattern. If two speak at once, start again',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'All twenty-six letters must come out in order, each said by one voice, with no two voices at once and no one repeating a pattern.' }] },
    { id: 'tg-017', answer: 'Name the twelve months in order, one person per month, no pattern. If two speak at once, start again',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'January to December must come out in order, each month said by a single person, with no two voices at once.' }] },
    { id: 'tg-018', answer: 'Count by sevens to seventy, out loud as one group, one person at a time, no pattern',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'They must say 7, 14, 21 and on to 70, each number said by one person with no two voices at once and no wrong numbers. A wrong number means start again.' }] },
    { id: 'tg-019', answer: 'Name books of the Bible in a chain: each book must begin with the last letter of the one before. One person at a time, no repeats. Aim for twelve',
      variants: [{ type: 'challenge', seconds: 120,
        check: 'Count the books named: twelve or more means they did it. Each must be a real book of the Bible, none repeated, each starting with the last letter of the one before. 1 and 2 Samuel count as one book.' }] },
    { id: 'tg-020', answer: 'Clap once, all together, with no signal and no counting out loud. It should sound like one clap',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'The Game Master listens: one single clap with no ripple of echoes counts. They must do it three times in a row.' }] },
    { id: 'tg-021', answer: 'Name twenty different animals out loud as one group, one person at a time, no repeats. If two people speak at once, start again',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Count the animals: twenty with no repeats and no two voices at once means they did it. The Game Master rules on whether a name really is an animal.' }] },
    { id: 'tg-022', answer: 'Hum one note together, all at the same pitch, and stop all at the same moment, without any signal',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'The Game Master listens: one steady note from the whole room, and they must stop together, not trailing off.' }] },
    { id: 'tg-023', answer: 'Mirror a leader: everyone copies one person\'s arm movements at the same moment, without talking. Pass the leading to someone new three times',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Watch for people moving late or doing something different. The leading must pass three times, without anyone speaking, and the room must stay in step.' }] },
    { id: 'tg-024', answer: 'Do the wave: arms up then down, one person after another, all the way round the hall and back to the first person, without talking',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'The wave must pass to every person and come back to the start with no gap and no one skipped, with nobody touching anyone.' }] },
    { id: 'tg-025', answer: 'Stand in a big circle, evenly spaced, without talking. Everyone must be able to see everyone\'s face',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'Look from the front: no gaps wider than the rest, no one tucked behind someone else, and nobody touching.' }] },
    { id: 'tg-026', answer: 'Stand in a square with the same number of people on each side, without talking',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Count the sides: they must differ by no more than one person, with the corners filled and nobody in the middle.' }] },
    { id: 'tg-027', answer: 'Stand in the shape of a huge capital letter T, without talking and without touching',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Look from the front: a straight line across the top and a straight line down the middle. Anyone off the line means they are not done yet.' }] },
    { id: 'tg-028', answer: 'Stand in two straight rows facing each other, with the same number in each row, without talking',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Count each row: the numbers must match, or differ by one if the room is an odd number. Rows must be straight, with everyone facing a partner.' }] },
    { id: 'tg-029', answer: 'Agree as a group on one Filipino food to share, then show it: every single person raises a hand to say yes',
      variants: [{ type: 'challenge', seconds: 45,
        check: 'Every hand is up. If anyone still disagrees, they were not done.' }] },
    { id: 'tg-030', answer: 'Everyone shows the same number of fingers, from one to five, at the same moment, without talking. Try again until it matches',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'Everyone shows the same number at the same moment. Count the hands: no one holding a different number.' }] },
    { id: 'tg-031', answer: 'Decide in silence whether the whole room stands by the left wall or the right wall. Everyone must end up on the same side',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'Nobody is on the other side. No one may point or gesture a direction. Eye contact and small movements are fine.' }] },
    { id: 'tg-032', answer: 'Pick one Bible story as a group, then all say the name of its main character together on the same beat',
      variants: [{ type: 'challenge', seconds: 60,
        check: 'The Game Master listens: one name, one voice. If two different names come out, they were not agreed.' }] },
    { id: 'tg-033', answer: 'Find someone who was born in the same month as you, and stand together. Everyone must be in a group of their own month. Anyone on their own joins the nearest group',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Ask each group to say its month: everyone who could match someone does, and no month is split across two groups. A group may have an extra person or two who joined it; do not ask who.' }] },
    { id: 'tg-034', answer: 'Find someone whose first name has the same number of letters as yours, and stand together as a pair or group. Anyone on their own joins the nearest group',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Ask each group to count letters aloud: everyone who could match someone does, and no number is split across two groups. A group may have an extra person or two who joined it; do not ask who.' }] },
    { id: 'tg-035', answer: 'Pick your favourite: dog, cat, bird or fish. Find everyone who picked the same as you, and stand together. Anyone on their own joins the nearest group',
      variants: [{ type: 'challenge', seconds: 90,
        check: 'Ask each group to say its pick: everyone who could match someone does, and no pick is split across two groups. A group may have an extra person or two who joined it; do not ask who.' }] },
    { id: 'tg-036', answer: 'Make one long chain where each person stands beside someone they share something with, like a favourite food, a hobby or a favourite song',
      variants: [{ type: 'challenge', seconds: 120,
        check: 'Walk the chain and ask each neighbouring pair to say what they share: no pair may be left without something, and no one may stand outside the chain.' }] },
  ],
};
