// Rules of Đảo tuyết (Snow island). These functions do not use the DOM.
//
// The island stays from day to day. The child puts friends, things, and blocks on the snow, moves them, and throws
// snowballs at them. Each thing moves when a snowball hits it. A friend gives the hit to the things beside it, so a row
// of friends dances one after the other.
//
// A present waits under the tree: one on each new day, and one for a round in another move game. Presents wait for the
// child, and nothing gets lost.
//
// The island is a world of cubes: the child builds walls, towers, and hills with blocks of snow, ice, stone, and wood.
//
// The child plays with the hands in front of the camera. One hand is the pointer. With the snowballs, one hand aims, and
// the other hand goes up quickly to throw.

import { MAX_PLAYERS, neckOf, bodySize, handsOf, seen } from './body.js';

// ---- The things ----

/** The island has SIZE x SIZE cells, without the corners. A stack has no more than HIGH blocks and things. */
export const SIZE = 15;
export const HIGH = 5;
/** More things than this make a phone slow. */
export const MAX_THINGS = 420;
/** A friend with a snowball throws it no farther than this number of cells. */
export const SHOT = 9;

const block = (pass = 'none') => ({ kind: 'block', pass, tall: 0.8 });
const friend = (tall, pass = 'all') => ({ kind: 'friend', pass, tall });
const deco = (tall) => ({ kind: 'deco', pass: 'none', tall });
/**
 * kind: a block carries other things, a friend and a deco do not.
 * pass: who gets the hit after this thing. 'all': the 4 cells beside it. 'line': only the 2 cells in the line of its
 * body. 'shot': the first thing in front of it, also when it is far away. 'none': nobody.
 * tall: the height, in cells.
 */
export const THINGS = Object.freeze({
  snow: block(), ice: block('all'), stone: block(), wood: block(), brick: block(), glow: block(),
  snowman: friend(1.2), fir: deco(1.35),
  penguin: friend(1.05, 'line'), lantern: deco(1.35), rabbit: friend(1.3), campfire: deco(0.8), elephant: friend(1.15, 'shot'),
  igloo: deco(0.8), bear: friend(1.2), firework: deco(1), fox: friend(1.1), bell: deco(1.1), cup: friend(1),
  reindeer: friend(1.3, 'line'), candy: deco(1.1), dragon: friend(1.2), lamp: deco(1.5), owl: friend(1), globe: deco(1),
  train: friend(0.9, 'line'), squirrel: friend(1.1), sled: deco(0.8), seal: friend(0.8, 'line'), cake: deco(1.1),
  cat: friend(1.1), present: deco(0.9), fence: deco(0.7),
});
const isBlock = (id) => THINGS[id]?.kind === 'block';
export const BLOCKS = Object.freeze(Object.keys(THINGS).filter(isBlock));
/** The things of the first day. */
export const FIRST = Object.freeze([...BLOCKS, 'snowman', 'fir']);
/** What is in the presents, in this order. */
export const GIFTS = Object.freeze(Object.keys(THINGS).filter((id) => !FIRST.includes(id)));
/** The order of the presents in the first version of the game. A saved island has only their number. */
const OLD_GIFTS = 'penguin lantern rabbit campfire bear igloo fox bell reindeer candy owl lamp seal globe squirrel sled cat cake present fence'.split(' ');

/** The tree and Sỏi stay at their cells. The tree covers 3 x 3 cells. */
export const FIXED = Object.freeze({
  tree: { x: 7, y: 7, pass: 'none', tall: 3.5 },
  soi: { x: 6, y: 10, pass: 'all', tall: 1.1 },
  gift: { x: 9, y: 9, pass: 'none', tall: 0.9 },
});
/** The places of the presents, in front of the tree. */
export const GIFT_CELLS = Object.freeze([[9, 9], [9, 8], [8, 9], [9, 7], [7, 9]]);
export const MAX_WAITING = GIFT_CELLS.length;
/** The move games that Sỏi asks for. */
export const QUESTS = Object.freeze(['bubbles', 'fruit', 'body', 'kite', 'train', 'drum', 'freeze', 'cau', 'stork', 'rope', 'band']);

export const isLine = (id) => ['line', 'shot'].includes(THINGS[id]?.pass);
/** A thing with a line looks along x ('x') or along y ('y'). */
export const TURNS = Object.freeze(['x', 'y']);

