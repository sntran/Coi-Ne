// The pictures of Nhạc cụ and Học đàn in cut paper (see js/core/paper.js): the instruments, the drums of the drum set,
// the buttons of the studio, and the large violin and đàn cò. The small violin, đàn cò, guitar, and đàn t'rưng are in
// js/core/band-art.js.

import { PAPER, cut, disc, strip, crayon } from './paper.js';
import { kindIcon } from './band-art.js';

const FLAT = { flat: true };
const box = (x, y, w, h) => `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
const picture = (body) => `<svg viewBox="0 0 120 120" aria-hidden="true">${body}</svg>`;
const pad = (body) => `<svg viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
const icon = (body) => `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true">${body}</svg>`;

/** A round drum from the side: the wall, and then the skin. */
const drum = (x, y, rx, ry, h, wall, line) => `${cut(`M${x - rx} ${y} L${x + rx} ${y} L${x + rx - 2} ${y + h} C${x + rx * 0.6} ${y + h + ry * 1.3} ${x - rx * 0.6} ${y + h + ry * 1.3} ${x - rx + 2} ${y + h} Z`, wall)}
  ${crayon([-0.55, 0, 0.55].map((k) => `M${x + rx * k} ${y + ry + 6} V${y + h + ry * (k ? 0.3 : 0.7)}`).join(' '), line, 3.4, 0.6)}${disc(x, y, rx + 1, 'cream', { ry })}${crayon(`M${x - rx * 0.72} ${y} a${rx * 0.72} ${ry * 0.62} 0 1 0 ${rx * 1.44} 0 a${rx * 0.72} ${ry * 0.62} 0 1 0 ${-rx * 1.44} 0`, 'straw', 2.8, 0.4)}`;
/** A flat metal plate (cymbal) from the side. */
const plate = (x, y, rx, ry) => `${disc(x, y, rx, 'yellow', { ry })}${crayon(`M${x - rx * 0.6} ${y + 1} q${rx * 0.6} ${ry * 0.7} ${rx * 1.2} 0`, 'straw', 2.6, 0.4)}`;

const BEATS = [[1, 0, 1, 0], [1, 1, 1, 1], [0, 1, 0, 1], [1, 0, 0, 1]];
const BEAT_ROWS = ['yellow', 'orange', 'red', 'deep'];

