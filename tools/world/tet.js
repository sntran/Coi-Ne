// The things for Tết in the South: mai trees, flowers, lanterns, the gate, the pot of bánh tét, and the fireworks.
// The people and the animals are in figures.js.
// l is a second set of shapes for the parts that give light at night. In a day picture, l is the same set as b.

import { T, V, C, rnd, rr, pickOf, clamp, mix, smooth } from './lib.js';
import { Clay, stamp } from './clay.js';
import { blossom } from './figures.js';

const PI = Math.PI, FLAT = PI / 2, len = Math.hypot;
const RED = '#d42a22', DEEP = '#a81d18', GOLD = '#f0b42c';
const shape = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const diamond = (r) => shape([[0, r], [r, 0], [0, -r], [-r, 0]]);
/** Move two sets of shapes in the same way. */
export const both = (b, l, x, y, z, ry, s, fn) => b.at(x, y, z, ry, s, () => (l === b ? fn() : l.at(x, y, z, ry, s, fn)));
/** Turn the next shapes, so that their +z looks along n. */
export const along = (b, [x, y, z], n, turn, fn) => { const d = V(...n).normalize(); b.at(x, y, z, Math.atan2(d.x, d.z), 1, () => b.at(0, 0, 0, 0, 1, fn, 0, turn), -Math.asin(clamp(d.y, -1, 1))); };

// ---- Flowers and trees ----

/** A mai flower with few triangles, for a tree with many flowers. */
export function smallBlossom(b, r, color, open) {
  const a0 = C(color), a1 = C('#f0a000');
  for (let k = 0; k < 5; k++) b.at(0, 0, 0, 0, r, () => b.sheet(3, 4, (t, q) => { const w = (q - 0.5) * 2, W = 0.62 * Math.sin(PI * clamp(0.05 + t * 0.8)) ** 0.7; return [w * W, 0.08 + t * (1 - 0.1 * w * w), open * t * t + 0.12 * w * w * t]; }, (t) => a1.clone().lerp(a0, clamp(t * 2)), { flip: true }), 0, k * 1.2566);
  for (let k = 0; k < 6; k++) { const a = k * 1.05, q = 0.15 * r; b.ball(0.075 * r, '#e0641a', [Math.cos(a) * q, Math.sin(a) * q, 0.34 * r], { seg: 5, rows: 4, vary: 0 }); } b.ball(0.13 * r, '#f3a21c', [0, 0, 0.2 * r], { seg: 6, rows: 5, vary: 0 });
}
/** Leaves with a fold in the middle and a little gloss. Each leaf looks away from the middle of the group. */
export function foliage(b, x, y, z, r, { n = 120, size = 0.14, low = '#2c6a35', high = '#7fb648', squash = 0.9, gloss = 0.35, wide = 0.42 } = {}) {
  const a0 = C(low), a1 = C(high); b.glossy(gloss, () => {
    for (let i = 0; i < n; i++) {
      const t = Math.acos(1 - 1.85 * ((i + 0.5) / n)), f = i * 2.39996 + rr(-0.2, 0.2), d = V(Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)), k = rr(0.78, 1.04), c = a0.clone().lerp(a1, clamp(0.45 + d.y * 0.4 + rr(-0.2, 0.2)));
      const p = [x + d.x * r * k, y + d.y * r * k * squash, z + d.z * r * k], s = size * rr(0.75, 1.2);
      along(b, p, [d.x + rr(-0.4, 0.4), d.y + rr(-0.1, 0.5), d.z + rr(-0.4, 0.4)], rr(0, 6.28), () => b.sheet(3, 2, (q, u) => { const w = (u - 0.5) * 2; return [w * wide * s * Math.sin(PI * clamp(q * 0.92 + 0.05)), (q - 0.2) * s, Math.abs(w) * 0.1 * s - q * q * 0.22 * s]; }, (q, u) => c.clone().multiplyScalar(Math.abs(u - 0.5) < 0.1 ? 1.14 : 0.94), { flip: true }));
    }
  });
}
/** A glazed pot with a blue pattern. */
export const pot = (b, r = 0.34, h = 0.42, color = '#f6f2e8', band = '#2f66ad') => b.glossy(0.75, () => {
  const paint = (x, y, z) => { const a = Math.atan2(z, x), t = y / h; if (Math.abs(t - 0.9) < 0.022 || Math.abs(t - 0.14) < 0.02 || Math.abs(t - 0.2) < 0.01) return C(band); const u = a * 6 / PI, dx = (u - Math.round(u)) * 1.2, dy = (t - 0.52) * 2.1, q = len(dx, dy), p = Math.atan2(dy, dx); return C(color).lerp(C(band), Math.max(smooth(0.06, 0.02, Math.abs(q - 0.3 - 0.07 * Math.cos(p * 5))), smooth(0.13, 0.09, q))); };
  b.geo(new T.LatheGeometry([[0.02, 0], [0.62, 0], [0.66, 0.05], [0.84, 0.3], [0.96, 0.55], [0.94, 0.8], [0.9, 0.86], [1.03, 0.92], [1.05, 0.97], [1.0, 1], [0.86, 0.98], [0.84, 0.9]].map(([x, y]) => new T.Vector2(x * r, y * h)), 110), paint, { vary: 0 }); b.gloss = 0; b.cyl(r * 0.85, r * 0.85, 0.02, '#5a3c28', [0, h * 0.9, 0], { seg: 26 });
});
/** A red envelope with a gold mark (lì xì) on a thread. */
export const envelope = (b, x, y, z, ry = 0, s = 1) => b.at(x, y, z, ry, s, () => { b.cyl(0.005, 0.005, 0.2, GOLD, [0, 0.2, 0], { seg: 5 }); b.glossy(0.35, () => { b.box(0.15, 0.24, 0.018, RED, [0, 0, 0], { round: 0.008, vary: 0 }); b.slab(shape([[-0.075, 0.12], [0.075, 0.12], [0.075, 0.075], [0, 0.03], [-0.075, 0.075]]), 0.004, DEEP, { p: [0, 0, 0.009], bevel: 0.002, vary: 0 }); }); b.glossy(1.7, () => b.slab(diamond(0.036), 0.006, GOLD, { p: [0, -0.035, 0.009], bevel: 0.003, vary: 0 })); });

