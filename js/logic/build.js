// Rules of Xây nhà (Build a house). These functions do not use the DOM.
//
// The board has blocks of building material: wood, brick, leaf, stone, and glass. The child taps some blocks of
// the same kind that touch, and they go to the building site. New blocks fall from the top. When the site has all the
// material, the house is complete, and it stays in the village.
//
// Level 1: 3 kinds of blocks, a group has 2 blocks or more, and a house needs little material.
// Level 2: 4 kinds, and a house needs more.
// Level 3: 4 kinds, and a group has 3 blocks or more.
// Level 4: 5 kinds, and a group has 3 blocks or more.
// There is no wrong tap: a block that the site does not need goes away and makes place for new blocks.

import { randInt, shuffle } from './random.js';

export const MATERIALS = Object.freeze(['wood', 'leaf', 'brick', 'stone', 'glass']);
// The board has 20 blocks: 4 columns on a high screen, and 5 columns on a wide screen.
export const BLOCKS = 20;
export const COLS = 4;
export const WIDE_COLS = 5;

// For each step: kinds is the number of kinds of blocks, group is the smallest group, and total is about how many
// blocks a house needs.
export const BUILD_RULES = Object.freeze([
  [{ kinds: 3, group: 2, total: 6 }, { kinds: 3, group: 2, total: 8 }],
  [{ kinds: 4, group: 2, total: 10 }, { kinds: 4, group: 2, total: 12 }],
  [{ kinds: 4, group: 3, total: 10 }, { kinds: 4, group: 3, total: 13 }],
  [{ kinds: 5, group: 3, total: 12 }, { kinds: 5, group: 3, total: 15 }],
]);
export const BUILD_STEPS = Object.freeze(BUILD_RULES.map((steps) => steps.length));

// The houses, from simple to rich. The numbers are the parts of each material.
export const HOUSES = Object.freeze({
  hut: { wood: 1, leaf: 1 },
  bridge: { wood: 2, stone: 1 },
  cottage: { brick: 2, wood: 1 },
  stilt: { wood: 1, leaf: 1 },
  bakery: { brick: 1, wood: 1, glass: 1 },
  school: { brick: 2, glass: 1, wood: 1 },
  market: { wood: 1, leaf: 1, stone: 1 },
  tube: { brick: 1, glass: 1, stone: 1 },
  treehouse: { wood: 2, leaf: 2 },
  communal: { wood: 2, brick: 1, stone: 1 },
  lighthouse: { stone: 2, brick: 1, glass: 1 },
  longhouse: { leaf: 2, wood: 1, stone: 1 },
});
export const HOUSE_IDS = Object.freeze(Object.keys(HOUSES));

const at = (list, n) => list[Math.min(list.length, Math.max(1, n)) - 1];
export const ruleFor = (level, step) => at(at(BUILD_RULES, level), step);

/** The material for a house: two blocks or more of each kind. */
export function needsFor(house, level = 1, step = 1) {
  const parts = HOUSES[house];
  const all = Object.values(parts).reduce((a, b) => a + b, 0);
  const { total, group } = ruleFor(level, step);
  return Object.fromEntries(Object.entries(parts).map(([kind, n]) => [kind, Math.max(group, Math.round((total * n) / all))]));
}

/** The two houses that the child can choose now: the houses that the village has the least of. */
export function nextHouses(built = {}) {
  const count = (id) => built[id] || 0;
  return [...HOUSE_IDS].sort((a, b) => count(a) - count(b) || HOUSE_IDS.indexOf(a) - HOUSE_IDS.indexOf(b)).slice(0, 2);
}

/** A new building site. */
export const newSite = (house, level, step) => ({ house, needs: needsFor(house, level, step), have: {} });

export const missing = (site, kind) => Math.max(0, (site.needs[kind] || 0) - (site.have[kind] || 0));
export const isBuilt = (site) => Object.keys(site.needs).every((kind) => !missing(site, kind));

/** The part of the material of one kind that is there: 0 to 1. A kind that the house does not need is 0. */
export const partOf = (site, kind) => (site.needs[kind] ? (site.have[kind] || 0) / site.needs[kind] : 0);

/** The kinds of the blocks for a house: its material, and other kinds. */
export function kindsFor(site, level, step, rand = Math.random) {
  const own = Object.keys(site.needs);
  const others = shuffle(rand, MATERIALS.filter((m) => !own.includes(m)));
  return [...own, ...others].slice(0, Math.max(own.length, ruleFor(level, step).kinds));
}


