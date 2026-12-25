// The pictures of the library (Thư viện): the open book, the ground, and the people and things that stand up from its pages.
//
// All the pictures have the same camera (BOOK_UP in js/logic/devices.js) and almost parallel lines, so the app can put them together at any place of a page
// (js/core/popup.js). Lengths are units of the book: the paper is 12 wide, and a grown person is about 2.2 high. The point (0, 0, 0)
// of a model is the point that stands on the paper, and the place of this point in the picture goes to data/world.json.

import { T, V, C, rnd, rr, pickOf, clamp, mix, smooth, reseed, noise, fbm, leaves, thatch } from './lib.js';
import { Clay, stamp } from './clay.js';
import * as F from './figures.js';
import * as N from './nature.js';
import * as K from './people.js';
import * as H from './houses.js';
import { basket } from './tet.js';
import { cloud } from './tet-tao.js';
import { olderIcons, olderPictures } from './books-older.js';
import { BOOK_UP, LAYER, JOINT, SPAN, TEN, CUPS, HANG } from '../../js/logic/devices.js';

const PI = Math.PI, FLAT = PI / 2, len = Math.hypot;
const INK = '#1d1512', GOLD = '#f0b42c', RED = '#d42a22', SOIL = '#a8764a', GRASS = ['#6fa84a', '#a5cc62'];

const shapeOf = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
/** A flat piece of ground with round corners. top(x, z) gives the color. */
function plate(b, w, d, h, side, top, { r = 0.5, y0 = 0, wave = 0 } = {}) {
  const nx = Math.round(w * 14), nz = Math.round(d * 14), edge = (x, z) => { const qx = Math.max(Math.abs(x) - w / 2 + r, 0), qz = Math.max(Math.abs(z) - d / 2 + r, 0); return len(qx, qz) - r; };
  const c = new Clay(); c.part((x, y, z) => { const e = edge(x, z), k = Math.max(Math.abs(y - y0 - h / 2) - h / 2 + 0.03, e + 0.03); return Math.max(k, 0) + Math.min(k, 0) - 0.03; }, [[-w / 2, y0 - 0.01, -d / 2], [w / 2, y0 + h + 0.03, d / 2]], (x, y, z) => (y > y0 + h - 0.04 ? top(x, z) : C(side).multiplyScalar(0.9 + 0.2 * noise(x * 6, y * 14 + z * 3))), { k: 0.001, gloss: wave ? 0.5 : 0.05 });
  stamp(b, c.mesh(Math.max(0.03, Math.min(0.06, w / 200))));
  return nx * nz;
}
const grassAt = (x, z) => C(GRASS[0]).lerp(C(GRASS[1]), clamp(fbm(x * 0.8 + 7, z * 1.1 + 3) * 1.25 - 0.1));
const tufts = (b, w, d, y, n, seed = 3) => { reseed(seed); for (let i = 0; i < n; i++) { const x = rr(-w / 2, w / 2), z = rr(-d / 2, d / 2), h = rr(0.07, 0.15); for (let k = 0; k < 4; k++) b.cone(0.016, h, C(pickOf(['#5f9a3f', '#8cbf4e', '#b2d668'])), [x + rr(-0.05, 0.05), y + h / 2, z + rr(-0.03, 0.03)], { seg: 4, r: [rr(-0.3, 0.3), 0, rr(-0.35, 0.35)] }); if (rnd() < 0.16) b.ball(0.035, pickOf(['#ffffff', '#ffd84a', '#ff9ec0']), [x, y + h, z], { seg: 8, rows: 6 }); } };

// ---- The book and the ground ----

/** The open book: a cover, two blocks of paper, and the line in the middle. */
function openBook(b) {
  const W = 6.05, D = 5.5, curve = (t) => 0.3 * Math.exp(-(((t - 0.13) / 0.16) ** 2)) + 0.34 * (1 - t ** 3) * 0.55 + 0.1;
  b.glossy(0.35, () => { b.box(W * 2 + 0.36, 0.14, D + 0.4, '#8f3b2c', [0, -0.42, 0], { round: 0.07, seg: 4, vary: 0 }); });
  for (const q of [-1, 1]) {
    for (let k = 0; k < 7; k++) b.sheet(46, 2, (t, u) => [q * (t * W + 0.02 - k * 0.006), curve(t) * (1 - k * 0.12) - 0.36 - k * 0.012, (u - 0.5) * (D - k * 0.01)], (t) => C(k ? '#e8d9b8' : '#fffaec').multiplyScalar(0.8 + 0.2 * smooth(0, 0.09, t)), { flip: q > 0, up: true });
    // The edge of the paper block: many thin lines.
    for (const z of [-1, 1]) b.sheet(46, 14, (t, u) => [q * (t * W + 0.02), mix(-0.36, curve(t) - 0.36, u), z * (D / 2)], (t, u, i, j) => C(j % 2 ? '#e2cfa8' : '#fff6e0'), { flip: (q > 0) !== (z > 0) });
    b.sheet(2, 14, (t, u) => [q * (W + 0.02), mix(-0.36, curve(1) - 0.36, u), (t - 0.5) * D], (t, u, i, j) => C(j % 2 ? '#e2cfa8' : '#fff6e0'), { flip: q > 0 });
  }
  b.glossy(0.4, () => b.sheet(6, 30, (t, u) => [0.55 + (t - 0.5) * 0.3 + 0.05 * Math.sin(u * 5), 0.0 - 0.12 * Math.max(0, u - 0.9) * 10 * 0.3, D / 2 - 0.2 + u * 0.95], (t) => C('#d8362c').multiplyScalar(0.85 + 0.3 * t), { up: true }));
}
const GROUND = [10.9, 4.7];
const ground = (kind) => (b) => {
  const [w, d] = GROUND;
  if (kind === 'grass') { plate(b, w, d, 0.13, SOIL, grassAt, { y0: -0.13 }); tufts(b, w - 0.6, d - 0.5, 0, 150); return; }
  if (kind === 'sand') { plate(b, w, d, 0.13, '#c99a58', (x, z) => C('#efc987').lerp(C('#f9e2ae'), clamp(fbm(x * 1.2, z * 1.6) * 1.2 + 0.12 * Math.sin(z * 9 + 2 * Math.sin(x * 1.3)))), { y0: -0.13 }); reseed(5); for (let i = 0; i < 26; i++) b.ball(rr(0.04, 0.1), pickOf(['#d9b27a', '#c9a06a', '#e8d2a4']), [rr(-5, 5), 0.02, rr(-2, 2)], { s: [1, 0.6, 1], seg: 9, rows: 7 }); return; }
  if (kind === 'moon') { reseed(12); const pits = Array.from({ length: 13 }, () => [rr(-5, 5), rr(-2, 2), rr(0.22, 0.6)]); plate(b, w, d, 0.13, '#b89a58', (x, z) => { let k = 0, e = 0; for (const [a, c, r] of pits) { const q = len(x - a, (z - c) * 1.15) / r; k = Math.max(k, smooth(1, 0.8, q)); e = Math.max(e, smooth(1.25, 1.05, q) * smooth(0.9, 1.05, q)); } return C('#f0dc9c').lerp(C('#fff3c4'), fbm(x * 1.4, z * 1.6)).lerp(C('#cdb06a'), k * 0.8).lerp(C('#fffbe2'), e * 0.8); }, { y0: -0.13 }); return; }
  if (kind === 'yard') { plate(b, w, d, 0.13, '#b06a48', (x, z) => { const row = Math.floor(z / 0.34), off = row % 2 ? 0.33 : 0, u = (x + off) / 0.66, i = Math.floor(u), fx = u - i, fz = z / 0.34 - row, gap = Math.min(fx * 0.66, (1 - fx) * 0.66, fz * 0.34, (1 - fz) * 0.34); return C(['#d98d62', '#cf7f55', '#e29c70'][Math.abs((i * 7 + row * 3) % 3)]).lerp(C('#f0cfa2'), smooth(0.03, 0.012, gap)); }, { y0: -0.13 }); return; }
  const wave = (x, z) => { const k = 0.5 + 0.5 * Math.sin(z * 7 + 1.6 * Math.sin(x * 1.1 + z)) * Math.sin(x * 2.1 + z * 1.7); return C('#2f93c4').lerp(C('#7fd0e6'), clamp(k * 0.75 + 0.2 * fbm(x, z))); };
  if (kind === 'coast') { const shore = (z) => 0.55 + 0.4 * Math.sin(z * 1.4 + 0.6); plate(b, w, d, 0.13, '#2a7fae', (x, z) => { const q = x - shore(z); return q < 0 ? wave(x, z).lerp(C('#e6f8fa'), smooth(-0.3, -0.05, q) * 0.8) : q < 0.35 ? C('#f3d79c') : grassAt(x, z); }, { y0: -0.13, wave: 1 }); return; }
  plate(b, w, d, 0.13, '#2a7fae', wave, { y0: -0.13, wave: 1 });
};
/** One side of the stream. Its right end is the edge of the water, and it is 5 long. */
const bank = (b) => { plate(b, 5, 3.6, 0.42, SOIL, grassAt, { r: 0.32 }); b.at(0, 0.42, 0, 0, 1, () => tufts(b, 4.6, 3.1, 0, 60)); reseed(9); for (let i = 0; i < 7; i++) b.ball(rr(0.1, 0.2), pickOf(['#9aa0a0', '#b3b6ae', '#868d8f']), [2.45 + rr(-0.06, 0.08), rr(0, 0.16), rr(-1.3, 1.7)], { s: [1, 0.8, 1], seg: 14, rows: 10 }); };
/** One side of the dike (đê): a wall of earth with grass on it. */
const dike = (b) => {
  b.sheet(100, 40, (t, u) => { const a = u * PI, w = 0.95 - 0.35 * Math.sin(a), y = 1.18 * Math.sin(a) ** 0.55; return [(t - 0.5) * 5, y, Math.cos(a) * w + 0.03 * noise(t * 30, u * 9)]; }, (t, u) => C(SOIL).lerp(C('#c89058'), noise(t * 40, u * 16) * 0.7).lerp(grassAt(t * 5, u * 3), smooth(0.18, 0.34, Math.sin(u * PI) - 0.42 + 0.25 * noise(t * 22, u * 6))));
  b.sheet(2, 24, (t, u) => { const a = u * PI, w = 0.95 - 0.35 * Math.sin(a), y = 1.18 * Math.sin(a) ** 0.55; return [2.5, y * t, Math.cos(a) * w * (0.4 + 0.6 * t)]; }, (t, u) => C('#8f5f3a').lerp(C('#b98250'), noise(t * 9, u * 14)));
  b.at(0, 1.18, 0.1, 0, 1, () => tufts(b, 4.7, 0.7, -0.05, 26, 8));
};
/** Bags of earth for the dike. n joints wide. */
const sack = (n) => (b) => { reseed(n); const w = n * JOINT; for (let row = 0; row < 3; row++) { const k = row % 2 ? n + 1 : n; for (let i = 0; i < k; i++) { const half = row % 2 && (i === 0 || i === k - 1), L = (half ? 0.5 : 1) * JOINT, x = row % 2 ? (i === 0 ? L / 2 : i === k - 1 ? w - L / 2 : i * JOINT) : (i + 0.5) * JOINT, c = new Clay(); c.part((X, Y, Z) => { const q = len(Math.max(Math.abs(X) - L / 2 + 0.17, 0), Math.max(Math.abs(Y) - 0.06, 0), Math.max(Math.abs(Z) - 0.42 + 0.15, 0)) - 0.16; return q; }, [[-L / 2, -0.24, -0.45], [L / 2, 0.24, 0.45]], (X, Y, Z) => C('#d8b67c').multiplyScalar(0.86 + 0.16 * Math.sin(X * 60) * Math.sin(Y * 60 + Z * 20)), { gloss: 0.05 }); b.at(x - w / 2, 0.2 + row * 0.36, rr(-0.03, 0.03), rr(-0.03, 0.03), 1, () => { stamp(b, c.mesh(0.022)); b.ball(0.05, '#b48a50', [L / 2 - 0.05, 0.08, 0.3], { seg: 10, rows: 8 }); }); } } };
/** Water that runs through the hole of the dike. It is 2 wide. */
const flow = (b) => { b.glossy(0.7, () => b.sheet(50, 40, (t, u) => { const z = mix(-0.9, 1.9, u), y = 0.95 * smooth(0.55, 0.1, u) + 0.05 + 0.05 * Math.sin(t * 26 + u * 5) * (0.3 + u); return [(t - 0.5) * 2 * (1 + 0.55 * smooth(0.4, 1, u)), y, z]; }, (t, u) => C('#3c9dcc').lerp(C('#e4f7fb'), clamp(0.18 + 0.55 * Math.abs(Math.sin(t * 17 + 2 * Math.sin(u * 7))) * (0.35 + u))), { up: true, flip: true })); for (let i = 0; i < 26; i++) b.ball(rr(0.05, 0.13), '#f4fcff', [rr(-1.3, 1.3), 0.08, rr(1.3, 1.95)], { seg: 12, rows: 9, s: [1.2, 0.7, 1] }); };
/** One layer of the mountain, n steps high. */
const rock = (n) => (b) => { reseed(n * 7); const h = n * LAYER, c = new Clay(); c.part((x, y, z) => { const a = Math.atan2(z, x), R = 1.62 + 0.09 * Math.sin(a * 5 + n) + 0.05 * Math.sin(a * 11 + y * 6), q = len(x, z * 1.18) - R - 0.05 * Math.sin(y * 13 / n + a * 3); const e = Math.max(q, Math.abs(y - h / 2) - h / 2 + 0.05); return Math.max(e, 0) + Math.min(e, 0) - 0.05; }, [[-1.85, 0, -1.6], [1.85, h, 1.6]], (x, y, z) => { const k = noise(x * 5 + n, y * 9 + z * 5); return y > h - 0.1 - 0.12 * noise(Math.atan2(z, x) * 7, 3) ? grassAt(x + n, z) : C(['#a88a6c', '#9a8f86', '#8f8278'][n - 1]).lerp(C('#d9c4a2'), k * 0.75); }, { gloss: 0.06 }); stamp(b, c.mesh(0.035)); };
/** A small house on posts. */
const stilt = (b) => b.at(0, 0, 0, 0.32, 0.62, () => { for (const x of [-0.75, 0.75]) for (const z of [-0.5, 0.5]) b.cyl(0.07, 0.08, 0.6, '#7a5236', [x, 0.3, z], { seg: 10 }); b.box(2, 0.1, 1.45, '#a87647', [0, 0.62, 0], { round: 0.03 }); b.box(1.6, 0.8, 1.0, (x, y) => C('#d9ae6c').multiplyScalar(0.92 + 0.12 * Math.sin(x * 40)), [0, 1.05, 0], { round: 0.02 }); b.box(0.42, 0.62, 0.05, '#5a3a26', [0, 0.98, 0.51], { round: 0.02 }); for (const x of [-0.52, 0.52]) b.box(0.32, 0.32, 0.05, '#ffd877', [x, 1.1, 0.51], { round: 0.02 }); b.at(0, 1.38, 0.78, 0, 1, () => thatch(b, { low: 2.4, high: 1.9, run: 0.78, rise: 1.0, layers: 6 })); b.at(0, 1.38, -0.78, PI, 1, () => thatch(b, { low: 2.4, high: 1.9, run: 0.78, rise: 1.0, layers: 6 })); });

