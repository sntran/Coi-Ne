// The models for Tết in the South: mai trees, flowers, lanterns, the lion dance, and the last evening of the year.
// l is a second set of shapes for the parts that give light at night. In a day picture, l is the same set as b.

import { T, V, C, rnd, rr, pickOf, clamp, mix, smooth, leaves } from './lib.js';
import * as H from './houses.js';
import * as K from './people.js';
import { look, mouth, egg } from './soi.js';

const PI = Math.PI, FLAT = PI / 2;
const RED = '#d8362c', DEEP = '#b3261f', GOLD = '#f5bf3c', CREAM = '#fff3dc', INK = '#23272f';
const MAI = ['#ffd21f', '#ffc60f', '#ffe04a'];
const shape = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const diamond = (r) => shape([[0, r], [r, 0], [0, -r], [-r, 0]]);
/** Move two sets of shapes in the same way. */
const both = (b, l, x, y, z, ry, s, fn) => b.at(x, y, z, ry, s, () => (l === b ? fn() : l.at(x, y, z, ry, s, fn)));

// ---- Flowers and trees ----

/** One mai flower with five round petals. It looks along n. */
export function maiFlower(b, [x, y, z], n, r = 0.09, color = MAI[0]) {
  const q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), V(...n).normalize()), turn = rr(0, 6.28);
  for (let k = 0; k < 5; k++) {
    const p = V(Math.cos(turn + k * 1.2566) * r * 0.62, Math.sin(turn + k * 1.2566) * r * 0.62, 0).applyQuaternion(q);
    b.ball(r * 0.52, color, [x + p.x, y + p.y, z + p.z], { seg: 7, rows: 5, vary: 0.05, s: [1, 1, 0.8] });
  }
  const c = V(0, 0, r * 0.32).applyQuaternion(q);
  b.ball(r * 0.3, '#e98a1c', [x + c.x, y + c.y, z + c.z], { seg: 6, rows: 5 });
}
/** A paper flower tree (hoa giấy) with pink flowers and green leaves, in a pot. */
export function paperflower(b, x, y, z, s = 1, [low, high] = ['#c01f63', '#ff78ad']) {
  b.at(x, y, z, rr(-0.4, 0.4), s, () => {
    pot(b, 0.46, 0.5, '#b8452f', '#d9694a');
    b.tube([[0, 0.4, 0], [-0.1, 0.9, 0.03], [0.06, 1.4, 0], [0, 1.9, 0]], (t) => 0.11 - 0.06 * t, '#8a6a4a', { n: 14 });
    for (const [X, Y, Z, r] of [[0, 2.35, 0, 0.52], [0.55, 1.95, 0.15, 0.42], [-0.56, 2.0, 0.1, 0.44], [0.05, 1.85, 0.52, 0.42], [0.66, 1.45, 0.2, 0.3], [-0.68, 1.42, 0.14, 0.32], [0, 1.9, -0.5, 0.42]]) { leaves(b, X, Y - 0.05, Z, r * 0.92, { n: 60, size: 0.2, low: '#2f6a3a', high: '#79ad4a' }); leaves(b, X, Y + 0.04, Z, r, { n: 120, size: 0.17, low, high }); }
  });
}
/** A pot with a blue pattern. */
export const pot = (b, r = 0.34, h = 0.42, color = '#f3efe4', band = '#3f78b5') => {
  b.lathe([[0.02, 0], [r * 0.62, 0], [r * 0.95, h * 0.5], [r * 0.9, h * 0.86], [r * 1.05, h * 0.92], [r * 1.05, h], [r * 0.85, h], [0.02, h * 0.92]], (x, y, z) => (Math.abs(y - h * 0.5) < h * 0.13 && Math.sin(Math.atan2(z, x) * 12) > -0.2 ? band : color), [0, 0, 0], { seg: 48 });
  b.cyl(r * 0.84, r * 0.84, 0.02, '#6f4a31', [0, h * 0.95, 0], { seg: 18 });
};
/** A mai tree with yellow flowers and some young leaves. gifts: the number of red envelopes on it. */
export function mai(b, x, y, z, s = 1, { inPot = true, gifts = 0, flowers = 130 } = {}) {
  b.at(x, y, z, rr(-0.4, 0.4), s, () => {
    const base = inPot ? 0.5 : 0, bark = '#7a5238';
    if (inPot) pot(b, 0.5, 0.52);
    b.tube([[0, base - 0.1, 0], [0.13, base + 0.45, 0.04], [-0.1, base + 0.95, 0], [0.04, base + 1.5, 0.03], [0, base + 2.1, 0]], (t) => 0.135 - 0.09 * t, bark, { n: 18 });
    const heads = [[0, 2.3, 0, 0.56], [0.62, 1.75, 0.18, 0.46], [-0.64, 1.82, 0.12, 0.48], [0.1, 1.72, 0.6, 0.44], [0.82, 1.2, -0.08, 0.36], [-0.84, 1.25, 0.0, 0.38], [0.36, 1.18, 0.62, 0.34], [-0.42, 1.16, 0.56, 0.34], [0, 1.7, -0.55, 0.44]];
    for (const [X, Y, Z, r] of heads) {
      b.tube([[0, base + Y * 0.55, 0], [X * 0.55, base + Y * 0.72, Z * 0.55], [X, base + Y - r * 0.4, Z]], (t) => 0.06 - 0.035 * t, bark, { n: 7, seg: 7 });
      leaves(b, X, base + Y, Z, r, { n: 90, size: 0.2, low: '#d38a12', high: '#ffd535', squash: 0.86 });
      for (let k = 0; k < 7; k++) { const a = rr(0, 6.28), q = rr(-0.4, 1.2); b.ball(0.05, '#a9cf4d', [X + Math.cos(a) * r * Math.cos(q) * 1.02, base + Y + Math.sin(q) * r * 0.9, Z + Math.sin(a) * r * Math.cos(q) * 1.02], { s: [0.8, 1.6, 0.8], seg: 6, rows: 5 }); }
    }
    for (let k = 0; k < flowers; k++) {
      const [X, Y, Z, r] = pickOf(heads), a = rr(0, 6.28), q = Math.asin(rr(-0.35, 1)), n = [Math.cos(a) * Math.cos(q), Math.sin(q), Math.sin(a) * Math.cos(q)];
      maiFlower(b, [X + n[0] * r * 1.03, base + Y + n[1] * r * 0.9, Z + n[2] * r * 1.03], n, rr(0.085, 0.115), pickOf(MAI));
    }
    for (let k = 0; k < gifts; k++) { const a = -0.9 + (k * 1.8) / Math.max(1, gifts - 1), Y = base + 1.02 + (k % 3) * 0.42, R = 0.98 - (k % 3) * 0.12; b.cyl(0.008, 0.008, 0.24, GOLD, [Math.sin(a) * R, Y + 0.2, Math.cos(a) * R * 0.95], { seg: 4 }); envelope(b, Math.sin(a) * R, Y, Math.cos(a) * R * 0.95, a, 0.95); }
  });
}
/** A red envelope with a gold mark (lì xì). */
export const envelope = (b, x, y, z, ry = 0, s = 1) => b.at(x, y, z, ry, s, () => { b.box(0.17, 0.25, 0.025, RED, [0, 0, 0], { round: 0.012, vary: 0 }); b.box(0.17, 0.06, 0.03, DEEP, [0, 0.095, 0.002], { round: 0.01, vary: 0 }); b.slab(diamond(0.052), 0.012, GOLD, { p: [0, -0.02, 0.012], bevel: 0.004, vary: 0 }); });
/** A red paper with gold marks, one under the other (câu đối). */
export const paper = (b, x, y, z, s = 1) => b.at(x, y, z, 0, s, () => { b.box(0.36, 1.7, 0.04, DEEP, [0, 0, 0], { round: 0.015, vary: 0 }); for (let k = 0; k < 4; k++) b.slab(diamond(0.1), 0.015, GOLD, { p: [0, 0.6 - k * 0.4, 0.02], bevel: 0.005, vary: 0 }); });
/** A basket of marigolds (vạn thọ). */
export function marigold(b, x, y, z, s = 1, colors = ['#ff9a1f', '#ffab2e']) {
  b.at(x, y, z, rr(0, 6), s, () => {
    b.lathe([[0.02, 0], [0.24, 0], [0.32, 0.3], [0.28, 0.32], [0.02, 0.28]], (px, py) => C('#c98f55').multiplyScalar(0.92 + 0.14 * Math.sin(py * 70)), [0, 0, 0], { seg: 20 });
    leaves(b, 0, 0.45, 0, 0.32, { n: 60, size: 0.16, low: '#2f6a3a', high: '#79ad4a' });
    for (let k = 0; k < 11; k++) { const a = k * 2.4, r = 0.31 * Math.sqrt(k / 11), Y = 0.74 - r * 0.55 + rr(-0.03, 0.03), c = C(pickOf(colors)); b.ball(0.135, (px, py, pz) => c.clone().multiplyScalar(0.9 + 0.2 * Math.sin(Math.atan2(pz, px) * 9 + py * 70)), [Math.cos(a) * r, Y, Math.sin(a) * r], { s: [1, 0.78, 1], seg: 16, rows: 10 }); }
  });
}
/** A round chrysanthemum in a basket (cúc mâm xôi). */
export function mum(b, x, y, z, s = 1, [low, high] = ['#d79a12', '#ffe24a']) {
  b.at(x, y, z, 0, s, () => {
    b.lathe([[0.02, 0], [0.26, 0], [0.36, 0.34], [0.3, 0.36], [0.02, 0.3]], (px, py) => C('#b97a45').multiplyScalar(0.92 + 0.14 * Math.sin(py * 70)), [0, 0, 0], { seg: 20 });
    leaves(b, 0, 0.42, 0, 0.42, { n: 50, size: 0.16, low: '#2f6a3a', high: '#6fa646', squash: 0.5 });
    b.ball(0.47, C(low), [0, 0.62, 0], { s: [1, 0.82, 1], seg: 24, rows: 16 });
    for (let i = 0; i < 190; i++) { const t = Math.acos(1 - 1.35 * ((i + 0.5) / 190)), f = i * 2.39996, n = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; b.ball(0.056, C(low).lerp(C(high), clamp(0.45 + n[1] * 0.4 + rr(-0.15, 0.2))), [n[0] * 0.49, 0.62 + n[1] * 0.4, n[2] * 0.49], { seg: 6, rows: 5 }); }
  });
}
/** A small tree with orange fruit (tắc). */
export function kumquat(b, x, y, z, s = 1) {
  b.at(x, y, z, rr(0, 6), s, () => {
    pot(b, 0.36, 0.4, '#b8452f', '#f0b93c'); b.cyl(0.05, 0.06, 0.5, '#7a5a3a', [0, 0.6, 0], { seg: 8 });
    for (const [Y, r] of [[0.95, 0.5], [1.32, 0.42], [1.66, 0.3], [1.92, 0.18]]) leaves(b, 0, Y, 0, r, { n: 80, size: 0.17, low: '#25603a', high: '#6fae4b' });
    for (let k = 0; k < 44; k++) { const t = k / 44, a = k * 2.4, r = mix(0.52, 0.16, t); b.ball(0.072, pickOf(['#ff8a1a', '#ffa02c']), [Math.cos(a) * r, 0.82 + t * 1.1, Math.sin(a) * r], { seg: 9, rows: 7 }); }
  });
}
/** Watermelons with a red paper and a gold mark. */
export function melons(b, x, y, z, s = 1) {
  const one = (X, Y, Z, ry) => b.at(X, Y, Z, ry, 1, () => { b.ball(0.33, (px, py, pz) => (Math.sin(Math.atan2(px, py) * 9 + Math.sin(pz * 26) * 0.35) > 0.25 ? '#1f5f36' : '#58a04a'), [0, 0, 0], { s: [1, 0.96, 1.14], seg: 48, rows: 30, vary: 0 }); b.slab(diamond(0.17), 0.012, RED, { p: [0, 0.03, 0.37], r: [-0.08, 0, 0], bevel: 0.004, vary: 0 }); b.slab(diamond(0.07), 0.012, GOLD, { p: [0, 0.03, 0.385], r: [-0.08, 0, 0], bevel: 0.004, vary: 0 }); });
  b.at(x, y, z, 0, s, () => { b.box(1.35, 0.1, 0.8, '#a8744a', [0, 0.05, 0], { round: 0.03 }); one(-0.34, 0.41, 0.04, -0.12); one(0.34, 0.41, 0.04, 0.16); one(0, 0.94, 0.02, 0.03); });
}