/**
 * A mai tree. The branches are bare, as at Tết: yellow flowers, green buds, and a few young leaves. gifts: red envelopes on it.
 * flowers: how many for each twig.
 */
export function mai(b, x, y, z, s = 1, { inPot = true, gifts = 0, flowers = 3 } = {}) {
  b.at(x, y, z, rr(-0.5, 0.5), s, () => {
    const base = inPot ? 0.44 : 0, bark = (px, py, pz) => C('#7b5a42').multiplyScalar(0.82 + 0.3 * Math.sin(Math.atan2(pz, px) * 5 + py * 22) ** 2), ends = [];
    if (inPot) { b.at(0, 0, 0, 0, 1, () => pot(b, 0.46, 0.46)); for (let k = 0; k < 40; k++) { const a = rr(0, 6.28), q = rr(0.05, 0.36); b.ball(rr(0.025, 0.05), pickOf(['#6d8f4a', '#8d877c', '#5f7d3f']), [Math.cos(a) * q, 0.43, Math.sin(a) * q], { seg: 7, rows: 5 }); } }
    const stem = [[0, base - 0.05, 0], [0.11, base + 0.3, 0.05], [-0.06, base + 0.68, 0.0], [0.05, base + 1.05, -0.03], [0, base + 1.5, 0], [0.03, base + 2.0, 0.02]]; b.tube(stem, (t) => 0.105 * (1 - t) ** 0.75 + 0.012 + 0.03 * Math.max(0, 0.12 - t) * 8, bark, { n: 40, seg: 14, vary: 0 });
    const S = new T.CatmullRomCurve3(stem.map((q) => V(...q)));
    const twig = (p, d, L, r, depth) => {
      const e = p.clone().addScaledVector(d, L); e.y += 0.1 * L; const m = p.clone().lerp(e, 0.5).add(V(rr(-0.07, 0.07), rr(-0.02, 0.09), rr(-0.07, 0.07)).multiplyScalar(L * 1.6)); b.tube([p.toArray(), m.toArray(), e.toArray()], (t) => r * (1 - 0.55 * t), bark, { n: depth ? 9 : 5, seg: depth ? 8 : 5, vary: 0 });
      if (!depth) { ends.push([p, m, e, d]); return; }
      const n = depth > 1 ? 4 : 4; for (let k = 0; k < n; k++) { const t = 0.35 + (0.65 * (k + 1)) / n, q = t < 0.5 ? p.clone().lerp(m, t * 2) : m.clone().lerp(e, t * 2 - 1); const w = d.clone().add(V(rr(-1, 1), rr(-0.25, 0.85), rr(-1, 1)).multiplyScalar(k === n - 1 ? 0.35 : 0.95)).normalize(); twig(q, w, L * rr(0.42, 0.6), r * 0.55, depth - 1); }
    };
    // Long branches below, and short ones at the top: a cone.
    for (let k = 0; k < 13; k++) { const t = 0.38 + (k / 12) * 0.6, a = k * 2.39996, p = S.getPoint(t), L = mix(0.82, 0.24, k / 12); twig(p, V(Math.cos(a), 0.18 + 0.5 * (k / 12), Math.sin(a)).normalize(), L, mix(0.042, 0.018, k / 12), k < 8 ? 2 : 1); }
    for (const [p, m, e, d] of ends) {
      for (let k = 0; k < flowers; k++) { const q = m.clone().lerp(e, rr(-0.5, 1.05)), n = d.clone().multiplyScalar(0.4).add(V(q.x, 0.55 + rr(-0.2, 0.4), q.z + 0.25)).add(V(rr(-0.6, 0.6), rr(-0.4, 0.5), rr(-0.6, 0.6))).normalize(); q.addScaledVector(n, 0.03); along(b, q.toArray(), n.toArray(), rr(0, 6), () => smallBlossom(b, rr(0.078, 0.108), pickOf(['#ffd21a', '#ffc808', '#ffdc3c']), rr(0.15, 0.6))); }
      if (rnd() < 0.55) for (let k = 0; k < 2; k++) { const q = e.clone().add(V(rr(-0.04, 0.04), rr(0, 0.06), rr(-0.04, 0.04))); b.ball(0.022, pickOf(['#b7d34e', '#d9d24a', '#9cc24a']), q.toArray(), { s: [0.8, 1.5, 0.8], seg: 7, rows: 6 }); }
      if (rnd() < 0.3) along(b, e.toArray(), [d.x, d.y + 0.6, d.z], rr(0, 6), () => b.sheet(3, 2, (t, u) => { const w = (u - 0.5) * 2; return [w * 0.028 * Math.sin(PI * clamp(t * 0.9 + 0.06)), t * 0.11, 0.02 * t + Math.abs(w) * 0.01]; }, (t) => C('#c98a4a').lerp(C('#a8c850'), t), { flip: true }));
    }
    for (let k = 0; k < gifts; k++) { const [, , e] = ends[Math.floor((k + 0.5) * ends.length / gifts)]; envelope(b, e.x * 0.96, e.y - 0.3, e.z * 0.96 + 0.05, Math.atan2(e.x, e.z), 0.9); }
  });
}
/** A paper flower tree (hoa giấy) with pink flowers, in a pot. */
export function paperflower(b, x, y, z, s = 1, colors = ['#e83b86', '#ff6fae', '#d42a74']) {
  b.at(x, y, z, rr(-0.4, 0.4), s, () => {
    b.at(0, 0, 0, 0, 1, () => pot(b, 0.44, 0.46, '#a5432c', '#d98d5a')); b.tube([[0, 0.36, 0], [-0.09, 0.8, 0.03], [0.06, 1.2, 0], [0, 1.6, 0]], (t) => 0.09 - 0.05 * t, '#8a6a4a', { n: 16, seg: 10 });
    for (const [X, Y, Z, r] of [[0, 2.2, 0, 0.46], [0.5, 1.85, 0.12, 0.38], [-0.5, 1.9, 0.08, 0.4], [0.05, 1.75, 0.46, 0.38], [0.6, 1.42, 0.16, 0.27], [-0.62, 1.4, 0.12, 0.29], [0, 1.8, -0.45, 0.38]]) {
      b.tube([[0, 1.2, 0], [X * 0.5, mix(1.3, Y, 0.5), Z * 0.5], [X, Y, Z]], 0.025, '#8a6a4a', { n: 6, seg: 6 }); foliage(b, X, Y, Z, r * 0.94, { n: 90, size: 0.15 });
      for (let k = 0; k < 95; k++) { const t = Math.acos(1 - 1.8 * ((k + 0.5) / 95)), f = k * 2.4, n = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)], R = r * rr(0.95, 1.12), c = C(pickOf(colors)); along(b, [X + n[0] * R, Y + n[1] * R * 0.92, Z + n[2] * R], n, rr(0, 6), () => { for (let q = 0; q < 3; q++) b.at(0, 0, 0, 0, 1, () => b.sheet(2, 2, (a, u) => { const w = (u - 0.5) * 2; return [w * 0.05 * Math.sin(PI * clamp(a * 0.85 + 0.1)), a * 0.095, 0.045 * a + 0.02 * w * w]; }, (a) => c.clone().multiplyScalar(0.85 + 0.25 * a), { flip: true }), 0, q * 2.094); b.ball(0.011, '#fff4c8', [0, 0, 0.03], { seg: 5, rows: 4 }); }); }
    }
  });
}
/** The head of a marigold: many small waved petals. */
export function marigoldHead(b, r, color) { const c0 = C(color), c1 = C(color).multiplyScalar(0.72); b.ball(r * 0.72, c1, [0, 0, 0], { s: [1, 0.72, 1], seg: 12, rows: 8 }); for (let i = 0; i < 74; i++) { const t = Math.acos(1 - 1.25 * ((i + 0.5) / 74)), f = i * 2.39996, n = [Math.sin(t) * Math.cos(f), Math.cos(t) * 0.8, Math.sin(t) * Math.sin(f)], k = mix(0.55, 0.92, Math.sin(t)); along(b, [n[0] * r * k, n[1] * r * 0.8, n[2] * r * k], [n[0], n[1] + 0.55, n[2]], rr(0, 6), () => b.sheet(2, 4, (a, u) => { const w = (u - 0.5) * 2; return [w * r * 0.3 * (0.5 + 0.5 * a), a * r * 0.3 - r * 0.12, r * (0.14 * a + 0.05 * Math.sin(u * 14))]; }, (a) => c1.clone().lerp(c0, 0.35 + 0.65 * a), { flip: true })); } }
/** A woven basket. */
export const basket = (b, r, h, color = '#c08a4e') => b.geo(new T.LatheGeometry([[0.02, 0], [0.76, 0], [0.86, 0.4], [1, 0.94], [1.04, 1], [0.94, 1], [0.9, 0.9]].map(([x, y]) => new T.Vector2(x * r, y * h)), 72), (x, y, z) => { const a = Math.atan2(z, x) * 14, k = Math.sin(a) * Math.sin((y / h) * 22 + (Math.floor(a / PI) % 2) * PI); return C(color).multiplyScalar(0.84 + 0.22 * k); }, { vary: 0.05 });
/** A basket of marigolds (vạn thọ). */
export function marigold(b, x, y, z, s = 1, colors = ['#ff8f12', '#ffa51f']) {
  b.at(x, y, z, rr(0, 6), s, () => { basket(b, 0.28, 0.3); foliage(b, 0, 0.42, 0, 0.3, { n: 110, size: 0.16, wide: 0.26 }); for (let k = 0; k < 13; k++) { const a = k * 2.4, r = 0.31 * Math.sqrt((k + 0.2) / 13), Y = 0.76 - r * 0.6 + rr(-0.03, 0.03); b.tube([[Math.cos(a) * r * 0.5, 0.35, Math.sin(a) * r * 0.5], [Math.cos(a) * r, Y - 0.05, Math.sin(a) * r]], 0.014, '#5f9440', { n: 3, seg: 5 }); b.at(Math.cos(a) * r, Y, Math.sin(a) * r, rr(0, 6), 1, () => marigoldHead(b, rr(0.105, 0.13), pickOf(colors)), Math.sin(a) * r * 1.1, -Math.cos(a) * r * 1.1); } });
}
/** A round chrysanthemum (cúc mâm xôi): hundreds of small flowers make one ball. */
export function mum(b, x, y, z, s = 1, [low, high] = ['#e8a50e', '#ffe23c']) {
  b.at(x, y, z, 0, s, () => {
    basket(b, 0.31, 0.34, '#a8743e'); foliage(b, 0, 0.4, 0, 0.43, { n: 150, size: 0.13, squash: 0.45, wide: 0.34 }); const c0 = C(low), c1 = C(high), N = 330; b.ball(0.44, C('#5f8a35'), [0, 0.62, 0], { s: [1, 0.8, 1], seg: 24, rows: 14 });
    for (let i = 0; i < N; i++) { const t = Math.acos(1 - 1.42 * ((i + 0.5) / N)), f = i * 2.39996, n = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)], R = rr(0.455, 0.485), c = c0.clone().lerp(c1, clamp(0.55 + n[1] * 0.35 + rr(-0.2, 0.2))); along(b, [n[0] * R, 0.62 + n[1] * R * 0.82, n[2] * R], [n[0], n[1] + 0.12, n[2]], rr(0, 6), () => { for (const [m, r, o] of [[9, 0.052, 0.012], [6, 0.032, 0.022]]) for (let k = 0; k < m; k++) { const a = (k / m) * 2 * PI + o * 30, C1 = Math.cos(a), S1 = Math.sin(a); b.sheet(1, 1, (q, u) => { const w = (u - 0.5) * 0.026 * (0.5 + q * 0.6); return [C1 * r * q - S1 * w, S1 * r * q + C1 * w, o + 0.012 * q]; }, (q) => c.clone().multiplyScalar(0.8 + 0.28 * q)); } b.ball(0.012, C(low).multiplyScalar(0.85), [0, 0, 0.026], { seg: 5, rows: 4 }); }); }
  });
}
/** A small tree with orange fruit (tắc). */
export function kumquat(b, x, y, z, s = 1) {
  b.at(x, y, z, rr(0, 6), s, () => {
    pot(b, 0.34, 0.38, '#b0301f', '#e8b23a'); b.cyl(0.035, 0.045, 0.5, '#7a5a3a', [0, 0.56, 0], { seg: 10 });
    for (const [Y, r] of [[0.92, 0.47], [1.28, 0.4], [1.62, 0.29], [1.88, 0.16]]) foliage(b, 0, Y, 0, r, { n: Math.round(520 * r), size: 0.14, low: '#1f5a30', high: '#66a83f' });
    b.glossy(0.55, () => { for (let k = 0; k < 52; k++) { const t = k / 52, a = k * 2.4, r = mix(0.51, 0.15, t) * rr(0.92, 1.04); b.ball(0.058, pickOf(['#ff7d12', '#ff9420', '#ffa52e']), [Math.cos(a) * r, 0.76 + t * 1.14, Math.sin(a) * r], { seg: 14, rows: 10, s: [1, 1.08, 1] }); } });
  });
}
/** Watermelons with a red paper and a gold mark. */
export function melons(b, x, y, z, s = 1) {
  const one = (X, Y, Z, ry) => b.at(X, Y, Z, ry, 1, () => { b.glossy(0.6, () => b.ball(0.33, (px, py, pz) => { const a = Math.atan2(px, py) * 9 + Math.sin(pz * 26) * 0.35 + 0.25 * Math.sin(pz * 61 + px * 40); return C('#69ad4c').lerp(C('#1a5230'), smooth(0.05, 0.4, Math.sin(a))); }, [0, 0, 0], { s: [1, 0.96, 1.14], seg: 90, rows: 60, vary: 0 })); b.glossy(0.35, () => b.slab(diamond(0.15), 0.008, RED, { p: [0, 0.03, 0.372], r: [-0.08, 0, 0], bevel: 0.003, vary: 0 })); b.glossy(1.7, () => b.slab(diamond(0.06), 0.008, GOLD, { p: [0, 0.03, 0.384], r: [-0.08, 0, 0], bevel: 0.003, vary: 0 })); });
  b.at(x, y, z, 0, s, () => { for (let k = 0; k < 5; k++) b.box(1.4, 0.05, 0.15, pickOf(['#a8744a', '#b5835a']), [0, 0.09, -0.34 + k * 0.17], { round: 0.02 }); for (const q of [-1, 1]) b.box(0.1, 0.07, 0.84, '#8a5a3a', [q * 0.5, 0.035, 0], { round: 0.02 }); one(-0.34, 0.43, 0.04, -0.12); one(0.34, 0.43, 0.04, 0.16); one(0, 0.96, 0.02, 0.03); });
}