// ---- The pictures at the back ----

const hills = (b) => { reseed(12); for (const [x, z, r, h] of [[-2.6, 0, 1.7, 1.5], [0.2, -0.5, 2.2, 2.2], [2.7, 0, 1.6, 1.25]]) { b.geo(new T.SphereGeometry(1, 60, 24, 0, 2 * PI, 0, FLAT), (px, py, pz) => C('#5f9f56').lerp(C('#b4d678'), clamp(py * 0.8 + 0.3 * fbm(px * 4 + x, pz * 4 + py * 3))), { p: [x, 0, z], s: [r, h, 0.7], vary: 0 }); for (let i = 0; i < 9; i++) { const a = rr(-1, 1), y = Math.sqrt(Math.max(0, 1 - a * a)) * rr(0.35, 0.85); N.tree(b, x + a * r * 0.9, y * h * 0.94, z + 0.5 * Math.sqrt(Math.max(0, 1 - a * a - y * y)) + 0.1, 0.2); } } };
const mountain = (b) => { const c = new Clay(), peak = (px, pz, r, h) => (x, y, z) => { const q = len(x - px, (z - pz) * 1.5), a = Math.atan2(z - pz, x - px), t = clamp(y / h); return (q - r * (1 - t) ** 0.78 * (1 + 0.1 * Math.sin(a * 6 + y * 1.7) + 0.05 * Math.sin(a * 13 - y * 3)) - 0.08) * 0.6; }; const paint = (x, y, z) => { const k = fbm(x * 2.2, y * 2.6 + z); return y > 3.1 + 0.5 * k ? C('#ffffff') : C('#4d8a5c').lerp(C('#8fb86c'), clamp(k * 1.2)).lerp(C('#8a93a0'), smooth(1.5, 2.9, y + k * 0.8)); }; for (const [px, pz, r, h] of [[-0.2, 0, 1.75, 4.3], [-1.55, 0.2, 1.05, 2.5], [1.35, 0.25, 1.2, 2.9]]) c.part(peak(px, pz, r, h), [[px - r * 1.3, 0, pz - r], [px + r * 1.3, h, pz + r]], paint, { k: 0.12, edge: 0.05 }); stamp(b, c.mesh(0.045)); for (const [x, y, s, k] of [[-1.45, 1.7, 0.75, 1], [1.35, 2.05, 0.62, 2]]) b.at(x, y, 0.95, 0, s, () => cloud(b, k)); };
const grove = (b) => { reseed(4); for (const [x, z, n, h] of [[-1.1, -0.3, 8, 5.2], [0.2, 0, 9, 5.6], [1.25, -0.3, 7, 4.7]]) N.bamboo(b, x, 0, z, n, h); for (const x of [-1.5, -0.3, 0.9]) N.bush(b, x, 0, 0.45, 0.6); };
const hut = (b) => b.at(0, 0, 0, 0.22, 0.78, () => { b.box(2.9, 0.16, 2.1, '#b08a5c', [0, 0.08, 0], { round: 0.05 }); b.box(2.4, 1.35, 1.5, (x, y) => C('#c99a5c').multiplyScalar(0.9 + 0.13 * Math.sin(y * 34)), [0, 0.82, -0.1], { round: 0.03 }); for (const x of [-1.25, 1.25]) b.cyl(0.07, 0.08, 1.5, '#7a5236', [x, 0.85, 0.85], { seg: 10 }); b.box(0.62, 1.05, 0.06, '#4a3222', [0.1, 0.7, 0.67], { round: 0.02 }); b.box(0.5, 0.42, 0.06, '#e8b25a', [-0.72, 0.95, 0.67], { round: 0.02 }); b.at(0, 1.42, 1.15, 0, 1, () => thatch(b, { low: 3.4, high: 2.6, run: 1.2, rise: 1.15, layers: 8 })); b.at(0, 1.42, -1.15, PI, 1, () => thatch(b, { low: 3.4, high: 2.6, run: 1.2, rise: 1.15, layers: 8 })); H.jar(b, 1.5, 0, 1.15, 0.55); });
const richHouse = (b) => b.at(0, 0, 0, -0.16, 0.56, () => H.home(b));
const palaceBack = (b) => b.at(0, 0, 0, 0, 0.66, () => H.dinh(b));
const dryTree = (b) => {
  reseed(6); const w = '#9a7a58', tips = [], arm = (p, a, L, r, k) => { const e = [p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L, p[2] + rr(-0.15, 0.15)]; b.tube([p, [mix(p[0], e[0], 0.5) + rr(-0.05, 0.05), mix(p[1], e[1], 0.5) + 0.04, mix(p[2], e[2], 0.5)], e], (t) => r * (1 - 0.4 * t), w, { n: 8, seg: 9 }); b.ball(r * 0.6, w, e, { seg: 9, rows: 7 }); if (!k) { tips.push(e); return; } for (const q of k > 2 ? [-1, 0, 1] : [-1, 1]) arm(e, a + q * rr(0.4, 0.62) + rr(-0.1, 0.1), L * rr(0.62, 0.76), r * 0.6, k - 1); };
  arm([0, -0.05, 0], FLAT, 1.5, 0.17, 3); tips.forEach(([x, y, z], i) => { if (i % 2) b.sheet(6, 3, (t, u) => [x + 0.02 + (u - 0.5) * 0.13 * Math.sin(PI * clamp(t * 0.96 + 0.02)), y - t * 0.27, z + 0.05 + 0.05 * Math.sin(t * PI)], () => C(pickOf(['#d8a04a', '#c98a3a', '#e0b45c'])), { up: true }); });
};
const sun = (R, rays) => (b) => { b.glossy(0.5, () => { b.ball(R, '#ffc62e', [0, 0, 0], { s: [1, 1, 0.42], seg: 60, rows: 40, vary: 0 }); for (let k = 0; k < rays; k++) { const a = (k / rays) * PI * 2, q = R * (k % 2 ? 1.36 : 1.46); b.at(Math.cos(a) * q, Math.sin(a) * q, 0, 0, 1, () => b.cone(R * 0.17, R * (k % 2 ? 0.34 : 0.5), k % 2 ? '#ff9a2a' : '#ffb52a', [0, 0, 0], { seg: 18, vary: 0, s: [1, 1, 0.6] }), 0, a - FLAT); } }); for (const q of [-1, 1]) { F.eye(b, [q * R * 0.34, R * 0.12, R * 0.36], R * 0.15, { turn: q * 0.12 }); b.ball(R * 0.14, '#ff8a4a', [q * R * 0.56, -R * 0.16, R * 0.3], { s: [1, 0.7, 0.3], seg: 16, rows: 12, vary: 0 }); } b.tube([-1, -0.5, 0, 0.5, 1].map((t) => [t * R * 0.26, -R * 0.24 + t * t * R * 0.1, R * 0.4]), R * 0.035, '#8a3a1a', { n: 14, seg: 8, vary: 0 }); };
const moon = (b) => b.glossy(0.4, () => { const c = new Clay(); c.ball([0, 0, 0], [0.5, 0.5, 0.2], '#ffe9a0', { gloss: 0.4 }); c.cutBall([0.26, 0.12, 0.05], [0.4, 0.4, 0.5], '#f4d678', { k: 0.03 }); stamp(b, c.mesh(0.014)); b.tube([[-0.36, 0.04, 0.17], [-0.3, 0, 0.19], [-0.23, 0.03, 0.19]], 0.018, INK, { n: 8, seg: 6, vary: 0 }); });
const clouds = (tint, k = 1) => (b) => { b.at(-1.0, 0.1, 0, 0, 1.15, () => cloud(b, 0, tint)); b.at(0.75, 0.42, -0.35, 0, 1.0, () => cloud(b, 1, tint)); if (k > 1) b.at(1.9, 0, 0.1, 0, 0.9, () => cloud(b, 2, tint)); };
const isle = (b) => { plate(b, 3, 1.5, 0.3, '#d2a662', () => C('#f5dc9c'), { r: 0.7 }); b.geo(new T.SphereGeometry(1, 50, 20, 0, 2 * PI, 0, FLAT), (x, y, z) => grassAt(x * 2, z * 2 + y), { p: [0.1, 0.28, -0.1], s: [1.05, 0.72, 0.55], vary: 0 }); reseed(3); N.palm(b, -0.5, 0.6, 0.1, 1.9, 0.6, 2.8, 0.42); N.palm(b, 0.5, 0.75, 0, 1.6, 0.6, 0.3, 0.38); for (const [x, y, z, r] of [[0.95, 0.42, 0.4, 0.16], [1.15, 0.38, 0.45, 0.1], [0.78, 0.38, 0.52, 0.09]]) nugget(b, x, y, z, r); };

// ---- Gold ----

function nugget(b, x, y, z, r) { b.at(x, y, z, r * 9, r, () => { const c = new Clay(); for (const [px, py, pz, q] of [[0, 0, 0, 0.8], [0.5, 0.1, 0.12, 0.5], [-0.46, -0.06, 0.16, 0.55], [0.06, 0.42, -0.05, 0.52], [-0.2, 0.18, 0.42, 0.4]]) c.ball([px, py, pz], [q, q * 0.86, q * 0.9], '#ffc21f', { k: 0.05, gloss: 1.62 }); stamp(b, c.mesh(0.05)); }); }
const gold = (n) => (b) => { const r = [0, 0.21, 0.28, 0.35][n]; nugget(b, 0, r * 0.72, 0, r); };
const goldHill = (b) => { reseed(8); for (let i = 0; i < 90; i++) { const a = rr(0, 2 * PI), q = Math.sqrt(rnd()), h = (1 - q) * 1.55; nugget(b, Math.cos(a) * q * 1.5, 0.1 + h * rr(0.7, 1), Math.sin(a) * q * 0.7, rr(0.17, 0.32)); } };

// ---- Bamboo ----

