// The village at Tết: where the things and the figures stand, and the cameras of the pictures.

import { Build, C, rr, mix, clamp, pickOf, reseed } from './lib.js';
import { boat } from './houses.js';
import { path, shore, height } from './village.js';
import * as M from './tet.js';
import * as F from './figures.js';

// ---- The figures ----

const silk = (top, more = {}) => ({ top, ...more });
export const boy = (top, o = {}) => (b) => F.person(b, { cloth: silk(top), hair: { wrap: top }, mood: 'laugh', ...o });
export const girl = (top, style, o = {}) => (b) => F.person(b, { cloth: silk(top), hair: { style, flower: true, ribbon: '#f0b42c' }, mood: 'laugh', ...o });
export const grandpa = (o = {}) => (b) => { F.person(b, { who: 'elder', cloth: { top: '#4a3a32', low: '#3a2e28', trim: '#c9a45c', kind: 'baba', print: false }, hair: { style: 'thin', color: '#e9e4da' }, mood: 'joy', beard: true, hands: [[-0.42, 1.02, 0.18], [0.36, 1.15, 0.3]], ...o }); F.scarf(b, 1.69 - (o.sit ? 0.89 : 0)); };
export const grandma = (o = {}) => (b) => F.person(b, { who: 'elder', cloth: { top: '#7a3f74', low: '#2a2326', kind: 'baba', print: false, trim: '#5a2c55' }, hair: { style: 'knot', color: '#8d857e' }, mood: 'joy', hands: [[-0.14, 1.12, 0.36], [0.14, 1.12, 0.36]], ...o });
/** The boy at the drum. k: which stick is up. */
export const drummer = (k = 0) => (b) => {
  M.drum(b, 0, 0, 0.58, 0, 0.78);
  const high = [-0.34, 1.2, 0.24], low = [0.2, 0.98, 0.36], flip = ([x, y, z]) => [-x, y, z], hands = k ? [flip(low), flip(high)] : [high, low];
  F.person(b, { cloth: { top: '#d42a22', low: '#f0a52a', kind: 'baba', print: false }, hair: { style: 'short' }, mood: 'laugh', hands });
  const sticks = [[[-0.34, 1.22, 0.26], [-0.22, 1.5, 0.56]], [[0.2, 0.99, 0.38], [0.12, 0.9, 0.76]]];
  for (const [p, q] of k ? sticks.map((l) => l.map(flip)) : sticks) b.tube([p, q], 0.02, '#e9d2a0', { n: 3, seg: 10 });
};
export const WHITE = ['#f3ead9', '#fffaf0', '#8a6a52'], BLACK = ['#4a3830', '#f3e6d0', '#221814'];