// ---- Lanterns, flags, and the gate ----

const LANTERNS = [RED, '#f5a623', '#e8477a', RED, '#1f9a82', '#f5bf3c'];
/** A silk lantern with ribs, gold rings, and a tassel. The silk gives light at night. */
export function lantern(b, l, x, y, z, s = 1, color = RED) {
  both(b, l, x, y, z, 0, s, () => {
    const c0 = C(color), ribs = 14; l.glossy(0.28, () => l.geo(new T.LatheGeometry(Array.from({ length: 15 }, (_, i) => { const a = -1.22 + (i * 2.44) / 14; return new T.Vector2(Math.cos(a) * 0.29, Math.sin(a) * 0.235); }), ribs * 6), (px, py, pz) => { const k = Math.abs(Math.sin((Math.atan2(pz, px) * ribs) / 2)); return c0.clone().multiplyScalar(0.6 + 0.45 * k ** 0.5).lerp(C('#ffe9a8'), 0.18 * smooth(0.2, 0, Math.abs(py)) * k); }, { vary: 0 }));
    b.glossy(1.72, () => { for (const q of [-1, 1]) { b.cyl(0.115, 0.105, 0.045, GOLD, [0, q * 0.235, 0], { seg: 26 }); b.ring(0.108, 0.014, GOLD, [0, q * 0.215, 0], { r: [FLAT, 0, 0], seg: 28, vary: 0 }); } b.ring(0.035, 0.008, GOLD, [0, 0.29, 0], { seg: 18 }); b.ball(0.03, GOLD, [0, -0.29, 0], { seg: 12, rows: 9 }); });
    b.cyl(0.005, 0.005, 0.14, GOLD, [0, 0.38, 0], { seg: 5 }); const t0 = C(color).lerp(C(GOLD), 0.55); for (let k = 0; k < 26; k++) { const a = k * 2.4, q = 0.026 * Math.sqrt(k / 26); b.tube([[Math.cos(a) * 0.012, -0.31, Math.sin(a) * 0.012], [Math.cos(a) * q * 1.4, -0.4, Math.sin(a) * q * 1.4], [Math.cos(a) * q * 1.7, -0.52 - 0.02 * (k % 3), Math.sin(a) * q * 1.7]], 0.0055, t0, { n: 3, seg: 4 }); }
  });
}
/** Lanterns on a line between two points. flags: small flags of many colors in place of lanterns. */
export function line(b, l, from, to, n, { sag = 0.5, s = 0.8, flags = false } = {}) {
  const at = (t) => [mix(from[0], to[0], t), mix(from[1], to[1], t) - Math.sin(PI * t) * sag, mix(from[2], to[2], t)];
  b.tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.01, '#7a3a28', { n: 20, seg: 6 }); const way = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  for (let k = 0; k < n; k++) { const [x, y, z] = at((k + 0.5) / n); if (flags) b.at(x, y, z, way, s, () => { const c = C([RED, GOLD, '#1f9a82', '#e8477a', '#2f66ad'][k % 5]); for (const f of [0, 1]) b.sheet(6, 6, (t, u) => [(u - 0.5) * 0.36 * (1 - t), -t * 0.38, 0.03 * Math.sin(u * 5 + k) * t + (f ? -0.002 : 0.002)], () => c, { flip: !f }); }); else lantern(b, l, x, y - 0.44 * s, z, s, LANTERNS[k % LANTERNS.length]); }
}
export const pole = (b, x, y, z, h = 3) => { b.glossy(0.5, () => { b.cyl(0.05, 0.06, h, RED, [x, y + h / 2, z], { seg: 18 }); }); b.glossy(1.72, () => { b.ball(0.095, GOLD, [x, y + h + 0.05, z], { seg: 20, rows: 14 }); b.ring(0.064, 0.02, GOLD, [x, y + h * 0.72, z], { r: [FLAT, 0, 0], seg: 22 }); b.ring(0.07, 0.022, GOLD, [x, y + 0.2, z], { r: [FLAT, 0, 0], seg: 22 }); }); b.cyl(0.14, 0.17, 0.16, '#d8ccb6', [x, y + 0.08, z], { seg: 20 }); };
/** A red paper with gold marks, one under the other (câu đối). */
export const paper = (b, x, y, z, s = 1) => b.at(x, y, z, 0, s, () => { b.glossy(0.35, () => { b.box(0.36, 1.7, 0.03, RED, [0, 0, 0], { round: 0.012, vary: 0 }); b.box(0.3, 1.64, 0.034, DEEP, [0, 0, 0.001], { round: 0.01, vary: 0 }); }); b.glossy(1.7, () => { for (const q of [-1, 1]) { b.cyl(0.028, 0.028, 0.44, GOLD, [0, q * 0.86, 0], { r: [0, 0, FLAT], seg: 14 }); b.box(0.24, 0.012, 0.01, GOLD, [0, q * 0.76, 0.02], { round: 0.003 }); } for (let k = 0; k < 4; k++) { const Y = 0.54 - k * 0.36; b.ring(0.088, 0.008, GOLD, [0, Y, 0.02], { seg: 30, vary: 0 }); b.at(0, Y, 0.012, 0, 1, () => blossom(b, 0.062, '#f7cb4a')); } }); });
/** The gate of the flower street: two red posts and an arch of flowers. wide: from post to post. */
export function gate(b, l, x, y, z, ry, s = 1, wide = 4.4) {
  both(b, l, x, y, z, ry, s, () => {
    const R = wide / 2, h = 2.7;
    for (const q of [-1, 1]) {
      b.box(0.64, 0.14, 0.64, '#cfc3ac', [q * R, 0.07, 0], { round: 0.03 }); b.box(0.52, 0.14, 0.52, '#ded3bd', [q * R, 0.2, 0], { round: 0.03 }); b.glossy(0.55, () => b.cyl(0.17, 0.185, h, RED, [q * R, h / 2 + 0.24, 0], { seg: 34 })); b.glossy(1.72, () => { for (const Y of [0.34, h - 0.05, h + 0.12]) b.ring(0.18, 0.026, GOLD, [q * R, Y, 0], { r: [FLAT, 0, 0], seg: 36 }); });
      paper(b, q * R, 1.52, 0.205, 0.95);
    }
    const arc = (t) => [Math.cos(PI * (1 - t)) * (R + 0.1), h + 0.12 + Math.sin(PI * t) * 1.0, 0]; b.tube(Array.from({ length: 9 }, (_, k) => arc(k / 8)), 0.08, '#4f7a3a', { n: 40, seg: 10 });
    // Leaves, marigolds, and hoa giấy, with large mai flowers over them.
    for (let k = 0; k <= 30; k++) { const [X, Y, Z] = arc(k / 30); foliage(b, X, Y, Z, 0.2, { n: 44, size: 0.17 }); }
    for (let k = 0; k < 120; k++) { const t = (k + 0.5) / 120, [X, Y, Z] = arc(t), a = k * 2.4, n = [Math.cos(a) * 0.75 * Math.cos(PI * (1 - t)), Math.cos(a) * 0.8, Math.abs(Math.sin(a)) + 0.15], q = 0.19; b.at(X + n[0] * q, Y + n[1] * q, Z + n[2] * q, 0, 1, () => marigoldHead(b, rr(0.07, 0.095), pickOf(k % 3 ? ['#ff9a1c', '#ffb428'] : ['#e83b86', '#ff6fae'])), 1.15 * Math.abs(Math.sin(a)), -n[0] * 0.8); }
    for (let k = 1; k < 10; k++) if (k !== 5) { const [X, Y] = arc(k / 10); b.at(X, Y, 0.27, 0, 1, () => blossom(b, 0.17), -0.1, k); } b.at(0, h + 1.14, 0.3, 0, 1, () => blossom(b, 0.36), -0.08, 0.31);
    lantern(b, l, -0.95, h + 0.2, 0.05, 1.05, RED); lantern(b, l, 0.95, h + 0.2, 0.05, 1.05, RED);
  });
}
/** The Tết pole (cây nêu): a tall bamboo with leaves at the end, red ribbons, and a lantern. */
export function neu(b, l, x, y, z, h = 7.5) {
  both(b, l, x, y, z, 0, 1, () => {
    const P = (t) => [0.9 * t ** 4, h * t - 0.5 * t ** 6, 0.25 * t ** 3];
    b.tube([0, 0.25, 0.5, 0.7, 0.85, 1].map(P), (t) => 0.075 * (1.1 - 0.75 * t) + (Math.floor(t * 34) % 4 === 0 ? 0.012 : 0), '#a9b552', { n: 60, seg: 10 });
    for (let k = 0; k < 60; k++) { const p = P(rr(0.8, 1.02)), d = rr(0, 6.28), L = rr(0.35, 0.7); b.sheet(4, 1, (u, v) => [p[0] + Math.cos(d) * L * u + Math.sin(d) * (v - 0.5) * 0.11 * Math.sin(PI * clamp(u * 0.8 + 0.15)), p[1] - 0.45 * L * u * u, p[2] + Math.sin(d) * L * u - Math.cos(d) * (v - 0.5) * 0.11], () => C(pickOf(['#7fae48', '#9cc257', '#5f9444'])), { up: true }); }
    for (const [t, q, c] of [[0.8, 1, RED], [0.74, -1, GOLD], [0.68, 1, '#e8477a']]) { const p = P(t); b.sheet(18, 2, (u, v) => [p[0] + q * u * 1.25, p[1] - 0.1 - u * 0.5 + 0.1 * Math.sin(u * 9) - v * 0.2, p[2] + 0.12 * Math.sin(u * 8)], () => C(c)); }
    const e = P(0.97); b.cyl(0.01, 0.01, 0.8, '#8a4b32', [e[0], e[1] - 0.4, e[2]], { seg: 4 }); lantern(b, l, e[0], e[1] - 1.1, e[2], 1.15, RED);
    for (let k = 0; k < 8; k++) { const a = k * 0.785; b.geo(new T.DodecahedronGeometry(0.16, 1), '#d5cfc0', { p: [Math.cos(a) * 0.3, 0.06, Math.sin(a) * 0.3] }); }
  });
}
/** The large drum of the lion dance on its stand. */
export function drum(b, x, y, z, ry, s = 1) {
  b.at(x, y, z, ry, s, () => {
    b.glossy(0.6, () => b.geo(new T.LatheGeometry([[0.4, 0.36], [0.47, 0.42], [0.54, 0.58], [0.56, 0.72], [0.54, 0.86], [0.47, 1.02], [0.44, 1.06]].map(([p, q]) => new T.Vector2(p, q)), 80), (px, py, pz) => { const a = Math.atan2(pz, px) * 8 / PI, dx = (a - Math.round(a)) * 0.42, dy = (py - 0.72) * 2.6, q = len(dx * 1.9, dy); return C(RED).lerp(C(GOLD), Math.max(smooth(0.05, 0.02, Math.abs(q - 0.26 - 0.05 * Math.cos(Math.atan2(dy, dx) * 6))), smooth(0.1, 0.07, q))); }, { vary: 0 }));
    b.geo(new T.LatheGeometry([[0.45, 1.05], [0.44, 1.085], [0.4, 1.1], [0.02, 1.1]].map(([p, q]) => new T.Vector2(p, q)).reverse(), 60), (px, py, pz) => C('#f6ead0').multiplyScalar(0.97 + 0.03 * Math.sin(len(px, pz) * 30)), { vary: 0 }); b.glossy(1.7, () => { for (let k = 0; k < 28; k++) { const a = (k / 28) * 2 * PI; b.ball(0.016, GOLD, [Math.cos(a) * 0.455, 1.03, Math.sin(a) * 0.455], { seg: 9, rows: 7 }); b.ball(0.016, GOLD, [Math.cos(a) * 0.45, 0.4, Math.sin(a) * 0.45], { seg: 9, rows: 7 }); } for (const q of [-1, 1]) b.ring(0.06, 0.012, GOLD, [q * 0.57, 0.74, 0], { r: [0, FLAT, 0], seg: 20 }); });
    for (let k = 0; k < 4; k++) { const a = 0.78 + k * FLAT; b.glossy(0.4, () => b.tube([[Math.cos(a) * 0.34, 0.46, Math.sin(a) * 0.34], [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5]], 0.034, '#6b3a22', { n: 4, seg: 10 })); }
  });
}

