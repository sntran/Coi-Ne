// Small pictures for buttons, in cut paper and crayon (see js/core/paper.js). They have no text.

import { cut, disc, strip, crayon } from './paper.js';
import { starPath } from './paper-art.js';

const FLAT = { flat: true };
const s = (body, vb = '0 0 64 64') =>
  `<svg viewBox="${vb}" aria-hidden="true" focusable="false" class="icon">${body}</svg>`;
/** A sign: a thick strip of paper. */
const sign = (d, w = 6, color = 'ink') => strip(d, color, w, { flat: true, rough: 0.5 });

export const icons = {
  install: s(`${cut('M26 6 H38 V28 H50 L32 47 L14 28 H26 Z', 'sea')}${sign('M11 44 V55 H53 V44', 6)}`),
  camera: s(`${cut('M8 20 H20 L25 12 H39 L44 20 H56 V52 H8 Z', 'sea')}${disc(32, 35, 12, 'white', FLAT)}${disc(32, 35, 6.5, 'ink', FLAT)}${disc(50, 26, 2.6, 'yellow', FLAT)}`),
  home: s(`${cut('M14 30 H50 V56 H14 Z', 'straw')}${cut('M4 33 L32 8 L60 33 L53 39 L32 21 L11 39 Z', 'red')}${cut('M26 56 V41 C26 35 38 35 38 41 V56 Z', 'brown')}`),
  speaker: s(`${cut('M7 24 H20 L35 10 V54 L20 40 H7 Z', 'sea')}${crayon('M42 23 Q48 32 42 41 M49 15 Q61 32 49 49', 'sea', 4.6)}`),
  gear: s(`<g transform="translate(32 32)">${cut(`${[0, 45, 90, 135].map((a) => {
    const turn = ([x, y]) => `${(x * Math.cos((a * Math.PI) / 180) - y * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(x * Math.sin((a * Math.PI) / 180) + y * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
    return `M${[[-6, -26], [6, -26], [6, 26], [-6, 26]].map(turn).join('L')}Z`;
  }).join('')}M-19 0 a19 19 0 1 1 38 0 a19 19 0 1 1 -38 0 Z`, 'stone').replaceAll('evenodd', 'nonzero')}${disc(0, 0, 8.4, 'white', FLAT)}</g>`),
  play: s(cut('M20 10 C22 9 24 9 26 11 L52 29 C54 31 54 33 52 35 L26 53 C24 55 20 55 20 51 Z', 'white')),
  check: s(sign('M13 34 L27 47 L51 17', 9, 'white')),
  cross: s(sign('M18 18 L46 46 M46 18 L18 46', 9, 'white')),
  undo: s(sign('M24 13 L11 26 L24 39 M13 26 H38 C48 26 53 32 53 40 C53 48 47 53 38 53 H27', 5.6)),
  clear: s(`${cut('M15 21 H49 L45 56 H19 Z', 'pale')}${cut('M10 14 H25 L27 9 H37 L39 14 H54 V21 H10 Z', 'stone')}${sign('M27 29 V47 M37 29 V47', 4)}`),
  save: s(`${cut('M32 55 C12 41 6 31 7 22 C8 12 17 8 24 11 C28 12 31 16 32 19 C33 16 36 12 40 11 C48 8 56 12 57 22 C58 31 52 41 32 55 Z', 'red')}${crayon('M16 22 q2 -6 8 -6', 'pink', 4)}`),
  eraser: s(`<g transform="rotate(-35 32 32)">${cut('M10 21 H54 V45 H10 Z', 'pink')}${cut('M10 21 H28 V45 H10 Z', 'white', FLAT)}</g>`),
  listen: s(cut('M18 11 L54 32 L18 53 Z', 'green')),
  record: s(disc(32, 32, 20, 'red')),
  stop: s(cut('M14 14 H50 V50 H14 Z', 'red')),
  mic: s(`${sign('M14 30 Q14 47 32 47 Q50 47 50 30 M32 47 V57 M21 57 H43', 4.6)}${cut('M23 16 C23 4 41 4 41 16 V30 C41 42 23 42 23 30 Z', 'red')}${crayon('M27 18 h10 M27 25 h10', 'pink', 3)}`),
  stickers: s(`${cut('M12 6 H54 V58 H12 Z', 'red')}${cut('M12 6 H20 V58 H12 Z', 'brown', FLAT)}${cut(starPath(37, 29, 14, 0.5), 'yellow')}${crayon('M27 50 H48', 'pink', 3.4)}`),
  list: s([[15, 15, 'red'], [35, 15, 'yellow'], [15, 35, 'sea'], [35, 35, 'leaf']].map(([x, y, fill]) => cut(`M${x} ${y} h14 v14 h-14 Z`, fill, { step: 6 })).join('')),
  gallery: s(`${cut('M6 12 H42 V44 H6 Z', 'blue')}${cut('M20 21 H58 V54 H20 Z', 'white')}${disc(31, 31, 4.4, 'yellow', FLAT)}${cut('M23 50 L34 38 L41 45 L46 40 L55 50 Z', 'green', FLAT)}`),
  pictures: s(`${cut('M8 9 H56 V55 H8 Z', 'white')}${disc(23, 24, 6.4, 'yellow', FLAT)}${cut('M12 51 L27 33 L38 45 L44 38 L52 51 Z', 'green', FLAT)}`),
  left: s(sign('M40 11 L19 32 L40 53', 8)),
  right: s(sign('M24 11 L45 32 L24 53', 8)),
  star: s(`${cut(starPath(32, 34, 29, 0.52), 'yellow')}${crayon('M24 32 L32 20 M26 40 L38 24', 'orange', 3)}`),
  today: s(`${cut('M9 11 H55 V57 H9 Z', 'white')}${cut('M9 11 H55 V26 H9 Z', 'red', FLAT)}${sign('M21 6 V17 M43 6 V17', 5)}${cut(starPath(32, 42, 12.5, 0.52), 'yellow')}`),
  again: s(sign('M48 22 A20 20 0 1 0 52 36 M51 9 V24 H36', 5.6)),
  next: s(sign('M13 32 H49 M35 17 L50 32 L35 47', 7)),
  close: s(sign('M18 18 L46 46 M46 18 L18 46', 7)),
  turn: s(sign('M48 26 A18 18 0 1 0 50 38 M53 13 L49 27 L36 23', 5.6)),
};
