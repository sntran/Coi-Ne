// The room of the child: an empty room, and the things that the child puts into it.

import * as T from 'three';
import { C, rr, pickOf, clamp, smooth, tiles } from './lib.js';
import * as K from './people.js';
import * as H from './houses.js';
import { puppy } from './soi.js';

const PI = Math.PI; const shape = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const starPts = (R, r, n = 5) => Array.from({ length: n * 2 }, (_, k) => { const q = k % 2 ? r : R, t = PI / 2 + (k * PI) / n; return [Math.cos(t) * q, Math.sin(t) * q]; });
/** A wooden post on a stone, as on the veranda of the house. */
const WOOD = '#8d5b3a', DARK = '#7a4d31', LIGHT = '#a87650';
/** A basket of bamboo for the toys. */
function basket(b) {
  for (let k = 0; k < 6; k++) b.box(1.02 + k * 0.022, 0.085, 0.68 + k * 0.022, k % 2 ? '#d2ab69' : '#c0954f', [0, 0.05 + k * 0.08, 0], { round: 0.04, seg: 3 });
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) b.box(0.05, 0.48, 0.03, '#e0bf80', [-0.46 + k * 0.115, 0.25, s * 0.385], { round: 0.014, r: [s * 0.1, 0, 0] });
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) b.box(0.03, 0.48, 0.05, '#e0bf80', [s * 0.555, 0.25, -0.28 + k * 0.112], { round: 0.014, r: [0, 0, -s * 0.1] });
  b.box(1.2, 0.07, 0.84, '#a87a3e', [0, 0.5, 0], { round: 0.035, seg: 3 }); b.box(1.04, 0.05, 0.68, '#6b4a2c', [0, 0.52, 0], { round: 0.02 });
}
export const things = {
  // A wooden bed with a reed mat, a round bolster, and a blanket with red squares (khăn rằn).
  bed(b) {
    const leg = [[0.02, 0], [0.09, 0.02], [0.07, 0.16], [0.1, 0.3], [0.075, 0.5], [0.075, 1.05], [0.1, 1.12], [0.06, 1.2], [0.09, 1.28], [0.02, 1.36]];
    for (const x of [-1, 1]) { b.lathe(leg, WOOD, [x * 0.88, 0, -1.3], { seg: 16 }); b.lathe(leg.map(([r, y]) => [r, y * 0.68]), WOOD, [x * 0.88, 0, 1.3], { seg: 16 }); }
    for (const [z, y, n] of [[-1.3, 1.0, 7], [1.3, 0.74, 7]]) { b.box(1.72, 0.12, 0.09, DARK, [0, y, z], { round: 0.04 }); b.box(1.72, 0.1, 0.08, DARK, [0, 0.5, z], { round: 0.03 }); for (let k = 0; k < n; k++) b.lathe([[0.02, 0], [0.04, 0.06], [0.025, 0.14], [0.045, 0.24], [0.025, 0.34], [0.03, 0.42]].map(([r, q]) => [r, (q / 0.42) * (y - 0.5)]), LIGHT, [-0.66 + k * 0.22, 0.5, z], { seg: 10 }); }
    for (const x of [-1, 1]) b.box(0.09, 0.2, 2.55, WOOD, [x * 0.86, 0.46, 0], { round: 0.03 });
    b.box(1.66, 0.2, 2.48, '#fbefd6', [0, 0.57, 0], { round: 0.08, seg: 4 });
    // The mat: reed, with a border and a flower in the middle.
    b.box(1.68, 0.03, 2.44, '#ecd49a', [0, 0.685, 0], { round: 0.012, vary: 0 });
    for (const x of [-1, 1]) { b.box(0.1, 0.012, 2.44, '#c4473a', [x * 0.76, 0.702, 0], { round: 0.004 }); b.box(0.035, 0.012, 2.44, '#3f8f8c', [x * 0.665, 0.702, 0], { round: 0.004 }); }
    for (let k = 0; k < 30; k++) b.box(1.28, 0.006, 0.014, '#d9bb7c', [0, 0.7, -1.16 + k * 0.08], { round: 0.002, seg: 1 });
    for (let k = 0; k < 8; k++) b.slab(shape([[0, 0.06], [0.07, 0.17], [0, 0.3], [-0.07, 0.17]]), 0.006, k % 2 ? '#3f8f8c' : '#c4473a', { p: [0, 0.702, 0.02], r: [-PI / 2, 0, (k * PI) / 4], bevel: 0 });
    b.box(0.72, 0.22, 0.44, '#fffaf0', [-0.4, 0.8, -0.96], { round: 0.1, seg: 5, r: [0.2, 0, 0] }); b.box(0.72, 0.22, 0.44, '#e2705a', [0.4, 0.8, -0.96], { round: 0.1, seg: 5, r: [0.2, 0, 0] });
    b.cyl(0.13, 0.13, 1.3, '#5aa7a0', [0, 0.82, -0.56], { r: [0, 0, PI / 2], seg: 22 }); for (const x of [-1, 1]) b.ball(0.13, '#f2c26a', [x * 0.65, 0.82, -0.56], { s: [0.5, 1, 1], seg: 18, rows: 12 });
    for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) b.box(0.135, 0.13, 0.135, (i + j) % 2 ? '#c4473a' : '#fff4de', [-0.74 + i * 0.1345, 0.76, 0.52 + j * 0.13], { round: 0.03, seg: 2, vary: 0.02 });
    for (const x of [-1, 1]) for (let j = 0; j < 5; j++) for (let k = 0; k < 2; k++) b.box(0.05, 0.135, 0.135, (j + k) % 2 ? '#c4473a' : '#fff4de', [x * 0.85, 0.69 - k * 0.13, 0.52 + j * 0.13], { round: 0.022, seg: 2, vary: 0.02 });
  },
  chair(b) {
    b.box(0.62, 0.08, 0.58, WOOD, [0, 0.52, 0], { round: 0.035 }); b.box(0.54, 0.03, 0.5, '#ddb878', [0, 0.565, 0], { round: 0.012 }); for (let k = 0; k < 6; k++) b.box(0.5, 0.012, 0.03, '#c49a58', [0, 0.583, -0.2 + k * 0.08], { round: 0.005 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.lathe([[0.02, 0], [0.045, 0.02], [0.032, 0.14], [0.05, 0.28], [0.036, 0.4], [0.045, 0.5]], DARK, [x * 0.25, 0, z * 0.23], { seg: 12 });
    for (const x of [-1, 1]) b.cyl(0.035, 0.04, 0.7, DARK, [x * 0.26, 0.88, -0.27], { seg: 10, r: [-0.09, 0, 0] });
    b.tube([[-0.3, 1.2, -0.31], [0, 1.28, -0.32], [0.3, 1.2, -0.31]], 0.05, WOOD, { n: 12, seg: 10 }); b.box(0.5, 0.06, 0.05, WOOD, [0, 0.74, -0.27], { round: 0.02 }); for (let k = 0; k < 4; k++) b.lathe([[0.012, 0], [0.028, 0.08], [0.016, 0.2], [0.03, 0.32], [0.014, 0.46]], LIGHT, [-0.165 + k * 0.11, 0.76, -0.285], { seg: 9 });
  },
  table(b) {
    b.cyl(0.74, 0.74, 0.07, WOOD, [0, 0.64, 0], { seg: 44 }); b.ring(0.73, 0.035, DARK, [0, 0.64, 0], { r: [PI / 2, 0, 0], seg: 44 }); b.cyl(0.52, 0.52, 0.012, LIGHT, [0, 0.68, 0], { seg: 40 }); b.cyl(0.6, 0.56, 0.1, DARK, [0, 0.56, 0], { seg: 36 });
    for (let k = 0; k < 4; k++) { const a = (k * PI) / 2 + 0.78, c = Math.cos(a), s = Math.sin(a); b.tube([[c * 0.42, 0.56, s * 0.42], [c * 0.54, 0.38, s * 0.54], [c * 0.42, 0.16, s * 0.42], [c * 0.52, 0.03, s * 0.52]], 0.05, WOOD, { n: 12, seg: 10 }); }
  },
  // A stand of wood with a silk lantern.
  lamp(b) {
    b.cyl(0.24, 0.28, 0.07, DARK, [0, 0.035, 0], { seg: 26 }); b.lathe([[0.02, 0.05], [0.07, 0.1], [0.035, 0.22], [0.04, 0.9], [0.055, 0.95], [0.035, 1.0], [0.035, 1.5]], WOOD, [0, 0, 0], { seg: 14 });
    b.tube([[0, 1.48, 0], [0.03, 1.66, 0], [0.18, 1.72, 0], [0.3, 1.66, 0], [0.32, 1.58, 0]], 0.03, WOOD, { n: 14, seg: 9 }); H.lantern(b, 0.32, 1.18, 0, 1.08, '#f2a93b');
  },
  // A rug of sedge: rings of a braid.
  rug(b) {
    const c = ['#e6cb8f', '#e6cb8f', '#c4473a', '#e6cb8f', '#3f8f8c', '#e6cb8f', '#e6cb8f', '#f0b84c', '#c4473a', '#e6cb8f', '#e6cb8f', '#3f8f8c', '#e6cb8f', '#e6cb8f'];
    b.cyl(1.52, 1.52, 0.03, '#cfae6e', [0, 0.015, 0], { seg: 64 });
    c.forEach((q, i) => { const r = 1.47 - i * 0.108, n = Math.max(5, Math.round((r * PI * 2) / 0.19)); for (let k = 0; k < n; k++) { const a = ((k + (i % 2) / 2) / n) * PI * 2; b.ball(0.1, q, [Math.cos(a) * r, 0.035, Math.sin(a) * r], { s: [0.52, 0.28, 1.04], r: [0, -a + 0.35, 0], seg: 10, rows: 7, vary: 0.07 }); } });
  },
  hammock(b) { for (const s of [-1, 1]) { b.tube([[s * 1.35, 0.05, -0.45], [s * 1.35, 0.1, 0], [s * 1.35, 0.05, 0.45]], 0.05, DARK, { n: 6 }); b.tube([[s * 1.35, 0.08, 0], [s * 1.42, 0.8, 0], [s * 1.25, 1.55, 0]], 0.055, WOOD, { n: 10 }); } b.tube([[-1.35, 0.08, 0], [0, 0.06, 0], [1.35, 0.08, 0]], 0.05, DARK, { n: 6 }); const col = ['#c4473a', '#f8efdc', '#3f8f8c', '#f0b84c', '#f8efdc']; const f = (a, q) => { const x = (a * 2 - 1) * 1.05, w = 0.5 * Math.sin(PI * clamp(a * 0.9 + 0.05)) ** 0.6; return [x, 0.62 + 0.72 * Math.abs(a * 2 - 1) ** 2.1 + 0.34 * (q * 2 - 1) ** 2 * Math.sin(PI * a), (q * 2 - 1) * w]; }; b.sheet(30, 20, f, (a, q) => C(col[Math.floor(q * 9.99) % 5]), { up: true, cell: true }); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const p = f(s > 0 ? 1 : 0, k / 4); b.tube([p, [s * 1.25, 1.5, 0]], 0.012, '#f8efdc', { n: 3, seg: 5 }); } },
  shelf(b) { const w = '#8d5b3a'; for (const x of [-0.95, 0.95]) b.box(0.1, 2.0, 0.5, w, [x, 1.0, 0], { round: 0.03 }); for (const y of [0.08, 0.7, 1.32, 1.96]) b.box(1.9, 0.09, 0.52, '#a06a42', [0, y, 0], { round: 0.03 }); b.box(1.86, 1.9, 0.05, '#6b4329', [0, 1.0, -0.22], { round: 0.01 }); const cs = ['#e2705a', '#5aa7a0', '#f2c26a', '#7f9fcf', '#8fb87a', '#b58ac2']; let x = -0.82; for (let k = 0; k < 9; k++) { const t = rr(0.06, 0.1), h = rr(0.34, 0.46); b.box(t, h, 0.3, cs[k % 6], [x + t / 2, 0.75 + h / 2, 0.02], { round: 0.015, r: [0, 0, k === 8 ? -0.2 : 0] }); x += t + 0.012; }
    b.at(0.52, 0.75, 0.05, 0, 0.36, () => H.statue(b, 0, 0, 0, 0.85)); b.at(-0.5, 1.37, 0.04, 0.3, 0.27, () => puppy(b, 0, 0, 0, 0, 1)); b.at(0.1, 1.38, 0.05, 0, 0.34, () => H.drum(b, 0, -0.1, 0, 1)); b.at(0.62, 1.37, 0.05, 0, 0.2, () => K.duck(b, 0, 0.1, 0, 0.5, 2)); b.box(0.52, 0.4, 0.36, '#6aa9c4', [-0.55, 0.33, 0.04], { round: 0.05 }); b.box(0.52, 0.4, 0.36, '#f0a56a', [0.12, 0.33, 0.04], { round: 0.05 }); b.ball(0.18, '#e2503c', [0.62, 0.31, 0.06], { seg: 22, rows: 16 }); b.ring(0.18, 0.012, '#fff', [0.62, 0.31, 0.06], { r: [0.5, 0.4, 0] });
    b.at(-0.55, 2.0, 0, 0, 1, () => things.plant(b, 0.5)); for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; b.box(0.09, 0.03, 0.04, '#fffdf2', [0.42 + Math.cos(a) * 0.25, 2.03, Math.sin(a) * 0.21], { r: [0, -a + PI / 2, 0], round: 0.01, vary: 0 }); } },
  plant(b, s = 1) { b.at(0, 0, 0, 0, s, () => { b.lathe([[0.02, 0], [0.24, 0], [0.33, 0.42], [0.36, 0.44], [0.36, 0.5], [0.3, 0.5], [0.28, 0.44]], '#e9efe9', [0, 0, 0], { seg: 26 }); b.ring(0.31, 0.02, '#3f7fb5', [0, 0.3, 0], { r: [PI / 2, 0, 0] }); b.ring(0.28, 0.012, '#3f7fb5', [0, 0.16, 0], { r: [PI / 2, 0, 0] }); b.cyl(0.29, 0.29, 0.02, '#6f4a31', [0, 0.45, 0], { seg: 20 }); for (let k = 0; k < 11; k++) { const a = k * 2.399, L = rr(0.75, 1.15), up = k < 4 ? 1.5 : rr(0.8, 1.25); const g = C(pickOf(['#6fa552', '#85b862', '#5b924a'])); b.sheet(12, 6, (t, u) => { const w = (u - 0.5) * 2, W = 0.17 * Math.sin(PI * clamp(t * 0.95 + 0.03)) ** 0.8; return [Math.cos(a) * L * t * 0.72 - Math.sin(a) * w * W, 0.45 + up * L * t - 0.75 * L * t * t - Math.abs(w) * 0.03, Math.sin(a) * L * t * 0.72 + Math.cos(a) * w * W]; }, (t, u) => g.clone().multiplyScalar(Math.abs(u - 0.5) < 0.12 ? 1.25 : 1), { up: true }); } }); },
  // The model has no clear glass. So the water, the sand, the plants, and the fish are colors on the ball, as you see them
  // through the glass. There is a fish on each of four sides, so that each turn shows one.
  fishbowl(b) {
    const mix = (c, to, k) => c.lerp(C(to), clamp(k)), inside = (d, soft = 0.03) => smooth(soft, -soft, d);
    const paint = (x, y, z) => {
      const c = mix(C('#cfeaf0'), '#86cbdc', smooth(0.6, 0.54, y)), wide = Math.sqrt(Math.max(0, 1 - y * y)), turn = Math.atan2(x, z) - 0.72 + PI * 4;
      const side = Math.round(turn / (PI / 2)), u = (turn - (side * PI) / 2) * wide, v = y - 0.02 - (side % 2) * 0.06;
      mix(c, '#e8cf9a', smooth(-0.56, -0.62, y + 0.03 * Math.sin(u * 9)));
      for (const k of [-1, 1]) for (const [d, h] of [[0.56, 0.15], [0.66, -0.1]]) mix(c, '#5da35a', inside(Math.abs(u - k * (d + 0.03 * Math.sin(y * 12))) - 0.035 * clamp((h - y) * 5), 0.012) * smooth(-0.72, -0.62, y));
      const tail = Math.max(Math.abs(v) - (u - 0.16) * 0.72, u - 0.46), body = Math.hypot(u / 0.3, v / 0.19) - 1;
      mix(c, '#e2503c', inside(tail, 0.018)); mix(c, '#f58a3c', inside(body, 0.08)); mix(c, '#ffe0b0', inside(Math.hypot((u + 0.02) / 0.2, (v + 0.1) / 0.06) - 1, 0.3) * 0.7);
      return mix(mix(c, '#ffffff', inside(Math.hypot(u + 0.17, v - 0.035) - 0.052, 0.012)), '#1d1a1a', inside(Math.hypot(u + 0.18, v - 0.035) - 0.032, 0.012));
    };
    b.ball(1, paint, [0, 0.26, 0], { s: [0.27, 0.232, 0.27], seg: 320, rows: 220, vary: 0 }); b.ring(0.17, 0.022, '#e6f5f6', [0, 0.485, 0], { r: [PI / 2, 0, 0], seg: 40 });
    b.ball(0.155, '#a9dbe6', [0, 0.468, 0], { s: [1, 0.12, 1], seg: 30, rows: 12 }); b.ball(0.035, '#ffffff', [0.035, 0.4, 0.2], { s: [1.6, 0.8, 0.4], r: [-0.6, 0.2, 0.3], seg: 14, rows: 9 });
  },
  star(b) { b.slab(shape(starPts(0.62, 0.26)), 0.09, '#e2503c', { p: [0, 0, 0] }); b.slab(shape(starPts(0.4, 0.17)), 0.13, '#f9cf4e', { p: [0, 0, -0.02] }); b.ring(0.64, 0.02, '#5aa7a0', [0, 0, 0.04], { seg: 40 }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.box(0.03, 0.34, 0.012, ['#f9cf4e', '#5aa7a0', '#e98a6d'][k], [s * 0.4 + (k - 1) * 0.05, -0.72, 0.03], { r: [0, 0, (k - 1) * 0.1] }); },
  frame(b, kind) { b.box(1.0, 0.8, 0.07, '#7a4d31', [0, 0, 0], { round: 0.03 }); b.box(0.9, 0.7, 0.03, '#e3b14f', [0, 0, 0.028], { round: 0.01 }); b.box(0.86, 0.66, 0.03, kind ? '#cfe6ee' : '#fff6e0', [0, 0, 0.035], { round: 0.01 }); if (kind) { b.box(0.86, 0.22, 0.01, '#8dbb66', [0, -0.22, 0.054], { round: 0.004 }); b.box(0.3, 0.2, 0.012, '#f0c56a', [0.02, -0.08, 0.058], { round: 0.004 }); b.slab(shape([[-0.22, 0], [0.22, 0], [0, 0.18]]), 0.006, '#d0694a', { p: [0.02, 0.02, 0.058], bevel: 0 }); b.ball(0.07, '#f9cf4e', [-0.29, 0.2, 0.054], { s: [1, 1, 0.1] }); } else { b.ball(0.17, '#f08a4c', [-0.04, 0, 0.054], { s: [1.25, 0.8, 0.08], seg: 24 }); b.slab(shape([[0.14, 0], [0.32, 0.13], [0.32, -0.13]]), 0.006, '#e2503c', { p: [0, 0, 0.054], bevel: 0 }); b.ball(0.022, '#222', [-0.15, 0.03, 0.068], { s: [1, 1, 0.3], seg: 8, rows: 6 }); for (let k = 0; k < 3; k++) b.ball(0.025, '#8fc7da', [-0.32, 0.08 + k * 0.08, 0.055], { s: [1, 1, 0.2], seg: 10, rows: 8 }); } },
  drum(b) { H.drum(b, 0, 0, 0, 1.0); },
  cat(b) { K.cat(b, 0, 0, 0, 0.2, 1.25); },
  toys(b) { basket(b); b.ball(0.24, '#e2503c', [-0.25, 0.62, 0.05], { seg: 26, rows: 18 }); b.ring(0.24, 0.016, '#fff', [-0.25, 0.62, 0.05], { r: [0.5, 0.4, 0] }); b.box(0.3, 0.3, 0.3, '#f9cf4e', [0.2, 0.6, 0.12], { r: [0.3, 0.6, 0.1], round: 0.04 }); b.box(0.26, 0.26, 0.26, '#8fb87a', [0.36, 0.62, -0.16], { r: [0.1, 0.2, 0.5], round: 0.04 }); b.cone(0.16, 0.4, '#b58ac2', [0.05, 0.7, -0.18], { r: [0.2, 0, -0.3] }); },
  kite(b) { K.kite(b, 0, 0, 0, 0, 0.62, '#e2503c', '#f9cf4e'); },
  clock(b) { b.cyl(0.42, 0.42, 0.1, '#7a4d31', [0, 0, 0], { r: [PI / 2, 0, 0], seg: 40 }); b.cyl(0.37, 0.37, 0.03, '#e3b14f', [0, 0, 0.045], { r: [PI / 2, 0, 0], seg: 40 }); b.cyl(0.35, 0.35, 0.04, '#fffaf0', [0, 0, 0.05], { r: [PI / 2, 0, 0], seg: 40 }); for (let k = 0; k < 12; k++) { const a = (k * PI) / 6; b.ball(k % 3 ? 0.02 : 0.034, k % 3 ? '#8a6a58' : '#e2503c', [Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0.075], { s: [1, 1, 0.4], seg: 10, rows: 7 }); } b.box(0.045, 0.2, 0.03, '#4a2f28', [0, 0.08, 0.085], { round: 0.012 }); b.box(0.2, 0.04, 0.03, '#4a2f28', [0.08, 0, 0.09], { round: 0.012 }); b.ball(0.035, '#e2503c', [0, 0, 0.1], { seg: 12, rows: 8 }); },
};

