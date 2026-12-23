// Rules of Đảo tuyết (Snow island). These functions do not use the DOM.
//
// The island stays from day to day. The child puts friends, things, and blocks on the snow, moves them, and throws
// snowballs at them. Each thing moves when a snowball hits it. A friend gives the hit to the things beside it, so a row
// of friends dances one after the other.
//
// A present waits under the tree: one on each new day, and one for a round in another move game. Presents wait for the
// child, and nothing gets lost.
//
// The child plays with the hands in front of the camera. One hand is the pointer. With the snowballs, one hand aims, and
// the other hand goes up quickly to throw.

import { MAX_PLAYERS, neckOf, bodySize, handsOf, seen } from './body.js';

// ---- The things ----

/** The island has SIZE x SIZE cells, without the 4 corners. A stack has no more than HIGH blocks and things. */
export const SIZE = 9;
export const HIGH = 5;
/** More things than this make a phone slow. */
export const MAX_THINGS = 160;

const friend = (tall, pass = 'all') => ({ kind: 'friend', pass, tall });
const deco = (tall) => ({ kind: 'deco', pass: 'none', tall });
/**
 * kind: a block carries other things, a friend and a deco do not.
 * pass: who gets the hit after this thing. 'all': the 4 cells beside it. 'line': only the 2 cells in the line of its
 * body. 'none': nobody.
 * tall: the height, in cells.
 */
export const THINGS = Object.freeze({
  snow: { kind: 'block', pass: 'none', tall: 0.6 },
  ice: { kind: 'block', pass: 'all', tall: 0.6 },
  snowman: friend(1.2), fir: deco(1.35),
  penguin: friend(1.05, 'line'), lantern: deco(1.35), rabbit: friend(1.3), campfire: deco(0.8), bear: friend(1.2),
  igloo: deco(0.8), fox: friend(1.1), bell: deco(1.1), reindeer: friend(1.3, 'line'), candy: deco(1.1), owl: friend(1),
  lamp: deco(1.5), seal: friend(0.8, 'line'), globe: deco(1), squirrel: friend(1.1), sled: deco(0.8), cat: friend(1.1),
  cake: deco(1.1), present: deco(0.9), fence: deco(0.7),
});
export const BLOCKS = Object.freeze(['snow', 'ice']);
/** The things of the first day. */
export const FIRST = Object.freeze([...BLOCKS, 'snowman', 'fir']);
/** What is in the presents, in this order. */
export const GIFTS = Object.freeze(Object.keys(THINGS).filter((id) => !FIRST.includes(id)));
/** The tree, Sỏi, and the place of the presents stay at their cells. */
export const FIXED = Object.freeze({
  tree: { x: 4, y: 4, pass: 'none', tall: 2.6 },
  soi: { x: 3, y: 5, pass: 'all', tall: 1.1 },
  gift: { x: 5, y: 3, pass: 'none', tall: 0.9 },
});
/** The move games that Sỏi asks for. */
export const QUESTS = Object.freeze(['bubbles', 'fruit', 'body', 'kite', 'train', 'drum', 'freeze', 'cau', 'stork', 'rope', 'band']);
export const MAX_WAITING = 5;

const isBlock = (id) => THINGS[id]?.kind === 'block';
export const isLine = (id) => THINGS[id]?.pass === 'line';
/** A thing with a line looks along x ('x') or along y ('y'). */
export const TURNS = Object.freeze(['x', 'y']);

/** The picture of a thing. state: 'a' is still, 'b' is the moment when it moves. */
export const snowFile = (id, turn = 'x', state = 'a') => `pictures/world/snow-${id}${isLine(id) ? `-${turn}` : ''}${isBlock(id) || ['ground', 'ball'].includes(id) ? '' : `-${state}`}.webp`;

// ---- The island ----

const key = (x, y) => `${x},${y}`;
const middle = (SIZE - 1) / 2;
export const onIsland = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < SIZE && y < SIZE && Math.abs(x - middle) + Math.abs(y - middle) < SIZE - 1;
export const fixedAt = (x, y) => Object.keys(FIXED).find((id) => FIXED[id].x === x && FIXED[id].y === y) || null;

