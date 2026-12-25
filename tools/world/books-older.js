// The pictures of the books for older children: Trạng Lường, Bánh chưng bánh giầy, Vừa gà vừa chó, and Chú Cuội cung trăng.
// The camera and the lengths are the same as in tools/world/books.js. That file gives its own small functions here (kit).

import { T, C, rr, pickOf, clamp, mix, smooth, reseed, noise, fbm, leaves } from './lib.js';
import { Clay, stamp } from './clay.js';
import * as F from './figures.js';
import * as N from './nature.js';
import { flame, basket } from './tet.js';

const PI = Math.PI, FLAT = PI / 2, len = Math.hypot;
const INK = '#1d1512', GOLD = '#f0b42c', RED = '#d42a22', IRON = '#7c838c';

export function olderPictures({ grown, bird, big, man, small, air, plate, grassAt, tufts, shapeOf, crown }) {
  const fruit = (b, x, y, z, r) => { b.glossy(0.35, () => b.ball(r, (px, py, pz) => C('#c9d24a').lerp(C('#eadb62'), clamp(noise(px * 9 + 4, py * 9 + pz * 5) * 0.9)).multiplyScalar(0.9 + 0.12 * noise(px * 40, py * 40 + pz * 30)), [x, y, z], { s: [1, 0.95, 1], seg: 60, rows: 44, vary: 0 })); b.tube([[x, y + r * 0.9, z], [x + 0.02, y + r * 1.12, z]], 0.03, '#6f7f34', { n: 4, seg: 8 }); for (const q of [-1, 1]) b.sheet(14, 8, (t, u) => { const w = (u - 0.5) * 0.24 * Math.sin(PI * clamp(0.06 + t * 0.9)); return [x + q * (0.02 + t * 0.34), y + r * 1.08 + 0.12 * Math.sin(t * 2.6) - 0.05 * t, z + w + 0.06]; }, (t, u) => C('#4f8f3a').lerp(C('#a5cf5c'), Math.abs(u - 0.5) < 0.07 ? 0.7 : 0.15), { up: true }); };
  const pomelo = (b) => fruit(b, 0, 0.5, 0, 0.5);
  /** A block of earth with a deep hole. The front is cut, so that the child sees the inside. */
  const hole = (b) => {
    const W = 4.4, H = 3.7, R = 0.74, low = 0.33, c = new Clay();
    c.part((x, y, z) => { const e = Math.max(Math.abs(x) - W / 2 + 0.2, Math.abs(y - H / 2) - H / 2 + 0.2, Math.abs(z + 0.7) - 0.75 + 0.2); return Math.max(e, 0) + Math.min(e, 0) - 0.2 - 0.03 * Math.sin(y * 5 + x) * Math.sin(x * 3.1); }, [[-W / 2 - 0.1, -0.05, -1.5], [W / 2 + 0.1, H + 0.05, 0.1]], (x, y, z) => (y > H - 0.16 ? grassAt(x, z) : C('#a8764a').lerp(C(['#8f5f3a', '#b98654', '#9a6a42'][Math.floor((y + 0.12 * Math.sin(x * 2.2)) / 0.62) % 3]), 0.75).multiplyScalar(0.88 + 0.24 * noise(x * 6, y * 8))), { k: 0.001 });
    c.cut((x, y, z) => Math.max(Math.abs(x) - R - 0.02 * Math.sin(y * 3), low - y, z < -0.6 ? len(x, z + 0.6) - R : -1), '#5f3f2a', { k: 0.03, edge: 0.03 });
    stamp(b, c.mesh(0.03)); b.box(W - 0.5, H - 0.2, 0.12, '#4a2f20', [0, H / 2 - 0.05, -1.36], { round: 0.02, vary: 0 }); reseed(4);
    for (let i = 0; i < 26; i++) { const q = i % 2 ? 1 : -1; b.ball(rr(0.05, 0.13), pickOf(['#c9b59a', '#9a8a78', '#d8c4a4']), [q * rr(0.95, 2.05), rr(0.2, 3.3), 0.02], { s: [1, 0.8, 0.5], seg: 12, rows: 9 }); }
    b.at(0, H, -0.7, 0, 1, () => { for (const q of [-1, 1]) b.at(q * 1.5, 0, 0, 0, 1, () => tufts(b, 1.3, 1.3, 0, 26, 3 + q)); });
  };
  /** A wooden bucket. top: the color of what is in it. */
  const bucket = (top, gloss) => (b) => {
    b.lathe([[0.02, 0], [0.4, 0], [0.52, 0.78], [0.46, 0.78], [0.44, 0.62], [0.02, 0.62]], (x, y, z) => { const a = (Math.atan2(z, x) / (2 * PI)) * 14, k = Math.abs(a - Math.round(a)); return C(['#b9814c', '#c8925a', '#a97342'][Math.abs(Math.floor(a)) % 3]).multiplyScalar(k > 0.46 ? 0.7 : 1); }, [0, 0, 0], { seg: 84, vary: 0 });
    b.glossy(1.4, () => { for (const [y, r] of [[0.14, 0.43], [0.62, 0.505]]) b.ring(r, 0.025, IRON, [0, y, 0], { r: [FLAT, 0, 0], seg: 60, vary: 0 }); });
    b.glossy(gloss, () => b.ball(0.46, top, [0, 0.66, 0], { s: [1, gloss ? 0.14 : 0.42, 1], seg: 44, rows: 22, vary: 0 }));
    b.tube([[-0.5, 0.74, 0], [-0.36, 1.12, 0], [0, 1.28, 0], [0.36, 1.12, 0], [0.5, 0.74, 0]], 0.028, '#8a6a42', { n: 30, seg: 8 });
  };
  const pole = (b) => { b.glossy(0.4, () => { for (let i = 0; i < 6; i++) b.cyl(0.08, 0.085, 0.43, (x, y) => C('#b5a04c').lerp(C('#dccb78'), clamp(y * 2 + 0.4)), [0, 0.22 + i * 0.44, 0], { seg: 18, rows: 6 }); for (let i = 1; i < 6; i++) b.ring(0.086, 0.014, '#8a7434', [0, i * 0.44, 0], { r: [FLAT, 0, 0], seg: 26 }); }); };

  // ---- People ----

  const child = (o = {}) => (b) => b.at(0, 0, 0, 0, 1.06, () => F.person(b, { who: 'child', cloth: { top: '#8a5a3c', low: '#3f342e', kind: 'baba', print: false, trim: '#c9a45c' }, hair: { style: 'short' }, ...o }));
  const UP = [[-0.42, 1.55, 0.1], [0.42, 1.55, 0.1]];
  /** The hat of a mandarin, with two long wings (mũ cánh chuồn). */
  const winged = (color) => (b, Y, L) => { b.glossy(0.35, () => { b.lathe([[0.31 * L, 0], [0.33 * L, 0.03], [0.32 * L, 0.2], [0.02, 0.23]], color, [0, Y + 0.17 * L, -0.02], { seg: 50, vary: 0 }); b.ball(0.22 * L, color, [0, Y + 0.42 * L, -0.1 * L], { s: [1, 0.95, 0.8], seg: 30, rows: 22, vary: 0 }); }); b.glossy(1.6, () => { b.ring(0.33 * L, 0.018, GOLD, [0, Y + 0.2 * L, -0.02], { r: [FLAT, 0, 0], seg: 50, vary: 0 }); b.ball(0.055 * L, GOLD, [0, Y + 0.33 * L, 0.3 * L], { s: [1, 1.2, 0.5], seg: 18, rows: 12, vary: 0 }); }); for (const q of [-1, 1]) b.sheet(24, 8, (t, u) => { const w = (u - 0.5) * 0.17 * L * Math.sin(PI * clamp(0.12 + t * 0.8)) ** 0.5; return [q * (0.26 + t * 0.5) * L, Y + 0.3 * L + w - 0.05 * t * t, -0.06 * L]; }, (t, u) => C(color).lerp(C(GOLD), Math.abs(u - 0.5) > 0.4 ? 0.8 : 0), { flip: q < 0 }); };
  const scholar = (o = {}) => grown({ cloth: { top: '#2f7a4c', low: '#fff8ea', kind: 'aodai', trim: GOLD }, hair: { style: 'short' }, beard: '#2a1c17', over: winged('#231a1c'), mood: 'smile', ...o }, 1);
  const envoy = (o = {}) => grown({ young: false, cloth: { top: '#3a5fae', low: '#2a2a3a', kind: 'aodai', trim: '#ffd98a' }, hair: { style: 'short', color: '#3a2c26' }, beard: '#3a2c26', over: winged('#8f2430'), ...o }, 0.97);
  const lieu = (o = {}) => grown({ cloth: { top: '#a8794c', low: '#4a382c', kind: 'baba', print: false, trim: '#e8cf8a' }, hair: { style: 'short' }, over: crown(['#c9a45c', '#8fae5a'], '#8a5a34', 5, 0.36), mood: 'smile', ...o }, 0.95);
  const granny = (o = {}) => grown({ young: false, cloth: { top: '#7a4a78', low: '#2f2a30', kind: 'baba', trim: '#e8c8e0' }, hair: { style: 'knot', color: '#d8d4cc' }, mood: 'laugh', ...o }, 0.9);
  const wife = (o = {}) => grown({ cloth: { top: '#d9782f', low: '#3f342e', kind: 'baba', print: false, trim: '#ffe2b0' }, hair: { style: 'bob' }, ...o }, 0.86);
  const CUOI = { cloth: { top: '#4f7a5a', low: '#5a4632', kind: 'baba', print: false, trim: '#d8c48a' }, hair: { style: 'short', color: '#2a1c17' } };
  const cuoi = (o = {}) => grown({ ...CUOI, ...o }, 0.92);
  /** Cuội sleeps on his back, with an arm under the head. */
  const asleep = (b) => { b.box(2.7, 0.05, 1.0, (x, y, z) => C(Math.sin(z * 34) > 0 ? '#e2c582' : '#c9a45c'), [0.05, 0.03, 0.05], { round: 0.02, vary: 0 }); b.at(1.05, 0.36, 0.05, 0, 0.92, () => b.at(0, 0, 0, 0, 1, () => F.person(b, { who: 'elder', young: true, ...CUOI, mood: 'joy', hands: [[-0.16, 1.3, 0.27], [0.24, 1.2, 0.27]] }), 0, FLAT)); };

  // ---- Weights, stones, and paper ----

  const stones = (n) => (b) => { const w = { 1: 0.29, 2: 0.37, 3: 0.44, 5: 0.54 }[n]; basket(b, w, 0.36 + n * 0.012, '#c08a4e'); reseed(n); const k = 5 + n * 3; for (let i = 0; i < k; i++) { const a = i * 2.4, q = Math.sqrt(i / k) * w * 0.78; b.ball(0.12, pickOf(['#9aa0a4', '#b8bcb8', '#858c92']), [Math.cos(a) * q, 0.38 + (1 - q / w) * 0.13, Math.sin(a) * q], { s: [1.1, 0.8, 1], seg: 16, rows: 12 }); } };
  /** A weight of iron with a ring at the top. */
  const weight = (n) => (b) => { const r = { 1: 0.2, 2: 0.25, 5: 0.31, 10: 0.37 }[n], h = r * 1.55; b.glossy(1.3, () => { b.lathe([[0.02, 0], [r, 0], [r * 1.04, 0.05], [r * 0.9, h * 0.86], [r * 0.7, h], [0.02, h]], '#59616b', [0, 0, 0], { seg: 50, vary: 0 }); b.ring(r * 0.3, 0.035, '#8d96a0', [0, h + r * 0.2, 0], { seg: 34, vary: 0 }); }); b.cyl(r * 0.62, r * 0.62, 0.02, GOLD, [0, h * 0.46, r * 0.985], { r: [FLAT - 0.09, 0, 0], seg: 34, vary: 0 }); };
  const sheet = (b) => { b.box(0.075, 0.95, 0.62, (x, y) => C('#fff8e4').multiplyScalar(0.95 + 0.05 * Math.sin(y * 30)), [0, 0.475, 0], { round: 0.015, vary: 0.02 }); b.box(0.02, 0.95, 0.63, '#d9b878', [0.035, 0.475, 0], { round: 0.005, vary: 0 }); };
  /** A wooden boat from the side. The deck is at 1.35, and it is 4.4 long. */
  const boat = (b) => {
    const L = 3.0, D = 1.35, side = (q) => b.sheet(70, 18, (t, u) => { const x = (t - 0.5) * 2 * L, e = Math.abs(t - 0.5) * 2, top = D + 0.62 * e ** 3.2, w = 0.8 * (1 - e ** 3) ** 0.6, low = 0.62 * e ** 3, y = mix(low, top, u); return [x * (0.86 + 0.14 * u), y, q * w * (0.35 + 0.65 * Math.sin(u * FLAT) ** 0.7)]; }, (t, u) => { const k = (u * 6) % 1; return C(u > 0.9 ? '#e2a24a' : '#9a6238').multiplyScalar(k < 0.08 ? 0.72 : 0.94 + 0.1 * noise(t * 40, u * 8)); }, { flip: q > 0 });
    side(1); side(-1);
    b.box(4.7, 0.08, 1.35, (x) => C('#c99258').multiplyScalar(Math.abs(((x * 3.4) % 1 + 1) % 1 - 0.5) > 0.46 ? 0.75 : 1), [0, D - 0.05, 0], { round: 0.02, vary: 0 });
    for (const q of [-1, 1]) { b.glossy(0.4, () => { b.ball(0.2, '#fffaf0', [q * 2.32, 1.42, 0.5], { s: [1.3, 0.9, 0.35], r: [0, q * 0.5, q * 0.25], seg: 24, rows: 16, vary: 0 }); b.ball(0.1, INK, [q * 2.36, 1.42, 0.58], { s: [1, 1, 0.4], seg: 18, rows: 12, vary: 0 }); }); }
  };

  // ---- Cakes ----

  const LEAF = ['#3f7f3c', '#56964a', '#4a8a42'];
  /** Bánh chưng in its leaves, with four strings of bamboo. It stands, and its front looks at the child. */
  const cake = (b) => { const s = 0.54; b.glossy(0.3, () => b.box(s, s, 0.22, (x, y) => C(LEAF[Math.floor(Math.abs(x + y) * 6) % 3]).multiplyScalar(0.88 + 0.16 * Math.abs(Math.sin((x - y) * 40))), [0, s / 2, 0], { round: 0.05, seg: 4, vary: 0.05 })); for (const q of [-0.09, 0.09]) { b.box(0.03, s + 0.02, 0.24, '#f0dfa0', [q, s / 2, 0], { round: 0.01, vary: 0 }); b.box(s + 0.02, 0.03, 0.25, '#f0dfa0', [0, s / 2 + q, 0], { round: 0.01, vary: 0 }); } };
  /** The open cake, from above: sticky rice that the leaves made green. */
  const bigCake = (b) => { const s = 5.4; reseed(7); for (const [a, k] of [[0, 0], [FLAT, 1], [PI, 2], [-FLAT, 0]]) b.at(0, s / 2, -0.32, 0, 1, () => b.sheet(20, 8, (t, u) => [(t - 0.5) * 5.9, 2.2 + u * 0.95 + 0.1 * Math.sin(t * 7), 0.03 * k], (t, u) => C(LEAF[k]).multiplyScalar(0.9 + 0.15 * Math.sin(u * 40)), { flip: true }), 0, a); b.glossy(0.35, () => b.box(s, s, 0.5, (x, y, z) => { const g = noise(x * 13, y * 13), h = noise(x * 5 + 9, y * 5); return C('#9dbb52').lerp(C('#dfe6a2'), g * 0.75).lerp(C('#6f9a3a'), h > 0.72 ? 0.5 : 0); }, [0, s / 2, 0], { round: 0.16, seg: 40, vary: 0 })); for (let i = 0; i < 900; i++) b.ball(0.05, pickOf(['#c9d47a', '#b4c862', '#e6ebb4']), [rr(-2.6, 2.6), s / 2 + rr(-2.6, 2.6), 0.25], { s: [1.5, 0.75, 0.5], r: [0, 0, rr(0, 3)], seg: 8, rows: 6, vary: 0.04 }); };
  const plateOf = (r) => (b) => { b.glossy(0.75, () => b.lathe([[0.02, 0], [r * 0.6, 0], [r * 0.96, 0.1], [r, 0.14], [r * 0.94, 0.14], [r * 0.58, 0.05], [0.02, 0.05]], (x, y, z) => { const q = len(x, z) / r; return C('#fbf8f0').lerp(C('#2f66ad'), q > 0.86 && q < 0.93 ? 0.85 : q > 0.7 && q < 0.8 ? 0.45 * (Math.sin(Math.atan2(z, x) * 16) > 0 ? 1 : 0) : 0); }, [0, 0, 0], { seg: 90, vary: 0 })); };
  /** The tray for the king: the square cakes of the earth, and the round cakes of the sky. */
  const offering = (b) => { b.glossy(0.5, () => { b.cyl(1.25, 1.15, 0.12, '#b8322a', [0, 0.5, 0], { seg: 70, vary: 0 }); b.ring(1.23, 0.045, GOLD, [0, 0.57, 0], { r: [FLAT, 0, 0], seg: 70, vary: 0 }); b.lathe([[0.7, 0], [0.62, 0.06], [0.4, 0.44], [0.02, 0.45]], '#8f241e', [0, 0, 0], { seg: 50, vary: 0 }); }); for (const [x, y, z] of [[-0.62, 0.57, -0.1], [-0.35, 0.57, 0.42], [-0.5, 0.57 + 0.54, 0.05]]) b.at(x, y, z, 0.15, 1, () => cake(b)); for (const [x, y, z] of [[0.42, 0.68, -0.15], [0.62, 0.68, 0.4], [0.5, 0.9, 0.1]]) b.glossy(0.3, () => b.ball(0.33, '#fffaf0', [x, y, z], { s: [1, 0.36, 1], seg: 40, rows: 26, vary: 0 })); };
  /** The pot of the cakes on its fire. open: the lid is away, and the cakes are done. */
  const pot = (open) => (b) => { for (let k = 0; k < 3; k++) { const a = 0.5 + k * 2.094; b.ball(0.24, '#8f897e', [Math.cos(a) * 0.62, 0.16, Math.sin(a) * 0.5], { s: [1, 0.9, 1], seg: 20, rows: 14 }); } for (let k = 0; k < 5; k++) { const a = k * 1.3; b.tube([[Math.cos(a) * 0.95, 0.07, Math.sin(a) * 0.7], [0, 0.14, 0]], 0.065, '#6f4630', { n: 6, seg: 9 }); } if (!open) for (let k = 0; k < 16; k++) { const a = k * 2.4, q = 0.36 + 0.09 * (k % 4); flame(b, Math.cos(a) * q, 0.06, Math.sin(a) * q * 0.8, 0.42, 0.1, a); } b.glossy(1.35, () => { b.lathe([[0.02, 0.36], [0.62, 0.36], [0.72, 0.46], [0.75, 1.42], [0.82, 1.48], [0.76, 1.5], [0.66, 1.46], [0.02, 1.3]], (x, y) => C('#9aa1aa').lerp(C('#3a3433'), smooth(0.95, 0.4, y)), [0, 0, 0], { seg: 70, vary: 0 }); if (!open) { b.lathe([[0.8, 1.5], [0.6, 1.62], [0.12, 1.7], [0.02, 1.7]], '#b4bbc4', [0, 0, 0], { seg: 60, vary: 0 }); b.ball(0.09, '#5a4632', [0, 1.77, 0], { seg: 18, rows: 12, vary: 0 }); } }); if (open) { for (const [x, z, r] of [[-0.32, 0.05, 0.12], [0.3, 0.1, -0.15], [0, -0.25, 0]]) b.at(x, 1.36, z, r, 1, () => cake(b)); } };
  const clockFace = (b) => { const R = 2.7; b.glossy(0.4, () => { b.cyl(R, R, 0.3, '#c8452f', [0, R, -0.18], { r: [FLAT, 0, 0], seg: 120, vary: 0 }); b.ring(R - 0.05, 0.13, '#e8a83c', [0, R, 0], { seg: 120, vary: 0 }); }); b.cyl(R - 0.14, R - 0.14, 0.04, '#fff9e8', [0, R, 0.0], { r: [FLAT, 0, 0], seg: 120, vary: 0 }); for (let k = 0; k < 60; k++) { const a = (k / 60) * PI * 2, big5 = k % 5 === 0; b.box(big5 ? 0.07 : 0.03, big5 ? 0.2 : 0.11, 0.03, big5 ? '#8a5a3c' : '#c9a98a', [Math.sin(a) * 1.63, R + Math.cos(a) * 1.63, 0.03], { r: [0, 0, -a], round: 0.01, vary: 0 }); } };
  /** A hand of the clock. It goes up from the point (0, 0). */
  const hand = (L, w, color, tip) => (b) => b.glossy(0.4, () => { b.slab(shapeOf([[-w * 0.6, -0.28], [w * 0.6, -0.28], [w, L * 0.62], [w * tip, L * 0.66], [0, L], [-w * tip, L * 0.66], [-w, L * 0.62]]), 0.05, color, { bevel: 0.02, vary: 0 }); b.cyl(0.17, 0.17, 0.12, color, [0, 0, 0.03], { r: [FLAT, 0, 0], seg: 40, vary: 0 }); b.cyl(0.08, 0.08, 0.14, GOLD, [0, 0, 0.03], { r: [FLAT, 0, 0], seg: 30, vary: 0 }); });

  // ---- The farm of the grandmother ----

  /** A hen from the side. The child must see her two legs. */
  const hen = (b) => b.at(0, 0, 0, -0.3, 1, () => bird(b, { body: [0, 0.78, 0.46, 0.36], tilt: 0.2, neck: [[0.36, 1.1, 0.2], [0.42, 1.3, 0.17]], head: 0.2, color: '#d9823a', belly: '#f6d49a', headColor: '#e09a4a', beak: ['#f2b03a', 0.2, 0.07], leg: ['#f0a62c', 0.6, 0.045], legs: [-0.14, 0.16], wing: ['#b8602a', '#d07a34'], tail: { n: 5, fan: 0.35, long: 0.5, wide: 0.2, up: -0.75, colors: ['#8a4426', '#b05a2c'] }, eyeR: 0.06, comb: (q, x, y, r) => q.glossy(0.4, () => { for (let i = 0; i < 3; i++) q.ball(0.065, RED, [x + 0.1 - i * 0.09, y + r * 0.95, 0], { s: [1, 1.3, 0.6], seg: 14, rows: 10, vary: 0 }); q.ball(0.055, RED, [x + r * 0.8, y - r * 0.55, 0], { s: [0.8, 1.4, 0.8], seg: 14, rows: 10, vary: 0 }); }) }));
  const chick = (b) => b.at(0, 0, 0, -0.5, 1, () => bird(b, { body: [0, 0.42, 0.32, 0.29], tilt: 0.2, neck: [[0.14, 0.7, 0.2]], head: 0.27, color: '#ffd84a', belly: '#fff0a4', beak: ['#f28a2c', 0.13, 0.06], leg: ['#f28a2c', 0.22, 0.03], legs: [-0.08, 0.1], wing: ['#f6c43a', '#ffd84a'], tail: { n: 3, fan: 0.3, long: 0.16, wide: 0.12, up: -0.5, colors: ['#f6c43a'] }, eyeR: 0.065 }));
  /** Vện, a brown dog with dark stripes. He stands from the side, so that the child sees his four legs. */
  const dog = ({ joy = false } = {}) => (b) => b.at(0, 0, 0, -0.32, 1, () => {
    const c = new Clay(), tan = C('#c98a52'), dark = C('#6f4428'), pale = C('#fff0d8'), coat = (x, y) => tan.clone().lerp(dark, 0.75 * smooth(0.35, 0.75, Math.sin(x * 15 + 1.5 * Math.sin(y * 6))) * smooth(0.78, 0.95, y)).lerp(pale, smooth(0.76, 0.66, y));
    c.ball([-0.05, 0.88, 0], [0.62, 0.3, 0.27], coat, { k: 0.08 }); c.ball([0.34, 0.92, 0], [0.32, 0.34, 0.29], coat, { k: 0.08 });
    for (const [x, z] of [[-0.5, 0.17], [-0.38, -0.17], [0.34, 0.17], [0.46, -0.17]]) { c.limb([[x, 0.8, z, 0.14], [x - 0.02, 0.4, z, 0.085], [x, 0.1, z, 0.08]], (px, y) => (y < 0.24 ? pale : tan), { k: 0.05, edge: 0.03 }); c.ball([x + 0.06, 0.07, z], [0.13, 0.07, 0.09], pale, { k: 0.03 }); }
    c.limb([[0.5, 1.05, 0, 0.23], [0.66, 1.3, 0, 0.2]], tan, { k: 0.08 }); c.ball([0.76, 1.48, 0], [0.31, 0.28, 0.27], tan, { k: 0.06 }); c.limb([[0.95, 1.4, 0, 0.17], [1.13, 1.36, 0, 0.12]], pale, { k: 0.05, edge: 0.04 });
    for (const q of [-1, 1]) c.limb([[0.64, 1.7, q * 0.2, 0.1], [0.5, 1.6, q * 0.31, 0.1], [0.48, 1.38, q * 0.34, 0.07]], dark, { k: 0.03 });
    c.limb(joy ? [[-0.62, 0.98, 0, 0.08], [-0.82, 1.24, 0, 0.07], [-0.78, 1.5, 0, 0.05]] : [[-0.62, 0.98, 0, 0.08], [-0.86, 1.12, 0, 0.07], [-0.98, 1.34, 0, 0.045]], tan, { k: 0.04 });
    c.cut((x, y, z) => { const a = z / 0.09; return Math.max(Math.abs(x - 1.05) - 0.13, y - 1.31 - 0.02 * a * a, 1.24 - y); }, '#7c2a28', { k: 0.01, edge: 0.006 });
    stamp(b, c.mesh(0.018)); b.glossy(0.8, () => b.ball(0.062, INK, [1.25, 1.42, 0], { seg: 18, rows: 12, vary: 0 })); for (const q of [-1, 1]) F.eye(b, [0.93, 1.55, q * 0.19], 0.062, { turn: q > 0 ? 0.95 : 2.2, shut: joy, white: false, iris: '#2c1710' });
    b.glossy(0.5, () => b.ring(0.23, 0.035, '#3f8f8c', [0.58, 1.17, 0], { r: [FLAT, 0.0, 0], seg: 40, s: [1, 1, 1], vary: 0 })); if (joy) b.ball(0.07, '#f0837c', [1.12, 1.19, 0.02], { s: [0.9, 0.5, 0.8], seg: 16, rows: 10, vary: 0 });
  });
  /** A coop with an open front. */
  const coop = (b) => { const w = 0.98, h = 1.12, d = 0.42; b.box(w * 2, 0.1, d * 2, '#a87442', [0, 0.12, 0], { round: 0.02 }); b.box(w * 2, h, 0.06, '#8a5a34', [0, h / 2 + 0.12, -d], { round: 0.02 }); for (const q of [-1, 1]) { b.box(0.08, h, d * 2, '#b98450', [q * (w - 0.02), h / 2 + 0.12, 0], { round: 0.02 }); for (const z of [-d, d]) b.box(0.1, 0.14, 0.1, '#6f4630', [q * (w - 0.1), 0.05, z * 0.9]); } b.at(0, h + 0.12, 0, 0, 1, () => { reseed(3); for (let r = 0; r < 4; r++) b.sheet(60, 3, (t, u) => [(t - 0.5) * (w * 2 + 0.3), 0.3 - r * 0.085 - u * 0.12 + 0.014 * Math.sin(t * 90 + r), -0.42 + r * 0.24 + u * 0.3], (t, u) => C('#dcb868').lerp(C('#a87f43'), noise(t * 60, r * 3 + u * 2) * 0.8), { up: true }); }); b.box(w * 2 - 0.1, 0.08, 0.06, '#c99258', [0, 0.24, d], { round: 0.02 }); };
  /** The bamboo clapper (mõ) on its post. */
  const clapper = (b) => { b.cyl(0.07, 0.09, 1.0, '#8a5a34', [0, 0.5, 0], { seg: 16 }); b.box(1.0, 0.08, 0.1, '#8a5a34', [0, 1.36, -0.08], { round: 0.03 }); b.box(0.09, 0.7, 0.09, '#8a5a34', [0, 1.1, -0.08], { round: 0.03 }); b.glossy(0.45, () => { b.cyl(0.27, 0.27, 1.15, (x, y, z) => (z > 0.2 && Math.abs(x) < 0.05 && Math.abs(y) < 0.42 ? C('#5f3a1c') : C('#c99a4a').lerp(C('#ecd08a'), clamp(noise(y * 7, x * 9)))), [0, 1.0, 0.18], { r: [0, 0, FLAT], seg: 60, rows: 40, vary: 0 }); for (const q of [-1, 1]) b.ring(0.275, 0.03, '#a87734', [q * 0.52, 1.0, 0.18], { r: [0, FLAT, 0], seg: 40 }); }); b.at(0.55, 0.62, 0.42, 0, 1, () => { b.cyl(0.035, 0.045, 0.75, '#a86a3a', [0, 0, 0], { r: [0, 0, 0.9], seg: 12 }); b.ball(0.11, RED, [-0.31, 0.24, 0], { seg: 20, rows: 14, vary: 0 }); }); };
  const frog = (b) => { const c = new Clay(), g = C('#5fae3f'), pale = C('#eef2b4'); c.ball([0, 0.42, 0], [0.5, 0.4, 0.42], (x, y, z) => g.clone().lerp(pale, smooth(0.45, 0.25, y) * smooth(0, 0.3, z)), { k: 0.08, gloss: 0.4 }); c.ball([0, 0.7, 0.1], [0.44, 0.28, 0.34], (x, y, z) => g.clone().lerp(pale, smooth(0.64, 0.56, y) * smooth(0.1, 0.3, z)), { k: 0.08, gloss: 0.4 }); for (const q of [-1, 1]) { c.ball([q * 0.24, 0.95, 0.12], 0.15, g, { k: 0.04, gloss: 0.4 }); c.ball([q * 0.48, 0.22, -0.02], [0.2, 0.2, 0.3], g, { k: 0.05, gloss: 0.4 }); c.limb([[q * 0.26, 0.34, 0.34, 0.075], [q * 0.3, 0.08, 0.46, 0.06], [q * 0.36, 0.05, 0.56, 0.06]], g, { k: 0.03, gloss: 0.4 }); c.ball([q * 0.55, 0.06, 0.24], [0.16, 0.05, 0.14], g, { k: 0.03, gloss: 0.4 }); } stamp(b, c.mesh(0.016)); for (const q of [-1, 1]) F.eye(b, [q * 0.24, 0.98, 0.23], 0.095, { turn: q * 0.2 }); b.tube([[-0.28, 0.7, 0.36], [-0.12, 0.63, 0.45], [0, 0.62, 0.46], [0.12, 0.63, 0.45], [0.28, 0.7, 0.36]], 0.016, '#3a6a28', { n: 16, seg: 7, vary: 0 }); };
  /** The print of a foot. It is the sign for a jump and for the legs. */
  const paw = (b) => b.glossy(0.3, () => { const c = new Clay(); c.ball([0, 0.36, 0], [0.33, 0.27, 0.1], '#7a4a30', { k: 0.05 }); for (const [x, y] of [[-0.34, 0.7], [-0.12, 0.88], [0.14, 0.88], [0.35, 0.7]]) c.ball([x, y, 0], [0.11, 0.14, 0.08], '#7a4a30', { k: 0.01 }); stamp(b, c.mesh(0.014)); });

  // ---- The tree of Cuội, the Earth, and the moon ----

  const GREEN = { low: '#2b5a3c', high: '#8fb85a' };
  /** The magic tree. fly: it is in the air with its roots, and gold light is under it. */
  const magicTree = (fly) => (b) => {
    reseed(9); const bark = (x, y, z) => C('#85654a').multiplyScalar(0.86 + 0.22 * Math.sin(Math.atan2(z, x) * 9 + y * 2)), y0 = fly ? 1.7 : 0;
    b.at(0, y0, 0, 0, 1, () => {
      b.tube([[0, -0.1, 0], [0.05, 0.9, 0], [-0.05, 1.8, 0], [0, 2.5, 0]], (t) => 0.36 - 0.12 * t + 0.25 * Math.max(0, 0.22 - t) / 0.22, bark, { n: 16, seg: 22 });
      for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.2, q = rr(0.65, 0.95); b.tube(fly ? [[Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3], [Math.cos(a) * q * 0.7, -0.3, Math.sin(a) * q * 0.5], [Math.cos(a + 0.4) * q * 0.6, -0.95 - rr(0, 0.5), Math.sin(a) * 0.3]] : [[Math.cos(a) * 0.28, 0.5, Math.sin(a) * 0.28], [Math.cos(a) * 0.5, 0.15, Math.sin(a) * 0.5], [Math.cos(a) * q, -0.05, Math.sin(a) * q]], (t) => 0.12 * (1.1 - t), '#7d5f46', { n: 9, seg: 9 }); }
      for (const [a, r, h] of [[0, 1.15, 3.2], [1.3, 0.9, 3.0], [2.5, 1.2, 3.25], [3.6, 1.15, 3.1], [5.0, 0.95, 3.0]]) { b.tube([[0, 1.9, 0], [Math.cos(a) * r * 0.5, 2.6, Math.sin(a) * r * 0.4], [Math.cos(a) * r, h, Math.sin(a) * r * 0.6]], (t) => 0.17 * (1.15 - t * 0.8), '#7d5f46', { n: 8, seg: 9 }); leaves(b, Math.cos(a) * r, h + 0.3, Math.sin(a) * r * 0.6, 0.85, { ...GREEN, n: 330, size: 0.24 }); for (let k = 0; k < 2; k++) { const x = Math.cos(a) * r * rr(0.6, 1.1), z = Math.sin(a) * r * 0.5; b.tube([[x, h, z], [x + 0.04, h * 0.7, z], [x, rr(1.5, 1.9), z]], 0.02, '#9a7c5a', { n: 5, seg: 5 }); } }
      leaves(b, 0, 4.05, 0, 1.2, { ...GREEN, n: 480, size: 0.26 });
    });
    if (fly) b.at(-0.6, -0.45, 0.55, 0, 1.05, () => cuoi({ mood: 'laugh', hands: [[-0.1, 2.6, 0.15], [0.5, 2.7, 0.15]], feet: [[-0.35, 0.15, -0.1], [0.2, 0.25, 0.15]] })(b));
  };
  /** The Earth from above the north pole. */
  const earth = (b) => { const R = 1.75; b.glossy(0.35, () => b.ball(R, (x, y, z) => { const a = Math.atan2(y, x), q = len(x, y) / R, land = fbm(Math.cos(a) * q * 2.6 + 5, Math.sin(a) * q * 2.6 + 3) + 0.12 * Math.sin(a * 3 + 1) * q; return q < 0.2 + 0.03 * Math.sin(a * 7) ? C('#f6fbff') : land > 0.56 ? C('#6fae4a').lerp(C('#c9b25c'), smooth(0.62, 0.78, land)) : C('#2f86c8').lerp(C('#6fc0e6'), noise(x * 3, y * 3) * 0.6); }, [0, 0, 0], { s: [1, 1, 0.5], seg: 220, rows: 160, vary: 0 })); };
  const CRATERS = [[-0.3, 0.32, 0.2], [0.28, 0.42, 0.13], [0.38, -0.1, 0.24], [-0.14, -0.34, 0.17], [-0.52, -0.12, 0.12], [0.06, 0.08, 0.1], [0.14, -0.62, 0.12]];
  const moonAt = (x, y) => { let k = 0; for (const [a, c, r] of CRATERS) k = Math.max(k, smooth(r, r * 0.75, len(x - a, y - c))); return C('#ffeeb4').lerp(C('#e6c66e'), k * 0.75).multiplyScalar(0.95 + 0.08 * noise(x * 7, y * 7)); };
  const moon = (b) => b.glossy(0.2, () => b.ball(0.42, (x, y) => moonAt(x / 0.42, y / 0.42), [0, 0, 0], { s: [1, 1, 0.6], seg: 90, rows: 60, vary: 0 }));
  /** The moon as the village sees it. k: its place on the way around the Earth (PHASES in js/logic/devices-older.js). */
  const phase = (k) => (b) => { const a = (k / 8) * PI * 2, R = 0.88; b.cyl(R, R, 0.05, (x, y, z) => { const px = x / R, py = -z / R, pz = Math.sqrt(Math.max(0, 1 - px * px - py * py)), light = px * Math.sin(a) - pz * Math.cos(a); return C('#3d4468').lerp(moonAt(px, py), smooth(-0.03, 0.05, light)); }, [0, 0, 0], { r: [FLAT, 0, 0], seg: 10, rows: 1, open: true, vary: 0 }); b.sheet(110, 110, (t, u) => { const q = Math.min(1, Math.max(Math.abs(t * 2 - 1), Math.abs(u * 2 - 1))), g = Math.atan2(u * 2 - 1, t * 2 - 1); return [Math.cos(g) * q * R, Math.sin(g) * q * R, 0.03]; }, (t, u) => { const q = Math.min(1, Math.max(Math.abs(t * 2 - 1), Math.abs(u * 2 - 1))), g = Math.atan2(u * 2 - 1, t * 2 - 1), px = Math.cos(g) * q, py = Math.sin(g) * q, pz = Math.sqrt(Math.max(0, 1 - q * q)), light = px * Math.sin(a) - pz * Math.cos(a); return C('#3d4468').lerp(moonAt(px, py), smooth(-0.03, 0.05, light)); }); };
  const lamp = (b, x, y, z, color) => { b.tube([[x - 0.45, y - 0.1, z], [x, y + 0.4, z]], 0.025, '#a87442', { n: 4, seg: 8 }); b.glossy(0.4, () => b.at(x, y, z, 0, 1, () => { const pts = Array.from({ length: 10 }, (_, i) => { const a = FLAT + (i / 10) * PI * 2, r = i % 2 ? 0.15 : 0.36; return [Math.cos(a) * r, Math.sin(a) * r]; }); b.slab(shapeOf(pts), 0.1, color, { bevel: 0.03, vary: 0 }); b.ring(0.37, 0.018, GOLD, [0, 0, 0.05], { seg: 40, vary: 0 }); })); };

  return {
    vinh: man(child({ hands: [[-0.34, 0.75, 0.2], [0.36, 1.25, 0.2]] })), ban: man(child({ mood: 'sad', cloth: { top: '#d9782f', low: '#3f342e', kind: 'baba', print: false, trim: '#ffe2b0' }, hands: [[-0.16, 1.1, 0.3], [0.16, 1.1, 0.3]] })), 'vinh-vui': man(child({ mood: 'joy', hands: UP })),
    'vinh-lon': man(scholar({ hands: [[-0.35, 1.2, 0.35], [0.5, 1.6, 0.35]] }), 2.6), 'vinh-lon-vui': man(scholar({ mood: 'joy', hands: [[-0.6, 1.95, 0.2], [0.6, 1.95, 0.2]] }), 2.6), su: man(envoy({ mood: 'laugh', hands: [[-0.6, 1.5, 0.35], [0.42, 1.0, 0.25]] }), 2.6), 'su-phuc': man(envoy({ nod: 0.2, mood: 'smile', hands: [[-0.09, 1.3, 0.42], [0.09, 1.3, 0.42]] }), 2.6),
    buoi: small(pomelo, 1.6, 1.8, 0.6, 0.6), ho: big(5, 5, 1.8, hole, 0.5), 'thung-nuoc': small(bucket('#58bce0', 0.9), 1.6, 2, 0.6), 'thung-cat': small(bucket('#e6c078', 0), 1.6, 2, 0.6), sao: small(pole, 0.8, 3.2, 1.3),
    thuyen: big(7, 3, 0.9, boat, 0), 'thung-1': small(stones(1), 1.2, 1.4, 0.3), 'thung-2': small(stones(2), 1.4, 1.4, 0.3), 'thung-3': small(stones(3), 1.6, 1.4, 0.3), 'thung-5': small(stones(5), 1.8, 1.5, 0.3), 'can-1': small(weight(1), 1, 1.2, 0.25), 'can-2': small(weight(2), 1.1, 1.3, 0.3), 'can-5': small(weight(5), 1.2, 1.4, 0.35), 'can-10': small(weight(10), 1.4, 1.6, 0.4), to: small(sheet, 0.6, 1.6, 0.5),
    lieu: man(lieu()), 'lieu-vui': man(lieu({ mood: 'joy', hands: [[-0.6, 2.05, 0.2], [0.6, 2.05, 0.2]] })), 'lieu-ngoi': man(lieu({ sit: true, mood: 'joy', nod: 0.18, hands: [[-0.3, 0.75, 0.42], [0.3, 0.75, 0.42]] })), mam: small(offering, 3.2, 2.6, 0.8, 0.7),
    chung: small(cake, 1, 1.1, 0.27), 'chung-big': big(7, 7, 2.7, bigCake, 0), dia: small(plateOf(0.86), 2.2, 1.2, 0.1, 0.6), noi: small(pot(false), 2.6, 2.8, 0.9, 0.6), 'noi-xong': small(pot(true), 2.6, 3, 1, 0.6), clock: big(6.2, 6.4, 2.7, clockFace, 0), 'hand-long': small(hand(1.95, 0.075, '#4f7fc0', 1.5), 0.8, 4.4, 0.4), 'hand-short': small(hand(1.45, 0.12, '#d8362c', 1.9), 1, 3.6, 0.3),
    ba: man(granny({ hands: [[-0.55, 1.35, 0.3], [0.4, 1.0, 0.25]] })), ti: man(child({ cloth: { top: '#4f93c9', low: '#e8e2d0', kind: 'baba', print: false, trim: '#ffffff' } })), 'ti-vui': man(child({ mood: 'joy', hands: UP, cloth: { top: '#4f93c9', low: '#e8e2d0', kind: 'baba', print: false, trim: '#ffffff' } })), 'ti-nghi': man(child({ hands: [[-0.36, 0.7, 0.1], [0.12, 1.12, 0.34]], look: [0.2, 0.5], cloth: { top: '#4f93c9', low: '#e8e2d0', kind: 'baba', print: false, trim: '#ffffff' } })),
    ga: small(hen, 2, 2.2, 0.75, 0.6), gacon: small(chick, 1.5, 1.6, 0.5, 0.6), cho: small(dog(), 3, 2.6, 0.85, 0.6), 'cho-vui': small(dog({ joy: true }), 3, 2.6, 0.85, 0.6), chuong: small(coop, 2.8, 2.2, 0.7, 0.5), mo: small(clapper, 2, 2.2, 0.75, 0.6), ech: small(frog, 1.8, 1.8, 0.55), chan: small(paw, 1.2, 1.5, 0.55),
    da: big(5.4, 6.6, 2.5, magicTree(false), 0.6), 'da-bay': big(5.4, 9.4, 2.9, magicTree(true), 0), cuoi: man(cuoi({ hands: [[-0.5, 1.1, 0.25], [0.6, 1.6, 0.25]] })), 'cuoi-nong': man((b) => { cuoi({ mood: 'sad', hands: [[-0.5, 1.05, 0.2], [0.24, 2.3, 0.3]] })(b); b.glossy(0.9, () => { for (const [x, y] of [[-0.24, 2.0], [0.22, 1.78], [-0.34, 1.78]]) b.ball(0.05, '#6cc4ee', [x, y, 0.36], { s: [0.8, 1.35, 0.8], seg: 14, rows: 10, vary: 0 }); }); }), 'cuoi-ngu': [[3.6, 1.8, 0.35], 150, asleep, 0.5], 'cuoi-ngoi': man(cuoi({ sit: true, mood: 'laugh', hands: [[-0.35, 0.75, 0.4], [0.55, 1.5, 0.3]] })), vo: man((b) => { wife({ mood: 'sad', hands: [[-0.5, 1.05, 0.3], [0.62, 1.0, 0.35]] })(b); b.at(0.72, 0.28, 0.4, 0, 0.62, () => bucket('#8a7a4a', 0.4)(b)); }, 2.6),
    'be-den': man((b) => { child({ mood: 'laugh', cloth: { top: '#e2503c', low: '#fff0d0', kind: 'baba', print: false, trim: '#ffd98a' }, hair: { style: 'buns' }, hands: [[-0.36, 0.72, 0.1], [0.42, 1.05, 0.25]] })(b); lamp(b, 0.86, 1.25, 0.28, '#f2b035'); }, 2.8), 'be-nhin': man(child({ nod: -0.3, look: [0, 0.6], hands: [[-0.36, 0.72, 0.1], [0.4, 1.4, 0.2]] })),
    dat: [[4.2, 4.2, 0], 130, earth, 0], trang: air(moon, 1.2, 1.2), ...Object.fromEntries(Array.from({ length: 8 }, (_, k) => [`phase-${k}`, air(phase(k), 2.2, 2.2)])),
  };
}

