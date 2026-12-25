// The model of the village. u goes away from the home, and v goes to the right.
// A tall map shows u from the bottom to the top. A wide map shows u from the left to the right.
// The village is a set of groups, so that the tool can draw a state (a broken roof, clouds) or a close view.

import * as T from 'three';
import { V, C, Build, rnd, rr, pickOf, clamp, mix, smooth, fbm, noise, reseed, leaves } from './lib.js';
import * as N from './nature.js';
import * as H from './houses.js';
import * as K from './people.js';
import { library } from './books.js';

const RIGHT = Math.PI / 2;
/** The names of the places. label: the point of the name on the map. Two points: the first for a tall map, the second for a wide map. */
export const PLACES = {
  home: [4.2, -2.6], garden: [3.2, 5.6], library: [[9.0, 7.6], [11.8, 11.6]], dinh: [12.4, -4.0], banyan: [[17.2, 6.6], [15.0, 6.6]], market: [26.3, -5.6], bridge: [25.4, 1.6],
  school: [34.4, -5.2], workshop: [34.6, 6.2], car: [42.4, 6.4], rong: [47.6, 7.4], field: [47.2, -5.6], sign: [2.6, 1.4],
};
/** The points where the child walks, and the ways between them. */
export const STOPS = {
  start: [1.6, 0.4], home: [3.1, -1.2], garden: [5.4, 2.6], turn: [9, 2.6], library: [[8.75, 5.2], [8.9, 7.4]], yard: [13.0, 2.0], dinh: [12.4, -1.4], tree: [16.6, 2.2], banyan: [15.6, 3.8],
  bank: [25.2, 1.6], market: [25.6, -1.6], bridge: [28.6, 1.6], far: [32.4, 1.5], cross: [34.2, 1.2], school: [34.0, -2.0], workshop: [34.4, 4.0],
  road: [42.4, 1.4], car: [42.2, 3.2], field: [45.4, 0.0], hill: [46.6, 3.2], rong: [47.0, 4.4],
};
export const WAYS = [['start', 'home'], ['start', 'garden'], ['garden', 'turn'], ['home', 'turn'], ['turn', 'library'], ['turn', 'yard'], ['yard', 'dinh'], ['yard', 'tree'], ['tree', 'banyan'], ['tree', 'bank'], ['bank', 'market'], ['bank', 'bridge'],
  ['bridge', 'far'], ['far', 'cross'], ['cross', 'school'], ['cross', 'workshop'], ['cross', 'road'], ['road', 'car'], ['road', 'field'], ['road', 'hill'], ['hill', 'rong']];

const PATHS = [[[1.0, 0.6], [3.2, 0.2], [9, 2.6], [13.2, 2.0], [18, 2.2], [22, 1.8], [25.6, 1.6]], [[12.6, 2.0], [13.4, -3.8]], [[9.0, 2.6], [8.8, 5.0], [8.75, 9.0]], [[31.6, 1.6], [34, 1.2], [38, 0.9], [42.5, 1.4], [47, 3.4], [48.5, 5.4]], [[34, 1.2], [34.2, -4.2]], [[35.2, 1.2], [35.4, 5.4]], [[45.5, 2.6], [47, -2]]];
const river = (v) => 28.6 + 1.5 * Math.sin(v * 0.24 + 0.5);
const half = (v) => 2.75 + 0.35 * Math.sin(v * 0.6);
const shore = (u, v) => Math.abs(u - river(v)) - half(v);
const road = (u, v) => Math.abs(u - 43.9 - 0.5 * Math.sin(v * 0.2));
const paddy = (u, v) => u > 46.4 && u < 56 && v < 1.6 && v > -17;
const path = (u, v) => {
  let d = 99;
  for (const p of PATHS) for (let i = 0; i + 1 < p.length; i++) { const [a, b] = p[i], [c, e] = p[i + 1]; const du = c - a, dv = e - b; const t = clamp(((u - a) * du + (v - b) * dv) / (du * du + dv * dv)); d = Math.min(d, Math.hypot(u - a - du * t, v - b - dv * t)); }
  return d + (noise(u * 1.7, v * 1.7) - 0.5) * 0.35;
};
export const height = (u, v) => {
  const hill = 1.7 * Math.exp(-(((u - 49.5) / 4.2) ** 2 + ((v - 7.2) / 5.2) ** 2));
  const base = 0.16 * (fbm(u * 0.23 + 3, v * 0.23) - 0.5) * 2 * smooth(0.5, 4, shore(u, v));
  return mix(-1.0, base * (1 - 0.8 * smooth(1.6, 0.8, path(u, v))), smooth(-0.6, 0.9, shore(u, v))) + hill + (paddy(u, v) ? -0.12 : 0) + smooth(57, 72, u) * 1.5;
};

