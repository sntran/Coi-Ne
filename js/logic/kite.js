// The rules of Thả diều (Fly the kite). Each child flies a kite with the arms: the arms out as wings,
// and then down on one side to turn to that side. An arm that points to a side also turns the kite
// to that side. Both arms up: the kite goes up. Both arms down: it goes down. The kites get stars.
// These functions do not use the DOM.

import { seen, bodySize, neckOf, handsOf } from './body.js';

// Each level has 2 steps (see STEPS in progress.js).
export const KITE_STEPS = Object.freeze([2, 2, 2, 2]);

export const WAYS = Object.freeze(['left', 'right', 'up', 'down']);
export const STAR_COLORS = Object.freeze(['red', 'yellow', 'green', 'blue', 'purple']);

// An arm is out when the hand is this far from the middle of the body (in body sizes).
const OUT = 1;
// A kite that stays on a wrong star for this time (seconds) chose it. A kite that only flies over
// a star did not choose it.
export const CHOOSE_S = 0.9;

/** 0 in the quiet zone, then up to 1 (or down to -1) at `full`. */
function dead(v, zone, full) {
  if (Math.abs(v) < zone) return 0;
  return Math.sign(v) * Math.min(1, (Math.abs(v) - zone) / (full - zone));
}

/**
 * How a child turns the kite.
 * @returns {{x: number, y: number}|null} x: -1 (to the left of the child, which is the left of the
 *   screen) to 1 (right); y: -1 (down) to 1 (up); null when the camera sees no hand
 */
export function steerOf(pose) {
  const neck = neckOf(pose);
  const size = bodySize(pose);
  // The heights are in the picture, not along the body: a child that leans to the side with the arms
  // out, as an airplane does, also turns the kite.
  // A hand over the top edge of the picture is not seen, but the tracker still gives its place.
  const hands = handsOf(pose).map((h) => {
    if (!seen(h, 0.3) && h.y >= 0) return { ...h, seen: false, out: 0.4, high: -1.6 };
    const dx = (h.x - neck.x) / size;
    // In the camera picture, the left hand of the child is on the right side.
    return { ...h, seen: true, out: h.side === 'left' ? dx : -dx, high: (neck.y - h.y) / size };
  });
  if (!hands.some((h) => h.seen)) return null;
  const [l, r] = hands;
  const mean = (l.high + r.high) / 2;
  if (l.out >= OUT && r.out >= OUT) return { x: dead(l.high - r.high, 0.3, 1.5), y: dead(mean, 0.4, 1.2) };
  if (l.out >= OUT) return { x: -0.8, y: dead(l.high, 0.6, 1.5) };
  if (r.out >= OUT) return { x: 0.8, y: dead(r.high, 0.6, 1.5) };
  return { x: 0, y: dead(mean, 0.7, 1.4) };
}

/**
 * Move a kite.
 * @param {{x, y, vx, vy}} kite
 * @param {{x, y}|null} steer see steerOf (null: the kite stays)
 * @param {{x0, y0, x1, y1}} box the sky
 * @param {{x, y}|null} pull a place that pulls the kite: a star that is near
 */
export function flyKite(kite, steer, dt, box, pull = null) {
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  let tx = (steer?.x || 0) * w * 0.55;
  let ty = -(steer?.y || 0) * h * 0.5;
  if (pull) {
    tx += (pull.x - kite.x) * 1.8;
    ty += (pull.y - kite.y) * 1.8;
  }
  // A kite is light: it follows the arms softly.
  const k = Math.min(1, dt * 4);
  const vx = kite.vx + (tx - kite.vx) * k;
  const vy = kite.vy + (ty - kite.vy) * k;
  return {
    ...kite,
    vx,
    vy,
    x: Math.min(box.x1, Math.max(box.x0, kite.x + vx * dt)),
    y: Math.min(box.y1, Math.max(box.y0, kite.y + vy * dt)),
  };
}

function shuffled(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A list of n ways, with each way one time or more, and never the same way 3 times in a row. */
export function wayList(ways, n, rand) {
  const list = shuffled(ways, rand).slice(0, n);
  while (list.length < n) {
    const w = ways[Math.floor(rand() * ways.length)];
    if (list.at(-1) === w && list.at(-2) === w) continue;
    list.push(w);
  }
  return list;
}

/**
 * Make a round.
 * @returns {{kind: string, goal: number, list: Array, stars: Array, auto: boolean}}
 *   kind: any (each star is good), way (the star at the left, at the right, up, or down), order
 *   (numbers from 1), memory (colors, in the order that Sỏi says); list: the values to get, in order;
 *   stars: the values in the sky at the start; auto: the kite finds its height by itself
 */
export function makeRound(level, step, rand) {
  const two = step >= 2;
  if (level <= 1) return { kind: 'any', goal: two ? 6 : 4, list: [], stars: two ? ['yellow', 'yellow', 'yellow'] : ['yellow', 'yellow'], auto: true };
  if (level === 2) {
    const ways = two ? [...WAYS] : ['left', 'right'];
    const goal = two ? 5 : 4;
    return { kind: 'way', goal, list: wayList(ways, goal, rand), stars: ways, auto: !two };
  }
  if (level === 3) {
    const n = two ? 6 : 4;
    const list = Array.from({ length: n }, (_, i) => i + 1);
    return { kind: 'order', goal: n, list, stars: list, auto: false };
  }
  const colors = shuffled(STAR_COLORS, rand).slice(0, two ? 5 : 3);
  const goal = two ? 3 : 2;
  return { kind: 'memory', goal, list: shuffled(colors, rand).slice(0, goal), stars: colors, auto: false };
}

/** True when the star is the next one. done: the stars that the kites have. */
export function isNext(round, done, value) {
  return round.kind === 'any' || round.list[done] === value;
}

/** The place of a star for each way: at the sides, and at the top and the bottom of the sky. */
export function wayPlace(way, box) {
  const x = (box.x0 + box.x1) / 2;
  const y = (box.y0 + box.y1) / 2;
  return { left: { x: box.x0, y }, right: { x: box.x1, y }, up: { x, y: box.y0 }, down: { x, y: box.y1 } }[way];
}

/**
 * Places for stars in the sky, away from each other and from the things in `avoid`.
 * @param {number} n
 * @param {{x0, y0, x1, y1}} box
 * @param {number} r the radius of a star
 * @param {{x, y}[]} avoid the kites and the stars that are in the sky
 */
export function starPlaces(n, box, r, rand, avoid = []) {
  const places = [];
  for (let i = 0; i < n; i++) {
    let best = null;
    let bestD = -1;
    for (let tries = 0; tries < 40; tries++) {
      const p = { x: box.x0 + rand() * (box.x1 - box.x0), y: box.y0 + rand() * (box.y1 - box.y0) };
      const d = Math.min(Infinity, ...[...avoid, ...places].map((q) => Math.hypot(p.x - q.x, p.y - q.y)));
      if (d > bestD) {
        bestD = d;
        best = p;
      }
      // Far enough. A place that is not the farthest one makes each round different.
      if (d > r * 3.6) break;
    }
    places.push(best);
  }
  return places;
}
