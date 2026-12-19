// Rules of Chi chi chành chành. These functions do not use the DOM.
// The child holds a finger on the open hand while the đồng dao plays. On the last word, the hand
// closes. The child must pull the finger out while the hand closes.
// Level 1: the hand closes slowly. Level 2: the hand closes fast, and one time in the song it
// moves a little, as a trick. A finger that leaves the hand before the end only stops the song.
// A higher step closes the hand faster. Steps 3 and 4 of level 2 have two tricks.

// The time that the hand takes to close, for each step of each level.
export const CLOSE_MS = { 1: [1300, 1100], 2: [900, 750, 650, 600] };

import { randInt } from './random.js';

export const LINES = 6;

/** The time in milliseconds that the hand takes to close. */
export function closeTime(level, step = 1) {
  const list = CLOSE_MS[level >= 2 ? 2 : 1];
  return list[Math.min(list.length, Math.max(1, step)) - 1];
}

/** A round. tricks has the lines after which the hand moves as a trick. */
export function makeRound(level, rand = Math.random, step = 1) {
  // A trick comes after a line in the middle of the song, not after the last line.
  const tricks = [];
  const count = level < 2 ? 0 : step >= 3 ? 2 : 1;
  while (tricks.length < count) {
    const after = randInt(rand, 1, LINES - 2);
    if (!tricks.includes(after)) tricks.push(after);
  }
  return { level, step, tricks, closeMs: closeTime(level, step) };
}

/**
 * What happens when the finger leaves the hand.
 * @param {'song'|'closing'|'closed'} phase
 * @returns {'wait'|'escaped'|'caught'}
 */
export function lift(phase) {
  if (phase === 'closing') return 'escaped';
  if (phase === 'closed') return 'caught';
  return 'wait';
}
