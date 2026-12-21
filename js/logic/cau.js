// The rules of Đá cầu (Keep the shuttlecock up). A feather shuttlecock (trái cầu) comes down slowly,
// and the children hit it up again with the head, a hand, or a leg. With two or three children, it
// goes from one child to the next child. These functions do not use the DOM.

import { P, seen, bodySize, neckOf, upOf, handsOf, partSpots, oneLegOf } from './body.js';

// Each level has 2 steps (see STEPS in progress.js).
export const CAU_STEPS = Object.freeze([2, 2, 2, 2]);

// A child sees the shuttlecock come down for this time before a part of the body can hit it.
export const SEE_S = 0.3;

// The time that a hit moves the shuttlecock up (seconds).
export const UP_S = 0.65;
// After this many times in a row on the ground, the shuttlecock comes down more slowly.
export const MISS_ROW = 2;
// A hand hits only when it is not more than this much under the shoulders (in body sizes). A hand
// that only hangs down does not hit.
const HAND_LOW = -1.3;

const between = (lo, hi, rand) => lo + Math.floor(rand() * (hi - lo + 1));

/** A list of n parts, with no part two times in a row. */
export function partList(parts, n, rand) {
  const list = [];
  while (list.length < n) {
    const options = parts.filter((p) => p !== list.at(-1));
    // Each part comes one time before a part comes again.
    const fresh = options.filter((p) => !list.includes(p));
    const pool = fresh.length ? fresh : options;
    list.push(pool[Math.floor(rand() * pool.length)]);
  }
  return list;
}

/**
 * Make a round.
 * @param {number} level 1 to 4
 * @param {number} step 1 or 2
 * @param {() => number} rand
 * @param {{legs?: boolean, last?: number}} options legs: the camera sees the legs of each child (or
 *   the child plays with touch); last: the hits of the last round
 * @returns {{kind: string, hits: number, parts: string[], downMs: number}} kind: any, count (Sỏi says
 *   the number and counts up), parts (Sỏi says the part of the body for each hit), down (Sỏi counts
 *   down, and at the end the shuttlecock flies to the moon); downMs: the time from the top to the ground
 */
export function makeRound(level, step, rand, { legs = true, last = 0 } = {}) {
  const two = step >= 2;
  if (level <= 1) return { kind: 'any', hits: two ? 7 : 5, parts: [], downMs: two ? 3800 : 4200 };
  if (level === 2) {
    let hits = two ? between(6, 10, rand) : between(3, 6, rand);
    if (hits === last) hits += hits === (two ? 10 : 6) ? -1 : 1;
    return { kind: 'count', hits, parts: [], downMs: two ? 3300 : 3700 };
  }
  if (level === 3) {
    const parts = two ? ['head', 'leftHand', 'rightHand'] : ['head', 'hand'];
    if (legs) parts.push('leg');
    const hits = two ? 6 : 4;
    return { kind: 'parts', hits, parts: partList(parts, hits, rand), downMs: two ? 3500 : 3900 };
  }
  return { kind: 'down', hits: two ? 10 : 5, parts: [], downMs: two ? 2900 : 3300 };
}

/**
 * The parts of a child that can hit the shuttlecock now, as circles in the camera picture. A leg
 * hits only when the child lifts it.
 * @returns {{part: string, x: number, y: number, r: number}[]}
 */
export function hittersOf(pose) {
  const size = bodySize(pose);
  const neck = neckOf(pose);
  const up = upOf(pose);
  const list = [];
  const head = partSpots(pose).head?.[0];
  if (head) list.push({ part: 'head', x: head.x, y: head.y, r: head.r * 1.15 });
  for (const h of handsOf(pose)) {
    if (!seen(h)) continue;
    const high = ((h.x - neck.x) * up.x + (h.y - neck.y) * up.y) / size;
    if (high > HAND_LOW) list.push({ part: `${h.side}Hand`, x: h.x, y: h.y, r: size * 0.5 });
  }
  const leg = oneLegOf(pose);
  if (leg) {
    for (const id of leg === 'left' ? [P.leftKnee, P.leftAnkle] : [P.rightKnee, P.rightAnkle]) {
      if (seen(pose[id])) list.push({ part: 'leg', x: pose[id].x, y: pose[id].y, r: size * 0.8 });
    }
  }
  return list;
}

