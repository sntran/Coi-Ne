// The models of the game "Đường hoa Tết": the street with a landing at the river, the things that the boats bring, the boat, and the
// visitors. The rules of the game are in js/logic/hoa.js.

import { T, C, V, Build, rr, rnd, pickOf, clamp, mix, smooth, reseed, noise } from './lib.js';
import { boat } from './houses.js';
import * as M from './tet.js';
import * as F from './figures.js';
import { boy, girl, grandpa, grandma, middle as wayOf, WHITE } from './tet-village.js';

const PI = Math.PI, FLAT = PI / 2, len = Math.hypot;
const RED = '#d42a22', GOLD = '#f0b42c';

// ---- The street ----

/** The street starts at this place: before it is the river. */
export const FRONT = 4.0;
/** Where a boat stops. u goes into the picture, and v goes to the right. */
export const DOCK = 2.3;
/** The middle of the street at u. Near the river it goes straight to the landing. */
export const middle = (u) => (u >= 9.5 ? wayOf(u) : mix(2.25, wayOf(9.5), smooth(4, 9.5, u)));
/**
 * The places of the street: [u, q]. q: how far it is from the middle of the street. 'over': a thing over the street. 'large': a tree or
 * a large thing at the outer side. 'small': pots at the edge of the street.
 */
export const PLACES = {
  over: [[8.3, 0], [11.7, 0], [15.0, 0], [18.8, 0]],
  large: [[9.8, -2.7], [9.8, 2.7], [13.3, -2.7], [13.3, 2.7], [17.0, -2.7], [17.0, 2.7]],
  small: [[6.3, -1.75], [6.3, 1.75], [8.0, -2.95], [8.0, 2.95], [11.55, -2.85], [11.55, 2.85], [15.05, -2.85], [15.05, 2.85]],
};
/** The cameras: [u, v, y, the height of the view, up, around]. */
export const STREET_VIEW = { tall: [9.2, 2.35, 1.0, 15.2, 0.42, 0], wide: [8.6, 2.35, 1.15, 8.7, 0.27, 0] };

/** Take the triangles away that are in the river, and put grass on the old way beside the new street. z0: the edge of the land. */
export function cutLand(b, z0) {
  const grass = [C('#8ab868'), C('#a5cb78')];
  for (let i = 0; i < b.p.length; i += 3) { const u = 24 - b.p[i + 2], v = b.p[i]; if (u < 10.5 && u > FRONT - 1 && Math.abs(v - middle(u)) > 0.9 && b.c[i] > b.c[i + 1]) { const c = grass[0].clone().lerp(grass[1], noise(u * 1.3, v * 1.3)); b.c[i] = c.r; b.c[i + 1] = c.g; b.c[i + 2] = c.b; } }
  const keep = { p: [], n: [], c: [], g: b.g ? [] : null };
  for (let i = 0; i < b.p.length; i += 9) {
    if (b.p[i + 2] > z0 && b.p[i + 5] > z0 && b.p[i + 8] > z0) continue;
    for (let k = i; k < i + 9; k++) { keep.p.push(b.p[k]); keep.n.push(b.n[k]); keep.c.push(b.c[k]); }
    if (keep.g) for (let k = i / 3; k < i / 3 + 3; k++) keep.g.push(b.g[k]);
  }
  return Object.assign(b, keep);
}

