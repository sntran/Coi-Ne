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
  // Three rows of round logs. The ends show at the one side, and snow lies on the top.
  log: (b) => cube(b, (u, v, face) => {
    if (face === 'x') {
      const k = Math.floor(clamp(v * 3, 0, 2.999)), n = 3, i = Math.floor(clamp(u * n, 0, n - 0.001)), x = (u * n - i - 0.5), y = v * 3 - k - 0.5, r = Math.hypot(x, y), rings = 0.5 + 0.5 * Math.sin(r * 58 + noise(u * 9, v * 9));
      const c = C('#f0cd98').lerp(C('#d39a60'), rings * 0.7).lerp(C('#8a5636'), smooth(0.4, 0.45, r)).lerp(C('#54342a'), smooth(0.5, 0.56, r));
      return { c, up: 0.03 * smooth(0.52, 0.4, r) };
    }
    const n = 3, k = (face === 'top' ? u : v) * n, row = Math.floor(clamp(k, 0, n - 0.001)), q = k - row - 0.5, along = face === 'top' ? v : u, round = Math.sqrt(Math.max(0, 1 - (q * 2) ** 2));
    const bark = 0.5 + 0.5 * Math.sin(k * 40 + noise(along * 4, k * 5) * 7), knot = smooth(0.09, 0.05, Math.hypot((along - 0.3 - 0.35 * (row % 2)) * 1.0, q / n));
    const c = C('#5b3a2c').lerp(C(['#a8704a', '#9a6340', '#b57c54'][row]).multiplyScalar(0.82 + 0.24 * bark), smooth(0.08, 0.4, round)).lerp(C('#6b4230'), knot);
    const on = face === 'top' ? smooth(0.44, 0.56, fbm(along * 3 + 4, k * 1.3 + 9)) * smooth(0.3, 0.7, round) : 0;
    return { c: c.lerp(C(SNOW), on), up: 0.035 * round + on * 0.02 };
  }, { round: 0.045 }),
  // Green bamboo that stands, with a rope around it.
  bamboo: (b) => cube(b, (u, v, face) => {
    const n = 5, k = u * n, i = Math.floor(clamp(k, 0, n - 0.001)), q = k - i - 0.5, round = Math.sqrt(Math.max(0, 1 - (q * 2) ** 2));
    if (face === 'top') {
      const m = v * n, j = Math.floor(clamp(m, 0, n - 0.001)), r = Math.hypot(q, m - j - 0.5);
      const c = C('#cfe08a').lerp(C('#3f5a34'), smooth(0.24, 0.18, r)).lerp(C('#6f9a45'), smooth(0.36, 0.42, r)).lerp(C('#37502f'), smooth(0.47, 0.53, r));
      return { c: c.lerp(C(SNOW), smooth(0.56, 0.64, fbm(u * 4 + 6, v * 4 + 2)) * 0.95), up: 0.025 * smooth(0.52, 0.42, r) };
    }
    const joint = Math.abs(v - 0.3 - 0.36 * ((i * 0.37 + (face === 'x' ? 0.2 : 0)) % 1)), node = smooth(0.03, 0.012, joint), rope = smooth(0.075, 0.06, Math.abs(v - 0.8));
    const c = C('#48702f').lerp(C(['#93bd58', '#84b04c', '#a3c868', '#7fa848', '#98c05c'][i]), smooth(0.05, 0.6, round)).multiplyScalar(0.92 + 0.1 * Math.sin(v * 5 + i * 2)).lerp(C('#dceba0'), node * 0.8);
    return { c: c.lerp(C('#d9b06a').multiplyScalar(0.82 + 0.25 * Math.abs(Math.sin((u * 26 + v * 70)))), rope), up: 0.045 * round + 0.012 * node + rope * (0.05 - 0.03 * round) };
  }, { round: 0.045 }),
  // A sweet: red and white stripes, with white sugar and colored grains on the top.
  sweet: (b) => cube(b, (u, v, face) => {
    if (face === 'top') {
      const q = stones(u + 3, v + 7, 6.5), grain = q.id > 0.45 ? smooth(0.62, 0.8, q.line) : 0, e = Math.min(u, v, 1 - u, 1 - v);
      return { c: C('#fff7fb').lerp(C('#fbdde8'), smooth(0.1, 0, e)).lerp(C(['#e2503c', '#f9cf4e', '#4f93c9', '#6fae5a'][Math.floor(q.id * 40) % 4]), grain), up: 0.03 + grain * 0.02 };
    }
    const w = u + (face === 'x' ? 1 : 0), s = Math.sin((face === 'x' ? w + v * 0.8 : w - v * 0.8) * PI * 4), hang = 0.8 + 0.06 * Math.sin(w * PI * 6), on = smooth(hang - 0.02, hang + 0.03, v);
    return { c: C('#fdf3ee').lerp(C('#e2503c'), smooth(-0.12, 0.12, s)).lerp(C('#fff7fb'), on), up: on * 0.035 };
  }),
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
/** A small star on a board. */
const star4 = (b, x, y, z, s = 1) => { const q = new T.Shape(); for (let k = 0; k < 10; k++) { const r = (k % 2 ? 0.028 : 0.058) * s, a = FLAT + (k * PI) / 5; if (k) q.lineTo(Math.cos(a) * r, Math.sin(a) * r); else q.moveTo(Math.cos(a) * r, Math.sin(a) * r); } q.closePath(); b.slab(q, 0.02, '#fff6d8', { p: [x, y, z], bevel: 0.008, vary: 0 }); };
const RIM_MODELS = {
  pine: (b) => forest(b, [[0.32, 0.86, 0.95], [0.86, 0.7, 0.86], [1.36, 0.53, 0.76], [1.82, 0.35, 0.66]], 0.13),
  spruce: (b) => forest(b, [[0.24, 0.68, 0.86], [0.72, 0.53, 0.76], [1.18, 0.36, 0.68]], 0.11),
  rock: (b) => { rock(b, -0.12, 0.02, 0.44, 0.4); rock(b, 0.32, 0.16, 0.26, 2.1); rock(b, 0.06, 0.4, 0.17, 4); cap(b, 0.05, -0.02, 0.1, 0.66, 0.13); },
  bush: (b) => {
    for (const [x, z, r] of [[-0.18, 0, 0.3], [0.17, 0.05, 0.26], [0.02, 0.24, 0.2]]) { b.ball(r, (px, py, pz) => C('#3f7d5e').lerp(C('#7db57a'), noise(px * 30, py * 30 + pz * 22)), [x, r * 0.7, z], { s: [1.05, 0.85, 1.05], seg: 40, rows: 28 }); cap(b, x, r * 1.42, z, r * 0.74, 0.42); for (let k = 0; k < 6; k++) { const a = k * 1.05 + x * 9; b.ball(0.035, RED, [x + Math.cos(a) * r * 1.02, r * (0.55 + 0.25 * Math.sin(k * 2.3)), z + Math.sin(a) * r * 1.02], { seg: 10, rows: 8, vary: 0 }); } }
    cap(b, 0, -0.01, 0.06, 0.52, 0.12);
  },
  // A fence of two cells: three posts with snow, a cord with lights, and a lantern on the post in the middle.
  post: (b) => {
    for (const x of [-0.95, 0, 0.95]) { const h = x ? 0.62 : 0.86; b.box(0.17, h, 0.17, WOOD, [x, h / 2, 0], { round: 0.035, seg: 3 }); cap(b, x, h, 0, 0.14, 0.55); cap(b, x, 0, 0.02, 0.22, 0.24); }
    for (const q of [-1, 1]) for (const y of [0.22, 0.44]) { b.box(0.84, 0.085, 0.07, '#a8683f', [q * 0.475, y, 0], { round: 0.03, seg: 3 }); b.box(0.8, 0.045, 0.085, SNOW, [q * 0.475, y + 0.055, 0], { round: 0.02, seg: 3, vary: 0 }); }
    const cord = (q, u) => [q * (0.06 + 0.86 * u), 0.72 - 0.1 * u - 0.24 * Math.sin(u * PI), 0.1];
    for (const q of [-1, 1]) { b.tube(Array.from({ length: 9 }, (_, i) => cord(q, i / 8)), 0.018, '#2f6f58', { n: 26, seg: 8, vary: 0 }); for (let i = 0; i < 6; i++) { const [x, y, z] = cord(q, (i + 0.5) / 6); b.ball(0.046, ['#ffd34d', '#e2503c', '#8fd0ee', '#ffd34d', '#ef7fa0', '#8fc78a'][i], [x, y - 0.045, z], { s: [0.85, 1.15, 0.85], seg: 12, rows: 9, vary: 0 }); } }
    b.at(0, 0.88, 0, 0, 1, () => { b.box(0.22, 0.045, 0.22, '#3b3550', [0, 0.03, 0], { round: 0.015 }); b.box(0.17, 0.24, 0.17, (x, y) => C('#ffbe45').lerp(C('#fff3b8'), smooth(0.13, 0, Math.hypot(x, y))), [0, 0.17, 0], { round: 0.02, seg: 8, vary: 0 }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.03, 0.26, 0.03, '#3b3550', [x * 0.09, 0.17, z * 0.09], { round: 0.01, vary: 0 }); b.cone(0.2, 0.14, '#3b3550', [0, 0.36, 0], { seg: 4, r: [0, PI / 4, 0], vary: 0 }); cap(b, 0, 0.37, 0, 0.13, 0.55); });
  },
  // Wood for the fire, with snow on it.
  logs: (b) => {
    const one = (x, y, r) => { b.cyl(r, r, 0.9, (px, py, pz) => C('#94603f').multiplyScalar(0.84 + 0.24 * noise(px * 34 + x * 9, pz * 34 + py * 3)), [x, y, 0], { seg: 22, r: [FLAT, 0, 0], vary: 0.06 }); b.cyl(r * 0.86, r * 0.86, 0.92, (px, py, pz) => C('#f0cd98').lerp(C('#c98f58'), 0.5 + 0.5 * Math.sin(Math.hypot(px, pz) * 150)), [x, y, 0], { seg: 40, rows: 1, r: [FLAT, 0, 0], vary: 0 }); };
    for (const [x, y, r] of [[-0.42, 0.13, 0.14], [-0.14, 0.14, 0.145], [0.15, 0.13, 0.14], [0.43, 0.13, 0.14], [-0.28, 0.37, 0.14], [0.0, 0.38, 0.14], [0.29, 0.37, 0.14], [-0.13, 0.61, 0.13], [0.14, 0.61, 0.13]]) one(x, y, r);
    for (const q of [-1, 1]) b.box(0.07, 0.62, 0.07, WOOD, [q * 0.62, 0.31, 0.28], { round: 0.02 });
    for (let k = 0; k < 7; k++) cap(b, 0.02 * Math.sin(k * 4), 0.72, -0.4 + k * 0.13, 0.24 + 0.03 * Math.sin(k * 3), 0.42); for (const q of [-1, 1]) for (let k = 0; k < 6; k++) cap(b, q * 0.4, 0.47, -0.38 + k * 0.14, 0.13, 0.4);
    cap(b, 0, -0.01, 0, 0.82, 0.1);
  },
  // A signpost: a pole with red and white stripes, and three boards.
  sign: (b) => {
    b.cyl(0.075, 0.085, 1.3, (x, y, z) => (Math.sin(y * 21 + Math.atan2(z, x) * 1.0) > 0 ? C(RED) : C('#fffaf2')), [0, 0.65, 0], { seg: 30, rows: 70, vary: 0 }); b.ball(0.11, GOLD, [0, 1.35, 0], { seg: 20, rows: 14, vary: 0 }); cap(b, 0, 1.42, 0, 0.09, 0.6); cap(b, 0, 0, 0, 0.36, 0.3);
    const arrow = (L, q) => { const s = new T.Shape(); s.moveTo(-L * 0.45 * q, -0.1); s.lineTo(L * 0.45 * q, -0.1); s.lineTo(L * 0.66 * q, 0); s.lineTo(L * 0.45 * q, 0.1); s.lineTo(-L * 0.45 * q, 0.1); s.closePath(); return s; };
    for (const [y, q, c, ry] of [[1.08, 1, '#4fa39c', PI / 4 - 0.15], [0.82, -1, '#f2bd3a', PI / 4 + 0.2], [0.56, 1, '#ef7f94', PI / 4 + 0.05]]) b.at(0, y, 0, ry, 1, () => { b.slab(arrow(0.72, q), 0.05, c, { p: [0.04 * q, 0, 0.07], bevel: 0.015, vary: 0 }); for (let k = 0; k < 6; k++) cap(b, -0.24 + k * 0.1, 0.115, 0.1, 0.075, 0.55); star4(b, -0.16 * q, 0, 0.145); star4(b, 0.06 * q, 0, 0.145); });
  },
  // A large wooden house. Its front has a porch with stairs, and there is light in all the windows.
  cabin: (b) => {
    const W = 3.3, D = 2.3, H = 1.3, wall = (x, y, z, L, along) => b.cyl(0.11, 0.11, L, (px, py, pz) => C(WOOD).multiplyScalar(0.84 + 0.22 * noise(px * 26 + y * 7, py * 3 + pz * 26)), [x, y, z], { seg: 14, r: along === 'x' ? [0, 0, FLAT] : [FLAT, 0, 0], vary: 0.05 });
    // A floor of stones.
    b.box(W + 0.24, 0.3, D + 0.24, (x, y, z) => { const q = stones(x * 0.7 + z * 0.7 + 9, y + 3, 5); return C('#6d6686').lerp(C(['#9a93b0', '#a9a1bd', '#8a83a3'][Math.floor(q.id * 3)]), smooth(0.04, 0.14, q.line)); }, [0, 0.15, 0], { round: 0.05, seg: 26, vary: 0 });
    b.at(0, 0.28, 0, 0, 1, () => {
      b.box(W, H, D, '#7a4a33', [0, H / 2, 0], { round: 0.02, vary: 0 });
      for (let i = 0; i < 7; i++) { const y = 0.1 + i * 0.19; wall(0, y, D / 2 + 0.02, W + 0.42, 'x'); wall(W / 2 + 0.02, y + 0.09, 0, D + 0.42, 'z'); }
      // The ridge goes from the left to the right. The gable at the right has a round window.
      b.at(0, H, 0, FLAT, 1, () => { const s = new T.Shape(); s.moveTo(-D / 2 - 0.05, 0); s.lineTo(D / 2 + 0.05, 0); s.lineTo(0, 1.2); s.closePath(); b.slab(s, W + 0.04, (x, y) => C(WOOD).multiplyScalar(0.82 + 0.14 * Math.sin(y * 33)), { p: [0, 0, -W / 2 - 0.02], bevel: 0.01, vary: 0 }); });
      const roof = (cx, cy, cz, L, w, tilt, drops) => b.at(cx, cy, cz, 0, 1, () => { b.box(L, 0.11, w, '#8f5a3e', [0, 0, 0], { round: 0.04, seg: 3, vary: 0 }); b.box(L + 0.12, 0.3, w + 0.04, (x, y, z) => C(SNOW).lerp(C(SHADE), 0.35 * fbm(x * 1.6 + 4, z * 1.6 + 9)), [0, 0.17, 0], { round: 0.14, seg: 7, vary: 0 }); for (let k = 0; k < drops; k++) cap(b, -L / 2 + 0.12 + (k * (L - 0.24)) / (drops - 1), 0.08, (w / 2) * Math.sign(tilt), 0.17 + 0.035 * Math.sin(k * 2.3), 0.95); }, tilt);
      const slope = 0.79, half = 1.86; for (const q of [-1, 1]) roof(0, H + 0.62, q * 0.68, W + 0.72, half, q * slope, 13);
      b.cyl(0.31, 0.31, W + 0.8, (x, y, z) => C(SNOW).lerp(C(SHADE), 0.3 * fbm(y * 1.6 + 4, x * 3 + 9)), [0, H + 1.3, 0], { seg: 30, rows: 12, r: [0, 0, FLAT], vary: 0 }); for (const q of [-1, 1]) b.ball(0.31, SNOW, [q * (W / 2 + 0.4), H + 1.3, 0], { s: [0.6, 1, 1], seg: 24, rows: 18, vary: 0 });
      // Soft heaps of snow on the roof, and a star of lights.
      for (const [x, u, r] of [[-1.35, 0.3, 0.34], [-0.62, 0.68, 0.3], [0.5, 0.42, 0.36], [1.32, 0.66, 0.3], [1.0, 0.15, 0.26], [-0.2, 0.2, 0.24]]) b.ball(r, SNOW, [x, H + 0.24 + u * 1.02, 1.3 - u * 1.02], { s: [1.5, 0.42, 1], r: [slope, 0, 0], seg: 26, rows: 16, vary: 0 });
      for (let k = 0; k < 13; k++) for (const q of [-1, 1]) { const u = k / 12; b.ball(0.055, ['#ffd34d', '#e2503c', '#8fd0ee', '#8fc78a', '#ef7fa0'][k % 5], [W / 2 + 0.42, H - 0.02 + u * 1.14, q * (1.34 - u * 1.3)], { seg: 12, rows: 9, vary: 0 }); }
      // The chimney.
      b.box(0.44, 1.15, 0.44, (x, y, z) => { const q = stones(x + z + 7, y * 0.9 + 3, 6); return C('#5f587a').lerp(C(['#9a93b0', '#a9a1bd', '#857e9f'][Math.floor(q.id * 3)]), smooth(0.05, 0.16, q.line)); }, [-0.95, H + 1.4, 0.34], { round: 0.04, seg: 20, vary: 0 }); cap(b, -0.95, H + 1.98, 0.34, 0.31, 0.42); b.cyl(0.15, 0.15, 0.03, '#3b3550', [-0.95, H + 2.1, 0.34], { seg: 20, vary: 0 });
      const pane = (x, y, z, ry, w, h) => b.at(x, y, z, ry, 1, () => { b.box(w + 0.15, h + 0.15, 0.08, '#8b3a2f', [0, 0, 0], { round: 0.02, vary: 0 }); b.box(w, h, 0.1, (px, py) => C('#ffb93f').lerp(C('#fff3b8'), smooth(0.36, 0, Math.hypot(px, py + 0.08))), [0, 0, 0], { round: 0.01, seg: 8, vary: 0 }); b.box(0.04, h, 0.12, '#8b3a2f', [0, 0, 0], { round: 0.01, vary: 0 }); b.box(w, 0.04, 0.12, '#8b3a2f', [0, 0, 0], { round: 0.01, vary: 0 }); b.box(w + 0.24, 0.07, 0.17, '#8b3a2f', [0, -h / 2 - 0.09, 0.03], { round: 0.02, vary: 0 }); for (let k = 0; k < 4; k++) cap(b, -w / 2 + (k * w) / 3, -h / 2 - 0.05, 0.06, 0.11, 0.5); });
      pane(-1.12, 0.72, D / 2 + 0.13, 0, 0.5, 0.52); pane(1.14, 0.72, D / 2 + 0.13, 0, 0.5, 0.52); pane(W / 2 + 0.14, 0.72, 0.52, FLAT, 0.5, 0.52); pane(W / 2 + 0.14, 0.72, -0.56, FLAT, 0.5, 0.52);
      b.at(W / 2 + 0.06, H + 0.46, 0, FLAT, 1, () => { b.cyl(0.26, 0.26, 0.08, '#8b3a2f', [0, 0, 0], { seg: 34, r: [FLAT, 0, 0], vary: 0 }); b.cyl(0.2, 0.2, 0.1, '#ffd26a', [0, 0, 0], { seg: 34, r: [FLAT, 0, 0], vary: 0 }); b.box(0.035, 0.4, 0.12, '#8b3a2f', [0, 0, 0], { round: 0.01, vary: 0 }); b.box(0.4, 0.035, 0.12, '#8b3a2f', [0, 0, 0], { round: 0.01, vary: 0 }); });
      // A cord with lights along the edge of the roof.
      for (let k = 0; k < 24; k++) { const u = k / 23, y = H + 0.02 - 0.06 * Math.abs(Math.sin(u * PI * 5)); if (Math.abs(u - 0.5) > 0.2) b.ball(0.055, ['#ffd34d', '#e2503c', '#8fd0ee', '#8fc78a', '#ef7fa0'][k % 5], [-W / 2 - 0.25 + u * (W + 0.5), y, D / 2 + 0.36], { seg: 12, rows: 9, vary: 0 }); }
      // The porch: a floor, two columns, and a small roof over the red door.
      b.box(1.3, 0.12, 0.95, '#c08a58', [0, 0.0, D / 2 + 0.5], { round: 0.03, seg: 3 }); for (const q of [-1, 1]) { b.cyl(0.07, 0.08, 1.0, (x, y, z) => (Math.sin(y * 24 + Math.atan2(z, x)) > 0 ? C(RED) : C('#fffaf2')), [q * 0.55, 0.52, D / 2 + 0.88], { seg: 24, rows: 60, vary: 0 }); cap(b, q * 0.55, 0.06, D / 2 + 0.88, 0.13, 0.4); }
      b.at(0, 1.0, D / 2 + 0.52, 0, 1, () => { const s = new T.Shape(); s.moveTo(-0.72, 0); s.lineTo(0.72, 0); s.lineTo(0, 0.52); s.closePath(); b.slab(s, 0.9, (x, y) => C(WOOD).multiplyScalar(0.84 + 0.14 * Math.sin(y * 33)), { p: [0, 0.02, -0.45], bevel: 0.01, vary: 0 }); for (const q of [-1, 1]) b.at(q * 0.4, 0.34, 0.02, 0, 1, () => { b.box(1.02, 0.08, 1.14, '#8f5a3e', [0, 0, 0], { round: 0.03, seg: 3, vary: 0 }); b.box(1.06, 0.2, 1.18, (x, y, z) => C(SNOW).lerp(C(SHADE), 0.3 * fbm(x * 3 + 2, z * 3 + 5)), [0, 0.12, 0], { round: 0.095, seg: 6, vary: 0 }); }, 0, -q * 0.62); cap(b, 0, 0.66, 0.02, 0.15, 0.8, { s: [1, 0.7, 4.1] }); star4(b, 0, 0.2, 0.5, 2.1); });
      b.box(0.56, 0.94, 0.1, (x) => (Math.abs(Math.sin(x * 25)) < 0.13 ? C('#7a2f28') : C(RED)), [0, 0.5, D / 2 + 0.13], { round: 0.03, seg: 12, vary: 0 }); b.ball(0.035, GOLD, [0.19, 0.48, D / 2 + 0.2], { seg: 12, rows: 9 });
      b.ring(0.15, 0.055, '#3f8a5c', [0, 0.72, D / 2 + 0.22], { seg: 34, vary: 0 }); for (let k = 0; k < 7; k++) b.ball(0.03, k % 2 ? GOLD : RED, [Math.cos(k * 0.9) * 0.15, 0.72 + Math.sin(k * 0.9) * 0.15, D / 2 + 0.275], { seg: 10, rows: 7, vary: 0 });
      for (const [y, z, h] of [[-0.09, 1.08, 0.16], [-0.2, 1.3, 0.16]]) { b.box(0.96, h, 0.26, '#a8683f', [0, y, D / 2 + z], { round: 0.03, seg: 3 }); b.box(0.9, 0.05, 0.22, SNOW, [0, y + h / 2 + 0.01, D / 2 + z], { round: 0.02, seg: 3, vary: 0 }); }
    });
    cap(b, 0, -0.02, 0.1, 2.35, 0.05);
  },
};
export const LAND = { ...BLOCK_MODELS, ...RIM_MODELS };