/** The island of the first day: a snowman, a small fir tree, and one present. */
export function newSnow() {
  return { cells: { [key(5, 6)]: [{ id: 'snowman' }], [key(7, 4)]: [{ id: 'fir' }] }, opened: 0, waiting: 1, day: '', quest: null, last: null };
}

export const stackAt = (snow, x, y) => snow.cells[key(x, y)] || [];
export const countThings = (snow) => Object.values(snow.cells).reduce((n, s) => n + s.length, 0);
/** All the things: { id, turn, x, y, h }. h is the number of things under it. */
export const listThings = (snow) => Object.entries(snow.cells).flatMap(([k, stack]) => {
  const [x, y] = k.split(',').map(Number);
  return stack.map((t, h) => ({ ...t, x, y, h }));
});
/** The things of the library: the newest thing comes first, and then the blocks. */
export function owned(snow) {
  const got = [...FIRST.filter((id) => !isBlock(id)), ...GIFTS.slice(0, snow.opened)];
  return [...got.slice(-2).reverse(), ...BLOCKS, ...got.slice(0, -2).reverse()];
}

/** The height where a new thing stands, or -1 when it cannot stand here. */
export function heightFor(snow, x, y) {
  if (!onIsland(x, y) || fixedAt(x, y)) return -1;
  const stack = stackAt(snow, x, y), top = stack.at(-1);
  return stack.length < HIGH && (!top || isBlock(top.id)) ? stack.length : -1;
}
export const canPut = (snow, x, y) => countThings(snow) < MAX_THINGS && heightFor(snow, x, y) >= 0;

const withCell = (snow, x, y, stack) => {
  const cells = { ...snow.cells };
  if (stack.length) cells[key(x, y)] = stack;
  else delete cells[key(x, y)];
  return { ...snow, cells };
};
const BESIDE = { x: [[1, 0], [-1, 0]], y: [[0, 1], [0, -1]] };
const near = (snow, x, y, h, dirs) => dirs.map(([dx, dy]) => topAt(snow, x + dx, y + dy)).filter((t) => t && Math.abs(t.h - h) <= 1);

/** The turn of a new thing: it looks along the line where more things stand. */
export function turnFor(snow, x, y) {
  const h = Math.max(0, heightFor(snow, x, y));
  return near(snow, x, y, h, BESIDE.y).length > near(snow, x, y, h, BESIDE.x).length ? 'y' : 'x';
}

/** Put a thing on the island. Returns the new island, or the same island when the thing cannot stand here. */
export function put(snow, id, x, y, turn = turnFor(snow, x, y)) {
  if (!THINGS[id] || !canPut(snow, x, y)) return snow;
  return withCell(snow, x, y, [...stackAt(snow, x, y), isLine(id) ? { id, turn } : { id }]);
}
/** Take the thing on the top of a cell. Returns { snow, thing }. */
export function take(snow, x, y) {
  const stack = stackAt(snow, x, y);
  return stack.length ? { snow: withCell(snow, x, y, stack.slice(0, -1)), thing: stack.at(-1) } : { snow, thing: null };
}
/** Turn the thing on the top of a cell. Only a thing with a line turns. */
export function turn(snow, x, y) {
  const { snow: rest, thing } = take(snow, x, y);
  return thing && isLine(thing.id) ? withCell(rest, x, y, [...stackAt(rest, x, y), { ...thing, turn: thing.turn === 'x' ? 'y' : 'x' }]) : snow;
}
/** The free cell that is the nearest to a point of the island, or null. A cell with nothing on it comes first. */
export function freeNear(snow, x, y) {
  let best = null, least = Infinity;
  for (let cx = 0; cx < SIZE; cx++) {
    for (let cy = 0; cy < SIZE; cy++) {
      if (!canPut(snow, cx, cy)) continue;
      const far = Math.hypot(cx - x, cy - y) + stackAt(snow, cx, cy).length * 20;
      if (far < least) { least = far; best = { x: cx, y: cy }; }
    }
  }
  return best;
}