/** The river in front, and a landing of stone with steps, red posts, and lotus. */
export function landing(b) {
  const z0 = 24 - FRONT, cx = middle(FRONT + 1), stone = (x, y) => C('#d3c8b2').multiplyScalar(0.86 + 0.22 * noise(x * 5, y * 9 + 3));
  b.glossy(0.62, () => b.sheet(150, 70, (t, q) => { const x = -13 + t * 31, z = z0 - 0.2 + q * 12; return [x, -0.5 + 0.012 * Math.sin(x * 5 + z * 3) + 0.012 * Math.sin(x * 2.3 - z * 6), z]; }, (t, q) => { const x = -13 + t * 31, z = q * 12, k = noise(x * 0.7, z * 1.9); return C('#4fa3ab').lerp(C('#8fd0c4'), smooth(0.5, 0.0, z / 2.2) * 0.8 + 0.35 * k); }, { up: true }));
  for (let k = 0; k < 70; k++) { const x = rr(-9, 14), z = z0 + rr(0.7, 7), L = rr(0.3, 1.1), w = rr(0.012, 0.03); b.sheet(10, 1, (t, q) => [x + (t - 0.5) * L, -0.472, z + 0.05 * Math.sin(t * 6.3) + (q - 0.5) * 2 * w * Math.sin(PI * t)], () => C('#e6fbf2'), { up: true }); }
  // The wall of the bank: large stones in two rows, and a flat edge.
  for (let row = 0; row < 2; row++) for (let x = -11; x < 16; x += 0.74) b.box(0.71, 0.33, 0.4, stone, [x + (row ? 0.37 : 0) + rr(-0.02, 0.02), -0.52 + row * 0.33, z0 - 0.1], { round: 0.06, vary: 0.09 });
  for (let x = -11; x < 16; x += 1.02) b.box(1.0, 0.14, 0.62, stone, [x + rr(-0.01, 0.01), 0.06, z0 - 0.18], { round: 0.04, vary: 0.06 });
  // The landing: a floor of wood on posts, at the middle of the street.
  for (let k = 0; k < 15; k++) b.box(0.21, 0.09, 1.15, C(pickOf(['#b98552', '#a97544', '#c49260'])), [cx - 1.54 + k * 0.22, -0.02, z0 + 0.62], { round: 0.02, vary: 0.05 });
  for (const q of [-1, 1]) for (const d of [0.25, 1.1]) { b.glossy(0.5, () => b.cyl(0.075, 0.08, d > 1 ? 1.05 : 0.7, RED, [cx + q * 1.72, d > 1 ? 0 : -0.15, z0 + d], { seg: 18 })); b.glossy(1.72, () => b.ball(0.1, GOLD, [cx + q * 1.72, d > 1 ? 0.56 : 0.24, z0 + d], { seg: 18, rows: 12 })); }
  // Lotus at the two sides.
  for (const [x, dz, s] of [[-2.6, 0.9, 1], [-3.7, 1.7, 0.9], [-4.9, 0.8, 1.05], [7.2, 0.8, 1], [8.3, 1.6, 1.1], [6.4, 1.9, 0.85]]) lotus(b, cx - 2.35 + x, -0.49, z0 + dz, s);
}
function lotus(b, x, y, z, s) {
  b.at(x, y, z, rr(0, 6), s, () => {
    for (let k = 0; k < 4; k++) { const a = k * 1.7 + rr(0, 0.5), r = rr(0.3, 0.6), R = rr(0.22, 0.32); b.sheet(18, 4, (t, q) => { const f = 0.25 + t * (2 * PI - 0.5); return [Math.cos(a) * r + Math.cos(f) * R * q, 0.03 + 0.05 * q * q, Math.sin(a) * r + Math.sin(f) * R * q]; }, (t, q) => C('#3f8f4f').lerp(C('#79bd62'), q * 0.7 + 0.1 * Math.sin(t * 60)), { up: true }); }
    for (const [n, open, R, c] of [[8, 0.95, 0.27, '#ffb3cd'], [7, 0.55, 0.25, '#ff8fb6'], [5, 0.22, 0.21, '#ffd9e6']]) for (let k = 0; k < n; k++) { const a = (k / n) * 2 * PI + open; b.sheet(7, 5, (t, q) => { const w = (q - 0.5) * 2, W = 0.085 * Math.sin(PI * clamp(0.1 + t * 0.88)) ** 0.7, o = R * Math.sin(open) * Math.sin(t * 1.5), h = 0.16 + R * (0.25 + Math.cos(open)) * t * 0.85; return [Math.cos(a) * o - Math.sin(a) * w * W, h, Math.sin(a) * o + Math.cos(a) * w * W]; }, (t) => C('#fff0f5').lerp(C(c), 0.25 + 0.75 * t), { flip: true }); }
    b.ball(0.06, '#ffd23c', [0, 0.24, 0], { s: [1, 0.7, 1], seg: 14, rows: 9 });
  });
}
/** Short grass at the two sides of the street, and small flowers. The street and the landing stay free. */
export function streetLawn(b, spot, path, height) {
  const way = (u, v) => (u < 10 ? Math.abs(v - middle(u)) : Math.min(path(u, v), Math.abs(v - middle(u))));
  const col = ['#7db24f', '#94c25f', '#aad070', '#6aa246'].map((q) => C(q)), light = C('#d2e08a');
  for (let k = 0; k < 90000; k++) {
    const u = FRONT + 0.75 + 15 * rnd() ** 1.35, v = rr(-7, 11.5); if (way(u, v) < 1.08 + rr(-0.12, 0.12) || (u > 11.7 && v < -1.2)) continue;
    const [x, , z] = spot(u, v), y = height(u, v) - 0.01, h = rr(0.06, 0.14), a = rr(0, 6.28), w = rr(0.009, 0.015), bx = rr(-0.05, 0.05), bz = rr(-0.05, 0.05), c = pickOf(col), cx = Math.cos(a) * w, cz = Math.sin(a) * w;
    for (const [px, py, pz, t] of [[x - cx, y, z - cz, 0], [x + cx, y, z + cz, 0], [x + bx, y + h, z + bz, 1]]) { b.p.push(px, py, pz); b.n.push(bx * 2, 1, bz * 2 + 0.2); const q = c.clone().multiplyScalar(0.72 + 0.28 * t).lerp(light, 0.35 * t); b.c.push(q.r, q.g, q.b); }
  }
}
/** The red bricks of the street. */
export function bricks(b, spot) {
  const a = 0.27, w = 0.13, tones = ['#c4694a', '#b85c40', '#cf7b58', '#ad5238', '#c97250'];
  for (let i = 0; i < 122; i++) for (let j = -4; j <= 4; j++) { const u = FRONT + 0.45 + i * (w + 0.012), v = middle(u) + (j + (i % 2 ? 0.25 : -0.25)) * (a + 0.012); const [x, y, z] = spot(u, v); b.box(a, 0.05, w, pickOf(tones), [x, y + 0.005, z], { round: 0.012, vary: 0.06, seg: 1 }); }
}

