// The models of the game "Đêm giao thừa" (The last evening of the year): the family at the fire, the pot of bánh tét, the logs, the
// flames, and the cakes. The land behind them is the shot "evening" in tools/world/tet-village.js. The rules are in js/logic/giaothua.js.

import { rr, reseed } from './lib.js';
import * as M from './tet.js';
import * as F from './figures.js';
import { boy, girl, grandpa, grandma, EVENING_PLACES, WHITE } from './tet-village.js';

const POT = EVENING_PLACES.potSize;
/** Only the triangles in front of the plane z. The cakes stand behind them. */
const inFront = (b, z) => { const keep = { p: [], n: [], c: [], g: b.g ? [] : null }; for (let i = 0; i < b.p.length; i += 9) if (b.p[i + 2] > z && b.p[i + 5] > z && b.p[i + 8] > z) { for (const k of ['p', 'n', 'c']) keep[k].push(...b[k].slice(i, i + 9)); if (keep.g) keep.g.push(...b.g.slice(i / 3, i / 3 + 3)); } Object.assign(b, keep); };

/** The things at the fire: [the view: width, height, the height of its middle], the model, and how strong its own light is (0: none). */
export const NIGHT_THINGS = {
  pot: [[2.3, 1.7, 0.62], (b) => M.kettle(b, b, 0, 0, 0, POT, { lid: false, fire: false })],
  front: [[2.3, 1.7, 0.62], (b) => { M.kettle(b, b, 0, 0, 0, POT, { lid: false, fire: false }); inFront(b, 0.02); }],
  lid: [[1.5, 0.5, 1.12], (b) => b.at(0, 0, 0, 0, POT, () => M.kettleLid(b))],
  ...Object.fromEntries([0, 1, 2, 3].map((k) => [`flame-${k}`, [[2.1, 1.5, 0.62], (b) => {
    reseed(900 + k * 17);
    b.at(0, 0, 0, 0, POT, () => { for (let i = 0; i < 40; i++) { const a = i * 2.39996 + k * 0.5, q = 0.46 + 0.3 * ((i * 7 + k * 3) % 5) / 4, side = Math.abs(Math.cos(a)); M.flame(b, Math.cos(a) * q, 0.05, Math.sin(a) * q, rr(0.36, 0.62) + 0.5 * side * rr(0.2, 1.1), rr(0.08, 0.14), a + rr(0, 3)); } });
  }, 0.95]])),
  log: [[1.3, 0.6, 0.12], (b) => log(b, 0, 0.12, 0, 0.6, 1)],
  logs: [[1.7, 0.8, 0.24], (b) => b.at(0, 0, 0, 0.75, 1, () => { for (const [x, y, z, ry] of [[-0.02, 0.12, 0.17, 0.05], [0.04, 0.12, -0.12, -0.05], [0.0, 0.32, 0.03, 0.08]]) log(b, x, y, z, ry, 1); })],
  cake: [[0.8, 1.15, -0.48], (b) => b.at(0, 0, 0, 0, EVENING_PLACES.rackSize, () => M.cakePair(b))],
};
/** A piece of wood with a light end. */
function log(b, x, y, z, ry, s) {
  b.at(x, y, z, ry, s, () => {
    b.cyl(0.115, 0.125, 1.12, (px, py, pz) => { const a = Math.atan2(pz, px); return M.mixOf('#6b4128', '#a26a3e', 0.5 + 0.5 * Math.sin(a * 7 + py * 6) * Math.cos(a * 3 - py * 9)); }, [0, 0, 0], { r: [0, 0, Math.PI / 2], seg: 30, rows: 14 });
    for (const q of [-1, 1]) for (const [r, c, d] of [[0.108, '#e3b67c', 0.562], [0.08, '#cf9a5e', 0.566], [0.052, '#e8c08a', 0.57], [0.024, '#bf8a50', 0.574]]) b.cyl(r, r, 0.01, c, [q * d, 0, 0], { r: [0, 0, Math.PI / 2], seg: 26, vary: 0 });
    b.cyl(0.035, 0.05, 0.16, '#7d4c2e', [0.2, 0.13, 0.03], { r: [0.3, 0, -0.5], seg: 12 });
  });
}

/** The family: [the size (see SIZE in figures.js), its view, the angle, the model for a pose, where the light of the fire is]. Pose 0: calm. Pose 1: they look at the sky. */
export const FAMILY = {
  ong: ['elder', [2.0, 1.75, 0.72], 0.4, (k) => grandpa(k ? { sit: true, mood: 'laugh', nod: -0.24, hands: [[-0.5, 1.62, 0.2], [0.5, 1.5, 0.24]] } : { sit: true, hands: [[-0.28, 0.44, 0.34], [0.26, 0.42, 0.36]] }), 1],
  ba: ['elder', [2.0, 1.75, 0.72], 0.3, (k) => grandma(k ? { sit: true, mood: 'laugh', nod: -0.24, hands: [[-0.16, 0.98, 0.42], [0.16, 0.98, 0.42]] } : { sit: true, hands: [[-0.26, 0.42, 0.36], [0.4, 0.62, 0.34]] }), 1],
  be: ['child', [1.6, 1.85, 0.8], -0.3, (k) => boy('#2f7fc4', { hair: { wrap: '#d42a22' }, nod: k ? -0.26 : 0, hands: k ? [[-0.46, 1.7, 0.1], [0.46, 1.74, 0.1]] : [[-0.34, 0.66, 0.1], [0.32, 0.7, 0.22]] }), -1],
  chi: ['small', [1.5, 1.7, 0.72], -0.4, (k) => girl('#e8477a', 'buns', { nod: k ? -0.26 : 0, hands: k ? [[-0.46, 1.68, 0.1], [0.44, 1.7, 0.1]] : [[-0.08, 0.82, 0.27], [0.08, 0.82, 0.27]] }), -1],
  soi: ['dog', [1.0, 0.95, 0.36], -0.25, (k) => (b) => F.puppy(b, { pose: k ? 'stand' : 'sit', turn: -0.15, nod: k ? -0.3 : 0, mood: k ? 'joy' : 'happy' }), -1],
  de: ['goat', [1.7, 1.5, 0.6], -0.7, (k) => (b) => F.goat(b, { flower: true, turn: 0.35, nod: k ? -0.3 : 0 }), -1],
  decon: ['kid', [1.0, 1.0, 0.4], -0.5, (k) => (b) => F.goat(b, { young: true, bell: false, coat: WHITE, turn: 0.25, leap: k ? 1 : 0 }), -1],
};
/** Pixels for the length 1. */
export const NIGHT_UNIT = 200;