/** A piece of bamboo from left to right. n joints, each `joint` long. */
function cane(b, n, joint, r, color = '#8fb24a') { const L = n * joint, a0 = C(color), a1 = C('#c8dc7e'); b.glossy(0.4, () => { for (let i = 0; i < n; i++) b.lathe([[r * 0.9, 0], [r * 1.09, 0.025], [r * 0.96, 0.07], [r * 0.93, joint * 0.5], [r * 0.96, joint - 0.07], [r * 1.09, joint - 0.025], [r * 0.9, joint]], (x, y, z) => a0.clone().lerp(a1, clamp(0.35 + 0.4 * Math.sin(Math.atan2(z, x) * 3 + i))).multiplyScalar(y < 0.05 || y > joint - 0.05 ? 0.72 : 1), [-L / 2 + i * joint, 0, 0], { r: [0, 0, -FLAT], seg: 30, vary: 0.05 }); }); for (const q of [-1, 1]) { b.cyl(r * 0.92, r * 0.92, 0.02, '#f0e6b4', [q * (L / 2), 0, 0], { r: [0, 0, FLAT], seg: 26, vary: 0 }); b.cyl(r * 0.6, r * 0.6, 0.024, '#8a7a44', [q * (L / 2), 0, 0], { r: [0, 0, FLAT], seg: 22, vary: 0 }); } }
const bam = (n) => (b) => b.at(0, 0.17, 0, 0.05, 1, () => cane(b, n, JOINT, 0.165));
/** Ten joints that stand. Two colors, so that the child can see each ten. */
const ten = (color) => (b) => b.at(0, TEN / 2, 0, 0, 1, () => cane(b, 10, TEN / 10, 0.135, color), 0, FLAT);
/** n sticks of bamboo in one bundle. */
const sticks = (n) => (b) => { reseed(n); const at = [[[0, 0]], [[-0.1, 0], [0.1, 0]], [[-0.1, 0], [0.1, 0], [0, 0.17]], [[-0.1, 0], [0.1, 0], [-0.1, 0.19], [0.1, 0.19]], [[-0.19, 0], [0, 0], [0.19, 0], [-0.1, 0.17], [0.1, 0.17]]][n - 1]; b.at(0, 0.12, 0, 0, 1, () => { for (const [x, y] of at) b.at(x, y, 0, 0.0, 1, () => b.at(0, 0, 0, FLAT, 1, () => cane(b, 3, 0.3, 0.095, pickOf(['#8fb24a', '#9dbd55', '#7fa63f'])))); if (n > 1) b.ring(0.16 + n * 0.022, 0.025, '#c96a3a', [0, (at.at(-1)[1]) / 2, 0.3], { s: [1 + n * 0.04, 0.7 + n * 0.09, 1] }); }); };
/** The high pole of one hundred joints, with a red mark at each ten. */
const pole100 = (b) => { for (let i = 0; i < 10; i++) b.at(0, i * TEN + TEN / 2, 0, 0, 1, () => cane(b, 10, TEN / 10, 0.135, i % 2 ? '#a9c65c' : '#6f9f3f'), 0, FLAT); reseed(2); for (let k = 0; k < 9; k++) { const a = k * 2.4; b.sheet(10, 2, (t, u) => [Math.cos(a) * t * 0.85, 10 * TEN + 0.28 * Math.sin(t * PI) - 0.25 * t, Math.sin(a) * t * 0.3 + (u - 0.5) * 0.17 * Math.sin(PI * clamp(t + 0.08))], () => C(pickOf(['#7fb046', '#5f9438'])), { up: true }); } };
/** Đòn gánh: a flat bamboo bar on the shoulder. */
const bar = (b) => b.glossy(0.3, () => b.sheet(70, 14, (t, u) => { const x = (t - 0.5) * 5.3, a = u * 2 * PI; return [x, 0.05 * Math.cos(a) - 0.16 * (x / 2.65) ** 2 + 0.1, 0.1 * Math.sin(a)]; }, (t) => C('#c79a55').lerp(C('#8a5f30'), Math.abs(Math.sin(t * 28)) > 0.985 ? 0.9 : 0.1), { flip: true }));
/** A basket with its ropes. The ropes come together `up` over the bottom. */
const hangBasket = (up, cloth) => (b) => { if (cloth) b.lathe([[0.02, 0], [0.5, 0.0], [0.78, 0.14], [0.9, 0.42], [0.94, 0.5], [0.86, 0.5], [0.8, 0.36], [0.5, 0.12], [0.02, 0.1]], (x, y, z) => (y > 0.44 ? C(GOLD) : C(cloth).multiplyScalar(0.86 + 0.16 * Math.sin(Math.atan2(z, x) * 16))), [0, 0, 0], { seg: 90 }); else basket(b, 0.86, 0.5, '#c98f4e'); for (const a of [0.7, 2.3, 3.9, 5.5]) b.tube([[Math.cos(a) * 0.82, 0.46, Math.sin(a) * 0.82], [Math.cos(a) * 0.36, mix(0.46, up, 0.6), Math.sin(a) * 0.36], [0, up, 0]], 0.022, '#9a7a4a', { n: 10, seg: 7 }); b.ball(0.06, '#9a7a4a', [0, up, 0], { seg: 12, rows: 9 }); };
/** A cloth bag with a strap. up: how high the strap goes. */
const pouch = (up, s = 1, color = '#b8542f') => (b) => { const c = new Clay(), q = C(color); c.ball([0, 0.52, 0], [0.74, 0.55, 0.5], q, { k: 0.1 }); c.limb([[0, 0.9, 0, 0.42], [0, 1.02, 0, 0.36]], q, { k: 0.12 }); c.cutBall([0, 1.2, 0], [0.42, 0.24, 0.32], '#6a2c18', { k: 0.04 }); b.at(0, 0, 0, 0, s, () => { stamp(b, c.mesh(0.024, (p, n, o) => { const line = Math.abs(Math.sin(p[0] * 16)) * smooth(0.2, 0.6, p[1]); o.r *= 0.9 + 0.12 * line; o.g *= 0.9 + 0.12 * line; o.b *= 0.9 + 0.12 * line; })); b.ring(0.42, 0.035, GOLD, [0, 0.96, 0], { r: [FLAT, 0, 0], s: [1, 0.78, 1], seg: 40 }); if (up) for (const e of [-1, 1]) b.tube([[e * 0.4, 0.98, 0], [e * 0.3, mix(1, up, 0.6), 0], [0, up, 0]], 0.03, '#e3a94a', { n: 10, seg: 8 }); }); };

// ---- Glass, water, and the things in it ----

/** The height of each cup of the birds. */
export const CUP_HIGH = { wide: 1.7, mid: 2.6, tall: 3.95 };
const JAR = { R: 1.27, H: 4.1 };
/**
 * A glass jar or a cup, painted point by point, because the child must see the water and the stones through it.
 * part: 'back' lies behind the water, 'front' lies before it, and 'all' has water in it up to the height `water`.
 * Returns the color of the point (x, y) as [r, g, b, a], from 0 to 1. (0, 0) is the middle of the bottom.
 */
export function glassAt({ R, H, part, water = 0 }, x, y) {
  const s = Math.sin(BOOK_UP), c = Math.cos(BOOK_UP), t = Math.abs(x) / R, over = (list) => list.reduce(([r, g, b, a], [q, k]) => { const all = k + a * (1 - k); return all ? [(q[0] * k + r * a * (1 - k)) / all, (q[1] * k + g * a * (1 - k)) / all, (q[2] * k + b * a * (1 - k)) / all, all] : [0, 0, 0, 0]; }, [0, 0, 0, 0]);
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), arc = (r) => (Math.abs(x) < r ? s * Math.sqrt(r * r - x * x) : 0);
  const line = (d, w) => smooth(w, w * 0.45, Math.abs(d)), inside = t < 1, list = [];
  const ring = (h, r, w) => { const e = len(x / r, (y - h * c) / (r * s)); return line((e - 1) * r * mix(s, 1, clamp(t * t)), w); };
  if (part !== 'front') {
    const far = len((x - 0.35) / (R * 1.35), (y + 0.02) / (R * 0.42)); list.push([rgb('#3a2628'), 0.42 * smooth(1, 0.45, far)]);
    if (inside && y > -arc(R) && y < H * c + arc(R)) list.push([rgb('#cfeaf2'), 0.34 + 0.2 * smooth(0.75, 1, t)]);
    if (y > H * c) list.push([rgb('#f4fcff'), 0.9 * ring(H, R, 0.05)]);
    list.push([rgb('#8fbfd2'), 0.5 * ring(0.05, R * 0.94, 0.035)]);
  }
  if (part === 'all' && water && Math.abs(x) < R - 0.1) { const r = R - 0.1, top = 0.1 + water; if (y > 0.1 * c - arc(r) && y < top * c + arc(r)) list.push([rgb(y > top * c - arc(r) ? '#a9e2f2' : '#4fb4dc'), 0.86]); }
  if (part !== 'back') {
    if (inside && y > -arc(R) && y < H * c - arc(R)) {
      list.push([rgb('#8cc4da'), 0.07 + 0.5 * smooth(0.8, 1, t) + 0.25 * smooth(0.16, 0, y + arc(R))]);
      const long = smooth(H * c * 0.1, H * c * 0.2, y + arc(R)) * smooth(H * c * 0.98, H * c * 0.86, y + arc(R)); list.push([[1, 1, 1], 0.72 * long * line(x + R * 0.66, R * 0.085)], [[1, 1, 1], 0.4 * long * line(x + R * 0.45, R * 0.035)], [[1, 1, 1], 0.42 * long * line(x - R * 0.78, R * 0.05)]);
    }
    if (y <= H * c) list.push([rgb('#f4fcff'), 0.95 * ring(H, R, 0.055)], [rgb('#7fb2c8'), 0.6 * ring(H - 0.09, R, 0.03)]);
    if (y < 0) list.push([rgb('#7fb2c8'), 0.8 * ring(0, R, 0.045)]);
  }
  return over(list);
}
export const GLASS = {
  'jar-back': { ...JAR, part: 'back' }, 'jar-front': { ...JAR, part: 'front' }, 'jar-low': { ...JAR, part: 'all', water: 1.2 },
  ...Object.fromEntries(CUPS.map(({ id, w }) => [`cup-${id}`, { R: w / 2 + 0.02, H: CUP_HIGH[id], part: 'front' }])),
  ...Object.fromEntries(CUPS.map(({ id, w }) => [`cup-${id}-back`, { R: w / 2 + 0.02, H: CUP_HIGH[id], part: 'back' }])),
};
const stone = (n) => (b) => { const r = [0, 0.27, 0.38, 0.47][n]; b.geo(new T.IcosahedronGeometry(1, 5), (x, y, z) => C(['', '#a9adb0', '#8f979c', '#b59a80'][n]).lerp(C('#e2e0d8'), fbm(x * 3 + n, y * 3 + z * 2) * 0.7), { p: [0, r * 0.82, 0], s: [r, r * 0.82, r * 0.9], vary: 0 }); };
const shell = (b) => { const L = 0.27; b.glossy(0.4, () => b.at(0, 0.03, 0, 0, 1, () => b.sheet(60, 20, (t, u) => { const a = mix(0.16, PI - 0.16, t), r = u * L * 1.9 * (1 + 0.04 * Math.abs(Math.sin(t * PI * 8))); return [Math.cos(a) * r, Math.sin(a) * r, 0.16 * Math.sin(u * PI * 0.62) + 0.025 * Math.abs(Math.sin(t * PI * 8)) * u]; }, (t, u) => C('#ffb7a0').lerp(C('#fff1e2'), Math.abs(Math.sin(t * PI * 8)) * 0.7).lerp(C('#f08a72'), Math.sin(u * 17) * 0.25 + 0.1), { flip: true }))); b.ball(0.07, '#f3a08a', [0, 0.05, 0.03], { seg: 16, rows: 12, s: [1.7, 0.8, 0.8] }); };
const leaf = (b) => b.glossy(0.3, () => { b.sheet(24, 14, (t, u) => { const w = (u - 0.5) * 2, W = 0.29 * Math.sin(PI * clamp(t * 0.985 + 0.01)) ** 0.8; return [(t - 0.5) * 1.05, 0.09 + 0.1 * Math.abs(w) * Math.sin(t * PI) + 0.08 * Math.cos(t * PI * 1.3), w * W * 0.9 + W * w * 0.4]; }, (t, u) => C('#63a83e').lerp(C('#c9e27a'), Math.abs(u - 0.5) < 0.06 || Math.abs(Math.sin(t * 22 + Math.abs(u - 0.5) * 16)) < 0.16 ? 0.75 : 0.1), { up: true }); b.tube([[-0.5, 0.15, 0], [-0.72, 0.2, 0]], 0.022, '#7f9a3c', { n: 4, seg: 7 }); });
const feather = (b) => b.glossy(0.25, () => { b.sheet(40, 12, (t, u) => { const w = (u - 0.5) * 2, W = 0.2 * Math.sin(PI * clamp(t * 0.88 + 0.12)) ** 0.7 * (Math.floor(t * 18) % 6 === 0 ? 0.72 : 1); return [(t - 0.45) * 1.15 + Math.abs(w) * 0.08, 0.1 + 0.16 * t * t + 0.05 * Math.abs(w), w * W]; }, (t, u) => C('#4fa6d8').lerp(C('#ffb93c'), smooth(0.62, 0.75, t)).lerp(C('#e4f4fb'), Math.abs(u - 0.5) < 0.05 ? 0.8 : 0), { up: true }); b.tube([[-0.5, 0.1, 0], [-0.75, 0.11, 0]], 0.02, '#e4f4fb', { n: 4, seg: 7 }); });
const stick = (b) => { b.at(0, 0.13, 0, 0.12, 1, () => { b.cyl(0.11, 0.12, 0.95, (x, y, z) => C('#9a6a42').multiplyScalar(0.85 + 0.25 * noise(Math.atan2(z, x) * 5, y * 4)), [0, 0, 0], { r: [0, 0, FLAT], seg: 22, rows: 20 }); for (const q of [-1, 1]) for (const [r, c] of [[0.105, '#e6c08c'], [0.06, '#c4925a']]) b.cyl(r, r, 0.96 + (r < 0.1 ? 0.01 : 0), c, [q * 0.003, 0, 0], { r: [0, 0, FLAT], seg: 20 }); b.tube([[0.1, 0.05, 0], [0.2, 0.2, 0.02], [0.24, 0.3, 0.02]], (t) => 0.05 - 0.02 * t, '#8a5a36', { n: 5, seg: 8 }); }); };
/** Gáo dừa: a scoop from the shell of a coconut, with water in it. */
const ladle = (b) => { b.lathe([[0.02, 0], [0.24, 0.04], [0.4, 0.2], [0.43, 0.42], [0.39, 0.42], [0.36, 0.24], [0.2, 0.1], [0.02, 0.08]], (x, y) => C('#6a4530').lerp(C('#8f6242'), clamp(noise(x * 12, y * 14))), [0, 0, 0], { seg: 60 }); b.glossy(0.9, () => b.cyl(0.39, 0.39, 0.02, '#58bce0', [0, 0.36, 0], { seg: 50, vary: 0 })); b.tube([[0.4, 0.33, 0], [0.8, 0.5, 0.0], [1.25, 0.72, 0]], 0.05, '#b98a52', { n: 8, seg: 10 }); };

