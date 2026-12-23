// The land of the snow island (Đảo tuyết): the ground, the forest around it, the blocks, the wooden house, the mittens,
// and the round stage of a new friend. The friends and the things are in snow.js. A cell of the island is 1 wide.

import * as T from 'three';
import { C, clamp, smooth, mix, noise, fbm, rr } from './lib.js';
import { SIZE, BLOCK_H, edge } from '../../js/logic/snow.js';

const PI = Math.PI, FLAT = PI / 2;
export const SNOW = '#f6f4fb', SHADE = '#cfd4f2';
const RED = '#d9463a', GOLD = '#f2bd3a', WOOD = '#b9794a', PINE = '#2f6f58', LEAF = '#5c9f6a';

/** Snow that lies on a thing. */
export const cap = (b, x, y, z, r, flat = 0.4, o = {}) => b.ball(r, SNOW, [x, y, z], { s: [1, flat, 1], seg: 20, rows: 12, vary: 0, ...o });

// ---- Blocks ----

/** The distance to the nearest and to the second point of a net of random points, and the number of the nearest one. */
function stones(u, v, n) {
  const i = Math.floor(u * n), j = Math.floor(v * n), h = (a, c, k) => { const q = Math.sin(a * 127.1 + c * 311.7 + k * 74.7) * 43758.5453; return q - Math.floor(q); };
  let one = 9, two = 9, id = 0;
  for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) {
    const d = Math.hypot(a + 0.18 + 0.64 * h(a, c, 1) - u * n, c + 0.18 + 0.64 * h(a, c, 2) - v * n);
    if (d < one) { two = one; one = d; id = h(a, c, 3); } else if (d < two) two = d;
  }
  return { line: two - one, id };
}
/**
 * A cube with three faces that the camera sees. skin(u, v, face) gives { c: the color, up: how far the surface comes out }.
 * u goes along the edge, v goes up (or back, on the top). face: 'top', 'x', or 'z'.
 */