/** What a snowball hits at a cell: { id, turn, x, y, h, pass }, or null for only snow. */
export function topAt(snow, x, y) {
  const fixed = fixedAt(x, y);
  if (fixed) return fixed === 'gift' && !snow.waiting ? null : { id: fixed, x, y, h: 0, pass: FIXED[fixed].pass };
  const stack = stackAt(snow, x, y);
  return stack.length ? { ...stack.at(-1), x, y, h: stack.length - 1, pass: THINGS[stack.at(-1).id].pass } : null;
}

/**
 * A snowball hits a cell. Which things move, and when?
 * @returns {{id: string, x: number, y: number, h: number, step: number}[]} step 0 is the first thing. Each thing moves one time.
 */
export function chain(snow, x, y) {
  const first = topAt(snow, x, y);
  if (!first) return [];
  const list = [{ ...first, step: 0 }], done = new Set([key(x, y)]);
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    if (t.pass === 'none') continue;
    for (const next of near(snow, t.x, t.y, t.h, t.pass === 'line' ? BESIDE[t.turn] : [...BESIDE.x, ...BESIDE.y])) {
      if (done.has(key(next.x, next.y))) continue;
      done.add(key(next.x, next.y));
      list.push({ ...next, step: t.step + 1 });
    }
  }
  return list;
}
/** The number of friends in a chain. Sỏi says it. */
export const friendsIn = (list) => list.filter((t) => t.id === 'soi' || THINGS[t.id]?.kind === 'friend').length;

// ---- The presents ----

const left = (snow) => GIFTS.length - snow.opened - snow.waiting;
export const hasAll = (snow) => snow.opened >= GIFTS.length;
const more = (snow, n) => ({ ...snow, waiting: snow.waiting + Math.max(0, Math.min(n, left(snow), MAX_WAITING - snow.waiting)) });

