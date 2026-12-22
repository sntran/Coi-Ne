// The rules of Hứng trái cây (Catch the fruit). A monkey in the tree lets fruit fall, and each child
// steps to the left or to the right to catch it in a basket. All the children fill the same list.
// These functions do not use the DOM.

// Each level has 2 steps (see STEPS in progress.js).
export const FRUIT_STEPS = Object.freeze([2, 2, 2, 2]);

// Fruit that hangs high on trees and tall plants in the South of Vietnam. A strawberry or an apple does not.
export const FRUITS = Object.freeze(['mango', 'orange', 'banana', 'coconut', 'mangcau', 'dudu', 'chomchom', 'mangcut']);

// After this many needed fruits in a row on the ground, the fruit falls more slowly.
export const MISS_ROW = 3;

// With touch, the basket goes to one of these lanes.
export const LANES = 5;

function shuffled(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const between = (lo, hi, rand) => lo + Math.floor(rand() * (hi - lo + 1));

/**
 * Make a round.
 * @param {number} level 1 to 4
 * @param {number} step 1 or 2
 * @param {() => number} rand
 * @param {{last?: string}} options last: the first fruit of the list of the last round
 * @returns {{kind: string, list: {id: string, n: number}[], kinds: string[], goal: number, fallMs: number, gap: number}}
 *   kind: any (all fruit is good), one (one kind), count (Sỏi says the number), list (two or three
 *   kinds, each with a number); kinds: the fruit that falls; goal: the fruit to catch in all;
 *   fallMs: the time from the tree to the ground; gap: the next fruit falls after this part of fallMs
 */
export function makeRound(level, step, rand, { last = '' } = {}) {
  const two = step >= 2;
  const fruit = shuffled(FRUITS, rand);
  if (fruit[0] === last) fruit.push(fruit.shift());
  let list = [];
  let round;
  if (level <= 1) round = { kind: 'any', kinds: fruit.slice(0, 3), goal: two ? 7 : 5, fallMs: two ? 3600 : 4200, gap: 0.8 };
  else if (level === 2) {
    list = [{ id: fruit[0], n: two ? 4 : 3 }];
    round = { kind: 'one', kinds: fruit.slice(0, two ? 3 : 2), fallMs: two ? 3400 : 3800, gap: 0.8 };
  } else if (level === 3) {
    list = [{ id: fruit[0], n: two ? between(5, 8, rand) : between(3, 5, rand) }];
    round = { kind: 'count', kinds: fruit.slice(0, two ? 3 : 2), fallMs: two ? 3100 : 3400, gap: 0.65 };
  } else {
    list = two
      ? fruit.slice(0, 3).map((id) => ({ id, n: between(1, 2, rand) }))
      : fruit.slice(0, 2).map((id) => ({ id, n: between(1, 3, rand) }));
    round = { kind: 'list', kinds: fruit.slice(0, list.length + 1), fallMs: two ? 2900 : 3200, gap: 0.65 };
  }
  return { ...round, list, goal: round.goal ?? list.reduce((a, x) => a + x.n, 0) };
}

/** How many of the fruit the children still need. got: {fruit id: number}. */
export function stillNeeds(round, got, id) {
  if (round.kind === 'any') return round.goal - Object.values(got).reduce((a, n) => a + n, 0);
  const want = round.list.find((x) => x.id === id);
  return want ? want.n - (got[id] || 0) : 0;
}

/**
 * The next fruit that falls. After two fruits that the children do not need, a needed one comes.
 * @param {string[]} past the fruits that fell in this round
 */
export function nextFruit(round, got, past, rand) {
  const needed = round.kinds.filter((id) => stillNeeds(round, got, id) > 0);
  const others = round.kinds.filter((id) => !needed.includes(id));
  if (!needed.length) return round.kinds[0];
  const lastTwo = past.slice(-2);
  const must = lastTwo.length === 2 && lastTwo.every((id) => !needed.includes(id));
  const pool = !others.length || must || rand() < 0.62 ? needed : others;
  return pool[Math.floor(rand() * pool.length)];
}

/** A fruit goes into a basket. @returns {{got: object, good: boolean, done: boolean}} */
export function catchFruit(round, got, id) {
  if (stillNeeds(round, got, id) <= 0) return { got, good: false, done: false };
  const next = { ...got, [id]: (got[id] || 0) + 1 };
  return { got: next, good: true, done: Object.values(next).reduce((a, n) => a + n, 0) >= round.goal };
}

/**
 * The place where the next fruit falls: a step away from the child, to the left or to the right.
 * @param {{x: number, size: number}} child the place and the body size of the child, on the stage
 * @param {{x0: number, x1: number}} box the part of the stage where fruit can fall
 */
export function dropPlace(child, box, rand) {
  const away = child.size * (0.9 + rand() * 1.1);
  const side = rand() < 0.5 ? -1 : 1;
  const inBox = (x) => Math.min(box.x1, Math.max(box.x0, x));
  const a = inBox(child.x + side * away);
  const b = inBox(child.x - side * away);
  // At the edge of the stage there is no space on one side: then the fruit falls on the other side.
  return Math.abs(a - child.x) >= Math.min(away, child.size * 0.8) || Math.abs(a - child.x) >= Math.abs(b - child.x) ? a : b;
}

/** The middle of a lane (0 to LANES - 1). */
export function laneX(lane, box) {
  return box.x0 + ((box.x1 - box.x0) * lane) / (LANES - 1);
}

/** The lane that is nearest to a place. */
export function laneAt(x, box) {
  const k = ((x - box.x0) / Math.max(1, box.x1 - box.x0)) * (LANES - 1);
  return Math.min(LANES - 1, Math.max(0, Math.round(k)));
}

/** True when a fruit that went down from y0 to y1 went into the basket. basket: {x, y, w}, y is the top edge. */
export function inBasket(fruit, y0, y1, basket) {
  return y0 < basket.y && y1 >= basket.y && Math.abs(fruit.x - basket.x) <= basket.w / 2 + fruit.r * 0.35;
}

/** The time of the next fall: slower after misses, and slowly back to the time of the round. */
export function nextFallMs(fallMs, base, missRow) {
  if (missRow > 0 && missRow % MISS_ROW === 0) return Math.min(base * 1.6, fallMs * 1.2);
  return missRow === 0 ? Math.max(base, fallMs * 0.96) : fallMs;
}