function cube(b, skin, { round = 0.07, H = BLOCK_H, n = 84 } = {}) {
  const half = [0.5, H / 2, 0.5], place = (p, up) => {
    const q = p.map((c, i) => clamp(c, round - half[i], half[i] - round)), d = p.map((c, i) => c - q[i]), l = Math.hypot(...d) || 1;
    return q.map((c, i) => c + (d[i] / l) * (round + up) + (i === 1 ? H / 2 : 0));
  };
  const faces = { top: (u, v) => [v - 0.5, H / 2, u - 0.5], x: (v, u) => [0.5, (v - 0.5) * H, u - 0.5], z: (u, v) => [u - 0.5, (v - 0.5) * H, 0.5] };
  for (const [face, at] of Object.entries(faces)) {
    // The two sides have their height in the other direction of the net, so that all the faces look out.
    const uv = (a, c) => (face === 'x' ? [c, a] : [a, c]);
    b.sheet(n, n, (a, c) => place(at(a, c), skin(...uv(a, c), face).up || 0), (a, c) => skin(...uv(a, c), face).c);
  }
  // The faces that the camera does not see still make a shadow.
  b.box(0.96, H - 0.04, 0.96, '#6b6480', [0, H / 2, 0], { round: 0.05, seg: 2, vary: 0 });
}
const BLOCK_MODELS = {
  // Snow on a block of frozen earth. The snow hangs over the edge.
  snow: (b) => cube(b, (u, v, face) => {
    if (face === 'top') return { c: C(SNOW).lerp(C('#dfe0f7'), smooth(0.5, 0.85, fbm(u * 4 + 3, v * 4 + 8)) * 0.6), up: 0.02 * fbm(u * 5, v * 5) };
    const w = u + (face === 'x' ? 3.3 : 0), hang = 0.62 + 0.09 * Math.sin(w * 8.4) + 0.05 * Math.sin(w * 19 + 1), on = smooth(hang - 0.02, hang + 0.03, v);
    return { c: C('#8fa4dc').lerp(C('#6f86c8'), smooth(0.35, 0.8, fbm(w * 7, v * 6)) * 0.8).lerp(C(SNOW), on), up: on * 0.035 };
  }),
  ice: (b) => cube(b, (u, v, face) => {
    const w = u + (face === 'x' ? 2.7 : 0), s = Math.sin((w - v) * 7 + 0.6), q = stones(w + 4, v, 2.2), crack = smooth(0.05, 0.015, q.line) * 0.55;
    const base = face === 'top' ? C('#bfe9f7') : C('#86c9ea').lerp(C('#6fb4e0'), 1 - v);
    return { c: base.lerp(C('#f4fdff'), clamp((s > 0.8 ? 0.62 : 0.08) + crack + smooth(0.92, 0.99, Math.max(u, v)) * 0.4)) };
  }, { round: 0.05 }),
  stone: (b) => cube(b, (u, v, face) => {
    const o = { top: 0, x: 5, z: 11 }[face], q = stones(u + o, v * (face === 'top' ? 1 : BLOCK_H) + 1, 4), on = smooth(0.04, 0.16, q.line);
    const c = C('#58526b').lerp(C(['#8d86a3', '#9b94ad', '#7d7896', '#a59db0'][Math.floor(q.id * 4)]), on);
    return { c: face === 'top' ? c.lerp(C(SNOW), smooth(0.62, 0.72, fbm(u * 5 + 2, v * 5 + 6)) * 0.85) : c, up: on * 0.035 };
  }, { round: 0.05 }),
  wood: (b) => cube(b, (u, v, face) => {
    const n = face === 'top' ? 4 : 3, k = v * n, row = Math.floor(clamp(k, 0, n - 0.001)), line = Math.min(k - row, row + 1 - k), on = smooth(0.02, 0.1, line);
    const grain = 0.5 + 0.5 * Math.sin((k + 0.25 * noise(u * 5 + row * 3, row)) * 21 + noise(u * 3, k * 6) * 5), nail = Math.min(Math.hypot((u - 0.1) * 1, (k - row - 0.5) / n), Math.hypot(u - 0.9, (k - row - 0.5) / n));
    const c = C('#6b3f2c').lerp(C(['#c88a5a', '#b97a4c', '#d29a68', '#c0824f'][(row + (face === 'x' ? 1 : 0)) % 4]).multiplyScalar(0.86 + 0.18 * grain), on);
    return { c: nail < 0.022 ? C('#5a3a30') : c, up: on * 0.022 };
  }, { round: 0.045 }),
  brick: (b) => cube(b, (u, v, face) => {
    const n = 4, k = v * n, row = Math.floor(clamp(k, 0, n - 0.001)), w = u * 2 + (row % 2) * 0.5, col = Math.floor(w), line = Math.min((k - row) / n, (row + 1 - k) / n, (w - col) / 2, (col + 1 - w) / 2), on = smooth(0.012, 0.035, line);
    const c = C('#e9dcdf').lerp(C(['#c9553f', '#b9462f', '#d7664c', '#bf4c3a'][(row * 3 + col + (face === 'x' ? 2 : 0)) % 4]), on);
    return { c, up: on * 0.026 };
  }, { round: 0.045 }),
  // A paper lantern: a red frame, and light behind the paper.
  glow: (b) => cube(b, (u, v, face) => {
    const e = Math.min(u, v, 1 - u, 1 - v), frame = smooth(0.13, 0.1, e), x = u - 0.5, y = (v - 0.5) * (face === 'top' ? 1 : BLOCK_H), r = Math.hypot(x, y), a = Math.atan2(y, x) - FLAT;
    const petal = 0.17 + 0.075 * Math.cos(a * 5), flower = smooth(petal + 0.012, petal - 0.012, r);
    const paper = C('#ffd978').lerp(C('#fff6cf'), smooth(0.5, 0.05, r)).lerp(C('#f0673f'), flower * 0.92).lerp(C('#fff2b0'), smooth(0.075, 0.055, r));
    return { c: paper.lerp(C('#a8352c'), frame), up: frame * 0.03 };
  }, { round: 0.05 }),
};