/** The things that stand on the floor: [name, size]. A tap turns a thing. */
export const FLOOR = { bed: 0.92, rug: 0.8, lamp: 1, plant: 1, table: 1, chair: 1, shelf: 0.85, toys: 1, hammock: 0.8, drum: 1, fishbowl: 1.5, cat: 1 };
/** The things that hang on a wall: [name, size]. */
export const WALL = { star: 0.8, frame: 1, clock: 0.9, kite: 1 };

/** Half of the width (x) and half of the depth (z) of the room, and its height. */
export const ROOM = { x: 2.6, z: 2.3, high: 2.7 };
/** The free parts of the two walls, for the things that hang: from and to, from the left to the right. The window and the door are not free. */
export const FREE_WALL = { back: [-2.1, -0.35], left: [0.05, 1.75], low: 1.15, top: 2.2 };
/** The ground around the house is lower than the floor. */
export const PLINTH = 0.44;

/**
 * The room with no things: the inside of the house of the child (see home() in houses.js), with two walls and no roof.
 * It has the same bricks, yellow walls, brown band, dark posts, teal shutters, and roof tiles as the outside.
 */
export function emptyRoom(b) {
  const { x: X, z: Z, high } = ROOM, teal = '#3f8f8c', band = 0.62, plain = { round: 0.001, seg: 1, vary: 0 };
  b.box(X * 2 + 0.62, PLINTH, Z * 2 + 0.62, '#b9a58c', [0, -0.05 - PLINTH / 2, 0], { round: 0.06 }); b.box(X * 2 + 0.7, 0.1, Z * 2 + 0.7, '#cdbb9f', [0, -0.09, 0], { round: 0.04 });
  const nx = 13, nz = 12, sx = (X * 2 + 0.24) / nx, sz = (Z * 2 + 0.24) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.box(sx * 0.95, 0.06, sz * 0.95, pickOf(['#c96f4f', '#bf6547', '#d07b59', '#c46a4b']), [-X - 0.12 + sx * (i + 0.5), -0.03, -Z - 0.12 + sz * (j + 0.5)], { round: 0.016, vary: 0.06 });
  const paint = (x, y) => C('#f2dfb4').lerp(C('#e2c08a'), clamp(0.4 - y * 0.3));
  /** A wall with one hole: [from, to, bottom, top]. */
  const wall = (w, [h0, h1, h2, h3]) => {
    for (const [a, c, y0, y1] of [[-w / 2, h0, 0, high], [h1, w / 2, 0, high], [h0, h1, 0, h2], [h0, h1, h3, high]]) {
      if (c - a < 0.01) continue;
      if (y0 < band && Math.min(y1, band) > y0) b.box(c - a, Math.min(y1, band) - y0, 0.2, '#a9674a', [(a + c) / 2, (y0 + Math.min(y1, band)) / 2, -0.1], plain);
      if (y1 > band) b.box(c - a, y1 - Math.max(y0, band), 0.2, paint, [(a + c) / 2, (y1 + Math.max(y0, band)) / 2, -0.1], plain);
      if (h2 > band || y0 < 0.01) if (!(h2 < 0.01 && a >= h0 && c <= h1)) b.box(c - a, 0.07, 0.06, DARK, [(a + c) / 2, band, 0.02], { round: 0.02 });
    }
    b.box(w + 0.1, 0.2, 0.24, DARK, [0, high - 0.02, -0.06], { round: 0.04 });
  };
  const post = (x, z = 0.04) => { b.box(0.32, 0.14, 0.32, '#d8cbb2', [x, 0.07, z], { round: 0.04 }); b.cyl(0.1, 0.115, high - 0.2, WOOD, [x, high / 2, z], { seg: 16 }); b.box(0.28, 0.1, 0.26, DARK, [x, high - 0.18, z], { round: 0.03 }); };
  /** The tiles of the roof over a wall. The rest of the roof is open, so that we can look in. */
  const eave = (w, free) => {
    // The roof ends with the wall at its free side (free: 1 is the right). At the corner, the two roofs meet.
    const run = 0.95, rise = 0.36, low = w + run * 2, cols = Math.round(low / 0.34), cells = [], end = w / 2 + 0.16;
    for (let c = 0; c < cols; c++) for (let r = 0; r < 3; r++) if (-free * ((c + 0.5) / cols * 2 - 1) * (low / 2 - (run * (r + 0.5)) / 3) < end) cells.push([c, r]);
    b.at(0, high + 0.12 - rise, -0.16 - run, PI, 1, () => tiles(b, { low, high: w, run, rise, sag: 0.02, lift: 0.06, only: cells }));
    b.box(w + 0.3, 0.05, run * 0.98, '#8a5a3a', [free * 0.02, high - rise / 2 + 0.06, -0.16 - run / 2], { round: 0.02, r: [-Math.atan(rise / run), 0, 0] });
    b.tube([[-w / 2 - 0.02, high + 0.17, -0.14], [0, high + 0.17, -0.14], [w / 2 + 0.02, high + 0.17, -0.14]], 0.1, '#a5452f', { n: 12, seg: 12 }); b.ball(0.13, '#c95a3c', [free * (w / 2 + 0.02), high + 0.18, -0.14], { seg: 14, rows: 10 });
  };
  // One leaf of a shutter. It turns on its side: s is 1 for the right leaf.
  const leaf = (x, y, w, h, s, open) => b.at(x, y, 0.05, -s * open, 1, () => { b.box(w, h, 0.06, teal, [s * w / 2, 0, 0], { round: 0.016 }); const n = Math.round(h / 0.13); for (let k = 1; k < n; k++) b.box(w - 0.12, 0.045, 0.045, C(teal).multiplyScalar(1.16), [s * w / 2, -h / 2 + (k * h) / n, 0.035], { round: 0.012, r: [0.5, 0, 0], vary: 0.04 }); });
  // The wall at the back, with a window: wooden bars, and two shutters that are open to the room.
  b.at(0, 0, -Z, 0, 1, () => {
    const [a, c, y0, y1] = [0.78, 1.88, 0.98, 2.1], m = (a + c) / 2, w = c - a;
    wall(X * 2 + 0.24, [a, c, y0, y1]);
    for (const [x, y, ww, h] of [[m, y1 + 0.04, w + 0.22, 0.12], [a - 0.04, (y0 + y1) / 2, 0.12, y1 - y0], [c + 0.04, (y0 + y1) / 2, 0.12, y1 - y0]]) b.box(ww, h, 0.26, WOOD, [x, y, -0.09], { round: 0.025 });
    b.box(w + 0.34, 0.09, 0.4, WOOD, [m, y0 - 0.03, -0.02], { round: 0.03 }); for (let k = 1; k < 6; k++) b.cyl(0.025, 0.025, y1 - y0, DARK, [a + (k * w) / 6, (y0 + y1) / 2, -0.1], { seg: 10 }); b.box(w, 0.05, 0.05, DARK, [m, (y0 + y1) / 2 + 0.1, -0.1], { round: 0.015 });
    leaf(a - 0.09, (y0 + y1) / 2, 0.53, y1 - y0 + 0.04, -1, 0.16); leaf(c + 0.09, (y0 + y1) / 2, 0.53, y1 - y0 + 0.04, 1, 0.16);
    b.at(1.62, y0 + 0.02, 0.06, 0, 0.3, () => things.plant(b, 0.62));
    for (const x of [-X - 0.02, 0.06, X + 0.02]) post(x);
    eave(X * 2 + 0.34, 1);
  });
  // The wall at the left, with a door to the garden.
  b.at(-X, 0, 0, PI / 2, 1, () => {
    const [a, c, y1] = [-1.86, -0.8, 2.08], m = (a + c) / 2, w = c - a;
    wall(Z * 2 + 0.24, [a, c, 0, y1]);
    for (const [x, y, ww, h] of [[m, y1 + 0.05, w + 0.26, 0.14], [a - 0.05, y1 / 2, 0.13, y1], [c + 0.05, y1 / 2, 0.13, y1]]) b.box(ww, h, 0.26, WOOD, [x, y, -0.09], { round: 0.025 });
    b.box(w + 0.1, 0.07, 0.34, DARK, [m, 0.01, -0.1], { round: 0.02 }); b.box(w + 0.5, 0.2, 0.5, '#c8b498', [m, -0.24, -0.5], { round: 0.05 });
    // The two leaves of the door are open to the garden.
    for (const s of [-1, 1]) b.at(s < 0 ? a + 0.02 : c - 0.02, 1.04, -0.2, -s * -1.95, 1, () => { b.box(w / 2, 2.0, 0.06, teal, [-s * w / 4, 0, 0], { round: 0.02 }); for (const f of [-1, 1]) for (const y of [-0.5, 0.46]) b.box(w / 2 - 0.17, 0.72, 0.03, C(teal).multiplyScalar(1.2), [-s * w / 4, y, f * 0.035], { round: 0.02 }); });
    post(-Z - 0.02);
    eave(Z * 2 + 0.34, -1);
  });
  // The edge of the roof at the corner.
  b.tube([[-X - 1.16, high - 0.02, -Z - 1.16], [-X - 0.62, high + 0.04, -Z - 0.62], [-X - 0.16, high + 0.2, -Z - 0.16]], 0.1, '#a5452f', { n: 12, seg: 12 }); b.ball(0.14, '#c95a3c', [-X - 0.14, high + 0.22, -Z - 0.14], { seg: 14, rows: 10 });
}
