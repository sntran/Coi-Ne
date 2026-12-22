// Pictures for the game buttons on the home screen, in cut paper and crayon (see js/core/paper.js).
// Each button is an uneven piece of paper with a picture on it. The pictures have no text.

import { PAPER, cut, disc, strip, crayon } from './paper.js';
import { pen, put, dot, starPath, fruitAt, boat, STORK_STAND, DRUM, DRUM_LEGS, BASKET, ENGINE, CAU, kitePaper, bird } from './paper-art.js';
import { childFigure, childHead } from './puppet.js';
import { BODY_ART, BOW_ART } from './band-art.js';

const FLAT = { flat: true };
const c = cut;
/** A round stone or bead. */
const bead = (x, y, r, fill) => disc(x, y, r, fill, { step: 4 });
/** The content of an <svg> string, at a place and with a size. */
const inside = (svg, x, y, k, turn) => put(svg.replace(/^<svg[^>]*>|<\/svg>$/g, ''), x, y, k, turn);
const child = (pose, look, x, y, k) => put(childFigure(pose, look), x - 60 * k, y - 100 * k, k);
const fist = (x, y, k, flip = 1) => `<g transform="translate(${x} ${y}) scale(${k * flip} ${k})">${c('M-24 0 C-24 -18 -12 -26 4 -26 C18 -26 25 -14 24 2 C23 18 12 26 -2 26 C-16 26 -24 16 -24 0 Z', 'skin')}${crayon('M-12 -12 q7 -6 13 0 M3 -12 q7 -6 12 1 M-14 6 q6 5 13 1', 'tan', 3)}</g>`;
const sheet = (x, y, w, h, fill, turn = 0) => put(c(`M${-w / 2} ${-h / 2} H${w / 2} V${h / 2} H${-w / 2} Z`, fill), x, y, 1, turn);
const magnifier = (x, y, r) => `${strip(`M${x + r * 0.75} ${y + r * 0.75} L${x + r * 1.6} ${y + r * 1.6}`, 'brown', r * 0.42)}<path d="M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0" fill="${PAPER.white}" fill-opacity="0.35"/>${strip(`M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`, 'ink', r * 0.3)}`;
const note = (x, y, k, fill) => put(`${strip('M5 0 V-26 Q14 -24 17 -14', fill, 4.4)}${disc(0, 2, 6.4, fill, { ry: 5 })}`, x, y, k);

