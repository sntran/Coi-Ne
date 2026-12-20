// Rules of the Find it game (Tìm đồ). These functions do not use the DOM.
//
// A pile of pictures fills a scene. Some pictures are on top of other pictures. The child finds the
// pictures that the list shows. At level 4, Sỏi hides in the pile, and the child finds Sỏi.
// The scene is 100 x 75 units (wide) or 75 x 100 units (tall). x and y are the center of a picture.

import { sample, shuffle } from './random.js';

// Pictures that do not look like another picture of the list.
export const POOL = [
  'airplane', 'aodai', 'apple', 'baby', 'backpack', 'ball', 'balloon', 'banana', 'banhchung', 'basket', 'batpho',
  'bear', 'bee', 'bell', 'bicycle', 'bird', 'blossom', 'boot', 'bulb', 'bus', 'butterfly', 'caidieu', 'cake',
  'candy', 'canoe', 'car', 'carrot', 'cat', 'caytre', 'cherries', 'chick', 'chili', 'coconut', 'contrau', 'corn',
  'cow', 'crab', 'dad', 'daisy', 'denongsao', 'dog', 'dress', 'duck', 'dudu', 'egg', 'eggplant', 'elephant', 'fan',
  'fish', 'fox', 'frog', 'gift', 'grandma', 'grapes', 'hat', 'heart', 'hen', 'hibiscus', 'hoamai', 'house',
  'icecream', 'juice', 'kite', 'ladybug', 'lantern', 'leaf', 'lion', 'lixi', 'lollipop', 'lotus', 'mangcau',
  'mango', 'mom', 'monkey', 'moon', 'mooncake', 'moonrabbit', 'mouse', 'mushroom', 'nest', 'nonla', 'nurse',
  'octopus', 'orange', 'palm', 'peach', 'pear', 'penguin', 'pig', 'pineapple', 'princess', 'rabbit', 'rice', 'rock',
  'rocket', 'rooster', 'rose', 'sailboat', 'scissors', 'seedling', 'snail', 'socks', 'star', 'strawberry', 'sun',
  'sunflower', 'teapot', 'teddy', 'tomato', 'tree', 'tshirt', 'tulip', 'turtle', 'umbrella', 'violin',
  'watermelon', 'whale', 'xichlo', 'yoyo', 'zebra',
];

// The picture id of Sỏi. The game draws Sỏi, not a picture file.
export const SOI = 'soi';

// Each level: the number of pictures, their size, how near two pictures can be (1 = they do not
// touch), the turn of the pictures in degrees, and the number of pictures to find.
export const LEVELS = {
  1: { count: 10, size: 17, near: 1, turn: 0, find: 3 },
  2: { count: 18, size: 14, near: 0.6, turn: 25, find: 3 },
  3: { count: 26, size: 12, near: 0.45, turn: 35, find: 4 },
  4: { count: 30, size: 11, near: 0.45, turn: 35, find: 1 },
};

// The part of a picture that a tap finds: a circle with this part of the size as its radius.
export const HIT = 0.45;
// The middle of a picture to find stays open: no picture above it comes nearer than this part of its size.
export const OPEN = 0.3;

export function levelOf(level) {
  return Math.min(4, Math.max(1, Math.floor(Number(level) || 1)));
}

function dims(tall) {
  return tall ? { w: 75, h: 100 } : { w: 100, h: 75 };
}

/** True when no picture above the picture i covers its middle. */
export function isOpen(items, i) {
  const t = items[i];
  for (let k = i + 1; k < items.length; k++) {
    const o = items[k];
    if (Math.hypot(o.x - t.x, o.y - t.y) < o.size * HIT + t.size * OPEN) return false;
  }
  return true;
}

/** True when a picture above the picture i covers a part of it. */
export function isCovered(items, i) {
  const t = items[i];
  for (let k = i + 1; k < items.length; k++) {
    const o = items[k];
    if (Math.hypot(o.x - t.x, o.y - t.y) < (o.size + t.size) / 2) return true;
  }
  return false;
}

function tryRound(level, rand, tall) {
  const L = LEVELS[level];
  const { w, h } = dims(tall);
  const items = [];
  const total = L.count + (level === 4 ? 1 : 0);
  const pics = sample(rand, POOL, L.count);
  if (level === 4) pics.push(SOI);
  for (const pic of shuffle(rand, pics)) {
    const size = L.size;
    let placed = null;
    for (let attempt = 0; attempt < 300 && !placed; attempt++) {
      const x = round(size / 2 + rand() * (w - size));
      const y = round(size / 2 + rand() * (h - size));
      if (items.every((o) => Math.hypot(o.x - x, o.y - y) >= ((o.size + size) / 2) * L.near)) placed = { x, y };
    }
    if (!placed) return null;
    const turn = L.turn ? Math.round((rand() * 2 - 1) * L.turn) : 0;
    items.push({ pic, x: placed.x, y: placed.y, size, turn: pic === SOI ? 0 : turn });
  }
  if (items.length !== total) return null;
  let targets;
  if (level === 4) {
    const i = items.findIndex((it) => it.pic === SOI);
    // Sỏi hides: a picture covers a part of Sỏi, but not the middle.
    if (!isOpen(items, i) || !isCovered(items, i)) return null;
    targets = [i];
  } else {
    const open = items.map((_, i) => i).filter((i) => isOpen(items, i));
    if (open.length < L.find) return null;
    targets = sample(rand, open, L.find);
  }
  return { level, w, h, items, targets };
}

/**
 * Make a new round.
 * @param {boolean} tall a tall scene (75 x 100) for a screen in portrait
 * @returns {{level: number, w: number, h: number, items: object[], targets: number[]}}
 *   targets are the indexes of the pictures to find, in the order of the list.
 */
export function makeRound(level, rand = Math.random, tall = false) {
  const lv = levelOf(level);
  for (let k = 0; k < 200; k++) {
    const r = tryRound(lv, rand, tall);
    if (r) return r;
  }
  throw new Error('Cannot make a round');
}

function round(n) {
  return Math.round(n * 10) / 10;
}

/** The picture at a point: the top picture whose circle has the point. -1 if none. */
export function itemAt(round_, x, y) {
  for (let i = round_.items.length - 1; i >= 0; i--) {
    const it = round_.items[i];
    if (Math.hypot(it.x - x, it.y - y) <= it.size * HIT) return i;
  }
  return -1;
}

/** A round was good when the child made few wrong taps. */
export function goodRound(misses, level) {
  return misses <= (levelOf(level) === 1 ? 2 : 4);
}
