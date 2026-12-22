// The instruments of Ban nhạc tí hon in cut paper (see js/core/paper.js). 100 units are the width of the shoulders of a
// child. The point (0, 0) of each picture is the place on the body (HOLD in js/logic/band.js), and the picture goes out of
// its box on all sides. The violin, the guitar, and the bow point to the right. The đàn cò points up.

import { PAPER, cut, disc, strip, crayon } from './paper.js';
import { pen, dot, put, DRUM } from './paper-art.js';
import { BAND_NOTES, TRUNG } from '../logic/band.js';

const FLAT = { flat: true };
const c = cut;
/** The color of each note, from low to high. */
export const NOTE_PAPER = ['red', 'orange', 'green', 'sea', 'purple', 'red'];

const line = (d, w = 1.5, color = PAPER.cream) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const strings = (ys, x1, x2, k) => `<g class="bn-strings">${ys.map((y) => line(`M${x1} ${y} L${x2} ${(y * k).toFixed(1)}`)).join('')}</g>`;
const finger = `<circle class="bn-finger" r="7.5" stroke="${PAPER.white}" stroke-width="2.6"/>`;
const F_HOLE = 'M-7 -2 q0 -4 4 -3 L4 4 q5 2 5 -3';

const VIOLIN = `${c('M1 0 C-1 -17 8 -31 26 -31 C40 -31 43 -21 52 -19 C60 -18 63 -26 77 -26 C93 -26 101 -13 101 0 C101 13 93 26 77 26 C63 26 60 18 52 19 C43 21 40 31 26 31 C8 31 -1 17 1 0 Z', 'wood')}
  ${crayon('M8 -10 C10 -20 18 -25 27 -25 M94 8 C92 16 86 20 78 20 M8 10 C10 20 18 25 27 25', 'brown', 2.4, 0.4)}${put(pen(F_HOLE, 2.4), 50, -13)}${put(`<g transform="scale(1 -1)">${pen(F_HOLE, 2.4)}</g>`, 50, 13)}
  ${c('M7 -4 L31 -7 V7 L7 4 Z', 'ink')}${c('M160 -6 H176 C190 -8 195 3 187 7 C181 9 177 5 179 1 L160 6 Z', 'brown')}${strip('M166 -12 V12 M174 -12 V12', 'ink', 3.4)}
  ${c('M72 -6.5 L163 -4.4 V4.4 L72 6.5 Z', 'ink')}${strip('M48 -10 V10', 'straw', 3.6)}${strings([-4.5, -1.5, 1.5, 4.5], 31, 164, 0.62)}${finger}`;

const GUITAR = `${c('M-58 0 C-60 -28 -48 -44 -26 -44 C-7 -44 -5 -31 8 -29 C18 -28 22 -35 34 -35 C50 -35 56 -18 56 0 C56 18 50 35 34 35 C22 35 18 28 8 29 C-5 31 -7 44 -26 44 C-48 44 -60 28 -58 0 Z', 'orange')}
  ${crayon('M-50 -14 C-48 -30 -38 -37 -25 -37 M46 14 C44 25 40 28 33 28', 'yellow', 3, 0.4)}${disc(0, 0, 16, 'straw', FLAT)}${disc(0, 0, 12, 'ink', FLAT)}${strip('M-32 -13 V13', 'brown', 5.4)}
  ${c('M150 -8 L180 -12 V12 L150 8 Z', 'brown')}${[158, 167, 175].map((x) => dot(x, -14, 2.8, 'white') + dot(x, 14, 2.8, 'white')).join('')}${c('M30 -7.5 L152 -6 V6 L30 7.5 Z', 'brown')}
  ${line('M66 -7 V7 M84 -7 V7 M101 -7 V7 M117 -6 V6 M132 -6 V6', 1.6, PAPER.straw)}${strings([-4.8, -1.6, 1.6, 4.8], -32, 152, 0.8)}${finger}`;

const SCALES = 'M-13 -36 l5.5 5.5 l5.5 -5.5 l5.5 5.5 l5.5 -5.5 M-15 -21 l5.5 5.5 l5.5 -5.5 l5.5 5.5 l5.5 -5.5 l5.5 5.5';
const CO = `${strip('M0 -44 V-240 Q0 -262 -17 -258', 'brown', 8)}${strip('M-36 -230 L7 -233 M-36 -208 L7 -211', 'wood', 7)}
  ${c('M-29 -27 C-29 -44 -17 -55 0 -55 C17 -55 29 -44 29 -27 C29 -10 17 1 0 1 C-17 1 -29 -10 -29 -27 Z', 'brown')}${disc(0, -27, 22, 'straw', FLAT)}${crayon(SCALES, 'wood', 2.4, 0.3)}
  <g class="bn-strings">${line('M-3 -231 L-5 -180 L-4 -26 M4 -209 L5 -180 L4 -26')}</g>${strip('M-8 -180 H8 M-8 -176 H8', 'red', 2.6, FLAT)}${strip('M-8 -26 H8', 'orange', 4)}${finger}`;