// Each picture: the color of its paper, and the drawing in a box of 72 x 72.
export const ART = {
  coloring: ['yellow', `${c('M10 38 C8 14 26 5 44 9 C62 13 66 31 58 39 C52 45 46 39 42 45 C38 53 44 59 34 61 C20 63 12 53 10 38 Z', 'wood')}${bead(24, 27, 5, 'red')}${bead(39, 20, 5, 'white')}${bead(52, 28, 4.6, 'sea')}${bead(23, 43, 5, 'green')}${c('M65 4 L72 9 L52 50 L44 56 L45 46 Z', 'purple')}${crayon('M42 64 q6 -6 12 0 t12 -2', 'red', 4)}`],
  numbers: ['mist', `${strip('M18 14 C26 5 43 8 40 21 C38 28 32 30 27 31 C40 31 45 42 38 50 C32 57 20 55 15 47', 'red', 8.5)}${bead(57, 14, 7, 'yellow')}${bead(60, 35, 7, 'sea')}${bead(56, 56, 7, 'green')}`],
  share: ['blue', `${childHead({ x: 19, y: 22, r: 14, look: 'na' })}${childHead({ x: 55, y: 22, r: 14 })}${disc(19, 56, 17, 'white', { ry: 8 })}${disc(54, 56, 17, 'white', { ry: 8 })}${[13, 24, 48, 59].map((x) => bead(x, 52, 5.4, 'orange')).join('')}`],
  patterns: ['leaf', `${crayon('M2 40 Q36 50 70 40', 'brown', 3)}${bead(9, 41, 8.4, 'red')}${bead(27, 44.5, 8.4, 'yellow')}${bead(46, 44.5, 8.4, 'red')}${pen('M56 40.5 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0', 2.8)}${crayon('M12 18 q12 -8 24 0 t24 0', 'green', 4)}`],
  shapes: ['pink', `${c('M36 4 L70 33 H2 Z', 'red')}${c('M11 33 H61 V66 H11 Z', 'yellow')}${c('M28 66 V48 C28 38 44 38 44 48 V66 Z', 'sea')}${bead(63, 11, 7, 'orange')}${crayon('M26 24 L36 13 L46 24', 'pink', 3)}`],
  sorting: ['yellow', `${bead(18, 26, 9, 'red')}${c('M44 16 H62 V34 H44 Z', 'sea')}${c('M4 40 H33 L29 64 H8 Z', 'red')}${c('M39 40 H68 L64 64 H43 Z', 'sea')}${crayon('M10 48 H27 M11 56 H26', 'pink', 3)}${crayon('M45 48 H62 M46 56 H61', 'mist', 3)}`],
  letters: ['blue', `${c('M6 64 L23 14 L36 14 L53 64 L41 64 L37 51 L22 51 L18 64 Z M25.5 41 L33.5 41 L29.5 27 Z', 'red')}${strip('M46 10 Q56 21 66 10', 'ink', 5)}${bead(61, 55, 7, 'yellow')}`],
  tones: ['orange', `${strip('M14 40 L30 16', 'white', 7.5)}${strip('M42 16 L58 40', 'white', 7.5)}${strip('M12 58 q7 -9 14 -2 t14 -3', 'ink', 6)}${bead(56, 57, 5.6, 'yellow')}`],
  trace: ['mist', `${sheet(36, 36, 60, 58, 'white', -3)}${crayon('M20 58 L36 16 L52 58', 'pale', 8)}${crayon('M20 58 L36 16 L41 30', 'red', 7)}${put(`${c('M0 0 L10 -5 L36 26 L27 33 Z', 'yellow')}${c('M0 0 L10 -5 L13 -1 L4 6 Z', 'skin')}${dot(1.6, 0.4, 2)}`, 42, 31)}`],
  dots: ['leaf', (() => {
    const p = starPath(36, 38, 32).slice(1, -1).split('L');
    return `<path d="M${p.slice(6).join('L')}L${p[0]}" fill="none" stroke="${PAPER.white}" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>${crayon(`M${p.slice(0, 7).join('L')}`, 'ink', 4)}${p.map((q, i) => bead(...q.split(' ').map(Number), 4.6, i < 7 ? 'red' : 'white')).join('')}`;
  })()],
  memory: ['orange', `${sheet(24, 38, 34, 46, 'sea', -9)}${crayon('M12 30 L34 26 M13 38 L36 34 M15 46 L37 42 M16 54 L38 50', 'blue', 3)}${sheet(48, 38, 34, 46, 'white', 7)}${c(starPath(48, 38, 13), 'yellow', FLAT)}`],
  where: ['pink', `${disc(36, 24, 17, 'stone', { ry: 15 })}${dot(30, 22, 2.4)}${dot(42, 22, 2.4)}${pen('M33 28 Q36 31 39 28', 2.2)}${c('M8 34 H64 L58 64 H14 Z', 'wood')}${c('M8 34 L-1 25 L10 21 L18 34 Z M64 34 L73 25 L62 21 L54 34 Z', 'straw')}${crayon('M18 48 H54', 'straw', 4)}`],
  spot: ['mist', `${sheet(19, 36, 32, 48, 'white', -3)}${sheet(53, 36, 32, 48, 'white', 3)}${c('M6 48 Q18 40 34 47 L33 58 H7 Z', 'leaf', FLAT)}${c('M39 47 Q52 40 67 48 L66 59 H40 Z', 'leaf', FLAT)}${bead(12, 22, 4.4, 'yellow')}${bead(46, 22, 4.4, 'yellow')}${c('M18 46 L24 32 L30 46 Z', 'red', FLAT)}${c('M52 46 L58 32 L64 46 Z', 'sea', FLAT)}${crayon('M45 39 a13 12 0 1 0 26 0 a13 12 0 1 0 -26 0', 'red', 4)}`],
  seek: ['yellow', `${bead(14, 56, 8, 'red')}${c('M58 10 L70 30 H47 Z', 'green')}${c('M8 8 H22 V22 H8 Z', 'sea')}${magnifier(36, 32, 17)}${c(starPath(36, 33, 11), 'orange')}`],
  feelings: ['leaf', `${childHead({ x: 24, y: 26, r: 18, look: 'mi', mood: 'open' })}${childHead({ x: 50, y: 50, r: 16, look: 'ti', mood: 'sad' })}${c('M37 53 C34 58 35 61 37 61 C40 61 41 58 37 53 Z', 'blue', FLAT)}`],
  lessons: ['purple', `${c('M4 26 H68 V66 H4 Z', 'white')}${['red', 'orange', 'yellow', 'green', 'sea'].map((x, i) => `${c(`M${6 + i * 12.4} 52 h10.5 v11 h-10.5 Z`, x, { ...FLAT, rough: 0.4 })}`).join('')}${pen('M17 27 V65 M29.5 27 V65 M42 27 V65 M54.5 27 V65', 1.8)}${[13, 25.5, 50.5].map((x) => c(`M${x} 26 h8 v20 h-8 Z`, 'ink', FLAT)).join('')}${note(20, 17, 0.62, 'yellow')}${note(48, 18, 0.72, 'pink')}`],
  body: ['blue', child('head', 'ti', 36, 37, 0.37)],
  bubbles: ['pink', `${[[24, 24, 19], [56, 14, 9], [59, 38, 11]].map(([x, y, r]) => `${disc(x, y, r, 'white', { more: 'fill-opacity="0.6"' })}${crayon(`M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`, 'sea', 2.8)}${crayon(`M${x - r * 0.55} ${y - r * 0.1} q0 ${-r * 0.5} ${r * 0.5} ${-r * 0.5}`, 'white', 3)}`).join('')}${put(c('M18 60 V46 L7 32 C4 26 11 22 16 28 L22 35 V13 C22 5 31 5 31 13 V34 C36 30 58 32 57 44 C56 54 52 58 48 62 Z', 'skin'), 12, 36, 0.62)}`],
  freeze: ['straw', `${c('M14 62 H58 V72 H14 Z', 'pale')}${c('M20 55 H52 V63 H20 Z', 'stone')}${child('leg', 'na', 37, 28, 0.31)}${note(62, 20, 0.6, 'sea')}${crayon('M54 24 L70 4', 'red', 4)}`],
  stork: ['leaf', `${c('M-4 58 Q36 50 76 58 V74 H-4 Z', 'blue')}${inside(STORK_STAND, 4, 4, 0.64)}${put(crayon('M0 0 l-5 -14 M4 0 l1 -18 M8 0 l6 -13', 'green', 3.6), 58, 62)}`],
  rope: ['mist', `${crayon('M4 36 Q0 74 36 73 Q72 74 68 36', 'sea', 4.6)}${child('jump', 'na', 36, 41, 0.34)}${c('M0 26 H8 V42 H0 Z M64 26 H72 V42 H64 Z', 'red')}`],
  train: ['mist', `${crayon('M-2 58 H74', 'brown', 4)}${inside(ENGINE, 2, 10, 0.69)}${disc(14, 6, 5, 'white')}${disc(27, -1, 6.5, 'white')}`],
  drum: ['pink', `${inside(DRUM.replace(DRUM_LEGS, ''), 5, 10, 0.62)}${strip('M40 32 L66 4 M30 32 L52 -2', 'brown', 5.4)}`],
  fruit: ['leaf', `${fruitAt('mango', 3, -4, 0.52, -8)}${fruitAt('chomchom', 37, 1, 0.5, 8)}<g style="--color:${PAPER.red}">${inside(BASKET, 2, 34, 0.57)}</g>`],
  kite: ['blue', put(kitePaper(), 4, -2, 0.53, 6)],
  cau: ['orange', inside(CAU, 7, -2, 0.62)],
  band: ['blue', `${childHead({ x: 38, y: 16, r: 17, look: 'na', mood: 'open' })}${inside(BODY_ART.violin, 46, 45, 0.42, 158)}${inside(BOW_ART.violin, 66, 62, 0.34, -128)}${note(56, 14, 0.7, 'red')}`],
  oanquan: ['leaf', `${c('M18 16 H54 C76 16 76 56 54 56 H18 C-4 56 -4 16 18 16 Z', 'wood')}${crayon('M18 18 V54 M36 18 V54 M54 18 V54 M18 36 H54', 'brown', 3)}${bead(8, 36, 5.4, 'stone')}${bead(64, 36, 5.4, 'stone')}${[[27, 27], [45, 27], [24, 46], [31, 45], [45, 46]].map(([x, y]) => bead(x, y, 3, 'white')).join('')}`],
  taptamvong: ['mist', `${fist(19, 44, 0.74)}${fist(53, 44, 0.74, -1)}${c('M25 14 L10 4 L14 14 L10 25 Z M47 14 L62 4 L58 14 L62 25 Z', 'orange')}${disc(36, 14, 12.5, 'red')}${crayon('M29 7 q7 7 0 14 M37 4 q7 10 0 20', 'white', 3)}`],
  oantuti: ['yellow', `${disc(18, 52, 17, 'stone', { ry: 14 })}${crayon('M9 50 q6 -7 13 -4', 'pale', 3.4)}${sheet(53, 50, 32, 34, 'white', 8)}${crayon('M42 44 L62 47 M41 52 L61 55 M40 60 L55 62', 'pale', 3)}${strip('M26 2 L46 24 M46 2 L26 24', 'purple', 5.4)}${strip('M18.5 30 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M43.5 30 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0', 'red', 4)}`],
  choichuyen: ['blue', `${strip('M4 58 L40 46 M12 66 L58 56 M32 64 L68 46 M22 50 L54 66', 'straw', 5.4)}${bead(36, 17, 13, 'red')}${crayon('M28 14 q8 -8 16 0', 'pink', 3)}${pen('M36 34 v7 M22 28 l-4 5 M50 28 l4 5', 3)}`],
  chichi: ['blue', `${put(c('M-20 42 V-4 C-20 -14 -9 -14 -9 -4 V8 V-14 C-9 -25 3 -25 3 -14 V8 V-12 C3 -22 14 -22 14 -12 V10 V-2 C14 -11 25 -11 25 -2 V24 C25 40 14 44 8 44 Z M-20 14 C-30 10 -36 20 -28 28 L-14 40 Z', 'skin'), 28, 24, 0.94)}${crayon('M20 52 q10 -10 20 -4', 'tan', 3)}${put(`${c('M-13 -34 H13 V-14 H-13 Z', 'red')}${c('M-9 -18 H9 V-6 C9 -1 5 1 4 1 V16 C4 22 -4 22 -4 16 V1 C-7 1 -9 -2 -9 -6 Z', 'tan')}`, 50, 34, 1, 38)}`],
  nuna: ['leaf', `${c('M8 30 H64 L74 72 H-2 Z', 'orange')}${crayon('M8 42 H65 M5 54 H68 M2 66 H71', 'yellow', 3)}${child('lap', 'na', 20, 37, 0.33)}${child('lap', 'mi', 52, 37, 0.33)}`],
  loco: ['mist', `${c('M24 50 H48 V72 H24 Z', 'white')}${c('M24 28 H48 V50 H24 Z', 'yellow')}${c('M12 6 H36 V28 H12 Z', 'pink')}${c('M36 6 H60 V28 H36 Z', 'white')}${crayon('M33 57 q4 -3 4 1 V66', 'ink', 3.4)}${disc(36, 39, 6, 'stone', { ry: 5 })}${pen('M58 62 q8 -4 6 -14 M64 48 l-5 4 M64 48 l4 5', 3)}`],
  bitmat: ['purple', `${childHead({ x: 34, y: 38, r: 27, look: 'ti', mood: 'open' })}${c('M6 34 L62 33 V45 L6 46 Z', 'red')}${c('M60 34 L74 26 L71 38 L75 48 L61 44 Z', 'red')}${crayon('M14 40 H52', 'pink', 3)}`],
  rongran: ['yellow', `${[[62, 32, 'red', 'ti'], [44, 40, 'green', 'na'], [26, 34, 'purple', 'mi'], [9, 41, 'sea', 'ti']].map(([x, y, fill, look]) => `${c(`M${x - 9} ${y + 6} H${x + 9} V${y + 25} H${x - 9} Z`, fill)}${childHead({ x, y, r: 10.5, look })}`).join('')}${crayon('M4 16 q9 -10 18 0 t18 0 t18 -2', 'orange', 5)}`],
  go: ['wood', `${c('M4 4 H68 V68 H4 Z', 'straw')}${pen('M18 8 V64 M36 8 V64 M54 8 V64 M8 18 H64 M8 36 H64 M8 54 H64', 2)}${bead(36, 36, 8, 'white')}${bead(18, 36, 8, 'ink')}${bead(36, 18, 8, 'ink')}${bead(36, 54, 8, 'ink')}${pen('M46.5 36 a7.5 7.5 0 1 0 15 0 a7.5 7.5 0 1 0 -15 0', 2.6)}`],
  chess: ['blue', `${[0, 1, 2, 3].map((i) => c(`M${i * 18} 56 h18 v14 h-18 Z`, i % 2 ? 'brown' : 'straw')).join('')}${c('M8 56 L12 26 H8 V10 H14 V16 H18 V10 H25 V16 H29 V10 H35 V26 H31 L35 56 Z', 'white')}${crayon('M13 48 H30 M14 33 H29', 'pale', 3)}${c('M40 56 C40 42 44 36 50 31 C44 34 38 34 36 29 L46 17 L47 8 L54 14 C68 18 70 36 64 56 Z', 'ink')}${dot(50, 22, 2, 'white')}`],
  cards: ['pink', `${sheet(18, 40, 30, 44, 'white', -14)}${sheet(54, 40, 30, 44, 'white', 14)}${sheet(36, 34, 32, 48, 'white')}${fruitAt('mango', 22, 21, 0.44)}${crayon('M7 34 l12 -3 M10 44 l12 -3', 'green', 4)}${crayon('M55 31 l12 3 M52 41 l12 3', 'red', 4)}`],
  fish: ['yellow', `${c('M-2 56 Q8 48 18 56 T38 56 T58 56 T76 56 V74 H-2 Z', 'sea')}${strip('M66 -2 L44 24', 'brown', 4.6)}${pen('M44 24 V32', 2)}${sheet(38, 44, 28, 34, 'white', -8)}${put(`${c('M-10 0 C-5 -8 5 -8 10 0 C5 8 -5 8 -10 0 Z', 'orange', FLAT)}${c('M8 0 L16 -6 V6 Z', 'orange', FLAT)}${dot(-4.6, -1, 1.5)}`, 36, 44, 0.9, -8)}`],
  market: ['blue', `${c('M-4 58 q9 -7 18 0 t18 0 t18 0 t18 0 t12 0 V74 H-4 Z', 'sea')}${put(boat('mango'), 0, 5, 0.45)}`],
  music: ['red', `${c('M8 20 C10 4 30 4 34 18 C36 26 44 26 50 24 L56 30 C52 40 56 48 50 58 C42 70 18 68 12 52 C8 42 4 34 8 20 Z', 'wood')}${bead(32, 44, 7.5, 'ink')}${strip('M46 28 L68 4', 'brown', 7)}${pen('M26 50 L64 8 M31 54 L68 12', 1.6, 'white')}`],
  festival: ['sea', `${strip('M36 -4 V8', 'brown', 3)}${c(starPath(36, 32, 27), 'red')}${c(starPath(36, 32, 14), 'yellow', FLAT)}${strip('M24 54 L20 70 M48 54 L52 70 M36 48 V66', 'yellow', 4)}`],
  build: ['mist', `${c('M-4 58 Q20 48 40 54 T76 52 V74 H-4 Z', 'leaf')}${c('M16 32 H56 V62 H16 Z', 'red')}${crayon('M18 42 H54 M18 52 H54 M30 33 V41 M44 43 V51 M26 43 V51', 'pink', 2.2)}${c('M8 35 L36 8 L64 35 Z', 'green')}${crayon('M22 30 L36 15 L50 30', 'leaf', 3.4)}${c('M30 62 V44 H42 V62 Z', 'brown')}${c('M50 56 H70 V70 H50 Z', 'wood')}${crayon('M54 61 H66 M54 66 H66', 'brown', 2.4)}`],
  farm: ['blue', `${bead(58, 13, 10, 'yellow')}${c('M-4 50 Q18 42 38 47 T76 44 V74 H-4 Z', 'brown')}${crayon('M4 60 q8 -5 16 0 M28 66 q8 -5 16 0 M50 58 q8 -5 16 0', 'wood', 3)}${[14, 36, 58].map((x, i) => `${strip(`M${x} 52 Q${x - 2} 40 ${x} 30`, 'green', 4)}${put(c('M0 0 C3 -11 13 -15 23 -13 C21 -3 12 5 0 0 Z', i % 2 ? 'leaf' : 'green'), x, 33, 0.72, -8)}${put(c('M0 0 C3 -11 13 -15 23 -13 C21 -3 12 5 0 0 Z', i % 2 ? 'green' : 'leaf'), x, 38, 0.72, -122)}`).join('')}${bead(36, 27, 7, 'red')}${bead(14, 27, 6, 'orange')}`],
  flock: ['mist', `${c('M-4 50 Q18 36 38 46 Q56 54 76 40 V74 H-4 Z', 'leaf')}${c('M22 74 Q30 54 44 47 L52 49 Q42 60 42 74 Z', 'straw')}${bird(36, 8, 0.66)}${bird(20, 20, 0.56)}${bird(53, 19, 0.56)}${bird(6, 33, 0.48)}${bird(67, 32, 0.48)}`],
  smash: ['straw', `${c('M8 70 V42 L18 26 L36 32 L52 28 L56 70 Z', 'stone')}${crayon('M20 46 l8 6 l-4 8 M38 40 l-4 10 l8 6', 'ink', 3.4)}${strip('M34 6 L56 30', 'brown', 6)}${put(c('M-14 -9 H14 V9 H-14 Z', 'red'), 54, 8, 1, 45)}${bead(64, 60, 4, 'pale')}${bead(66, 46, 3, 'pale')}`],
};