// ---- Lanterns, flags, and the gate ----

const LANTERNS = [RED, '#f5a623', '#e8477a', RED, '#3f9d8c', '#f5bf3c'];
/** A round lantern. The paper gives light at night. */
export function lantern(b, l, x, y, z, s = 1, color = RED) {
  both(b, l, x, y, z, 0, s, () => {
    l.lathe([[0.09, -0.24], [0.22, -0.17], [0.29, 0], [0.22, 0.17], [0.09, 0.24]], (px, py, pz) => C(color).multiplyScalar(Math.abs(Math.sin(Math.atan2(pz, px) * 5)) < 0.16 ? 0.72 : 1), [0, 0, 0], { seg: 40, vary: 0 });
    for (const q of [-1, 1]) b.cyl(0.1, 0.1, 0.06, GOLD, [0, q * 0.25, 0], { seg: 14 });
    b.cyl(0.012, 0.012, 0.18, GOLD, [0, 0.36, 0], { seg: 5 }); b.cone(0.06, 0.3, GOLD, [0, -0.42, 0], { seg: 9, r: [PI, 0, 0] });
  });
}
/** Lanterns on a line between two points. flags: small flags of many colors between them. */
export function line(b, l, from, to, n, { sag = 0.5, s = 0.8, flags = false } = {}) {
  const at = (t) => [mix(from[0], to[0], t), mix(from[1], to[1], t) - Math.sin(PI * t) * sag, mix(from[2], to[2], t)];
  b.tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.018, '#8a4b32', { n: 16, seg: 5 });
  const way = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  for (let k = 0; k < n; k++) { const [x, y, z] = at((k + 0.5) / n); if (flags) b.at(x, y, z, way, s, () => b.slab(shape([[-0.17, 0], [0.17, 0], [0, -0.36]]), 0.012, [RED, GOLD, '#3f9d8c', '#e8477a', '#4f86c6'][k % 5], { bevel: 0.003, vary: 0 })); else lantern(b, l, x, y - 0.44 * s, z, s, LANTERNS[k % LANTERNS.length]); }
}
export const pole = (b, x, y, z, h = 3) => { b.cyl(0.07, 0.08, h, RED, [x, y + h / 2, z], { seg: 12 }); b.ball(0.13, GOLD, [x, y + h + 0.05, z], { seg: 14, rows: 10 }); b.cyl(0.17, 0.2, 0.18, '#d8ccb6', [x, y + 0.08, z], { seg: 16 }); b.ring(0.085, 0.03, GOLD, [x, y + h * 0.72, z], { r: [FLAT, 0, 0], seg: 18 }); };
/** The gate of the flower street: two red posts and an arch of flowers. wide: from post to post. */
export function gate(b, l, x, y, z, ry, s = 1, wide = 4.4) {
  both(b, l, x, y, z, ry, s, () => {
    const R = wide / 2, h = 2.7;
    for (const q of [-1, 1]) {
      b.box(0.62, 0.3, 0.62, '#d8ccb6', [q * R, 0.15, 0], { round: 0.05 }); b.cyl(0.19, 0.21, h, RED, [q * R, h / 2 + 0.2, 0], { seg: 18 });
      paper(b, q * R, 1.55, 0.22);
      marigold(b, q * R, 0.02, 0.62, 1.0);
    }
    const arc = (t) => [Math.cos(PI * (1 - t)) * (R + 0.12), h + Math.sin(PI * t) * 1.05, 0];
    b.tube(Array.from({ length: 9 }, (_, k) => arc(k / 8)), 0.1, DEEP, { n: 30, seg: 10 });
    for (let k = 0; k <= 12; k++) { const [X, Y, Z] = arc(k / 12); leaves(b, X, Y, Z, 0.3, k % 2 ? { n: 44, size: 0.17, low: '#d38a12', high: '#ffd535' } : { n: 44, size: 0.17, low: '#b52a4d', high: '#ff7f9f' }); if (k % 2) maiFlower(b, [X, Y + 0.02, 0.3], [0, 0.15, 1], 0.2, MAI[0]); }
    maiFlower(b, [0, h + 1.22, 0.36], [0, 0.1, 1], 0.46, MAI[0]);
    lantern(b, l, -0.95, h + 0.12, 0.05, 1.0, RED); lantern(b, l, 0.95, h + 0.12, 0.05, 1.0, RED);
  });
}
/** The Tết pole (cây nêu): a tall bamboo with leaves at the end, red ribbons, and a lantern. */
export function neu(b, l, x, y, z, h = 7.5) {
  both(b, l, x, y, z, 0, 1, () => {
    const P = (t) => [0.9 * t ** 4, h * t - 0.5 * t ** 6, 0.25 * t ** 3];
    b.tube([0, 0.25, 0.5, 0.7, 0.85, 1].map(P), (t) => 0.085 * (1.1 - 0.75 * t) + (Math.floor(t * 34) % 4 === 0 ? 0.014 : 0), '#a9b552', { n: 34, seg: 8 });
    for (let k = 0; k < 34; k++) { const p = P(rr(0.82, 1.02)), d = rr(0, 6.28), L = rr(0.4, 0.75); b.sheet(2, 1, (u, v) => [p[0] + Math.cos(d) * L * u + Math.sin(d) * (v - 0.5) * 0.14 * Math.sin(PI * clamp(u * 0.8 + 0.15)), p[1] - 0.45 * L * u * u, p[2] + Math.sin(d) * L * u - Math.cos(d) * (v - 0.5) * 0.14], () => C(pickOf(['#7fae48', '#9cc257', '#5f9444'])), { up: true }); }
    for (const [t, q, c] of [[0.8, 1, RED], [0.74, -1, GOLD], [0.68, 1, '#e8477a']]) { const p = P(t); b.sheet(12, 1, (u, v) => [p[0] + q * u * 1.25, p[1] - 0.1 - u * 0.5 + 0.1 * Math.sin(u * 9) - v * 0.2, p[2] + 0.12 * Math.sin(u * 8)], () => C(c)); }
    const e = P(0.97); b.cyl(0.01, 0.01, 0.8, '#8a4b32', [e[0], e[1] - 0.4, e[2]], { seg: 4 }); lantern(b, l, e[0], e[1] - 1.1, e[2], 1.15, RED);
    for (let k = 0; k < 8; k++) { const a = k * 0.785; b.geo(new T.DodecahedronGeometry(0.16, 0), '#d5cfc0', { p: [Math.cos(a) * 0.3, 0.06, Math.sin(a) * 0.3], keepNormals: false }); }
  });
}