// ---- Around the cells ----

/** One layer of a tree: a green skirt, and thick snow that lies on it. The green shows under the snow. */
export function branches(b, y, r, h, seed, { snow = 1, low = PINE, high = LEAF } = {}) {
  const wave = (a) => 1 + 0.055 * Math.cos(a * 9 + seed) + 0.045 * Math.cos(a * 5 + seed * 2.3), high0 = (a, k) => y + h * (1 - k) ** 1.15 - (k > 0.86 ? (k - 0.86) * 1.1 * r : 0) + 0.035 * Math.sin(a * 9 + seed) * k;
  // Where the snow ends, from the middle of the layer: a soft line with drops.
  const end = (a) => 0.72 + 0.09 * Math.sin(a * 7 + seed * 3) + 0.07 * Math.sin(a * 12 + seed);
  b.sheet(120, 26, (q, k) => { const a = -q * PI * 2, R = r * k * wave(a), on = snow * smooth(end(a) + 0.03, end(a) - 0.06, k); return [Math.cos(a) * R, high0(a, k) + on * 0.055, Math.sin(a) * R]; }, (q, k) => {
    const a = -q * PI * 2, on = snow * smooth(end(a) + 0.03, end(a) - 0.03, k), needles = 0.5 + 0.5 * Math.sin(a * 58 + k * 9 + seed);
    return C(low).lerp(C(high), k * 0.7).multiplyScalar(0.86 + 0.2 * needles).lerp(C(SNOW), on);
  }, { up: true });
  b.cone(r * 0.96, 0.05, '#24564a', [0, y + 0.01, 0], { seg: 30, r: [PI, 0, 0], vary: 0 });
}
const forest = (b, layers, trunk) => {
  b.cyl(trunk * 0.8, trunk, 0.4, '#7a4f3a', [0, 0.18, 0], { seg: 14 });
  layers.forEach(([y, r, h], i) => branches(b, y, r, h, i * 2.1 + 0.6));
  const [y, , h] = layers.at(-1); cap(b, 0, y + h * 0.96, 0, 0.09, 1);
  cap(b, 0, 0, 0, 0.32, 0.22);
};
const rock = (b, x, z, s, seed) => {
  b.at(x, 0, z, seed, s, () => b.geo(new T.IcosahedronGeometry(1, 5), (px, py, pz, nx, ny) => C('#8a84a6').lerp(C('#6d678c'), fbm(px * 3 + seed, py * 3 + pz * 2)).lerp(C(SNOW), smooth(0.86, 0.98, ny + 0.3 * fbm(px * 4 + seed, pz * 4))), { p: [0, 0.22, 0], s: [1, 0.72, 0.85], vary: 0 }));
};
const RIM_MODELS = {
  pine: (b) => forest(b, [[0.32, 0.86, 0.95], [0.86, 0.7, 0.86], [1.36, 0.53, 0.76], [1.82, 0.35, 0.66]], 0.13),
  spruce: (b) => forest(b, [[0.24, 0.68, 0.86], [0.72, 0.53, 0.76], [1.18, 0.36, 0.68]], 0.11),
  rock: (b) => { rock(b, -0.12, 0.02, 0.44, 0.4); rock(b, 0.32, 0.16, 0.26, 2.1); rock(b, 0.06, 0.4, 0.17, 4); cap(b, 0.05, -0.02, 0.1, 0.66, 0.13); },
  bush: (b) => {
    for (const [x, z, r] of [[-0.18, 0, 0.3], [0.17, 0.05, 0.26], [0.02, 0.24, 0.2]]) { b.ball(r, (px, py, pz) => C('#3f7d5e').lerp(C('#7db57a'), noise(px * 30, py * 30 + pz * 22)), [x, r * 0.7, z], { s: [1.05, 0.85, 1.05], seg: 40, rows: 28 }); cap(b, x, r * 1.42, z, r * 0.74, 0.42); for (let k = 0; k < 6; k++) { const a = k * 1.05 + x * 9; b.ball(0.035, RED, [x + Math.cos(a) * r * 1.02, r * (0.55 + 0.25 * Math.sin(k * 2.3)), z + Math.sin(a) * r * 1.02], { seg: 10, rows: 8, vary: 0 }); } }
    cap(b, 0, -0.01, 0.06, 0.52, 0.12);
  },
  // A wooden house with light in its windows.
  cabin: (b) => {
    const log = (x, y, z, L, along) => b.cyl(0.095, 0.095, L, (px, py, pz) => C(WOOD).multiplyScalar(0.86 + 0.2 * noise(px * 30, py * 3 + pz * 30)), [x, y, z], { seg: 14, r: along === 'x' ? [0, 0, FLAT] : [FLAT, 0, 0] });
    b.box(2.1, 1.0, 1.7, '#7a4a33', [0, 0.55, 0], { round: 0.02, vary: 0 });
    for (let i = 0; i < 6; i++) { const y = 0.14 + i * 0.17; log(0, y, 0.86, 2.46, 'x'); log(1.06, y + 0.08, 0, 2.06, 'z'); }
    // The gable end is at the right side, and the two slopes go to the front and to the back.
    b.at(0, 1.1, 0, FLAT, 1, () => { const s = new T.Shape(); s.moveTo(-0.92, 0); s.lineTo(0.92, 0); s.lineTo(0, 0.86); s.closePath(); b.slab(s, 2.1, (x, y) => C(WOOD).multiplyScalar(0.84 + 0.12 * Math.sin(y * 36)), { p: [0, 0, -1.05], bevel: 0.01, vary: 0 }); });
    for (const q of [-1, 1]) b.at(0, 1.52, q * 0.5, 0, 1, () => { b.box(2.62, 0.1, 1.5, '#8f5a3e', [0, 0, 0], { round: 0.04, seg: 3, vary: 0 }); b.box(2.72, 0.24, 1.52, (x, y, z) => C(SNOW).lerp(C(SHADE), 0.4 * fbm(x * 2 + 4, z * 2 + 9)), [0, 0.14, 0], { round: 0.11, seg: 6, vary: 0 }); for (let k = 0; k < 9; k++) cap(b, -1.2 + k * 0.3, 0.08, q * 0.74, 0.14 + 0.03 * Math.sin(k * 2), 0.9); }, q * 0.76);
    cap(b, 0, 2.02, 0, 0.2, 0.7, { s: [6.6, 0.6, 1] });
    b.box(0.34, 0.8, 0.34, (x, y, z) => (Math.sin(y * 42) > 0.86 ? C('#d8c6c8') : C('#b35544')), [-0.62, 2.05, -0.18], { round: 0.03, seg: 14, vary: 0 }); cap(b, -0.62, 2.46, -0.18, 0.23, 0.45);
    const pane = (x, y, z, ry, w = 0.42, h = 0.4) => b.at(x, y, z, ry, 1, () => { b.box(w + 0.13, h + 0.13, 0.07, '#8b3a2f', [0, 0, 0], { round: 0.02, vary: 0 }); b.box(w, h, 0.09, (px, py) => C('#ffc64f').lerp(C('#fff3b8'), smooth(0.3, 0, Math.hypot(px, py))), [0, 0, 0], { round: 0.01, seg: 6, vary: 0 }); b.box(0.035, h, 0.11, '#8b3a2f', [0, 0, 0], { round: 0.01, vary: 0 }); b.box(w, 0.035, 0.11, '#8b3a2f', [0, 0, 0], { round: 0.01, vary: 0 }); cap(b, 0, -h / 2 - 0.05, 0.06, 0.2, 0.3, { s: [1.5, 0.35, 0.5] }); });
    pane(-0.66, 0.64, 0.96, 0); pane(0.68, 0.64, 0.96, 0); pane(1.17, 0.66, 0.32, FLAT); pane(1.1, 1.42, 0, FLAT, 0.28, 0.28);
    b.box(0.46, 0.78, 0.09, (x) => (Math.abs(Math.sin(x * 27)) < 0.13 ? C('#7a2f28') : C(RED)), [0.0, 0.42, 0.97], { round: 0.03, seg: 10, vary: 0 }); b.ball(0.03, GOLD, [0.15, 0.42, 1.03], { seg: 10, rows: 8 });
    b.ring(0.115, 0.042, '#3f8a5c', [0, 0.6, 1.04], { seg: 30, vary: 0 }); for (let k = 0; k < 6; k++) b.ball(0.024, k % 2 ? GOLD : RED, [Math.cos(k * 1.05) * 0.115, 0.6 + Math.sin(k * 1.05) * 0.115, 1.085], { seg: 8, rows: 6, vary: 0 });
    b.box(0.7, 0.09, 0.4, '#a8a0b8', [0, 0.03, 1.16], { round: 0.03, vary: 0 });
    // Logs for the fire, beside the wall.
    for (const [x, y] of [[0, 0.09], [0.19, 0.09], [0.095, 0.25]]) b.at(1.42, y, -0.5 + x, 0, 1, () => { b.cyl(0.09, 0.09, 0.5, '#8a5f3e', [0, 0, 0], { seg: 14, r: [0, 0, FLAT] }); b.cyl(0.075, 0.075, 0.51, '#e6bd88', [0, 0, 0], { seg: 14, r: [0, 0, FLAT] }); });
    cap(b, 0, -0.02, 0, 1.75, 0.07);
  },
};