/** The things around the island. They stay, but a hand or a snowball wakes them too. */
export const RIM = Object.freeze({ pine: { tall: 2.5 }, spruce: { tall: 1.9 }, rock: { tall: 0.6 }, bush: { tall: 0.5 }, cabin: { tall: 2.3 } });
const PLAIN = ['ground', 'ball', 'glow-light', 'podium', 'cap'];
/** The picture of a thing. state: 'a' is still, 'b' and 'c' are the two pictures of its dance. */
export const snowFile = (id, turn = 'x', state = 'a') => `pictures/world/snow-${id}${isLine(id) ? `-${turn}` : ''}${isBlock(id) || PLAIN.includes(id) || RIM[id] ? '' : `-${state}`}.webp`;

// ---- The island ----

const key = (x, y) => `${x},${y}`;
const middle = (SIZE - 1) / 2;
/** How far a point is from the middle: 1 is the edge of the cells. The island is a square with round corners. */
export const edge = (x, y) => (Math.abs(x - middle) / (middle + 0.7)) ** 4 + (Math.abs(y - middle) / (middle + 0.7)) ** 4;
export const onIsland = (x, y) => Number.isInteger(x) && Number.isInteger(y) && edge(x, y) < 1;
export function fixedAt(x, y) {
  if (Math.abs(x - FIXED.tree.x) <= 1 && Math.abs(y - FIXED.tree.y) <= 1) return 'tree';
  if (x === FIXED.soi.x && y === FIXED.soi.y) return 'soi';
  return GIFT_CELLS.some(([gx, gy]) => gx === x && gy === y) ? 'gift' : null;
}

/**
 * The forest and the stones around the cells: { id, x, y, size }. The trees are at the back and at the sides. At the
 * front there are only low things, so that they do not cover the friends.
 */
export const AROUND = Object.freeze((() => {
  const list = [{ id: 'cabin', x: 4.6, y: -2.1, size: 1 }];
  const rand = (n) => { const q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };
  for (let x = -4; x < SIZE + 4; x++) {
    for (let y = -4; y < SIZE + 4; y++) {
      const n = (x + 5) * 31 + (y + 5) * 7, depth = x + y - 2 * middle;
      const px = x + (rand(n) - 0.5) * 0.5, py = y + (rand(n + 1) - 0.5) * 0.5;
      // Not on the cells, and not in the water.
      if (edge(px, py) < 1.5 || edge(px, py) > 3.5 || Math.hypot(px - 4.6, py + 2.1) < 2.1) continue;
      const front = depth > 4;
      if (rand(n + 2) > (front ? 0.4 : 0.8)) continue;
      const id = front ? (rand(n + 3) < 0.5 ? 'rock' : 'bush') : depth > -2 ? (rand(n + 3) < 0.6 ? 'spruce' : 'rock') : rand(n + 3) < 0.62 ? 'pine' : 'spruce';
      list.push({ id, x: Math.round(px * 100) / 100, y: Math.round(py * 100) / 100, size: Math.round((0.82 + rand(n + 4) * 0.4) * 100) / 100 });
    }
  }
  return list;
})());

const START = {
  '9,6': ['snowman'], '3,6': ['fir'], '10,2': ['fir'], '6,13': ['fir'], '13,6': ['fir'],
  '12,3': ['stone', 'glow'], '13,3': ['wood'], '13,4': ['stone'], '3,11': ['snow'], '4,11': ['snow', 'snow'], '4,12': ['ice'],
};
/** The island of the first day: a snowman, some small fir trees, the first blocks, and one present. */
export function newSnow() {
  const cells = Object.fromEntries(Object.entries(START).map(([k, ids]) => [k, ids.map((id) => ({ id }))]));
  return { v: 2, cells, got: [], waiting: 1, day: '', quest: null, last: null };
}

export const stackAt = (snow, x, y) => snow.cells[key(x, y)] || [];
export const countThings = (snow) => Object.values(snow.cells).reduce((n, s) => n + s.length, 0);
/** All the things: { id, turn, x, y, h }. h is the number of things under it. */
export const listThings = (snow) => Object.entries(snow.cells).flatMap(([k, stack]) => {
  const [x, y] = k.split(',').map(Number);
  return stack.map((t, h) => ({ ...t, x, y, h }));
});
/** The things of the library: the two newest things come first, then the blocks, and then the other things. */
export function owned(snow) {
  const got = ['fir', 'snowman', ...snow.got].reverse();
  return [...got.slice(0, 2), ...BLOCKS, ...got.slice(2)];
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
  if (countThings(snow) >= MAX_THINGS) return null;
  let best = null, least = Infinity;
  for (let cx = 0; cx < SIZE; cx++) {
    for (let cy = 0; cy < SIZE; cy++) {
      const h = heightFor(snow, cx, cy);
      if (h < 0) continue;
      const far = Math.hypot(cx - x, cy - y) + h * 20;
      if (far < least) { least = far; best = { x: cx, y: cy }; }
    }
  }
  return best;
}

