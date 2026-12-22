// Pictures of simple shapes in cut paper: circle, square, triangle, rectangle, star, and heart.

import { colorById } from '../logic/colors.js';
import { cut, crayon } from './paper.js';

const SCALE = { small: 0.5, medium: 0.74, big: 1 };

const PATHS = {
  circle: 'M50 8 C73 8 92 27 92 50 C92 73 73 92 50 92 C27 92 8 73 8 50 C8 27 27 8 50 8 Z',
  square: 'M11 11 L89 11 L89 89 L11 89 Z',
  triangle: 'M50 8 L94 88 L6 88 Z',
  rectangle: 'M6 26 L94 26 L94 74 L6 74 Z',
  star: 'M50 6 L61.8 36.2 L94 38.2 L69 58.8 L77.2 90 L50 72.6 L22.8 90 L31 58.8 L6 38.2 L38.2 36.2 Z',
  heart: 'M50 88 C18 66 6 50 6 32 C6 18 17 8 30 8 C39 8 46 13 50 21 C54 13 61 8 70 8 C83 8 94 18 94 32 C94 50 82 66 50 88 Z',
  blob: 'M50 8 C60 8 62 20 70 18 C80 14 90 24 84 34 C80 42 92 46 90 56 C88 66 76 64 74 74 C72 86 58 92 50 84 C42 92 28 86 28 76 C28 66 12 68 10 56 C8 46 20 42 16 34 C10 24 20 14 30 18 C38 20 40 8 50 8 Z',
};
// A few crayon lines on each shape, all in one direction.
const LINES = {
  circle: 'M22 58 L44 80 M22 40 L62 80 M30 30 L48 48', square: 'M20 56 L44 80 M20 34 L66 80 M20 20 L38 38', triangle: 'M34 56 L58 80 M24 66 L38 80 M42 40 L56 54',
  rectangle: 'M14 48 L34 68 M16 32 L52 68 M38 34 L54 50', star: 'M30 62 L44 72 M36 50 L56 66 M44 38 L54 46', heart: 'M22 44 L52 74 M18 26 L58 66 M34 22 L46 34', blob: 'M30 62 L46 78 M24 42 L58 76 M36 30 L52 46',
};
const LINE_COLOR = { white: 'pale', yellow: 'straw', stone: 'pale', pink: 'white', orange: 'yellow', leaf: 'green', red: 'orange', green: 'leaf', deep: 'blue', blue: 'white', purple: 'pink' };

export const shapePath = (shape) => PATHS[shape] || PATHS.circle;

/** An SVG string for a shape item: { shape, color, size }. The color is an id of PALETTE, a name from PAPER, or 'none'. */
export function shapeSvg({ shape = 'circle', color = 'red', size = 'big' } = {}) {
  const paper = color === 'none' ? 'pale' : colorById(color)?.paper || color;
  const k = SCALE[size] ?? 1;
  const t = 50 - 50 * k;
  const lines = color === 'none' ? '' : crayon(LINES[shape] || LINES.circle, LINE_COLOR[paper] || 'pale', 4.5, 0.8);
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <g transform="translate(${t} ${t}) scale(${k})">${cut(shapePath(shape), paper, { step: 9, rough: 1.1, high: 1.6 / k })}${lines}</g></svg>`;
}