/** The toys in front of the closed books (see bookIcon in tools/world/books.js). */
export const olderIcons = (bookIcon, P) => {
  const toy = (b, id, x, y, z, s) => b.at(x, y, z, 0, s, () => P[id][2](b));
  return {
    trangluong: (b) => bookIcon(b, '#2f7a4c', () => { toy(b, 'can-10', -0.34, 0.06, 0.55, 1.15); toy(b, 'can-5', 0.42, 0.06, 0.6, 1.0); toy(b, 'buoi', 0.06, 0.82, 0.34, 0.62); }),
    langlieu: (b) => bookIcon(b, '#c8322a', () => { toy(b, 'chung', -0.34, 0.06, 0.5, 1.35); toy(b, 'chung', 0.44, 0.06, 0.5, 1.35); toy(b, 'chung', 0.05, 0.8, 0.44, 1.35); }),
    gacho: (b) => bookIcon(b, '#4f93c9', () => { toy(b, 'cho', -0.32, 0.04, 0.42, 0.72); toy(b, 'gacon', 0.62, 0.04, 0.62, 0.8); }),
    cuoi: (b) => bookIcon(b, '#4a4f86', () => { toy(b, 'trang', 0.1, 1.0, 0.36, 1.35); toy(b, 'da', -0.42, 0.04, 0.5, 0.24); }),
  };
};