// ---- The things ----

/** A daisy that looks along +z. */
function daisy(b, r, color, eye, { petals = 16, layers = 2, wide = 0.2 } = {}) {
  const c = C(color); for (let l = 0; l < layers; l++) for (let k = 0; k < petals; k++) { const a = ((k + l * 0.5) / petals) * 2 * PI, R = r * (1 - l * 0.2); b.at(0, 0, 0.012 * l, 0, 1, () => b.sheet(5, 3, (t, q) => { const w = (q - 0.5) * 2; return [w * r * wide * Math.sin(PI * clamp(0.15 + t * 0.78)) ** 0.6, r * 0.2 + t * (R - r * 0.2), r * (0.16 * t - 0.24 * t * t + 0.05 * w * w)]; }, (t, q) => c.clone().multiplyScalar(0.78 + 0.3 * t - 0.08 * Math.abs(q - 0.5)), { flip: true }), 0, a); }
  b.ball(r * 0.32, (x, y) => C(eye).multiplyScalar(0.8 + 0.35 * Math.abs(Math.sin(x * 260 / (r * 6)) * Math.sin(y * 260 / (r * 6)))), [0, 0, r * 0.03], { s: [1, 1, 0.42], seg: 26, rows: 16, vary: 0 });
}
const stem = (b, from, to, r = 0.018, color = '#5f9440') => b.tube([from, [mix(from[0], to[0], 0.4), mix(from[1], to[1], 0.55), mix(from[2], to[2], 0.4)], to], r, color, { n: 8, seg: 7 });
const leafAt = (b, p, n, L, w, low = '#3a7a36', high = '#86b94e') => { const a = C(low), c = C(high); M.along(b, p, n, rr(0, 6), () => b.sheet(5, 2, (t, q) => { const k = (q - 0.5) * 2; return [k * w * Math.sin(PI * clamp(0.06 + t * 0.92)), t * L, Math.abs(k) * w * 0.25 - t * t * L * 0.3]; }, (t) => a.clone().lerp(c, 0.3 + 0.5 * t), { flip: true })); };
/** Three pots side by side make one thing. */
const three = (b, fn) => { for (const [x, z, s, k] of [[-0.44, -0.12, 0.92, 0], [0.45, -0.08, 0.96, 1], [0.02, 0.26, 1, 2]]) b.at(x, 0, z, 0, s, () => fn(k)); };
const clay = (b, r = 0.26, h = 0.3, color = '#c1613c') => b.glossy(0.3, () => b.lathe([[0.02, 0], [r * 0.68, 0], [r * 0.92, h * 0.78], [r * 1.05, h * 0.8], [r * 1.06, h], [r * 0.92, h], [r * 0.88, h * 0.86], [0.02, h * 0.86]], color, [0, 0, 0], { seg: 48, vary: 0.04 }));

