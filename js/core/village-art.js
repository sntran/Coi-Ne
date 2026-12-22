// The pictures of the village (Làng của con): the blocks and the houses of Xây nhà, and the beds of Nông trại.
// Each house is a list of pieces of cut paper. Each piece is of one material, so that the house grows with the material:
// the wood makes the walls, the leaves make the roof. See js/core/paper.js for the rules of the style.

import { cut, disc, strip, crayon } from './paper.js';
import { fruitAt, put, flower, starPath } from './paper-art.js';

const FLAT = { flat: true };
const c = cut;
const f = (d, fill) => cut(d, fill, { flat: true, rough: 0.5 });
const box = (x, y, w, h) => `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
const svg = (size, body, className = '') => `<svg viewBox="${size}" class="${className}" aria-hidden="true" focusable="false">${body}</svg>`;

// The blocks, in a box of 64 x 64. Each kind has its own color and its own outline.
const BLOCK = {
  wood: `${c('M9 6 H55 C62 14 62 50 55 58 H9 C2 50 2 14 9 6 Z', 'wood')}${disc(16, 32, 11, 'straw', { ...FLAT, ry: 21 })}${crayon('M16 20 C10 26 10 38 16 44 C21 38 21 26 16 20 M33 18 H52 M32 32 H56 M33 46 H52', 'brown', 3)}`,
  leaf: `${c('M32 3 C52 8 62 24 60 42 C56 56 44 61 32 61 C20 61 8 56 4 42 C2 24 12 8 32 3 Z', 'green')}${crayon('M32 9 V56 M32 22 L18 15 M32 22 L46 15 M32 34 L12 27 M32 34 L52 27 M32 46 L13 41 M32 46 L51 41', 'leaf', 3.6)}`,
  brick: `${c('M4 9 H60 V56 H4 Z', 'red')}${crayon('M7 25 H57 M7 40 H57 M32 12 V25 M18 25 V40 M46 25 V40 M32 40 V53', 'pink', 3.4)}`,
  stone: `${c('M13 11 L34 4 L54 13 L61 35 L50 56 L27 61 L7 50 L3 28 Z', 'stone')}${crayon('M16 26 l11 -9 l14 3 M22 44 l12 4 l14 -8 M46 27 l5 8', 'pale', 3.6)}`,
  glass: `${c(box(5, 5, 54, 54), 'white')}${f(box(12, 12, 40, 40), 'blue')}${strip('M32 12 V52 M12 32 H52', 'white', 5, FLAT)}${crayon('M17 26 L25 17 M37 47 L47 36', 'white', 3)}`,
};
export const blockMarkup = (kind) => svg('0 0 64 64', BLOCK[kind], 'bd-block-art');

const bricks = (x, y, w, h) => {
  let d = '';
  for (let k = 1, row = y + 9; row < y + h - 2; row += 9, k++) {
    d += `M${x + 3} ${row} H${x + w - 3} `;
    for (let a = x + (k % 2 ? 9 : 18); a < x + w - 4; a += 18) d += `M${a} ${row - 8} V${row - 1} `;
  }
  return crayon(d, 'pink', 1.8, 0.4);
};
const brickWall = (x, y, w, h) => `${c(box(x, y, w, h), 'red')}${bricks(x, y, w, h)}`;
const window_ = (x, y, w = 16, h = 16) => `${c(box(x - 2, y - 2, w + 4, h + 4), 'white', FLAT)}${f(box(x, y, w, h), 'blue')}${strip(`M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}`, 'white', 2, FLAT)}`;
const door = (x, y, w = 20, h = 34, fill = 'brown') => `${c(box(x, y - h, w, h), fill)}${disc(x + w - 5, y - h / 2, 1.8, 'yellow', FLAT)}`;
const planks = (x, y, w, h, gap = 11) => crayon(Array.from({ length: Math.floor(w / gap) - 1 }, (_, i) => `M${x + (i + 1) * gap} ${y + 3} V${y + h - 3}`).join(' '), 'brown', 2.4, 0.5);
const ladder = (x, y, h) => strip(`M${x} ${y} l-5 ${h} M${x + 13} ${y} l5 ${h} M${x - 1} ${y + h * 0.25} h15 M${x - 2} ${y + h * 0.5} h18 M${x - 4} ${y + h * 0.76} h21`, 'straw', 3.4);
const waves = (y) => `${c(`M-4 ${y} q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t28 0 V136 H-4 Z`, 'blue')}${crayon(`M16 ${y + 9} q7 -6 14 0 t14 0 M88 ${y + 10} q7 -6 14 0 t14 0`, 'white', 2.8)}`;

// The houses, in a box of 160 x 140. The ground is at y = 130. A piece with "base" is always there, and a piece with
// "end" comes when the house is complete.
const HOUSE = {
  hut: [
    ['wood', `${c(box(40, 72, 80, 57), 'wood')}${planks(40, 72, 80, 57)}`],
    ['wood', strip('M38 66 V130 M122 66 V130', 'brown', 6)],
    ['leaf', `${c('M16 80 C34 64 46 46 54 30 H106 C114 46 126 64 144 80 C112 71 48 71 16 80 Z', 'green')}${crayon('M34 72 L58 36 M52 68 L68 36 M72 68 L77 36 M92 68 L86 36 M110 68 L95 36 M126 72 L104 36', 'leaf', 3)}`],
    ['leaf', c('M46 36 C58 21 102 21 114 36 C96 42 64 42 46 36 Z', 'straw')],
    ['end', `${door(70, 129, 21, 36)}${window_(100, 88, 13, 13)}${window_(48, 88, 13, 13)}${flower(30, 130, 0.8)}${flower(136, 131, 0.7, 'yellow')}`],
  ],
  bridge: [
    ['base', waves(112)],
    ['stone', c('M28 86 H48 L53 134 H23 Z', 'stone')], ['stone', c('M112 86 H132 L137 134 H107 Z', 'stone')],
    ['wood', `${c('M0 96 C38 62 122 62 160 96 L160 109 C122 78 38 78 0 109 Z', 'wood')}${crayon('M24 84 l3 11 M42 76 l2 11 M61 72 l1 11 M80 71 v11 M99 72 l-1 11 M118 76 l-2 11 M136 84 l-3 11', 'brown', 2.8)}`],
    ['wood', strip('M6 76 C42 42 118 42 154 76 M22 65 V82 M50 54 V72 M80 51 V68 M110 54 V72 M138 65 V82', 'brown', 4.4)],
    ['end', `${put(`${disc(0, 0, 7, 'pink')}${disc(0, 0, 3, 'yellow', FLAT)}`, 74, 124)}${put(`${disc(0, 0, 5, 'red')}${disc(0, 0, 2, 'yellow', FLAT)}`, 92, 129)}`],
  ],
  cottage: [
    ['brick', `${c(box(105, 26, 15, 34), 'red')}${bricks(105, 26, 15, 34)}`],
    ['brick', brickWall(34, 68, 92, 61)],
    ['wood', `${c('M18 74 L80 22 L142 74 Z', 'wood')}${crayon('M40 68 L80 34 L120 68 M62 68 L80 52 L98 68', 'brown', 3.4)}`],
    ['end', `${door(70, 129, 22, 38, 'green')}${window_(43, 86, 17, 17)}${window_(101, 86, 17, 17)}${crayon('M112 18 q-8 -6 0 -11 q8 -5 1 -10', 'pale', 4.4)}${flower(26, 131, 0.8, 'yellow')}`],
  ],
  stilt: [
    ['wood', strip('M38 92 V131 M66 92 V131 M94 92 V131 M122 92 V131', 'brown', 6)],
    ['wood', `${c(box(34, 58, 92, 38), 'wood')}${planks(34, 58, 92, 34)}${c(box(26, 92, 108, 8), 'brown')}`],
    ['leaf', `${c('M10 66 C32 50 42 34 48 18 H112 C118 34 128 50 150 66 C114 57 46 57 10 66 Z', 'green')}${crayon('M30 58 L54 24 M50 55 L64 24 M72 54 L76 24 M90 54 L86 24 M110 55 L97 24 M130 58 L107 24', 'leaf', 3)}`],
    ['leaf', c('M42 24 C52 11 108 11 118 24 C100 30 60 30 42 24 Z', 'straw')],
    ['end', `${ladder(74, 96, 36)}${f(box(70, 66, 21, 28), 'ink')}${window_(44, 68, 14, 13)}${window_(102, 68, 14, 13)}`],
  ],
  bakery: [
    ['brick', brickWall(28, 50, 104, 79)],
    ['wood', `${c(box(20, 24, 120, 28), 'wood')}${crayon('M26 31 H134 M26 46 H134', 'brown', 2.6)}`],
    ['glass', window_(38, 82, 48, 32)],
    ['wood', c(box(32, 114, 60, 9), 'brown')],
    ['end', `${[0, 1, 2, 3, 4, 5].map((i) => c(`M${22 + i * 19.4} 52 h19.4 v15 q-9.7 9 -19.4 0 Z`, i % 2 ? 'white' : 'orange')).join('')}${door(100, 129, 24, 44, 'green')}${c('M52 41 C48 32 62 28 80 28 C98 28 112 32 108 41 C104 48 56 48 52 41 Z', 'orange')}${crayon('M66 32 l5 11 M79 31 l5 12 M92 32 l4 10', 'yellow', 3.4)}${put(c('M-12 0 C-14 -7 -6 -9 0 -9 C6 -9 14 -7 12 0 Z', 'orange'), 52, 113)}${put(c('M-10 0 C-12 -7 -5 -9 0 -9 C5 -9 12 -7 10 0 Z', 'straw'), 74, 113)}`],
  ],
  school: [
    ['brick', brickWall(8, 74, 60, 55)], ['brick', brickWall(92, 74, 60, 55)],
    ['wood', `${c('M0 78 L14 52 H146 L160 78 Z', 'brown')}${crayon('M18 60 H142 M12 69 H148', 'wood', 3)}`],
    ['glass', `${window_(16, 90, 17, 17)}${window_(43, 90, 17, 17)}`], ['glass', `${window_(100, 90, 17, 17)}${window_(127, 90, 17, 17)}`],
    ['end', `${c('M60 129 V58 L80 40 L100 58 V129 Z', 'cream')}${door(69, 129, 22, 40, 'sea')}${disc(80, 70, 9, 'white', FLAT)}${crayon('M80 70 V64 M80 70 h4', 'ink', 2.2)}${strip('M80 40 V6', 'stone', 3)}${c('M82 7 H112 V27 H82 Z', 'red')}${f(starPath(97, 17, 7), 'yellow')}`],
  ],
  market: [
    ['stone', `${c('M8 114 H152 L158 131 H2 Z', 'stone')}${crayon('M22 122 h20 M58 122 h26 M100 122 h20 M134 122 h12', 'pale', 3)}`],
    ['wood', strip('M28 56 V116 M62 56 V116 M98 56 V116 M132 56 V116', 'brown', 6)],
    ['wood', `${c(box(24, 86, 112, 9), 'wood')}${strip('M24 58 H136', 'wood', 6)}`],
    ['leaf', `${c('M4 66 C26 52 38 36 46 22 H114 C122 36 134 52 156 66 C118 57 42 57 4 66 Z', 'green')}${crayon('M26 58 L52 28 M48 55 L62 28 M71 54 L75 28 M89 54 L85 28 M112 55 L98 28 M134 58 L108 28', 'leaf', 3)}`],
    ['end', `${fruitAt('orange', 32, 68, 0.32)}${fruitAt('mango', 48, 68, 0.32)}${fruitAt('pineapple', 68, 64, 0.36)}${fruitAt('coconut', 94, 68, 0.32)}${fruitAt('dudu', 112, 65, 0.34)}${put(c('M-13 -12 H13 L9 2 H-9 Z', 'straw'), 45, 116)}${put(c('M-13 -12 H13 L9 2 H-9 Z', 'orange'), 80, 116)}${put(c('M-13 -12 H13 L9 2 H-9 Z', 'straw'), 115, 116)}`],
  ],
  tube: [
    ['stone', `${c(box(40, 122, 80, 9), 'stone')}${c(box(46, 114, 68, 9), 'pale')}`],
    ['brick', brickWall(50, 78, 60, 37)], ['brick', brickWall(50, 46, 60, 34)], ['brick', brickWall(50, 18, 60, 30)],
    ['glass', window_(82, 88, 20, 18)], ['glass', window_(68, 54, 24, 15)], ['glass', window_(68, 26, 24, 13)],
    ['stone', `${c(box(43, 74, 74, 6), 'pale')}${c(box(43, 43, 74, 6), 'pale')}`],
    ['end', `${c('M42 20 L54 6 H106 L118 20 Z', 'orange')}${door(57, 115, 18, 31, 'sea')}${put(flower(0, 0, 0.6), 54, 74)}${put(flower(0, 0, 0.6, 'yellow'), 105, 43)}${put(flower(0, 0, 0.6, 'pink'), 108, 74)}`],
  ],
  treehouse: [
    ['base', `${c('M66 131 C74 106 70 84 62 62 L80 72 L98 60 C92 86 90 108 98 131 Z', 'brown')}`],
    ['leaf', `${c('M8 62 C-4 40 18 16 44 20 C56 0 104 -2 116 20 C142 16 164 42 150 64 C132 82 28 82 8 62 Z', 'green')}${crayon('M24 40 q8 -12 20 -10 M118 34 q14 -2 20 10 M22 58 q6 5 14 4 M128 62 q8 0 13 -6', 'leaf', 4)}`],
    ['wood', `${c(box(24, 82, 112, 9), 'wood')}${strip('M40 90 L66 112 M120 90 L96 112', 'wood', 5)}`],
    ['wood', `${c(box(48, 44, 64, 39), 'straw')}${planks(48, 44, 64, 39, 13)}`],
    ['leaf', `${c('M36 50 L80 14 L124 50 C104 43 56 43 36 50 Z', 'yellow')}${crayon('M54 42 L78 20 M70 41 L80 22 M90 41 L82 22 M106 42 L84 20', 'orange', 3)}`],
    ['end', `${ladder(24, 90, 41)}${door(70, 83, 19, 29)}${window_(95, 54, 11, 11)}${strip('M126 88 V112 M136 88 V112', 'straw', 2.4)}${c(box(121, 111, 20, 5), 'red')}`],
  ],
  communal: [
    ['stone', `${c('M14 116 H146 L152 131 H8 Z', 'stone')}${c('M58 116 H102 L110 131 H50 Z', 'pale')}`],
    ['wood', `${c(box(28, 74, 104, 43), 'straw')}${planks(28, 74, 104, 43, 15)}`],
    ['wood', strip('M26 70 V118 M52 70 V118 M108 70 V118 M134 70 V118', 'red', 6)],
    ['brick', `${c('M0 56 C16 72 28 74 42 74 H118 C132 74 144 72 160 56 C148 58 132 48 122 32 H38 C28 48 12 58 0 56 Z', 'red')}${crayon('M22 66 q10 -14 22 -28 M44 70 q6 -14 12 -32 M66 71 q3 -14 6 -33 M94 71 q-3 -14 -6 -33 M116 70 q-6 -14 -12 -32 M138 66 q-10 -14 -22 -28', 'pink', 3)}`],
    ['brick', c('M30 34 C44 24 116 24 130 34 C134 26 138 24 142 22 C128 14 32 14 18 22 C22 24 26 26 30 34 Z', 'orange')],
    ['end', `${c(box(66, 82, 28, 35), 'brown')}${crayon('M80 86 V114', 'wood', 2.6)}${disc(41, 90, 6.4, 'orange')}${strip('M41 74 V84', 'yellow', 2, FLAT)}${disc(119, 90, 6.4, 'orange')}${strip('M119 74 V84', 'yellow', 2, FLAT)}`],
  ],
  lighthouse: [
    ['base', waves(118)],
    ['stone', `${c('M30 132 C32 112 48 106 80 106 C112 106 128 112 130 132 Z', 'stone')}${crayon('M44 122 l12 -6 M100 114 l14 7', 'pale', 3)}`],
    ['stone', c('M58 110 L62 84 H98 L102 110 Z', 'white')], ['brick', c('M62 86 L65 64 H95 L98 86 Z', 'red')], ['stone', c('M65 66 L68 46 H92 L95 66 Z', 'white')],
    ['glass', `${c(box(66, 24, 28, 20), 'blue')}${strip('M75 24 V44 M85 24 V44', 'white', 2.4, FLAT)}`], ['brick', c(box(60, 42, 40, 6), 'red')],
    ['end', `${c('M60 25 L80 6 L100 25 Z', 'red')}${disc(80, 33, 6, 'yellow')}${crayon('M58 34 H26 M59 28 L30 16 M102 34 H134 M101 28 L130 16', 'yellow', 4.6)}${door(73, 110, 14, 20)}`],
  ],
  longhouse: [
    ['stone', `${c('M24 118 H42 L45 131 H21 Z', 'stone')}${c('M71 118 H89 L92 131 H68 Z', 'stone')}${c('M118 118 H136 L139 131 H115 Z', 'stone')}`],
    ['wood', `${strip('M33 96 V120 M80 96 V120 M127 96 V120', 'brown', 7)}${c(box(22, 96, 116, 8), 'brown')}`],
    ['wood', `${c(box(30, 72, 100, 26), 'wood')}${planks(30, 72, 100, 26, 12)}`],
    ['leaf', `${c('M12 82 C30 64 34 40 36 26 H124 C126 40 130 64 148 82 C116 74 44 74 12 82 Z', 'green')}${crayon('M32 72 L46 34 M52 70 L60 34 M72 69 L75 34 M90 69 L87 34 M110 70 L101 34 M130 72 L115 34', 'leaf', 3)}`],
    ['leaf', `${c('M34 30 C38 14 40 4 44 -4 H116 C120 4 122 14 126 30 C104 24 56 24 34 30 Z', 'straw')}${crayon('M48 22 L54 2 M66 20 L68 2 M94 20 L92 2 M112 22 L106 2', 'wood', 3)}`],
    ['end', `${ladder(73, 98, 33)}${f(box(70, 76, 20, 21), 'ink')}${strip('M44 -4 L36 -14 M116 -4 L124 -14', 'orange', 4)}`],
  ],
};

/** The pieces of a house that show now, as a list of true and false. part tells how much of a material is there (0 to 1). */
export function piecesOf(id, part) {
  const seen = {};
  const all = {};
  for (const [kind] of HOUSE[id]) all[kind] = (all[kind] || 0) + 1;
  const ready = Object.keys(all).every((kind) => kind === 'base' || kind === 'end' || part(kind) >= 1);
  return HOUSE[id].map(([kind]) => {
    if (kind === 'base') return true;
    if (kind === 'end') return ready;
    seen[kind] = (seen[kind] || 0) + 1;
    return part(kind) >= seen[kind] / all[kind] - 1e-6;
  });
}

/** The materials of the pieces of a house. The tests use it. */
export const houseKinds = (id) => [...new Set(HOUSE[id].map(([kind]) => kind))].filter((kind) => kind !== 'base' && kind !== 'end');

/** A house. The pieces that are not there yet are pale, like a plan on paper. */
export const houseMarkup = (id, part = () => 1) => {
  const on = piecesOf(id, part);
  return svg('-2 -16 164 152', HOUSE[id].map(([kind, art], i) => `<g class="bd-piece ${on[i] ? 'is-on' : ''}" data-kind="${kind}">${art}</g>`).join(''), 'bd-house-art');
};

// The farm. A bed is a heap of soil, in a box of 120 x 110. The fruit are pictures of the page, over this drawing.
const SOIL = `${c('M6 92 C10 74 34 68 60 68 C86 68 110 74 114 92 C104 104 16 104 6 92 Z', 'brown', { step: 6 })}${crayon('M22 88 q10 -7 20 0 M50 82 q10 -6 20 0 M78 89 q10 -7 20 0 M46 95 q12 -5 26 0', 'wood', 3.4)}`;
const leafAt = (x, y, k, turn, fill) => put(c('M0 0 C3 -13 15 -18 27 -15 C25 -4 14 5 0 0 Z', fill), x, y, k, turn);
const STAGE = {
  empty: '',
  seed: `${disc(46, 78, 4, 'straw', { ry: 5 })}${disc(60, 75, 4, 'straw', { ry: 5 })}${disc(74, 79, 4, 'straw', { ry: 5 })}`,
  sprout: `<g class="fm-sway">${strip('M60 80 Q58 66 60 54', 'green', 5)}${leafAt(60, 56, 1, 0, 'green')}${leafAt(60, 58, 0.9, -112, 'green')}</g>`,
  ripe: `<g class="fm-sway">${strip('M60 82 Q56 48 60 20 M59 60 Q42 52 34 40 M60 56 Q78 48 88 34', 'green', 5)}${leafAt(60, 24, 1.1, -42, 'green')}${leafAt(34, 42, 1.1, -96, 'green')}${leafAt(88, 36, 1, 6, 'green')}${leafAt(58, 66, 1.2, -128, 'green')}${leafAt(61, 64, 1.2, 24, 'green')}${leafAt(46, 50, 0.9, -60, 'green')}${leafAt(74, 50, 0.9, -30, 'green')}</g>`,
};
/** The cloud that gives rain. Its drops show all the time, so that the child knows what it does. */
export const RAIN_CLOUD = svg('0 0 150 112', `${c('M34 78 C6 78 4 46 29 44 C29 20 60 10 75 30 C94 12 126 24 123 46 C150 46 152 78 126 78 Z', 'pale', { step: 8 })}${crayon('M32 65 q-9 -2 -8 -10 q2 -6 9 -5 M62 46 q3 -10 13 -9 q8 2 6 11 M104 58 q4 -8 12 -6 q8 2 6 9', 'white', 4)}<g class="fm-drops">${[[36, 88], [58, 94], [80, 87], [102, 94], [122, 87]].map(([x, y]) => put(c('M0 -9 C5 -2 6 2 5 5 C3 9 -3 9 -5 5 C-6 2 -5 -2 0 -9 Z', 'sea'), x, y)).join('')}</g>`);
/** The buttons of the village: the village itself, and a hammer to build more. */
export const VILLAGE_ICON = svg('0 0 64 64', `${c('M1 50 Q18 41 34 46 T63 44 V60 H1 Z', 'leaf')}${c('M3 30 H25 V50 H3 Z', 'yellow')}${c('M-1 32 L14 16 L29 32 Z', 'green')}${c('M11 50 V39 H18 V50 Z', 'brown')}${c('M35 26 H57 V50 H35 Z', 'sea')}${c('M31 28 L46 10 L61 28 Z', 'purple')}${c('M43 50 V38 H50 V50 Z', 'straw')}${disc(30, 53, 3, 'red')}`);
export const HAMMER_ICON = svg('0 0 64 64', `${strip('M16 56 L40 26', 'wood', 9)}${c('M24 12 L36 4 C42 8 52 16 60 28 L50 38 C46 32 40 27 34 26 L30 30 L20 20 Z', 'stone')}${crayon('M33 11 q10 4 19 17', 'pale', 3.4)}`);
// How a ripe plant grows: a carrot is in the soil, a melon lies on the soil between low leaves, and a tomato hangs on a stem.
const LOW = ['watermelon', 'strawberry', 'pineapple'];
export const growth = (crop) => (crop === 'carrot' ? 'root' : LOW.includes(crop) ? 'low' : 'tall');
const RIPE = {
  tall: STAGE.ripe,
  low: `<g class="fm-sway">${leafAt(58, 74, 1.7, -30, 'green')}${leafAt(60, 74, 1.7, -108, 'green')}${leafAt(50, 80, 1.6, -150, 'green')}${leafAt(70, 80, 1.6, 14, 'green')}${leafAt(60, 72, 1.3, -72, 'green')}</g>`,
};
/** The carrots stand in the soil: only the orange top and the leaves show. */
const carrots = (n) => ({ 1: [60], 2: [40, 80], 3: [30, 60, 90] }[n] || [60]).map((x, i) => put(`<g class="fm-sway">${strip('M0 -14 Q-2 -30 -10 -40 M0 -14 V-46 M0 -14 Q2 -30 11 -39', 'green', 5)}${leafAt(-8, -34, 0.6, -120, 'green')}${leafAt(0, -40, 0.7, -62, 'green')}${leafAt(9, -34, 0.6, -8, 'green')}</g>${c('M-12 4 C-13 -20 13 -20 12 4 C8 9 -8 9 -12 4 Z', 'orange')}${crayon('M-7 -6 h7 M2 -1 h6', 'yellow', 2.4)}${c('M-19 4 C-10 -2 10 -2 19 4 C12 12 -12 12 -19 4 Z', 'brown', FLAT)}`, x, i === 1 && n === 3 ? 80 : 84)).join('');
/** A bed with nothing, with seeds, with a small plant, or with a ripe plant. gives is the number of carrots. */
export const bedMarkup = (stage, crop = '', gives = 1) => svg('0 0 120 110', `${SOIL}${stage !== 'ripe' ? STAGE[stage] : growth(crop) === 'root' ? carrots(gives) : RIPE[growth(crop)]}`, 'fm-bed-art');
/** The scarecrow (bù nhìn) of the rice field. */
export const SCARECROW = svg('0 0 80 110', `${strip('M40 40 V108', 'brown', 6)}${strip('M8 58 H72', 'brown', 5)}${c('M22 50 H58 L62 86 H18 Z', 'red')}${c('M6 51 H24 V65 H6 Z M56 51 H74 V65 H56 Z', 'red')}${crayon('M5 66 l-3 7 M10 66 v8 M70 66 v8 M75 66 l3 7 M22 87 l-2 8 M32 87 v9 M48 87 v9 M58 87 l2 8', 'yellow', 3.2)}${disc(40, 34, 15, 'straw')}${disc(34, 33, 2, 'ink', FLAT)}${disc(46, 33, 2, 'ink', FLAT)}${crayon('M34 41 q6 4 12 0', 'red', 2.6)}${c('M10 27 C24 20 34 8 40 2 C46 8 56 20 70 27 C52 32 28 32 10 27 Z', 'yellow')}${crayon('M24 24 L38 9 M56 24 L42 9 M40 27 V8', 'wood', 2)}`);