/** The picture of each instrument and of each drum. */
export const PICTURES = Object.freeze({
  co: kindIcon('co'), violin: kindIcon('violin'), trung: kindIcon('trung'), guitar: kindIcon('guitar'),
  trong: picture(`${cut('M16 40 C10 58 11 78 22 92 C46 112 74 112 98 92 C109 78 110 58 104 40 Z', 'red')}${strip('M17 58 L36 92 L52 62 L64 98 L78 62 L92 90 L103 58', 'yellow', 4.6)}
    ${disc(60, 40, 45, 'cream', { ry: 17 })}${crayon('M32 40 a28 9 0 1 0 56 0 a28 9 0 1 0 -56 0', 'wood', 2.8)}${strip('M80 10 L66 36', 'wood', 6)}${strip('M104 16 L82 40', 'wood', 6)}`),
  sao: picture(`<g transform="rotate(-18 60 60)">${cut(box(4, 49, 112, 21), 'straw')}${crayon('M24 50 V69 M100 50 V69', 'wood', 3.4, 0.3)}${[34, 50, 63, 76, 89].map((x, i) => disc(x, 59, i ? 4 : 5.4, 'ink', FLAT)).join('')}</g>${strip('M12 84 q4 12 -2 22 M12 84 q12 6 10 18', 'red', 3.4)}`),
  bau: picture(`${cut('M6 66 L114 60 L114 84 L6 90 Z', 'wood')}${crayon('M18 82 L100 77', 'straw', 3)}${strip('M24 66 C22 46 26 30 36 16', 'brown', 5)}${disc(27, 48, 9, 'orange')}<path d="M31 32 L106 64" stroke="${PAPER.ink}" stroke-width="1.8"/>`),
  tranh: picture(`${cut('M6 46 L114 30 L114 92 L6 82 Z', 'wood')}${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M12 ${51 + i * 5.4} L108 ${38 + i * 9}" stroke="${PAPER.white}" stroke-width="1.6"/>${cut(`M${44 + i * 7} ${42 + i * 7.2} l5 6 l-10 0 Z`, 'brown', FLAT)}`).join('')}`),
  piano: picture(`${cut(box(6, 26, 108, 70), 'ink')}${[0, 1, 2, 3, 4].map((i) => cut(box(11 + i * 19.8, 38, 18, 53), 'white', FLAT)).join('')}${[0, 1, 3].map((i) => cut(box(24.6 + i * 19.8, 38, 10.4, 30), 'ink', FLAT)).join('')}
    ${['red', 'orange', 'yellow', 'green', 'sea'].map((c, i) => disc(20 + i * 19.8, 81, 4.6, c, FLAT)).join('')}`),
  drums: picture(`${strip('M84 24 V96 M72 98 L84 88 L96 98', 'stone', 4)}${plate(84, 24, 32, 7)}${drum(92, 66, 22, 8, 26, 'sea', 'blue')}${disc(42, 78, 35, 'red')}${disc(42, 78, 26, 'white', FLAT)}${disc(42, 78, 7, 'red', FLAT)}`),
  beat: picture(BEATS.map((row, r) => row.map((on, c) => cut(box(13 + c * 24.5, 13 + r * 24.5, 20.5, 20.5), on ? BEAT_ROWS[r] : 'cream')).join('')).join('')),
  studio: picture(`${cut(box(6, 14, 108, 92), 'cream')}${[['red', 0], ['deep', 1], ['leaf', 2]].map(([c, r]) => `${strip(`M18 ${36 + r * 25} H102`, 'white', 13, FLAT)}${[0, 1, 2, 3].map((k) => disc(27 + k * 19 + r * 6, 36 + r * 25, 5, c, FLAT)).join('')}`).join('')}${strip('M46 20 V100', 'orange', 4.4)}`),
});

/** The six drums of the drum set and of the beat maker. */
export const PAD_PICTURES = Object.freeze({
  kick: pad(`${strip('M24 88 L18 97 M76 88 L82 97', 'stone', 5)}${disc(50, 52, 44, 'red')}${disc(50, 52, 34, 'white', FLAT)}${crayon('M28 52 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0', 'straw', 3.4)}${disc(50, 52, 8, 'red', FLAT)}`),
  snare: pad(drum(50, 34, 41, 14, 32, 'pale', 'stone')),
  hihat: pad(`${strip('M50 26 V94 M38 96 L50 86 L62 96', 'stone', 4)}${plate(50, 48, 41, 8)}${plate(50, 34, 41, 8)}`),
  crash: pad(`${strip('M50 34 V94 M36 96 L50 84 L64 96', 'stone', 4)}<g transform="rotate(-10 50 32)">${plate(50, 32, 46, 11)}${disc(50, 29, 7, 'orange', { ry: 4 })}</g>`),
  tomHigh: pad(drum(50, 38, 31, 11, 24, 'sea', 'blue')),
  tomLow: pad(drum(50, 32, 41, 13, 38, 'green', 'leaf')),
});

export const BEAT_ICON = icon(`${cut('M17 58 L26 9 L38 9 L47 58 Z', 'wood')}${cut('M23 50 L41 50 L36 22 L28 22 Z', 'cream', FLAT)}${strip('M32 48 L45 16', 'ink', 3.4)}${disc(41, 26, 5, 'red')}`);
export const PLAY_ICON = icon(cut('M19 11 L53 32 L19 53 Z', 'green'));
/** The 4 sounds of the keyboard. */
export const SOUND_ICONS = Object.freeze({
  piano: icon(`${cut(box(5, 14, 54, 38), 'ink')}${[0, 1, 2, 3].map((i) => cut(box(8 + i * 12.2, 18, 11, 31), 'white', FLAT)).join('')}${[0, 1, 2].map((i) => cut(box(16 + i * 12.2, 18, 7, 18), 'ink', FLAT)).join('')}`),
  organ: icon(`${[8, 20, 32, 44].map((x, i) => cut(box(x, 12 + Math.abs(i - 1.5) * 7, 10, 42 - Math.abs(i - 1.5) * 7), i % 2 ? 'straw' : 'yellow')).join('')}${cut(box(4, 48, 56, 10), 'brown')}`),
  musicbox: icon(`${cut('M7 27 L14 12 L42 12 L49 27 Z', 'pink')}${cut(box(7, 27, 42, 28), 'red')}${strip('M49 42 H57 V31', 'ink', 3.4)}${disc(28, 41, 6, 'yellow', FLAT)}`),
  strings: icon(kindIcon('violin').replace(/^<svg[^>]*>/, '<g transform="scale(0.64)">').replace('</svg>', '</g>')),
});
export const ZOOM_ICON = icon(`${strip('M40 40 L55 55', 'brown', 7)}${disc(27, 27, 20, 'sea')}${disc(27, 27, 14.5, 'white', FLAT)}${strip('M20 27 H34 M27 20 V34', 'sea', 4, FLAT)}`);
export const MUTED_ICON = icon(`${cut('M8 24 L20 24 L34 12 L34 52 L20 40 L8 40 Z', 'pale')}${strip('M42 24 L56 40 M56 24 L42 40', 'red', 4.6)}`);
/** The tempo of the beat maker: a turtle (slow), a duck (medium), and a rabbit (fast). */
export const TEMPO_ICONS = Object.freeze({
  slow: icon(`${cut('M14 44 L22 44 L20 57 L12 57 Z M38 44 L46 44 L46 57 L38 57 Z', 'leaf')}${disc(53, 37, 8, 'leaf')}${cut('M8 46 C8 20 48 20 48 46 Z', 'green')}${crayon('M18 40 L24 30 L34 30 L40 40', 'leaf', 2.8, 0.3)}<circle cx="55" cy="35" r="1.8" fill="${PAPER.ink}"/>`),
  mid: icon(`${cut('M30 18 L15 21 L30 26 Z', 'orange')}${disc(34, 20, 10, 'yellow')}${cut('M12 40 C18 32 28 34 34 26 L42 26 C44 34 50 34 58 30 C58 50 46 56 32 55 C20 54 13 50 12 40 Z', 'yellow')}${crayon('M30 42 q8 6 16 -1', 'orange', 3)}<circle cx="32" cy="18" r="1.9" fill="${PAPER.ink}"/>`),
  fast: icon(`${cut('M40 28 C34 14 36 4 41 4 C46 5 47 16 47 26 Z M48 26 C50 12 56 5 60 8 C62 13 58 22 54 30 Z', 'pale')}${disc(28, 44, 20, 'pale', { ry: 13 })}${disc(48, 34, 11, 'pale')}${disc(9, 42, 5, 'white')}${crayon('M22 40 q8 -5 14 2', 'stone', 2.8)}<circle cx="51" cy="32" r="1.9" fill="${PAPER.ink}"/>`),
});
export const NOTE_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true">${cut('M9 17 L9 3.4 L20.6 1 L20.6 7 L12 8.8 L12 18 Z', 'red', { rough: 0.3 })}${disc(8.4, 18.4, 4, 'red', { ry: 3.2, flat: true })}</svg>`;

const DOTS = (n, r, size) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return disc(150 + Math.cos(a) * r, 150 + Math.sin(a) * r, size, 'yellow', FLAT);
}).join('');
/** The large drum from above. The rim and the skin have different sounds. */
export const DRUM_TOP = `<g class="drum-rim">${disc(150, 150, 146, 'red', { step: 14, high: 2 })}</g><g pointer-events="none">${DOTS(16, 126, 6)}</g>
  <g class="drum-skin" data-pad="">${disc(150, 150, 106, 'white', { step: 12 })}</g><g pointer-events="none">${crayon('M66 150 a84 84 0 1 0 168 0 a84 84 0 1 0 -168 0', 'straw', 5)}${disc(150, 150, 28, 'red', { flat: true, step: 6 })}</g>`;