// ---- The starfruit tree, and what it needs ----

const starfruit = (b, x, y, z, s = 1, turn = 0) => b.at(x, y, z, turn, s, () => { b.glossy(0.6, () => { for (let k = 0; k < 5; k++) { const a = (k / 5) * 2 * PI; b.sheet(12, 5, (t, u) => { const r = 0.17 * Math.sin(PI * clamp(0.06 + t * 0.88)) ** 0.62 * u; const e = a + (1 - u) * 0.0; return [Math.sin(e) * r, 0.26 - t * 0.52, Math.cos(e) * r]; }, (t, u) => C('#e0b71c').lerp(C('#ffe64f'), u)); const w = (t) => 0.075 * Math.sin(PI * clamp(0.06 + t * 0.88)) ** 0.62; b.sheet(12, 6, (t, u) => { const g = a + PI / 5 + (u - 0.5) * 1.26, r = w(t) + (Math.abs(u - 0.5) * 2) ** 2.4 * (0.17 * Math.sin(PI * clamp(0.06 + t * 0.88)) ** 0.62 - w(t)); return [Math.sin(g) * r, 0.26 - t * 0.52, Math.cos(g) * r]; }, (t, u) => C('#d9a915').lerp(C('#ffe95c'), Math.abs(u - 0.5) * 1.7), { flip: true }); } }); b.cyl(0.012, 0.012, 0.14, '#6f8a3a', [0, 0.32, 0], { seg: 6 }); });
const khe = (k) => (b) => {
  reseed(21); const w = '#8a6242', thin = k === 0;
  b.tube([[0, -0.05, 0], [0.08, 0.8, 0], [-0.04, 1.7, 0.02]], (t) => (thin ? 0.13 : 0.19) * (1.25 - 0.5 * t) + (t < 0.1 ? 0.12 * (0.1 - t) / 0.1 : 0), w, { n: 12, seg: 14 });
  for (const [x, y, z] of [[1.0, 2.7, 0.1], [-1.05, 2.6, 0.1], [0.2, 3.2, -0.1], [-0.45, 2.5, 0.5], [0.55, 2.4, 0.5]]) b.tube([[0, 1.35, 0], [x * 0.5, mix(1.5, y, 0.55), z * 0.5], [x, y, z]], (t) => (thin ? 0.07 : 0.1) * (1.1 - 0.7 * t), w, { n: 9, seg: 9 });
  const tops = [[1.0, 2.85, 0.1, 0.78], [-1.05, 2.75, 0.1, 0.8], [0.05, 3.35, -0.15, 0.95], [-0.45, 2.6, 0.55, 0.62], [0.55, 2.55, 0.55, 0.62]];
  if (thin) { for (const [x, y, z, r] of tops) leaves(b, x, y, z, r * 0.42, { n: 26, size: 0.2, low: '#a8a044', high: '#e0c860', core: false }); return; }
  for (const [x, y, z, r] of tops) leaves(b, x, y, z, r, { n: 260, size: 0.25, low: '#2f6f3c', high: '#a3cf5c' });
  const spots = [[-1.35, 2.5, 0.72], [-0.75, 3.0, 0.75], [-0.6, 2.15, 1.1], [0, 2.7, 0.95], [0.12, 3.55, 0.6], [0.65, 2.15, 1.1], [0.8, 3.1, 0.72], [1.4, 2.6, 0.72], [0.35, 2.3, 1.12]];
  if (k === 2) for (const [x, y, z] of spots) for (let i = 0; i < 9; i++) b.at(x + rr(-0.22, 0.22), y + rr(-0.16, 0.16), z + rr(0, 0.14), 0, 0.9, () => F.blossom(b, 0.09, pickOf(['#ff8fb6', '#f56a9c', '#ffb0cc']), { deep: '#c23a6e' }));
  if (k === 3) spots.forEach(([x, y, z], i) => starfruit(b, x, y - 0.12, z + 0.08, 1.15, i));
};
const bee = (b) => b.at(0, 0, 0, -0.35, 1, () => { const c = new Clay(); c.ball([-0.1, 0, 0], [0.34, 0.25, 0.25], (x) => (Math.sin(x * 26 + 0.6) > 0 ? C('#ffc726') : C('#3a2a20')), { k: 0.05, gloss: 0.3 }); c.ball([0.27, 0.05, 0], [0.19, 0.18, 0.18], '#ffd04a', { k: 0.03, gloss: 0.3 }); stamp(b, c.mesh(0.012)); b.glossy(0.8, () => { for (const [x, a] of [[-0.02, 0.35], [-0.2, 0.75]]) b.ball(0.24, '#e4f3fa', [x - 0.05, 0.36, 0.06], { s: [0.6, 1, 0.16], r: [0, 0, a], seg: 26, rows: 18, vary: 0 }); }); F.eye(b, [0.33, 0.09, 0.14], 0.055, { turn: 0.5 }); b.tube([[0.4, -0.02, 0.12], [0.36, -0.06, 0.15], [0.3, -0.05, 0.17]], 0.012, INK, { n: 8, seg: 6 }); for (const q of [-1, 1]) { b.tube([[0.33, 0.2, q * 0.05], [0.4, 0.34, q * 0.07]], 0.012, INK, { n: 5, seg: 6 }); b.ball(0.028, INK, [0.41, 0.36, q * 0.07], { seg: 10, rows: 8 }); } });
const candy = (b) => b.at(0, 0, 0, 0.2, 1, () => { b.glossy(0.8, () => b.ball(0.3, (x, y, z) => (Math.sin(Math.atan2(y, x) * 5 + len(x, y) * 14) > 0 ? C('#ff5f86') : C('#fff3f6')), [0, 0, 0], { seg: 60, rows: 44, vary: 0, s: [1, 1, 0.7] })); for (const q of [-1, 1]) b.sheet(12, 12, (t, u) => { const a = (u - 0.5) * 1.5, r = 0.05 + t * 0.34; return [q * (0.27 + Math.cos(a) * r), Math.sin(a) * r, 0.05 * Math.sin(u * 24) * t]; }, (t, u) => (Math.sin(u * 24) > 0 ? C('#ff7f9f') : C('#ffe3ea'))); });
const swirl = (b, color, tip) => b.glossy(0.4, () => { for (const [y, L, r, d] of [[0.34, 1.5, 0.26, 1], [0, 1.9, 0.2, -1], [-0.32, 1.3, 0.22, 1]]) { const pts = [[-0.9, y - d * 0.04, 0], [-0.4, y + 0.05 * d, 0], [L - 0.9, y, 0]]; for (let k = 1; k <= 9; k++) { const a = -FLAT * d + k * 0.52 * d, q = r * (1 - k * 0.075); pts.push([L - 0.9 + Math.cos(a) * q, y + d * r + Math.sin(a) * q, 0.0]); } b.tube(pts, (t) => 0.075 * Math.sin(PI * clamp(0.06 + t * 0.9)) ** 0.6 + 0.008, (x) => C(color).lerp(C(tip), clamp(x * 0.6 + 0.3)), { n: 70, seg: 12, vary: 0 }); } });
const cold = (b) => { swirl(b, '#6fb4ea', '#d8f0ff'); b.glossy(0.7, () => { for (const [x, y, s] of [[-0.2, 0.62, 0.2], [0.75, -0.55, 0.16]]) for (let k = 0; k < 3; k++) b.box(s * 2, s * 0.2, s * 0.2, '#ffffff', [x, y, 0.12], { r: [0, 0, (k * PI) / 3], round: 0.02, vary: 0 }); }); };
const river = (b) => b.glossy(0.6, () => b.sheet(80, 10, (t, u) => { const x = mix(1.7, -0.9, smooth(0, 1, t)) + 0.35 * Math.sin(t * 7), z = mix(-1.9, 1.0, t), w = 0.2 + 0.4 * t; return [x + (u - 0.5) * w * 2, 0.03 + 0.012 * Math.sin(t * 40 + u * 5), z]; }, (t, u) => C('#3c9dcc').lerp(C('#c8eff6'), Math.abs(Math.sin(t * 24 + u * 6)) * 0.6), { up: true }));

// ---- Cloth and tools ----

/** A hand that measures: the thumb and the little finger are as far apart as they can be. */
const spanHand = (b) => { const c = new Clay(), sk = C('#f0bb92'), h = SPAN / 2; c.ball([0, 0.52, 0], [0.24, 0.24, 0.1], sk, { k: 0.05 }); c.limb([[-0.13, 0.46, 0, 0.09], [-0.36, 0.28, 0, 0.075], [-h + 0.06, 0.12, 0, 0.062]], sk, { k: 0.05 }); c.limb([[0.15, 0.48, 0, 0.075], [0.38, 0.3, 0, 0.06], [h - 0.055, 0.13, 0, 0.052]], sk, { k: 0.04 }); for (const [x0, x1, y] of [[0.09, 0.27, 0.03], [0.0, 0.05, -0.04], [-0.1, -0.16, 0.0]]) c.limb([[x0, 0.42, 0.02, 0.07], [mix(x0, x1, 0.6), 0.2, 0.04, 0.062], [x1, y + 0.05, 0.03, 0.054]], sk, { k: 0.03 }); c.limb([[0, 0.66, 0, 0.17], [0.02, 0.96, -0.02, 0.17]], sk, { k: 0.06 }); stamp(b, c.mesh(0.011)); b.cyl(0.22, 0.25, 0.3, '#8a5a3c', [0.02, 1.02, -0.02], { seg: 30, s: [1, 1, 0.7] }); for (const [x, y] of [[-h + 0.06, 0.1], [h - 0.055, 0.11], [0.27, 0.07], [0.05, 0], [-0.16, 0.04]]) b.ball(0.036, '#ffe3d2', [x, y, 0.05], { s: [1, 1.1, 0.35], seg: 14, rows: 10, vary: 0 }); };
const scissors = (b) => { b.glossy(1.6, () => { for (const q of [-1, 1]) b.at(0, 0.62, q * 0.02, 0, 1, () => b.slab(shapeOf([[-0.07, 0], [0.07, 0], [0.02, -0.66]]), 0.03, '#c9d2d8', { bevel: 0.01, vary: 0 }), 0, q * 0.3); }); b.glossy(0.4, () => { for (const q of [-1, 1]) { b.ring(0.17, 0.05, '#e2503c', [q * 0.24, 1.0, 0], { s: [1, 1.2, 1], seg: 30 }); b.tube([[0, 0.62, 0], [q * 0.13, 0.82, 0]], 0.05, '#e2503c', { n: 4, seg: 10 }); } b.ball(0.05, '#f0c04c', [0, 0.62, 0.06], { seg: 14, rows: 10 }); }); };
const palm = (b) => { const c = new Clay(), sk = C('#f0bb92'); c.ball([0, 0.75, 0], [0.3, 0.33, 0.13], sk, { k: 0.05 }); [[-0.21, 1.42], [-0.075, 1.52], [0.07, 1.48], [0.2, 1.34]].forEach(([x, y]) => c.limb([[x, 0.95, 0, 0.082], [x * 1.15, y, 0.02, 0.07]], sk, { k: 0.025 })); c.limb([[0.2, 0.6, 0.03, 0.1], [0.42, 0.82, 0.05, 0.08], [0.46, 0.98, 0.05, 0.068]], sk, { k: 0.05 }); c.limb([[0, 0.5, 0, 0.18], [0, 0.2, 0, 0.18]], sk, { k: 0.05 }); stamp(b, c.mesh(0.013)); b.cyl(0.25, 0.3, 0.36, '#4f93c9', [0, 0.14, 0], { seg: 34, s: [1, 1, 0.8] }); };

// ---- People ----

