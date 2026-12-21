// The rules of Con cò bay (Fly like a stork). Each child flaps the arms as wings, and the stork of the
// child flies to the rice field. Then the child stands on one leg, as a stork does. These functions
// do not use the DOM.

import { seen, bodySize, neckOf, upOf, handsOf } from './body.js';

// Each level has 2 steps (see STEPS in progress.js).
export const STORK_STEPS = Object.freeze([2, 2, 2, 2]);

// The wings are up when the hands are this much over the shoulders (in body sizes), and down when
// they are this much under the shoulders. The space between the two stops a small shake from counting.
export const WING_UP = 0.15;
export const WING_DOWN = -0.35;

/**
 * The height of the wings: the mean height of the hands over the shoulders, in body sizes.
 * @returns {number|null} null when the camera sees no hand
 */
export function wingHeight(pose) {
  const hands = handsOf(pose).filter((h) => seen(h, 0.3) || h.y < 0);
  if (!hands.length) return null;
  const up = upOf(pose);
  const neck = neckOf(pose);
  const size = bodySize(pose);
  const sum = hands.reduce((a, h) => a + (h.x - neck.x) * up.x + (h.y - neck.y) * up.y, 0);
  return sum / hands.length / size;
}

/**
 * One look at the wings. A flap is a move up, and then down again.
 * @param {'up'|'down'|''} wing the last position of the wings ('' at the start)
 * @param {number|null} height the height of the wings now (see wingHeight)
 * @returns {{wing: string, flap: boolean}}
 */
export function flapStep(wing, height) {
  if (height === null) return { wing, flap: false };
  if (height > WING_UP) return { wing: 'up', flap: false };
  if (height < WING_DOWN) return { wing: 'down', flap: wing === 'up' };
  return { wing, flap: false };
}

/**
 * Make a round.
 * @param {number} level 1 to 4
 * @param {number} step 1 or 2
 * @param {() => number} rand
 * @param {{legs?: boolean, touch?: boolean, last?: number}} options legs: the camera sees the legs of
 *   each child; touch: the child plays with touch (no leg); last: the flaps of the last round
 * @returns {{flaps: number, count: boolean, leg: number, swap: boolean}} flaps: the flaps to the
 *   rice field; count: Sỏi says the number of flaps first and counts each flap; leg: the seconds on
 *   one leg (0: no leg); swap: then the other leg for the same time
 */
export function makeRound(level, step, rand, { legs = true, touch = false, last = 0 } = {}) {
  const pick = (lo, hi) => {
    const options = [];
    for (let n = lo; n <= hi; n++) if (n !== last) options.push(n);
    return options[Math.floor(rand() * options.length)] ?? lo;
  };
  let round;
  if (level <= 1) round = { flaps: step <= 1 ? 5 : 7, count: false, leg: 0, swap: false };
  else if (level === 2) round = { flaps: step <= 1 ? 6 : 8, count: false, leg: step <= 1 ? 2 : 3, swap: false };
  else if (level === 3) round = { flaps: step <= 1 ? pick(3, 6) : pick(5, 9), count: true, leg: 3, swap: false };
  else round = { flaps: step <= 1 ? 6 : pick(4, 9), count: step >= 2, leg: step <= 1 ? 3 : 4, swap: true };
  if (touch || !legs) round = { ...round, leg: 0, swap: false };
  return round;
}

/**
 * The next phase of a stork after a look. fly: the child flaps. leg: the child stands on one leg.
 * swap: the child stands on the other leg. done: the stork is home.
 * @param {{phase: string, flaps: number, held: number, side: string|null}} stork
 * @param {{flaps: number, leg: number, swap: boolean}} round
 */
export function nextPhase(stork, round) {
  if (stork.phase === 'fly' && stork.flaps >= round.flaps) return round.leg ? 'leg' : 'done';
  if (stork.phase === 'leg' && stork.held >= round.leg) return round.swap ? 'swap' : 'done';
  if (stork.phase === 'swap' && stork.held >= round.leg) return 'done';
  return stork.phase;
}