/** The six beds of the garden, and the plants on them. The front beds (0, 1, 2) are empty on the first day. */
const bedAt = (n) => [-1.9 + (n % 3) * 1.9, 1.35 - Math.floor(n / 3) * 2.1];
const CROPS = [
  (b, X, Z) => { for (let w = 0; w < 6; w++) b.cone(0.035, 0.36, '#5fa04a', [X + Math.cos(w) * 0.07, 0.56, Z + Math.sin(w) * 0.07], { seg: 5, r: [Math.sin(w) * 0.5, 0, -Math.cos(w) * 0.5] }); b.cyl(0.095, 0.08, 0.15, '#f08a34', [X, 0.41, Z], { seg: 12 }); },
  (b, X, Z, k) => { b.cyl(0.018, 0.018, 0.75, '#c9a56a', [X, 0.72, Z], { seg: 5 }); leaves(b, X, 0.68, Z, 0.2, { n: 40, size: 0.16 }); for (let w = 0; w < 3; w++) b.ball(0.085, '#e2452f', [X + Math.cos(w * 2 + k) * 0.17, 0.6 + w * 0.09, Z + 0.15], { seg: 12, rows: 9 }); },
  (b, X, Z, k, q) => { if ((k + q) % 2) return; b.ball(0.23, (px, py, pz) => (Math.sin(Math.atan2(pz, px) * 8) > 0.2 ? '#2f7a43' : '#7dba57'), [X, 0.5, Z], { seg: 32, rows: 16, s: [1.15, 0.95, 1] }); leaves(b, X + 0.2, 0.42, Z + 0.1, 0.13, { n: 24, size: 0.16, core: false }); },
  (b, X, Z) => { b.tube([[X, 0.3, Z], [X + 0.03, 0.8, Z], [X, 1.25, Z + 0.03]], 0.028, '#79a94a', { n: 5, seg: 6 }); for (let w = 0; w < 9; w++) b.ball(0.1, '#f7b92f', [X + Math.cos(w * 0.7) * 0.15, 1.27 + Math.sin(w * 0.7) * 0.15, Z + 0.06], { seg: 9, rows: 6, s: [1, 1, 0.4] }); b.ball(0.1, '#7a4a2a', [X, 1.27, Z + 0.09], { s: [1, 1, 0.5], seg: 12, rows: 8 }); leaves(b, X, 0.6, Z, 0.14, { n: 14, size: 0.24, core: false }); },
  (b, X, Z) => leaves(b, X, 0.48, Z, 0.21, { n: 60, size: 0.16, low: '#3f7f4a', high: '#b8dc7a' }),
  (b, X, Z) => { b.tube([[X, 0.3, Z], [X + 0.02, 0.7, Z], [X, 1.1, Z]], 0.03, '#7fa84a', { n: 5, seg: 6 }); for (let w = 0; w < 5; w++) { const a = w * 2.4; b.tube([[X, 0.5 + w * 0.12, Z], [X + Math.cos(a) * 0.22, 0.75 + w * 0.12, Z + Math.sin(a) * 0.22], [X + Math.cos(a) * 0.42, 0.6 + w * 0.12, Z + Math.sin(a) * 0.42]], (t) => 0.035 * (1.1 - t), '#79b04b', { n: 5, seg: 5 }); } b.ball(0.075, '#f3cf4a', [X + 0.07, 0.8, Z + 0.06], { s: [1, 2.1, 1], seg: 10, rows: 8 }); },
];
/** The plants of one bed. which: 'all', 'one' (the plant in the middle), or 'rest' (all but this one). */
function crop(b, n, which = 'all') {
  const [x, z] = bedAt(n);
  for (let q = 0; q < 3; q++) for (let k = 0; k < 3; k++) { const middle = q === 1 && k === 1; if (which !== 'all' && middle !== (which === 'one')) continue; reseed(100 + n * 10 + q * 3 + k); CROPS[n](b, x - 0.45 + k * 0.45, z - 0.42 + q * 0.42, k, q); }
}
export const PLANTS = ['carrot', 'tomato', 'melon'];
export const WEEDS = [[-2.2, 1.6], [-1.3, 1.0], [0.05, 1.75], [1.75, 0.95], [2.4, 1.75]];
function weed(b, n) {
  const [x, z] = WEEDS[n];
  reseed(200 + n);
  for (let k = 0; k < 34; k++) { const a = rr(0, 6.28), r = 0.34 * Math.sqrt(rnd()); b.cone(0.045, rr(0.5, 0.95), pickOf(['#a9b45a', '#93a94c', '#b9b765', '#8a9f47']), [x + Math.cos(a) * r, 0.62, z + Math.sin(a) * r * 0.7], { seg: 5, r: [Math.sin(a) * r * 1.9, 0, -Math.cos(a) * r * 1.9] }); }
}

