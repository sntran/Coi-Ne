// The rules of Bé làm tượng (Freeze like a statue). The music plays and the children dance. When the
// music stops, each child stands still like a statue. At higher levels the statue has a shape, for
// example both hands up. These functions do not use the DOM.

import { P, seen, bodySize, neckOf, upOf, handsOf, handsUp, partSpots, touchedPart, oneLegOf } from './body.js';

// Each level has 2 steps (see STEPS in progress.js).
export const FREEZE_STEPS = Object.freeze([2, 2, 2, 2]);

// The shapes of a statue. up: both hands up. out: the arms out to the sides, as a plane. head: both
// hands on the head. hips: both hands on the hips. oneUp: one hand up. leg: stand on one leg.
// knees: both hands on the knees.
export const SHAPES = Object.freeze(['up', 'out', 'head', 'hips', 'oneUp', 'leg', 'knees']);
// The shapes that need the hips and the legs in the picture.
export const LEG_SHAPES = Object.freeze(['hips', 'leg', 'knees']);
const LEVEL_SHAPES = { 2: ['up', 'out', 'head', 'hips'], 3: SHAPES, 4: SHAPES };

// A child that moves slower than this (body sizes for each second) stands still.
export const STILL = 0.45;
// A child that moves faster than this moves a lot: Sỏi asks the child to stand still.
export const MOVING = 1.2;

/** The place of a point along the up direction of the body, and along the side direction. */
function frame(pose) {
  const up = upOf(pose);
  const neck = neckOf(pose);
  return {
    up: (pt) => (pt.x - neck.x) * up.x + (pt.y - neck.y) * up.y,
    side: (pt) => (pt.x - neck.x) * -up.y + (pt.y - neck.y) * up.x,
  };
}

/** True when the pose has the shape of the statue. */
export function doesShape(pose, shape) {
  const size = bodySize(pose);
  const hands = handsOf(pose);
  const f = frame(pose);
  switch (shape) {
    case 'up':
      return handsUp(pose);
    case 'out': {
      if (!hands.every((h) => seen(h, 0.3))) return false;
      const sides = hands.map((h) => f.side(h)).sort((a, b) => a - b);
      return sides[0] < -size && sides[1] > size && hands.every((h) => Math.abs(f.up(h)) < size * 0.8);
    }
    case 'head': {
      const spots = partSpots(pose);
      return hands.every((h) => ['head', 'ears'].includes(touchedPart(pose, h, spots)));
    }
    case 'hips': {
      const hips = [pose[P.leftHip], pose[P.rightHip]];
      if (!hips.every((h) => seen(h)) || !hands.every((h) => seen(h, 0.3))) return false;
      const near = (h, hip) => Math.hypot(h.x - hip.x, h.y - hip.y) < size * 0.6;
      return (near(hands[0], hips[0]) && near(hands[1], hips[1])) || (near(hands[0], hips[1]) && near(hands[1], hips[0]));
    }
    case 'oneUp': {
      const nose = pose[P.nose];
      if (!seen(nose) || !hands.every((h) => seen(h, 0.3))) return false;
      const up = upOf(pose);
      const over = hands.map((h) => (h.x - nose.x) * up.x + (h.y - nose.y) * up.y > size * 0.5);
      const low = hands.map((h) => f.up(h) < -size * 0.2);
      return (over[0] && low[1]) || (over[1] && low[0]);
    }
    case 'leg':
      return oneLegOf(pose) !== null;
    case 'knees': {
      const spots = partSpots(pose);
      if (!spots.knees?.length) return false;
      return hands.every((h) => touchedPart(pose, h, spots) === 'knees');
    }
    default:
      return true;
  }
}

/**
 * Make a round.
 * @param {number} level 1 to 4
 * @param {number} step 1 or 2
 * @param {() => number} rand
 * @param {{legs?: boolean, last?: string, touch?: boolean}} options legs: the camera sees the legs
 *   of each child; last: the shape of the last round; touch: the child plays with touch
 * @returns {{shape: string|null, hold: number, danceMs: number, other: boolean, picture: 'now'|'late'}}
 *   shape: null at level 1 (any statue); hold: the seconds to stand still; danceMs: the time of the
 *   music; other: Sỏi says the shape in the other language; picture: when the picture of the shape shows
 */
export function makeRound(level, step, rand, { legs = true, last = '', touch = false } = {}) {
  const danceMs = Math.round((level === 1 ? 4000 : 5000) + rand() * 4000);
  const hold = level <= 2 ? (step <= 1 ? 2 : 3) : step <= 1 ? 3 : 4;
  // With touch, the child chooses a picture: level 1 uses the shapes of level 2.
  let pool = LEVEL_SHAPES[level] || (touch ? LEVEL_SHAPES[2] : null);
  if (!pool) return { shape: null, hold, danceMs, other: false, picture: 'now' };
  if (!legs && !touch) pool = pool.filter((s) => !LEG_SHAPES.includes(s));
  const options = pool.filter((s) => s !== last);
  const shape = options[Math.floor(rand() * options.length)] || pool[0];
  const picture = level === 4 || step >= 2 ? 'late' : 'now';
  return { shape, hold, danceMs, other: level === 4, picture };
}

/** The shapes for the touch mode: the answer and some other shapes, in a random order. */
export function touchChoices(level, shape, rand) {
  const count = level <= 1 ? 2 : level === 2 ? 3 : 4;
  const pool = (LEVEL_SHAPES[level] || LEVEL_SHAPES[2]).filter((s) => s !== shape);
  const others = [];
  while (others.length < count - 1 && pool.length) others.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  const list = [shape, ...others];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * True when the round ends: each child that plays now is a statue. A child that was a statue and
 * then left the picture also counts. There must be at least one statue.
 * @param {Set<number>} done the ids of the children that are statues
 * @param {number[]} present the ids of the children that the camera sees now
 */
export function allStill(done, present) {
  if (!done.size) return false;
  return present.every((id) => done.has(id));
}

// The dance music: short tunes of 16 steps (eighth notes) in the five-note scale, made for Coi Nè.
// A number is a note (MIDI number), and null is a rest. The drums play under the tune.
export const DANCE_TUNES = Object.freeze([
  [72, null, 76, 79, 81, 79, 76, null, 74, null, 76, 74, 72, null, 67, null],
  [79, 79, 81, 79, 76, null, 72, null, 74, 76, 79, null, 76, 74, 72, null],
  [67, 69, 72, null, 72, 74, 76, null, 79, 76, 74, 72, 69, null, 72, null],
]);
// The drums of each step: kick on beats 1 and 3, snare on beats 2 and 4, and a hi-hat on each step.
export const DANCE_DRUMS = Object.freeze(Array.from({ length: 16 }, (_, i) => [
  'hihat', ...(i % 8 === 0 ? ['kick'] : []), ...(i % 8 === 4 ? ['snare'] : []), ...(i === 14 ? ['kick'] : []),
]));
export const DANCE_STEP_MS = 250;
