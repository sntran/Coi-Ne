// Pictures of Vietnam and of the festivals, in cut paper and crayon, in a box of 64 x 64. The rules of
// the style are in js/core/paper.js. The tool tools/paper-pictures.mjs makes the picture files.

import { cut, disc, strip, crayon } from '../../js/core/paper.js';
import { put, pen, starPath, kitePaper, fruitAt, bambooTree, paperArt } from '../../js/core/paper-art.js';

const FLAT = { flat: true };
const f = (d, fill) => cut(d, fill, { flat: true, rough: 0.4 });
const plate = (y, rx = 30) => `${disc(32, y, rx, 'pale', { ry: rx * 0.22 })}${disc(32, y - 0.8, rx * 0.8, 'mist', { ...FLAT, ry: rx * 0.13 })}`;
/** A yellow flower of the mai tree: five petals and a red middle. */
const mai = (x, y, k = 1, turn = 0) => put(`${[0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a})">${cut('M0 0 C-6 -3 -7 -11 0 -12 C7 -11 6 -3 0 0 Z', 'yellow', { rough: 0.3 })}</g>`).join('')}${crayon('M0 -1 V-6 M1 0 L6 -2 M1 1 L4 5 M-1 1 L-4 5 M-1 0 L-6 -2', 'orange', 1.6, 0.2)}${disc(0, 0, 2.2, 'red', { ...FLAT, rough: 0.2 })}`, x, y, k, turn);
const petal = (turn, fill, k = 1) => `<g transform="translate(32 48) rotate(${turn}) scale(${k})">${cut('M0 0 C-12 -10 -10 -28 0 -38 C10 -28 12 -10 0 0 Z', fill)}${crayon('M0 -8 V-24', fill === 'pink' ? 'red' : 'pink', 1.8, 0.4)}</g>`;
const LOTUS = `${cut('M4 50 C12 42 52 42 60 50 C54 60 10 60 4 50 Z', 'green')}${crayon('M12 51 q20 6 40 0', 'leaf', 2.4)}${petal(-66, 'pink')}${petal(66, 'pink')}${petal(-34, 'red')}${petal(34, 'red')}${petal(0, 'pink', 1.08)}`;
const wheel = (x, y, r) => `${disc(x, y, r, 'ink')}${disc(x, y, r - 3, 'pale', FLAT)}${crayon(`M${x - r + 4} ${y} H${x + r - 4} M${x} ${y - r + 4} V${y + r - 4}`, 'white', 1.5, 0.2)}${disc(x, y, 2, 'ink', FLAT)}`;
const banhChung = `${plate(53)}${cut('M12 12 H52 V52 H12 Z', 'green')}${crayon('M17 21 L25 16 M17 28 L25 22 M39 17 L47 22 M39 23 L47 29 M17 42 L25 47 M17 36 L25 41 M39 47 L47 41 M39 41 L47 36', 'leaf', 2.2)}${cut('M29 9.6 H35 V54 H29 Z M9.6 29 H54.4 V35 H9.6 Z', 'straw')}${disc(32, 32, 4.4, 'red')}`;
const star = `${strip('M32 34 L32 63', 'wood', 3)}${cut(starPath(32, 27, 27, 0.5), 'red')}${cut(starPath(32, 27, 15, 0.5), 'yellow', FLAT)}${crayon('M32 5 V15 M54 21 L45 24 M45.6 46 L40 38 M18.4 46 L24 38 M10 21 L19 24', 'yellow', 1.8, 0.2)}${disc(32, 27, 3.2, 'red', FLAT)}${crayon('M12 43 l-3 9 M14 44 l0 9 M52 43 l3 9 M50 44 l0 9', 'orange', 2)}`;

export const THINGS = {
  // The dress hangs on a hanger, over white trousers.
  aodai: `${pen('M32 10 V6 Q32 2 36 3', 2.2)}${cut('M22 34 H42 L46 62 H35 L32 46 L29 62 H18 Z', 'mist')}${crayon('M23 58 l2 -14 M41 58 l-2 -14', 'pale', 1.8)}
    ${cut('M27 10 H37 L43 14 L57 41 L49 45 L42 30 L41 34 L45 56 H19 L23 34 L22 30 L15 45 L7 41 L21 14 Z', 'pink')}${cut('M28 8 H36 V14 H28 Z', 'yellow', FLAT)}${crayon('M36 14 L41 22 L41 32', 'red', 1.8)}
    ${mai(30, 30, 0.62)}${mai(37, 43, 0.56, 30)}${mai(26, 48, 0.5, 12)}`,
  banhchung: banhChung,
  banhtet: `${plate(48)}${cut('M8 20 H50 V46 H8 C3 40 3 26 8 20 Z', 'green')}${crayon('M12 26 H46 M12 33 H46 M12 40 H46', 'leaf', 2)}${cut('M15 18.6 H20 V47.4 H15 Z M27 18.6 H32 V47.4 H27 Z M39 18.6 H44 V47.4 H39 Z', 'straw')}
    ${disc(51, 33, 9.4, 'green', { ry: 14 })}${disc(51, 33, 6.8, 'white', { ...FLAT, ry: 11 })}${disc(51, 33, 3, 'yellow', { ...FLAT, ry: 5 })}`,
  // Noodles with beef and leaves, and hot steam.
  batpho: `${strip('M37 22 L54 1 M42 23 L60 5', 'brown', 2.6)}${crayon('M20 12 q-4 -4 0 -8 M29 11 q-4 -4 0 -8', 'pale', 2.4)}${disc(32, 27, 27, 'straw', { ry: 9 })}${crayon('M12 25 q8 5 16 0 M34 22 q8 5 16 1', 'white', 2.4)}
    ${f('M14 24 C18 17 28 18 30 23 C26 28 18 29 14 24 Z M34 26 C38 19 48 20 50 25 C46 30 38 31 34 26 Z', 'brown')}${f('M27 21 C27 16 33 14 36 16 C35 21 31 23 27 21 Z M22 30 C24 26 30 26 32 29 C29 33 25 33 22 30 Z', 'green')}
    ${cut('M22 52 H42 V60 H22 Z', 'sea')}${cut('M4 27 C5 45 16 56 32 56 C48 56 59 45 60 27 C50 34 14 34 4 27 Z', 'blue')}${crayon('M9 38 q8 6 23 6 q15 0 23 -6', 'white', 3)}${crayon('M14 45 q7 5 18 5 q11 0 18 -5', 'white', 2)}`,
  caidieu: put(kitePaper('red', 'yellow', 'sea'), 6, 0, 0.43),
  caytre: bambooTree(32, 64, 0.34),
  // The buffalo stands in the grass.
  contrau: `${strip('M56 30 Q62 34 60 46', 'stone', 3)}${cut('M20 38 H29 V58 H21 Z M31 40 H38 V58 H31 Z M43 40 H50 V58 H43 Z M50 36 H58 V58 H51 Z', 'stone')}${cut('M18 32 C18 22 30 20 40 21 C52 21 60 26 60 36 C60 46 52 49 40 49 C28 49 18 44 18 32 Z', 'pale')}${crayon('M44 28 q8 2 11 8 M40 34 q7 2 9 7', 'stone', 2.4)}
    ${cut('M9 22 C1 18 -1 9 4 3 C6 10 10 14 16 17 Z M23 17 C29 14 33 10 34 3 C39 9 37 18 29 22 Z', 'straw')}${cut('M8 24 C8 17 13 14 19 14 C25 14 30 17 30 24 C30 32 27 41 19 41 C11 41 8 32 8 24 Z', 'stone')}${cut('M8 35 C10 31 28 31 30 35 C30 42 25 45 19 45 C13 45 8 42 8 35 Z', 'pale', FLAT)}${disc(15, 37, 1.5, 'ink', FLAT)}${disc(23, 37, 1.5, 'ink', FLAT)}${pen('M15 41.4 Q19 43.4 23 41.4', 1.8)}${disc(14, 25, 2, 'ink', FLAT)}${disc(24, 25, 2, 'ink', FLAT)}
    ${cut('M0 58 C10 53 20 56 32 54 C44 53 54 56 64 57 V64 H0 Z', 'leaf')}${crayon('M8 62 l-2 -6 M11 62 l2 -6 M50 63 l-2 -6 M53 63 l2 -6', 'green', 2)}`,
  denongsao: star,
  hoasen: LOTUS,
  // The hat is of leaves: thin rings go around it. The ribbon goes under the chin.
  nonla: `${strip('M14 42 C20 62 44 62 50 42', 'red', 4.4)}${cut('M32 5 C35 8 52 30 62 42 C46 50 18 50 2 42 C12 30 29 8 32 5 Z', 'straw')}${crayon('M25 15 q7 3 14 0 M19 23 q13 5 26 0 M13 31 q19 7 38 0 M7 39 q25 9 50 0', 'wood', 1.9, 0.3)}`,
  xichlo: `${strip('M34 44 L46 47 L51 30 M46 47 L40 28 M37 27 H45 M51 30 L53 47', 'ink', 2.8)}${cut('M43 24 C48 20 55 21 57 25 L55 29 H45 Z', 'brown')}${wheel(51, 50, 10.4)}
    ${cut('M9 8 C22 2 34 8 35 26 L31 34 L12 29 Z', 'yellow')}${crayon('M31 32 L13 10 M31 32 L22 6 M31 32 L31 10', 'orange', 2.2, 0.3)}${cut('M5 30 H33 C35 36 35 41 33 47 H10 C6 42 4 36 5 30 Z', 'red')}${crayon('M10 36 q10 3 20 0', 'yellow', 2.4)}${cut('M1 46 H16 V50 H1 Z', 'stone')}${wheel(19, 51, 9)}`,
  // The moon with the banyan tree, and Cuội under it.
  caydachucuoi: `${disc(32, 32, 29, 'straw', { step: 7 })}${f('M7 47 C20 42 44 42 57 47 C50 58 40 61 32 61 C24 61 14 58 7 47 Z', 'leaf')}${cut('M37 46 L38 28 H45 L47 47 Z', 'brown')}${cut('M22 28 C20 19 28 16 31 17 C33 9 46 8 49 16 C57 17 58 28 52 31 C44 36 27 36 22 28 Z', 'green')}${crayon('M29 24 q3 -4 6 0 M39 18 q3 -4 6 0 M43 27 q3 -4 6 0', 'leaf', 2)}
    ${crayon('M40 33 v7 M44 33 v5', 'wood', 1.8)}${cut('M16 49 C16 40 28 40 28 49 Z', 'sea')}${disc(22, 37, 5.4, 'skin')}${f('M16.4 37 C15.6 29.6 28.4 29.6 27.6 37 C25 34 19 34 16.4 37 Z', 'ink')}`,
  dudu: paperArt('dudu'),
  // A branch with flowers, and a red envelope for good luck.
  hoamai: `${strip('M4 62 C14 48 26 40 36 28 L52 10', 'brown', 4.6)}${strip('M24 42 L42 42 M36 28 L30 16', 'brown', 3)}${strip('M46 17 V31', 'straw', 1.6, FLAT)}${cut('M40 31 H52 V48 H40 Z', 'red')}${disc(46, 39, 2.6, 'yellow', FLAT)}
    ${cut('M14 50 C12 43 16 37 21 36 C23 42 20 48 14 50 Z M45 22 C50 18 58 19 61 23 C56 27 49 27 45 22 Z', 'leaf')}${mai(24, 44, 0.95)}${mai(30, 17, 0.9, 20)}${mai(52, 11, 0.86, 40)}${mai(40, 27, 0.7, 10)}`,
  longdencachep: `${strip('M14 4 H46', 'wood', 3)}${strip('M30 4 V14', 'straw', 1.8, FLAT)}${cut('M20 18 C22 9 36 9 40 17 Z M22 46 C26 54 36 53 38 45 Z', 'yellow')}${cut('M44 32 L62 19 L58 32 L62 46 Z', 'yellow')}${cut('M4 33 C9 17 36 9 49 32 C36 54 9 50 4 33 Z', 'red')}${f('M4 33 C7 25 13 20 20 18 C24 28 24 38 20 47 C12 45 6 40 4 33 Z', 'orange')}
    ${crayon('M27 22 q5 5 0 10 q5 5 0 10 M35 21 q5 5 0 11 q5 5 0 10', 'yellow', 2.2, 0.3)}${disc(13, 30, 2.3, 'ink', FLAT)}${crayon('M48 24 L57 23 M50 32 H58 M48 40 L57 42', 'orange', 1.8)}${strip('M30 50 V56', 'straw', 1.8, FLAT)}${crayon('M27 57 v6 M30 57 v7 M33 57 v6', 'orange', 2)}`,
  // Mãng cầu, sung, dừa, đu đủ, xoài: the five fruits of the South.
  mamnguqua: `${cut('M22 52 H42 V61 H22 Z', 'brown')}${cut('M3 25 C5 19 16 19 19 27 C14 32 6 31 3 25 Z M45 26 C48 19 58 19 61 24 C58 31 50 32 45 26 Z', 'green')}${fruitAt('coconut', 34, 24, 0.44)}${fruitAt('mangcau', 18, 1, 0.46)}
    ${[[10, 30], [16, 27], [15, 34]].map(([x, y], i) => `${disc(x, y, 4, i === 1 ? 'leaf' : 'red', { rough: 0.3 })}`).join('')}${put(cut('M32 2 C42 4 42 16 48 26 C58 42 56 62 32 63 C8 62 6 42 16 26 C22 16 22 4 32 2 Z', 'orange'), 5, 26, 0.38)}${put(crayon('M42 28 L48 40 L44 52', 'yellow', 5), 5, 26, 0.38)}${fruitAt('mango', 22, 23, 0.46)}
    ${cut('M2 46 H62 C58 56 46 58 32 58 C18 58 6 56 2 46 Z', 'red')}${crayon('M9 51 q23 6 46 0', 'yellow', 2.6)}`,
  sung: `${strip('M32 3 V30 M32 14 L16 26 M32 14 L48 26', 'brown', 3.4)}${cut('M32 8 C24 -2 12 2 8 7 C15 14 25 14 32 8 Z M32 8 C40 -2 52 2 56 7 C49 14 39 14 32 8 Z', 'green')}${crayon('M12 7 q9 2 18 1 M52 7 q-9 2 -18 1', 'leaf', 1.8)}
    ${[[15, 33, 'leaf'], [49, 33, 'leaf'], [23, 48, 'red'], [41, 49, 'leaf'], [32, 36, 'orange']].map(([x, y, fill]) => `${disc(x, y, 9.4, fill)}${crayon(`M${x + 3} ${y - 5} q3 4 1 8`, fill === 'leaf' ? 'green' : 'yellow', 1.8)}${disc(x - 1, y + 5.4, 1.5, 'brown', FLAT)}`).join('')}`,
  lixi: `<g transform="rotate(12 32 32)">${cut('M14 4 H50 V60 H14 Z', 'red')}${f('M14 4 H50 L32 21 Z', 'brown')}${disc(32, 37, 10, 'yellow')}${f('M28.4 33.4 H35.6 V40.6 H28.4 Z', 'red')}${crayon('M25.4 33 a8 8 0 0 0 0 8 M38.6 33 a8 8 0 0 1 0 8', 'orange', 1.8, 0.2)}${crayon('M19 53 H45', 'yellow', 2.4)}</g>`,
  heart: `${cut('M32 59 C10 42 3 32 4 21 C5 9 16 4 24 8 C28 10 31 14 32 18 C33 14 36 10 40 8 C48 4 59 9 60 21 C61 32 54 42 32 59 Z', 'red')}${crayon('M13 24 q1 -8 9 -9', 'pink', 4)}`,
  star: `${cut(starPath(32, 34, 31, 0.5), 'yellow')}${crayon('M24 32 L32 19 M26 41 L39 23 M33 43 L42 31', 'orange', 3)}`,
  sun: `${crayon(Array.from({ length: 12 }, (_, i) => `M${(32 + 22 * Math.cos((i * Math.PI) / 6)).toFixed(1)} ${(32 + 22 * Math.sin((i * Math.PI) / 6)).toFixed(1)} L${(32 + 30 * Math.cos((i * Math.PI) / 6)).toFixed(1)} ${(32 + 30 * Math.sin((i * Math.PI) / 6)).toFixed(1)}`).join(' '), 'orange', 4)}${disc(32, 32, 17.5, 'yellow')}${crayon('M34 21 Q43 26 42 36', 'orange', 3)}`,
  fullmoon: `${disc(32, 32, 28, 'straw', { step: 7 })}${disc(22, 25, 5.4, 'yellow', FLAT)}${disc(40, 40, 7, 'yellow', FLAT)}${disc(40, 19, 3.4, 'yellow', FLAT)}${disc(24, 43, 3, 'yellow', FLAT)}`,
  moon: `${cut('M40 5 C20 7 8 22 11 39 C14 54 32 63 48 56 C34 52 27 42 28 30 C28 19 32 10 40 5 Z', 'yellow')}${crayon('M22 24 q-4 8 -1 16 q2 5 5 8', 'orange', 3)}`,
};