const BROWN = { top: '#8a5a3c', low: '#3f342e', kind: 'baba', print: false, trim: '#c9a45c' };
const grown = (o, s = 0.93) => (b) => b.at(0, 0, 0, 0, s, () => F.person(b, { who: 'elder', young: true, ...o }));
const khoai = (o = {}) => grown({ cloth: BROWN, hair: { style: 'short' }, ...o });
const phuong = (o = {}) => grown({ young: false, cloth: { top: '#6a3f8f', low: '#fff8ea', kind: 'aodai', trim: GOLD }, hair: { style: 'short', wrap: '#2f2350' }, beard: '#2a1c17', mood: 'smile', ...o }, 0.95);
const ut = (o = {}) => grown({ cloth: { top: '#ee86a0', low: '#3f342e', kind: 'baba', print: false, trim: '#fff0d0' }, hair: { style: 'bob', flower: true }, ...o }, 0.86);
/** Two drops on the cheeks. */
const tears = (b) => b.glossy(0.9, () => { for (const [x, y] of [[-0.19, 1.93], [0.19, 1.86]]) b.ball(0.045, '#6cc4ee', [x, y, 0.4], { s: [0.8, 1.3, 0.8], seg: 16, rows: 12, vary: 0 }); });
const but = (b) => { grown({ young: false, cloth: { top: '#fff6dc', low: '#fff8ea', kind: 'aodai', trim: GOLD, print: false }, hair: { style: 'thin', color: '#e9e6de' }, beard: true, mood: 'smile', hands: [[-0.52, 1.42, 0.3], [0.42, 1.0, 0.25]] }, 1)(b); b.tube([[-0.56, 0.02, 0.32], [-0.52, 1.3, 0.33], [-0.5, 2.05, 0.3], [-0.42, 2.3, 0.3], [-0.52, 2.46, 0.3], [-0.64, 2.36, 0.3]], 0.045, '#a5713f', { n: 40, seg: 10 }); b.at(0, 0.06, 0.15, 0, 0.72, () => cloud(b, 1)); };
/** A crown of feathers, as in the time of the Hùng kings. */
const crown = (colors, ring = GOLD, n = 9, high = 0.58) => (b, Y, L) => { b.glossy(1.6, () => b.ring(0.33 * L, 0.05 * L, ring, [0, Y + 0.2 * L, 0], { r: [FLAT - 0.12, 0, 0], seg: 50 })); for (let k = 0; k < n; k++) { const a = (k / (n - 1) - 0.5) * 2.5; b.at(Math.sin(a) * 0.32 * L, Y + 0.22 * L, Math.cos(a) * 0.26 * L - 0.02, a, L, () => b.sheet(16, 6, (t, u) => { const w = (u - 0.5) * 0.17 * Math.sin(PI * clamp(0.1 + t * 0.86)) ** 0.7; return [w, t * (high - 0.12 * Math.abs(a)), 0.06 * t + 0.02 * Math.abs(w) * 9]; }, (t, u) => C(colors[k % colors.length]).multiplyScalar(0.78 + 0.35 * t + (Math.abs(u - 0.5) < 0.09 ? 0.25 : 0))), 0, -a * 0.12); } };
const king = grown({ young: false, cloth: { top: '#d99a1c', low: '#7a2a1c', kind: 'aodai', trim: '#fff0c0' }, hair: { style: 'short', color: '#4a3a30' }, beard: '#4a3a30', mood: 'smile', over: crown(['#e2503c', '#f7d26a', '#3f8f8c']), hands: [[-0.55, 1.2, 0.35], [0.55, 1.2, 0.35]] }, 1);
const princess = grown({ cloth: { top: '#f59ab4', low: '#fff8ea', kind: 'aodai', trim: '#fff2c8' }, hair: { style: 'bob', flower: true }, mood: 'smile', over: crown(['#fff6e8', '#ffb0c4'], GOLD, 7, 0.34) }, 0.88);
const sontinh = (o = {}) => grown({ cloth: { top: '#4f8a3f', low: '#6a4a30', kind: 'baba', trim: '#f0cf6a' }, hair: { style: 'short' }, over: crown(['#4f9a3c', '#8fc24f', '#c98f3c'], '#8a5a34'), mood: 'smile', ...o }, 1);
const thuytinh = (o = {}) => grown({ cloth: { top: '#2f7fc0', low: '#1f4a86', kind: 'baba', trim: '#bfeaf6' }, hair: { style: 'short', color: '#23486e' }, over: crown(['#5fc0e6', '#e8fbff', '#2f86c0'], '#c9d8e2'), mood: 'smile', ...o }, 1);
const em = (o = {}) => grown({ cloth: { ...BROWN, top: '#a8794c' }, hair: { style: 'short', color: '#2a1c17' }, ...o }, 0.86);
const anh = (o = {}) => grown({ young: false, cloth: { top: '#b8322a', low: '#2a2a3a', kind: 'aodai', trim: GOLD }, hair: { style: 'short', wrap: '#3a1a16' }, mood: 'smile', ...o }, 0.95);
const bigBag = (b) => { const c = new Clay(), q = C('#c9a06a'); c.ball([0, 0.78, 0], [1.0, 0.82, 0.62], q, { k: 0.1 }); c.limb([[0, 1.4, 0, 0.5], [0, 1.6, 0, 0.42]], q, { k: 0.16 }); c.cutBall([0, 1.86, 0], [0.5, 0.32, 0.36], '#6f5130', { k: 0.05 }); stamp(b, c.mesh(0.03)); b.ring(0.5, 0.04, '#8a4a2a', [0, 1.45, 0], { r: [FLAT, 0, 0], s: [1, 0.74, 1], seg: 40 }); b.box(0.44, 0.44, 0.05, '#a8542f', [0.4, 0.8, 0.58], { r: [0, 0.35, 0.12], round: 0.02 }); };

// ---- Birds: they look to the right, and a little to the child ----

/** body: [x, y, half length, half height]. neck: points to the head. */
function bird(b, { body: [bx, by, bl, bh], tilt = 0, neck, head = 0.2, color, belly = color, headColor = color, beak = ['#f2a63a', 0.3, 0.09], beakTurn = 0, leg = ['#e08a34', 0.5, 0.028], legs = [-0.08, 0.12], tail = null, wing = color, wings = 'rest', eyeR = 0.075, lid = false, open = 0, comb = null, seed = 5 }) {
  reseed(seed); const c = new Clay(), k0 = C(color), k1 = C(belly), hx = neck.at(-1)[0], hy = neck.at(-1)[1];
  c.ball([bx, by, 0], [bl, bh, bh * 0.92], (x, y) => k0.clone().lerp(k1, smooth(by + 0.02, by - bh * 0.5, y - (x - bx) * 0.25)), { k: 0.12, turn: [0, 0, tilt], gloss: 0.14 });
  c.limb([[bx + bl * 0.55, by + bh * 0.25 + Math.sin(tilt) * bl * 0.5, 0, bh * 0.6], ...neck.map(([x, y, r]) => [x, y, 0, r])], headColor === color ? k0 : (x, y) => k0.clone().lerp(C(headColor), smooth(by + bh * 0.4, by + bh * 0.9, y)), { k: 0.12, gloss: 0.14 });
  c.ball([hx, hy, 0], [head, head * 0.95, head * 0.92], headColor, { k: 0.05, gloss: 0.16 });
  stamp(b, c.mesh(0.02));
  const f = (n, fn) => { for (let i = 0; i < n; i++) fn(i, n > 1 ? i / (n - 1) : 0); };
  // The tail: feathers in a fan.
  if (tail) f(tail.n, (i, t) => { const a = PI - tilt * 0.6 + mix(-tail.fan, tail.fan, t) + (tail.up || 0); for (const s of [0, 1]) b.sheet(16, 5, (p, u) => { const r = tail.long * p * (1 - 0.25 * Math.abs(t - 0.5)), w = (u - 0.5) * tail.wide * Math.sin(PI * clamp(0.14 + p * 0.78)) ** 0.6, d = (tail.bend || 0) * p * p * tail.long; return [bx - bl * 0.8 + Math.cos(a) * r - Math.sin(a) * w, by + Math.sin(a) * r + Math.cos(a) * w - d, (i % 2 ? 1 : -1) * 0.03 + (t - 0.5) * 0.3 * p + s * 0.006]; }, (p, u) => C(tail.colors[i % tail.colors.length]).multiplyScalar(0.8 + 0.35 * p).lerp(C(tail.tip || tail.colors[i % tail.colors.length]), smooth(0.7, 0.86, p)), { flip: !!s }); });
  // The wings.
  const wc = Array.isArray(wing) ? wing : [wing, wing];
  if (wings === 'rest') for (const q of [-1, 1]) f(9, (i, t) => b.sheet(12, 5, (p, u) => { const r = bl * mix(1.35, 0.7, t) * p, w = (u - 0.5) * bh * 0.42 * Math.sin(PI * clamp(0.16 + p * 0.76)) ** 0.7, a = PI + 0.1 - tilt * 0.8 + mix(0.05, 0.42, t); return [bx + bl * 0.42 - i * 0.012 + Math.cos(a) * r - Math.sin(a) * w, by + bh * mix(0.42, 0.1, t) + Math.sin(a) * r + Math.cos(a) * w, q * (bh * 0.92 + 0.02 - 0.012 * i - 0.09 * p)]; }, (p) => C(wc[i % 2]).multiplyScalar(0.78 + 0.34 * p), { flip: q < 0 }));
  if (wings === 'up' || wings === 'down') for (const q of [-1, 1]) f(11, (i, t) => { const lift = wings === 'up' ? 1.05 : -0.22; b.sheet(18, 5, (p, u) => { const L = bl * mix(2.3, 1.2, t) * p, a = mix(0.1, 1.35, t) , w = (u - 0.5) * bh * (wings === 'up' ? 1.05 : 0.62) * Math.sin(PI * clamp(0.12 + p * 0.8)) ** 0.6; const out = Math.cos(a) * L, back = Math.sin(a) * L * 0.95; return [bx + bl * 0.35 - back + w * Math.cos(a), by + bh * 0.55 + out * Math.sin(lift) + 0.1 * Math.sin(p * PI), q * (bh * 0.55 + out * Math.cos(lift)) + w * Math.sin(a) * q * 0.6]; }, (p) => C(wc[i % 2]).multiplyScalar(0.8 + 0.3 * p).lerp(C(wc[2] || wc[i % 2]), smooth(0.66, 0.84, p)), { flip: q < 0 }); });
  const [bc, bL, bR] = beak;
  b.at(hx + head * 0.75, hy - head * 0.08, 0, 0, 1, () => b.glossy(0.5, () => { b.cone(bR, bL, bc, [Math.cos(open * 0.5) * bL / 2, Math.sin(open * 0.5) * bL / 2, 0], { r: [0, 0, -FLAT + open * 0.5], seg: 26, s: [1, 1, 0.8], vary: 0 }); if (open) b.cone(bR * 0.8, bL * 0.85, C(bc).multiplyScalar(0.85), [Math.cos(open) * bL * 0.42, -Math.sin(open) * bL * 0.42 - bR * 0.3, 0], { r: [0, 0, -FLAT - open], seg: 22, s: [1, 1, 0.7], vary: 0 }); }), 0, beakTurn);
  for (const q of [-1, 1]) F.eye(b, [hx + head * 0.42 * Math.cos(beakTurn) - head * 0.28 * Math.sin(beakTurn), hy + head * 0.28 * Math.cos(beakTurn) + head * 0.42 * Math.sin(beakTurn), q * head * 0.74], eyeR, { turn: q * 0.95 - (q > 0 ? 0 : -PI + 1.9), lid: lid ? C(headColor).multiplyScalar(1.25) : null, shut: lid === 'shut' });
  if (comb) comb(b, hx, hy, head);
  const [lc, lL, lR] = leg;
  if (lL) for (const [i, x] of legs.entries()) { const z = (i ? 1 : -1) * bh * 0.4, X = bx + x; b.tube([[X, by - bh * 0.6, z], [X + 0.03, lL * 0.5, z], [X, 0.03, z]], lR, lc, { n: 8, seg: 10 }); for (const a of [-0.5, 0, 0.5]) b.tube([[X, 0.03, z], [X + Math.cos(a) * lR * 6, 0.025, z + Math.sin(a) * lR * 6]], lR * 0.85, lc, { n: 4, seg: 8 }); b.tube([[X, 0.03, z], [X - lR * 3, 0.025, z]], lR * 0.8, lc, { n: 3, seg: 8 }); }
}
const crowOf = (o = {}) => (b) => b.at(0, 0, 0, -0.42, 1, () => bird(b, { body: [0, 0.82, 0.56, 0.4], tilt: 0.42, neck: [[0.42, 1.22, 0.26], [0.5, 1.42, 0.25]], head: 0.31, color: '#39415f', belly: '#4a5478', beak: ['#4a4650', 0.52, 0.12], leg: ['#5a5058', 0.45, 0.035], wing: ['#2f3654', '#434c70', '#5a68a0'], tail: { n: 5, fan: 0.2, long: 0.72, wide: 0.2, colors: ['#2b3150', '#3a4366'] }, eyeR: 0.105, ...o }));
/** The crow that puts its beak down into the jar. */
const crowDrink = (b) => b.at(0, 0, 0, -0.2, 1, () => bird(b, { body: [-0.35, 0.82, 0.56, 0.38], tilt: -0.12, neck: [[0.32, 0.95, 0.24], [0.74, 0.82, 0.21], [0.98, 0.58, 0.2]], head: 0.29, color: '#39415f', belly: '#4a5478', beak: ['#4a4650', 0.52, 0.12], beakTurn: -1.15, leg: ['#5a5058', 0.45, 0.035], legs: [-0.05, 0.16], wing: ['#2f3654', '#434c70'], tail: { n: 5, fan: 0.2, long: 0.72, wide: 0.2, up: -0.3, colors: ['#2b3150', '#3a4366'] }, eyeR: 0.1, lid: true }));
/** The rock where the crow stands next to the jar. */
const perch = (y, fn) => (b) => { const c = new Clay(), slab = (px, pz, r, h, k) => c.part((X, Y, Z) => { const a = Math.atan2(Z - pz, X - px), q = len(X - px, (Z - pz) * 1.3) - r * (1.16 - 0.3 * (Y / h)) - 0.07 * Math.sin(a * 4 + k + Y * 2) - 0.035 * Math.sin(Y * 9 + a * 2), e = Math.max(q, Math.abs(Y - h / 2) - h / 2 + 0.12); return Math.max(e, 0) + Math.min(e, 0) - 0.12; }, [[px - r * 1.5, 0, pz - r * 1.3], [px + r * 1.5, h + 0.05, pz + r * 1.3]], (X, Y, Z) => C('#a88f74').lerp(C('#e6d3ae'), clamp(fbm(X * 3 + k, Y * 5 + Z * 2) * 1.3 - 0.1)).lerp(C('#f0e2c2'), smooth(h - 0.2, h, Y) * 0.6), { k: 0.05 }); slab(-0.05, -0.1, 0.62, y, 1); slab(-0.8, 0.2, 0.42, y * 0.55, 3); slab(0.55, 0.35, 0.3, y * 0.26, 5); stamp(b, c.mesh(0.035)); b.at(0, y, -0.05, 0, 1, () => fn(b)); };
const sparrow = (b) => b.at(0, 0, 0, -0.4, 1, () => bird(b, { body: [0, 0.44, 0.38, 0.29], tilt: 0.35, neck: [[0.26, 0.66, 0.2]], head: 0.25, color: '#b0764a', belly: '#fff0d8', beak: ['#5a4030', 0.17, 0.07], leg: ['#d98a4a', 0.22, 0.024], wing: ['#8a5434', '#c98f5c'], tail: { n: 4, fan: 0.14, long: 0.46, wide: 0.13, colors: ['#7a4a2e', '#9a6240'] }, eyeR: 0.078 }));
const duck = (b) => b.at(0, 0, 0, -0.4, 1, () => bird(b, { body: [0, 0.6, 0.62, 0.4], tilt: 0.12, neck: [[0.5, 1.0, 0.2], [0.56, 1.3, 0.19]], head: 0.27, color: '#fff6da', belly: '#ffffff', beak: ['#f7982c', 0.32, 0.12], leg: ['#f7982c', 0.28, 0.045], wing: ['#ffe9b0', '#fff8e4'], tail: { n: 3, fan: 0.2, long: 0.34, wide: 0.2, up: -0.5, colors: ['#ffe9b0'] }, eyeR: 0.085 }));
const storkStand = (b) => b.at(0, 0, 0, -0.4, 1, () => bird(b, { body: [0, 1.5, 0.52, 0.32], tilt: 0.3, neck: [[0.52, 1.95, 0.13], [0.46, 2.35, 0.11], [0.58, 2.7, 0.12]], head: 0.2, color: '#fffdf6', belly: '#ffffff', beak: ['#f0752c', 0.78, 0.075], beakTurn: -0.2, leg: ['#f0752c', 1.25, 0.04], wing: ['#fffdf6', '#e9e6de'], tail: { n: 4, fan: 0.14, long: 0.42, wide: 0.17, colors: ['#33333d', '#4a4a56'] }, eyeR: 0.062 }));
const FIRE = { color: '#f2742c', belly: '#ffc94a', headColor: '#e8452c', beak: ['#ffd23c', 0.36, 0.13], wing: ['#e8452c', '#ff9a2e', '#3f8fc8'], eyeR: 0.1, comb: (b, x, y, r) => { for (let k = 0; k < 4; k++) b.at(x - 0.05 - k * 0.07, y + r * 0.8, 0, 0, 1, () => { b.tube([[0.02, -0.08, 0], [-0.2 * Math.sin(0.5 + k * 0.25), 0.27, 0], [-0.42 * Math.sin(0.5 + k * 0.25), 0.55, 0]], (t) => 0.034 - 0.012 * t, ['#ffd23c', '#3f8fc8', '#ff9a2e', '#7fc85c'][k], { n: 8, seg: 9 }); b.ball(0.055, ['#ffd23c', '#3f8fc8', '#ff9a2e', '#7fc85c'][k], [-0.42 * Math.sin(0.5 + k * 0.25), 0.55, 0], { seg: 14, rows: 10, vary: 0 }); }); } };
const PLUME = { n: 9, fan: 0.5, long: 1.9, wide: 0.3, bend: 0.3, colors: ['#ff9a2e', '#e8452c', '#3f8fc8', '#7fc85c', '#ffd23c'], tip: '#2f5fa8' };
const phoenix = (b) => b.at(0, 0, 0, -0.42, 1, () => bird(b, { ...FIRE, body: [0, 1.15, 0.72, 0.5], tilt: 0.42, neck: [[0.6, 1.8, 0.24], [0.6, 2.2, 0.2]], head: 0.32, leg: ['#e8a53a', 0.65, 0.05], tail: { ...PLUME, up: 0.1 } }));
const phoenixFly = (b) => b.at(0, 0, 0, -0.3, 1, () => bird(b, { ...FIRE, body: [0, 0.55, 0.95, 0.46], tilt: 0.06, neck: [[1.0, 0.92, 0.24], [1.28, 1.2, 0.2]], head: 0.32, leg: ['#e8a53a', 0, 0.05], wings: 'down', tail: { ...PLUME, bend: 0.1 } }));
/** The bird from the front, with wide wings. Two bags hang on it. */
const phoenixFront = (b) => { const c = new Clay(); c.ball([0, 0, 0], [0.5, 0.56, 0.55], (x, y) => C('#ffc94a').lerp(C('#f2742c'), smooth(0.05, 0.4, Math.abs(x) + y * 0.4)), { k: 0.1, gloss: 0.14 }); c.limb([[0, 0.3, 0.2, 0.3], [0, 0.72, 0.36, 0.22]], '#f2742c', { k: 0.12 }); c.ball([0, 0.92, 0.42], [0.33, 0.31, 0.3], '#e8452c', { k: 0.05, gloss: 0.16 }); stamp(b, c.mesh(0.02)); for (const q of [-1, 1]) { for (let i = 0; i < 12; i++) { const t = i / 11; b.sheet(18, 5, (p, u) => { const a = mix(0.32, -1.0, t), r = mix(2.75, 1.0, t) * p, w = (u - 0.5) * 0.44 * Math.sin(PI * clamp(0.12 + p * 0.8)) ** 0.6; return [q * (0.3 + Math.cos(a) * r - Math.sin(a) * w), 0.16 + Math.sin(a) * r + Math.cos(a) * w + 0.22 * Math.sin(p * PI), -0.12 - i * 0.012]; }, (p) => C(['#e8452c', '#ff9a2e'][i % 2]).multiplyScalar(0.8 + 0.3 * p).lerp(C('#3f8fc8'), smooth(0.7, 0.86, p)), { flip: q < 0 }); } F.eye(b, [q * 0.15, 0.98, 0.68], 0.095, { turn: q * 0.25 }); b.tube([[q * 0.2, -0.45, 0.2], [q * 0.22, -0.72, 0.3]], 0.05, '#e8a53a', { n: 4, seg: 10 }); } b.glossy(0.5, () => b.cone(0.12, 0.3, '#ffd23c', [0, 0.84, 0.82], { r: [FLAT + 0.2, 0, 0], seg: 26, vary: 0 })); [-0.42, -0.14, 0.14, 0.42].forEach((a, k) => { const c = ['#ffd23c', '#3f8fc8', '#ff9a2e', '#7fc85c'][k], at = (t) => [Math.sin(a) * (0.1 + t * 0.62), 1.16 + t * 0.52 * Math.cos(a), 0.4]; b.tube([at(0), at(0.5), at(1)], (t) => 0.035 - 0.012 * t, c, { n: 8, seg: 9 }); b.ball(0.07, c, at(1), { seg: 16, rows: 12, vary: 0 }); }); };