// ---- People and animals ----

/** A child in an áo dài. turban: a ring of cloth on the head (khăn đóng). */
export function guest(b, x, y, z, ry, { top = RED, turban = null, low = '#fffaf0', s = 1, ...more } = {}) {
  K.kid(b, x, y, z, ry, { top, low, s, ...more });
  b.at(x, y, z, ry, s, () => {
    b.lathe([[0.1, 1.0], [0.145, 0.98], [0.21, 0.86], [0.245, 0.62], [0.27, 0.42], [0.31, 0.2], [0.285, 0.2], [0.235, 0.44]], (px, py, pz) => (Math.sin(Math.atan2(pz, px) * 6) > 0.82 && Math.sin(py * 26) > 0.55 ? C(GOLD) : C(top)), [0, 0, 0], { seg: 60, vary: 0 });
    b.ring(0.1, 0.035, C(top).multiplyScalar(0.92), [0, 1.0, 0], { r: [FLAT, 0, 0], seg: 20 });
    if (turban) for (let k = 0; k < 3; k++) b.ring(0.37 - k * 0.012, 0.055, C(turban).multiplyScalar(1 - k * 0.07), [0, 1.5 + k * 0.075, -0.02], { r: [FLAT - 0.16, 0, 0], seg: 36 });
  });
}
/** Ông Địa of the lion dance: a round mask with a large smile, and a fan. */
export function ongDia(b, x, y, z, ry, s = 1) {
  K.kid(b, x, y, z, ry, { top: '#f2b035', low: '#c0392b', s, arms: [2.2, 1.1], front: [0.3, 0.5] });
  b.at(x, y, z, ry, s, () => {
    b.ball(0.3, '#f2b035', [0, 0.68, 0.06], { s: [1, 1, 0.95], seg: 26, rows: 18 }); b.ring(0.285, 0.035, RED, [0, 0.62, 0.06], { r: [FLAT, 0, 0], seg: 30 });
    b.at(0, 1.4, 0, 0, 1, () => {
      const at = egg(0.5, 0.47, 0.46, 0); b.ball(1, '#f9c3ae', [0, 0, 0], { s: [0.5, 0.47, 0.46], seg: 40, rows: 28, vary: 0 });
      for (const q of [-1, 1]) { b.tube([-1, -0.5, 0, 0.5, 1].map((k) => at(q * 0.18 + k * 0.08, 0.08 + 0.05 * (1 - k * k), 0.01)), 0.02, INK, { n: 8, seg: 7 }); b.ball(0.105, '#ee7f70', at(q * 0.29, -0.09), { s: [1, 0.8, 0.35], r: [0, q * 0.6, 0], seg: 16, rows: 10 }); b.ball(0.12, '#f9c3ae', [q * 0.49, 0, 0], { s: [0.5, 1.1, 0.7], seg: 14, rows: 10 }); }
      b.ball(0.055, '#f2ab95', at(0, -0.03, 0.02), { seg: 12, rows: 9 }); mouth(b, 'happy', at(0, -0.13, 0.012), 1.5);
      b.ball(0.13, '#2d2320', [0, 0.47, -0.04], { s: [1, 0.7, 1], seg: 16, rows: 10 }); b.ball(0.1, '#2d2320', [0, 0.6, -0.04], { seg: 14, rows: 10 }); b.ring(0.075, 0.03, RED, [0, 0.52, -0.04], { r: [FLAT, 0, 0], seg: 18 });
    });
    // The fan is in the hand that is up.
    b.at(-0.56, 1.2, 0.18, 0.2, 1, () => { b.slab((() => { const q = new T.Shape(); q.moveTo(0, 0); q.absarc(0, 0, 0.46, 0.5, PI - 0.5, false); q.lineTo(0, 0); return q; })(), 0.02, (px, py) => (Math.hypot(px, py) > 0.37 ? C(RED) : C(Math.sin(Math.atan2(py, px) * 26) > 0 ? '#f7e2b0' : '#eacb86')), { bevel: 0.004, curve: 30, vary: 0 }); }, 0, 0.35);
  });
}
/** A child that plays the large drum of the lion dance. */
export function drummer(b, x, y, z, ry, s = 1, top = RED) {
  b.at(x, y, z, ry, s, () => {
    b.lathe([[0.02, 0.42], [0.46, 0.42], [0.58, 0.66], [0.6, 0.82], [0.56, 1.0], [0.48, 1.16], [0.02, 1.16]], (px, py) => (py > 1.12 ? '#f7e8c8' : py > 1.03 || py < 0.52 ? GOLD : RED), [0, 0, 0.72], { seg: 34, vary: 0 });
    b.cyl(0.46, 0.46, 0.03, '#f7e8c8', [0, 1.165, 0.72], { seg: 30 }); for (let k = 0; k < 4; k++) { const a = 0.78 + k * FLAT; b.tube([[Math.cos(a) * 0.35, 0.55, 0.72 + Math.sin(a) * 0.35], [Math.cos(a) * 0.55, 0, 0.72 + Math.sin(a) * 0.55]], 0.045, '#8a5a3a', { n: 4, seg: 8 }); }
    K.kid(b, 0, 0.16, 0, 0, { top, low: '#f2b035', arms: [0.95, 1.5], front: [0.8, 0.5], mood: 'open' }); b.box(0.7, 0.16, 0.5, '#a8744a', [0, 0.08, 0], { round: 0.04 });
    b.ring(0.375, 0.05, RED, [0, 1.66, -0.02], { r: [FLAT - 0.16, 0, 0], seg: 34 });
    for (const [q, a, p] of [[-1, 0.5, [-0.5, 0.95, 0.36]], [1, 1.1, [0.58, 1.12, 0.26]]]) b.tube([p, [p[0] - q * 0.18, p[1] + 0.2 * a, p[2] + 0.3]], 0.028, '#e9d2a0', { n: 3, seg: 8 });
  });
}
/** The goat of the year: cream wool, curled horns, a small beard, and a mai flower at the ear. */
export function goat(b, x, y, z, ry, s = 1, { turn = 0, jump = 0 } = {}) {
  const wool = '#fbf1de', skin = '#f3d9bb', horn = '#c79a5e';
  b.at(x, y + jump, z, ry, s, () => {
    b.ball(0.33, wool, [0, 0.58, -0.08], { s: [0.95, 0.9, 1.3], seg: 30, rows: 22, vary: 0 });
    for (let k = 0; k < 74; k++) { const t = Math.acos(1 - 1.7 * ((k + 0.5) / 74)), f = k * 2.39996; b.ball(0.088, C(wool).multiplyScalar(rr(0.96, 1.02)), [Math.sin(t) * Math.cos(f) * 0.31, 0.6 + Math.cos(t) * 0.28, -0.08 + Math.sin(t) * Math.sin(f) * 0.42], { seg: 10, rows: 8, vary: 0 }); }
    for (const q of [-1, 1]) for (const w of [0.16, -0.34]) { const up = jump && w > 0 ? 0.16 : 0; b.tube([[q * 0.17, 0.46, w], [q * 0.17, 0.26 + up * 0.5, w + up], [q * 0.17, 0.08 + up, w + up * 0.7]], 0.068, skin, { n: 7, seg: 12 }); b.ball(0.076, '#6b4a3a', [q * 0.17, 0.05 + up, w + up * 0.7 + 0.01], { s: [1, 0.75, 1.1], seg: 14, rows: 9 }); }
    b.ball(0.085, wool, [0, 0.74, -0.52], { s: [0.8, 1.2, 0.8], seg: 12, rows: 9 }); b.tube([[0, 0.66, 0.18], [0, 0.86, 0.3]], 0.15, wool, { n: 5, seg: 16 });
    b.ring(0.17, 0.034, RED, [0, 0.8, 0.27], { r: [FLAT - 0.5, 0, 0], seg: 30 }); b.ball(0.055, GOLD, [0, 0.7, 0.43], { seg: 14, rows: 10 });
    b.at(0, 1.08, 0.34, turn, 1.12, () => {
      const at = egg(0.27, 0.26, 0.25, 0); b.ball(1, wool, [0, 0, 0], { s: [0.27, 0.26, 0.25], seg: 36, rows: 26, vary: 0 });
      look(b, 'happy', at, { gap: 0.125, y: 0.04, size: 0.05, cheekX: 1.55, cheekY: -0.1 });
      const [, my, mz] = at(0, -0.1); b.ball(0.12, skin, [0, my, mz - 0.01], { s: [1.12, 0.82, 0.75], seg: 22, rows: 16, vary: 0 }); b.ball(0.036, '#a5604f', [0, my + 0.05, mz + 0.078], { s: [1.4, 0.8, 0.6], seg: 12, rows: 9 }); mouth(b, 'happy', [0, my - 0.015, mz + 0.085], 0.5);
      b.cone(0.06, 0.2, wool, [0, my - 0.17, mz + 0.0], { r: [PI, 0, 0], seg: 12 });
      for (let k = 0; k < 6; k++) b.ball(0.09, wool, [Math.cos(k * 1.05) * 0.1, 0.24, Math.sin(k * 1.05) * 0.09], { seg: 10, rows: 8, vary: 0 });
      for (const q of [-1, 1]) { b.ball(0.09, wool, [q * 0.32, 0.0, -0.03], { s: [1.5, 0.62, 0.6], r: [0, 0, -q * 0.3], seg: 16, rows: 10, vary: 0 }); b.tube(Array.from({ length: 10 }, (_, k) => { const a = 0.3 + k * 0.46, r = 0.145 - k * 0.006; return [q * (0.17 + k * 0.012), 0.2 + Math.sin(a) * r, -0.13 - Math.cos(a) * r * 0.9 + 0.1]; }), (t) => 0.058 * (1.1 - 0.75 * t), (px, py, pz) => C(horn).multiplyScalar(0.92 + 0.12 * Math.sin((py + pz) * 60)), { n: 26, seg: 12 }); }
      maiFlower(b, [0.2, 0.25, 0.13], [0.5, 0.5, 0.8], 0.1, MAI[0]);
    }, -0.12);
  });
}
/**
 * The lion (lân). Two children are in it: we see their legs. up: how high the head is. It looks to +z.
 * bend: how much the body goes to a side.
 */