/** Things and figures for a picture of one thing: [function, the height of the view, the middle of the view, the angle]. */
export const TET_THINGS = {
  boy: [boy('#2563a8', { hands: [[-0.42, 1.22, 0.12], [0.3, 0.6, 0.08]] }), 2.05, 0.9, 0.2], girl: [girl('#d42a22', 'buns', { mood: 'smile', hands: [[-0.09, 0.78, 0.26], [0.09, 0.78, 0.26]] }), 2.05, 0.95, -0.2], braids: [girl('#1f9a82', 'braids', { hands: [[-0.36, 1.25, 0.1], [0.36, 1.25, 0.1]] }), 2.05, 0.9, 0.1],
  goat: [(b) => F.goat(b, { flower: true, turn: 0.35 }), 1.6, 0.68, 0.75], kid: [(b) => F.goat(b, { young: true, leap: 1, bell: false, coat: WHITE }), 1.5, 0.65, 0.7], soi: [(b) => F.puppy(b, { pose: 'run' }), 1.25, 0.5, 0.45], sit: [(b) => F.puppy(b, { pose: 'sit' }), 1.25, 0.5, -0.3],
  lion: [(b) => F.lion(b, { up: 0.15, step: 0.3, bend: 0.25, turn: 0.1 }), 4.0, 1.4, 0.6], ongdia: [(b) => F.ongDia(b), 2.9, 1.3, 0.15], grandpa: [grandpa(), 2.8, 1.25, 0.15], grandma: [grandma({ sit: true, hands: [[-0.3, 0.42, 0.34], [0.26, 0.4, 0.36]] }), 1.9, 0.75, -0.2], drummer: [drummer(), 2.4, 0.85, 0.5],
  rooster: [(b) => F.rooster(b, {}), 1.35, 0.55, 0.9], buffalo: [(b) => F.buffalo(b, { turn: 0.3 }), 2.8, 1.0, 0.8],
  mai: [(b) => M.mai(b, 0, 0, 0, 1, { gifts: 6 }), 3.5, 1.4], marigold: [(b) => M.marigold(b, 0, 0, 0), 1.25, 0.45], mum: [(b) => M.mum(b, 0, 0, 0), 1.4, 0.55], kumquat: [(b) => M.kumquat(b, 0, 0, 0), 2.6, 1.05], paperflower: [(b) => M.paperflower(b, 0, 0, 0), 3.3, 1.35],
  melons: [(b) => M.melons(b, 0, 0, 0), 1.8, 0.62], gate: [(b) => M.gate(b, b, 0, 0, 0, 0), 5.6, 2.2, 0.2], kettle: [(b) => M.kettle(b, b, 0, 0, 0), 2.4, 0.75], rack: [(b) => M.rack(b, 0, 0, 0, 0), 2.6, 0.9], lantern: [(b) => M.lantern(b, b, 0, 0.6, 0), 1.3, 0.55],
};

const WAY = [[1.0, 0.6], [3.2, 0.2], [9, 2.6], [13.2, 2.0], [18, 2.2], [22, 1.8], [25.6, 1.6]];
/** The middle of the street at u, and its direction. */
export const middle = (u) => { const i = clamp(WAY.findIndex(([q]) => q > u) - 1, 0, WAY.length - 2), [a, b] = WAY[i], [c, d] = WAY[i + 1]; return mix(b, d, (u - a) / (c - a)); };
/** The size of the flower pots and of the other things. Their models are larger than the real things. */
const S = { marigold: 0.62, mum: 0.7, kumquat: 0.84, melons: 0.58, mai: 1.02, paperflower: 0.98, kettle: 0.74, rack: 0.82, mat: 1 };

/** What each picture shows, and its camera: [u, v, y, the height of the view, up, around]. fine: how fine the figures are. */
const HOME = ['tetHome', 'lightHome'], FAMILY = ['tetFamily', 'lightFire'], OLD = ['boats', 'children', 'grass'];
export const TET_SHOTS = {
  map: { fine: 0.42, show: (all) => [...all.filter((n) => !['boats', 'children'].includes(n)), 'tetStreet', ...HOME, 'tetYard', 'tetBoats', 'tetMap', 'lightLanterns'] },
  street: { fine: 0.72, tall: [8.6, 2.35, 2.2, 9.0, 0.24, 0.05], wide: [8.6, 2.3, 1.75, 6.8, 0.22, 0.05], open: 0.075, sharp: [6.4, 2.3, 1.0], show: (all) => [...all.filter((n) => ![...OLD, 'home', 'garden', 'yard'].includes(n)), 'tetStreet', 'tetYard', 'tetBoats', 'tetLawn', 'tetBricks', 'lightLanterns'] },
  // The last evening as the background of a game: a large sky, and nobody at the fire.
  evening: { fine: 0.62, tall: [3.0, 2.75, 4.0, 14.4, 0.12, 0.0], wide: [3.0, 2.85, 3.3, 9.2, 0.12, 0.0], reach: 22, open: 0.03, sharp: [2.2, 2.2, 0.8], show: (all) => [...all.filter((n) => ![...OLD, 'kites', 'garden', 'banyan'].includes(n)), 'tetStreet', ...HOME, 'tetBoats', 'tetLawn', 'tetBricks', 'tetEvening', 'lightLanterns'] },
  night: { fine: 0.62, tall: [3.0, 2.0, 3.75, 10.3, 0.12, 0.0], wide: [3.0, 1.6, 2.7, 7.9, 0.12, 0.0], reach: 22, open: 0.05, sharp: [2.2, 2.2, 0.8], show: (all) => [...all.filter((n) => ![...OLD, 'kites', 'garden', 'banyan'].includes(n)), 'tetStreet', ...HOME, 'tetBoats', 'tetLawn', 'tetBricks', ...FAMILY, 'lightLanterns', 'lightSky'] },
};