// ---- The gifts of the king: a place for nine tusks, nine spurs, and nine locks of the mane ----

const elephant = (b) => {
  const c = new Clay(), g = C('#9fa8b4'), pale = C('#d2d6dc');
  c.ball([0, 1.75, -0.75], [1.35, 1.3, 1.0], g, { k: 0.1 }); for (const q of [-1, 1]) { c.limb([[q * 0.72, 1.1, -0.35, 0.42], [q * 0.76, 0.24, -0.3, 0.4]], g, { k: 0.12 }); c.ball([q * 1.42, 2.95, -0.2], [0.82, 0.95, 0.16], (x) => g.clone().lerp(C('#f0b4b4'), smooth(0.7, 0.2, Math.abs(Math.abs(x) - 1.45))), { k: 0.08, turn: [0, q * -0.35, 0] }); }
  c.ball([0, 2.85, 0.2], [0.98, 0.95, 0.8], g, { k: 0.14 }); c.ball([0, 3.35, 0.3], [0.72, 0.5, 0.55], g, { k: 0.14 });
  c.limb([[0, 2.6, 0.8, 0.34], [0, 1.95, 1.0, 0.28], [0.05, 1.3, 1.02, 0.22], [0.28, 0.85, 1.05, 0.18], [0.6, 0.86, 1.1, 0.15]], g, { k: 0.12 });
  stamp(b, c.mesh(0.034, (p, n, o) => { const k = 0.1 * Math.sin(p[1] * 34) * (Math.abs(p[0]) < 0.35 && p[1] < 2.4 && p[2] > 0.7 ? 1 : 0); o.r *= 1 + k; o.g *= 1 + k; o.b *= 1 + k; }));
  for (const q of [-1, 1]) { F.eye(b, [q * 0.46, 3.0, 0.93], 0.14, { turn: q * 0.35, lid: C('#8f98a4') }); b.ball(0.15, '#f4b0a6', [q * 0.68, 2.62, 0.78], { s: [1, 0.7, 0.4], seg: 18, rows: 12, vary: 0 }); for (const a of [-0.2, 0, 0.2]) b.ball(0.1, pale, [q * 0.76 + a, 0.09, 0.08], { s: [1, 0.8, 0.6], seg: 14, rows: 10 }); }
  b.glossy(0.3, () => { b.box(1.5, 0.1, 0.9, RED, [0, 3.86, 0.05], { round: 0.05, vary: 0 }); for (let k = 0; k < 7; k++) b.ball(0.07, GOLD, [-0.66 + k * 0.22, 3.8, 0.5], { seg: 14, rows: 10 }); });
};
const tusk = (b) => b.glossy(0.7, () => b.tube([[0, 0.04, 0], [0.0, -0.26, 0.1], [0.02, -0.52, 0.12], [0.05, -0.74, 0.04]], (t) => 0.1 * (1 - t) ** 0.62 + 0.014, (x, y) => C('#fffaf0').lerp(C('#efd9ae'), clamp(-y * 0.9)), { n: 30, seg: 20, vary: 0 }));
const rooster = (b) => {
  const c = new Clay(), rust = C('#c8552a'), gold = C('#f0a83a');
  c.ball([0, 2.85, -0.1], [0.95, 0.8, 0.85], (x, y, z) => rust.clone().lerp(C('#7a2f22'), smooth(2.7, 2.2, y)), { k: 0.1, gloss: 0.12 }); c.limb([[0, 3.2, 0.25, 0.52], [0, 3.85, 0.4, 0.34]], (x, y) => gold.clone().lerp(rust, smooth(3.4, 3.0, y)), { k: 0.14, gloss: 0.12 }); c.ball([0, 4.05, 0.45], [0.42, 0.4, 0.4], gold, { k: 0.06, gloss: 0.12 });
  for (const q of [-1, 1]) c.limb([[q * 0.45, 2.35, 0.05, 0.32], [q * 0.5, 1.85, 0.12, 0.17]], C('#8f3a26'), { k: 0.1 });
  stamp(b, c.mesh(0.026));
  for (const q of [-1, 1]) { b.glossy(0.4, () => { b.cyl(0.115, 0.125, 1.8, (x, y) => C('#f5bd3a').multiplyScalar(0.88 + 0.12 * Math.sign(Math.sin(y * 30))), [q * 0.5, 0.95, 0.12], { seg: 26, rows: 60, vary: 0 }); for (const a of [-0.6, 0, 0.6]) b.tube([[q * 0.5, 0.08, 0.12], [q * 0.5 + Math.sin(a) * 0.42, 0.07, 0.12 + Math.cos(a) * 0.55]], (t) => 0.085 - 0.04 * t, '#f5bd3a', { n: 6, seg: 12 }); }); for (let i = 0; i < 9; i++) b.sheet(14, 5, (p, u) => { const a = mix(1.1, -0.5, i / 8), r = 1.15 * p * mix(1, 0.7, i / 8), w = (u - 0.5) * 0.3 * Math.sin(PI * clamp(0.14 + p * 0.78)) ** 0.7; return [q * (0.72 + Math.cos(a) * r * 0.42 - Math.sin(a) * w), 2.95 + Math.sin(a - 0.9) * r * 0.62 + w * Math.cos(a), -0.05 + 0.25 * (1 - p)]; }, (p) => C(['#2f7a5a', '#d8702c'][i % 2]).multiplyScalar(0.8 + 0.35 * p), { flip: q < 0 }); F.eye(b, [q * 0.2, 4.12, 0.77], 0.1, { turn: q * 0.3 }); b.ball(0.11, '#e02a22', [q * 0.09, 3.68, 0.8], { s: [0.7, 1.5, 0.6], seg: 18, rows: 14, vary: 0 }); }
  for (let k = 0; k < 9; k++) b.sheet(20, 4, (t, u) => { const a = mix(0.4, 2.74, k / 8), r = 1.5 * t; return [Math.cos(a) * r - Math.sin(a) * (u - 0.5) * 0.26, 3.0 + Math.sin(a) * r * 1.15 - 0.5 * t * t, -0.75 - 0.1 * t]; }, (t) => C(['#1f6d5a', '#24508a', '#2f8a4c'][k % 3]).multiplyScalar(0.75 + 0.5 * t));
  b.glossy(0.4, () => { b.cone(0.12, 0.3, '#f7b52e', [0, 3.98, 0.95], { r: [FLAT + 0.15, 0, 0], seg: 26, vary: 0 }); for (let i = 0; i < 5; i++) b.ball(0.13, '#e02a22', [0, 4.45 + 0.1 * Math.sin(i * 0.8), 0.62 - i * 0.14], { s: [0.4, 1.25, 0.8], seg: 18, rows: 14, vary: 0 }); });
};
/** A spur (cựa): it goes to the left. */
const spur = (b) => b.glossy(0.6, () => b.tube([[0.06, 0, 0], [-0.12, 0.0, 0.03], [-0.28, 0.05, 0.03], [-0.4, 0.14, 0]], (t) => 0.075 * (1 - t) ** 0.7 + 0.01, (x) => C('#ffe08a').lerp(C('#d9822a'), clamp(-x * 2)), { n: 22, seg: 16, vary: 0 }));
const horse = (b) => {
  const c = new Clay(), g = C('#d99a5c'), pale = C('#fff0d8'), leg = (x, z, k = 0) => c.limb([[x, 1.75, z, 0.27], [x + k, 1.0, z, 0.15], [x + k * 0.6, 0.2, z, 0.13]], (px, y) => (y < 0.45 ? pale : g), { k: 0.1, edge: 0.03 });
  c.ball([1.0, 2.1, 0], [1.12, 0.68, 0.62], (x, y) => g.clone().lerp(pale, smooth(1.75, 1.45, y)), { k: 0.12 }); leg(0.3, 0.3, -0.05); leg(0.15, -0.3, -0.3); leg(1.65, 0.3, 0.08); leg(1.8, -0.3, 0.25);
  c.limb([[0.3, 2.35, 0, 0.52], [-0.35, 3.1, 0, 0.36], [-0.85, 3.75, 0.02, 0.3]], g, { k: 0.14 }); c.limb([[-0.85, 3.82, 0.04, 0.36], [-1.45, 3.4, 0.08, 0.25], [-1.62, 3.25, 0.1, 0.23]], (x) => g.clone().lerp(pale, smooth(-1.35, -1.55, x)), { k: 0.1 });
  for (const q of [-1, 1]) c.limb([[-0.72, 4.08, q * 0.2, 0.11], [-0.68, 4.42, q * 0.24, 0.03]], g, { k: 0.05 });
  stamp(b, c.mesh(0.028)); F.eye(b, [-1.08, 3.83, 0.36], 0.115, { turn: -0.25, lid: C('#c08248') }); for (const x of [-1.72]) b.ball(0.035, '#8a5a3a', [x, 3.32, 0.27], { seg: 10, rows: 8 }); b.tube([[-1.72, 3.13, 0.24], [-1.58, 3.1, 0.29], [-1.45, 3.16, 0.3]], 0.018, '#8a4a34', { n: 10, seg: 7 });
  for (const [x, z] of [[0.27, 0.3], [-0.03, -0.3], [1.7, 0.3], [1.95, -0.3]]) b.cyl(0.14, 0.17, 0.14, '#4a3428', [x, 0.07, z], { seg: 22 });
  for (let k = 0; k < 7; k++) b.tube([[2.0, 2.3, (k - 3) * 0.05], [2.45, 2.25 - k * 0.03, (k - 3) * 0.09], [2.55, 1.5, (k - 3) * 0.11], [2.42 + k * 0.03, 0.9, (k - 3) * 0.1]], (t) => 0.075 * Math.sin(PI * clamp(0.12 + t * 0.85)), '#8a3a24', { n: 16, seg: 8 });
};
/** One lock of the red mane (hồng mao). */
const mane = (b) => b.glossy(0.35, () => { for (let k = 0; k < 4; k++) b.tube([[k * 0.05 - 0.07, 0.02, 0.05], [0.16 + k * 0.05, 0.14 - k * 0.02, 0.1], [0.36 + k * 0.04, -0.06 - k * 0.04, 0.1], [0.42 + k * 0.03, -0.32 - k * 0.03, 0.06]], (t) => 0.085 * Math.sin(PI * clamp(0.2 + t * 0.78)) + 0.006, ['#e23a2a', '#f2543a', '#d42a22', '#ff7048'][k], { n: 20, seg: 10, vary: 0 }); });