export const LAND = { ...BLOCK_MODELS, ...RIM_MODELS };

// ---- The ground ----

/** The ground of the island: snow in the evening light, a frozen pond, a way to the house, and a wall of ice at the water. */
export function snowGround(b) {
  const half = SIZE / 2, mid = (SIZE - 1) / 2, q0 = 5.2;
  /** The edge of the land in a direction. */
  const reach = (a) => { const c = Math.cos(a), s = Math.sin(a); return ((q0 / edge(mid + c, mid + s)) ** 0.25) * (1 + 0.012 * Math.sin(a * 7 + 1) + 0.008 * Math.sin(a * 13)); };
  const hill = (x, z) => { const e = edge(x + mid, z + mid); return smooth(1.25, 3.4, e) * 0.34 * fbm(x * 0.6 + 12, z * 0.6 + 7); };
  const pond = (x, z) => { const px = (x + 4.2) / 2.5, pz = (z - 3.4) / 1.75, a = Math.atan2(pz, px); return Math.hypot(px, pz) / (1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5)); };
  const color = (x, z) => {
    const c = C('#f3eefa').lerp(C('#fbe2ea'), smooth(0.4, 0.8, fbm(x * 0.2 + 20, z * 0.2 + 20)) * 0.7).lerp(C('#c9cff2'), smooth(0.46, 0.72, fbm(x * 0.24 + 3, z * 0.5 + 41)) * 0.55);
    // In some places the snow is pressed flat, and the cells show.
    const fx = x + half, fz = z + half, line = Math.min(Math.abs(fx - Math.round(fx)), Math.abs(fz - Math.round(fz))), flat = smooth(0.5, 0.58, fbm(x * 0.55 + 31, z * 0.55 + 2));
    if (Math.abs(x) < half && Math.abs(z) < half) c.lerp(C('#a9b3e6'), flat * (0.13 + 0.4 * smooth(0.035, 0.012, line)));
    // The way from the house to the tree.
    const way = Math.abs(x + 2.4 - 1.1 * smooth(-7, -2, z) - 0.3 * Math.sin(z * 1.2)) + (z > -1.6 ? 9 : 0) + (z < -8.6 ? 9 : 0);
    c.lerp(C('#b9b4da'), smooth(0.6, 0.42, way + 0.16 * fbm(x * 5, z * 5)) * 0.5);
    const p = pond(x, z);
    if (p < 1.12) { const s = Math.sin((x - z) * 2.3 + 0.8), k = stones(x * 0.42 + 9, z * 0.42 + 9, 1.4); c.lerp(C('#8fcbeb').lerp(C('#c9ecf8'), clamp((s > 0.86 ? 0.75 : 0.15) + smooth(0.035, 0.01, k.line) * 0.5)), smooth(1.03, 0.98, p)); }
    return c;
  };
  const S = 7.9, n = 330;
  b.sheet(n, n, (u, v) => { const x = (v - 0.5) * 2 * S, z = (u - 0.5) * 2 * S; return [x, 0.012 * (fbm(x * 1.6 + 9, z * 1.6 + 9) - 0.5) - 0.006 + hill(x, z) - 0.03 * smooth(1.06, 0.95, pond(x, z)), z]; }, (u, v) => color((v - 0.5) * 2 * S, (u - 0.5) * 2 * S), { up: true });
  const turnOf = (q) => -q * PI * 2;
  b.sheet(420, 60, (q, k) => { const a = turnOf(q), R = reach(a), r = mix(7.2, R, k), x = Math.cos(a) * r, z = Math.sin(a) * r, inside = Math.max(Math.abs(x), Math.abs(z)) < S ? 0.05 : 0; return [x, hill(x, z) * smooth(1, 0.8, k) - 0.012 - inside - 0.2 * smooth(0.86, 1, k) ** 2, z]; }, (q, k) => { const a = turnOf(q), r = mix(7.2, reach(a), k); return color(Math.cos(a) * r, Math.sin(a) * r); }, { up: true });
  b.sheet(420, 14, (q, k) => { const a = turnOf(q), wave = 0.05 * Math.sin(a * 61) + 0.05 * Math.sin(a * 37 + 2), r = reach(a) + 0.09 * Math.sin(k * PI) - 0.14 * k + wave * k; return [Math.cos(a) * r, -0.21 - k * 0.95, Math.sin(a) * r]; }, (q, k) => { const a = turnOf(q), crack = Math.sin(a * 83 + Math.sin(k * 7) * 0.8); return C('#e9e6f8').lerp(C('#8f9fe0'), smooth(0.1, 0.9, k)).lerp(C('#c9d3f6'), crack > 0.75 ? 0.6 : 0); }, { flip: true });
  for (let k = 0; k < 17; k++) { const a = k * 0.37 + 0.25, r = reach(a) + rr(0.7, 1.7), s = rr(0.25, 0.6); b.at(Math.cos(a) * r, -1.08, Math.sin(a) * r, rr(0, 3), s, () => { b.cyl(0.95, 1.05, 0.3, (x, y, z, nx, ny) => (ny > 0.5 ? '#f3effa' : '#a9b8ea'), [0, 0, 0], { seg: 7, vary: 0 }); }); }
}