/** The places of the blocks that touch the block at `i` and are of the same kind (with the block at `i`). */
export function groupAt(board, i, cols = COLS) {
  const kind = board[i]?.kind;
  if (!kind) return [];
  const seen = new Set([i]);
  const open = [i];
  while (open.length) {
    const k = open.pop();
    const col = k % cols;
    const row = Math.floor(k / cols);
    for (const [c, r] of [[col - 1, row], [col + 1, row], [col, row - 1], [col, row + 1]]) {
      if (c < 0 || r < 0 || c >= cols || r >= BLOCKS / cols) continue;
      const n = r * cols + c;
      if (!seen.has(n) && board[n]?.kind === kind) {
        seen.add(n);
        open.push(n);
      }
    }
  }
  return [...seen].sort((a, b) => a - b);
}

// A new block often is of the same kind as a block next to it, so that groups come by themselves.
const CLUMP = 0.42;
function newKind(kinds, near, rand) {
  const next = near.filter(Boolean);
  if (next.length && rand() < CLUMP) return next[randInt(rand, 0, next.length - 1)].kind;
  return kinds[randInt(rand, 0, kinds.length - 1)];
}

/** True when the child can tap a group of a material that the site still needs. */
export function hasMove(board, site, group, cols = COLS) {
  return board.some((b, i) => missing(site, b.kind) > 0 && groupAt(board, i, cols).length >= group);
}

/**
 * When no group helps, change the kind of some blocks, so that there is a group of a material that the site needs.
 * It changes as few blocks as possible. A changed block keeps its id, and the screen turns it over.
 */
function giveMove(board, site, group, rand, cols) {
  if (hasMove(board, site, group, cols) || isBuilt(site)) return board;
  const rows = BLOCKS / cols;
  let best = [];
  let fewest = Infinity;
  for (const kind of Object.keys(site.needs)) {
    if (!missing(site, kind)) continue;
    for (let i = 0; i < BLOCKS; i++) {
      const across = Array.from({ length: group }, (_, k) => i + k);
      const down = Array.from({ length: group }, (_, k) => i + k * cols);
      const lines = [i % cols <= cols - group ? across : null, Math.floor(i / cols) <= rows - group ? down : null];
      for (const line of lines.filter(Boolean)) {
        const n = line.filter((k) => board[k].kind !== kind).length;
        if (n < fewest) [best, fewest] = [[], n];
        if (n === fewest) best.push({ line, kind });
      }
    }
  }
  const { line, kind } = best[randInt(rand, 0, best.length - 1)];
  return board.map((b, i) => (line.includes(i) ? { ...b, kind } : b));
}

/**
 * A board of blocks, row after row from the top. Each block has an id that it keeps when it falls.
 * @returns {{id: number, kind: string}[]}
 */
export function makeBoard(site, kinds, group, rand = Math.random, cols = COLS) {
  const board = [];
  for (let id = 0; id < BLOCKS; id++) board.push({ id, kind: newKind(kinds, [id % cols ? board[id - 1] : null, board[id - cols]], rand) });
  return giveMove(board, site, group, rand, cols);
}

/**
 * The child taps the block at `i`.
 * @returns {{event: 'small'|'full'|'notNeeded'|'got', kind: string, size: number, gain: number, board: object[], site: object, gone: number[], built: boolean}}
 *   small: too few blocks touch, and nothing changes. full: the site has all of this material. gain: the blocks that the
 *   site takes. gone: the ids of the blocks that went away.
 */
export function tapBlock(board, site, i, kinds, group, rand = Math.random, cols = COLS) {
  const places = groupAt(board, i, cols);
  const kind = board[i].kind;
  const size = places.length;
  if (size < group) return { event: 'small', kind, size, gain: 0, board, site, gone: [], built: false };
  const gain = Math.min(size, missing(site, kind));
  const next = gain ? { ...site, have: { ...site.have, [kind]: (site.have[kind] || 0) + gain } } : site;
  let id = Math.max(...board.map((b) => b.id)) + 1;
  const after = Array(BLOCKS);
  const rows = BLOCKS / cols;
  const index = (col, row) => row * cols + col;
  for (let col = 0; col < cols; col++) {
    const stay = [];
    for (let row = rows - 1; row >= 0; row--) if (!places.includes(index(col, row))) stay.push(board[index(col, row)]);
    for (let row = rows - 1, k = 0; row >= 0; row--, k++) {
      const near = [col ? after[index(col - 1, row)] : null, after[index(col, row + 1)]];
      after[index(col, row)] = stay[k] || { id: id++, kind: newKind(kinds, near, rand) };
    }
  }
  const event = gain ? 'got' : site.needs[kind] ? 'full' : 'notNeeded';
  return { event, kind, size, gain, board: giveMove(after, next, group, rand, cols), site: next, gone: places.map((p) => board[p].id), built: isBuilt(next) };
}