// ---- The library itself ----

/** A closed book that stands. color: the cover. */
export const closedBook = (b, x, y, z, w, h, d, color, o = {}) => b.at(x, y, z, o.turn || 0, 1, () => { b.box(w - 0.04, h - 0.06, d - 0.04, '#fff3d8', [0, h / 2, 0], { round: 0.01, seg: 1 }); for (const q of [-1, 1]) b.box(0.03, h, d, color, [q * (w / 2), h / 2, 0], { round: 0.012, seg: 2 }); b.box(w + 0.03, h, 0.035, C(color).multiplyScalar(0.92), [0, h / 2, d / 2], { round: 0.014, seg: 2 }); b.box(w + 0.034, h * 0.05, 0.04, GOLD, [0, h * 0.8, d / 2], { round: 0.005, seg: 1 }); b.box(w + 0.034, h * 0.03, 0.04, GOLD, [0, h * 0.2, d / 2], { round: 0.005, seg: 1 }); }, 0, o.tilt || 0);
const COVERS = ['#d8452f', '#3f8f8c', '#f0a83a', '#4f7fc0', '#7fae4a', '#a2609c', '#e07a4a', '#e8c04a'];
/** A shelf with books. */
export function shelf(b, w, h, d, rows, seed = 3) {
  reseed(seed); const wood = '#a06a42';
  for (const q of [-1, 1]) b.box(0.1, h, d, wood, [q * (w / 2), h / 2, 0], { round: 0.02 }); b.box(w, h, 0.05, '#7a4c30', [0, h / 2, -d / 2], { round: 0.01 });
  for (let r = 0; r <= rows; r++) b.box(w + 0.1, 0.08, d, wood, [0, (h - 0.04) * (r / rows) + 0.04, 0], { round: 0.02 });
  for (let r = 0; r < rows; r++) { const y = (h - 0.04) * (r / rows) + 0.08, high = h / rows - 0.12; let x = -w / 2 + 0.08; while (x < w / 2 - 0.22) { const t = rr(0.07, 0.14), k = rr(0.7, 0.95); if (rnd() < 0.1) { x += 0.16; continue; } closedBook(b, x + t / 2, y, 0.02, t, high * k, d * 0.8, pickOf(COVERS), { tilt: rnd() < 0.12 ? -0.14 : 0 }); x += t + 0.025; } }
}
/** The room of the reader: a table of wood, and shelves full of books behind it. The point (0, 0, 0) is the middle of the open book. */
export function readingRoom(b) {
  const y = -0.52; reseed(11);
  for (let i = 0; i < 21; i++) { const z = -4.4 + i * 2.4, c = pickOf(['#c98f5c', '#c08450', '#d29a66', '#b97d4b']); b.box(44, 0.3, 2.36, (px, py, pz) => C(c).multiplyScalar(0.9 + 0.16 * fbm(px * 0.35 + i * 7, pz * 4)), [0, y - 0.15, z], { round: 0.05, vary: 0 }); }
  b.box(44, 1.2, 0.2, '#8a5a36', [0, y - 0.7, -5.5]);
  b.box(60, 30, 0.2, '#8f5f3c', [0, 6, -10.6]);
  for (let r = 0; r < 3; r++) for (let k = -3; k <= 3; k++) b.at(k * 6.9, -5.2 + r * 7.0, -9.6, 0, 3.2, () => shelf(b, 2.1, 2.15, 0.5, 3, 20 + r * 7 + k));
}
/** Thư viện: a small house with an open front. Its roof is a large open book. */
export function library(b) {
  b.box(6.2, 0.34, 4.2, '#c9b99d', [0, 0.17, 0], { round: 0.06 }); b.box(5.7, 0.08, 3.7, '#d98d62', [0, 0.36, 0], { round: 0.03 }); for (let k = 0; k < 2; k++) b.box(2.4, 0.17, 0.42, '#d8c8a8', [0, 0.26 - k * 0.15, 2.2 + k * 0.38], { round: 0.04 });
  const wall = (x, y) => C('#fbe6b4').lerp(C('#eac684'), clamp(0.5 - y * 0.35)); b.box(5.3, 2.5, 0.16, wall, [0, 1.62, -1.55], { round: 0.02 }); for (const q of [-1, 1]) { b.box(0.16, 2.5, 3.0, wall, [q * 2.6, 1.62, -0.1], { round: 0.02 }); b.cyl(0.12, 0.13, 2.5, '#3f8f8c', [q * 2.6, 1.62, 1.55], { seg: 16 }); b.box(0.36, 0.14, 0.36, '#e8dcc0', [q * 2.6, 0.46, 1.55], { round: 0.03 }); }
  b.at(-1.4, 0.4, -1.2, 0, 1, () => shelf(b, 2.1, 2.15, 0.5, 4, 5)); b.at(1.4, 0.4, -1.2, 0, 1, () => shelf(b, 2.1, 2.15, 0.5, 4, 9)); for (const q of [-1, 1]) b.at(q * 2.25, 0.4, 0.2, -q * FLAT, 1, () => shelf(b, 1.7, 1.5, 0.42, 3, 12 + q));
  // The gable closes the house behind the shelves.
  b.slab(shapeOf([[-2.62, 2.8], [2.62, 2.8], [2.62, 3.7], [1.3, 4.25], [0, 4.55], [-1.3, 4.25], [-2.62, 3.7]]), 0.1, '#f3d596', { p: [0, 0, -1.62] });
  // A child sits on the red cushion and reads.
  K.kid(b, -0.62, 0.1, 0.36, 0.45, { top: '#f0a53c', low: '#3f6fae', style: 'bob', arms: [0.3, 0.3], front: [1.0, 1.0], mood: 'open' }); for (const q of [-1, 1]) b.ball(0.12, '#3f6fae', [-0.42 + q * 0.2, 0.6, 0.72 - q * 0.08], { s: [1.5, 0.75, 1.1], seg: 16, rows: 12 });
  // A round mat with two cushions and an open book for reading.
  b.cyl(0.95, 0.95, 0.04, (x, y, z) => (Math.sin(len(x, z) * 26) > 0 ? C('#e8c878') : C('#d99a5c')), [0, 0.42, 0.45], { seg: 60, rows: 1 }); for (const [x, c] of [[-0.62, '#e2574a'], [0.62, '#4f93c9']]) b.ball(0.3, c, [x, 0.52, 0.5], { s: [1, 0.42, 1], seg: 26, rows: 16 }); b.at(0, 0.5, 0.62, 0, 0.1, () => openBook(b));
  // The roof: two pages with lines of text, and the cover on the outside.
  b.box(5.9, 0.18, 0.22, '#7a4d31', [0, 2.94, 1.55], { round: 0.04 }); b.box(5.9, 0.18, 0.22, '#7a4d31', [0, 2.94, -1.6], { round: 0.04 });
  for (const q of [-1, 1]) { const page = (t, u, up) => [q * t * 3.75, 4.62 - t * 1.5 + 0.22 * Math.sin(t * PI) + up, (u - 0.5) * 4.7]; b.sheet(26, 4, (t, u) => page(t, u, 0.18), () => C('#c8452f'), { flip: q > 0, up: true }); b.sheet(26, 4, (t, u) => page(t * 0.98, 0.5 + (u - 0.5) * 0.97, 0.02), () => C('#fff6dc'), { flip: q < 0 }); for (const z of [0, 1]) b.sheet(26, 8, (t, u) => page(t, z, 0.18 * u), (t, u, i, j) => (j > 5 ? C('#c8452f') : C(j % 2 ? '#e6d3a8' : '#fff6dc')), { flip: (q > 0) === (z === 0) }); b.sheet(4, 8, (t, u) => page(1, t, 0.18 * u), (t, u, i, j) => (j > 5 ? C('#c8452f') : C(j % 2 ? '#e6d3a8' : '#fff6dc')), { flip: q < 0 }); for (const [t0, w] of [[0.3, 0.05], [0.82, 0.03]]) b.sheet(4, 4, (t, u) => page(t0 + t * w, u, 0.195), () => C(GOLD), { flip: q > 0, up: true }); }
  b.tube([[0, 4.8, -2.35], [0, 4.86, 0], [0, 4.8, 2.35]], 0.13, '#a83624', { n: 10, seg: 16 }); b.sheet(4, 14, (t, u) => [(t - 0.5) * 0.34, 4.7 - u * 1.35 - (u > 0.93 ? -Math.abs(t - 0.5) * 0.3 : 0), 2.38 + 0.05 * Math.sin(u * 6)], () => C('#f0b42c'));
  for (const q of [-1, 1]) { H.lantern(b, q * 1.75, 2.55, 1.7, 0.8, q < 0 ? '#e2503c' : '#f2b035'); N.bush(b, q * 3.2, 0, 1.7, 0.75, q < 0 ? '#ffffff' : '#ffb0cc'); }
}
/** A closed book for the button of a book, with a round window on its cover. fn draws the toy in front of it. */
export const bookIcon = (b, color, fn) => { b.at(0.1, 0.06, -0.3, -0.28, 1, () => { b.box(1.5, 1.86, 0.34, '#fff3d8', [0.04, 0.98, 0], { round: 0.02 }); for (const q of [-1, 1]) b.box(1.62, 1.96, 0.06, color, [0.04, 0.98, q * 0.19], { round: 0.05, seg: 3, vary: 0 }); b.box(0.12, 1.96, 0.42, C(color).multiplyScalar(0.85), [-0.76, 0.98, 0], { round: 0.05, seg: 3, vary: 0 }); for (const y of [1.78, 0.18]) b.box(1.4, 0.06, 0.02, GOLD, [0.08, y, 0.225], { round: 0.01, vary: 0 }); b.cyl(0.62, 0.62, 0.03, '#fff6dc', [0.08, 0.98, 0.22], { r: [FLAT, 0, 0], seg: 60, vary: 0 }); b.ring(0.62, 0.035, GOLD, [0.08, 0.98, 0.235], { seg: 60 }); }); fn(b); };
export const BOOK_ICONS = {
  tretram: (b) => bookIcon(b, '#5f9a4a', () => { for (const [x, h, r] of [[-0.28, 5, 0.12], [0.02, 6, 0.13], [0.32, 4, 0.11]]) b.at(x, h * 0.15, 0.35, 0, 1, () => cane(b, h, 0.3, r), 0, FLAT); }),
  sontinh: (b) => bookIcon(b, '#4f7fc0', () => { b.at(0.05, 0.34, 0.3, 0, 0.3, () => mountain(b)); b.glossy(0.7, () => b.sheet(50, 10, (t, u) => [mix(-0.9, 0.98, t), 0.06 + (1 - u) * (0.34 + 0.09 * Math.sin(t * 22)), 0.55 + u * 0.3], (t, u) => C('#2f86c0').lerp(C('#e4f7fb'), u < 0.15 ? 0.85 : 0.15 * Math.abs(Math.sin(t * 20))), { flip: true })); }),
  quakhat: (b) => bookIcon(b, '#f0a83a', () => { b.at(-0.2, 0.05, 0.42, 0, 0.72, () => crowOf()(b)); }),
  caykhe: (b) => bookIcon(b, '#d8452f', () => { starfruit(b, 0.02, 0.92, 0.42, 2.3, 0.4); nugget(b, -0.5, 0.2, 0.5, 0.2); nugget(b, 0.52, 0.18, 0.5, 0.17); }),
};