/** Cockscomb (mào gà): red velvet that is folded as the comb of a rooster. */
const cockscomb = (b, k) => {
  clay(b); M.foliage(b, 0, 0.42, 0, 0.27, { n: 70, size: 0.2, wide: 0.28 }); const base = C(['#ee1f3c', '#f03c92', '#ff6a24'][k]);
  for (const [x, z, h, W, ry] of [[0, 0.04, 0.98, 0.34, 0.1], [-0.19, -0.05, 0.78, 0.24, 0.5], [0.2, -0.03, 0.82, 0.25, -0.4]]) {
    stem(b, [x * 0.5, 0.3, z], [x, h - 0.2, z], 0.026, '#a8324a');
    b.at(x, h - 0.24, z, ry, 1, () => { for (const f of [0, 1]) b.sheet(70, 14, (t, q) => { const a = (t - 0.5) * 2.7, R = W * (0.25 + 0.75 * q), fold = 0.055 * q * q * Math.sin(t * 46 + q * 3) + 0.03 * q * Math.sin(t * 17); return [Math.sin(a) * R * 0.98, 0.02 + Math.cos(a * 0.8) * R * 0.98 + 0.03 * q * Math.sin(t * 33), fold + (f ? -0.03 : 0.03) * (1 - q)]; }, (t, q) => base.clone().multiplyScalar(0.72 + 0.5 * q * (0.8 + 0.3 * Math.sin(t * 46 + q * 3 + 0.6))), { flip: !f }); });
  }
};
const sunflowers = (b) => {
  clay(b, 0.34, 0.36, '#3f7fae'); M.foliage(b, 0, 0.42, 0, 0.26, { n: 40, size: 0.22, wide: 0.42 });
  for (const [x, y, z, r, turn] of [[-0.36, 1.16, 0.05, 0.27, -0.2], [0.05, 1.5, -0.05, 0.31, 0.05], [0.42, 1.08, 0.08, 0.26, 0.25], [0.02, 0.86, 0.28, 0.22, 0]]) {
    stem(b, [x * 0.3, 0.34, z * 0.4], [x, y, z - 0.05], 0.028); for (const h of [0.45, 0.68]) for (const q of [-1, 1]) leafAt(b, [x * h, mix(0.34, y, h), z * h], [q, 0.35, 0.4], 0.24, 0.1);
    b.at(x, y, z, turn, 1, () => daisy(b, r, '#ffc414', '#6a3c1c', { petals: 17, layers: 2, wide: 0.2 }), -0.1);
  }
};
const gerbera = (b, k) => {
  clay(b, 0.25, 0.28, ['#f2ead8', '#7cb8c4', '#f2ead8'][k]); for (let n = 0; n < 11; n++) { const a = n * 2.4; leafAt(b, [Math.cos(a) * 0.08, 0.28, Math.sin(a) * 0.08], [Math.cos(a), 0.55, Math.sin(a)], 0.3, 0.075); }
  for (let n = 0; n < 5; n++) { const a = n * 1.2566 + k, q = n ? 0.2 : 0, p = [Math.cos(a) * q, 0.72 + (n % 2) * 0.13 + (n ? 0 : 0.18), Math.sin(a) * q * 0.8 + 0.04]; stem(b, [p[0] * 0.3, 0.27, p[2] * 0.3], p, 0.013); b.at(...p, p[0] * 1.4, 1, () => daisy(b, 0.15, pickOf(['#ff5f8f', '#ff8a3c', '#ffd23c', '#fff3ee', '#f0384f']), '#5a3a1e', { petals: 18, wide: 0.17 }), -0.5); }
};
/** Paper pinwheels on a stand of straw. */
const pinwheels = (b) => {
  b.cyl(0.05, 0.06, 1.0, '#9a6b3e', [0, 0.5, 0], { seg: 16 }); b.box(0.7, 0.07, 0.16, '#8a5a34', [0, 0.04, 0], { round: 0.02 }); b.box(0.16, 0.07, 0.7, '#8a5a34', [0, 0.05, 0], { round: 0.02 });
  b.geo(new T.CylinderGeometry(0.15, 0.15, 0.62, 60, 20), (x, y, z) => C('#e0b862').multiplyScalar(0.82 + 0.25 * Math.abs(Math.sin(Math.atan2(z, x) * 22 + y * 2))), { p: [0, 1.16, 0], vary: 0 }); for (const y of [0.95, 1.36]) b.ring(0.155, 0.018, RED, [0, y, 0], { r: [FLAT, 0, 0], seg: 40 });
  const sets = [['#ff4f5e', '#ffd23c'], ['#2fa7c9', '#fff3dc'], ['#ff8a2a', '#5cb85c'], ['#8a63c8', '#ff9ac0'], ['#1f9a82', '#ffd23c'], ['#e8477a', '#fff3dc']];
  [[-0.42, 1.12, 0.2, 0.27], [0.42, 1.2, 0.2, 0.27], [0.0, 1.0, 0.34, 0.26], [-0.26, 1.62, 0.12, 0.25], [0.3, 1.7, 0.1, 0.26], [0.02, 2.0, 0.05, 0.24]].forEach(([x, y, z, r], n) => {
    stem(b, [x * 0.25, 1.1 + (y > 1.4 ? 0.3 : 0), 0.05], [x, y, z - 0.03], 0.012, '#c49a5a');
    b.at(x, y, z, x * 0.5, 1, () => { for (let k = 0; k < 6; k++) { const c = C(sets[n][k % 2]); b.at(0, 0, 0, 0, 1, () => { b.sheet(6, 6, (t, q) => { const w = q * (1 - t * 0.75); return [w * r * 0.82, t * r * (1 - 0.18 * q), 0.05 * Math.sin(q * 2.6) * (1 - t * 0.4)]; }, (t, q) => c.clone().multiplyScalar(0.82 + 0.26 * (1 - q)), { flip: true }); }, 0, (k * PI) / 3); } b.glossy(1.7, () => b.ball(0.028, GOLD, [0, 0, 0.05], { seg: 14, rows: 10 })); }, -0.05);
  });
};
/** Paper umbrellas (dù giấy) that stand open on the ground. */
const umbrella = (b, r, c0, c1) => {
  const N = 18, a0 = C(c0), a1 = C(c1); b.cyl(0.014, 0.014, r * 1.3, '#8a5a34', [0, -r * 0.35, 0], { seg: 10 });
  for (const f of [0, 1]) b.glossy(0.25, () => b.sheet(N * 6, 12, (t, q) => { const a = t * 2 * PI, k = Math.abs(((t * N) % 1) - 0.5) * 2, R = r * q * (0.97 + 0.03 * k); return [Math.cos(a) * R, r * (0.42 * (1 - q ** 1.7)) - 0.012 * (1 - k) * q - f * 0.006, Math.sin(a) * R]; }, (t, q) => { const k = Math.abs(((t * N) % 1) - 0.5) * 2, band = smooth(0.03, 0.015, Math.abs(q - 0.78)) + smooth(0.03, 0.015, Math.abs(q - 0.52)) * 0.8, flower = smooth(0.4, 0.3, Math.abs(((t * 6) % 1) - 0.5) * 2) * smooth(0.09, 0.05, Math.abs(q - 0.65)); return a0.clone().multiplyScalar(0.86 + 0.16 * k).lerp(a1, clamp(band + flower)); }, { up: !f, flip: !f }));
  b.glossy(1.7, () => b.ball(0.03, GOLD, [0, r * 0.45, 0], { seg: 12, rows: 9 }));
};
const umbrellas = (b) => { for (const [x, y, z, r, c, d, rx, rz] of [[-0.42, 0.5, 0, 0.55, '#e2334a', '#ffd76a', 0.95, 0.35], [0.46, 0.48, -0.02, 0.52, '#2a93a8', '#fff0cc', 0.95, -0.35], [0.0, 1.0, -0.22, 0.55, '#f5a81e', '#fff3dc', 0.75, 0.05]]) b.at(x, y, z, 0, 1, () => umbrella(b, r, c, d), rx, rz); for (let k = 0; k < 7; k++) M.marigold(b, -0.72 + k * 0.24, 0, 0.34 + 0.05 * (k % 2), 0.42, k % 2 ? ['#ff8f12', '#ffa51f'] : ['#ffcf14', '#ffdc3c']); };
/** A boat full of flowers on the grass. */
const flowerBoat = (b) => {
  b.at(0, 0.34, 0, 0.3, 0.68, () => {
    boat(b, 0, 0, 0, 0, null, { pole: false, hull: '#7d4a2c' });
    const c = [['#ff8f12', '#ffa51f'], ['#ffcf14', '#ffdc3c'], ['#e83b86', '#ff6fae']];
    for (let k = 0; k < 21; k++) { const x = -1.25 + (k % 7) * 0.42, z = (Math.floor(k / 7) - 1) * 0.3; if (Math.abs(x) > 1.2 && z) continue; M.marigold(b, x, 0.12, z, 0.8, c[(k + Math.floor(k / 7)) % 3]); }
    b.at(-0.1, 0.2, 0, 0, 1, () => M.mum(b, 0, 0.12, 0.05, 0.85, ['#b5304f', '#ff86a6']));
  });
  for (const x of [-0.7, 0.65]) b.box(0.18, 0.14, 0.9, '#8a5a34', [x, 0.07, 0], { round: 0.03 });
};
/** The animal of the year from flowers, on a round bed. All large flower streets of Tết have one. */
const flowerGoat = (b) => {
  b.glossy(0.35, () => b.cyl(0.98, 1.04, 0.24, RED, [0, 0.12, 0], { seg: 70 })); b.glossy(1.7, () => { for (const y of [0.03, 0.24]) b.ring(1.02, 0.025, GOLD, [0, y, 0], { r: [FLAT, 0, 0], seg: 80 }); }); b.cyl(0.94, 0.94, 0.03, '#5b8f3c', [0, 0.25, 0], { seg: 60 });
  for (let k = 0; k < 26; k++) { const a = (k / 26) * 2 * PI; b.at(Math.cos(a) * 0.86, 0.31, Math.sin(a) * 0.86, 0, 1, () => M.marigoldHead(b, 0.12, pickOf(['#ff8f12', '#ffa51f', '#e83b86']))); }
  // The body is the goat of the village. Small flowers cover it.
  const plain = new Build(); plain.at(0, 0, 0, 0, 1, () => F.goat(plain, { bell: false, flower: false, turn: 0.45, coat: ['#f7b21c', '#fff1c4', '#e06a1a'], mood: 'joy' }));
  b.at(0, 0.24, 0.02, 0.85, 1.42, () => {
    F.goat(b, { bell: true, flower: true, turn: 0.45, coat: ['#f3a81a', '#fff1c4', '#d9641a'], mood: 'joy' });
    const done = []; let guard = 0;
    while (done.length < 520 && guard++ < 40000) {
      const i = Math.floor(rnd() * (plain.p.length / 9)) * 9, p = [plain.p[i], plain.p[i + 1], plain.p[i + 2]], n = [plain.n[i], plain.n[i + 1], plain.n[i + 2]];
      // Not on the head, the feet, and the tail, so that the face stays clear.
      if (p[1] < 0.3 || p[2] > 0.36 || (p[1] > 0.98 && p[2] < 0) || Math.abs(p[0]) > 0.27) continue;
      if (done.some((q) => len(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.043)) continue;
      const out = V(p[0] * 2.2, (p[1] - 0.62) * 1.8, p[2] * 0.25).normalize().lerp(V(...n), 0.35).normalize(); done.push(p);
      const at = V(...p).addScaledVector(out, 0.03).toArray(), white = p[1] < 0.52 && Math.abs(p[0]) < 0.12;
      M.along(b, at, out.toArray(), rr(0, 6), () => M.smallBlossom(b, rr(0.042, 0.054), white ? '#fff3d0' : pickOf(['#ffd21a', '#ffb914', '#ff9a1c', '#ffcf14']), 0.35));
    }
  });
};
/** A tower of bánh tét and bánh chưng with a red ribbon: the large thing of a year with no animal of its own. */
const cakes = (b) => {
  b.glossy(0.4, () => b.cyl(0.95, 1.0, 0.2, '#8a3a22', [0, 0.1, 0], { seg: 60 })); for (let k = 0; k < 9; k++) { const row = k < 4 ? 0 : k < 7 ? 1 : 2, n = [4, 3, 2][row], i = k - [0, 4, 7][row]; b.at((i - (n - 1) / 2) * 0.42, 0.42 + row * 0.36, 0, 0, 1.9, () => M.cake(b, 0, 0, 0, FLAT, 0, 1)); }
  b.at(0, 1.5, 0, 0.2, 1, () => { b.box(0.86, 0.34, 0.86, '#4f7f38', [0, 0, 0], { round: 0.05 }); for (const q of [-1, 0, 1]) { b.box(0.03, 0.36, 0.89, '#e8d8a0', [q * 0.24, 0, 0], { round: 0.01 }); b.box(0.89, 0.36, 0.03, '#e8d8a0', [0, 0, q * 0.24], { round: 0.01 }); } b.at(0, 0.24, 0, 0, 1, () => blossomUp(b, 0.34)); });
};
const blossomUp = (b, r) => b.at(0, 0, 0, 0, 1, () => F.blossom(b, r), -FLAT + 0.5);

const W = 1.95;
/** A second gate: bamboo with nón lá hats, green leaves, and flowers. */
const hatGate = (b) => {
  const cane = (pts, r = 0.07) => b.glossy(0.35, () => b.tube(pts, (t) => r + (Math.floor(t * 26) % 5 === 0 ? 0.012 : 0), '#c9b45a', { n: 60, seg: 12 })), top = (t) => [mix(-W - 0.35, W + 0.35, t), 2.95 + 0.42 * Math.sin(PI * t), 0];
  for (const q of [-1, 1]) { for (const d of [-0.13, 0.13]) cane([[q * W + d, 0, 0], [q * W + d, 1.6, 0], [q * W + d * 0.8, 3.12, 0]]); for (const y of [0.7, 1.6, 2.5]) b.box(0.42, 0.07, 0.17, '#a8443a', [q * W, y, 0], { round: 0.03 }); for (const [dx, dz, s, c] of [[-0.24, 0.1, 0.72, 0], [0.22, 0.12, 0.76, 1], [0, 0.32, 0.8, 2]]) M.marigold(b, q * W + dx, 0, dz, s, [['#ff8f12', '#ffa51f'], ['#ffcf14', '#ffdc3c'], ['#e83b86', '#ff6fae']][c]); }
  cane(Array.from({ length: 9 }, (_, k) => top(k / 8)), 0.075); for (let k = 0; k <= 24; k++) { const [x, y] = top(k / 24); M.foliage(b, x, y + 0.03, 0, 0.17, { n: 34, size: 0.2, wide: 0.2, low: '#3f8a3c', high: '#9ccf5a' }); }
  // The hats: a cone of pale leaves with rings, and a ribbon.
  for (let k = 0; k < 5; k++) { const t = 0.14 + k * 0.18, [x, y] = top(t); b.at(x, y - 0.02, 0.26, 0, 1, () => { b.glossy(0.3, () => b.geo(new T.ConeGeometry(0.36, 0.34, 64, 14, true), (px, py, pz) => C('#f3e2b4').multiplyScalar(0.86 + 0.14 * Math.abs(Math.sin(py * 70)) + 0.05 * Math.sin(Math.atan2(pz, px) * 24)), { p: [0, 0, 0], vary: 0 })); b.ring(0.36, 0.012, '#c49a5a', [0, -0.17, 0], { r: [FLAT, 0, 0], seg: 60 }); b.at(0, 0.02, 0.2, 0, 1, () => F.blossom(b, 0.075, pickOf(['#ffd016', '#ff7fa8'])), -0.75); }, 1.0); b.tube([[x - 0.1, y - 0.2, 0.3], [x - 0.06, y - 0.5, 0.36], [x - 0.13, y - 0.72, 0.34]], 0.02, ['#e8477a', '#d42a22', '#7a55b8', '#1f9a82', '#e8477a'][k], { n: 8, seg: 6 }); }
};
const poles = (b, h = 3.1) => { for (const q of [-1, 1]) M.pole(b, q * W, 0, 0, h); };
const lanterns = (b) => { poles(b); M.line(b, b, [-W, 3.05, 0], [W, 3.05, 0], 5, { sag: 0.35, s: 1.05 }); };
const flags = (b) => { poles(b); M.line(b, b, [-W, 3.0, 0], [W, 3.0, 0], 9, { sag: 0.5, flags: true, s: 1.1 }); M.line(b, b, [-W, 2.72, 0.05], [W, 2.72, 0.05], 8, { sag: 0.55, flags: true, s: 0.9 }); };

/** The kind of a thing gives its view: [width, height] of the view in the model, and the middle of the view. */
export const VIEW_OF = { small: [2.0, 2.1, 0.8], large: [3.2, 3.5, 1.42], over: [5.7, 4.6, 1.95] };
/** The models of the things: [kind, function]. */
export const STREET_THINGS = {
  vantho: ['small', (b) => three(b, (k) => M.marigold(b, 0, 0, 0, 1.05, k === 1 ? ['#ffcf14', '#ffdc3c'] : ['#ff8f12', '#ffa51f']))],
  cuc: ['small', (b) => three(b, () => M.mum(b, 0, 0, 0, 0.9))],
  cuctim: ['small', (b) => three(b, (k) => M.mum(b, 0, 0, 0, 0.9, k === 2 ? ['#b5304f', '#ff86a6'] : ['#7a3fa0', '#d59af0']))],
  maoga: ['small', (b) => three(b, (k) => cockscomb(b, k))],
  huongduong: ['small', (b) => b.at(0, 0, 0, 0, 0.88, () => sunflowers(b))],
  dongtien: ['small', (b) => three(b, (k) => gerbera(b, k))],
  chongchong: ['small', (b) => b.at(0, 0, 0, 0, 0.74, () => pinwheels(b))],
  du: ['small', (b) => b.at(0, 0, 0, 0, 0.88, () => umbrellas(b))],
  mai: ['large', (b) => M.mai(b, 0, 0, 0, 1.1, { gifts: 7 })],
  tac: ['large', (b) => M.kumquat(b, 0, 0, 0, 1.2)],
  dua: ['large', (b) => { M.melons(b, 0, 0, 0, 1.25); for (const q of [-1, 1]) M.mum(b, q * 0.98, 0, 0.42, 0.62, ['#b5304f', '#ff86a6']); }],
  giay: ['large', (b) => M.paperflower(b, 0, 0, 0, 1.04)],
  xuong: ['large', flowerBoat],
  goat: ['large', flowerGoat],
  banh: ['large', cakes],
  cong: ['over', (b) => M.gate(b, b, 0, 0, 0, 0, 1, W * 2)],
  long: ['over', lanterns],
  co: ['over', flags],
  nonla: ['over', hatGate],
};

const HULL = { pole: false, s: 1.18, hull: '#8a5232' };
/** The front side of the boat. The game draws it over the things, so that they stand in the boat. */
export const cargoHull = (b) => {
  boat(b, 0, 0, 0, 0, null, HULL);
  const keep = { p: [], n: [], c: [] };
  for (let i = 0; i < b.p.length; i += 9) if (b.p[i + 2] > 0.1 && b.p[i + 5] > 0.1 && b.p[i + 8] > 0.1) for (const k of ['p', 'n', 'c']) keep[k].push(...b[k].slice(i, i + 9));
  Object.assign(b, keep);
};
/** The boat that brings the things. A woman with a nón lá stands at the end. */
export const cargoBoat = (b) => {
  boat(b, 0, 0, 0, 0, null, HULL);
  b.at(1.95, 0.42, 0, -0.35, F.scaleOf('elder') * 0.94, () => F.person(b, { who: 'elder', cloth: { top: '#8a4fa8', low: '#26222a', kind: 'baba', print: false, trim: '#6d3a88' }, hair: { style: 'knot', color: '#2a211e' }, mood: 'joy', hands: [[-0.45, 1.25, 0.3], [0.3, 1.02, 0.36]],
    over: (q, y, k) => q.at(0, y + 0.33 * k, -0.05, 0, k, () => q.glossy(0.3, () => { for (const f of [1, 0.985]) q.geo(new T.ConeGeometry(0.56 * f, 0.4 * f, 64, 12, true), (x, h) => C('#f3e2b4').multiplyScalar(0.86 + 0.14 * Math.abs(Math.sin(h * 70))), { p: [0, 0, 0], vary: 0 }); q.ring(0.56, 0.014, '#c49a5a', [0, -0.2, 0], { r: [FLAT, 0, 0], seg: 60 }); }), -0.16) }));
  b.tube([[1.75, 1.75, 0.5], [2.15, 0.6, 0.62], [2.45, -0.5, 0.7]], 0.03, '#b98552', { n: 14, seg: 8 });
};

// ---- The visitors ----

const STEP = [[[-0.12, 0, 0.13], [0.12, 0.05, -0.08]], [[-0.12, 0.05, -0.08], [0.12, 0, 0.13]], [[-0.13, 0, 0], [0.13, 0, 0]]];
const ARMS = [[[-0.33, 0.62, 0.14], [0.33, 0.62, -0.08]], [[-0.33, 0.62, -0.08], [0.33, 0.62, 0.14]], [[-0.38, 1.24, 0.12], [0.38, 1.24, 0.12]]];
const OLD_ARMS = [[[-0.4, 1.0, 0.16], [0.36, 1.12, 0.28]], [[-0.4, 1.02, 0.1], [0.36, 1.14, 0.26]], [[-0.46, 1.62, 0.2], [0.46, 1.62, 0.2]]];
const OLD_STEP = [[[-0.13, 0, 0.17], [0.13, 0.06, -0.1]], [[-0.13, 0.06, -0.1], [0.13, 0, 0.17]], [[-0.14, 0, 0], [0.14, 0, 0]]];
/** The views of the visitors: [width, height, the middle]. */
export const VISITOR_VIEW = { child: [1.5, 1.6, 0.68], elder: [1.75, 2.05, 0.94], goat: [1.5, 1.5, 0.6], kid: [1.0, 0.95, 0.36], dog: [1.0, 0.95, 0.36] };
/** The visitors: [the size, function (picture)]. The pictures 0 and 1 are the two steps, and 2 is the joy. */
export const VISITORS = {
  soi: ['dog', (k) => (b) => F.puppy(b, { pose: ['stand', 'run', 'sit'][k], turn: k === 1 ? -0.12 : 0.1, mood: k === 2 ? 'joy' : 'happy' })],
  be: ['child', (k) => boy('#2563a8', { hands: ARMS[k], feet: STEP[k], mood: k === 2 ? 'joy' : 'laugh' })],
  chi: ['child', (k) => girl('#d42a22', 'buns', { hands: ARMS[k], feet: STEP[k], mood: k === 2 ? 'joy' : 'smile' })],
  ong: ['elder', (k) => grandpa({ hands: OLD_ARMS[k], feet: OLD_STEP[k], mood: k === 2 ? 'joy' : 'smile' })],
  ba: ['elder', (k) => grandma({ hands: OLD_ARMS[k], feet: OLD_STEP[k], mood: k === 2 ? 'joy' : 'smile' })],
  de: ['goat', (k) => (b) => F.goat(b, { flower: true, leap: k === 2 ? 1 : 0, turn: k ? -0.12 : 0.12, nod: k === 1 ? 0.08 : 0, mood: k === 2 ? 'joy' : 'happy' })],
  decon: ['kid', (k) => (b) => F.goat(b, { young: true, bell: false, coat: WHITE, leap: k ? 1 : 0, turn: k ? -0.1 : 0.1, mood: k === 2 ? 'joy' : 'happy' })],
};