// The violin and the đàn cò from the front. The strings go from the nut to the bridge (FIDDLE_LOOKS in js/games/music.js).
const F_HOLE = 'M0 0 C-7 4 -5 16 0 26 C5 36 7 48 0 52';
const thread = (d, name = 'white', w = 2.4) => `<path d="${d}" fill="none" stroke="${PAPER[name]}" stroke-width="${w}"/>`;
export const VIOLIN_ART = `
  ${cut('M170 112 C206 108 232 120 232 146 C232 168 216 176 212 194 C209 210 216 222 230 234 C246 248 252 268 248 292 C243 324 210 340 170 340 C130 340 97 324 92 292 C88 268 94 248 110 234 C124 222 131 210 128 194 C124 176 108 168 108 146 C108 120 134 108 170 112 Z', 'wood', { step: 9, high: 2.4 })}
  ${crayon('M121 158 C115 136 130 124 150 122 M219 158 C225 136 210 124 192 122 M104 296 C108 316 126 328 150 330 M236 296 C232 316 214 328 192 330 M106 266 C108 256 114 248 124 242 M234 266 C232 256 226 248 216 242', 'brown', 5)}
  <g fill="none" stroke="${PAPER.ink}" stroke-width="5.4" stroke-linecap="round"><path d="${F_HOLE}" transform="translate(133 224)"/><path d="${F_HOLE}" transform="translate(207 224) scale(-1 1)"/></g>
  ${cut('M155 286 L185 286 L179 335 L161 335 Z', 'ink')}${cut('M154 4 L186 4 L191 193 L149 193 Z', 'ink')}${strip('M155 22 H185', 'white', 4.6, FLAT)}
  ${cut('M133 263 C142 246 156 243 170 243 C184 243 198 246 207 263 Z', 'straw')}${thread('M143 254 L160 288 M161 249 L167 288 M179 249 L173 288 M197 254 L180 288')}`;
