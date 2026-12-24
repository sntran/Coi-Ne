// The models of the game "Múa lân" (The lion dance): the lion with its two dancers, Ông Địa with his fan, the boy at the drum, the luck
// at the gate, and the red envelopes. The street is the street of js/games/hoa.js (tools/world/tet-street.js). The rules are in
// js/logic/lan.js.

import { reseed } from './lib.js';
import * as M from './tet.js';
import * as F from './figures.js';
import { drummer } from './tet-village.js';

const RED = '#d42a22', GOLD = '#f0b42c', DEEP = '#9c1a16', LEAF = ['#5fae3a', '#8ccf4e', '#b9e27a'];

/** A head of lettuce, upside down on a string: the word for lettuce sounds like the word for luck. */
function lettuce(b, x, y, z, s = 1) {
  b.at(x, y, z, 0, s, () => {
    reseed(77);
    for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 9 - ring; i++) {
      const a = (i / (9 - ring)) * 6.283 + ring * 0.4, r = 0.13 + ring * 0.075, long = 0.42 - ring * 0.045;
      b.at(0, 0, 0, a, 1, () => b.glossy(0.35, () => b.sheet(12, 10, (t, u) => {
        const w = (u - 0.5) * 0.36 * Math.sin(Math.PI * (0.16 + t * 0.72)), frill = 0.03 * Math.sin(u * 22 + i) * t * t;
        return [w, -long * Math.sin(t * 1.35) + frill, 0.03 + r * t + 0.05 * Math.sin(t * 3) + frill];
      }, (t, u) => M.mixOf(t < 0.3 ? '#e9f3c4' : LEAF[1], LEAF[(i + ring) % 3], Math.min(1, t * 1.2 + 0.2 * Math.abs(u - 0.5))), { flip: ring % 2 === 1 })));
    }
    b.ball(0.13, '#f1f6d2', [0, 0, 0], { s: [1, 0.7, 1], seg: 18, rows: 12 });
    b.ring(0.075, 0.018, RED, [0, 0.09, 0], { r: [Math.PI / 2, 0, 0], seg: 22, vary: 0 });
  });
}
/** A large red envelope with a gold border and a mai flower. open: the flap is up, and a gold paper looks out. */
function bigEnvelope(b, open) {
  b.glossy(0.35, () => { b.box(0.92, 1.4, 0.07, RED, [0, 0, 0], { round: 0.03, vary: 0 }); });
  b.glossy(1.5, () => {
    for (const y of [-0.62, 0.62]) b.box(0.78, 0.022, 0.012, GOLD, [0, y, 0.037], { round: 0.004, vary: 0 });
    for (const x of [-0.39, 0.39]) b.box(0.022, 1.24, 0.012, GOLD, [x, 0, 0.037], { round: 0.004, vary: 0 });
  });
  b.at(0, -0.12, 0.05, 0, 1, () => { b.glossy(1.6, () => b.ring(0.27, 0.022, GOLD, [0, 0, 0], { seg: 48, vary: 0 })); b.at(0, 0, 0.02, 0, 1, () => M.smallBlossom(b, 0.21, '#ffd21f', 0.3)); });
  if (open) {
    b.box(0.72, 0.62, 0.02, '#fff0bd', [0, 0.78, -0.012], { round: 0.01, vary: 0 }); b.glossy(1.4, () => b.box(0.6, 0.03, 0.01, GOLD, [0, 0.98, 0.002], { round: 0.004, vary: 0 }));
    b.glossy(0.35, () => b.sheet(8, 8, (t, u) => [(u - 0.5) * 0.92 * (1 - 0.42 * t), 0.69 + 0.4 * t, -0.04 - 0.05 * t], () => M.mixOf(RED, DEEP, 0.4)));
  } else b.glossy(0.35, () => b.sheet(8, 8, (t, u) => [(u - 0.5) * 0.92 * (1 - 0.42 * t), 0.7 - 0.36 * t, 0.045 + 0.012 * Math.sin(t * 3)], () => M.mixOf(RED, DEEP, 0.55), { flip: true }));
}