/** What a snowball hits at a cell: { id, turn, x, y, h, pass }, or null for only snow. */
export function topAt(snow, x, y) {
  const fixed = fixedAt(x, y);
  if (fixed === 'gift') {
    const n = GIFT_CELLS.findIndex(([gx, gy]) => gx === x && gy === y);
    return n < snow.waiting ? { id: 'gift', n, x, y, h: 0, pass: 'none' } : null;
  }
  if (fixed) return { id: fixed, x: FIXED[fixed].x, y: FIXED[fixed].y, h: 0, pass: FIXED[fixed].pass };
  const stack = stackAt(snow, x, y);
  return stack.length ? { ...stack.at(-1), x, y, h: stack.length - 1, pass: THINGS[stack.at(-1).id].pass } : null;
}
/** All that stands on the cells: the tree, Sỏi, the presents, and the things of the child. */
export const allThings = (snow) => [topAt(snow, FIXED.tree.x, FIXED.tree.y), topAt(snow, FIXED.soi.x, FIXED.soi.y), ...GIFT_CELLS.map(([x, y]) => topAt(snow, x, y)).filter(Boolean), ...listThings(snow)];

/** Where the snowball of a friend goes: { x, y, h, hit }. It looks along x or along y. hit is false when nothing is in front. */
export function shotOf(snow, t) {
  const [dx, dy] = t.turn === 'y' ? [0, 1] : [1, 0];
  let last = null;
  for (let k = 1; k <= SHOT; k++) {
    const x = t.x + dx * k, y = t.y + dy * k, it = topAt(snow, x, y);
    if (!onIsland(x, y)) break;
    if (it && it.h >= t.h - 1) return { x: it.x, y: it.y, h: Math.min(it.h, t.h + 1), hit: true };
    last = { x, y, h: 0, hit: false };
  }
  return last;
}

/**
 * A snowball hits a cell. Which things move, and when?
 * @returns {{id: string, x: number, y: number, h: number, step: number}[]} step 0 is the first thing. Each thing moves
 *   one time. A friend with a snowball has shot: the cell where its ball goes.
 */
export function chain(snow, x, y) {
  const first = topAt(snow, x, y);
  if (!first) return [];
  const wait = [{ ...first, step: 0 }], done = new Set([key(first.x, first.y)]), list = [];
  const add = (next, step) => {
    if (!next || done.has(key(next.x, next.y))) return;
    done.add(key(next.x, next.y));
    // The things that move first are first in the list.
    const at = wait.findIndex((w) => w.step > step);
    wait.splice(at < 0 ? wait.length : at, 0, { ...next, step });
  };
  while (wait.length) {
    const t = wait.shift();
    list.push(t);
    if (t.pass === 'shot') {
      t.shot = shotOf(snow, t);
      if (t.shot?.hit) add(topAt(snow, t.shot.x, t.shot.y), t.step + 4);
    } else if (t.pass !== 'none') {
      for (const next of near(snow, t.x, t.y, t.h, t.pass === 'line' ? BESIDE[t.turn] : [...BESIDE.x, ...BESIDE.y])) add(next, t.step + 1);
    }
  }
  return list;
}
/** The number of friends in a chain. Sỏi says it. */
export const friendsIn = (list) => list.filter((t) => t.id === 'soi' || THINGS[t.id]?.kind === 'friend').length;

// ---- The presents ----

const left = (snow) => GIFTS.length - snow.got.length - snow.waiting;
export const hasAll = (snow) => snow.got.length >= GIFTS.length;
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