const dayNumber = (day) => { const [y, m, d] = day.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
/** The day of the child, for example 2026-12-24. */
export const dayOf = (date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
/** Each new day brings a present. The presents of the days without a game wait too. */
export function newDay(snow, today) {
  if (snow.day === today) return snow;
  const days = snow.day ? Math.max(0, dayNumber(today) - dayNumber(snow.day)) : 0;
  return { ...more(snow, days), day: today };
}

/** Open the present. Returns { snow, id }. */
export function openGift(snow) {
  if (!snow.waiting || hasAll(snow)) return { snow, id: null };
  return { snow: { ...snow, waiting: snow.waiting - 1, opened: snow.opened + 1 }, id: GIFTS[snow.opened] };
}

/** With no present under the tree, Sỏi asks for a round in another move game. Not the same game two times. */
export function askQuest(snow, rand = Math.random) {
  if (snow.quest || snow.waiting || hasAll(snow)) return snow;
  const games = QUESTS.filter((g) => g !== snow.last);
  return { ...snow, quest: games[Math.floor(rand() * games.length)] };
}
/** The child did a good round in a game. If Sỏi asked for this game, a present comes. */
export function gameDone(snow, game) {
  return snow.quest && snow.quest === game ? { ...more(snow, 1), quest: null, last: game } : snow;
}

/** A good island from saved data. */
export function normalizeSnow(raw) {
  if (!raw || typeof raw !== 'object') return newSnow();
  const whole = (v, max) => (Number.isInteger(v) && v > 0 ? Math.min(v, max) : 0);
  let snow = { ...newSnow(), cells: {}, opened: whole(raw.opened, GIFTS.length) };
  snow.waiting = Math.min(whole(raw.waiting, MAX_WAITING), GIFTS.length - snow.opened);
  if (typeof raw.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(raw.day)) snow.day = raw.day;
  if (QUESTS.includes(raw.quest) && !snow.waiting && !hasAll(snow)) snow.quest = raw.quest;
  if (QUESTS.includes(raw.last)) snow.last = raw.last;
  const mine = owned(snow);
  for (const [k, stack] of Object.entries(raw.cells && typeof raw.cells === 'object' ? raw.cells : {})) {
    const [x, y] = k.split(',').map(Number);
    if (Array.isArray(stack)) for (const t of stack) if (mine.includes(t?.id)) snow = put(snow, t.id, x, y, TURNS.includes(t.turn) ? t.turn : 'x');
  }
  return snow;
}

// ---- The island on the screen ----
//
// The camera of the pictures looks from the front corner of the island, from above (see SNOW_VIEW in
// tools/world/snow.js). So a cell is a diamond. All the lengths here are in widths of this diamond.

/** The angle of the camera over the ground. */
export const LOOK_DOWN = 0.6;
/** The height of the diamond of a cell. */
export const CELL_H = Math.sin(LOOK_DOWN);
/** The height on the screen of a thing that is one cell high. */
export const UP = Math.cos(LOOK_DOWN) / Math.SQRT2;
export const BLOCK_H = THINGS.snow.tall;

/** The pictures: the width and the height in cells of the ground, and the height of the point in the middle of the picture. */
export const PICTURES = Object.freeze({ thing: [2.3, 2.3, 0.72], tree: [3.8, 3.8, 1.35], ground: [16.2, 10.4, -0.35] });
/** The place of a picture around the middle of the floor of its thing: { left, top, width, height }. */
export function pictureBox(id) {
  const [w, h, up] = PICTURES[id] || PICTURES.thing;
  return { left: -w / Math.SQRT2 / 2, top: -h / Math.SQRT2 / 2 - up * UP, width: w / Math.SQRT2, height: h / Math.SQRT2 };
}

/** The middle of the floor of a cell, from the middle of the island. h is the number of blocks under it. */
export const toScreen = (x, y, h = 0) => ({ x: (x - y) / 2, y: ((x + y - SIZE + 1) / 2) * CELL_H - h * BLOCK_H * UP });
/** The cell under a point of the ground. It can be outside of the island. */
export function toCell(sx, sy) {
  const a = sx, b = sy / CELL_H + middle;
  return { x: Math.round(b + a), y: Math.round(b - a) };
}
/** The point in the middle of a thing. */
export function centerOf(t) {
  const p = toScreen(t.x, t.y, t.h);
  return { x: p.x, y: p.y - ((THINGS[t.id] || FIXED[t.id]).tall * UP) / 2 };
}
const HALF_W = 0.43;
/** The thing at a point: the nearest one of the things that cover the point, or null. */
export function thingAt(snow, sx, sy) {
  let best = null, least = Infinity;
  const fixed = Object.keys(FIXED).map((id) => topAt(snow, FIXED[id].x, FIXED[id].y)).filter(Boolean);
  const tops = Object.keys(snow.cells).map((k) => topAt(snow, ...k.split(',').map(Number)));
  for (const t of [...fixed, ...tops]) {
    const c = centerOf(t), half = Math.max(HALF_W, ((THINGS[t.id] || FIXED[t.id]).tall * UP) / 2 + 0.08);
    const dx = Math.abs(sx - c.x) / HALF_W, dy = Math.abs(sy - c.y) / half;
    if (dx > 1 || dy > 1) continue;
    // A thing in front of another thing covers it.
    const far = dx + dy - (t.x + t.y) * 0.06;
    if (far < least) { least = far; best = t; }
  }
  return best;
}
/** The cell where a thing goes down at a point: the top of a stack is higher on the screen than the ground. */
export function dropAt(snow, sx, sy) {
  let best = null, least = 0.62;
  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) {
      const h = heightFor(snow, x, y);
      if (h < 0) continue;
      const p = toScreen(x, y, h), far = Math.abs(sx - p.x) + Math.abs(sy - p.y) / CELL_H - h * 0.02;
      if (far < least) { least = far; best = { x, y, h }; }
    }
  }
  return best;
}

// ---- The hands ----

