// The village at Tết: where the things of tet.js stand, and the cameras of the pictures.

import { Build, rr, mix, reseed } from './lib.js';
import { boat } from './houses.js';
import { kid } from './people.js';
import { puppy } from './soi.js';
import * as M from './tet.js';

/** The things for a picture of one thing: [function, the height of the view, the middle of the view, the angle]. */
export const TET_THINGS = {
  lion: [(b) => M.lion(b, 0, 0, 0.6, 0, 1), 4.0, 1.25, 0.55], goat: [(b) => M.goat(b, 0, 0, 0, 0), 1.9, 0.78, 0.45], ongdia: [(b) => M.ongDia(b, 0, 0, 0, 0), 2.5, 1.05, 0.15],
  drummer: [(b) => M.drummer(b, 0, 0, -0.3, 0), 2.7, 0.95, 0.5], boy: [(b) => M.guest(b, 0, 0, 0, 0, { top: '#2f6fb0', turban: '#2f6fb0' }), 2.2, 0.9, 0.2], girl: [(b) => M.guest(b, 0, 0, 0, 0, { top: '#e8477a', style: 'tails' }), 2.2, 0.9, 0.2],
  mai: [(b) => M.mai(b, 0, 0, 0, 1, { gifts: 6 }), 3.9, 1.65], marigold: [(b) => M.marigold(b, 0, 0, 0), 1.2, 0.45], mum: [(b) => M.mum(b, 0, 0, 0), 1.4, 0.55], kumquat: [(b) => M.kumquat(b, 0, 0, 0), 2.6, 1.05],
  paperflower: [(b) => M.paperflower(b, 0, 0, 0), 3.6, 1.45], melons: [(b) => M.melons(b, 0, 0, 0), 1.7, 0.6], gate: [(b) => M.gate(b, b, 0, 0, 0, 0), 5.8, 2.2, 0.2], kettle: [(b) => M.kettle(b, b, 0, 0, 0), 2.2, 0.75], rack: [(b) => M.rack(b, 0, 0, 0, 0), 2.6, 0.9],
};

const WAY = [[1.0, 0.6], [3.2, 0.2], [9, 2.6], [13.2, 2.0], [18, 2.2], [22, 1.8], [25.6, 1.6]];
/** The middle of the street at u. */
const middle = (u) => { const i = Math.max(0, WAY.findIndex(([q]) => q > u) - 1), [a, b] = WAY[i], [c, d] = WAY[i + 1]; return mix(b, d, (u - a) / (c - a)); };

/** What each picture shows, and its camera: [u, v, y, the height of the view, up, around]. */
const HOME = ['tetHome', 'lightHome'], FAMILY = ['tetFamily', 'lightFire'];
export const TET_SHOTS = {
  map: { show: (all) => [...all.filter((n) => !['boats', 'children'].includes(n)), 'tetStreet', ...HOME, 'tetYard', 'tetBoats', 'tetMap', 'lightLanterns'] },
  street: { tall: [9.4, 2.2, 2.5, 10.4, 0.29, 0.05], wide: [9.4, 2.0, 1.95, 8.6, 0.27, 0.05], show: (all) => [...all.filter((n) => !['boats', 'children', 'home', 'garden', 'yard'].includes(n)), 'tetStreet', 'tetYard', 'tetBoats', 'tetParade', 'lightLanterns'] },
  night: { tall: [6.0, 1.6, 6.9, 19.5, 0.12, 0.0], wide: [6.0, 1.4, 5.6, 15.6, 0.12, 0.0], reach: 22, show: (all) => [...all.filter((n) => !['boats', 'children', 'kites', 'garden', 'banyan'].includes(n)), 'tetStreet', ...HOME, 'tetBoats', ...FAMILY, 'lightLanterns', 'lightSky'] },
};