/** The places at the fire, for the game of the last evening: [u, v]. */
export const EVENING_PLACES = {
  ong: [2.0, 0.15], ba: [1.8, 1.3], pot: [1.75, 2.75], be: [2.05, 4.0], chi: [1.6, 4.85], soi: [0.75, 3.75], de: [2.7, 5.9], decon: [0.95, 5.75], logs: [0.2, 1.35],
  mat: [1.85, 0.7], rack: [3.3, 1.35], rackTurn: 0.05, rackSize: 1.12, potSize: 0.8,
};
/** All the figures side by side, from the smallest to the largest: [name, place, angle, function]. */
export const SIZES = [
  ['rooster', -4.55, 0.5, (b) => F.rooster(b, {})], ['dog', -3.75, 0.35, (b) => F.puppy(b, { pose: 'stand' })], ['kid', -2.95, 0.6, (b) => F.goat(b, { young: true, bell: false, coat: WHITE })], ['goat', -1.8, 0.75, (b) => F.goat(b, { flower: true, turn: -0.3 })],
  ['small', -0.65, 0.1, girl('#d42a22', 'buns', { mood: 'smile', hands: [[-0.09, 0.78, 0.26], [0.09, 0.78, 0.26]] })], ['child', 0.35, 0.0, boy('#2563a8', { hands: [[-0.42, 1.22, 0.12], [0.3, 0.6, 0.08]] })], ['elder', 1.45, -0.1, grandpa()], ['lion', 3.35, 0.35, (b) => F.lion(b, { up: 0.05, step: 0.2, bend: 0.1 })], ['buffalo', 5.75, -0.55, (b) => F.buffalo(b, { turn: 0.2 })],
];