const wobble = (seed, k) => (Math.abs(Math.sin(seed * 7.3 + k * 3.1) * 43758.5) % 1) * 7 - 3.5;
/** The outline of a button: a square with round corners that somebody cut by hand. */
export function tilePath(seed) {
  const j = (k) => wobble(seed, k).toFixed(1);
  return `M22 ${4 + +j(1)} L98 ${4 + +j(2)} Q116 ${4 + +j(2)} ${116 + +j(3)} 22 L${116 + +j(4)} 98 Q${116 + +j(4)} 116 98 ${116 + +j(5)} L22 ${116 + +j(6)} Q4 ${116 + +j(6)} ${4 + +j(7)} 98 L${4 + +j(8)} 22 Q${4 + +j(8)} 4 22 ${4 + +j(1)} Z`;
}

const button = ([paper, art], seed) => {
  const d = tilePath(seed);
  return `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">${cut(d, paper, { step: 9, high: 1.7 })}
    <g transform="translate(17.5 17.5) scale(1.18)">${art}</g><path d="${d}" fill="url(#paper-grain) none"/></svg>`;
};

const NAMES = Object.keys(ART);
/** The picture of the button of a game. */
export const gameIcon = (id) => button(ART[id], NAMES.indexOf(id) + 1);

// Apps in their own folder (see APPS in tools/site.js). The home screen opens the folder, and
// ?home=../ gives the app a Home button that comes back here. ?lang= gives the language of Coi Nè.
export const APP_LINKS = { flock: 'flock-ahead/', smash: 'smashterpiece/' };

export const LEARNING_GAMES = ['coloring', 'numbers', 'share', 'patterns', 'shapes', 'sorting', 'letters', 'tones', 'trace', 'dots', 'memory', 'where', 'spot', 'seek', 'feelings', 'lessons'];
export const FOLK_GAMES = ['oanquan', 'taptamvong', 'oantuti', 'choichuyen', 'chichi', 'nuna', 'loco', 'bitmat', 'rongran'];
export const EXPLORE_GAMES = ['market', 'music', 'festival'];
export const EXPLORE_APPS = ['flock', 'smash'];
export const THINKING_GAMES = ['go', 'chess', 'cards', 'fish'];
// Games with the whole body, in front of the camera (Trò chơi vận động).
export const MOVE_GAMES = ['body', 'bubbles', 'freeze', 'stork', 'rope', 'train', 'drum', 'fruit', 'kite', 'cau', 'band'];
// Games that build the village of the child. The houses and the farm stay from day to day (see js/logic/village.js).
export const VILLAGE_GAMES = ['build', 'farm'];
export const ALL_GAMES = [...VILLAGE_GAMES, ...LEARNING_GAMES, ...MOVE_GAMES, ...FOLK_GAMES, ...THINKING_GAMES, ...EXPLORE_GAMES];