/** The red scroll before it opens: a roll with gold ends and a gold ribbon. */
function rolled(b) {
  b.at(0, -0.22, 0, 0.2, 1, () => {
    const lying = { r: [0, 0, Math.PI / 2], vary: 0 };
    b.glossy(0.4, () => { b.cyl(0.17, 0.17, 0.92, RED, [0, 0, 0], { ...lying, seg: 40 }); b.cyl(0.175, 0.175, 0.03, DEEP, [-0.3, 0, 0], { ...lying, seg: 40 }); b.cyl(0.175, 0.175, 0.03, DEEP, [0.3, 0, 0], { ...lying, seg: 40 }); });
    b.glossy(1.5, () => { for (const q of [-1, 1]) { b.cyl(0.1, 0.1, 0.14, GOLD, [q * 0.52, 0, 0], { ...lying, seg: 30 }); b.ball(0.12, GOLD, [q * 0.62, 0, 0], { seg: 26, rows: 18, vary: 0 }); } b.cyl(0.182, 0.182, 0.1, GOLD, [0, 0, 0], { ...lying, seg: 40 }); });
    b.at(0, 0, 0.2, 0, 1, () => M.smallBlossom(b, 0.17, '#ffd21f', 0.3));
    b.glossy(0.4, () => { for (const q of [-1, 1]) b.box(0.05, 0.3, 0.015, GOLD, [q * 0.05, -0.28, 0.14], { r: [0, 0, q * 0.16], round: 0.006, vary: 0 }); });
  });
}

/**
 * The lion: the step, the head (up, turn, nod), the bend of the body, and lift: the first dancer stands on the legs of the second one.
 * 0 and 1: it walks. 2: it looks down. 3: it is low and looks up at the luck. 4: it stands up and takes the luck.
 */
const LION = [
  { up: 0.06, turn: 0.1, nod: 0.04, bend: 0.2, step: 0.3 },
  { up: 0.26, turn: -0.12, nod: -0.06, bend: 0.02, step: -0.26 },
  { up: -0.3, turn: 0.16, nod: 0.42, bend: 0.24, step: 0.16 },
  { up: -0.36, turn: 0.08, nod: -0.46, bend: 0.12, step: 0.3 },
  { up: 0.98, turn: 0.04, nod: -0.24, bend: 0.1, step: 0.1, lift: 0.82 },
];
/** Ông Địa: two steps, and a jump with joy. */
const DIA = [
  { hands: [[-0.62, 1.55, 0.2], [0.55, 0.95, 0.25]], feet: [[-0.2, 0, 0.12], [0.2, 0.12, -0.06]] },
  { hands: [[-0.5, 1.2, 0.42], [0.6, 1.2, 0.2]], feet: [[-0.2, 0.12, -0.06], [0.2, 0, 0.12]], turn: 0.12 },
  { hands: [[-0.62, 1.95, 0.15], [0.62, 1.85, 0.15]], feet: [[-0.28, 0.2, 0.1], [0.28, 0.16, 0.1]] },
];
/** [the view: width, height, the height of its middle], the pixels for the length 1, the model, the shadow on the ground. */
export const LION_THINGS = {
  ...Object.fromEntries(LION.map((o, k) => [`lion-${k}`, [[4.2, 4.7, 1.85], 150, (b) => b.at(0, 0, 0.35, 0.3, 1, () => F.lion(b, o)), 0.7]])),
  ...Object.fromEntries(DIA.map((o, k) => [`dia-${k}`, [[2.4, 2.9, 1.2], 135, (b) => F.ongDia(b, o), 0.7]])),
  ...Object.fromEntries([0, 1].map((k) => [`drum-${k}`, [[2.3, 2.5, 0.95], 150, (b) => b.at(0, 0, 0, 0.45, 1, () => drummer(k)(b)), 0.7]])),
  'luck-rau': [[1.5, 1.5, -0.3], 170, (b) => { b.cyl(0.012, 0.012, 0.5, RED, [0, 0.32, 0], { seg: 8 }); lettuce(b, 0, 0, 0, 1.15); M.envelope(b, 0.16, -0.24, 0.42, 0.1, 1.15); }, 0],
  'luck-lixi': [[1.5, 1.5, -0.3], 170, (b) => b.at(0, -0.36, 0, 0.2, 0.62, () => bigEnvelope(b, false)), 0],
  'luck-chu': [[1.5, 1.5, -0.3], 170, rolled, 0],
  lixi: [[1.5, 2.3, 0.2], 210, (b) => b.at(0, 0, 0, -0.12, 1, () => bigEnvelope(b, false)), 0],
  mo: [[1.5, 2.3, 0.2], 210, (b) => b.at(0, 0, 0, -0.12, 1, () => bigEnvelope(b, true)), 0],
};