/** The bow of the violin, and the bamboo bow of the đàn cò. The hand is at (0, 0). */
const BOWS = {
  violin: `${strip('M2 -7 Q95 -12 186 -6', 'brown', 4.4)}${c('M181 -10 L190 -7 L187 3 L181 1 Z', 'brown')}${strip('M4 0 H185', 'white', 3, FLAT)}${c('M-7 -9 H15 V3 H-7 Z', 'ink')}${dot(5, -3, 2, 'white')}`,
  co: `${strip('M2 -4 C50 -36 140 -34 187 -1', 'straw', 5)}${pen('M48 -25 l2 -6 M92 -31 l1 -6 M136 -26 l-1 -6', 2, 'wood')}${strip('M4 0 H186', 'white', 3, FLAT)}${strip('M-6 1 L14 -8', 'brown', 7)}`,
};

/** A bamboo tube of the t'rưng. The tubes become shorter from the left to the right. */
function tube(i) {
  const w = (TRUNG.wide * 100) / BAND_NOTES.length;
  const x = (i + 0.5) * w - TRUNG.wide * 50;
  const long = 166 - i * 17;
  const y = TRUNG.top * 100 + 10;
  const r = w * 0.4;
  return `<g class="bn-tube" data-tube="${i}" data-pad>${line(`M${x} ${y - 14} V${y + 4}`, 2.6, PAPER.brown)}
    <g class="bn-tube-body">${c(`M${x - r} ${y + 3} Q${x} ${y - 4} ${x + r} ${y + 3} L${x + r - 1} ${y + long - 12} L${x - r + 1} ${y + long} Z`, i % 2 ? 'yellow' : 'straw')}
    ${crayon([0.36, 0.72].map((k) => `M${x - r + 2} ${y + long * k} Q${x} ${y + long * k + 5} ${x + r - 2} ${y + long * k}`).join(' '), 'wood', 3.4, 0.5)}${disc(x, y + 21, r * 0.56, NOTE_PAPER[i], FLAT)}</g></g>`;
}
const HALF = TRUNG.wide * 50;
const TRUNG_ART = `${strip(`M${-HALF - 5} ${TRUNG.top * 100 - 6} H${HALF + 5}`, 'brown', 8)}${BAND_NOTES.map((_, i) => tube(i)).join('')}`;

const svg = (body, className) => `<svg viewBox="0 0 100 100" class="${className}" aria-hidden="true">${body}</svg>`;

/** The picture of an instrument on the body, and of its bow. The drums are two pictures of DRUM. */
export const BODY_ART = Object.freeze({
  violin: svg(VIOLIN, 'bn-svg'), guitar: svg(GUITAR, 'bn-svg'), co: svg(CO, 'bn-svg'), trung: svg(TRUNG_ART, 'bn-svg'),
});
export const BOW_ART = Object.freeze({ violin: svg(BOWS.violin, 'bn-svg'), co: svg(BOWS.co, 'bn-svg') });

/** The place of the finger on the instrument for a note, from the place of the picture (0 is low, 5 is high). */
export function fingerSpot(kind, note) {
  const k = note / (BAND_NOTES.length - 1);
  if (kind === 'co') return { x: 0, y: -168 + 88 * k };
  if (kind === 'guitar') return { x: 144 - 76 * k, y: 0 };
  return { x: 156 - 66 * k, y: 0 };
}

const bigDrum = DRUM.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const ICONS = {
  violin: `${put(VIOLIN, 14, 88, 0.52, -44)}${put(BOWS.violin, 88, 92, 0.46, -138)}`,
  co: `${put(CO, 27, 88, 0.4, 24)}${put(BOWS.co, 91, 84, 0.38, -156)}`,
  trung: put(TRUNG_ART, 50, 0, 0.27).replace('scale(0.27)', 'scale(0.26 0.44)').replace('translate(50 0)', 'translate(50 -8)'),
  guitar: put(GUITAR, 36, 62, 0.5, -42),
  drums: `<g style="--drum:${PAPER.red}">${put(bigDrum, 0, 22, 0.62)}</g><g style="--drum:${PAPER.sea}">${put(bigDrum, 56, 34, 0.44)}</g>`,
};
/** A small picture of an instrument, for the button and for the ring that change the instrument. */
export const kindIcon = (kind) => `<svg viewBox="0 0 100 100" aria-hidden="true">${ICONS[kind].replaceAll(' data-pad', '').replaceAll(finger, '')}</svg>`;