export function lion(b, x, y, z, ry, s = 1, { up = 0, turn = 0, bend = 0.25, step = 0.2, fur = CREAM, main = RED } = {}) {
  b.at(x, y, z, ry, s, () => {
    // The back goes from the head to the tail. t: 0 at the head, 1 at the tail.
    const spine = (t) => [bend * Math.sin(t * PI * 1.1) * 1.4, 1.42 + up * (1 - t) * 0.7 - 0.2 * t + 0.1 * Math.sin(t * PI * 2.2), 0.75 - t * 3.1];
    const half = (t) => 0.62 + 0.14 * Math.sin(PI * clamp(t * 1.1)) - 0.18 * smooth(0.8, 1, t);
    // The cloth: gold scales on red, and a border of fur.
    b.sheet(64, 40, (t, q) => { const a = (q - 0.5) * 2.55, [cx, cy, cz] = spine(t), w = half(t), hang = Math.abs(q - 0.5) * 2; return [cx + Math.sin(a) * w * (1 + 0.05 * Math.sin(t * 40) * hang), cy - (1 - Math.cos(a)) * w * 0.86 - Math.max(0, hang - 0.72) * 0.75, cz]; }, (t, q) => {
      const hang = Math.abs(q - 0.5) * 2; if (hang > 0.9) return C(fur); if (hang > 0.82) return C(GOLD);
      const col = t * 17, row = q * 13 + (Math.floor(col) % 2) * 0.5, d = Math.hypot((col % 1) - 0.1, ((row % 1) - 0.5) * 1.1);
      return Math.abs(d - 0.62) < 0.13 ? C(GOLD) : C(main).multiplyScalar(0.94 + 0.12 * Math.sin(t * 17 * PI) ** 2);
    }, { flip: true });
    // Fur on the back and at the borders.
    for (let k = 0; k <= 26; k++) { const [cx, cy, cz] = spine(k / 26); b.ball(0.1, fur, [cx, cy + 0.05, cz], { s: [0.9, 1.25, 1], seg: 12, rows: 8, vary: 0.02 }); }
    for (const q of [-1, 1]) for (let k = 0; k <= 30; k++) { const t = k / 30, [cx, cy, cz] = spine(t), w = half(t); b.ball(0.085, fur, [cx + q * Math.sin(1.275) * w * 1.02, cy - (1 - Math.cos(1.275)) * w * 0.86 - 0.25, cz], { s: [0.7, 1.35, 1], seg: 10, rows: 7, vary: 0.02 }); }
    const [ex, ey, ez] = spine(1); b.tube([[ex, ey - 0.12, ez], [ex, ey + 0.2, ez - 0.3], [ex + 0.1, ey + 0.5, ez - 0.35]], (t) => 0.1 + 0.1 * t, main, { n: 10, seg: 14 }); b.ball(0.24, fur, [ex + 0.12, ey + 0.64, ez - 0.34], { s: [1, 1.25, 1], seg: 20, rows: 14 });
    // The legs of the two children, with bands of fur.
    const leg = (X, Z, f, lift = 0) => { b.tube([[X, 0.95, Z], [X, 0.5, Z + f * 0.6 + lift * 0.3], [X, 0.14 + lift, Z + f]], 0.135, (px, py) => (Math.sin(py * 15) > 0.45 ? C(fur) : C('#f2b035')), { n: 14, seg: 16, vary: 0 }); b.ball(0.17, main, [X, 0.1 + lift, Z + f + 0.06], { s: [0.9, 0.62, 1.35], seg: 18, rows: 12 }); };
    leg(-0.24, 0.55, step, up ? 0.12 : 0); leg(0.24, 0.55, -step); const mid = spine(0.82); leg(mid[0] - 0.24, -1.75, -step); leg(mid[0] + 0.24, -1.75, step);
    // The head.
    b.at(0, 1.62 + up, 1.12, turn, 1, () => {
      const at = egg(0.78, 0.66, 0.7, 0);
      b.ball(1, (px, py, pz) => (py > 0.45 ? C('#e8453a') : C(main)), [0, 0, 0], { s: [0.78, 0.66, 0.7], seg: 56, rows: 40, vary: 0 });
      // The mouth is open. The lower part has a beard.
      b.ball(0.5, '#7a1f1c', [0, -0.3, 0.34], { s: [1.12, 0.5, 0.86], seg: 34, rows: 20, vary: 0 }); b.ball(0.2, '#f07f7a', [0, -0.46, 0.62], { s: [1.15, 0.4, 1.1], seg: 20, rows: 12 });
      const lip = (Y, r, c, Z) => b.tube(Array.from({ length: 13 }, (_, k) => { const a = -1.35 + (k * 2.7) / 12; return [Math.sin(a) * 0.62, Y + 0.1 * Math.cos(a * 1.1), Z + Math.cos(a) * 0.5]; }), r, c, { n: 34, seg: 12 });
      lip(-0.22, 0.1, fur, 0.28); lip(-0.6, 0.095, main, 0.16); lip(-0.7, 0.085, fur, 0.13);
      for (let k = 0; k < 5; k++) b.box(0.12, 0.12, 0.06, '#ffffff', [-0.28 + k * 0.14, -0.29, 0.76 - Math.abs(k - 2) * 0.03], { round: 0.02, vary: 0 });
      for (let k = 0; k < 9; k++) { const a = -0.8 + k * 0.2; b.tube([[Math.sin(a) * 0.5, -0.72, 0.16 + Math.cos(a) * 0.5], [Math.sin(a) * 0.54, -0.92, 0.2 + Math.cos(a) * 0.52], [Math.sin(a) * 0.5, -1.06 - (k % 2) * 0.06, 0.16 + Math.cos(a) * 0.5]], (t) => 0.07 * (1.1 - t), fur, { n: 7, seg: 9 }); }
      // Nose, cheeks, and large eyes with lids.
      b.ball(0.19, '#3f9d8c', [0, 0.0, 0.72], { s: [1.25, 0.8, 0.8], seg: 24, rows: 16 }); for (const q of [-1, 1]) b.ball(0.05, '#22594f', [q * 0.09, -0.02, 0.86], { seg: 10, rows: 8 });
      for (const q of [-1, 1]) {
        b.ball(0.15, GOLD, at(q * 0.5, -0.08), { s: [1, 1, 0.5], r: [0, q * 0.7, 0], seg: 20, rows: 14 }); b.ball(0.09, '#e8477a', at(q * 0.5, -0.08, 0.06), { s: [1, 1, 0.5], r: [0, q * 0.7, 0], seg: 16, rows: 10 });
        const [px, py, pz] = at(q * 0.29, 0.24); b.ball(0.235, GOLD, [px, py, pz - 0.02], { s: [1, 1, 0.6], r: [0, q * 0.4, 0], seg: 28, rows: 18 }); b.ball(0.195, '#ffffff', [px, py, pz + 0.05], { s: [1, 1, 0.75], seg: 26, rows: 18, vary: 0 }); b.ball(0.105, INK, [px - q * 0.025, py - 0.005, pz + 0.165], { s: [0.95, 1.15, 0.55], seg: 20, rows: 14, vary: 0 }); b.ball(0.034, '#ffffff', [px + 0.015, py + 0.05, pz + 0.22], { seg: 10, rows: 8 });
        b.tube(Array.from({ length: 7 }, (_, k) => { const a = 0.25 + (k * (PI - 0.5)) / 6; return [px + Math.cos(a) * 0.25, py + Math.sin(a) * 0.25, pz + 0.07]; }), 0.07, fur, { n: 18, seg: 10 });
        b.at(q * 0.7, 0.4, -0.05, q * 0.35, 1, () => { b.ball(0.2, main, [0, 0, 0], { s: [1.15, 0.8, 0.4], r: [0, 0, q * 0.55], seg: 22, rows: 14 }); b.ball(0.12, GOLD, [0, 0, 0.055], { s: [1.15, 0.8, 0.4], r: [0, 0, q * 0.55], seg: 18, rows: 12 }); b.ball(0.09, fur, [q * 0.22, 0.13, 0], { seg: 12, rows: 9 }); });
      }
      // A small mirror and a horn on the forehead, and three balls that shake.
      b.ball(0.12, GOLD, at(0, 0.44), { s: [1, 1, 0.4], r: [-0.7, 0, 0], seg: 20, rows: 14 }); b.ball(0.08, '#dff3f7', at(0, 0.45, 0.04), { s: [1, 1, 0.4], r: [-0.7, 0, 0], seg: 18, rows: 12 });
      b.tube([[0, 0.6, 0.05], [0, 0.82, 0.02], [0, 0.98, -0.1]], (t) => 0.115 * (1.15 - t), '#3f9d8c', { n: 12, seg: 14 });
      for (const q of [-1, 1]) { b.tube([[q * 0.22, 0.6, 0.12], [q * 0.3, 0.86, 0.2]], 0.014, GOLD, { n: 4, seg: 6 }); b.ball(0.085, q < 0 ? '#e8477a' : '#f5a623', [q * 0.3, 0.92, 0.21], { seg: 14, rows: 10 }); }
      for (let k = 0; k < 17; k++) { const a = -1.75 + (k * 3.5) / 16; b.ball(0.15, fur, [Math.sin(a) * 0.8, Math.cos(a) * 0.68 - 0.02, -0.28], { s: [1, 1.1, 1.2], seg: 14, rows: 10, vary: 0.02 }); }
    }, -0.12);
  });
}