/** A hand under this height (body sizes under the shoulders) rests. */
export const REST = 1.05;
// The hand moves in a box in front of the body, and the pointer moves on all the screen. So a small child gets to each
// corner without a step. The numbers are body sizes from the point between the shoulders.
const BOX = Object.freeze({ side: 0.5, half: 1.0, top: -0.85, bottom: 0.78 });

/**
 * The two hands of a child: where they point on the screen (0 to 1), and how high they are.
 * @returns {{side: string, u: number, v: number, high: number, up: boolean, seen: boolean}[]}
 *   high: the height over the shoulders, in body sizes. up: the hand is high enough to point.
 */
export function pointers(pose) {
  const neck = neckOf(pose), size = bodySize(pose) || 1;
  return handsOf(pose).map((h) => {
    // The screen is a mirror: the right hand of the child is at the right of the screen.
    const out = (neck.x - h.x) / size, down = (h.y - neck.y) / size, sign = h.side === 'right' ? 1 : -1, ok = seen(h);
    const part = (v) => Math.min(1, Math.max(0, v));
    return {
      side: h.side,
      u: part((out - sign * BOX.side) / (2 * BOX.half) + 0.5),
      v: part((down - BOX.top) / (BOX.bottom - BOX.top)),
      high: -down,
      up: ok && down < REST,
      seen: ok,
    };
  });
}

/** The hand that points: the same hand as before while it is up, or else the higher hand. The child can use the left or the right hand. */
export function pointHand(before, hands) {
  const ups = hands.filter((h) => h.up);
  return (ups.find((h) => h.side === before) || ups.sort((a, b) => b.high - a.high)[0])?.side || null;
}

/** The pointer goes to the hand: slowly when the hand is almost still, and quickly when it moves. */
export function followHand(prev, to, seconds) {
  if (!prev) return { x: to.x, y: to.y };
  const far = Math.hypot(to.x - prev.x, to.y - prev.y), k = 1 - Math.exp(-seconds * (5 + Math.min(1, far / 0.08) * 17));
  return { x: prev.x + (to.x - prev.x) * k, y: prev.y + (to.y - prev.y) * k };
}

/** How far the hand goes up for a throw, in body sizes, and in which time (seconds). */
export const THROW_UP = 0.5;
export const THROW_S = 0.7;
/**
 * The hand that throws. A quick move up is a throw. Then the hand goes down before the next throw.
 * @param {{low: number, at: number, top: number, ready: boolean}|null} state
 * @param {number|null} high the height of the hand, or null when the camera does not see it
 * @param {number} now the time, in seconds
 * @returns {{state: object|null, thrown: boolean}}
 */
export function throwStep(state, high, now) {
  if (high === null) return { state: null, thrown: false };
  if (!state) return { state: { low: high, at: now, top: high, ready: true }, thrown: false };
  if (!state.ready) {
    const top = Math.max(state.top, high);
    return { state: top - high > THROW_UP * 0.6 ? { low: high, at: now, top: high, ready: true } : { ...state, top }, thrown: false };
  }
  // The lowest point moves with the hand. A slow move up is not a throw.
  if (high <= state.low || now - state.at > THROW_S) return { state: { ...state, low: high, at: now }, thrown: false };
  return high - state.low >= THROW_UP ? { state: { low: high, at: now, top: high, ready: false }, thrown: true } : { state, thrown: false };
}

/** The times to hold the hand still, in seconds. */
export const HOLD = Object.freeze({ button: 1, pick: 1.5, put: 1, aim: 2.2, leave: 2.2 });
/**
 * Hold the hand on something to choose it.
 * @param {{on: string|null, held: number, done: boolean}} state
 * @param {string|null} on what is under the hand now
 * @param {number} need the time for this thing
 * @returns {{on, held, done, chosen: boolean}} chosen is true one time. Then the hand must go away first.
 */
export function holdOn(state, on, seconds, need) {
  if (!on || on !== state?.on) return { on, held: 0, done: false, chosen: false };
  if (state.done) return { ...state, chosen: false };
  const held = state.held + seconds;
  return { on, held, done: held >= need, chosen: held >= need };
}

export const MAX_HANDS = MAX_PLAYERS;