// ---- The mitten, and the stage of a new friend ----

/** A knitted mitten. It is the pointer: the thumb is at the left, for the right hand of the child. */
export function mitten(b, color) {
  const knit = (x, y) => { const row = y * 26, col = x * 24 + (Math.floor(row) % 2) * 0.5; return C(color).multiplyScalar(0.9 + 0.16 * Math.abs(Math.sin(col * PI)) * Math.abs(Math.sin(row * PI))); };
  const star = (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x); return r < 0.21 && (Math.abs(Math.sin(a * 3)) * r < 0.022 || (Math.abs(r - 0.13) < 0.018 && Math.abs(Math.sin(a * 3)) < 0.5)); };
  b.ball(1, (x, y, z) => (z > 0 && star(x * 0.42, y * 0.56) ? C('#ffffff') : knit(x, y)), [0, 0.98, 0], { s: [0.42, 0.56, 0.26], seg: 190, rows: 150, vary: 0 });
  b.tube([[-0.26, 0.66, 0.02], [-0.46, 0.86, 0.05], [-0.58, 1.08, 0.05]], (t) => 0.175 - 0.02 * t, (x, y) => knit(x, y), { n: 24, seg: 22, vary: 0 }); b.ball(0.156, (x, y) => knit(x, y), [-0.58, 1.08, 0.05], { seg: 24, rows: 18, vary: 0 });
  b.lathe([[0.02, 0.2], [0.34, 0.2], [0.4, 0.27], [0.4, 0.5], [0.34, 0.57], [0.02, 0.57]], '#fbf8ff', [0, 0, 0], { seg: 40, s: [1, 1, 0.72], vary: 0 });
  for (let k = 0; k < 13; k++) { const a = (k * PI * 2) / 13; for (const y of [0.29, 0.39, 0.49]) b.ball(0.085, '#ffffff', [Math.cos(a + y * 9) * 0.38, y, Math.sin(a + y * 9) * 0.27], { seg: 14, rows: 10, vary: 0 }); }
}