// ---- The last evening of the year ----

/** A bánh tét: a long rice cake in banana leaves, with strings. */
export const cake = (b, x, y, z, rx = 0, rz = 0, s = 1) => b.at(x, y, z, 0, s, () => { b.cyl(0.105, 0.105, 0.62, (px, py, pz) => C('#5d8a42').multiplyScalar(0.92 + 0.1 * Math.sin(Math.atan2(pz, px) * 9)), [0, 0, 0], { seg: 24 }); for (const q of [-1, 1]) b.ball(0.105, '#6c9a4c', [0, q * 0.31, 0], { s: [1, 0.35, 1], seg: 18, rows: 10 }); for (let k = 0; k < 6; k++) b.ring(0.108, 0.011, '#e2c98f', [0, -0.25 + k * 0.1, 0], { r: [FLAT, 0, 0], seg: 20 }); }, rx, rz);
/** A rack with pairs of bánh tét. */
export function rack(b, x, y, z, ry, s = 1) {
  b.at(x, y, z, ry, s, () => {
    for (const q of [-1, 1]) { b.tube([[q * 0.95, 0, 0.28], [q * 0.95, 1.55, 0]], 0.045, '#a9b552', { n: 4, seg: 8 }); b.tube([[q * 0.95, 0, -0.28], [q * 0.95, 1.55, 0]], 0.045, '#a9b552', { n: 4, seg: 8 }); }
    b.cyl(0.05, 0.05, 2.2, '#b9c25c', [0, 1.55, 0], { seg: 10, r: [0, 0, FLAT] });
    for (let k = 0; k < 4; k++) { const X = -0.66 + k * 0.44; for (const q of [-1, 1]) { b.tube([[X, 1.6, 0], [X + q * 0.09, 1.32, 0.05]], 0.012, '#e2c98f', { n: 3, seg: 5 }); cake(b, X + q * 0.115, 1.02, 0.05, 0, q * 0.06); } }
  });
}
/** The large pot on three stones, with a fire. */
export function kettle(b, l, x, y, z, s = 1) {
  both(b, l, x, y, z, 0, s, () => {
    for (let k = 0; k < 3; k++) { const a = 0.6 + k * 2.094; b.geo(new T.DodecahedronGeometry(0.27, 1), '#8d877c', { p: [Math.cos(a) * 0.62, 0.17, Math.sin(a) * 0.62], s: [1, 0.95, 1] }); }
    for (let k = 0; k < 7; k++) { const a = k * 0.9; b.tube([[Math.cos(a) * 0.85, 0.07, Math.sin(a) * 0.85], [Math.cos(a) * 0.1, 0.13, Math.sin(a) * 0.1]], 0.07, pickOf(['#7a4d31', '#8a5a3a']), { n: 3, seg: 8 }); }
    for (let k = 0; k < 15; k++) { const a = k * 2.4, r = 0.1 + 0.42 * Math.sqrt(k / 15), h = rr(0.3, 0.52); l.cone(0.11, h, k % 3 ? '#ff8a1f' : '#ffd24a', [Math.cos(a) * r, 0.1 + h / 2, Math.sin(a) * r], { seg: 9 }); }
    // Flames around the pot.
    for (let k = 0; k < 13; k++) { const a = k * 0.4833, h = rr(0.42, 0.72); l.cone(0.125, h, '#ff6410', [Math.cos(a) * 0.73, 0.08 + h / 2, Math.sin(a) * 0.73], { seg: 12 }); l.cone(0.075, h * 0.62, '#ffb020', [Math.cos(a) * 0.8, 0.06 + h * 0.31, Math.sin(a) * 0.8], { seg: 10 }); }
    b.lathe([[0.02, 0.38], [0.6, 0.38], [0.68, 0.48], [0.7, 1.2], [0.75, 1.24], [0.75, 1.3], [0.02, 1.3]], (px, py) => C('#5b5f68').multiplyScalar(0.72 + 0.3 * clamp(py)), [0, 0, 0], { seg: 40 });
    b.lathe([[0.72, 1.3], [0.7, 1.36], [0.4, 1.47], [0.12, 1.5], [0.02, 1.5]], '#767b86', [0, 0, 0], { seg: 40 }); b.ball(0.085, '#3f424a', [0, 1.55, 0], { seg: 14, rows: 10 }); for (const q of [-1, 1]) b.ring(0.13, 0.03, '#3f424a', [q * 0.74, 1.05, 0], { r: [0, FLAT, 0], seg: 18 });
  });
}
/** A mat with red and green lines. */
export const mat = (b, x, y, z, ry, w = 3, d = 2) => b.at(x, y, z, ry, 1, () => b.box(w, 0.04, d, (px, py, pz) => (Math.abs(Math.abs(px) - w / 2 + 0.25) < 0.05 ? C(RED) : Math.abs(Math.abs(px) - w / 2 + 0.42) < 0.05 ? C('#3f8a5a') : C('#ecd9a4').multiplyScalar(Math.sin(pz * 60) > 0 ? 1 : 0.95)), [0, 0.03, 0], { round: 0.01, seg: 24, vary: 0 }));
/** A person that sits on the ground with crossed legs. */
export function sitter(b, x, y, z, ry, { s = 1, low = '#3b4a5a', old = false, ...more } = {}) {
  if (old) K.grandpa(b, x, y - 0.32 * s, z, ry, s); else K.kid(b, x, y - 0.32 * s, z, ry, { low, s, arms: [0.3, 0.3], front: [0.6, 0.6], ...more });
  b.at(x, y, z, ry, s, () => { for (const q of [-1, 1]) b.tube([[q * 0.12, 0.14, 0.02], [q * 0.4, 0.13, 0.2], [q * -0.08, 0.1, 0.4]], 0.1, old ? '#5a4a40' : low, { n: 10, seg: 12 }); });
}
/** A firework: lines of light from one point that bend down. */
export function firework(l, x, y, z, R, color, second = '#fff2c4', n = 46) {
  for (let i = 0; i < n; i++) {
    const t = Math.acos(1 - 2 * ((i + 0.5) / n)), f = i * 2.39996, d = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)], k = rr(0.86, 1.05);
    const P = (q) => [x + d[0] * R * q * k, y + d[1] * R * q * k - 0.22 * R * q * q, z + d[2] * R * q * k];
    l.tube([P(0.3), P(0.65), P(1)], (q) => R * (0.006 + 0.013 * q), (px, py, pz) => C(color).lerp(C(second), clamp(1.15 - Math.hypot(px - x, py - y, pz - z) / R)), { n: 7, seg: 5, vary: 0 });
    l.ball(R * 0.03, second, P(1.03), { seg: 7, rows: 5, vary: 0 });
  }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.28 * Math.sqrt(i / 16); l.ball(R * 0.022, second, [x + Math.cos(a) * R * q, y + Math.sin(a) * R * q, z + 0.1], { seg: 6, rows: 5, vary: 0 }); }
}
/** The line that a rocket leaves behind. */
export const trail = (l, from, to, color = '#ffd98a') => {
  const at = (t) => [mix(from[0], to[0], t ** 1.3), mix(from[1], to[1], t), mix(from[2], to[2], t)];
  l.tube([0.3, 0.55, 0.8, 1].map(at), (t) => 0.004 + 0.045 * t, color, { n: 18, seg: 7, vary: 0 }); l.ball(0.1, '#fff6dc', at(1), { seg: 10, rows: 8, vary: 0 });
  for (let k = 0; k < 34; k++) { const t = rr(0, 0.95), [x, y, z] = at(t), w = 0.3 * (1 - t) + 0.05; l.ball(rr(0.015, 0.04), k % 3 ? color : '#fff6dc', [x + rr(-w, w), y, z], { seg: 6, rows: 5, vary: 0 }); }
};
export { K, H, rnd };