export const VIOLIN_BOW = `${strip('M8 219 C70 207 250 207 316 217', 'brown', 9)}${strip('M10 230 H300', 'white', 6.4)}${cut('M4 214 L16 217 L14 234 L6 233 Z', 'brown')}${cut(box(288, 211, 30, 25), 'ink')}${disc(303, 224, 4, 'white', FLAT)}`;

// The đàn cò: a long neck with two pegs, a loop of thread that holds the strings, and a small body with a snake skin.
const SCALES = 'M140 272 l10 10 l10 -10 l10 10 l10 -10 l10 10 l10 -10 M136 292 l8 9 M196 301 l8 -9 M142 312 l10 10 l10 -10 M178 312 l10 10 l10 -10';
export const CO_ART = `${strip('M146 12 C166 2 171 14 170 32 V330', 'brown', 15)}
  ${[36, 62].map((y) => `${cut(`M92 ${y - 7} L172 ${y - 4} L172 ${y + 4} L92 ${y + 7} Z`, 'wood')}${crayon(`M103 ${y - 4} V${y + 4} M112 ${y - 4} V${y + 4}`, 'brown', 3.4, 0.2)}`).join('')}
  ${disc(170, 292, 51, 'brown', { step: 9, high: 2 })}${disc(170, 292, 39, 'straw', { flat: true, step: 8 })}${crayon(SCALES, 'wood', 4, 0.4)}
  ${cut('M157 293 L183 293 L180 302 L160 302 Z', 'orange')}${thread('M164 293 L167 338 M176 293 L173 338 M166 40 L164 88 M174 66 L176 88')}${strip('M160 87 H180 M160 93 H180', 'red', 4)}`;
export const CO_BOW = `${strip('M6 230 C60 188 250 184 318 222', 'straw', 9)}${crayon('M92 201 l3 -8 M162 194 v-8 M234 199 l-2 -8', 'wood', 3.4, 0.2)}${strip('M8 230 H304', 'white', 6.4)}${strip('M290 227 L318 220', 'brown', 13)}`;