/** A round stage of ice with snow on its edge. */
export function podium(b) {
  b.lathe([[0.02, 0], [1.02, 0], ...Array.from({ length: 24 }, (_, i) => [1.08 - (0.08 * i) / 23, 0.05 + (0.47 * i) / 23]), [0.02, 0.52]], (x, y, z) => { const a = Math.atan2(z, x), q = stones(a * 1.6 + 20, y * 1.7, 2); return C('#7f9fe6').lerp(C('#b9d3fb'), smooth(0.03, 0.1, q.line) * (0.55 + 0.4 * q.id)); }, [0, 0, 0], { seg: 160, vary: 0 });
  b.lathe([[0.02, 0.62], [0.9, 0.62], [1.06, 0.58], [1.1, 0.5], [1.02, 0.44], [0.02, 0.44]], SNOW, [0, 0, 0], { seg: 90, vary: 0 }); b.cyl(0.1, 0.1, 0.02, SNOW, [0, 0.611, 0], { seg: 20, vary: 0 });
  for (let k = 0; k < 22; k++) { const a = k * 0.2856, r = 0.12 + 0.05 * Math.sin(k * 2.7); b.ball(r, SNOW, [Math.cos(a) * 1.02, 0.47 - 0.04 * Math.sin(k * 1.9), Math.sin(a) * 1.02], { s: [1, 1.15, 0.8], seg: 16, rows: 12, vary: 0 }); }
}

/** Snow that lies on the corner of a button. It has two berries and a leaf. */
export function snowCap(b) {
  for (const [x, y, r] of [[-0.7, 0, 0.17], [-0.45, 0.05, 0.24], [-0.12, 0.09, 0.29], [0.24, 0.08, 0.28], [0.55, 0.03, 0.22], [0.76, -0.04, 0.14]]) b.ball(r, SNOW, [x, y, 0], { s: [1.25, 0.75, 0.7], seg: 26, rows: 18, vary: 0 });
  for (const [x, y, rz] of [[0.72, 0.14, -0.5], [1.0, 0.02, -1.6]]) b.at(x, y, 0.16, 0, 1, () => b.ball(0.2, (px, py) => (Math.abs(px) < 0.012 ? C('#8fc78a') : C('#3f8a5c')), [0, 0.16, 0], { s: [0.55, 1.2, 0.25], seg: 30, rows: 20, vary: 0 }), 0, rz);
  for (const [x, y] of [[0.72, 0.1], [0.86, -0.04], [0.9, 0.13]]) b.ball(0.085, RED, [x, y, 0.27], { seg: 18, rows: 14, vary: 0 });
}