// ---- The last evening of the year ----

/** A bánh tét: a long rice cake in banana leaves, with strings. */
export const cake = (b, x, y, z, rx = 0, rz = 0, s = 1) => b.at(x, y, z, 0, s, () => { b.glossy(0.3, () => { b.cyl(0.105, 0.105, 0.62, (px, py, pz) => { const a = Math.atan2(pz, px); return C('#4f7f38').lerp(C('#7da854'), 0.5 + 0.5 * Math.sin(a * 3 + py * 5)).multiplyScalar(0.92 + 0.08 * Math.sin(a * 40)); }, [0, 0, 0], { seg: 44, rows: 6 }); for (const q of [-1, 1]) b.ball(0.105, '#6c9a4c', [0, q * 0.31, 0], { s: [1, 0.3, 1], seg: 26, rows: 12 }); }); for (let k = 0; k < 7; k++) b.ring(0.107, 0.0075, '#e8d3a0', [0, -0.255 + k * 0.085, 0], { r: [FLAT, 0, 0], seg: 28 }); for (const q of [-1, 1]) b.tube([[q * 0.108, -0.32, 0], [q * 0.108, 0.32, 0]], 0.0065, '#e8d3a0', { n: 2, seg: 5 }); }, rx, rz);
/** Two bánh tét with one string: the point (0, 0, 0) is where the string hangs. */
export const cakePair = (b, x = 0, y = 0, z = 0) => { for (const q of [-1, 1]) { b.tube([[x, y, z], [x + q * 0.09, y - 0.28, z + 0.05]], 0.0085, '#e2c98f', { n: 3, seg: 5 }); cake(b, x + q * 0.115, y - 0.58, z + 0.05, 0, q * 0.06); } };
/** The places of the pairs on the rack. */
export const HOOKS = [-0.66, -0.22, 0.22, 0.66];
/** A rack with pairs of bánh tét, or an empty rack. */
export function rack(b, x, y, z, ry, s = 1, full = true) {
  b.at(x, y, z, ry, s, () => {
    for (const q of [-1, 1]) for (const w of [-1, 1]) b.tube([[q * 0.95, 0, w * 0.28], [q * 0.95, 1.6, w * -0.03]], (t) => 0.04 + (Math.floor(t * 20) % 5 === 0 ? 0.007 : 0), '#a9b552', { n: 20, seg: 10 });
    b.tube([[-1.12, 1.55, 0], [1.12, 1.55, 0]], (t) => 0.042 + (Math.floor(t * 28) % 6 === 0 ? 0.007 : 0), '#b9c25c', { n: 28, seg: 12 });
    if (full) for (const X of HOOKS) cakePair(b, X, 1.6, 0);
  });
}
/** One flame: it is wide and yellow below, and its red point bends. */
export function flame(l, x, y, z, h, r, way = 0) {
  const c = ['#fff3b8', '#ffd24a', '#ff9a1c', '#ff5a10'].map((q) => C(q)), at = (t) => { const k = clamp(t) * 2.999, i = Math.floor(k); return c[i].clone().lerp(c[i + 1], k - i); };
  l.sheet(22, 16, (t, u) => { const a = u * 2 * PI, R = r * Math.sin(PI * clamp(0.16 + t * 0.84)) ** 1.1 * (1 - 0.4 * t), bend = 0.75 * r * Math.sin(t * 4.2 + way) * t; return [x + Math.cos(a) * R + bend * Math.cos(way), y + h * t, z + Math.sin(a) * R + bend * Math.sin(way)]; }, (t) => at(t * 1.05), { flip: true });
}
/** A color between two colors. */
export const mixOf = (a, b, t) => C(a).lerp(C(b), clamp(t));
/** The lid of the pot. */
export function kettleLid(b) {
  b.glossy(1.55, () => b.geo(new T.LatheGeometry([[0.73, 1.3], [0.72, 1.35], [0.45, 1.45], [0.14, 1.5], [0.005, 1.505]].map(([p, q]) => new T.Vector2(p, q)), 80), '#9a9fa8', { vary: 0 }));
  b.glossy(0.4, () => b.ball(0.07, '#2f2a28', [0, 1.55, 0], { s: [1, 0.8, 1], seg: 20, rows: 14 }));
}
/** The large pot on three stones, with a fire. */
export function kettle(b, l, x, y, z, s = 1, { lid = true, fire = true } = {}) {
  both(b, l, x, y, z, 0, s, () => {
    for (let k = 0; k < 3; k++) { const a = 0.6 + k * 2.094; const c = new Clay(); c.part((px, py, pz) => len(px / 1.05, (py - 0.18) / 0.95, pz) - 0.24 - 0.02 * Math.sin(px * 17 + k * 3) * Math.sin(py * 15 + 1) * Math.sin(pz * 13), [[-0.32, -0.1, -0.32], [0.32, 0.46, 0.32]], '#8f897e', {}); b.at(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6, k, 1, () => stamp(b, c.mesh(0.022, (p, n, o) => { const q = 0.85 + 0.2 * Math.sin(p[0] * 90) * Math.sin(p[1] * 70 + p[2] * 80); o.r *= q; o.g *= q; o.b *= q; }))); }
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3; b.tube([[Math.cos(a) * 0.95, 0.06, Math.sin(a) * 0.95], [Math.cos(a) * 0.1, 0.13, Math.sin(a) * 0.1]], (t) => 0.06 + 0.006 * Math.sin(t * 40), (px, py, pz) => C('#7a4d31').lerp(C('#2a1a14'), smooth(0.55, 0.25, len(px, pz))), { n: 14, seg: 10 }); }
    if (fire) for (let k = 0; k < 34; k++) { const a = k * 2.39996, q = 0.42 + 0.3 * ((k * 7) % 5) / 4; flame(l, Math.cos(a) * q, 0.06, Math.sin(a) * q, rr(0.34, 0.5) + 0.3 * (q - 0.42) * rr(0.2, 1.6), rr(0.08, 0.13), a + rr(0, 2)); }
    b.glossy(1.5, () => b.geo(new T.LatheGeometry([[0.02, 0.38], [0.58, 0.38], [0.67, 0.46], [0.7, 0.6], [0.7, 1.18], [0.75, 1.22], [0.76, 1.27], [0.73, 1.3], [0.68, 1.28]].map(([p, q]) => new T.Vector2(p, q)), 80), (px, py) => C('#8b9099').lerp(C('#2a2523'), smooth(0.95, 0.4, py)), { vary: 0 }));
    if (lid) kettleLid(b);
    b.glossy(1.55, () => { for (const q of [-1, 1]) b.tube([[q * 0.7, 1.12, -0.13], [q * 0.83, 1.1, -0.09], [q * 0.83, 1.1, 0.09], [q * 0.7, 1.12, 0.13]], 0.022, '#6b6f78', { n: 14, seg: 10 }); });
  });
}
/** A mat with red and green lines. */
export const mat = (b, x, y, z, ry, w = 3, d = 2) => b.at(x, y, z, ry, 1, () => b.sheet(150, 100, (t, u) => [(t - 0.5) * w, 0.035 + 0.004 * Math.sin(u * 300), (u - 0.5) * d], (t, u) => { const e = Math.min(t * w, (1 - t) * w); return e > 0.12 && e < 0.2 ? C(RED) : e > 0.25 && e < 0.31 ? C('#2f7a4a') : Math.abs(len((t - 0.5) * w, (u - 0.5) * d) - 0.42) < 0.035 ? C(RED) : C('#ead6a0').multiplyScalar(Math.round(u * 50) % 2 ? 1 : 0.94); }, { up: true }));
/** A firework: lines of light from one point that bend down. */
export function firework(l, x, y, z, R, color, second = '#fff2c4', n = 90) {
  for (let i = 0; i < n; i++) {
    const t = Math.acos(1 - 2 * ((i + 0.5) / n)), f = i * 2.39996, d = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)], k = rr(0.82, 1.06), P = (q) => [x + d[0] * R * q * k, y + d[1] * R * q * k - 0.24 * R * q * q, z + d[2] * R * q * k];
    l.tube([P(0.24), P(0.62), P(1)], (q) => R * (0.002 + 0.0088 * q ** 1.4), (px, py, pz) => C(color).lerp(C(second), smooth(0.75, 0.2, len(px - x, py - y, pz - z) / R)).multiplyScalar(0.55 + 0.6 * clamp(len(px - x, py - y, pz - z) / R)), { n: 9, seg: 5, vary: 0 }); l.ball(R * 0.017, second, P(1.02), { seg: 7, rows: 5, vary: 0 });
    for (let j = 0; j < 3; j++) { const p = P(rr(0.75, 1.12)); l.ball(R * rr(0.004, 0.009), second, p.map((v) => v + rr(-0.05, 0.05) * R), { seg: 5, rows: 4, vary: 0 }); }
  }
}
/** The line that a rocket leaves behind. */
export const trail = (l, from, to, color = '#ffd98a') => {
  const at = (t) => [mix(from[0], to[0], t ** 1.3), mix(from[1], to[1], t), mix(from[2], to[2], t)];
  l.tube([0.3, 0.55, 0.8, 1].map(at), (t) => 0.004 + 0.04 * t, color, { n: 18, seg: 7, vary: 0 }); l.ball(0.09, '#fff6dc', at(1), { seg: 10, rows: 8, vary: 0 });
  for (let k = 0; k < 60; k++) { const t = rr(0, 0.95), [x, y, z] = at(t), w = 0.3 * (1 - t) + 0.05; l.ball(rr(0.01, 0.032), k % 3 ? color : '#fff6dc', [x + rr(-w, w), y, z], { seg: 6, rows: 5, vary: 0 }); }
};