/** Open a present. Returns { snow, id }. */
export function openGift(snow) {
  const id = GIFTS.find((g) => !snow.got.includes(g));
  if (!snow.waiting || !id) return { snow, id: null };
  return { snow: { ...snow, waiting: snow.waiting - 1, got: [...snow.got, id] }, id };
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

/** A good island from saved data. The things of a small island of the first version go to the middle of the large island. */
export function normalizeSnow(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return newSnow();
  const old = raw.v !== 2, whole = (v, max) => (Number.isInteger(v) && v > 0 ? Math.min(v, max) : 0);
  const got = old ? OLD_GIFTS.slice(0, whole(raw.opened, OLD_GIFTS.length)) : (Array.isArray(raw.got) ? raw.got : []);
  let snow = { ...newSnow(), cells: {}, got: [...new Set(got)].filter((id) => GIFTS.includes(id)) };
  snow.waiting = Math.min(whole(raw.waiting, MAX_WAITING), GIFTS.length - snow.got.length);
  if (typeof raw.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(raw.day)) snow.day = raw.day;
  if (QUESTS.includes(raw.quest) && !snow.waiting && !hasAll(snow)) snow.quest = raw.quest;
  if (QUESTS.includes(raw.last)) snow.last = raw.last;
  const mine = owned(snow), move = old ? 3 : 0;
  for (const [k, stack] of Object.entries(raw.cells && typeof raw.cells === 'object' ? raw.cells : {})) {
    const [x, y] = k.split(',').map((q) => Number(q) + move);
    // A thing of the first version that stood where the larger tree is now goes to a free cell beside it.
    const at = old && fixedAt(x, y) ? freeNear(snow, x, y) : { x, y };
    if (Array.isArray(stack)) for (const t of stack) if (mine.includes(t?.id)) snow = put(snow, t.id, at.x, at.y, TURNS.includes(t.turn) ? t.turn : 'x');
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
export const PICTURES = Object.freeze({ thing: [2.3, 2.3, 0.72], tree: [4.8, 4.8, 1.75], ground: [31, 19.6, -0.6], pine: [3.1, 3.1, 1.2], spruce: [2.5, 2.5, 0.9], cabin: [5, 5, 1.1] });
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
const tallOf = (t) => (THINGS[t.id] || FIXED[t.id]).tall;
/** The point in the middle of a thing. */
export function centerOf(t) {
  const p = toScreen(t.x, t.y, t.h);
  return { x: p.x, y: p.y - ((t.rim ? RIM[t.id].tall * t.size : tallOf(t)) * UP) / 2 };
}
const HALF_W = 0.43;
/** The thing at a point: the nearest one of the things that cover the point, or null. Under a thing, its stack covers the point too. */
export function thingAt(snow, sx, sy) {
  let best = null, least = Infinity;
  const see = (t, tall, wide, down) => {
    const c = centerOf(t), half = Math.max(HALF_W, (tall * UP) / 2 + 0.08), below = sy - c.y;
    // The large tree is narrow at the top, so the friends behind it are easy to touch.
    const dx = Math.abs(sx - c.x) / (t.id === 'tree' ? wide * Math.min(1, Math.max(0.2, below / half + 1) * 0.62) : wide), dy = below > 0 ? Math.max(0, below - down) / half : -below / half;
    if (dx > 1 || dy > 1) return;
    // A thing in front of another thing covers it.
    const far = dx + dy - (t.x + t.y) * 0.06;
    if (far < least) { least = far; best = t; }
  };
  for (const id of ['tree', 'soi']) see(topAt(snow, FIXED[id].x, FIXED[id].y), FIXED[id].tall, id === 'tree' ? 0.95 : HALF_W, 0);
  for (const [x, y] of GIFT_CELLS) { const g = topAt(snow, x, y); if (g) see(g, FIXED.gift.tall, HALF_W, 0); }
  for (const k of Object.keys(snow.cells)) { const t = topAt(snow, ...k.split(',').map(Number)); see(t, tallOf(t), HALF_W, t.h * BLOCK_H * UP); }
  if (!best) for (const r of AROUND) see({ ...r, h: 0, rim: true, pass: 'none' }, RIM[r.id].tall * r.size, r.id === 'cabin' ? 1.1 : HALF_W * r.size, 0);
  return best;
}
/** How far from a free cell a point can be, in cells. A friend goes to the nearest free cell. A block goes only to its own cell. */
export const REACH = Object.freeze({ block: 0.62, thing: 1.6 });
/** The cell where a thing goes down at a point: the top of a stack is higher on the screen than the ground. */
export function dropAt(snow, sx, sy, reach = REACH.block) {
  let best = null, least = reach;
  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) {
      const h = heightFor(snow, x, y);
      if (h < 0) continue;
      const p = toScreen(x, y, h), far = Math.abs(sx - p.x) + Math.abs(sy - p.y) / CELL_H - h * 0.02 - (x + y) * 0.0001;
      if (far < least) { least = far; best = { x, y, h }; }
    }
  }
  return best;
}

// ---- How the things move ----

const hop = (t, n) => Math.abs(Math.sin(t * Math.PI * n));
const wave = (t, n) => Math.sin(t * Math.PI * 2 * n);
/** A move that starts and stops softly. */
const soft = (t) => Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
/** The time of the dance of a thing, in seconds. */
export const DANCE_S = 1.25;
/**
 * The moves. t goes from 0 to 1. go: the way along its line, in cells. up: the height, in cells. turn: radians.
 * wide and tall: how the thing stretches. fast: how often the two pictures of the dance change.
 */
const MOVES = {
  snowman: (t) => ({ up: hop(t, 2) * 0.2, turn: wave(t, 1) * 0.16, fast: 4 }),
  penguin: (t) => ({ go: soft(t) * 0.75, turn: wave(t, 2) * 0.05, fast: 5 }),
  rabbit: (t) => ({ up: hop(t, 3) * 0.55, tall: 1 + wave(t, 3) * 0.07, fast: 3 }),
  elephant: (t) => ({ go: -soft(t * 2) * 0.16 + (t > 0.3 ? soft((t - 0.3) / 0.7) * 0.2 : 0), up: t > 0.3 ? soft((t - 0.3) / 0.4) * 0.12 : 0, tall: 1 + wave(t, 2) * 0.06, fast: 2 }),
  bear: (t) => ({ turn: wave(t, 2) * 0.13, up: hop(t, 4) * 0.08, wide: 1 + hop(t, 4) * 0.05, fast: 4 }),
  fox: (t) => ({ side: wave(t, 1) * 0.22, up: hop(t, 4) * 0.2, turn: -wave(t, 1) * 0.12, fast: 4 }),
  cup: (t) => ({ turn: wave(t, 3) * 0.17, wide: 1 + wave(t, 3) * 0.04, tall: 1 - wave(t, 3) * 0.04, fast: 3 }),
  reindeer: (t) => ({ go: wave(t, 1) * 0.28, up: hop(t, 4) * 0.24, turn: wave(t, 2) * 0.1, fast: 4 }),
  dragon: (t) => ({ up: soft(t) * 0.75 + wave(t, 4) * 0.05, side: wave(t, 1) * 0.12, fast: 8 }),
  owl: (t) => ({ up: soft(t) * 0.62 + hop(t, 6) * 0.05, side: wave(t, 1) * 0.3, turn: wave(t, 1) * 0.12, fast: 8 }),
  train: (t) => ({ go: (t < 0.62 ? soft(t / 1.24) : soft(0.5 + (t - 0.62) / 0.76)) * 1.1, up: hop(t, 9) * 0.03, fast: 8 }),
  squirrel: (t) => ({ side: wave(t, 2) * 0.2, up: hop(t, 5) * 0.26, fast: 5 }),
  seal: (t) => ({ up: hop(t, 2) * 0.09, tall: 1 + hop(t, 4) * 0.09, turn: wave(t, 2) * 0.07, fast: 4 }),
  cat: (t) => ({ tall: 1 + wave(t, 2) * 0.13, wide: 1 - wave(t, 2) * 0.08, up: hop(t, 2) * 0.18, fast: 4 }),
  soi: (t) => ({ up: hop(t, 3) * 0.34, turn: wave(t, 1.5) * 0.12, fast: 6 }),
  sled: (t) => ({ up: hop(t, 2) * 0.12, turn: wave(t, 1) * 0.08, fast: 2 }),
  fence: (t) => ({ tall: 1 + wave(t, 2) * 0.06, fast: 5 }),
  firework: (t) => ({ tall: 1 - soft(t * 3) * 0.2, wide: 1 + soft(t * 3) * 0.12, fast: 4 }),
  gift: (t) => ({ up: hop(t, 2) * 0.24, turn: wave(t, 2) * 0.14 }),
  tree: (t) => ({ turn: wave(t, 2) * 0.02, tall: 1 + wave(t, 2) * 0.015, fast: 6 }),
  block: (t) => ({ up: soft(t) * 0.1, turn: wave(t, 2) * 0.03 }),
  rim: (t) => ({ turn: wave(t, 2) * 0.07 * (1 - t), wide: 1 + soft(t) * 0.04 }),
  deco: (t) => ({ turn: wave(t, 2) * 0.05, tall: 1 + wave(t, 2) * 0.05, wide: 1 - wave(t, 2) * 0.03, fast: 4 }),
};
/** Where a thing is in its dance: { go, side, up, turn, wide, tall, state }. t is 0 at the start and 1 at the end. */
export function danceOf(id, t) {
  const m = (MOVES[id] || MOVES[RIM[id] ? 'rim' : isBlock(id) ? 'block' : 'deco'])(t);
  return { go: 0, side: 0, up: 0, turn: 0, wide: 1, tall: 1, ...m, state: Math.floor(t * (m.fast || 4)) % 2 ? 'c' : 'b' };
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
export const HOLD = Object.freeze({ button: 1, view: 0.8, pick: 1.5, put: 1, block: 0.55, higher: 1.1, erase: 0.8, aim: 2.2, leave: 2.2 });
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