/** True when the part is the part that Sỏi said. 'hand' is good for each hand. No part: each part is good. */
export function isPart(want, part) {
  if (!want) return true;
  return want === part || (want === 'hand' && part.endsWith('Hand'));
}

/**
 * The part that hits the shuttlecock, or null. When more parts touch it, the part that Sỏi said wins.
 * When Sỏi says "leg", the head does not stop the shuttlecock on its way down.
 * @param {{x, y, r}} cau
 * @param {{part, x, y, r}[]} hitters on the stage
 */
export function hitBy(cau, hitters, want = '') {
  const on = hitters.filter((h) => Math.hypot(cau.x - h.x, cau.y - h.y) < cau.r * 0.8 + h.r);
  return on.find((h) => isPart(want, h.part))?.part ?? on.find((h) => want !== 'leg' || h.part !== 'head')?.part ?? null;
}

/**
 * The highest place of the shuttlecock. It is always clearly over the heads. When a child is near the
 * camera and the head is at the top of the picture, the shuttlecock goes out of the picture for a moment.
 * @param {number} edge the highest place when no head is there
 * @param {number[]} heads the heights of the tops of the heads
 */
export function topPlace(edge, heads, r) {
  return Math.min(edge, ...heads.map((y) => y - r * 2.5));
}

/** True when a part of the body can hit: the shuttlecock comes down, and the child had time to see it. */
export function canHit(cau) {
  return cau.phase === 'down' && cau.t >= SEE_S;
}

/**
 * The place where the shuttlecock comes down: near the child, at the side of the part that Sỏi said.
 * @param {{x: number, size: number}} child on the stage
 * @param {{x0: number, x1: number}} box
 */
export function landPlace(child, box, want, rand) {
  const side = rand() < 0.5 ? -1 : 1;
  const away = {
    head: side * 0.1,
    leg: side * (0.3 + rand() * 0.3),
    hand: side * (1 + rand() * 0.4),
    leftHand: -1 - rand() * 0.4,
    rightHand: 1 + rand() * 0.4,
  }[want] ?? side * rand() * 1.4;
  return Math.min(box.x1, Math.max(box.x0, child.x + away * child.size));
}

/** The shuttlecock goes up from (x, y) to the height `top`, and then comes down at toX. */
export function launch(cau, toX, top) {
  return { ...cau, phase: 'up', t: 0, x0: cau.x, y0: cau.y, toX, top };
}

/**
 * Move the shuttlecock.
 * @param {number} dt seconds
 * @param {number} ground the height of the ground
 * @param {number} downMs the time from the top to the ground
 */
export function flyStep(cau, dt, ground, downMs) {
  if (cau.phase === 'up') {
    const t = Math.min(1, cau.t + dt / UP_S);
    const ease = 1 - (1 - t) ** 2;
    const next = { ...cau, t, x: cau.x0 + (cau.toX - cau.x0) * t, y: cau.y0 + (cau.top - cau.y0) * ease };
    return t >= 1 ? { ...next, phase: 'down', t: 0 } : next;
  }
  if (cau.phase === 'down') {
    // The feathers make it move a little to the left and to the right.
    const t = cau.t + dt;
    const y = cau.y + ((ground - cau.top) / (downMs / 1000)) * dt;
    const x = cau.toX + Math.sin(t * 3) * cau.r * 0.25;
    return y >= ground ? { ...cau, t, x, y: ground, phase: 'rest' } : { ...cau, t, x, y };
  }
  return cau;
}

/** The time of the next way down: slower after some misses, and slowly back to the time of the round. */
export function nextDownMs(downMs, base, missRow) {
  if (missRow > 0 && missRow % MISS_ROW === 0) return Math.min(base * 1.6, downMs * 1.2);
  return missRow === 0 ? Math.max(base, downMs * 0.96) : downMs;
}

/** With touch, the child can hit when the shuttlecock is on its way down and not near the top. */
export function canTouch(cau, ground) {
  return cau.phase === 'down' && cau.y > cau.top + (ground - cau.top) * 0.25;
}
