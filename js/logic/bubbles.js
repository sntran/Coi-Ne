// Rules for the game "Bắt bong bóng" (Catch the bubbles). These functions do not use the DOM.
//
// Bubbles float slowly where the children can reach them. A hand (or a finger on the screen)
// pops a bubble. The children play together: each pop of each child fills the same jar.
// Level 1: pop any bubbles (6, then 10).
// Level 2: pop the bubbles of one color (with 1 other color, then 2).
// Level 3: pop the bubbles with one number (step 1), or the numbers 1 to 4 in order (step 2).
// Level 4: pop the bubbles with one letter (with 2 other letters, then 3).
// A bubble that is not the answer does not pop. It floats away from the hand, with no "wrong" sound.
// The bubbles do not go out of the box, so a child cannot miss one, and nothing has a time limit.

import { pick, sample, shuffle, randInt } from './random.js';

export const BUBBLE_STEPS = [2, 2, 2, 2];
export const BUBBLE_COLORS = Object.freeze(['red', 'blue', 'yellow', 'green', 'purple']);
// The number of bubbles on the screen at the same time.
export const ON_SCREEN = 5;

/**
 * Make a round.
 * @param {{id: string, base?: string}[]} [letters] the letters of the language, for level 4
 * @returns {{kind: 'any'|'color'|'number'|'order'|'letter', goal: number, target?, pool: any[], order?: number[]}}
 *   pool: the values of the bubbles; goal: the number of pops that end the round
 */
export function makeRound(level, step, rand = Math.random, letters = []) {
  if (level <= 1) {
    return { kind: 'any', goal: step >= 2 ? 10 : 6, pool: [...BUBBLE_COLORS] };
  }
  if (level === 2) {
    const [target, ...others] = shuffle(rand, BUBBLE_COLORS).slice(0, step >= 2 ? 3 : 2);
    return { kind: 'color', target, goal: 3, pool: [target, ...others] };
  }
  if (level === 3) {
    if (step >= 2) return { kind: 'order', order: [1, 2, 3, 4], goal: 4, pool: [1, 2, 3, 4] };
    const target = randInt(rand, 1, 5);
    const others = sample(rand, [1, 2, 3, 4, 5].filter((n) => n !== target), 2);
    return { kind: 'number', target, goal: 2, pool: [target, ...others] };
  }
  // Letters with other first parts, so that "a" and "ă" are not in the same round.
  const byBase = new Map();
  for (const l of shuffle(rand, letters)) if (!byBase.has(l.base || l.id)) byBase.set(l.base || l.id, l.id);
  const ids = [...byBase.values()].slice(0, step >= 2 ? 4 : 3);
  return { kind: 'letter', target: ids[0], goal: 2, pool: ids };
}

/** True when the value pops in this round. popped is the number of pops so far. */
export function isTarget(round, value, popped = 0) {
  if (round.kind === 'any') return true;
  if (round.kind === 'order') return value === round.order[Math.min(popped, round.order.length - 1)];
  return value === round.target;
}

/**
 * The value of a new bubble. The screen always has some bubbles that pop: at least two, or the
 * next number for 'order'. The other bubbles get the other values.
 * @param {any[]} values the values of the bubbles on the screen now
 */
export function nextValue(round, values, popped, rand = Math.random) {
  if (round.kind === 'any') return pick(rand, round.pool);
  if (round.kind === 'order') {
    const need = round.order[Math.min(popped, round.order.length - 1)];
    if (!values.includes(need)) return need;
    const later = round.order.slice(popped + 1);
    return later.length ? pick(rand, later) : need;
  }
  const targets = values.filter((v) => v === round.target).length;
  if (targets < 2) return round.target;
  return pick(rand, round.pool.filter((v) => v !== round.target));
}

/** The radius of a bubble for a stage of this size. */
export function bubbleRadius(W, H) {
  return Math.round(Math.min(84, Math.max(34, Math.min(W, H) * 0.085)));
}

/**
 * The box where the bubbles float: the box that the children can reach, in the safe part of the
 * stage. The box is never smaller than two bubbles.
 * @param {{x0, y0, x1, y1}|null} reach from reachBox in body.js, or null (all the safe part)
 * @param {{x0, y0, x1, y1}} safe the part of the stage that the buttons do not cover
 */
