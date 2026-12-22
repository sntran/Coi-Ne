// Cut paper pictures that more than one screen uses: fruit, animals, plants, boats, and the things
// of the move games. Each function gives SVG content. The rules of the style are in js/core/paper.js.

import { PAPER, cut, disc, strip, crayon, scribble } from './paper.js';
import { oval, noise } from '../logic/paper.js';

const FLAT = { flat: true };
const c = cut;
/** A piece that lies flat on another piece. */
const f = (d, fill, more = '') => cut(d, fill, { flat: true, rough: 0.5, more });
const dot = (x, y, r, fill = 'ink', ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${PAPER[fill] || fill}"/>`;
/** A line that is drawn, not cut. A thin dark line (a mouth, a whisker) is a pencil; all others are crayon. */
const pen = (d, w = 2.4, color = 'ink') => (color === 'ink' && w < 3
  ? `<path d="${d}" fill="none" stroke="${PAPER.ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  : crayon(d, color, w, 0.5));
const put = (body, x, y, k = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${body}</g>`;
const svg = (box, body, more = 'aria-hidden="true"') => `<svg viewBox="${box}" ${more}>${body}</svg>`;

/** The outline of a star with 5 points. */
export const starPath = (x, y, r, inner = 0.46) => `M${Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5 - Math.PI / 2;
  const q = i % 2 ? r * inner : r;
  return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`;
}).join('L')}Z`;

/** A bird far away in the sky. */
export const bird = (x, y, k = 1, fill = 'ink') => put(c('M-18 -4 C-12 -10 -4 -6 0 2 C4 -6 12 -10 18 -4 C10 -4 4 2 0 9 C-4 2 -10 -4 -18 -4 Z', fill), x, y, k);
const leaf = (x, y, k = 1, turn = 0, fill = 'green') => put(c('M0 0 C2 -11 12 -16 22 -14 C21 -4 12 4 0 0 Z', fill), x, y, k, turn);

// Fruit, in a box of 64 x 64. The names are the ids of data/images.json.
const FRUIT = {
  mango: put(`${c('M14 8 C28 -2 46 6 54 22 C62 38 60 54 48 58 C38 61 34 54 24 50 C8 44 0 20 14 8 Z', 'yellow')}${crayon('M42 10 L50 14 L45 20 L55 26 L48 31 L57 38 L49 42 L56 48 L47 52', 'orange', 4.4)}${c('M15 9 C10 -4 20 -14 32 -14 C32 -4 26 6 15 9 Z', 'green')}`, 5, 13, 0.82),
  apple: `${strip('M32 21 Q31 12 35 6', 'brown', 4)}${c('M32 20 C40 12 58 14 58 34 C58 50 46 61 38 59 C34 58 30 58 26 59 C18 61 6 50 6 34 C6 14 24 12 32 20 Z', 'red')}${crayon('M42 25 L49 29 L45 33 L52 36 L48 41', 'pink', 3.6)}${leaf(35, 14, 0.9)}`,
  banana: `${c('M9 13 C11 7 18 7 20 12 C22 28 36 39 54 38 C61 38 62 46 57 49 C40 60 10 50 9 13 Z', 'yellow')}${crayon('M13 24 C19 40 34 48 54 44', 'orange', 4)}${c('M9 14 C10 7 12 4 17 4 L20 12 C17 9 12 10 9 14 Z', 'brown')}${f('M55 38 C61 38 62 46 57 49 L54 46 Z', 'brown')}`,
  orange: `${disc(32, 36, 25, 'orange')}${crayon('M46 21 L52 25 L47 30 L55 34 L49 40 L54 45 L46 50', 'yellow', 3.6)}${dot(22, 34, 1.5, 'red')}${dot(29, 44, 1.5, 'red')}${dot(20, 45, 1.5, 'red')}${dot(37, 33, 1.5, 'red')}${leaf(32, 13, 1.05)}${leaf(32, 13, 0.7, -118, 'leaf')}`,
  pear: `${strip('M32 16 Q31 9 34 4', 'brown', 4)}${c('M32 13 C41 13 41 22 44 30 C48 38 55 42 53 50 C51 60 41 62 32 62 C23 62 13 60 11 50 C9 42 16 38 20 30 C23 22 23 13 32 13 Z', 'leaf')}${crayon('M39 26 L44 33 L38 36 L49 41 L41 46 L51 51 L41 55', 'green', 3.6)}${leaf(34, 12, 0.8)}`,
  peach: `${c('M33 17 C46 9 60 20 58 37 C56 52 42 61 32 61 C20 61 7 50 6 36 C5 20 20 9 33 17 Z', 'pink')}${crayon('M45 21 L52 25 L45 31 L55 36 L45 42 L52 47 L40 53', 'red', 4)}${pen('M33 18 C26 28 26 38 31 46', 2.4, 'red')}${leaf(33, 16, 1)}${leaf(33, 16, 0.8, -112, 'leaf')}`,
  strawberry: `${c('M32 62 C18 56 5 38 9 26 C13 17 24 17 32 20 C40 17 51 17 55 26 C59 38 46 56 32 62 Z', 'red')}${[[20, 32], [32, 33], [44, 32], [26, 43], [38, 43], [32, 52]].map(([x, y]) => dot(x, y, 1.6, 'yellow', 2.3)).join('')}${c('M32 24 L18 27 L24 18 L15 12 L28 13 L32 4 L37 13 L49 12 L40 18 L47 27 Z', 'green')}`,
  coconut: `${disc(32, 34, 27, 'brown', { ry: 26 })}${disc(35, 32, 20, 'white', { ...FLAT, ry: 19 })}${disc(37, 31, 12.5, 'mist', { ...FLAT, ry: 11.5 })}${pen('M9 30 q3 -8 8 -12 M11 44 q-2 -4 -2 -8', 2, 'wood')}`,
  mangcau: `${strip('M32 14 Q31 8 34 2', 'brown', 4)}${c('M32 10 C38 8 41 12 46 13 C53 15 55 21 57 26 C62 32 60 39 58 44 C56 52 50 56 44 59 C36 64 28 64 21 59 C14 56 9 51 7 44 C3 38 3 31 7 26 C9 20 12 15 19 13 C23 12 26 8 32 10 Z', 'leaf')}${crayon('M22 20 q5 6 10 0 q5 6 10 0 M13 30 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 5 9 0 M12 41 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 5 9 0 M20 51 q6 6 12 0 q6 6 12 0', 'green', 3.4)}${leaf(34, 10, 0.95)}`,
  dudu: `${c('M32 2 C42 4 42 16 48 26 C58 42 56 62 32 63 C8 62 6 42 16 26 C22 16 22 4 32 2 Z', 'orange')}${f('M32 14 C38 18 38 26 42 33 C48 46 42 55 32 55 C22 55 16 46 22 33 C26 26 26 18 32 14 Z', 'yellow')}${[[32, 26], [28, 33], [36, 34], [31, 40], [25, 43], [38, 43], [32, 48]].map(([x, y]) => dot(x, y, 2.6, 'ink', 3)).join('')}`,
  chomchom: `${crayon(Array.from({ length: 18 }, (_, i) => {
    const a = (i * Math.PI) / 9;
    return `M${(32 + 20 * Math.cos(a)).toFixed(1)} ${(36 + 20 * Math.sin(a)).toFixed(1)} L${(32 + (i % 2 ? 29 : 27) * Math.cos(a + 0.2)).toFixed(1)} ${(36 + (i % 2 ? 28 : 26) * Math.sin(a + 0.2)).toFixed(1)}`;
  }).join(' '), 'green', 2.8)}${disc(32, 36, 21, 'red')}${crayon('M22 26 q-3 -4 -1 -7 M34 24 q0 -5 4 -6 M44 32 q5 -2 6 -5 M24 40 q-5 0 -7 3 M36 38 q3 3 7 2 M30 50 q-1 4 -4 5', 'pink', 2.8)}${leaf(32, 15, 1)}${leaf(32, 15, 0.7, -118, 'leaf')}`,
  mangcut: `${disc(32, 37, 25.5, 'purple')}${disc(32, 38, 18.5, 'red', FLAT)}${[0, 1, 2, 3, 4, 5].map((k) => { const a = (k * Math.PI) / 3 + 0.3; return disc(32 + 9 * Math.cos(a), 38 + 9 * Math.sin(a), 6.6, 'white', { ...FLAT, rough: 0.3 }); }).join('')}${disc(32, 38, 3, 'pale', { ...FLAT, rough: 0.2 })}${c('M16 14 C20 7 27 9 32 13 C37 9 44 7 48 14 C44 20 37 20 32 17 C27 20 20 20 16 14 Z', 'green')}${strip('M32 14 V4', 'green', 4.4)}`,
  watermelon: `${c('M2 20 C10 62 54 62 62 20 Z', 'green')}${f('M7 20 C15 54 49 54 57 20 Z', 'white')}${f('M11 20 C19 48 45 48 53 20 Z', 'red')}${pen('M22 28 l1.6 4.4 M32 31 v4.8 M42 28 l-1.8 4.4 M27 39 l0.8 2.6 M37 39 l-0.8 2.6', 2.8)}`,
  pineapple: `${c('M30 25 C20 16 13 12 8 9 C18 7 25 9 29 13 C27 5 30 1 34 -1 C37 4 38 8 37 13 C41 7 48 5 57 7 C50 12 44 17 38 25 Z', 'green')}${c('M15 42 C15 27 24 22 33 22 C43 22 52 28 52 42 C52 56 44 64 33 64 C23 64 15 56 15 42 Z', 'yellow')}${pen('M18 37 L40 61 M26 25 L49 50 M48 33 L25 61 M40 24 L17 47', 2.2, 'orange')}`,
};

const eyes = (x1, x2, y, r = 2.7) => `<g class="paper-eyes">${dot(x1, y, r, 'ink', r * 1.2)}${dot(x2, y, r, 'ink', r * 1.2)}</g>`;
/** Two pieces: one, and its mirror at the other side of the middle (x = 32). */
const pair = (body) => `${body}<g transform="translate(64 0) scale(-1 1)">${body}</g>`;
const HEAD = 'M7 37 C7 20 19 14 32 14 C45 14 57 20 57 37 C57 52 45 59 32 59 C19 59 7 52 7 37 Z';
const mouth = (y) => pen(`M26 ${y} Q29 ${y + 4} 32 ${y} Q35 ${y + 4} 38 ${y}`, 2.2);

// The friends on the train: heads of animals, in a box of 64 x 64.
const ANIMAL = {
  cat: `${pair(`${c('M9 32 L10 6 L30 18 Z', 'orange')}${f('M14 24 L14 14 L23 20 Z', 'pink')}`)}${c(HEAD, 'orange')}${pen('M32 16 v8 M24 17 l1.5 6 M40 17 l-1.5 6', 3.4, 'brown')}${disc(32, 47, 12, 'white', { ...FLAT, ry: 8 })}${eyes(21, 43, 36)}${f('M28.6 41 H35.4 L32 45 Z', 'red')}${mouth(46.4)}${pen('M4 42 l9 2 M4 50 l9 -1 M60 42 l-9 2 M60 50 l-9 -1', 1.7)}`,
  dog: `${c('M11 36 C11 19 20 11 32 11 C44 11 53 19 53 36 C53 52 44 60 32 60 C20 60 11 52 11 36 Z', 'wood')}${f('M34 11 C46 12 53 20 53 36 C44 38 34 28 34 11 Z', 'white')}${pair(c('M17 12 C5 13 1 30 5 44 C13 47 18 36 19 24 Z', 'brown'))}${disc(32, 47, 12, 'white', { ...FLAT, ry: 9 })}${eyes(23, 42, 34)}${dot(32, 42, 4.4, 'ink', 3.2)}${f('M29 51 H35 C36 58 28 58 29 51 Z', 'red')}${mouth(48.6)}`,
  duck: `${c('M9 32 C9 15 20 7 33 7 C46 7 56 16 56 32 C56 48 46 58 32 58 C18 58 9 48 9 32 Z', 'white')}${pen('M30 8 q-3 -6 -8 -5 M33 8 q0 -6 -3 -7', 2.4)}${eyes(20, 44, 27)}${c('M12 41 C18 32 27 36 32 34 C37 36 46 32 52 41 C50 50 41 51 32 51 C23 51 14 50 12 41 Z', 'orange')}${pen('M15 42 Q32 47 49 42', 2.2, 'brown')}`,
  pig: `${pair(c('M9 28 C5 16 9 8 15 8 C22 10 27 15 28 20 Z', 'pink'))}${c(HEAD, 'pink')}${disc(32, 44, 11.5, 'red', { ry: 8.5, more: 'opacity="0.55"', flat: true })}${dot(27.6, 44, 2, 'ink', 2.8)}${dot(36.4, 44, 2, 'ink', 2.8)}${eyes(19, 45, 32)}`,
  rabbit: `${pair(`${c('M21 26 C10 16 11 -1 19 -1 C28 0 30 13 29 24 Z', 'white')}${f('M21.6 20 C16 13 16 4 19.6 4 C24 5 25.6 13 25 20 Z', 'pink')}`)}${c('M9 40 C9 25 20 19 32 19 C44 19 55 25 55 40 C55 54 44 61 32 61 C20 61 9 54 9 40 Z', 'white')}${eyes(21, 43, 38)}${f('M28.4 44 H35.6 L32 48.4 Z', 'red')}${mouth(49.6)}`,
  monkey: `${pair(`${disc(8, 34, 8.5, 'brown')}${disc(8.6, 34, 4.6, 'skin', FLAT)}`)}${c('M9 33 C9 17 19 9 32 9 C45 9 55 17 55 33 C55 50 45 60 32 60 C19 60 9 50 9 33 Z', 'brown')}${c('M32 24 C36 15 51 18 50 32 C50 36 48 39 46 41 C50 53 40 57 32 57 C24 57 14 53 18 41 C16 39 14 36 14 32 C13 18 28 15 32 24 Z', 'skin', FLAT)}${eyes(24, 40, 32)}${pen('M29.6 41 l0 0.6 M34.4 41 l0 0.6', 2.6)}${pen('M24 47 Q32 54 40 47', 2.4)}`,
  elephant: `${pair(c('M22 16 C8 6 -1 20 2 34 C4 46 14 48 20 42 Z', 'pale'))}${c('M14 32 C14 17 22 10 32 10 C42 10 50 17 50 32 C50 42 46 47 41 48 L23 48 C18 47 14 42 14 32 Z', 'stone')}${c('M25 36 C28 32 37 32 39 36 C40 46 38 50 42 53 C46 55 49 52 48 48 L54 48 C56 57 50 63 42 62 C28 60 27 48 25 36 Z', 'stone')}${pen('M28 41 h8 M29 47 h8', 2, 'pale')}${eyes(22, 42, 30)}`,
  bear: `${pair(`${disc(14, 17, 9, 'brown')}${disc(14, 17.4, 4.6, 'wood', FLAT)}`)}${c(HEAD, 'brown')}${disc(32, 47, 12, 'straw', { ...FLAT, ry: 9 })}${eyes(21, 43, 34)}${dot(32, 42.6, 4.2, 'ink', 3)}${mouth(47.6)}`,
  frog: `${pair(disc(17, 18, 11, 'green'))}${c('M5 38 C5 23 18 18 32 18 C46 18 59 23 59 38 C59 52 46 58 32 58 C18 58 5 52 5 38 Z', 'green')}${disc(17, 17, 7, 'white', FLAT)}${disc(47, 17, 7, 'white', FLAT)}${eyes(18, 46, 17.4, 3)}${pen('M17 42 Q32 53 47 42', 2.8)}${dot(29, 34, 1.3)}${dot(35, 34, 1.3)}`,
  chick: `${pen('M32 11 q-1 -7 -6 -8 M33 11 q2 -7 7 -7', 3, 'orange')}${c('M8 36 C8 19 19 10 32 10 C45 10 56 19 56 36 C56 51 45 60 32 60 C19 60 8 51 8 36 Z', 'yellow')}${eyes(21, 43, 33)}${c('M24 39 C28 35 36 35 40 39 C38 45 35 48 32 49 C29 48 26 45 24 39 Z', 'orange')}${pen('M25 40 H39', 1.8, 'brown')}`,
  contrau: `${pair(c('M22 23 C6 26 -3 14 3 1 C5 11 13 15 27 13 Z', 'straw'))}${pair(c('M17 27 C9 23 3 26 1 32 C7 37 14 36 19 33 Z', 'stone'))}${c('M15 30 C15 16 22 11 32 11 C42 11 49 16 49 30 C49 40 46 46 45 52 C43 60 38 63 32 63 C26 63 21 60 19 52 C18 46 15 40 15 30 Z', 'stone')}${f('M20 48 C24 43 40 43 44 48 C45 58 38 63 32 63 C26 63 19 58 20 48 Z', 'pale')}${dot(27, 52, 2, 'ink', 1.6)}${dot(37, 52, 2, 'ink', 1.6)}${pen('M27 58 Q32 61 37 58', 2.2)}${eyes(24, 40, 32)}`,
  turtle: `${c('M42 38 C46 26 60 24 62 34 C63 43 54 46 44 47 Z', 'leaf')}${c('M12 44 L8 56 H18 L21 46 Z M34 46 L36 56 H46 L43 44 Z', 'leaf')}${c('M3 47 C3 26 14 14 26 14 C39 14 48 27 48 47 C38 51 13 51 3 47 Z', 'green')}${f('M20 22 L31 22 L35 32 L26 39 L16 32 Z', 'leaf')}${pen('M16 32 L7 36 M26 39 V48 M35 32 L45 36', 3, 'leaf')}${dot(55, 33, 2.4, 'ink', 2.9)}${pen('M55 40 q3 0 5 -2', 2.1)}`,
};

/** The names of the pictures that have a cut paper drawing. */
export const PAPER_PICTURES = Object.freeze([...Object.keys(FRUIT), ...Object.keys(ANIMAL)]);

/** The drawing of a fruit or an animal, in a box of 64 x 64. */
export const paperArt = (id) => FRUIT[id] || ANIMAL[id] || '';

/** An <svg> element with the drawing of a fruit or an animal. */
export function paperPicture(id, className = '') {
  const holder = document.createElement('div');
  holder.innerHTML = `<svg viewBox="-1 -2 66 68" class="pic ${className}" aria-hidden="true">${paperArt(id)}</svg>`;
  holder.firstElementChild.dataset.pic = id;
  return holder.firstElementChild;
}

// The color of the body of each friend, and of the crayon lines on it.
const COATS = {
  cat: ['orange', 'brown'], dog: ['wood', 'brown'], duck: ['white', 'pale'], pig: ['pink', 'red'], rabbit: ['white', 'pale'], monkey: ['brown', 'wood'],
  elephant: ['stone', 'pale'], bear: ['brown', 'wood'], frog: ['green', 'leaf'], chick: ['yellow', 'orange'], contrau: ['stone', 'pale'], turtle: ['green', 'leaf'],
};
/** An <svg> element with a friend that stands on the ground: a head on a small body. One arm waves. */
export function friendPicture(id, className = '') {
  const [coat, line] = COATS[id];
  const holder = document.createElement('div');
  holder.innerHTML = `<svg viewBox="-2 -2 68 102" class="pic ${className}" aria-hidden="true">
    <g class="friend-arm">${strip('M44 62 Q57 58 60 46', coat, 8)}</g>${strip('M20 62 Q9 68 10 78', coat, 8)}
    ${c('M20 84 H30 V98 H16 C15 92 17 88 20 84 Z M34 84 H44 C47 88 49 92 48 98 H34 Z', coat)}${c('M17 60 C18 50 46 50 47 60 C52 74 50 90 44 92 H20 C14 90 12 74 17 60 Z', coat)}
    ${crayon('M24 74 q8 4 16 0 M25 81 q7 4 14 0', line, 2.8)}<g class="friend-head">${put(ANIMAL[id], 3, 0, 0.9)}</g></svg>`;
  holder.firstElementChild.dataset.pic = id;
  return holder.firstElementChild;
}

/** Fruit art at a place: (x, y) is the top left corner. */
export const fruitAt = (id, x, y, k = 1, turn = 0) => put(FRUIT[id], x, y, k, turn);

// Plants. (x, y) is the place on the ground.
const frond = (dx, dy, fill, h) => c(`M11 ${-h} C${11 + dx * 0.4} ${-h + dy - 12} ${11 + dx * 0.8} ${-h + dy - 6} ${11 + dx} ${-h + dy + 14} C${11 + dx * 0.7} ${-h + dy + 6} ${11 + dx * 0.4} ${-h + dy + 8} 11 ${-h + 5} Z`, fill);
export const palm = (x, y, k = 1, h = 78) => put(`${c(`M-4 0 C-10 ${-h * 0.4} -2 ${-h * 0.8} 8 ${-h} L14 ${-h} C6 ${-h * 0.7} 2 ${-h * 0.4} 6 0 Z`, 'brown')}
  ${frond(-54, -6, 'green', h)}${frond(62, -4, 'green', h)}${frond(-38, -34, 'leaf', h)}${frond(50, -34, 'leaf', h)}${frond(-8, -50, 'green', h)}${crayon([0.2, 0.36, 0.52, 0.68].map((q) => `M${(-7 * Math.sin(q * 3.1)).toFixed(1)} ${(-h * q).toFixed(1)} q4 3 8 0`).join(' '), 'wood', 2.4, 0.3)}${disc(6, -h + 6, 5.5, 'wood')}${disc(16, -h + 7, 5.5, 'brown')}`, x, y, k);
export const roundTree = (x, y, k = 1, fruit = 'orange') => put(`${c('M-5 0 L-4 -44 L5 -44 L6 0 Z', 'brown')}${c('M-34 -58 C-44 -82 -20 -108 2 -106 C28 -108 44 -84 34 -58 C24 -40 -22 -40 -34 -58 Z', 'green')}
  ${scribble(-10, -78, 17, 15, 'leaf', { width: 4, gap: 6 })}${fruit ? [[-14, -62], [16, -72], [6, -90], [22, -54]].map(([a, b]) => disc(a, b, 5, fruit)).join('') : ''}`, x, y, k);
export const bush = (x, y, k = 1, fill = 'green') => put(`${c('M-40 2 C-46 -16 -30 -26 -18 -20 C-12 -36 14 -36 18 -20 C32 -28 46 -14 40 2 Z', fill)}${crayon('M-28 -4 q2 -8 9 -8 M-6 -10 q4 -11 12 -9 M20 -6 q4 -7 10 -5', fill === 'green' ? 'leaf' : 'green', 3)}`, x, y, k);
export const grass = (x, y, k = 1, fill = 'green') => put(c('M-14 2 C-14 -8 -18 -16 -22 -20 C-14 -18 -8 -12 -6 -4 C-6 -16 -4 -24 0 -30 C4 -22 6 -14 5 -4 C8 -14 14 -18 21 -20 C17 -14 14 -6 14 2 Z', fill), x, y, k);
export const flower = (x, y, k = 1, fill = 'red') => put(`${strip('M0 0 Q2 -10 0 -20', 'green', 3.4)}${[0, 72, 144, 216, 288].map((a) => `<g transform="translate(0 -24) rotate(${a})">${disc(0, -6, 5, fill, { rough: 0.3 })}</g>`).join('')}${disc(0, -24, 4, 'yellow', FLAT)}`, x, y, k);
export const bambooTree = (x, y, k = 1) => put(`${[[-20, 130, 'green'], [2, 164, 'leaf'], [24, 118, 'green']].map(([a, h, fill]) => `${c(`M${a - 5} 0 Q${a - 3} ${-h / 2} ${a + a * 0.4 - 4} ${-h} L${a + a * 0.4 + 4} ${-h} Q${a + 6} ${-h / 2} ${a + 5} 0 Z`, fill)}${pen([0.22, 0.44, 0.66, 0.86].map((q) => `M${a + a * 0.4 * q - 4} ${-h * q} h9`).join(' '), 2.4, fill === 'green' ? 'leaf' : 'green')}`).join('')}
  ${leaf(-28, -128, 1.5, -150)}${leaf(-27, -112, 1.3, -170, 'leaf')}${leaf(3, -160, 1.6, 10)}${leaf(3, -146, 1.4, -140)}${leaf(34, -116, 1.5, 0, 'leaf')}${leaf(33, -98, 1.3, 26)}`, x, y, k);
/** A house of the South: a leaf roof, on a bank of the river. */
export const hut = (x, y, k = 1) => put(`${c('M-44 -46 H44 V0 H-44 Z', 'straw')}${c('M-12 0 V-30 H12 V0 Z', 'brown')}${c('M-36 -34 H-20 V-18 H-36 Z M20 -34 H36 V-18 H20 Z', 'sea')}${c('M-62 -38 C-42 -52 -28 -72 -20 -88 L20 -88 C28 -72 42 -52 62 -38 C30 -44 -30 -44 -62 -38 Z', 'wood')}${pen('M-40 -47 Q-28 -60 -20 -78 M-16 -49 L-8 -80 M16 -49 L8 -80 M40 -47 Q28 -60 20 -78', 2.2, 'brown')}`, x, y, k);
export const lotus = (x, y, k = 1) => put(`${c('M-60 4 C-60 -4 -36 -8 -24 -4 L-30 3 L-20 6 C-28 12 -58 12 -60 4 Z', 'green')}${c('M22 6 C24 -2 52 -4 60 4 C56 12 26 14 22 6 Z', 'leaf')}
  ${c('M0 2 Q-24 -2 -26 -18 Q-10 -16 0 2 Q-16 -14 -10 -30 Q4 -18 0 2 Q8 -20 12 -30 Q20 -14 0 2 Q12 -16 26 -18 Q24 -2 0 2 Z', 'pink')}${c('M0 2 Q-9 -16 0 -34 Q9 -16 0 2 Z', 'white')}${crayon('M0 -4 V-22 M-14 -5 Q-19 -9 -21 -13 M14 -5 Q19 -9 21 -13', 'red', 1.8, 0.3)}`, x, y, k);
/** A ball with two crayon lines. (x, y) is its middle. */
export const ballPaper = (x, y, r, fill = 'red') => `${disc(x, y, r, fill)}${crayon(`M${x - r * 0.86} ${y - r * 0.2} Q${x} ${y + r * 0.5} ${x + r * 0.86} ${y - r * 0.2} M${x - r * 0.62} ${y - r * 0.6} Q${x} ${y - r * 0.05} ${x + r * 0.62} ${y - r * 0.6}`, 'white', r * 0.17)}`;
/** A paper lantern on a string. (x, y) is the top of the string. */
export const lantern = (x, y, kind = 'round', k = 1) => put(`${strip('M0 0 V16', 'straw', 2, FLAT)}<circle cx="0" cy="36" r="40" fill="${PAPER.yellow}" opacity="0.2"/>${kind === 'star'
  ? `${c(starPath(0, 37, 22, 0.5), 'red')}${c(starPath(0, 37, 11.5, 0.5), 'yellow', FLAT)}${strip('M-8 54 L-11 66 M8 54 L11 66', 'yellow', 3, FLAT)}`
  : `${disc(0, 36, 20, 'orange', { ry: 18 })}${crayon('M-9 21 Q-15 36 -9 51 M9 21 Q15 36 9 51 M0 19 V53', 'yellow', 2.6)}${c('M-8 15 H8 V20 H-8 Z M-8 52 H8 V57 H-8 Z', 'yellow')}${strip('M0 57 V70', 'red', 3, FLAT)}`}`, x, y, k);
/** The sun is a round piece of paper with crayon rays. It has no face. */
export const sun = (x, y, r = 40) => `${crayon(Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6 + 0.1;
  const far = r * (i % 2 ? 1.38 : 1.5);
  return `M${(x + r * 1.17 * Math.cos(a)).toFixed(1)} ${(y + r * 1.17 * Math.sin(a)).toFixed(1)} L${(x + far * Math.cos(a)).toFixed(1)} ${(y + far * Math.sin(a)).toFixed(1)}`;
}).join(' '), 'orange', r * 0.11)}${disc(x, y, r, 'yellow', { step: 9 })}${scribble(x - r * 0.12, y + r * 0.1, r * 0.66, r * 0.66, 'orange', { width: r * 0.09, gap: r * 0.2 })}`;
export const cloudPaper = (x, y, k = 1) => put(`${c('M34 72 C8 72 6 42 30 40 C30 18 60 10 74 28 C92 10 124 20 122 42 C148 42 152 72 126 72 Z', 'white', { step: 8 })}${crayon('M32 60 q-9 -2 -8 -9 q2 -6 9 -5 M62 42 q3 -9 13 -8 q8 2 6 10 M104 54 q4 -8 12 -6 q8 2 6 9', 'blue', 3)}`, x, y, k);
export const kitePaper = (a = 'red', b = 'yellow', d = 'sea') => `<g class="kt-tail">${strip('M60 96 Q48 112 62 124 Q74 136 60 148', 'ink', 2.6)}${c('M55 114 L42 106 L45 122 Z M56 114 L69 106 L67 122 Z', a)}${c('M66 135 L54 128 L55 142 Z M67 135 L80 128 L77 142 Z', a)}</g>
  ${c('M60 4 L114 46 L60 98 L6 46 Z', 'white')}${c('M60 4 L114 46 H60 Z', b, FLAT)}${c('M60 98 L6 46 H60 Z', d, FLAT)}${c('M60 4 L6 46 H60 Z', a, FLAT)}${crayon('M18 40 L48 40 M28 32 L50 32 M38 24 L52 24', 'white', 3)}${scribble(77, 62, 11, 12, 'orange', { width: 3, gap: 5 })}${strip('M60 5 V97 M7 46 H113', 'brown', 3, FLAT)}`;

/** A soap bubble: a thin round paper with a crayon ring. A bubble with a color has the color in --c. */
export const BUBBLE = svg('0 0 100 100', `${disc(50, 50, 46, 'var(--c, #fffaf0)', { step: 10, rough: 1.1, more: 'class="bubble-paper"' })}<g class="bubble-ring">${crayon('M13 50 a37 37 0 1 0 74 0 a37 37 0 1 0 -74 0', 'blue', 4.4)}</g>${crayon('M24 40 Q28 25 42 21', 'white', 6)}`);

/** A boat (ghe) with painted eyes, a seller, and a tall pole (cây bẹo) with the fruit on top. */
export function boat(fruit, { shirt = 'purple', hat = true, flip = false } = {}) {
  const pile = [[74, 12], [90, 3], [99, 13]].map(([x, y]) => fruitAt(fruit, x - 6, y - 10, 0.52)).join('');
  const scarf = `${c('M26 -10 C34 -2 54 -2 62 -10 L64 0 C54 9 34 9 24 0 Z', 'white')}${pen('M34 -5 l-2 9 M42 -3 v9 M50 -3 l1 9 M58 -6 l2.6 7.6 M25.6 -4 Q44 7 62.4 -4', 1.7, 'red')}${c('M54 4 L64 3 L68 24 L58 25 Z', 'white')}${pen('M57 10 l9 -1 M59 17 l8 -1', 1.7, 'red')}`;
  const head = `${hat ? '' : disc(44, -60, 9.5, 'ink')}${f('M21 -44 C18 -20 22 -8 30 -4 L58 -4 C66 -8 70 -20 67 -44 C62 -60 26 -60 21 -44 Z', 'ink')}${c('M26 -42 C26 -56 62 -56 62 -42 C64 -18 56 -7 44 -7 C32 -7 24 -18 26 -42 Z', 'skin', FLAT)}
    ${hat ? '' : f('M25 -34 C24 -56 64 -56 63 -34 C58 -44 48 -48 40 -46 C34 -45 28 -42 25 -34 Z', 'ink')}<g class="paper-eyes">${dot(37, -27, 2.7, 'ink', 3.2)}${dot(51, -27, 2.7, 'ink', 3.2)}</g>${pen('M39 -18 Q44 -13 49 -18', 2.6)}
    ${hat ? `${c('M0 -42 C16 -50 32 -68 44 -82 C56 -68 74 -50 90 -42 C64 -36 26 -36 0 -42 Z', 'straw')}${pen('M44 -80 L28 -41 M44 -80 L61 -41 M23 -58 Q44 -52 66 -58', 1.8, 'wood')}` : ''}`;
  const seller = `${c('M14 36 C12 8 24 -8 42 -9 C62 -9 74 8 74 36 Z', shirt)}<g class="mk-head">${head}</g>${scarf}`;
  const hull = `${c('M-30 14 C-18 28 0 30 18 30 L112 30 C128 30 140 26 152 12 C150 40 138 58 116 60 L16 60 C-8 60 -26 42 -30 14 Z', 'brown')}${f('M-30 14 C-18 28 0 30 18 30 L112 30 C128 30 140 26 152 12 L151 21 C140 34 128 38 112 38 L18 38 C0 38 -18 36 -28 23 Z', 'red')}${crayon('M8 47 Q60 53 126 44 M20 55 Q60 58 108 53', 'wood', 2.6)}${disc(-8, 46, 6.6, 'white', { ...FLAT, ry: 5 })}${dot(-9, 46, 2.6)}`;
  const pole = `${c('M116 -100 L122 -99 L120 34 L114 34 Z', 'wood')}${fruitAt(fruit, 97, -128, 0.7)}`;
  return `<g transform="${flip ? 'translate(134 96) scale(-0.72 0.72)' : 'translate(26 96) scale(0.72)'}">${pole}${seller}${pile}${hull}</g>`;
}

// The stork (con cò) has joints: the wing, the neck, and one leg. The box is 0 0 130 90. The ring
// on the leg has the color of the child.
const storkHead = (x, y) => `${pen(`M${x - 5} ${y - 9} q-4 -5 -10 -4 M${x - 2} ${y - 10} q-2 -6 -8 -7`, 2.8)}${c(`M${x + 8} ${y - 5} L${x + 28} ${y + 3} L${x + 7} ${y + 5} Z`, 'orange')}${disc(x, y, 10.5, 'white')}<g class="paper-eyes">${dot(x + 3.6, y - 1, 2.1, 'ink', 2.6)}</g>`;
export const STORK_FLY = svg('0 0 130 90', `<g class="sk-body">${strip('M40 56 L10 66 M43 60 L14 73', 'red', 3.6)}${c('M25 55 L32 53 L38 69 L31 72 Z', 'var(--color, #ee8434)', FLAT)}
  ${c('M36 46 C22 38 12 40 6 45 L14 49 L6 54 L16 57 L12 63 C22 63 32 58 38 53 Z', 'ink')}
  <g class="sk-neck">${c('M74 58 C86 54 86 36 100 36 L98 24 C82 24 78 38 70 42 Z', 'white')}${storkHead(102, 28)}</g>
  ${c('M32 50 C34 36 56 34 70 38 C84 41 88 50 78 57 C64 68 38 66 32 50 Z', 'white')}
  <g class="sk-wing">${c('M42 50 C38 34 40 24 45 17 L70 21 C74 32 74 44 70 51 C60 56 48 56 42 50 Z', 'white')}${crayon('M48 47 q-2 -11 2 -22 M57 50 q-1 -13 1 -25 M66 47 q1 -11 -1 -20', 'pale', 2.4)}<g class="sk-tip">${c('M45 17 C42 8 50 0 62 -3 C70 4 73 13 70 21 C64 26 50 24 45 17 Z', 'white')}${c('M45 17 C40 6 48 -4 62 -8 C73 0 74 12 70 21 L65 13 L60 21 L55 12 L50 20 Z', 'ink', FLAT)}</g></g></g>`);
export const STORK_STAND = svg('0 0 130 90', `<g class="sk-stand">${strip('M56 56 L55 86 H61', 'red', 3.6)}${c('M51 67 H60 V77 H50 Z', 'var(--color, #ee8434)', FLAT)}
  <g class="sk-leg">${strip('M66 56 L66.5 71', 'red', 3.6)}<g class="sk-shin">${strip('M66.5 71 L67 86 H73', 'red', 3.6)}</g></g>
  ${c('M44 50 C32 54 26 62 24 70 L33 67 L34 73 C42 68 48 62 50 56 Z', 'ink')}
  <g class="sk-neck">${c('M70 50 C84 44 90 28 84 14 L72 16 C74 28 70 36 62 42 Z', 'white')}${storkHead(79, 15)}</g>
  ${c('M36 56 C36 42 56 34 70 36 C84 40 82 54 70 60 C58 66 40 66 36 56 Z', 'white')}
  ${c('M40 52 C48 40 62 38 70 44 C70 54 60 60 50 60 C44 60 41 57 40 52 Z', 'white')}${c('M40 52 C43 62 52 64 62 59 L54 58 L56 52 L48 55 L47 48 Z', 'ink', FLAT)}</g>`);
/** The rice field at the end of the sky. */
export const RICE = svg('0 0 100 70', `${c('M2 50 C2 38 14 36 24 38 C44 30 66 32 80 38 C94 36 98 42 98 52 V60 C98 66 92 68 86 68 H12 C6 68 2 66 2 60 Z', 'blue')}${c('M6 56 C20 46 78 44 94 56 V60 C94 64 90 66 84 66 H14 C8 66 6 64 6 60 Z', 'leaf', FLAT)}
  ${[[16, 56], [38, 53], [62, 53], [84, 56]].map(([x, y]) => `${grass(x, y, 0.62)}${dot(x - 13, y - 13, 2.4, 'yellow')}${dot(x, y - 20, 2.4, 'yellow')}${dot(x + 13, y - 13, 2.4, 'yellow')}`).join('')}`);

// The drums, the gong, and the lion (lân). The lion has a jaw, ears, and a beard that move.
/** Three legs of wood: a drum stands on the ground. A small picture of the drum has no legs. */
export const DRUM_LEGS = `<g class="dr-legs">${strip('M50 86 V124', 'brown', 6)}${strip('M24 80 L8 126 M76 80 L92 126', 'wood', 7)}${strip('M17 104 H83', 'wood', 5)}</g>`;
export const DRUM = svg('0 0 100 100', `${DRUM_LEGS}${c('M8 40 C4 56 5 70 10 80 C30 97 70 97 90 80 C95 70 96 56 92 40 Z', 'var(--drum, #e4573d)')}${strip('M9 58 L22 82 L36 62 L50 88 L64 62 L78 82 L91 58', 'yellow', 5)}
  <g class="dr-face">${disc(50, 38, 43, 'white', { ry: 17 })}${crayon('M22 38 a28 9 0 1 0 56 0 a28 9 0 1 0 -56 0', 'wood', 2.6)}</g>${disc(50, 37, 7, 'var(--drum, #e4573d)', { ...FLAT, ry: 3.6 })}`);
// The gong hangs from a frame of wood, or (over the head of a child) from two long ropes.
export const GONG = svg('0 0 100 100', `<g class="dr-frame">${strip('M2 -4 V124 M98 -4 V124', 'wood', 6)}${strip('M-6 -4 H106', 'brown', 7)}${strip('M-5 125 H11 M89 125 H105', 'brown', 5)}</g><g class="dr-ropes">${strip('M30 8 V-900 M70 8 V-900', 'red', 3, FLAT)}</g>${strip('M30 -2 V8 L50 17 L70 8 V-2', 'red', 5)}<g class="dr-face">${disc(50, 56, 40, 'yellow', { step: 9 })}</g>${crayon('M20 56 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0', 'orange', 4)}${crayon('M29 56 a21 21 0 1 0 42 0 a21 21 0 1 0 -42 0', 'red', 3)}${disc(50, 56, 11, 'orange')}`);
const FLUFF = (list, r, fill) => list.map(([x, y]) => disc(x, y, r, fill, { step: 6 })).join('');
export const LION = svg('0 0 160 150', `${FLUFF([[26, 44], [15, 72], [20, 101], [134, 44], [145, 72], [140, 101], [48, 20], [112, 20], [80, 10]], 14, 'yellow')}
  <g class="dr-ear dr-ear-l">${c('M42 42 C24 40 14 24 20 14 C34 12 52 22 56 34 Z', 'red')}${f('M42 35 C32 33 26 26 27 21 C36 20 45 26 48 31 Z', 'white')}</g>
  <g class="dr-ear dr-ear-r">${c('M118 42 C136 40 146 24 140 14 C126 12 108 22 104 34 Z', 'red')}${f('M118 35 C128 33 134 26 133 21 C124 20 115 26 112 31 Z', 'white')}</g>
  <g class="dr-jaw">${c('M40 98 C44 134 60 140 80 140 C100 140 116 134 120 98 Z', 'red')}${f('M50 100 C54 124 66 129 80 129 C94 129 106 124 110 100 Z', 'ink')}${f('M62 119 C66 108 94 108 98 119 C92 127 68 127 62 119 Z', 'pink')}
    <g class="dr-beard">${c('M52 131 L58 149 L66 138 L73 153 L80 140 L87 153 L94 138 L102 149 L108 131 C96 142 64 142 52 131 Z', 'white')}</g></g>
  ${c('M80 0 C88 10 90 20 88 32 H72 C70 20 72 10 80 0 Z', 'green')}
  ${c('M26 76 C24 46 50 28 80 28 C110 28 136 46 134 76 C132 98 112 108 80 108 C48 108 28 98 26 76 Z', 'red')}
  ${c('M70 40 L80 30 L90 40 L80 52 Z', 'yellow', FLAT)}${crayon('M34 84 q6 -8 11 -2 q2 7 -5 7 M126 84 q-6 -8 -11 -2 q-2 7 5 7 M58 40 q4 -6 10 -4 M102 40 q-4 -6 -10 -4', 'yellow', 3.2)}
  <g class="dr-brows">${c('M36 62 C42 46 62 44 72 56 L66 60 L62 54 L56 60 L50 55 L45 62 Z', 'white')}${c('M124 62 C118 46 98 44 88 56 L94 60 L98 54 L104 60 L110 55 L115 62 Z', 'white')}</g>
  ${disc(56, 74, 13.5, 'white', { step: 5 })}${disc(104, 74, 13.5, 'white', { step: 5 })}<g class="paper-eyes">${dot(58.5, 75, 6.4, 'ink', 7.2)}${dot(101.5, 75, 6.4, 'ink', 7.2)}</g>
  ${c('M66 88 C70 78 90 78 94 88 C94 96 66 96 66 88 Z', 'yellow')}${dot(75, 89, 2.2)}${dot(85, 89, 2.2)}
  ${c('M30 92 C46 104 114 104 130 92 C130 104 118 110 80 110 C42 110 30 104 30 92 Z', 'white')}${crayon('M40 99 l2 6 M52 102 l1 6 M66 103.5 v6 M80 104 v6 M94 103.5 v6 M108 102 l-1 6 M120 99 l-2 6', 'pale', 2.4)}`);

// The monkey in the leaves: one arm holds the branch, and the other arm drops the fruit.
export const MONKEY = svg('0 0 120 132', `<g class="fr-swing">
  <g class="fr-hang">${strip('M44 74 Q24 44 40 6', 'brown', 11)}${disc(40, 5, 7.5, 'tan')}</g>
  <g class="fr-tail">${strip('M78 112 Q104 118 104 98 Q103 86 94 90', 'brown', 6)}</g>
  ${strip('M50 114 Q44 126 34 124 M72 114 Q74 128 84 127', 'brown', 10)}
  ${c('M38 92 C38 76 48 70 61 70 C74 70 84 76 84 92 C84 112 76 121 61 121 C46 121 38 112 38 92 Z', 'brown')}${f('M48 94 C48 82 74 82 74 94 C74 110 70 116 61 116 C52 116 48 110 48 94 Z', 'skin')}${crayon('M42 88 q-1 6 0 12 M80 88 q1 6 0 12', 'wood', 2.6)}
  <g class="fr-arm"><g class="fr-hold"></g>${strip('M80 80 Q100 82 104 98', 'brown', 10)}${disc(104, 100, 7, 'tan')}</g>
  <g class="fr-head">${put(ANIMAL.monkey, 25, 12, 1.12)}</g></g>`);
const weave = Array.from({ length: 3 }, (_, r) => Array.from({ length: 9 }, (_, i) => `M${12 + i * 11 + (r % 2 ? 5 : 0)} ${27 + r * 11} h6`).join(' ')).join(' ');
export const BASKET = `<svg viewBox="0 0 120 70" preserveAspectRatio="none" aria-hidden="true">${c('M6 12 H114 C113 46 102 58 92 64 C76 70 44 70 28 64 C18 58 7 46 6 12 Z', 'wood')}${pen(weave, 3.6, 'straw')}${c('M1 4 H119 V19 H1 Z', 'var(--color)')}</svg>`;
const branch = (x, y, k, turn, fill) => put(c('M0 0 C-13 10 -14 28 0 44 C14 28 13 10 0 0 Z', fill), x, y, k, turn);
export const LEAVES = `<svg viewBox="0 0 400 70" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${Array.from({ length: 19 }, (_, i) => branch(8 + i * 22, 6 + (i % 3) * 5, 1.1, noise(i, 1, 4) * 26, i % 2 ? 'green' : 'leaf')).join('')}${strip('M-8 11 Q100 4 200 10 T408 8', 'brown', 11)}${Array.from({ length: 17 }, (_, i) => branch(16 + i * 24, -4, 0.92, noise(i, 7, 9) * 34, i % 2 ? 'leaf' : 'green')).join('')}${crayon(Array.from({ length: 17 }, (_, i) => `M${16 + i * 24} 4 v16`).join(' '), 'white', 1.6)}</svg>`;

export const KITE = svg('0 0 120 150', kitePaper('var(--color)', 'straw', 'var(--color)'));
export const STAR = svg('0 0 64 64', `${c(starPath(32, 34, 31, 0.52), 'white', { step: 7 })}${c(starPath(32, 34, 25, 0.52), 'var(--star, #f4b631)', { flat: true, step: 7 })}`);
export const CLOUD = svg('0 0 160 80', cloudPaper(0, 0));
export const MOON_PAPER = svg('0 0 100 100', `${disc(50, 50, 44, 'straw', { step: 9 })}${disc(34, 40, 8, 'yellow', { ...FLAT, more: 'opacity="0.5"' })}${disc(62, 62, 11, 'yellow', { ...FLAT, more: 'opacity="0.5"' })}${disc(63, 30, 5, 'yellow', { ...FLAT, more: 'opacity="0.5"' })}`);

// The train of Tàu lửa.
const wheel = (x, y = 60) => `<g class="tr-wheel">${disc(x, y, 9.5, 'ink', { step: 4 })}${disc(x, y, 5, 'straw', FLAT)}${pen(`M${x} ${y - 5} V${y + 5} M${x - 5} ${y} H${x + 5}`, 2)}</g>`;
export const ENGINE = svg('0 0 100 70', `${c('M8 46 L-1 62 H16 Z', 'yellow')}${c('M13 8 H30 L27 32 H17 Z', 'ink')}${c('M10 5 H33 V12 H10 Z', 'yellow')}${c('M39 32 C39 20 55 20 55 32 Z', 'yellow')}${c('M7 28 H60 V59 H12 C8 59 7 56 7 52 Z', 'red')}${c('M54 12 H92 V59 H54 Z', 'sea')}${c('M50 5 H97 V15 H50 Z', 'yellow')}${c('M61 21 H85 V38 H61 Z', 'mist', FLAT)}${crayon('M12 41 H50', 'yellow', 5)}${crayon('M64 34 L72 25 M70 35 L78 26', 'white', 2.6)}${wheel(24)}${wheel(46)}${wheel(76)}`);
export const CAR = svg('0 0 90 70', `${strip('M-2 51 H6 M84 51 H92', 'ink', 4, FLAT)}${c('M4 14 H86 V59 H4 Z', 'green')}${c('M0 6 H90 V16 H0 Z', 'yellow')}${c('M13 19 H77 V46 H13 Z', 'white', FLAT)}${crayon('M8 52 H82', 'leaf', 4.6)}${wheel(22)}${wheel(68)}`);
export const STATION = svg('0 0 80 70', `${c('M2 59 H78 V68 H2 Z', 'stone')}${c('M12 30 H68 V60 H12 Z', 'cream')}${c('M2 34 C18 26 28 14 32 6 H48 C52 14 62 26 78 34 C56 30 24 30 2 34 Z', 'red')}${c('M32 60 V42 H48 V60 Z', 'brown')}${c('M17 40 H27 V50 H17 Z M53 40 H63 V50 H53 Z', 'sea', FLAT)}${crayon('M22 26 L31 11 M34 27 L37 10 M46 27 L43 10 M58 26 L49 11', 'pink', 2.8)}`);
export const LIGHT = svg('0 0 30 80', `${c('M12 40 H18 V80 H12 Z', 'brown')}${c('M3 2 H27 V43 H3 Z', 'ink')}<circle class="tr-lamp-red" cx="15" cy="13" r="7"/><circle class="tr-lamp-green" cx="15" cy="31" r="7"/>`);

/** The shuttlecock (trái cầu): four feathers on two rubber rings. */
export const CAU = svg('0 0 100 120', `${c('M46 84 C16 68 4 42 10 14 C26 24 44 48 50 82 Z', 'red')}${c('M54 84 C84 68 96 42 90 14 C74 24 56 48 50 82 Z', 'sea')}${c('M48 84 C28 56 26 26 40 2 C52 24 56 54 52 82 Z', 'yellow')}${c('M52 84 C72 56 74 26 60 2 C52 16 50 34 49 50 C52 64 53 74 52 84 Z', 'green')}
  ${pen('M47 78 C30 58 22 40 16 24 M54 78 C70 58 78 40 84 24 M49 72 C42 46 40 28 40 12 M53 72 C60 46 61 28 60 12', 2.2, 'white')}${c('M24 84 C40 78 60 78 76 84 V97 C60 104 40 104 24 97 Z', 'orange')}${c('M22 98 C40 105 60 105 78 98 V108 C60 117 40 117 22 108 Z', 'brown')}`);

/** The tall coconut tree that holds the rope. The box is 0 0 80 320. */
/** The post for one end of the rope. */
export const POST = svg('0 0 60 400', `${c('M16 6 C22 0 38 0 44 6 L46 400 H14 Z', 'wood')}${disc(30, 7, 14, 'straw', { ry: 5 })}${crayon('M22 40 V110 M36 60 V150 M25 150 V230 M37 210 V300 M23 270 V360', 'brown', 3)}${strip('M12 24 L48 21 M12 31 L48 28', 'orange', 5)}`, 'aria-hidden="true" preserveAspectRatio="xMidYMin slice"');
export const TALL_PALM = svg('0 0 80 320', `${c('M34 320 C30 230 32 150 44 74 L56 76 C46 150 46 230 54 320 Z', 'brown')}${pen('M36 290 q9 5 17 0 M35 250 q8 5 14 0 M36 210 q7 5 13 0 M38 170 q6 5 12 0 M41 130 q6 4 11 0 M45 98 q5 4 9 0', 3, 'wood')}
  ${c('M50 74 C30 46 8 52 -6 82 C16 66 34 68 50 82 Z', 'green')}${c('M50 74 C74 46 86 60 90 90 C76 68 64 68 50 82 Z', 'green')}${c('M50 74 C38 30 16 26 -4 38 C20 42 36 54 48 80 Z', 'leaf')}${c('M50 74 C58 30 74 24 90 34 C72 42 62 54 52 80 Z', 'leaf')}${c('M50 76 C38 40 40 18 48 2 C60 24 62 46 54 78 Z', 'green')}${disc(42, 83, 8, 'wood')}${disc(58, 85, 8, 'brown')}`);

// The hands of the children in the move games, in the color of each child, and pictures for buttons.
export const PAW = svg('0 0 100 100', `${c('M50 97 C30 97 22 84 24 68 C16 64 6 52 10 45 C15 39 24 46 29 52 L23 22 C22 13 33 11 36 20 L42 42 L43 10 C44 1 56 1 57 10 L58 42 L64 16 C67 7 78 10 77 19 L72 48 L80 34 C85 26 94 31 91 40 L78 74 C76 88 68 97 50 97 Z', 'white', { step: 8, high: 1.4 })}
  <g transform="translate(50 52) scale(0.84) translate(-50 -52)">${c('M50 97 C30 97 22 84 24 68 C16 64 6 52 10 45 C15 39 24 46 29 52 L23 22 C22 13 33 11 36 20 L42 42 L43 10 C44 1 56 1 57 10 L58 42 L64 16 C67 7 78 10 77 19 L72 48 L80 34 C85 26 94 31 91 40 L78 74 C76 88 68 97 50 97 Z', 'var(--color)', { flat: true, step: 8 })}</g>`);
const button = (body, flip = false) => `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"${flip ? ' style="transform: scaleX(-1)"' : ''}>${body}</svg>`;
export const HAND_ICON = (flip) => button(c('M18 60 V46 L7 32 C4 26 11 22 16 28 L22 35 V13 C22 5 31 5 31 13 V27 V9 C31 1 40 1 40 9 V27 V13 C40 5 49 5 49 13 V32 V21 C49 13 58 13 58 21 V42 C58 52 52 56 48 60 Z', 'skin'), flip);
export const LEG_ICON = button(`${c('M24 2 H40 L41 42 L23 44 Z', 'skin')}${c('M20 40 C28 46 36 44 42 36 C52 44 62 46 61 55 C61 60 57 61 53 61 H22 C17 61 17 48 20 40 Z', 'red')}${f('M18 54 H61 L60 61 H20 Z', 'white')}`);
export const FOOT_ICON = (flip) => button(`${c('M30 60 C18 60 15 48 17 37 C19 27 22 19 31 19 C40 19 44 28 43 39 C42 51 40 60 30 60 Z', 'skin')}${disc(21, 13, 4.2, 'skin')}${disc(30, 8.6, 4.8, 'skin')}${disc(39, 10.4, 4.2, 'skin')}${disc(45.6, 16, 3.7, 'skin')}`, flip);
export const ARROW_ICON = (turn, fill = 'orange') => button(`<g transform="rotate(${turn} 32 32)">${c('M32 6 L58 34 H42 V58 H22 V34 H6 Z', fill)}</g>`);
export { put, pen, dot, svg, oval };