// ---- All the pictures ----

/** [the view: width, height, the height of its middle], the pixels for the length 1, the model, the shadow. */
const big = (w, h, y, fn, sh = 0.7) => [[w, h, y], 125, fn, sh];
const man = (fn, w = 2.0) => [[w, 3.3, 1.35], 150, fn, 0.7];
const small = (fn, w = 1.6, h = 1.6, y = 0.45, sh = 0) => [[w, h, y], 170, fn, sh];
const air = (fn, w = 1.8, h = 1.8) => [[w, h, 0], 150, fn, 0];
const flat = (fn, w = 12.8, h = 4.2, y = 0) => [[w, h, y], 130, fn, 0];
export const BOOK_PICTURES = {
  open: [[13.4, 3.6, -0.15], 130, openBook, 0.8],
  'ground-grass': flat(ground('grass')), 'ground-sand': flat(ground('sand')), 'ground-yard': flat(ground('yard')), 'ground-sea': flat(ground('sea')), 'ground-coast': flat(ground('coast')), 'ground-water': flat(ground('water')), 'ground-moon': flat(ground('moon')),
  bank: [[5.6, 2.6, 0.2], 130, bank, 0], dike: [[5.6, 2.4, 0.5], 130, dike, 0.5], flow: [[3.4, 2.4, 0.3], 130, flow, 0],
  hills: big(9.4, 4, 1.2, hills), mountain: big(6.2, 6, 2.1, mountain), grove: big(6.4, 7.4, 2.9, grove), hut: big(4, 3.8, 1.2, hut), 'house-rich': big(6.4, 5, 1.6, richHouse), palace: big(7.6, 6.6, 2.4, palaceBack), 'tree-dry': big(4, 5.4, 2.1, dryTree), 'sun-big': [[3.6, 3.6, 0], 125, sun(0.95, 14), 0], clouds: [[5, 2.4, 0.2], 125, clouds('#ffffff'), 0], 'clouds-dark': [[6.4, 2.6, 3.4], 125, (b) => b.at(0, 3.4, 0, 0, 1.1, () => clouds('#8f9cb8', 2)(b)), 0], isle: big(4, 4.2, 1.3, isle, 0), 'gold-hill': big(4, 3.2, 0.9, goldHill), rice: big(3.4, 1.8, 0.4, (b) => { reseed(5); for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 7; k++) { const a = rr(0, 6.28), l = rr(0.15, 0.3); b.tube([[i * 0.4 - 1.2, 0, j * 0.34 - 0.5], [i * 0.4 - 1.2 + Math.cos(a) * l * 0.5, 0.32, j * 0.34 - 0.5 + Math.sin(a) * l * 0.4], [i * 0.4 - 1.2 + Math.cos(a) * l, 0.42, j * 0.34 - 0.5 + Math.sin(a) * l]], (t) => 0.026 * (1.1 - t), pickOf(['#8fbf45', '#b9d65a', '#dcc552']), { n: 6, seg: 5 }); } }, 0.5),
  // People
  khoai: man(khoai({ mood: 'smile' })), 'khoai-sad': man((b) => { khoai({ mood: 'sad', nod: 0.16, hands: [[-0.4, 0.95, 0.25], [0.4, 0.95, 0.25]] })(b); b.at(0, 0, 0, 0, 0.93, () => tears(b)); }), 'khoai-joy': man(khoai({ mood: 'joy', hands: [[-0.62, 2.2, 0.15], [0.62, 2.2, 0.15]] })), 'khoai-carry': man((b) => b.at(0, 0, 0, 0, 1.12, () => khoai({ mood: 'laugh', hands: [[-0.55, 1.7, 0.18], [0.55, 1.7, 0.18]] })(b)), 2.6),
  phuong: man(phuong()), 'phuong-talk': man(phuong({ mood: 'laugh', hands: [[-0.62, 1.5, 0.35], [0.42, 1.0, 0.2]] })), 'phuong-stuck': man(phuong({ mood: 'sad', hands: [[0.66, 1.5, 0.25], [0.66, 1.15, 0.28]], turn: 0.35 }), 2.4),
  ut: man(ut()), 'ut-joy': man(ut({ mood: 'joy', hands: [[-0.55, 1.75, 0.2], [0.55, 1.75, 0.2]] })), but: man(but, 2.4),
  king: man(king, 2.2), minuong: man(princess), sontinh: man(sontinh({ hands: [[-0.4, 1.15, 0.3], [0.62, 1.75, 0.3]] }), 2.2), thuytinh: man(thuytinh({ hands: [[-0.62, 1.75, 0.3], [0.4, 1.15, 0.3]] }), 2.2), 'thuytinh-angry': man(thuytinh({ mood: 'angry', hands: [[-0.7, 2.05, 0.3], [0.7, 2.05, 0.3]] }), 2.2),
  em: man(em()), 'em-joy': man(em({ mood: 'joy', hands: [[-0.62, 2.2, 0.15], [0.62, 2.2, 0.15]] })), 'em-ride': man(em({ sit: true, mood: 'laugh', hands: [[-0.5, 1.35, 0.3], [0.5, 1.35, 0.3]] })), anh: man(anh({ hands: [[-0.42, 1.2, 0.3], [0.42, 1.2, 0.3]] })), 'anh-bag': [[4, 3.3, 1.35], 140, (b) => { b.at(0, 0, 0, 0, 1, () => anh({ mood: 'laugh', hands: [[-0.62, 1.5, 0.3], [0.62, 1.3, 0.3]] })(b)); b.at(1.35, 0, -0.15, 0, 0.82, () => bigBag(b)); }, 0.7], 'anh-ride': man(anh({ sit: true, mood: 'sad', hands: [[-0.5, 1.1, 0.3], [0.5, 1.1, 0.3]] })), 'anh-wet': man((b) => { anh({ mood: 'sad', nod: 0.12, hands: [[-0.2, 1.1, 0.36], [0.2, 1.1, 0.36]] })(b); b.glossy(0.9, () => { reseed(4); for (let i = 0; i < 16; i++) b.ball(rr(0.03, 0.055), '#6cc4ee', [rr(-0.5, 0.5), rr(0.3, 2.3), 0.42], { s: [0.8, 1.35, 0.8], seg: 12, rows: 9, vary: 0 }); }); }),
  // Birds
  crow: small(crowOf(), 2.6, 2.6, 0.95, 0.7), 'crow-tired': small((b) => { crowOf({ lid: true, open: 0.35, tilt: 0.2 })(b); b.glossy(0.9, () => { for (const [x, y] of [[0.05, 1.75], [0.95, 1.68]]) b.ball(0.06, '#6cc4ee', [x, y, 0.2], { s: [0.8, 1.35, 0.8], seg: 14, rows: 10, vary: 0 }); }); }, 2.6, 2.6, 0.95, 0.7), 'crow-joy': small(crowOf({ wings: 'up', open: 0.4 }), 3.4, 3.4, 1.2, 0.7), 'crow-perch': [[3.4, 5.6, 2.3], 140, perch(2.7, crowOf()), 0.7], 'crow-drink': [[3.6, 5.6, 2.3], 140, perch(2.7, crowDrink), 0.7],
  sparrow: small(sparrow, 1.8, 1.7, 0.5, 0.7), duck: small(duck, 2.4, 2.3, 0.75, 0.7), stork: small(storkStand, 2.8, 3.9, 1.5, 0.7), phoenix: [[5.6, 4.6, 1.6], 135, phoenix, 0.7], 'phoenix-fly': [[6.4, 4.2, 0.6], 135, phoenixFly, 0], 'phoenix-front': [[7, 3.6, 0.2], 135, phoenixFront, 0],
  // Animals of the king
  elephant: big(5.2, 5.2, 2.0, elephant), tusk: small(tusk, 0.7, 1.2, -0.32), rooster: big(4.4, 5.8, 2.4, rooster), spur: small(spur, 0.8, 0.6, 0.05), horse: big(5.6, 5.4, 2.2, horse), mane: small(mane, 1.2, 1.0, -0.06),
  // Things of the devices
  ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`bam-${n}`, small(bam(n), n * JOINT + 0.4, 0.7, 0.17)])), ...Object.fromEntries([1, 2, 3].map((n) => [`sack-${n}`, small(sack(n), n * JOINT + 0.4, 1.8, 0.6)])),
  ...Object.fromEntries([1, 2, 3].map((n) => [`rock-${n}`, [[4, 2.2 + n * 0.5, n * 0.25], 130, rock(n), 0]])), stilt: big(2.8, 2.8, 0.85, stilt, 0),
  'ten-a': small(ten('#6f9f3f'), 0.6, 1, TEN / 2), 'ten-b': small(ten('#a9c65c'), 0.6, 1, TEN / 2), 'pole-100': [[2.4, 6.6, 2.75], 140, pole100, 0.6], palm: small(palm, 1.5, 2.2, 0.8),
  ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`sticks-${n}`, small(sticks(n), 1.2, 1.1, 0.25)])), pole: small(bar, 5.8, 0.8, 0), basket: small(hangBasket(HANG), 2.3, 3.0, 1.05), 'pouch-hang': small(hangBasket(HANG, '#b8542f'), 2.3, 3.0, 1.05), pouch: small(pouch(0), 2, 1.8, 0.5, 0.6), 'big-bag': small(bigBag, 2.6, 2.6, 0.8), ...Object.fromEntries([1, 2, 3].map((n) => [`gold-${n}`, small(gold(n), 1.1, 1, 0.24)])),
  'stone-1': small(stone(1)), 'stone-2': small(stone(2)), 'stone-3': small(stone(3)), shell: small(shell, 1.3, 1.2, 0.25), leaf: small(leaf, 1.8, 1, 0.15), feather: small(feather, 1.8, 1, 0.15), stick: small(stick, 1.4, 1, 0.15), ladle: small(ladle, 2.6, 1.6, 0.35),
  ...Object.fromEntries([0, 1, 2, 3].map((k) => [`khe-${k}`, big(4.6, 5.6, 2.2, khe(k))])), sun: air(sun(0.42, 12)), moon: air(moon, 1.4, 1.4), bee: air(bee, 1.5, 1.4), candy: air(candy, 1.6, 1.2), wind: air((b) => swirl(b, '#ffffff', '#9fd0ea'), 2.8, 1.8), cold: air(cold, 2.8, 2), cloud: air((b) => b.at(0, 0, 0, 0, 1.25, () => cloud(b, 0)), 3.4, 2.4), 'cloud-rain': air((b) => b.at(0, 0, 0, 0, 1.25, () => cloud(b, 0, '#9aa8c4')), 3.4, 2.4), river: [[5, 2, 0], 130, river, 0],
  span: small(spanHand, 1.6, 1.8, 0.6), scissors: small(scissors, 1.2, 1.7, 0.6),
};
Object.assign(BOOK_PICTURES, olderPictures({ grown, bird, big, man, small, air, plate, grassAt, tufts, shapeOf, crown }));
Object.assign(BOOK_ICONS, olderIcons(bookIcon, BOOK_PICTURES));