// ---- The ground ----

/** The ground of the island: pink snow in the evening, violet shadows, a frozen pond, ways with footprints, and a wall of ice at the water. */
export function snowGround(b) {
  const half = SIZE / 2, mid = (SIZE - 1) / 2, q0 = 5.2, inner = half - 0.3, S = half + 0.4;
  const PINK_SNOW = C('#e3cbe8'), ROSE = C('#eed3e0'), VIOLET = C('#b9b3ea'), BLUE_SNOW = C('#a0b0ec'), LINE = C('#8a94dd'), WARM = C('#ffe0b8');
  /** The edge of the land in a direction. */
  const reach = (a) => { const c = Math.cos(a), s = Math.sin(a); return ((q0 / edge(mid + c, mid + s)) ** 0.25) * (1 + 0.012 * Math.sin(a * 7 + 1) + 0.008 * Math.sin(a * 13)); };
  const hill = (x, z) => { const e = edge(x + mid, z + mid); return smooth(1.2, 3.4, e) * 0.42 * fbm(x * 0.5 + 12, z * 0.5 + 7); };
  const pond = (x, z) => { const px = (x + 6.1) / 3.1, pz = (z - 4.6) / 2.2, a = Math.atan2(pz, px); return Math.hypot(px, pz) / (1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5)); };
  /** The ways: from the door of the house to the tree, and from there to the pond and to the right side. Each one is a list of points. */
  const HOUSE = -3.3, ways = [[[HOUSE, -11.0], [HOUSE + 0.1, -8.6], [-2.2, -6], [-0.7, -3.4], [-0.3, -1.9]], [[-2.2, -6], [-5, -3], [-6.3, 0.4], [-6.2, 2.4]], [[-0.7, -3.4], [3, -4.4], [6.4, -2.4], [7.8, 1.4]]];
  const segments = ways.flatMap((w) => w.slice(1).map((p, i) => [w[i], p]));
  /** How far a point is from the nearest way, and where it is along this way. */
  const wayAt = (x, z) => { let far = 9, along = 0, side = 0; segments.forEach(([a, c], n) => { const dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz), u = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (l * l)), px = x - a[0] - dx * u, pz = z - a[1] - dz * u, d = Math.hypot(px, pz); if (d < far) { far = d; along = u * l + n * 0.37; side = Math.sign(px * dz - pz * dx); } }); return { far, along, side }; };
  const near = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < S + 2;
  const color = (x, z) => {
    const c = PINK_SNOW.clone().lerp(ROSE, smooth(0.42, 0.78, fbm(x * 0.17 + 20, z * 0.17 + 20)) * 0.85).lerp(VIOLET, smooth(0.36, 0.72, fbm(x * 0.2 + 3, z * 0.34 + 41)) * 0.85);
    c.lerp(C('#fff3fb'), smooth(0.66, 0.9, fbm(x * 1.7 + 2, z * 1.7 + 60)) * 0.35);
    // In some places the snow is pressed flat, and the cells show.
    const fx = x + half, fz = z + half, line = Math.min(Math.abs(fx - Math.round(fx)), Math.abs(fz - Math.round(fz))), flat = smooth(0.44, 0.6, fbm(x * 0.42 + 31, z * 0.42 + 2));
    if (Math.abs(x) < half && Math.abs(z) < half) c.lerp(BLUE_SNOW, flat * 0.42).lerp(LINE, flat * 0.45 * smooth(0.04, 0.014, line));
    if (near(x, z)) {
      const { far, along, side } = wayAt(x, z), edgeOf = far + 0.2 * (fbm(x * 4, z * 4) - 0.5);
      c.lerp(C('#bba8de'), smooth(0.66, 0.34, edgeOf) * 0.6);
      // Footprints: left and right in turn.
      const step = along * 2.1, k = Math.floor(step), q = step - k - 0.5, foot = Math.hypot(q / 0.33, (far * side - (k % 2 ? 0.16 : -0.16)) / 0.085);
      c.lerp(C('#8c7fd0'), smooth(1.1, 0.75, foot) * smooth(0.6, 0.3, far) * 0.75);
    }
    // Warm light in front of the house.
    c.lerp(WARM, smooth(5.4, 0.2, Math.hypot((x - HOUSE) * 0.8, z + 10.8)) * 0.75);
    const p = pond(x, z);
    c.lerp(C('#fff0fa'), smooth(1.16, 1.04, p) * 0.8);
    if (p < 1.06) { const s = Math.sin((x - z) * 2.0 + 0.8), k = stones(x * 0.36 + 9, z * 0.36 + 9, 1.4); c.lerp(C('#6db4ec').lerp(C('#c4e8fb'), clamp((s > 0.84 ? 0.7 : 0.1) + smooth(0.04, 0.01, k.line) * 0.6 + smooth(0.75, 1, p) * 0.35)), smooth(1.03, 0.98, p)); }
    return c;
  };
  const n = 460;
  b.sheet(n, n, (u, v) => { const x = (v - 0.5) * 2 * S, z = (u - 0.5) * 2 * S; return [x, 0.012 * (fbm(x * 1.6 + 9, z * 1.6 + 9) - 0.5) - 0.006 + hill(x, z) - 0.03 * smooth(1.06, 0.95, pond(x, z)), z]; }, (u, v) => color((v - 0.5) * 2 * S, (u - 0.5) * 2 * S), { up: true });
  const turnOf = (q) => -q * PI * 2;
  b.sheet(560, 80, (q, k) => { const a = turnOf(q), R = reach(a), r = mix(inner, R, k), x = Math.cos(a) * r, z = Math.sin(a) * r, inside = Math.max(Math.abs(x), Math.abs(z)) < S ? 0.015 : 0; return [x, hill(x, z) * smooth(1, 0.8, k) - 0.012 - inside - 0.2 * smooth(0.86, 1, k) ** 2, z]; }, (q, k) => { const a = turnOf(q), r = mix(inner, reach(a), k); return color(Math.cos(a) * r, Math.sin(a) * r); }, { up: true });
  b.sheet(560, 14, (q, k) => { const a = turnOf(q), wave = 0.05 * Math.sin(a * 81) + 0.05 * Math.sin(a * 49 + 2), r = reach(a) + 0.09 * Math.sin(k * PI) - 0.14 * k + wave * k; return [Math.cos(a) * r, -0.21 - k * 0.95, Math.sin(a) * r]; }, (q, k) => { const a = turnOf(q), crack = Math.sin(a * 111 + Math.sin(k * 7) * 0.8); return C('#efc9ec').lerp(C('#7a86e0'), smooth(0.1, 0.9, k)).lerp(C('#c9d3f6'), crack > 0.75 ? 0.6 : 0); }, { flip: true });
  for (let k = 0; k < 22; k++) { const a = k * 0.2856 + 0.25, r = reach(a) + rr(0.7, 1.5), s = rr(0.25, 0.6); b.at(Math.cos(a) * r, -1.08, Math.sin(a) * r, rr(0, 3), s, () => { b.cyl(0.95, 1.05, 0.3, (x, y, z, nx, ny) => (ny > 0.5 ? '#f1cdea' : '#8f9ae6'), [0, 0, 0], { seg: 7, vary: 0 }); }); }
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