export function tetGroups(village) {
  const { spot } = village, groups = {};
  let B, L;
  /** A group with a second group for its light. The two groups come from the same function, so that the places agree. */
  const pair = (name, lightName, fn, seed) => {
    const run = (want) => () => { reseed(seed); B = new Build(); L = new Build(); fn(); return want === 'b' ? B : L; };
    groups[name] = run('b');
    if (lightName) groups[lightName] = run('l');
  };
  const at = (u, v, dy = 0) => spot(u, v, dy);

  // The flower street goes from the garden to the bridge.
  const street = () => {
    const kinds = [(p, s) => M.marigold(B, ...p, s), (p, s) => M.mum(B, ...p, s * 0.95), (p, s) => M.marigold(B, ...p, s, ['#ffd21f', '#ffe14d']), (p, s) => M.mum(B, ...p, s * 0.95, ['#b5304f', '#ff86a6']), (p, s) => M.marigold(B, ...p, s, ['#ff7a1f', '#ff9430'])];
    for (const q of [-1, 1]) for (let u = 9.4, k = 0; u < 24.2; u += 0.92, k++) {
      // The yard of the communal house stays open.
      if (q < 0 && u > 11.9 && u < 16.4) continue;
      kinds[(k + (q > 0 ? 2 : 0)) % 5](at(u, middle(u) + q * 1.42), 1.0 + rr(-0.06, 0.08));
    }
    for (const [u, q] of [[14.6, 1], [20.4, -1], [23.0, 1]]) M.paperflower(B, ...at(u, middle(u) + q * 2.5), 1.05);
    for (const [u, q, s] of [[10.4, 1, 1.0], [18.2, -1, 1.05], [20.9, 1, 1.0]]) M.mai(B, ...at(u, middle(u) + q * 2.5), s, { gifts: 5, flowers: 100 });
    for (const [u, q] of [[12.4, 1], [16.9, -1], [18.9, 1], [22.4, -1]]) M.kumquat(B, ...at(u, middle(u) + q * 2.25), 0.95);
    M.melons(B, ...at(17.0, middle(17) + 2.5), 0.95); M.melons(B, ...at(10.6, middle(10.6) - 2.2), 0.95);
    M.gate(B, L, ...at(9.0, middle(9.0)), 0, 1.0, 3.9); M.gate(B, L, ...at(23.9, middle(23.9)), 0, 0.92, 3.9);
    // Lanterns and small flags over the street.
    [11.4, 13.9, 16.4, 18.9, 21.4].forEach((u, k) => { const a = at(u, middle(u) - 1.95), b = at(u, middle(u) + 1.95); M.pole(B, ...a, 3.3); M.pole(B, ...b, 3.3); M.line(B, L, [a[0], a[1] + 3.2, a[2]], [b[0], b[1] + 3.2, b[2]], k % 2 ? 9 : 4, { flags: k % 2 === 1, s: k % 2 ? 1 : 0.82, sag: 0.45 }); });
  };
  pair('tetStreet', 'lightLanterns', street, 301);

  // The house: lanterns at the edge of the roof, red papers on the posts, two mai trees, and flowers at the steps.
  pair('tetHome', 'lightHome', () => {
    const frame = [...at(6.5, -3.0), 0.16, 0.88];
    B.at(...frame, () => L.at(...frame, () => { for (const [k, x] of [-3.2, -1.15, 1.15, 3.2].entries()) M.lantern(B, L, x, 1.95, 2.85, 0.95, k % 3 ? '#f5a623' : '#d8362c'); }));
    B.at(...frame, () => { for (const q of [-1, 1]) M.paper(B, q * 0.66, 1.5, 2.64); });
    M.mai(B, ...at(2.9, -6.3), 1.15, { gifts: 7, flowers: 160 }); M.mai(B, ...at(2.9, -0.35), 0.86, { gifts: 6, flowers: 110 });
    for (const [v, k] of [[-4.3, 0], [-3.75, 1], [-1.95, 1], [-1.4, 0]]) (k ? M.mum : M.marigold)(B, ...at(3.0, v), 0.95);
  }, 311);

  // The yard of the communal house: the pole, and flowers at the steps.
  pair('tetYard', null, () => {
    M.neu(B, B, ...at(12.9, -7.6), 8.2);
    for (const v of [-6.0, -5.3, -2.0, -1.3]) M.mum(B, ...at(16.0, v), 1.05, v < -5 || v > -1.5 ? ['#d79a12', '#ffe24a'] : ['#b5304f', '#ff86a6']);
    M.mai(B, ...at(15.9, -7.4), 1.2, { gifts: 6 }); M.mai(B, ...at(15.9, 0.0), 1.15, { gifts: 6 });
  }, 321);

  // The lion dance on the map: the lion is in the yard, and the children stand around it.
  pair('tetMap', null, () => {
    M.lion(B, ...at(13.9, -3.6), 0.5, 1.0, { up: 0.25, step: 0.3 }); M.ongDia(B, ...at(12.7, -1.7), -0.5, 1.05); M.drummer(B, ...at(15.0, -6.3), 0.6, 0.95);
    M.guest(B, ...at(12.5, -5.7), 1.0, { top: '#3f9d8c', style: 'tails', mood: 'open', arms: [2.3, 2.3] }); M.guest(B, ...at(12.0, -4.5), 2.6, { top: '#2f6fb0', turban: '#2f6fb0' }); M.guest(B, ...at(13.9, -0.7), -1.1, { top: '#e8477a', style: 'bun', arms: [0.5, 2.4], mood: 'open' });
    M.goat(B, ...at(8.0, 1.0), 0.4, 1.05); M.goat(B, ...at(30.9, 3.2), -0.6, 0.9);
    M.kettle(B, B, ...at(1.2, -4.6), 0.9); M.rack(B, ...at(1.4, -7.4), 0.2, 0.95);
    // The child and Sỏi.
    M.guest(B, ...at(1.5, 1.6), 0.35, { top: '#f2a01f', turban: '#d8362c', style: 'bob', mood: 'open', arms: [0.4, 2.3], s: 1.15 }); puppy(B, ...at(1.1, 2.9), -0.1, 1.05, { pose: 'stand' });
  }, 331);

  // The boats bring flowers from the garden villages.
  pair('tetBoats', null, () => {
    const wy = -0.36, water = (u, v) => { const [x, , z] = at(u, v); return [x, wy, z]; };
    const load = (u, v, ry, fn, o) => { const p = water(u, v); boat(B, ...p, ry, null, { pole: false, ...o }); B.at(p[0], wy + 0.04, p[2], ry, 1, fn); };
    load(30.2, -7.2, 0.1, () => { for (let k = 0; k < 9; k++) M.marigold(B, -1.1 + (k % 5) * 0.48, 0.04, k < 5 ? -0.2 : 0.22, 0.72, k % 2 ? ['#ff9a1f', '#ffab2e'] : ['#ffd21f', '#ffe14d']); }, { s: 1.05 });
    load(29.0, -3.0, -0.16, () => { M.mai(B, -0.75, 0, 0, 0.62, { flowers: 70 }); M.mai(B, 0.15, 0, 0.05, 0.68, { flowers: 70 }); M.mum(B, 0.95, 0.04, 0, 0.62); }, { s: 1.0, hull: '#76503a' });
    load(28.4, -11.0, 0.15, () => { for (const [x, y, z] of [[-0.9, 0.3, 0], [-0.3, 0.3, 0.14], [0.3, 0.3, -0.05], [-0.6, 0.72, 0.06], [0.0, 0.72, 0.04]]) B.at(x, y, z, 0, 0.72, () => M.melons(B, 0, -0.42, 0, 0.6)); }, { s: 1.0 });
    load(29.4, 6.6, -0.1, () => { M.kumquat(B, -0.8, 0, 0, 0.7); M.kumquat(B, -0.1, 0, 0.05, 0.74); for (let k = 0; k < 3; k++) M.mum(B, 0.55 + k * 0.42, 0.04, 0, 0.55, ['#b5304f', '#ff86a6']); }, { s: 1.05 });
    for (const [u, v, top, ry] of [[30.0, -8.9, '#8a68b8', 0.7], [28.8, -1.35, '#d65a78', -0.5], [29.3, 8.3, '#3f8a7a', -0.4]]) kid(B, ...water(u, v), ry, { hat: 'non', top, low: '#2f3640', s: 1.08, arms: [0.8, 0.4], front: [0.5, 0.7] });
  }, 341);

  // The parade on the street: the lion comes to the child, and all that it passes dances.
  pair('tetParade', null, () => {
    M.lion(B, ...at(8.3, 2.3), -0.22, 1.16, { up: 0.42, step: 0.34, bend: 0.3, turn: 0.12 });
    M.ongDia(B, ...at(6.7, 0.35), 0.3, 1.1); M.goat(B, ...at(6.5, 4.0), -0.45, 1.15, { jump: 0.2, turn: 0.2 }); puppy(B, ...at(5.4, 2.0), 0.12, 1.1, { pose: 'stand', step: 0.8 });
    M.drummer(B, ...at(8.6, -1.1), 0.45, 1.02); M.guest(B, ...at(10.0, -2.6), 0.6, { top: '#2f6fb0', turban: '#2f6fb0', arms: [0.4, 2.2], mood: 'open', s: 1.05 });
    M.guest(B, ...at(8.2, 5.6), -0.55, { top: '#3f9d8c', style: 'tails', mood: 'open', arms: [2.3, 2.3], s: 1.05 }); M.guest(B, ...at(9.8, 6.6), -0.5, { top: '#e8477a', style: 'bun', arms: [2.2, 0.5], mood: 'open' });
    for (const [u, v, k] of [[3.9, -0.9, 0], [3.4, -0.1, 1], [3.2, 4.1, 1], [3.7, 4.9, 0]]) (k ? M.mum : M.marigold)(B, ...at(u, v), 1.0);
    // Red paper in the air.
    for (let k = 0; k < 90; k++) { const p = at(rr(5, 14), rr(-2, 6.4), rr(0.8, 5.4)); B.box(0.1, 0.012, 0.07, ['#d8362c', '#f5bf3c', '#ff7f9f'][k % 3], p, { r: [rr(0, 3), rr(0, 3), rr(0, 3)], round: 0.004, seg: 1, vary: 0 }); }
  }, 351);

  // The last evening: the family sits at the pot of bánh tét, and the fireworks are over the canal.
  const family = () => {
    // The fire is in front of them, so that its light is on their faces.
    M.kettle(B, L, ...at(1.7, 3.3), 1.1); M.rack(B, ...at(3.6, 5.6), -0.2, 1.1); M.mat(B, ...at(1.9, 0.95), 0.1, 2.9, 1.7);
    M.sitter(B, ...at(2.1, 0.35, 0.05), 0.5, { old: true, s: 1.12 }); M.sitter(B, ...at(1.9, 1.6, 0.05), 0.55, { top: '#e8477a', style: 'tails', mood: 'open' });
    M.guest(B, ...at(2.3, 4.9), -0.35, { top: '#f2a01f', turban: '#d8362c', style: 'bob', mood: 'open', arms: [0.4, 2.5], s: 1.08 }); puppy(B, ...at(1.0, 5.75), -0.4, 1.0, { turn: -0.15 }); M.goat(B, ...at(2.0, 7.3), -0.55, 1.05);
  };
  pair('tetFamily', 'lightFire', family, 361);
  groups.lightSky = () => {
    reseed(371); L = new Build();
    const sky = (u, v, y) => { const p = at(u, v); return [p[0], y, p[2]]; };
    M.firework(L, ...sky(40, -4.2, 13.4), 3.7, '#ff4d6a'); M.firework(L, ...sky(42, 5.6, 16.4), 4.4, '#ffb52e', '#fff6d0', 54); M.firework(L, ...sky(46, -1.6, 21.0), 3.2, '#4fd0c0', '#e6fff8'); M.firework(L, ...sky(44, -11.6, 17.6), 3.6, '#b07cff', '#f3e6ff'); M.firework(L, ...sky(42, 13.6, 12.6), 3.0, '#ff7fb0');
    M.trail(L, sky(34, 1.4, 3.2), sky(36, 1.9, 9.8));
    for (let k = 0; k < 150; k++) L.ball(rr(0.05, 0.11), '#dfe6ff', sky(78, rr(-46, 46), rr(12, 52)), { seg: 5, rows: 4, vary: 0 });
    return L;
  };
  const lamp = (u, v, y, color, power, reach) => { const p = at(u, v); return [[p[0], p[1] + y, p[2]], color, power, reach]; };
  village.lamps = { night: [lamp(0.8, 2.3, 0.8, '#ffa45a', 6, 9), lamp(0.8, 4.4, 0.8, '#ffa45a', 5, 8), lamp(0.2, 1.2, 1.9, '#ffc48a', 5, 8), lamp(3.0, -4.6, 1.7, '#ffb46a', 4.5, 7), lamp(3.0, -1.6, 1.7, '#ffb46a', 4.5, 7), lamp(7.4, 2.4, 3.9, '#ffc48a', 5, 6), ...[9.0, 12.6, 16.4, 21.0].map((u) => lamp(u, middle(u), 2.6, '#ffb46a', 6, 8))] };
  return groups;
}