export function tetGroups(village) {
  const { spot } = village, groups = {}; village.casts = {};
  let B, L;
  /** A group with a second group for its light. The two groups come from the same function, so that the places agree. */
  const pair = (name, lightName, fn, seed) => {
    const run = (want) => () => { reseed(seed); B = new Build(); L = new Build(); fn(); return want === 'b' ? B : L; };
    groups[name] = run('b');
    if (lightName) groups[lightName] = run('l');
  };
  /** Figures: [size, u, v, angle, function, a height over the ground]. Each of them is one group. */
  const cast = (shot, list) => { village.casts[shot] = list.map(([size, u, v, ry, fn, dy = 0], i) => { const name = `figure-${shot}-${i}`; groups[name] = () => { B = new Build(); B.at(...spot(u, v, dy), ry, F.scaleOf(size), () => fn(B)); return B; }; return name; }); };
  const at = (u, v, dy = 0) => spot(u, v, dy);

  // The flower street goes from the garden to the bridge.
  pair('tetStreet', 'lightLanterns', () => {
    const kinds = [(p, s) => M.marigold(B, ...p, S.marigold * s), (p, s) => M.mum(B, ...p, S.mum * s), (p, s) => M.marigold(B, ...p, S.marigold * s, ['#ffcf14', '#ffdc3c']), (p, s) => M.mum(B, ...p, S.mum * s, ['#b5304f', '#ff86a6']), (p, s) => M.marigold(B, ...p, S.marigold * s, ['#ff6a14', '#ff8324'])];
    for (const q of [-1, 1]) for (let u = 9.7, k = 0; u < 24; u += 0.68, k++) {
      // The yard of the communal house stays open.
      if (q < 0 && u > 11.9 && u < 16.4) continue;
      kinds[(k + (q > 0 ? 2 : 0)) % 5](at(u, middle(u) + q * 1.36), 1.0 + rr(-0.05, 0.1)); if (k % 2) kinds[(k + 1) % 5](at(u + 0.3, middle(u) + q * 1.92), 1.05);
    }
    for (const [u, q] of [[14.6, 1], [20.4, -1], [23.0, 1]]) M.paperflower(B, ...at(u, middle(u) + q * 2.7), S.paperflower);
    for (const [u, q, s] of [[10.7, 1, 1.0], [10.9, -1, 0.92], [12.7, 1, 0.94], [18.2, -1, 1.05], [17.2, 1, 1.0], [20.9, 1, 1.0]]) M.mai(B, ...at(u, middle(u) + q * 2.75), S.mai * s, { gifts: 5 });
    for (const [u, q] of [[11.7, 1], [16.9, -1], [18.9, 1], [22.4, -1]]) M.kumquat(B, ...at(u, middle(u) + q * 2.5), S.kumquat);
    M.melons(B, ...at(15.6, middle(15.6) + 2.4), S.melons); M.melons(B, ...at(9.5, middle(9.5) - 2.75), S.melons);
    M.gate(B, L, ...at(9.0, middle(9.0)), 0, 0.96, 3.9); M.gate(B, L, ...at(23.9, middle(23.9)), 0, 0.9, 3.9);
    // Lanterns and small flags over the street.
    [11.4, 13.9, 16.4, 18.9, 21.4].forEach((u, k) => { const a = at(u, middle(u) - 1.7), b = at(u, middle(u) + 1.7); M.pole(B, ...a, 3.1); M.pole(B, ...b, 3.1); M.line(B, L, [a[0], a[1] + 3.0, a[2]], [b[0], b[1] + 3.0, b[2]], k % 2 ? 9 : 4, { flags: k % 2 === 1, s: k % 2 ? 0.9 : 0.72, sag: 0.4 }); });
  }, 301);

  // The house: lanterns at the edge of the roof, red papers on the posts, two mai trees, and flowers at the steps.
  pair('tetHome', 'lightHome', () => {
    const frame = [...at(6.5, -3.0), 0.16, 0.88];
    B.at(...frame, () => L.at(...frame, () => { for (const [k, x] of [-3.2, -1.15, 1.15, 3.2].entries()) M.lantern(B, L, x, 1.98, 2.85, 0.8, k % 3 ? '#f5a623' : '#d42a22'); }));
    B.at(...frame, () => { for (const q of [-1, 1]) M.paper(B, q * 0.66, 1.5, 2.64, 0.92); });
    M.mai(B, ...at(2.9, -6.3), S.mai * 1.12, { gifts: 7 }); M.mai(B, ...at(3.0, -0.45), S.mai * 0.84, { gifts: 6 });
    for (const [v, k] of [[-4.55, 0], [-4.05, 1], [-1.8, 1], [-1.3, 0]]) (k ? M.mum : M.marigold)(B, ...at(3.1, v), (k ? S.mum : S.marigold) * 1.1);
  }, 311);

  // The yard of the communal house: the pole, and flowers at the steps.
  pair('tetYard', null, () => {
    M.neu(B, B, ...at(12.9, -7.6), 8.2);
    for (const v of [-6.0, -5.3, -2.0, -1.3]) M.mum(B, ...at(16.0, v), S.mum * 1.15, v < -5 || v > -1.5 ? ['#e8a50e', '#ffe23c'] : ['#b5304f', '#ff86a6']);
    M.mai(B, ...at(15.9, -7.4), S.mai * 1.15, { gifts: 6 }); M.mai(B, ...at(15.9, 0.0), S.mai * 1.1, { gifts: 6 });
  }, 321);
  // The pot of bánh tét in front of the house.
  pair('tetMap', null, () => { M.kettle(B, B, ...at(1.2, -4.6), S.kettle); M.rack(B, ...at(1.4, -7.0), 0.2, S.rack); }, 331);
  cast('map', [
    ['lion', 13.9, -3.5, 0.5, (b) => F.lion(b, { up: 0.25, step: 0.3 })], ['dancer', 12.6, -1.8, -0.5, (b) => F.ongDia(b)], ['child', 15.0, -6.4, 0.6, drummer()],
    ['child', 12.4, -5.8, 1.0, girl('#1f9a82', 'braids', { hands: [[-0.36, 1.25, 0.1], [0.36, 1.25, 0.1]] })], ['child', 11.9, -4.6, 2.6, boy('#2563a8')], ['child', 13.7, -0.7, -1.1, girl('#e8477a', 'buns', { hands: [[-0.3, 0.6, 0.1], [0.36, 1.25, 0.1]] })],
    ['goat', 1.5, 6.4, -0.5, (b) => F.goat(b, { flower: true, turn: 0.3 })], ['kid', 0.4, 5.6, -0.2, (b) => F.goat(b, { young: true, leap: 1, bell: false, coat: WHITE })], ['goat', 31.2, 4.0, -0.8, (b) => F.goat(b, { coat: BLACK })],
    ['child', 1.5, 1.6, 0.3, boy('#f0a52a', { hair: { wrap: '#d42a22' }, hands: [[-0.3, 0.6, 0.08], [0.4, 1.24, 0.12]] })], ['dog', 1.2, 2.7, -0.1, (b) => F.puppy(b, { pose: 'stand' })], ['rooster', 2.2, -8.6, 0.7, (b) => F.rooster(b, {})],
  ]);

  // The boats bring flowers from the garden villages.
  pair('tetBoats', null, () => {
    const wy = -0.36, water = (u, v) => { const [x, , z] = at(u, v); return [x, wy, z]; };
    const load = (u, v, ry, fn, o) => { const p = water(u, v); boat(B, ...p, ry, null, { pole: false, ...o }); B.at(p[0], wy + 0.04, p[2], ry, 1, fn); };
    load(30.2, -7.2, 0.1, () => { for (let k = 0; k < 12; k++) M.marigold(B, -1.2 + (k % 6) * 0.42, 0.04, k < 6 ? -0.2 : 0.2, 0.6, k % 2 ? ['#ff8f12', '#ffa51f'] : ['#ffcf14', '#ffdc3c']); }, { s: 1.05 });
    load(29.0, -3.0, -0.16, () => { M.mai(B, -0.75, 0, 0, 0.7, { gifts: 0 }); M.mai(B, 0.15, 0, 0.05, 0.76, { gifts: 0 }); M.mum(B, 0.95, 0.04, 0, 0.6); }, { s: 1.0, hull: '#76503a' });
    load(28.4, -11.0, 0.15, () => { for (const x of [-0.9, -0.1, 0.7]) M.melons(B, x, 0, 0, 0.55); }, { s: 1.0 });
    load(29.4, 6.6, -0.1, () => { M.kumquat(B, -0.8, 0, 0, 0.7); M.kumquat(B, -0.1, 0, 0.05, 0.74); for (let k = 0; k < 3; k++) M.mum(B, 0.55 + k * 0.42, 0.04, 0, 0.55, ['#b5304f', '#ff86a6']); }, { s: 1.05 });
    const old = F.villagers({}); for (const [u, v, top, ry] of [[30.0, -8.9, '#8a68b8', 0.7], [28.8, -1.35, '#d65a78', -0.5], [29.3, 8.3, '#3f8a7a', -0.4]]) old.kid(B, ...water(u, v), ry, { hat: 'non', top, low: '#2f3640', arms: [0.8, 0.4], front: [0.5, 0.7] });
  }, 341);

  // The parade on the street: the lion comes to the child, and all that it passes dances.
  cast('street', [
    ['lion', 7.6, 2.05, -0.12, (b) => F.lion(b, { up: 0.3, step: 0.3, bend: 0.16, turn: 0.06 })], ['dancer', 6.9, 0.66, 0.35, (b) => F.ongDia(b, { feet: [[-0.2, 0, 0.05], [0.24, 0.22, 0.16]] })],
    ['goat', 5.9, 4.0, -0.75, (b) => F.goat(b, { flower: true, turn: 0.35 })], ['kid', 5.0, 2.95, -0.45, (b) => F.goat(b, { young: true, leap: 1, bell: false, coat: WHITE, turn: 0.25 }), 0.12], ['dog', 4.7, 1.45, 0.25, (b) => F.puppy(b, { pose: 'run', turn: -0.1 })],
    ['child', 7.7, -0.5, 0.5, drummer()], ['child', 8.3, -1.65, 0.55, boy('#2563a8', { hands: [[-0.36, 0.62, 0.1], [0.42, 1.22, 0.12]] })],
    ['child', 7.4, 4.95, -0.5, girl('#1f9a82', 'braids', { hands: [[-0.36, 1.25, 0.1], [0.36, 1.25, 0.1]] })], ['small', 6.5, 5.1, -0.55, girl('#e8477a', 'buns', { mood: 'joy', hands: [[-0.08, 0.82, 0.27], [0.08, 0.82, 0.27]] })], ['elder', 8.6, 5.55, -0.5, grandma()], ['elder', 9.0, 6.55, -0.5, grandpa()], ['rooster', 6.2, -1.85, 0.7, (b) => F.rooster(b, { turn: 0.2 })],
  ]);

  // Grass blades near the camera, small flowers, and red paper on the ground.
  pair('tetLawn', null, () => {
    const col = ['#7db24f', '#94c25f', '#aad070', '#6aa246'].map((q) => C(q)), light = C('#d2e08a');
    const inHouse = (u, v) => Math.abs(u - 6.4) < 3.5 && Math.abs(v + 3) < 3.9;
    const blades = (n, low, high) => { for (let k = 0; k < n; k++) {
      const u = rr(low, high), v = rr(-7.5, 10.5); if ((path(u, v) < 1.02 + rr(-0.12, 0.12) && !(village.night && u < 1.05)) || shore(u, v) < 0.7 || (u > 11.7 && v < 1) || (village.night && inHouse(u, v))) continue;
      const [x, , z] = at(u, v), y = height(u, v) - 0.01, h = rr(0.07, 0.17), a = rr(0, 6.28), w = rr(0.008, 0.014), bx = rr(-0.06, 0.06), bz = rr(-0.06, 0.06), c = pickOf(col), cx = Math.cos(a) * w, cz = Math.sin(a) * w;
      for (const [px, py, pz, t] of [[x - cx, y, z - cz, 0], [x + cx, y, z + cz, 0], [x + bx * 0.4 + cx * 0.7, y + h * 0.6, z + bz * 0.4 + cz * 0.7, 0.6], [x - cx, y, z - cz, 0], [x + bx * 0.4 + cx * 0.7, y + h * 0.6, z + bz * 0.4 + cz * 0.7, 0.6], [x + bx, y + h, z + bz, 1]]) { B.p.push(px, py, pz); B.n.push(bx * 2, 0.96, bz * 2 + 0.12); const q = 0.78 + 0.3 * t, m = t * 0.25; B.c.push(mix(c.r, light.r, m) * q, mix(c.g, light.g, m) * q, mix(c.b, light.b, m) * q); }
    } };
    blades(108000, -3.4, 12.5);
    for (let k = 0; k < 110; k++) { const u = rr(-1, 12), v = rr(-7, 10); if (path(u, v) < 1.2 || (u > 11.7 && v < 1) || (village.night && inHouse(u, v))) continue; const p = at(u, v), h = rr(0.12, 0.2); B.cyl(0.006, 0.006, h, '#6f9f42', [p[0], p[1] + h / 2, p[2]], { seg: 5 }); B.at(p[0], p[1] + h, p[2], rr(0, 6), 1, () => { const c = pickOf(['#ffffff', '#ffe04a', '#ff9ec0', '#ffffff']); for (let q = 0; q < 6; q++) B.ball(0.017, c, [Math.cos(q * 1.047) * 0.024, 0, Math.sin(q * 1.047) * 0.024], { s: [1, 0.45, 1], seg: 7, rows: 5 }); B.ball(0.013, '#f5b52a', [0, 0.006, 0], { seg: 7, rows: 5 }); }); }
    // The picture of the evening shows more ground in front of the family.
    if (village.night) blades(42000, -8.4, -3.3);
  }, 381);
  // The path of the street has red bricks.
  pair('tetBricks', null, () => {
    const a = 0.27, w = 0.13, tones = ['#c4694a', '#b85c40', '#cf7b58', '#ad5238', '#c97250'];
    for (let i = 0; i < 118; i++) for (let j = -4; j <= 4; j++) { const u = 2.2 + i * (w + 0.012), v = middle(u) + (j + (i % 2 ? 0.25 : -0.25)) * (a + 0.012); if (Math.abs(v - middle(u)) > 1.02) continue; const p = at(u, v); B.box(a, 0.05, w, pickOf(tones), [p[0], p[1] + 0.012 + rr(-0.006, 0.006), p[2]], { round: 0.014, seg: 1, vary: 0.09, r: [rr(-0.02, 0.02), 0, rr(-0.02, 0.02)] }); }
    // Red paper of the firecrackers, on the ground and in the air.
    if (village.night) return; for (let k = 0; k < 420; k++) { const air = k < 110, u = air ? rr(5.5, 12) : rr(3.4, 9.5), v = middle(u) + (air ? rr(-4, 4.4) : rr(-1.6, 1.6)), p = at(u, v, air ? rr(0.7, 4.3) : 0.05); B.box(rr(0.035, 0.07), 0.006, rr(0.025, 0.04), pickOf(['#d42a22', '#e8453a', '#f0b42c', '#ff7f9f']), p, { r: air ? [rr(0, 3), rr(0, 3), rr(0, 3)] : [rr(-0.2, 0.2), rr(0, 3), rr(-0.2, 0.2)], round: 0.002, seg: 1, vary: 0 }); }
  }, 391);

  // The last evening: the family sits at the pot of bánh tét, and the fireworks are behind the village. The fire is in front of them, so that its light is on their faces.
  pair('tetFamily', 'lightFire', () => { M.kettle(B, L, ...at(1.7, 2.75), S.kettle * 1.06); M.rack(B, ...at(3.0, 4.6), -0.2, S.rack); M.mat(B, ...at(1.75, 0.75), 0.1, 2.5, 1.5); }, 361);
  // The same place for the game (tools/world/tet-night.js): the mat and the empty rack.
  pair('tetEvening', null, () => { M.mat(B, ...at(EVENING_PLACES.mat[0], EVENING_PLACES.mat[1]), 0.05, 2.9, 1.6); M.rack(B, ...at(...EVENING_PLACES.rack), EVENING_PLACES.rackTurn, EVENING_PLACES.rackSize, false); }, 365);
  cast('evening', []);
  cast('night', [
    ['elder', 1.95, 0.2, 0.45, grandpa({ sit: true, hands: [[-0.28, 0.44, 0.34], [0.26, 0.42, 0.36]] }), 0.04], ['elder', 1.75, 1.35, 0.35, grandma({ sit: true, hands: [[-0.26, 0.42, 0.36], [0.4, 0.62, 0.34]] }), 0.04],
    ['child', 2.0, 3.85, -0.35, boy('#2f7fc4', { hair: { wrap: '#d42a22' }, hands: [[-0.3, 0.6, 0.08], [0.4, 1.26, 0.1]] })], ['small', 1.5, 4.55, -0.45, girl('#e8477a', 'buns', { hands: [[-0.08, 0.82, 0.27], [0.08, 0.82, 0.27]] })],
    ['dog', 0.55, 3.5, -0.35, (b) => F.puppy(b, { pose: 'sit', turn: -0.2 })], ['goat', 2.2, 5.45, -0.75, (b) => F.goat(b, { flower: true, turn: 0.3 })], ['kid', 0.8, 5.1, -0.55, (b) => F.goat(b, { young: true, bell: false, coat: WHITE, turn: 0.2 })],
  ]);
  groups.lightSky = () => {
    reseed(371); L = new Build();
    const sky = (u, v, y) => { const p = at(u, v); return [p[0], y, p[2]]; };
    // The fireworks are far behind the houses.
    for (const [v, y, R, color, second, n] of [[-4.4, 7.2, 3.9, '#ff4d6a', '#fff2c4', 90], [4.2, 9.4, 4.4, '#ffb52e', '#fff6d0', 110], [-0.2, 11.6, 2.7, '#4fd0c0', '#e6fff8', 80], [-9.6, 10.6, 3.5, '#b07cff', '#f3e6ff', 90], [12.4, 8.6, 3.6, '#ff7fb0', '#fff2c4', 90]]) M.firework(L, ...sky(60, v, y), R, color, second, n);
    M.trail(L, sky(38, 0.6, 1.6), sky(40, 1.0, 5.4));
    for (let k = 0; k < 170; k++) L.ball(rr(0.03, 0.075), '#dfe6ff', sky(78, rr(-46, 46), rr(8, 44)), { seg: 5, rows: 4, vary: 0 });
    return L;
  };
  const lamp = (u, v, y, color, power, reach) => { const p = at(u, v); return [[p[0], p[1] + y, p[2]], color, power, reach]; };
  const SOFT = [lamp(0.2, 1.0, 1.6, '#ffc48a', 4, 7), lamp(0.2, 4.9, 1.4, '#ffc48a', 3, 6), lamp(-1.0, 3.3, 0.9, '#ffbe84', 3.2, 6), lamp(3.0, -4.6, 1.7, '#ffb46a', 4.5, 7), lamp(2.2, -1.9, 1.6, '#ffb46a', 2.6, 7), lamp(7.4, 2.4, 3.9, '#ffc48a', 5, 6), ...[9.0, 12.6, 16.4, 21.0].map((u) => lamp(u, middle(u), 2.6, '#ffb46a', 6, 8))];
  village.lamps = { evening: [lamp(0.9, 2.2, 0.7, '#ffa45a', 3.4, 8), lamp(0.9, 3.3, 0.7, '#ffa45a', 3.4, 8), ...SOFT], night: [lamp(0.9, 2.0, 0.7, '#ffa45a', 4.5, 8), lamp(0.9, 3.4, 0.7, '#ffa45a', 4.5, 8), lamp(0.2, 1.0, 1.6, '#ffc48a', 4, 7), lamp(0.2, 4.9, 1.4, '#ffc48a', 3, 6), lamp(-1.0, 3.3, 0.9, '#ffbe84', 3.2, 6), lamp(3.0, -4.6, 1.7, '#ffb46a', 4.5, 7), lamp(2.2, -1.9, 1.6, '#ffb46a', 2.6, 7), lamp(7.4, 2.4, 3.9, '#ffc48a', 5, 6), ...[9.0, 12.6, 16.4, 21.0].map((u) => lamp(u, middle(u), 2.6, '#ffb46a', 6, 8))] };
  return groups;
}
