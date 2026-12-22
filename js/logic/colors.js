// Colors for the games. The name of each color is in the language files: color.<id>.
// They are the colors of the paper pictures (PAPER in js/core/paper.js).

import { PAPER } from './paper-colors.js';

export const PALETTE = Object.freeze([
  ['red', 'red'], ['orange', 'orange'], ['yellow', 'yellow'], ['lightgreen', 'leaf'], ['green', 'green'],
  ['sky', 'blue'], ['blue', 'deep'], ['purple', 'purple'], ['pink', 'pink'], ['brown', 'brown'],
  ['gray', 'stone'], ['black', 'ink'], ['white', 'clean'],
].map(([id, paper]) => Object.freeze({ id, paper, hex: paper === 'clean' ? '#ffffff' : PAPER[paper] })));

// White is no color: the area of a coloring picture is empty.
export const WHITE = '#ffffff';

export function colorById(id) {
  return PALETTE.find((c) => c.id === id) || null;
}

export function colorByHex(hex) {
  return PALETTE.find((c) => c.hex === hex) || null;
}
