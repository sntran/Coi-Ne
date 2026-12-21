// Rules for the game "Đầu, vai, đầu gối" (Head, shoulders, knees). These functions do not use the DOM.
//
// Sỏi says a part of the body, and each child touches it. The camera sees the touch (js/logic/body.js).
// Level 1: the big parts (head, tummy, shoulders, hands up). Step 1 shows the picture at once.
//          Step 2 shows it only when the children need help.
// Level 2: more parts (ears, nose, knees, toes). The same two steps.
// Level 3: two parts in a row, then three, as in the song.
// Level 4: Sỏi says the part in the other language (English, or Vietnamese in English mode):
//          one part, then two parts in a row.
// When the camera does not see the legs (a child sits, or the room is small), the game asks only
// for the parts of the upper body.

import { pick, shuffle } from './random.js';
import { LEG_PARTS } from './body.js';

export const BODY_STEPS = [2, 2, 2, 2];

export const LEVEL_PARTS = Object.freeze({
  1: ['head', 'tummy', 'shoulders', 'up'],
  2: ['head', 'ears', 'nose', 'shoulders', 'tummy', 'knees', 'toes', 'up'],
});

// A child must do the part for this many looks of the camera in a row (about a third of a second).
export const HOLD_LOOKS = 4;

/** The parts that a level can ask for. */
export function partsFor(level, legs = true) {
  const list = LEVEL_PARTS[Math.min(2, Math.max(1, level))];
  return legs ? [...list] : list.filter((p) => !LEG_PARTS.includes(p));
}

/** How many parts are in a row in a round. */
export function rowLength(level, step) {
  if (level === 3) return step >= 2 ? 3 : 2;
  if (level === 4) return step >= 2 ? 2 : 1;
  return 1;
}

/**
 * Make a round.
 * @param {{legs?: boolean, last?: string, touch?: boolean}} options legs: the camera sees the legs;
 *   last: the first part of the last round; touch: the child taps a picture (no "hands up")
 * @returns {{parts: string[], other: boolean, picture: 'now'|'late'}}
 *   other: Sỏi says the parts in the other language; picture: when the picture of the part shows
 */
export function makeRound(level, step, rand = Math.random, { legs = true, last = '', touch = false } = {}) {
  const n = rowLength(level, step);
  // A row has no "hands up": "touch your hands up" is not a sentence. A tap cannot put the hands up.
  let list = partsFor(level >= 3 ? 2 : level, legs);
  if (n > 1 || touch) list = list.filter((p) => p !== 'up');
  let parts;
  if (n === 1) {
    const choices = list.filter((p) => p !== last);
    parts = [pick(rand, choices.length ? choices : list)];
  } else {
    parts = shuffle(rand, list).slice(0, n);
    if (parts[0] === last && list.length > n) parts = [...parts.slice(1), parts[0]];
  }
  const other = level >= 4;
  const picture = level === 3 || ((level === 1 || level === 2) && step <= 1) ? 'now' : 'late';
  return { parts, other, picture };
}

/** A new progress of one child in a round: the index of the next part, and the looks in a row. */
export function startProgress() {
  return { index: 0, hold: 0 };
}

/**
 * The progress of one child after one look of the camera.
 * @param {{index: number, hold: number}} progress
 * @param {boolean} doing the child does the part at progress.index now
 * @param {number} count the number of parts in the round
 * @returns {{progress: {index, hold}, done: boolean}} done: the child finished a part in this look
 */
export function stepProgress(progress, doing, count) {
  if (progress.index >= count) return { progress, done: false };
  if (!doing) return { progress: { ...progress, hold: 0 }, done: false };
  const hold = progress.hold + 1;
  if (hold < HOLD_LOOKS) return { progress: { ...progress, hold }, done: false };
  return { progress: { index: progress.index + 1, hold: 0 }, done: true };
}

/** True when the child did all the parts of the round. */
export function finished(progress, count) {
  return progress.index >= count;
}

/**
 * True when the round ends: each child that plays now finished. A child that finished and then
 * left the picture also counts. There must be at least one child that finished.
 * @param {Map<number, {index}>} progress the progress of each player id
 * @param {number[]} present the ids of the children that the camera sees now
 */
export function roundDone(progress, present, count) {
  const done = [...progress.entries()].filter(([, p]) => finished(p, count)).map(([id]) => id);
  if (!done.length) return false;
  return present.every((id) => done.includes(id));
}