/** A gold lock with a heart. It hangs on the presents that must wait. */
export function lock(b) {
  b.tube([[-0.3, 0.5, 0], [-0.3, 0.86, 0], [-0.2, 1.1, 0], [0, 1.19, 0], [0.2, 1.1, 0], [0.3, 0.86, 0], [0.3, 0.5, 0]], 0.085, '#c3cbe2', { n: 60, seg: 20, vary: 0 });
  b.box(0.98, 0.78, 0.36, (x, y) => C('#f2a92e').lerp(C('#ffd566'), smooth(-0.3, 0.36, y)), [0, 0.32, 0], { round: 0.14, seg: 14, vary: 0 }); b.box(0.8, 0.6, 0.02, '#ffcb4d', [0, 0.32, 0.18], { round: 0.009, vary: 0 });
  const h = new T.Shape(); h.moveTo(0, -0.17); h.bezierCurveTo(-0.31, 0.06, -0.14, 0.26, 0, 0.11); h.bezierCurveTo(0.14, 0.26, 0.31, 0.06, 0, -0.17); b.slab(h, 0.03, '#a8352c', { p: [0, 0.3, 0.18], bevel: 0.015, vary: 0 });
}

/** Columns of blue ice with snow and small fir trees: the left side of the place of the presents. */
export function iceCliffs(b) {
  for (const [x, z, r, h, tree] of [[-1.7, -0.7, 0.8, 5.2, 0.8], [-0.75, -0.9, 0.62, 4.0, 0], [-1.25, 0.1, 0.7, 3.5, 0.66], [-0.2, -0.45, 0.55, 2.7, 0.56], [-1.9, 0.75, 0.75, 2.6, 0], [-0.75, 0.6, 0.6, 1.9, 0], [0.4, 0.1, 0.5, 1.45, 0], [-1.3, 1.35, 0.7, 1.2, 0.6], [0.05, 1.0, 0.55, 0.85, 0], [0.9, 0.7, 0.42, 0.55, 0]]) {
    b.at(x, 0, z, x * 5 + z, 1, () => {
      b.cyl(r * 0.94, r * 1.06, h, (px, y, pz) => { const q = stones(Math.atan2(pz, px) * 0.9 + x * 3 + 20, y * 0.55 + 9, 1.6); return C('#4f7fd6').lerp(C('#a9d6fb'), clamp(0.18 + 0.34 * q.id + smooth(0.08, 0.02, q.line) * 0.55 + 0.35 * smooth(-h / 2, h / 2, y))); }, [0, h / 2, 0], { seg: 7, rows: 40, vary: 0.02, keepNormals: false });
      cap(b, 0, h, 0, r * 1.03, 0.24); for (let k = 0; k < 9; k++) { const a = k * 0.7; b.ball(r * (0.2 + 0.06 * Math.sin(k * 2.7)), SNOW, [Math.cos(a) * r * 0.9, h - 0.05 - 0.05 * Math.sin(k * 1.9), Math.sin(a) * r * 0.9], { s: [1, 1.25, 1], seg: 16, rows: 12, vary: 0 }); }
      if (tree) b.at(0, h + 0.05, 0, 0, tree, () => RIM_MODELS.spruce(b));
    });
  }
}
