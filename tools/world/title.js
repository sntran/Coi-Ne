// The pictures of the title screen: the name "Coi Nè" in letters of clay, and Sỏi who waves, jumps, and runs.

import { C, clamp, smooth } from './lib.js';
import { Clay, stamp } from './clay.js';

const PI = Math.PI;
/** Points on a circle, from an angle to an angle, in degrees. */
const arc = (x, y, r, from, to, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * PI) / 180; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });

// The lines of each letter. The base line is y = 0, a small letter is 1.1 high, and a large letter is 1.62 high.
const R = 0.21;
export const LETTERS = {
  c: { x: 0, color: ['#ff6a4d', '#e2352c'], lines: [arc(0.62, 0.81, 0.6, 52, 308)] },
  o: { x: 1.62, color: ['#ffd044', '#f59a1c'], lines: [arc(0.55, 0.62, 0.42, 0, 360, 30)] },
  i: { x: 2.98, color: ['#8fd052', '#3f9a3c'], lines: [[[0.21, 0.21], [0.21, 1.0]]], dot: [0.21, 1.5], leaves: true },
  n: { x: 4.3, color: ['#5fc0ee', '#1f78c4'], lines: [[[0.21, 0.21], [0.21, 1.41], [1.05, 0.21], [1.05, 1.41]]] },
  e: { x: 5.78, color: ['#ff9ac0', '#e4508c'], lines: [[[0.2, 0.64], [0.9, 0.64], ...arc(0.55, 0.62, 0.42, 6, 318, 26)]], mark: [[0.3, 1.78], [0.64, 1.53]] },
};
/** The width of the word. */
export const WORD = 6.92;

/** One letter at its place in the word: soft clay on a white edge. */
export function letter(b, id) {
  const { x, color: [light, deep], lines, dot, mark, leaves } = LETTERS[id], c = new Clay(), back = new Clay();
  const tint = (px, py) => C(deep).lerp(C(light), clamp(smooth(-0.1, 1.5, py)));
  const each = [...lines.map((pts) => [pts, R]), ...(mark ? [[mark, R * 0.82]] : [])];
  for (const [pts, r] of each) {
    c.limb(pts.map(([px, py]) => [x + px, py, 0, r]), tint, { k: 0.02, gloss: 0.75 });
    back.limb(pts.map(([px, py]) => [x + px, py, -0.16, r + 0.11]), '#fffaf0', { k: 0.05, gloss: 0.2, flat: 0.62 });
  }
  if (dot) { c.ball([x + dot[0], dot[1], 0], 0.235, tint, { k: 0.02, gloss: 0.75 }); back.ball([x + dot[0], dot[1], -0.16], [0.345, 0.345, 0.2], '#fffaf0', { k: 0.05, gloss: 0.2 }); }
  stamp(b, back.mesh(0.03));
  stamp(b, c.mesh(0.022));
  if (leaves) b.glossy(0.35, () => { for (const q of [-1, 1]) for (const under of [0, 1]) b.sheet(14, 8, (t, u) => { const w = (u - 0.5) * 2, W = 0.16 * Math.sin(PI * clamp(t * 0.92 + 0.06)); return [x + dot[0] + q * t * 0.42, dot[1] + 0.22 - under * 0.008 + 0.2 * Math.sin(t * 2.1) - w * W * 0.8, 0.02 + w * W * 0.7]; }, (t, u) => C(under ? '#4f8a38' : '#86c94e').multiplyScalar(Math.abs(u - 0.5) < 0.1 ? 1.2 : 1), { flip: under ? q < 0 : q > 0 }); });
}

/** How Sỏi stands in each picture (see puppy in soi.js). */
export const TITLE_SOI = {
  'wave-a': { mood: 'happy', turn: -0.14, wave: 0 },
  'wave-b': { mood: 'happy', turn: -0.06, wave: 1 },
  joy: { mood: 'happy', turn: -0.1, shut: 'joy', wave: 0.5, both: true },
  'run-a': { mood: 'happy', pose: 'stand', step: 1, turn: -0.3 },
  'run-b': { mood: 'happy', pose: 'stand', step: -1, turn: -0.3 },
};