/**
 * people: the functions that draw the people and the animals. The pictures of Tết give other ones.
 * sign: false takes away the sign and the bush in front of the house, to make a place for the family.
 */
export function makeVillage({ wide = false, people = K, sign = true } = {}) {
  const W = (u, v) => (wide ? [u - 28, v * 1.02] : [v, 24 - u]);
  const g = height;
  let B;
  const put = (u, v, fn, ry = 0, s = 1, dy = 0) => { const [x, z] = W(u, v); B.at(x, g(u, v) + dy, z, ry, s, fn); };
  const spot = (u, v, dy = 0) => { const [x, z] = W(u, v); return [x, g(u, v) + dy, z]; };
  const across = wide ? RIGHT : 0;
  const make = {};
  const group = (name, fn, seed = 11) => { make[name] = () => { reseed(seed); B = new Build(); fn(); return B; }; };

  group('ground', () => {
    const U0 = wide ? -26 : -10, U1 = wide ? 90 : 80, V0 = wide ? -60 : -40, V1 = wide ? 36 : 40, st = 0.3;
    const nu = Math.round((U1 - U0) / st), nv = Math.round((V1 - V0) / st), at = (a, b) => [U0 + a * (U1 - U0), V0 + b * (V1 - V0)];
    const grass = [C('#8ab868'), C('#a5cb78'), C('#c2da90')], dirt = C('#e3cda2'), dirt2 = C('#cdb083'), mud = C('#b89d74'), stone = C('#cbbca2');
    B.sheet(nu, nv, (a, b) => { const [u, v] = at(a, b); const [x, z] = W(u, v); return [x, height(u, v), z]; }, (a, b) => {
      const [u, v] = at(a, b), f = fbm(u * 0.35, v * 0.35 + 20), d = path(u, v);
      const c = f < 0.5 ? grass[0].clone().lerp(grass[1], f * 2) : grass[1].clone().lerp(grass[2], f * 2 - 1);
      c.lerp(dirt2, smooth(1.05, 0.7, d) * 0.7); c.lerp(dirt, smooth(0.85, 0.5, d)); c.lerp(stone, smooth(1.35, 1.05, road(u, v))); c.lerp(mud, smooth(0.75, 0.1, shore(u, v)));
      if (paddy(u, v)) c.lerp(C('#a99a6c'), 0.8);
      return c;
    }, { up: true });
  });
  // The water: darker in the middle, with light lines.
  group('water', () => {
    const V0 = wide ? -60 : -40, V1 = wide ? 36 : 40;
    B.sheet(190, 26, (a, b) => { const v = V0 + a * (V1 - V0), u = river(v) + (b * 2 - 1) * (half(v) + 0.9); const [x, z] = W(u, v); return [x, -0.38, z]; }, (a, b) => C('#6db4b4').lerp(C('#b5dcc6'), smooth(0.4, 0.95, Math.abs(b * 2 - 1))).lerp(C('#5ba1ab'), 0.35 * noise(a * 60, b * 6)), { up: true });
    for (let k = 0; k < 250; k++) { const v = rr(V0, V1), q = rr(-0.85, 0.85), u = river(v) + q * half(v), L = rr(0.25, 0.9), w = rr(0.012, 0.03); B.sheet(8, 1, (a, b) => { const [x, z] = W(u + 0.07 * Math.sin(a * 6.3) + (b - 0.5) * 2 * w * Math.sin(Math.PI * a), v + (a - 0.5) * L); return [x, -0.365, z]; }, () => C('#d9f3e6'), { up: true }); }
    for (const [u, v, o] of [[31.0, -11.2, 1], [30.4, -10.2, 0], [26.6, 9.0, 1], [27.4, 10.4, 1], [31.3, 4.0, 1], [28.6, 4.3, 0], [31.6, -1.4, 0]]) { const [x, z] = W(u, v); N.lotus(B, x, -0.38, z, 1.05, !!o); }
  }, 12);

  // The home. The first day: four holes in the roof.
  const atHome = (fn) => put(6.5, -3.0, fn, 0.16, 0.88);
  group('home', () => atHome(() => H.home(B)));
  group('homeBroken', () => atHome(() => H.home(B, { broken: true })));
  for (const id of Object.keys(H.HOLES)) group(`roof-${id}`, () => atHome(() => H.roofPart(B, id)));
  // The garden. The first day: weeds, and three beds with one plant only.
  const atGarden = (fn) => put(5.6, 5.6, fn, -0.05, 0.92);
  const beds = (dry) => { for (let n = 0; n < 6; n++) { const [x, z] = bedAt(n); B.box(1.6, 0.34, 1.5, '#9a6b45', [x, 0.12, z], { round: 0.1 }); B.box(1.42, 0.12, 1.3, dry && n < 3 ? '#8d6a48' : '#6f4a31', [x, 0.27, z], { round: 0.06 }); for (let q = 0; q < 3; q++) B.box(1.3, 0.1, 0.24, dry && n < 3 ? '#9a7650' : '#7f5638', [x, 0.33, z - 0.42 + q * 0.42], { round: 0.05 }); } };
  const around = [[-2.9, 2.5], [3.0, 2.5], [3.0, -2.4], [-2.9, -2.4], [-2.9, -0.7]];
  group('garden', () => atGarden(() => { H.fence(B, around); beds(false); for (let n = 0; n < 6; n++) crop(B, n); }));
  group('gardenBroken', () => atGarden(() => { H.fence(B, around); beds(true); for (let n = 0; n < 6; n++) crop(B, n, n < 3 ? 'one' : 'all'); }));
  PLANTS.forEach((id, n) => group(`plant-${id}`, () => atGarden(() => crop(B, n, 'rest'))));
  WEEDS.forEach((_, n) => group(`weed-${n + 1}`, () => atGarden(() => weed(B, n))));
  group('weeds', () => atGarden(() => WEEDS.forEach((_, n) => weed(B, n))));
  group('yard', () => {
    put(3.4, -6.6, () => { H.jar(B, 0, 0, 0, 0.95); H.jar(B, 0.95, 0, 0.35, 0.72, '#8a4f36'); });
    if (sign) put(3.5, 1.4, () => H.sign(B, 0, 0, 0, 0.1, 0.9));
    for (const [u, v, s, f] of wide ? [[17.4, 11.4, 1.35, true], [16.4, 12.8, 1.1], [18.8, 12.7, 1.2]] : [[7.6, 11.2, 1.35, true], [6.4, 12.4, 1.1], [9.2, 12.3, 1.2]]) N.banana(B, ...spot(u, v), s, f);
    N.palm(B, ...spot(10.6, -8.2), 6.4, 0.7, wide ? 2.6 : 2.4); N.palm(B, ...spot(2.6, -9.6), 5.6, 0.8, 0.3); N.tree(B, ...spot(12.0, -7.6), 1.25, { fruit: '#f2a93b', high: '#93bd4e' });
    for (const [u, v, s, f] of [[3.6, -4.4, 0.8, '#f0557a'], [3.9, -1.0, 0.7, '#ffcf4a'], ...(sign ? [[1.4, 4.2, 0.9, '#fff1d6']] : []), [1.0, -3.4, 1.0, '#f0557a']]) N.bush(B, ...spot(u, v), s, f);
    put(2.4, 3.1, () => { people.hen(B, 0, 0, 0, -0.9, 1.1); people.hen(B, 0.75, 0, 0.45, 0.6, 0.5, '#f3cf5a'); people.hen(B, 1.1, 0, 0.1, 1.4, 0.5, '#f3cf5a'); });
    put(3.1, -2.6, () => people.cat(B, 0, 0, 0, 0.4, 1.1));
  }, 21);

  // The library: a small house with an open front. Its roof is an open book.
  const [LU, LV] = wide ? [11.9, 9.6] : [10.9, 6.9];
  group('library', () => {
    put(LU, LV, () => library(B), wide ? 0 : -0.06, 0.78);
  }, 34);

  // The communal house, and its yard of bricks with the children of the village.
  group('dinh', () => {
    put(19.3, -4.4, () => H.dinh(B), 0.13, 0.84);
    put(14.2, -3.6, () => { for (let i = -10; i <= 10; i++) for (let j = -4; j <= 4; j++) B.box(0.4, 0.07, 0.4, pickOf(['#cf8060', '#c57556', '#d98f6e', '#bf6e50']), [i * 0.42, 0.05, j * 0.42], { round: 0.02, vary: 0.05 }); }, 0.13);
    N.tree(B, ...spot(14.6, -10.6), 1.3, { fruit: '#f2a93b' });
  }, 31);
  group('children', () => put(14.9, -3.0, () => {
    [['#4f9d86', 'tails'], ['#e2574a', 'tuft'], ['#8a68b8', 'bob'], ['#3f8fc0', 'short'], ['#f0a53c', 'bun']].forEach(([top, style], k) => { const a = -0.55 + k * 0.42; people.kid(B, Math.sin(a) * 2.5 - 0.2, 0.08, Math.cos(a) * 1.9 - 1.35, a + RIGHT, { top, style, arms: [0.4, 0.4], front: [1.1, 1.1], walk: k % 2 ? 0.16 : -0.16, dress: k === 0 || k === 4, low: k % 2 ? '#6b4a3a' : '#3b4a5a', mood: k % 2 ? 'smile' : 'open' }); });
  }, 0.1), 32);
  group('banyan', () => {
    N.banyan(B, ...spot(19.4, wide ? 6.7 : 7.4), 0.98);
    put(wide ? 14.6 : 17.4, wide ? 7.0 : 4.7, () => {
      B.cyl(0.5, 0.42, 0.42, '#b8b0a0', [0, 0.21, 0], { seg: 20 }); B.box(0.86, 0.07, 0.86, '#d9b479', [0, 0.46, 0], { round: 0.02 });
      for (let i = 0; i < 5; i++) { B.box(0.8, 0.012, 0.012, '#6b4a33', [0, 0.5, -0.34 + i * 0.17]); B.box(0.012, 0.012, 0.8, '#6b4a33', [-0.34 + i * 0.17, 0.5, 0]); }
      for (const [i, j, c] of [[1, 1, '#222'], [2, 1, '#fff'], [2, 2, '#222'], [3, 2, '#fff'], [1, 3, '#222']]) B.ball(0.065, c, [-0.34 + i * 0.17, 0.52, -0.34 + j * 0.17], { s: [1, 0.5, 1], seg: 12, rows: 8 });
      people.grandpa(B, 1.0, 0, -0.25, -1.1, 1.1); B.cyl(0.24, 0.2, 0.36, '#a87f4e', [-0.95, 0.18, 0.2], { seg: 12 });
      people.kid(B, -0.95, 0.02, 0.1, 1.2, { top: '#e88aa5', low: '#5a6a4a', hair: '#3a2a22', style: 'long', front: [0.9, 0.5] });
    });
  }, 33);

  // The canal: the bridge and the floating market. The first day: no planks, and no boats.
  const atBridge = (fn) => { const [x, z] = W(river(1.6), 1.6); B.at(x, 0.02, z, across, 1, fn); };
  group('bridge', () => atBridge(() => H.bridge(B)));
  group('bridgeBroken', () => atBridge(() => H.bridge(B, { parts: [] })));
  for (let n = 1; n <= 5; n++) group(`plank-${n}`, () => atBridge(() => H.bridge(B, { parts: [n], frame: false })));
  group('boats', () => {
    const wy = -0.36, boat = (u, v, ry, load, o) => { const [x, z] = W(u, v); H.boat(B, x, wy, z, ry + across, load, o); };
    boat(30.4, -6.6, 0.1, [['#f2b53a', '#e9a02f'], 0.13, true], { s: 1.05 }); boat(29.3, -2.7, -0.18, [['#e2452f', '#d63a2a', '#f07a3c'], 0.115, false], { s: 0.92, hull: '#76503a' }); boat(28.9, -9.7, 0.2, [['#4f9a4f', '#3f8a45'], 0.17, false], { s: 1.0 }); boat(30.6, 7.0, -0.12, null, { s: 1.0, pole: false, roof: true });
    const p = W(30.4, -7.75), q = W(29.3, -1.75), d = W(27.4, 5.2), e = W(27.0, 6.1);
    people.kid(B, p[0], wy + 0.05, p[1], wide ? 1.2 : 0.7, { hat: 'non', top: '#8a68b8', low: '#2f3640', s: 1.1, arms: [0.8, 0.4], front: [0.5, 0.7] }); people.kid(B, q[0], wy + 0.05, q[1], wide ? 0.9 : -0.5, { hat: 'non', top: '#d65a78', low: '#2f3640', arms: [0.4, 1.0], front: [0.6, 0.5] });
    people.duck(B, d[0], wy, d[1], 0.9); people.duck(B, e[0], wy, e[1], 1.2, 0.8);
  }, 41);
  group('pier', () => put(24.9, 8.4, () => { for (let k = 0; k < 7; k++) B.box(wide ? 0.34 : 1.3, 0.09, wide ? 1.3 : 0.34, pickOf(['#b5835a', '#a8744a']), [wide ? k * 0.38 : 0, 0.12, wide ? 0 : -k * 0.38], { round: 0.02 }); for (const s of [-1, 1]) B.cyl(0.08, 0.09, 1.4, '#7a4d31', [wide ? 2.2 : s * 0.55, -0.3, wide ? s * 0.55 : -2.2], { seg: 8 }); }), 42);

  // Beyond the canal: the school, the workshop, the road, the house on stilts, and the fields.
  group('school', () => {
    put(38.6, -5.0, () => H.school(B), 0.15, 0.86); put(35.0, -7.9, () => H.drum(B, 0, 0, 0, 1.0));
    put(35.0, -4.6, () => { people.kid(B, -0.6, 0, 0, 0.2, { top: '#ffffff', low: '#3f6fae', style: 'short', arms: [0.4, 2.4], walk: 0.12 }); people.kid(B, 0.7, 0, 0.3, -0.4, { top: '#ffffff', low: '#3f6fae', style: 'tails', arms: [0.5, 0.5], walk: -0.12, mood: 'open' }); });
  }, 51);
  group('workshop', () => {
    put(37.6, 6.4, () => H.workshop(B), -0.18, 0.95); put(34.9, 7.8, () => H.statue(B, 0, 0, 0, 1.15), -0.2);
    put(35.0, 3.7, () => { B.geo(new T.DodecahedronGeometry(0.42, 0), '#dcdad2', { p: [0, 0.25, 0], keepNormals: false }); B.geo(new T.DodecahedronGeometry(0.28, 0), '#cfccc2', { p: [0.55, 0.16, 0.25], keepNormals: false }); });
  }, 52);
  group('car', () => {
    const [x, z] = W(43.8, 7.0); H.car(B, x, g(43.8, 7.0) + 0.03, z, across);
    const [x2, z2] = W(42.0, 4.0); B.at(x2, g(42, 4), z2, 0.1, 1, () => { B.cyl(0.05, 0.05, 1.8, '#e8e2d2', [0, 0.9, 0], { seg: 8 }); B.cyl(0.38, 0.38, 0.07, '#3f7fb5', [0, 1.85, 0], { seg: 24, r: [RIGHT, 0, 0] }); B.box(0.36, 0.2, 0.05, '#fff', [0, 1.87, 0.03], { round: 0.04 }); B.box(1.5, 0.1, 0.4, '#a8744a', [1.2, 0.42, 0], { round: 0.03 }); for (const s of [-0.55, 0.55]) B.box(0.1, 0.4, 0.34, '#7a4d31', [1.2 + s, 0.2, 0]); });
  }, 53);
  group('rong', () => { put(50.0, 7.0, () => H.rong(B), -0.2, 0.82); put(46.7, 4.6, () => H.drum(B, 0, 0, 0, 0.9)); }, 54);
  group('field', () => {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
      const u0 = 46.8 + i * 3.1, v0 = -16.6 + j * 4.55, y = height(u0 + 1.4, v0 + 2); if (j === 3 && i === 0) continue;
      const [ax, az] = W(u0 + 1.42, v0 + 2.1), col = [['#bfda80', '#aed06e'], ['#9cc968', '#b0d579'], ['#ecd888', '#e0c871']][(i + j) % 3];
      B.box(wide ? 2.8 : 4.2, 0.05, wide ? 4.2 : 2.8, '#a9cfae', [ax, y + 0.03, az], { round: 0.02 });
      for (let a = 0; a < 9; a++) for (let b = 0; b < 17; b++) { const [x, z] = W(u0 + 0.18 + a * 0.31 + rr(-0.03, 0.03), v0 + 0.15 + b * 0.245 + rr(-0.03, 0.03)); for (let k = 0; k < 3; k++) B.cone(0.055, rr(0.36, 0.52), pickOf(col), [x + rr(-0.05, 0.05), y + 0.22, z + rr(-0.05, 0.05)], { seg: 4, r: [rr(-0.3, 0.3), 0, rr(-0.3, 0.3)], open: true }); }
      for (const [du, dv, l, wideOne] of [[-0.12, 2.1, 4.6, 1], [1.4, -0.12, 3.1, 0]]) { const [x, z] = W(u0 + du, v0 + dv); const alongX = wide ? !wideOne : wideOne; B.box(alongX ? l : 0.3, 0.3, alongX ? 0.3 : l, '#a9bd62', [x, height(u0, v0) + 0.06, z], { round: 0.12 }); }
    }
    const [x, z] = W(46.2, -2.2); people.kid(B, x, g(46.2, -2.2), z, 2.6, { top: '#4f9d86', low: '#6b4a3a', arms: [0.3, 2.6], style: 'short' });
    put(45.9, -8.4, () => { people.buffalo(B, 0, 0, 0, 1.15, 1.1); if (!people.rider) people.kid(B, 0.05, 0.9, 0, 1.15, { hat: 'non', top: '#7a5a3a', low: '#3b2f28', s: 0.95 }); });
  }, 55);
  group('kites', () => {
    const y = 8.4, [x, z] = W(51, -5.2), h = W(46.2, -2.2), [x3, z3] = W(56, -9.6);
    people.kite(B, x, y, z, 0.2, 1.7, '#e2503c', '#ffd24a'); B.tube([[h[0] + 0.3, 1.9, h[1]], [(x + h[0]) / 2 + 0.3, 4.4, (z + h[1]) / 2], [x, y - 0.4, z]], 0.018, '#fff7e0', { n: 14, seg: 4 }); people.kite(B, x3, y + 1.6, z3, -0.2, 1.3, '#3f8fc0', '#fff3d6');
  }, 56);

  // The plants around the village.
  const palms = [[13.8, 10.6, 6.6], [23.6, -9.6, 6.2], [24.2, 11.4, 5.4], [33.6, -10.2, 6.4], [41.4, -10.4, 6.0], [40.4, 12.6, 6.6], [33.4, 10.8, 5.8], [41.6, 14.6, 5.8]];
  const bushes = [[12.4, 5.4, 0.8, '#f0557a'], [23.9, 3.9, 0.7, '#ffcf4a'], [16.4, 3.9, 0.6, null], [23.6, -0.3, 0.8, '#fff1d6'], [33.2, 3.0, 0.7, '#f0557a'], [33.0, -2.4, 0.7, '#ffcf4a'], [33.6, 9.2, 0.9, null], [40.8, 3.4, 0.8, '#fff1d6'], [12.6, -9.0, 0.9, null], [9.0, 3.9, 0.6, '#ffcf4a']];
  const side = (u, i) => (i ? u > 30 : u <= 30);
  [0, 1].forEach((i) => group(i ? 'plantsFar' : 'plantsNear', () => {
    for (const [u, v, h] of palms) if (side(u, i) && !(wide && v > 9)) N.palm(B, ...spot(u, v), h, rr(0.5, 1), rr(0, 6.28));
    for (const [u, v, s, f] of bushes) if (side(u, i)) N.bush(B, ...spot(u, v), s, f);
    if (i) { N.bamboo(B, ...spot(41.2, -1.6), 9, 3.8); N.tree(B, ...spot(41.5, -8.0), 1.3, { high: '#8fbb4c' }); N.tree(B, ...spot(47.4, 11.6), 1.25, { fruit: '#e2574a' }); } else N.bamboo(B, ...spot(22.4, -10.8), 15, 4.4);
    for (let k = 0; k < (wide ? 90 : 74); k++) {
      const s = rnd() < 0.5 ? -1 : 1, u = rr(wide ? -16 : -5, 58), v = s * rr(s > 0 && wide ? 14 : 13.4, 31), q = rnd(); if (wide && s > 0 && v < 19 && (u < 12 || u > 44)) continue; if (!side(u, i) || shore(u, v) < 0.9 || road(u, v) < 1.6 || (paddy(u, v) && v > -17)) continue;
      if (q < 0.42) N.palm(B, ...spot(u, v), rr(4.8, 7), rr(0.4, 1)); else if (q < 0.72) N.tree(B, ...spot(u, v), rr(1.1, 1.6), { high: pickOf(['#9cc457', '#86b54b', '#b4cc5e']) }); else if (q < 0.86) N.banana(B, ...spot(u, v), rr(1, 1.4)); else N.bush(B, ...spot(u, v), rr(1, 1.5));
    }
    if (i) for (let k = 0; k < 46; k++) { const v = rr(-32, 32), u = rr(57.5, 66); N.tree(B, ...spot(u, v), rr(1.3, 2.1), { low: '#4a7f5a', high: pickOf(['#9cc06a', '#8ab565']) }); }
  }, 61 + i));
  const busy = (u, v) => path(u, v) < 0.95 || shore(u, v) < 0.7 || road(u, v) < 1.45 || paddy(u, v) || (Math.abs(u - 6.4) < 3.6 && Math.abs(v + 3) < 4) || (Math.abs(u - 5.6) < 2.6 && Math.abs(v - 5.6) < 3) || (u > 11.8 && u < 16 && v > -8.6 && v < 1.2) || (Math.abs(u - LU) < 2.3 && Math.abs(v - LV) < 2.9);
  group('grass', () => {
    for (let k = 0; k < 9500; k++) {
      const u = rr(wide ? -14 : -6, 62), v = rr(-26, 26); if (busy(u, v)) continue; const p = spot(u, v), col = C(pickOf(['#86b75f', '#9cc56f', '#b3d085', '#7aab58']));
      if (rnd() < 0.05) { B.cyl(0.012, 0.012, 0.24, '#79a94a', [p[0], p[1] + 0.12, p[2]], { seg: 4 }); B.ball(0.075, pickOf(['#ffffff', '#ffd84a', '#f58aa8', '#ffffff']), [p[0], p[1] + 0.27, p[2]], { seg: 7, rows: 5, s: [1, 0.6, 1] }); } else for (let q = 0; q < 3; q++) { const h = rr(0.12, 0.27), a = rr(0, 6.28), lean = rr(-0.05, 0.05); B.sheet(1, 1, (s, t) => [p[0] + (s - 0.5) * 0.07 * (1.1 - t) * Math.cos(a) + t * lean + q * 0.05, p[1] + t * h, p[2] + (s - 0.5) * 0.07 * (1.1 - t) * Math.sin(a)], (s, t) => col.clone().multiplyScalar(0.85 + 0.25 * t), { up: true }); }
    }
    for (let k = 0; k < 60; k++) { const v = rr(-26, 26), s = rnd() < 0.5 ? -1 : 1, u = river(v) + s * (half(v) + rr(0.05, 0.4)); if (Math.abs(v - 1.6) < 1.6) continue; const p = spot(u, v); if (rnd() < 0.5) B.geo(new T.DodecahedronGeometry(rr(0.12, 0.3), 1), pickOf(['#b9b3a4', '#a9a595', '#c8c1af']), { p: [p[0], p[1] + 0.03, p[2]], s: [1.2, 0.7, 1] }); else for (let q = 0; q < 7; q++) B.cone(0.03, rr(0.5, 0.9), pickOf(['#7fa84a', '#96ba57']), [p[0] + rr(-0.15, 0.15), p[1] + 0.35, p[2] + rr(-0.15, 0.15)], { seg: 4, r: [rr(-0.25, 0.25), 0, rr(-0.25, 0.25)] }); }
  }, 71);
  // Clouds cover the places that are not open.
  group('clouds', () => {
    const puff = (u, v, y, r) => { const [x, z] = W(u, v); B.geo(new T.IcosahedronGeometry(r, 4), () => '#e2e9f1', { p: [x, y, z], s: [1.25, 0.72, 1], vary: 0 }); };
    for (let k = 0; k < 230; k++) { const u = rr(33.6, wide ? 66 : 62), v = rr(-24, 24); puff(u, v, rr(0.1, 1.3) + (u - 32) * 0.05, rr(1.5, 2.7)); }
    for (let k = 0; k < 88; k++) puff(32.9 + rr(0, 1.1), -24 + k * 0.55, rr(0.1, 0.5), rr(0.8, 1.35));
    // High clouds around the houses, so that no roof comes out.
    for (const [u, v, w, top, n] of [[37.2, -5, 5.0, 4.6, 34], [36.6, 6.2, 3.4, 4.0, 20], [43.0, 6.6, 2.4, 2.2, 8], [48.6, 7, 3.0, 8.4, 42], [34.6, -0.6, 0.7, 4.8, 9]]) for (let k = 0; k < n; k++) puff(u + rr(-0.4, 2.0), v + rr(-w, w), rr(0.8, top), rr(1.3, 2.1));
  }, 5);

  return { make, W, spot };
}
export { V, path, shore };
