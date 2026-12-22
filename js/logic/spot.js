// Rules of the Find the differences game (Tìm điểm khác). These functions do not use the DOM.
//
// A scene is a set of shelves with toys. Each row of the grid is a shelf, and each picture stands on
// its shelf. Each picture stays in its cell, so no two pictures touch.
// The right scene is a copy of the left scene with some differences. The places use a box of
// 100 x 75 units (4 x 3).

import { sample, shuffle, pick } from './random.js';

export const WIDTH = 100;
export const HEIGHT = 75;

// Pictures that are easy to name and to see.
export const PICTURES = [
  'cat', 'dog', 'duck', 'rabbit', 'frog', 'turtle', 'snail', 'bee', 'chick', 'bird', 'butterfly', 'ladybug',
  'fish', 'elephant', 'pig', 'monkey', 'daisy', 'sunflower', 'tulip', 'mushroom', 'tree', 'house', 'apple',
  'banana', 'strawberry', 'watermelon', 'pineapple', 'carrot', 'icecream', 'cake', 'lollipop', 'balloon',
  'kite', 'umbrella', 'gift', 'ball', 'car', 'bus', 'bicycle', 'sailboat', 'airplane', 'rocket', 'teddy', 'hat',
];

// An upside-down round picture looks the same. These pictures do not turn.
const ROUND = new Set(['ball', 'sun', 'watermelon', 'gift', 'cake', 'balloon']);
// A picture that is mostly white, gray, or black looks almost the same in other colors. These pictures change to
// a different picture.
export const PALE = new Set(['ball', 'elephant', 'bee', 'rabbit', 'daisy']);

// Each level: the grid, the size of a picture, the number of differences, and the kinds of differences.
// missing: one side does not have the picture. changed: another picture. color: other colors.
// turn: upside down. size: larger.
export const LEVELS = {
  1: { cols: 3, rows: 2, count: 6, size: 24, diffs: 3, kinds: ['missing', 'changed'] },
  2: { cols: 4, rows: 3, count: 9, size: 16, diffs: 4, kinds: ['missing', 'changed', 'color', 'turn'] },
  3: { cols: 5, rows: 3, count: 12, size: 14, diffs: 5, kinds: ['missing', 'changed', 'color', 'turn', 'size'] },
};

// A larger picture is this much larger. The cell has room for it.
export const GROW = 1.35;
// The height of the board under each row.
export const BOARD = 3;

function levelOf(level) {
  return LEVELS[Math.min(3, Math.max(1, level))];
}

/**
 * Make a new round.
 * @returns {{left: object[], right: object[], diffs: object[], level: number, rows: number}}
 *   Each picture: {id, pic, x, y, size, hue, turn, grow}. x and y are the center of a box that has
 *   room for a larger picture. The picture stands on the bottom of this box (see standAt).
 *   Each difference: {id, kind, x, y, r, side, from, to}. side is the side that does not have
 *   the picture (for missing).
 */
export function makeRound(level, rand = Math.random) {
  const L = levelOf(level);
  const cw = WIDTH / L.cols;
  const ch = HEIGHT / L.rows;
  const cells = sample(rand, Array.from({ length: L.cols * L.rows }, (_, i) => i), L.count);
  const pics = sample(rand, PICTURES, L.count + L.diffs);
  const room = L.size * GROW;
  const left = cells.map((cell, i) => {
    const cx = (cell % L.cols) * cw;
    const cy = Math.floor(cell / L.cols) * ch;
    // The picture moves to the side in the cell, but a larger picture still fits in the cell.
    const x = cx + room / 2 + rand() * Math.max(0, cw - room);
    const y = cy + ch - BOARD - room / 2;
    return { id: i, pic: pics[i], x: round(x), y: round(y), size: L.size, hue: 0, turn: false, grow: false };
  });
  const right = left.map((p) => ({ ...p }));
  const spare = pics.slice(L.count);
  // Each kind comes one time before a kind comes two times.
  let kinds = [];
  while (kinds.length < L.diffs) kinds = kinds.concat(shuffle(rand, L.kinds));
  kinds = kinds.slice(0, L.diffs);
  const chosen = sample(rand, left.map((p) => p.id), L.diffs);
  const diffs = chosen.map((id, i) => {
    let kind = kinds[i];
    const p = right[id];
    if (kind === 'turn' && ROUND.has(p.pic)) kind = 'color';
    if (kind === 'color' && PALE.has(p.pic)) kind = 'changed';
    const diff = { id, kind, x: p.x, y: p.y, r: (L.size * GROW) / 2 + 2, side: null, from: p.pic, to: p.pic };
    if (kind === 'missing') {
      diff.side = pick(rand, ['left', 'right']);
      (diff.side === 'left' ? left : right)[id].hidden = true;
    } else if (kind === 'changed') {
      p.pic = spare.pop();
      diff.to = p.pic;
    } else if (kind === 'color') {
      p.hue = 150;
    } else if (kind === 'turn') {
      p.turn = true;
    } else if (kind === 'size') {
      p.grow = true;
    }
    return diff;
  });
  for (const list of [left, right]) for (const p of list) p.hidden = Boolean(p.hidden);
  return { left, right, diffs, level: Math.min(3, Math.max(1, level)), rows: L.rows };
}

function round(n) {
  return Math.round(n * 10) / 10;
}

/** The size of a picture, and the y of its center: it stands on its board. */
export function standAt(p) {
  const size = p.grow ? p.size * GROW : p.size;
  return { size, y: p.y + (p.size * GROW - size) / 2 };
}

/** The difference at a point (in units), which the child did not find yet. -1 if none. */
export function diffAt(round_, found, x, y) {
  let best = -1;
  let bestD = Infinity;
  round_.diffs.forEach((d, i) => {
    if (found.includes(i)) return;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r && dist < bestD) {
      best = i;
      bestD = dist;
    }
  });
  return best;
}

/** The two scenes are the same, except at the differences. Used by the tests. */
export function sameExcept(round_) {
  const ids = new Set(round_.diffs.map((d) => d.id));
  return round_.left.every((p, i) => {
    const q = round_.right[i];
    const same = p.pic === q.pic && p.hue === q.hue && p.turn === q.turn && p.grow === q.grow && p.hidden === q.hidden;
    return ids.has(p.id) ? !same : same;
  });
}

/** A round was good when the child made few wrong taps. */
export function goodRound(misses) {
  return misses <= 3;
}