export function floatBox(reach, safe, r) {
  const inner = { x0: safe.x0 + r, y0: safe.y0 + r, x1: safe.x1 - r, y1: safe.y1 - r };
  let box = reach ? {
    x0: Math.max(inner.x0, reach.x0),
    y0: Math.max(inner.y0, reach.y0),
    x1: Math.min(inner.x1, reach.x1),
    y1: Math.min(inner.y1, reach.y1),
  } : inner;
  const grow = (lo, hi, min, a, b) => {
    if (hi - lo >= min) return [lo, hi];
    const c = Math.min(b - min / 2, Math.max(a + min / 2, (lo + hi) / 2));
    return [Math.max(a, c - min / 2), Math.min(b, c + min / 2)];
  };
  const [x0, x1] = grow(box.x0, box.x1, r * 4, inner.x0, inner.x1);
  const [y0, y1] = grow(box.y0, box.y1, r * 4, inner.y0, inner.y1);
  box = { x0, y0, x1, y1 };
  return box;
}

/**
 * A new bubble at a free place in the box. It floats slowly in a random direction.
 * @param {{x, y, r}[]} others the bubbles and the hands that the new bubble keeps away from
 */
export function makeBubble(id, value, box, r, rand = Math.random, others = []) {
  let best = null;
  for (let k = 0; k < 12; k++) {
    const x = box.x0 + rand() * Math.max(0, box.x1 - box.x0);
    const y = box.y0 + rand() * Math.max(0, box.y1 - box.y0);
    const room = others.reduce((m, o) => Math.min(m, Math.hypot(o.x - x, o.y - y) - o.r - r), Infinity);
    if (!best || room > best.room) best = { x, y, room };
    if (room > r) break;
  }
  const angle = rand() * Math.PI * 2;
  const speed = r * (0.35 + rand() * 0.3);
  return { id, value, x: best.x, y: best.y, r, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, phase: rand() * Math.PI * 2 };
}

/**
 * Move the bubbles for a time dt (seconds). They sway a little, slow down after a push, and
 * bounce on the sides of the box, so they stay where the children can reach them. Two bubbles
 * that touch push each other away, so that a number or a letter is not on top of another one.
 */
export function moveBubbles(list, dt, box) {
  const moved = list.map((b) => {
    const top = b.r * 0.9;
    let { vx, vy } = b;
    const speed = Math.hypot(vx, vy);
    // A pushed bubble slows down to the normal slow speed.
    if (speed > top) {
      const k = Math.max(top / speed, 1 - dt * 1.5);
      vx *= k;
      vy *= k;
    }
    const phase = b.phase + dt * 1.6;
    let x = b.x + vx * dt + Math.cos(phase) * b.r * 0.15 * dt;
    let y = b.y + vy * dt;
    if (x < box.x0) { x = box.x0; vx = Math.abs(vx); }
    if (x > box.x1) { x = box.x1; vx = -Math.abs(vx); }
    if (y < box.y0) { y = box.y0; vy = Math.abs(vy); }
    if (y > box.y1) { y = box.y1; vy = -Math.abs(vy); }
    return { ...b, x, y, vx, vy, phase };
  });
  for (let i = 0; i < moved.length; i++) {
    for (let j = i + 1; j < moved.length; j++) {
      const a = moved[i];
      const b = moved[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const gap = a.r + b.r - d;
      if (gap <= 0) continue;
      // The direction from a to b. Two bubbles at the same place go apart sideways.
      const ux = d > 0.001 ? dx / d : 1;
      const uy = d > 0.001 ? dy / d : 0;
      const step = Math.min(gap / 2, (a.r + b.r) * dt);
      const push = a.r * 0.6;
      moved[i] = { ...a, x: a.x - ux * step, y: a.y - uy * step, vx: a.vx - ux * push * dt, vy: a.vy - uy * push * dt };
      moved[j] = { ...b, x: b.x + ux * step, y: b.y + uy * step, vx: b.vx + ux * push * dt, vy: b.vy + uy * push * dt };
    }
  }
  // A small box has no room for all the bubbles: then they stay in the box and can touch.
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  return moved.map((b) => ({ ...b, x: clamp(b.x, box.x0, box.x1), y: clamp(b.y, box.y0, box.y1) }));
}

/** True when a hand {x, y, r} touches the bubble. */
export function touches(bubble, hand) {
  return Math.hypot(bubble.x - hand.x, bubble.y - hand.y) < bubble.r + hand.r * 0.8;
}

/** A bubble that is not the answer floats away from the hand. */
export function pushAway(bubble, hand) {
  const dx = bubble.x - hand.x;
  const dy = bubble.y - hand.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = bubble.r * 3;
  return { ...bubble, vx: (dx / d) * speed, vy: (dy / d) * speed };
}
