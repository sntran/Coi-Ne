// Sỏi, the pebble of a river: a piece of paper with a crayon stripe, two leaves, and small eyes. An
// original drawing with a few expressions.

import { PAPER, cut, disc, crayon, scribble } from './paper.js';

const INK = PAPER.ink;
const FLAT = { flat: true };
const eye = (x, y, k = 1) => `<ellipse class="soi-eye" cx="${x}" cy="${y}" rx="${4.8 * k}" ry="${5.8 * k}" fill="${INK}"/>`;
const line = (d, w = 4) => `<path d="${d}" stroke="${INK}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const mouth = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${INK}"/><ellipse cx="${x}" cy="${y + ry * 0.45}" rx="${rx * 0.6}" ry="${ry * 0.4}" fill="${PAPER.red}"/>`;
const tear = (x, y) => cut(`M${x} ${y} C${x - 7} ${y + 9} ${x - 5} ${y + 16} ${x} ${y + 16} C${x + 5} ${y + 16} ${x + 7} ${y + 9} ${x} ${y} Z`, 'blue', { rough: 0.3 });

// The face is in a box where the eyes are at (62, 70) and (102, 68).
const FACES = {
  happy: `${eye(62, 69)}${eye(102, 67)}<path d="M69 78 Q83 83 96 77 Q96 95 83.5 95 Q71 95 69 78 Z" fill="${INK}"/><path d="M75 91 Q83 83 92 90 Q88.5 95 83.5 95 Q78.5 95 75 91 Z" fill="${PAPER.red}"/>`,
  curious: `${line('M54 53 q8 -6 16 -1', 3.6)}${line('M95 46 q9 -6 16 1', 3.6)}${eye(63, 68, 1.12)}${eye(104, 65, 1.12)}${mouth(86, 86, 5.4, 6.4)}`,
  thinking: `${line('M56 55 l14 -2', 3.6)}${line('M97 50 l14 -4', 3.6)}${eye(66, 65)}${eye(107, 62)}${line('M74 87 q6 -5 12 0 t12 -1')}${disc(143, 24, 5, 'white')}${disc(151, 6, 8, 'white')}`,
  sad: `${line('M52 60 L68 53', 3.8)}${line('M97 51 L113 57', 3.8)}${eye(63, 71)}${eye(103, 69)}${line('M71 92 Q83 80 95 91', 4.4)}${tear(52, 79)}`,
  angry: `${line('M51 55 L71 63', 5.4)}${line('M114 52 L95 61', 5.4)}${eye(63, 73)}${eye(103, 71)}${line('M70 92 Q83 82 97 91', 4.8)}${scribble(43, 84, 9, 6, 'red')}${scribble(125, 81, 9, 6, 'red')}`,
  scared: `${line('M52 52 q8 -8 15 -3', 3.6)}${line('M98 47 q8 -4 15 5', 3.6)}${disc(63, 70, 11, 'white', FLAT)}${disc(103, 68, 11, 'white', FLAT)}${eye(63, 71, 0.72)}${eye(103, 69, 0.72)}${line('M66 91 q4.5 -6 9 0 t9 0 t9 0 t9 0', 3.6)}${tear(133, 38)}`,
  surprised: `${line('M52 50 q9 -9 18 -2', 3.6)}${line('M95 46 q9 -8 18 1', 3.6)}${eye(62, 67, 1.2)}${eye(103, 65, 1.2)}${mouth(83, 90, 8, 10)}`,
  sleepy: `${line('M53 70 q9 7 18 0', 4.4)}${line('M94 68 q9 7 18 0', 4.4)}${mouth(83, 87, 5, 4)}${crayon('M122 26 h13 l-13 15 h13 M143 4 h10 l-10 12 h10', 'sea', 4)}`,
};

export const EXPRESSIONS = Object.keys(FACES);

const BODY = 'M18 74 C12 46 36 18 74 15 C112 11 146 38 147 71 C148 101 118 112 80 112 C44 112 22 102 18 74 Z';
const STONE = `${cut(BODY, 'stone', { step: 7, high: 1.6 })}
  ${cut('M29 42 C46 57 100 52 134 36 C128 28 121 23 113 20 C88 33 60 35 42 28 C36 32 32 37 29 42 Z', 'pale', { flat: true, step: 6 })}
  ${crayon('M40 35 Q74 46 120 27 M37 41 Q80 53 128 34', 'white', 2.8)}
  ${disc(122, 92, 3.6, 'pale', FLAT)}${disc(132, 80, 2.4, 'pale', FLAT)}${disc(35, 90, 2.8, 'pale', FLAT)}${crayon('M46 104 q10 4 20 4 M108 103 q8 -2 13 -6', 'pale', 2.8)}
  <path d="${BODY}" fill="url(#paper-grain) none"/>`;
const LEAVES = `${cut('M78 18 C72 4 58 -5 44 -2 C47 11 62 19 78 18 Z', 'green')}${cut('M78 18 C80 2 92 -10 108 -10 C109 5 97 17 78 18 Z', 'leaf')}${crayon('M75 15 Q66 6 55 3', 'leaf', 2.2, 0.3)}${crayon('M82 14 Q90 2 100 -3', 'green', 2.2, 0.3)}`;

export function mascotMarkup(expression = 'happy') {
  const face = FACES[expression] || FACES.happy;
  return `<svg viewBox="0 0 122 112" class="soi soi-${expression}" aria-hidden="true" focusable="false">
    <g transform="translate(-5 14.5) scale(0.8)"><g class="soi-body"><g class="soi-leaf">${LEAVES}</g>${STONE}<g class="soi-face">${face}</g></g></g>
  </svg>`;
}

/** Make an element that shows Sỏi. */
export function mascot(expression = 'happy', className = '') {
  const wrap = document.createElement('div');
  wrap.className = `soi-wrap ${className}`;
  wrap.innerHTML = mascotMarkup(expression);
  return wrap;
}

export function setExpression(wrap, expression) {
  wrap.innerHTML = mascotMarkup(expression);
}

/** A hand of Sỏi. A closed hand is a fist. */
export function handMarkup(open = false) {
  const body = open
    ? cut('M16 46 C8 30 20 22 28 36 L29 16 C29 6 40 6 41 16 L42 12 C43 3 53 4 52 14 L53 17 C55 8 64 10 63 19 L61 49 C61 66 51 74 38 74 C25 74 20 62 16 46 Z', 'stone')
    : `${cut('M12 40 C12 22 24 12 42 12 C58 12 70 24 70 40 C70 60 57 70 40 70 C23 70 12 58 12 40 Z', 'stone')}${crayon('M26 30 q8 -7 16 0 M43 30 q8 -7 15 1 M22 45 q6 4 13 1', 'pale', 3.4)}`;
  return `<svg viewBox="0 0 80 80" aria-hidden="true">${body}</svg>`;
}
