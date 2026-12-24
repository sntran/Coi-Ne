// The snow island (Đảo tuyết): the ground, the friends, the things, and the blocks. A cell of the island is 1 wide.
// Each friend and thing has three pictures: 'a' is still, and 'b' and 'c' are the two moments of its dance. In a model,
// awake is 0 for 'a', 1 for 'b', and -1 for 'c'. The ground, the forest, and the blocks are in snow-land.js.

import * as T from 'three';
import { C, clamp, smooth, mix, fbm } from './lib.js';
import { look, mouth, egg, earShape, puppy } from './soi.js';
import { LAND, SNOW, SHADE, cap, branches } from './snow-land.js';
import { LOOK_DOWN, THINGS, FIXED, RIM } from '../../js/logic/snow.js';

const PI = Math.PI, FLAT = PI / 2;
const RED = '#e2503c', YELLOW = '#f9cf4e', BLUE = '#4f93c9', GREEN = '#6fae5a', TEAL = '#4fa39c', CREAM = '#fff6e0', WOOD = '#c08a58', DARK = '#3a2a28', PINK = '#ef9fb0', PURPLE = '#a083c4', ORANGE = '#f29a3c', GOLD = '#f2bd3a';

/** The camera of all the pictures of the island. js/logic/snow.js puts the things on the screen with the same angles. */
export const SNOW_VIEW = { up: LOOK_DOWN, around: PI / 4, fov: 1 };

const shape = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const starPts = (R, r) => Array.from({ length: 10 }, (_, k) => { const q = k % 2 ? r : R, t = PI / 2 + (k * PI) / 5; return [Math.cos(t) * q, Math.sin(t) * q]; });
const star = (b, x, y, z, R, color, o = {}) => b.slab(shape(starPts(R, R * 0.5)), R * 0.22, color, { p: [x, y, z - R * 0.11], bevel: R * 0.12, vary: 0, ...o });

// ---- Friends ----

const LOOK_UP = -0.36;
/** A friend with a line looks along its line. Its head turns to the camera a little. */
const TO_CAMERA = 0.42;

/** A closed happy eye: a small arc. */
const joy = (b, at, gap, y, w = 0.055) => { for (const q of [-1, 1]) b.tube([-1, -0.5, 0, 0.5, 1].map((k) => at(q * gap + k * w, y + 0.035 * (1 - k * k), 0.012)), 0.015, '#23272f', { n: 8, seg: 7 }); };
const cheeks = (b, at, gap, y, color = '#f0a196') => { for (const q of [-1, 1]) b.ball(0.062, color, at(q * gap, y), { s: [1, 0.62, 0.32], r: [0, q * 0.8, 0], seg: 14, rows: 9, vary: 0 }); };
const face = (b, at, awake, { gap = 0.15, y = 0.04, size = 0.055, cheek = 0.24 } = {}) => {
  if (awake) { joy(b, at, gap, y); cheeks(b, at, cheek, y - 0.1); } else look(b, 'happy', at, { gap, y, size, cheekX: cheek / gap, cheekY: -0.1 });
};
/** A small open mouth, or a small smile. */
const lips = (b, at, y, awake) => { if (awake) mouth(b, 'happy', at(0, y, 0.012), 0.72); else b.tube([[-0.05, 0.012], [0, -0.008], [0.05, 0.012]].map(([x, d]) => at(x, y + d, 0.008)), 0.012, '#7c3b38', { n: 8, seg: 6 }); };
/** Two arms: down beside the body, or in the air. The hands have a second color. */
const arms = (b, awake, color, end, { x = 0.27, y = 0.5, r = 0.075, z = 0.05 } = {}) => {
  for (const q of [-1, 1]) {
    // In the dance one hand is up high, and the other one is at the side.
    const high = q === awake, tip = !awake ? [q * (x + 0.1), y - 0.2, z + 0.1] : high ? [q * (x + 0.15), y + 0.36, z + 0.05] : [q * (x + 0.26), y + 0.02, z + 0.1];
    b.tube([[q * x * 0.8, y, z], [q * (x + 0.1), !awake ? y - 0.06 : high ? y + 0.1 : y - 0.02, z + 0.03], tip], r, color, { n: 10, seg: 14 });
    b.ball(r * 1.2, end, tip, { seg: 16, rows: 12, vary: 0 });
  }
};
const feet = (b, color, { x = 0.15, z = 0.12, r = 0.11 } = {}) => { for (const q of [-1, 1]) b.ball(r, color, [q * x, 0.075, z], { s: [0.95, 0.7, 1.25], seg: 18, rows: 12, vary: 0 }); };
/** A scarf around the neck, with one end in front. */
const scarf = (b, y, r, color, second = CREAM, { check = false, t = 0.062 } = {}) => {
  const paint = check ? (x, py, z) => (Math.sin(Math.atan2(z, x) * 11) * Math.sin(py * 90) > 0 ? color : second) : (x, py, z) => (Math.sin(Math.atan2(z, x) * 7) > 0.45 ? second : color);
  b.at(0, y, 0, 0, [1, 1, 0.95], () => b.geo(new T.TorusGeometry(r, t, 14, 60).rotateX(FLAT), paint, { s: [1, 1.15, 1], vary: 0 }));
  b.box(0.13, 0.26, 0.05, (x, py) => (check ? (Math.sin(x * 70) * Math.sin(py * 60) > 0 ? color : second) : py < -0.06 && py > -0.095 ? second : color), [r * 0.5, y - 0.13, r * 0.93], { r: [-0.12, 0.45, -0.12], round: 0.02, seg: 6, vary: 0 });
};
/** A knitted hat with a soft ball on the top. */
const hat = (b, at, r, color, ball = CREAM, tilt = 0) => b.at(...at, 0, 1, () => {
  b.lathe([[r, 0], [r * 1.0, r * 0.35], [r * 0.78, r * 0.75], [r * 0.4, r * 1.02], [0.005, r * 1.1]], color, [0, 0, 0], { seg: 30, vary: 0 });
  b.ring(r * 1.0, r * 0.17, ball, [0, r * 0.06, 0], { r: [FLAT, 0, 0], s: [1, 1, 1.5], seg: 32, vary: 0 }); b.ball(r * 0.3, ball, [0, r * 1.22, 0], { seg: 16, rows: 12, vary: 0 });
}, 0, tilt);
/** A round animal that stands on two feet: the body, the head, the arms, and the face. ears(at) draws the ears. */
function animal(b, awake, { fur, belly, hand = fur, foot = fur, nose = DARK, noseSize = 0.04, muzzle = belly, ears, extra, top, headR = 0.335, bodyColor = fur, half = null }) {
  const jump = awake ? 0.1 : 0;
  b.at(0, jump, 0, 0, 1, () => {
    feet(b, foot);
    b.ball(0.31, bodyColor, [0, 0.35, 0], { s: [0.95, 1.05, 0.88], seg: 30, rows: 22, vary: 0 });
    if (belly && bodyColor === fur) b.ball(0.23, belly, [0, 0.33, 0.1], { s: [0.92, 1.1, 0.85], seg: 26, rows: 18, vary: 0 });
    arms(b, awake, bodyColor, hand);
    // The camera is high, so the head looks up a little.
    b.at(0, 0.83, 0, 0, 1, () => {
      const at = egg(headR * 1.06, headR * 0.96, headR * 0.96, 0);
      ears?.(0, headR);
      b.ball(1, half || fur, [0, 0, 0], { s: [headR * 1.06, headR * 0.96, headR * 0.96], seg: 54, rows: 40, vary: 0 });
      face(b, at, awake);
      const [mx, my, mz] = at(0, -0.1);
      b.ball(0.11, muzzle, [mx, my, mz - 0.02], { s: [1.15, 0.82, 0.6], seg: 22, rows: 16, vary: 0 });
      b.ball(noseSize, nose, [mx, my + 0.055, mz + 0.045], { s: [1.25, 0.85, 0.7], seg: 14, rows: 10, vary: 0 });
      lips(b, (x, y, out = 0) => [x, my - 0.025 + (y + 0.13), mz + 0.042 + out], awake ? -0.125 : -0.14, awake);
      top?.(at);
    }, LOOK_UP);
    extra?.();
  });
}
const pointed = (b, x, y, z, w, h, color, inner, tilt) => b.at(x, y, z, 0, 1, () => { b.slab(earShape(w, h), 0.05, color, { p: [0, 0, -0.025], bevel: 0.022, vary: 0 }); b.slab(earShape(w * 0.55, h * 0.62), 0.02, inner, { p: [0, 0.02, 0.035], bevel: 0.01, vary: 0 }); }, 0, tilt);

/** Steam or smoke: soft white balls that go up. */
const steam = (b, x, y, z, way, s = 1) => { for (const [k, r] of [0.05, 0.07, 0.09].entries()) b.ball(r * s, '#ffffff', [x + way * (0.05 + 0.05 * Math.sin(k * 2)) * s, y + k * 0.13 * s, z], { seg: 14, rows: 10, vary: 0 }); };

const FRIENDS = {
  // A snowman with a palm leaf hat and a checked scarf (khăn rằn) of the South.
  snowman(b, awake) {
    b.ball(0.38, SNOW, [0, 0.33, 0], { s: [1, 0.92, 1], seg: 34, rows: 24, vary: 0 });
    b.at(0, awake ? 0.08 : 0, 0, 0, 1, () => {
      b.at(0, 0.82, 0, 0, 1, () => {
        const at = egg(0.28, 0.265, 0.27, 0);
      b.ball(1, SNOW, [0, 0, 0], { s: [0.28, 0.265, 0.27], seg: 32, rows: 24, vary: 0 });
      face(b, at, awake, { gap: 0.105, y: 0.045, size: 0.04, cheek: 0.175 });
      const [, ny, nz] = at(0, -0.015); b.cone(0.042, 0.22, ORANGE, [0, ny, nz + 0.08], { r: [FLAT, 0, 0], seg: 16, vary: 0 });
      lips(b, at, -0.115, awake);
      b.at(0, 0.18 + (awake ? 0.13 : 0), -0.03, 0, 1, () => { b.lathe([[0.4, 0], [0.2, 0.14], [0.01, 0.27]], (x, y) => C('#ecd6a0').multiplyScalar(0.94 + 0.08 * Math.sin(y * 90)), [0, 0, 0], { seg: 44, vary: 0 }); b.lathe([[0.01, 0.2], [0.2, 0.1], [0.39, -0.01]], '#c9a866', [0, 0, 0], { seg: 44, vary: 0 }); b.ring(0.4, 0.014, '#b98f4d', [0, 0, 0], { r: [FLAT, 0, 0], seg: 44 }); }, -0.12, awake ? 0.2 : -0.06);
      }, LOOK_UP - 0.06);
      scarf(b, 0.6, 0.215, '#c9403c', '#f8efe2', { check: true });
    });
    for (const q of [-1, 1]) { const tip = awake ? [q * 0.55, 0.92, 0.05] : [q * 0.56, 0.52, 0.08]; b.tube([[q * 0.3, 0.45, 0.02], [q * 0.44, awake ? 0.66 : 0.5, 0.04], tip], 0.024, '#7a5338', { n: 8, seg: 8 }); for (const d of [-0.07, 0.07]) b.tube([[q * 0.49, mix(awake ? 0.66 : 0.5, tip[1], 0.55), 0.045], [q * 0.56 + d * (awake ? 1 : 0.2), tip[1] + (awake ? 0.03 : d), 0.07]], 0.016, '#7a5338', { n: 4, seg: 6 }); }
    for (const y of [0.27, 0.42]) b.ball(0.034, DARK, [0, y, 0.375 - Math.abs(y - 0.33) * 0.1], { seg: 12, rows: 9, vary: 0 });
  },
  rabbit: (b, awake) => animal(b, awake, {
    fur: '#f4ece8', belly: '#fffaf6', nose: '#e88a9a', bodyColor: PINK, hand: '#f4ece8',
    ears: (Y, r) => { for (const q of [-1, 1]) b.at(q * 0.13, Y + r * 0.8, -0.02, 0, 1, () => { b.ball(0.085, '#f4ece8', [0, 0.2, 0], { s: [1, 2.6, 0.6], seg: 20, rows: 16, vary: 0 }); b.ball(0.05, '#f3b6bf', [0, 0.2, 0.035], { s: [1, 3, 0.5], seg: 16, rows: 14, vary: 0 }); }, 0, awake ? -q * 0.42 : q > 0 ? -0.62 : 0.12); },
    extra: () => { for (const y of [0.3, 0.42]) b.ball(0.026, CREAM, [0, y, 0.275], { seg: 10, rows: 8, vary: 0 }); b.ball(0.1, '#fffaf6', [0, 0.24, -0.29], { seg: 16, rows: 12, vary: 0 }); },
  }),
  bear: (b, awake) => animal(b, awake, {
    fur: '#f3efe6', belly: '#fffdf8', bodyColor: PURPLE, hand: '#f3efe6', foot: '#f3efe6', headR: 0.355, noseSize: 0.048,
    ears: (Y, r) => { for (const q of [-1, 1]) { b.ball(0.11, '#f3efe6', [q * 0.27, Y + r * 0.74, -0.02], { s: [1, 1, 0.65], seg: 20, rows: 14, vary: 0 }); b.ball(0.062, '#e9c9bd', [q * 0.27, Y + r * 0.74, 0.045], { s: [1, 1, 0.5], seg: 16, rows: 12, vary: 0 }); } },
    extra: () => { b.ring(0.235, 0.06, CREAM, [0, 0.585, 0], { r: [FLAT, 0, 0], seg: 40, vary: 0 }); star(b, 0, 0.36, 0.3, 0.095, YELLOW, { r: [-0.1, 0, 0] }); },
  }),
  fox: (b, awake) => animal(b, awake, {
    fur: '#ec8a45', belly: '#fff4e6', hand: '#5a3a30', foot: '#5a3a30',
    half: (x, y, z) => C('#ec8a45').lerp(C('#fff4e6'), smooth(0.02, -0.14, y - Math.abs(x) * 0.42 + 0.1) * smooth(0.1, 0.4, z)),
    ears: (Y, r) => { for (const q of [-1, 1]) pointed(b, q * 0.2, Y + r * 0.66, -0.02, 0.12, 0.26, '#ec8a45', '#5a3a30', -q * (awake ? 0.05 : 0.26)); },
    extra: () => { const up = awake ? 0.2 : 0; b.tube([[0.12, 0.2, -0.24], [0.36, 0.26 + up * 0.5, -0.3], [0.47, 0.52 + up, -0.22], [0.42, 0.74 + up, -0.18]], (t) => 0.05 + 0.13 * Math.sin(PI * clamp(t * 0.86 + 0.08)), (x, y) => C('#ec8a45').lerp(C('#fff4e6'), smooth(0.56 + up, 0.64 + up, y)), { n: 26, seg: 18, vary: 0 }); scarf(b, 0.58, 0.215, TEAL, CREAM); },
  }),
  squirrel: (b, awake) => animal(b, awake, {
    fur: '#a8683f', belly: '#fbe6c8', noseSize: 0.034,
    ears: (Y, r) => { for (const q of [-1, 1]) pointed(b, q * 0.2, Y + r * 0.7, -0.02, 0.08, 0.2, '#a8683f', '#e9b48c', -q * 0.2); },
    extra: () => {
      const k = awake ? 0.08 : 0; b.tube([[0.04, 0.16, -0.24], [0.2, 0.34, -0.42], [0.36, 0.74 + k, -0.42], [0.38, 1.02 + k, -0.3], [0.24 - k, 1.1 + k, -0.32]], (t) => 0.07 + 0.13 * Math.sin(PI * clamp(t * 0.8 + 0.1)), (x, y, z) => C('#8f5533').lerp(C('#c98a5a'), smooth(0.3, 1, y)), { n: 30, seg: 18, vary: 0 });
      b.at(0, awake ? 1.36 : 0.36, awake ? 0.02 : 0.33, 0, awake ? 1 : 0.9, () => { b.ball(0.1, '#c98a3e', [0, 0, 0], { s: [0.95, 1.1, 0.95], seg: 18, rows: 14, vary: 0 }); b.ball(0.108, '#7a5338', [0, 0.055, 0], { s: [1, 0.62, 1], seg: 18, rows: 12, vary: 0 }); b.cyl(0.014, 0.018, 0.07, '#7a5338', [0, 0.14, 0], { seg: 7 }); });
    },
  }),
  cat: (b, awake) => animal(b, awake, {
    fur: '#9aa3ae', belly: '#f6f4ef', nose: '#e88a9a', noseSize: 0.03, foot: '#f6f4ef', hand: '#f6f4ef',
    half: (x, y, z) => (y > 0.3 && z > -0.2 && Math.abs(Math.sin(x * 9)) < 0.3 ? C('#6f7884') : C('#9aa3ae')),
    ears: (Y, r) => { for (const q of [-1, 1]) pointed(b, q * 0.24, Y + r * 0.6, 0, 0.105, 0.2, '#9aa3ae', '#f3b6bf', -q * 0.3); },
    top: (at) => {
      for (const q of [-1, 1]) for (const k of [0, 1]) b.tube([at(q * 0.17, -0.09 - k * 0.045, 0.01), at(q * 0.3, -0.07 - k * 0.07, 0.05)], 0.0065, '#5c6570', { n: 4, seg: 5 });
      hat(b, [0.03, 0.225 + (awake ? 0.05 : 0), -0.02], 0.17, RED, CREAM, -0.12);
    },
    extra: () => {
      b.tube([[0.1, 0.16, -0.25], [0.34, 0.18, -0.32], [0.46, awake ? 0.5 : 0.34, -0.2], [awake ? 0.5 : 0.4, awake ? 0.76 : 0.5, -0.14]], 0.05, '#9aa3ae', { n: 16, seg: 12, vary: 0 });
    },
  }),
  owl: (b, awake) => b.at(0, 0, 0, 0, 1, () => {
    const at = egg(0.37, 0.44, 0.34, 0.48 + (awake ? 0.12 : 0)), Y = 0.48 + (awake ? 0.12 : 0), W = '#f5f1ea', G = '#b9a58c';
    for (const q of [-1, 1]) { for (const d of [-0.05, 0, 0.05]) b.ball(0.034, ORANGE, [q * 0.13 + d, 0.09 + (awake ? 0.08 : 0), 0.13], { s: [0.8, 0.8, 1.6], seg: 10, rows: 8, vary: 0 }); }
    b.ball(1, (x, y, z) => (z > 0.15 && y < 0.05 && Math.sin(x * 34 + (Math.round(y * 9) % 2) * 1.6) > 0.55 && Math.abs(Math.sin(y * 9 * PI)) < 0.6 ? C(G) : C(W)), [0, Y, 0], { s: [0.37, 0.44, 0.34], seg: 70, rows: 54, vary: 0 });
    for (const q of [-1, 1]) {
      const [ex, ey, ez] = at(q * 0.145, 0.13); b.ball(0.135, '#fffdf8', [ex, ey, ez - 0.03], { s: [1, 1, 0.42], r: [0, q * 0.35, 0], seg: 26, rows: 18, vary: 0 }); b.ball(0.088, YELLOW, [ex, ey, ez + 0.005], { s: [1, 1, 0.4], r: [0, q * 0.35, 0], seg: 24, rows: 16, vary: 0 });
      if (awake) b.tube([-1, -0.5, 0, 0.5, 1].map((k) => [ex + k * 0.06, ey + 0.035 * (1 - k * k) - 0.01, ez + 0.05 - Math.abs(k) * 0.008]), 0.017, '#23272f', { n: 8, seg: 7 });
      else { b.ball(0.055, '#23272f', [ex - q * 0.005, ey, ez + 0.028], { s: [1, 1.05, 0.4], seg: 18, rows: 12, vary: 0 }); b.ball(0.018, '#fff', [ex + 0.018, ey + 0.022, ez + 0.05], { seg: 8, rows: 6 }); }
      pointed(b, q * 0.21, Y + 0.33, 0, 0.09, 0.17, W, G, -q * 0.5);
      if (awake) b.at(q * 0.3, Y + 0.02, -0.04, 0, 1, () => { for (const [k, L] of [[0, 0.42], [1, 0.36], [2, 0.28]]) b.ball(0.09, k ? '#e5dccd' : W, [q * L * 0.5, 0.12 - k * 0.1, -k * 0.02], { s: [L * 5.6, 0.85, 0.45], r: [0, 0, q * (0.55 - k * 0.28)], seg: 20, rows: 12, vary: 0 }); });
      else b.ball(0.13, '#e5dccd', [q * 0.34, Y - 0.05, 0.02], { s: [0.5, 1.9, 1.05], r: [0, 0, q * 0.14], seg: 22, rows: 16, vary: 0 });
    }
    const [bx, by, bz] = at(0, 0.05); b.cone(0.05, 0.12, ORANGE, [bx, by, bz + 0.03], { r: [FLAT + 0.55, 0, 0], seg: 12, vary: 0 }); cheeks(b, at, 0.25, -0.01);
  }, -0.2),
  // These friends have a line: they look along x or along y.
  penguin(b, awake, side) {
    const coat = '#3b4a66', W = '#fdfaf3';
    const body = () => {
      b.ball(1, (x, y, z) => C(coat).lerp(C(W), smooth(0.3, 0.44, z - x * x * 0.55)), [0, 0.42, 0], { s: [0.33, 0.42, 0.31], seg: 60, rows: 46, vary: 0 });
      for (const q of [-1, 1]) { b.ball(0.1, coat, awake ? [q * 0.41, 0.56, 0] : [q * 0.35, 0.42, 0.02], { s: [0.42, 2, 0.95], r: [0, 0, q * (awake ? 1.15 : 0.28)], seg: 20, rows: 14, vary: 0 }); b.ball(0.095, ORANGE, [q * 0.14, 0.035, awake ? 0.02 : 0.17], { s: [1, 0.42, 1.4], r: [awake ? 1.1 : 0, q * 0.25, 0], seg: 16, rows: 10, vary: 0 }); }
    };
    const head = () => {
      const at = egg(0.29, 0.26, 0.28, 0);
      b.ball(1, (x, y, z) => { const eye = Math.min(Math.hypot(x - 0.42, y + 0.02), Math.hypot(x + 0.42, y + 0.02)); return C(coat).lerp(C(W), z > 0 ? Math.max(smooth(0.52, 0.42, eye), smooth(-0.1, -0.24, y) * smooth(0.8, 0.6, Math.abs(x))) : 0); }, [0, 0, 0], { s: [0.29, 0.26, 0.28], seg: 60, rows: 46, vary: 0 });
      face(b, at, awake, { gap: 0.115, y: 0.01, size: 0.045, cheek: 0.185 });
      const [, y, z] = at(0, -0.055); b.cone(0.05, 0.13, ORANGE, [0, y, z + 0.045], { r: [FLAT, 0, 0], s: [1.3, 1, 0.75], seg: 16, vary: 0 });
      hat(b, [0, 0.17, -0.03], 0.17, GREEN, YELLOW, 0.1);
    };
    // It slides on its belly, with the head up.
    if (awake) b.at(0, 0, 0, 0, 1, () => { b.at(0, 0.3, -0.42, 0, 1, body, FLAT * 0.92); b.at(0, 0.5, 0.34, side * TO_CAMERA + awake * 0.25, 1, head, LOOK_UP * 0.8); }, 0, awake * 0.16);
    else { body(); b.at(0, 0.83, 0, side * TO_CAMERA, 1, head, LOOK_UP * 0.7); }
  },
  reindeer(b, awake, side) {
    const fur = '#b57a4c', pale = '#f7e3c6', horn = '#8a5f3e';
    b.at(0, awake ? 0.06 : 0, awake ? -0.06 : 0, 0, 1, () => {
      b.ball(0.24, fur, [0, 0.5, -0.1], { s: [0.92, 0.9, 1.45], seg: 30, rows: 22, vary: 0 }); b.ball(0.17, pale, [0, 0.45, 0.16], { s: [0.95, 1.1, 0.75], seg: 20, rows: 14, vary: 0 });
      for (const q of [-1, 1]) for (const z of [0.14, -0.32]) { const up = awake && (z > 0) === (awake > 0) && (z > 0 || q > 0); b.tube([[q * 0.12, 0.42, z], up ? [q * 0.13, 0.36, z + 0.2] : [q * 0.13, 0.24, z], up ? [q * 0.13, 0.22, z + 0.3] : [q * 0.13, 0.08, z]], 0.055, fur, { n: 8, seg: 12, vary: 0 }); b.ball(0.066, '#5a3a30', up ? [q * 0.13, 0.2, z + 0.31] : [q * 0.13, 0.05, z], { s: [1, 0.8, 1.1], seg: 14, rows: 10, vary: 0 }); }
      b.tube([[0, 0.55, 0.12], [0, 0.72, 0.22]], 0.13, fur, { n: 6, seg: 16, vary: 0 }); b.ball(0.075, pale, [0, 0.6, -0.46], { s: [0.8, 1, 0.8], seg: 14, rows: 10, vary: 0 });
      b.at(0, 0.88, 0.26, side * TO_CAMERA, 1, () => {
      const at = egg(0.24, 0.225, 0.22, 0); b.ball(1, fur, [0, 0, 0], { s: [0.24, 0.225, 0.22], seg: 34, rows: 26, vary: 0 });
      face(b, at, awake, { gap: 0.115, y: 0.05, size: 0.042, cheek: 0.18 });
      const [, my, mz] = at(0, -0.09); b.ball(0.105, pale, [0, my, mz], { s: [1.1, 0.8, 0.85], seg: 20, rows: 14, vary: 0 }); b.ball(0.056, RED, [0, my + 0.045, mz + 0.085], { seg: 16, rows: 12, vary: 0 }); lips(b, (x, y, out = 0) => [x, my + y, mz + 0.085 + out], -0.045, awake);
      for (const q of [-1, 1]) {
        b.ball(0.06, fur, [q * 0.27, 0.07, -0.04], { s: [1.6, 0.75, 0.6], r: [0, 0, q * (awake ? 0.5 : 0.15)], seg: 16, rows: 10, vary: 0 });
        b.tube([[q * 0.1, 0.19, -0.04], [q * 0.2, 0.36, -0.06], [q * 0.18, 0.54, -0.06]], 0.026, horn, { n: 8, seg: 9 }); b.tube([[q * 0.17, 0.29, -0.05], [q * 0.32, 0.39, -0.05]], 0.022, horn, { n: 5, seg: 8 }); b.tube([[q * 0.2, 0.4, -0.06], [q * 0.31, 0.52, -0.06]], 0.02, horn, { n: 5, seg: 8 });
      }
      }, LOOK_UP * 0.7);
      b.at(0, 0.68, 0.18, 0, 1, () => { b.ring(0.15, 0.038, RED, [0, 0, 0], { r: [FLAT - 0.5, 0, 0], seg: 30, vary: 0 }); b.ball(0.055, GOLD, [0, -0.1, 0.16], { seg: 16, rows: 12, vary: 0 }); });
      b.box(0.34, 0.05, 0.3, BLUE, [0, 0.71, -0.14], { round: 0.02, seg: 4, vary: 0 }); for (const q of [-1, 1]) b.box(0.04, 0.2, 0.3, BLUE, [q * 0.21, 0.6, -0.14], { r: [0, 0, q * 0.25], round: 0.02, seg: 4, vary: 0 });
    });
  },
  seal(b, awake, side) {
    const fur = '#8fa3b5', pale = '#dfe8ee';
    b.ball(1, (x, y, z) => C(fur).lerp(C(pale), smooth(-0.15, -0.5, y)), [0, 0.22, -0.08], { s: [0.27, 0.22, 0.46], seg: 40, rows: 28, vary: 0 });
    b.tube([[0, 0.24, 0.12], [0, 0.4, 0.22], [0, 0.55, 0.24]], (t) => 0.22 - t * 0.02, (x, y, z) => C(fur).lerp(C(pale), smooth(0.32, 0.42, z)), { n: 14, seg: 24, vary: 0 });
    b.at(0, 0.62, 0.24, side * TO_CAMERA, 1, () => {
    const at = egg(0.245, 0.225, 0.225, 0); b.ball(1, fur, [0, 0, 0], { s: [0.245, 0.225, 0.225], seg: 34, rows: 26, vary: 0 });
    face(b, at, awake, { gap: 0.115, y: 0.04, size: 0.05, cheek: 0.18 });
    const [, my, mz] = at(0, -0.06); for (const q of [-1, 1]) { b.ball(0.06, pale, [q * 0.045, my, mz], { s: [1, 0.85, 0.8], seg: 16, rows: 12, vary: 0 }); for (const k of [0, 1]) b.tube([[q * 0.08, my - k * 0.03, mz + 0.03], [q * 0.2, my + 0.01 - k * 0.05, mz + 0.03]], 0.006, '#5c6570', { n: 4, seg: 5 }); }
    b.ball(0.036, DARK, [0, my + 0.045, mz + 0.04], { s: [1.2, 0.85, 0.8], seg: 14, rows: 10, vary: 0 }); lips(b, (x, y, out = 0) => [x, my + y, mz + 0.05 + out], -0.05, awake);
    }, LOOK_UP * 0.8);
    for (const q of [-1, 1]) { b.ball(0.1, '#7d92a5', awake ? [q * 0.33, 0.3, 0.14] : [q * 0.29, 0.08, 0.14], { s: [1.5, 0.36, 0.85], r: [0, q * 0.4, q * (awake ? 0.7 : -0.18)], seg: 18, rows: 12, vary: 0 }); b.ball(0.09, '#7d92a5', [q * 0.1, awake ? 0.42 : 0.13, awake ? -0.56 : -0.58], { s: [0.75, 0.34, 1.6], r: [awake ? 0.9 : 0, -q * 0.45, 0], seg: 18, rows: 12, vary: 0 }); }
    if (awake) b.at(0, awake > 0 ? 1.0 : 1.22, 0.24, awake, 1, () => b.ball(0.15, (x, y, z) => [RED, CREAM, YELLOW, CREAM, BLUE, CREAM][Math.floor(((Math.atan2(z, x) + PI) / (PI * 2)) * 5.999)], [0, 0, 0], { seg: 48, rows: 20, vary: 0 }));
  },
  // An elephant throws a snowball with its trunk.
  elephant(b, awake, side) {
    const skin = '#93a9cf', pale = '#dfe6f6', ear = '#f0b9c4';
    b.at(0, 0, awake ? 0.05 : -0.04, 0, 1, () => {
      b.ball(0.33, skin, [0, 0.42, -0.14], { s: [0.98, 0.95, 1.12], seg: 34, rows: 24, vary: 0 }); b.ball(0.24, pale, [0, 0.36, 0.0], { s: [0.95, 0.95, 1], seg: 22, rows: 16, vary: 0 });
      for (const q of [-1, 1]) for (const z of [0.08, -0.36]) { b.cyl(0.105, 0.115, 0.3, skin, [q * 0.18, 0.15, z], { seg: 20, vary: 0 }); for (const d of [-0.05, 0, 0.05]) b.ball(0.026, pale, [q * 0.18 + d, 0.035, z + 0.1], { seg: 8, rows: 6, vary: 0 }); }
      b.tube([[0, 0.5, -0.48], [0.05, 0.42, -0.58], [0.02, 0.3, -0.6]], 0.024, skin, { n: 8, seg: 8, vary: 0 });
      b.at(0, 0.8, 0.12, side * TO_CAMERA, 1, () => {
        const at = egg(0.29, 0.27, 0.26, 0); b.ball(1, skin, [0, 0, 0], { s: [0.29, 0.27, 0.26], seg: 36, rows: 28, vary: 0 });
        face(b, at, awake, { gap: 0.13, y: 0.04, size: 0.048, cheek: 0.21 });
        for (const q of [-1, 1]) b.at(q * 0.25, 0.04, -0.06, q * (awake ? 0.15 : 0.55), 1, () => { b.ball(0.23, skin, [q * 0.14, 0, 0], { s: [0.92, 1.1, 0.22], seg: 28, rows: 20, vary: 0 }); b.ball(0.16, ear, [q * 0.14, -0.01, 0.035], { s: [0.92, 1.1, 0.2], seg: 24, rows: 16, vary: 0 }); });
        const trunk = awake ? [[0, -0.05, 0.2], [0, -0.07, 0.38], [0, 0.02, 0.52], [0, 0.12, 0.6]] : [[0, -0.05, 0.2], [0, -0.17, 0.34], [0, -0.1, 0.48], [0, 0.1, 0.5], [0, 0.22, 0.42]];
        b.tube(trunk, (t) => 0.095 - t * 0.032, (x, y, z) => C(skin).multiplyScalar(0.95 + 0.06 * Math.sin((y + z) * 60)), { n: 26, seg: 18, vary: 0 });
        if (!awake) b.ball(0.12, SNOW, [0, 0.33, 0.4], { seg: 22, rows: 16, vary: 0 });
        hat(b, [0, 0.2, -0.04], 0.17, YELLOW, RED, awake * 0.12);
      }, LOOK_UP * 0.7);
      b.at(0, 0.6, 0.04, 0, 1, () => { b.ring(0.21, 0.052, RED, [0, 0, 0], { r: [FLAT - 0.35, 0, 0], seg: 36, vary: 0 }); });
      b.box(0.44, 0.04, 0.36, RED, [0, 0.74, -0.2], { round: 0.02, seg: 4, vary: 0 }); for (const q of [-1, 1]) b.box(0.05, 0.26, 0.36, (x, y) => (y < -0.07 ? YELLOW : RED), [q * 0.29, 0.61, -0.2], { r: [0, 0, q * 0.32], round: 0.02, seg: 6, vary: 0 });
    });
  },
  // A small dragon (rồng con) with gold horns and a red mane.
  dragon: (b, awake) => animal(b, awake, {
    fur: '#4fae8c', belly: '#ffeaa8', nose: '#2f7a60', noseSize: 0.032, muzzle: '#7fcfae', foot: '#3f9678', headR: 0.345,
    ears: (Y, r) => {
      for (const q of [-1, 1]) { b.tube([[q * 0.14, r * 0.8, -0.04], [q * 0.2, r * 1.2, -0.06], [q * 0.31, r * 1.45, -0.04]], (t) => 0.048 - t * 0.026, GOLD, { n: 10, seg: 10, vary: 0 }); b.tube([[q * 0.19, r * 1.12, -0.06], [q * 0.12, r * 1.42, -0.05]], 0.022, GOLD, { n: 5, seg: 8, vary: 0 }); b.ball(0.09, '#3f9678', [q * 0.36, 0.06, -0.06], { s: [1.5, 0.75, 0.5], r: [0, 0, q * (awake ? 0.6 : 0.2)], seg: 16, rows: 12, vary: 0 }); }
      for (let k = 0; k < 6; k++) { const a = -0.2 - k * 0.42; b.ball(0.085, k % 2 ? '#f0673f' : RED, [0, Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02], { s: [0.75, 1.3, 1], r: [a, 0, 0], seg: 14, rows: 10, vary: 0 }); }
    },
    top: (at) => { for (const q of [-1, 1]) b.tube([at(q * 0.13, -0.09, 0.03), at(q * 0.27, -0.05, 0.11), [q * 0.42, awake ? 0.12 : -0.12, 0.3]], 0.011, GOLD, { n: 10, seg: 7, vary: 0 }); },
    extra: () => {
      const w = awake * 0.12; b.tube([[0.04, 0.2, -0.24], [0.26, 0.16, -0.4], [0.46, 0.3 + w, -0.34], [0.5, 0.52 + w, -0.22]], (t) => 0.11 - t * 0.06, '#4fae8c', { n: 22, seg: 16, vary: 0 });
      for (const [x, y, c] of [[0.5, 0.62, RED], [0.44, 0.58, '#f0673f'], [0.57, 0.57, YELLOW]]) b.ball(0.07, c, [x, y + w, -0.21], { s: [0.75, 1.4, 0.75], seg: 14, rows: 10, vary: 0 });
      if (awake) for (const q of [-1, 1]) b.at(q * 0.24, 0.5, -0.2, q * 0.5, 1, () => { for (const [k, L] of [[0, 0.4], [1, 0.34], [2, 0.26]]) b.ball(0.08, k % 2 ? '#ffd34d' : '#f29a3c', [q * L * 0.5, 0.16 - k * 0.1 + w * 0.6, -k * 0.02], { s: [L * 6, 0.8, 0.4], r: [0, 0, q * (0.5 - k * 0.25)], seg: 18, rows: 12, vary: 0 }); });
      for (const y of [0.24, 0.34, 0.44]) b.tube([[-0.13, y, 0.265 - Math.abs(y - 0.33) * 0.3], [0, y - 0.015, 0.31 - Math.abs(y - 0.33) * 0.3], [0.13, y, 0.265 - Math.abs(y - 0.33) * 0.3]], 0.009, '#e6c25a', { n: 8, seg: 6, vary: 0 });
    },
  }),
  // A cup of hot chocolate. The cup is white with a blue pattern, as the cups of Bát Tràng.
  cup: (b, awake) => {
    const blue = '#3f6fb4';
    b.at(0, awake ? 0.08 : 0, 0, 0, 1, () => {
      for (const q of [-1, 1]) b.ball(0.095, blue, [q * 0.15, 0.06, 0.1], { s: [0.95, 0.7, 1.25], seg: 18, rows: 12, vary: 0 });
      const paint = (x, y, z) => { const a = Math.atan2(z, x); if (Math.abs(y - 0.72) < 0.018 || Math.abs(y - 0.2) < 0.015) return C(blue); if (y > 0.6 && y < 0.68) return C(Math.sin(a * 16) > 0.35 ? blue : '#fbfaf6'); if (y > 0.22 && y < 0.31) return C(Math.abs(Math.sin(a * 8)) * 0.09 > y - 0.215 ? '#5f8fd0' : '#fbfaf6'); return C('#fbfaf6'); };
      b.lathe([[0.02, 0.1], [0.2, 0.1], ...Array.from({ length: 60 }, (_, i) => { const y = 0.12 + (0.63 * i) / 59; return [0.36 - 0.13 * (1 - (y - 0.12) / 0.63) ** 2.4, y]; }), [0.375, 0.79], [0.335, 0.79], [0.32, 0.74], [0.02, 0.72]], paint, [0, 0, 0], { seg: 120, vary: 0 });
      b.cyl(0.33, 0.33, 0.02, '#7a4a33', [0, 0.745, 0], { seg: 40, vary: 0 });
      for (const [x, z, c] of [[-0.1, 0.09, '#fffaf4'], [0.12, 0.12, '#ffd9e2'], [0.02, -0.1, '#fffaf4'], [0.18, -0.07, '#fffaf4'], [-0.17, -0.08, '#ffd9e2']]) b.box(0.12, 0.1, 0.12, c, [x, 0.79 + (awake ? 0.03 : 0), z], { r: [0.2, x * 9, 0.1], round: 0.035, seg: 4, vary: 0 });
      b.ring(0.13, 0.04, '#fbfaf6', [0.42, 0.46, -0.06], { s: [0.95, 1.2, 1], seg: 34, vary: 0 });
      const at = egg(0.36, 0.6, 0.345, 0.47); face(b, at, awake, { gap: 0.125, y: 0.02, size: 0.048, cheek: 0.2 }); lips(b, at, -0.07, awake);
      steam(b, awake ? awake * 0.05 : 0, 0.94, 0, awake || 1, awake ? 1.15 : 0.85);
      if (awake) b.at(awake * -0.36, 0.5, 0.06, 0, 1, () => { b.tube([[0, 0, 0], [awake * -0.12, 0.06, 0.02], [awake * -0.17, 0.24, 0.02]], 0.045, blue, { n: 8, seg: 10 }); b.ball(0.065, blue, [awake * -0.17, 0.26, 0.02], { seg: 14, rows: 10 }); });
    }, 0, awake * 0.1);
  },
  // A small steam train. It goes along its line and comes back.
  train(b, awake, side) {
    b.at(0, 0, 0.04, 0, 1, () => {
      const blue = '#3f7fb8';
      b.box(0.44, 0.1, 0.92, DARK, [0, 0.17, -0.02], { round: 0.03, seg: 3, vary: 0 });
      b.cyl(0.2, 0.2, 0.52, RED, [0, 0.42, 0.14], { seg: 34, r: [FLAT, 0, 0], vary: 0 }); for (const z of [0, 0.22]) b.ring(0.205, 0.018, GOLD, [0, 0.42, z], { seg: 36, vary: 0 });
      b.box(0.42, 0.46, 0.34, blue, [0, 0.45, -0.28], { round: 0.04, seg: 4, vary: 0 }); b.box(0.52, 0.08, 0.46, RED, [0, 0.72, -0.28], { round: 0.035, seg: 4, vary: 0 }); cap(b, 0, 0.76, -0.28, 0.24, 0.28);
      for (const q of [-1, 1]) b.box(0.02, 0.17, 0.18, awake ? '#ffe88a' : '#cfe6f3', [q * 0.212, 0.53, -0.28], { round: 0.008, vary: 0 });
      b.lathe([[0.02, 0], [0.065, 0], [0.065, 0.16], [0.11, 0.26], [0.02, 0.26]], DARK, [0, 0.6, 0.27], { seg: 24, vary: 0 }); b.ball(0.07, GOLD, [0, 0.62, 0.06], { seg: 18, rows: 12, vary: 0 });
      for (const q of [-1, 1]) for (const [z, r] of [[0.28, 0.11], [0.04, 0.11], [-0.28, 0.15]]) { b.cyl(r, r, 0.07, YELLOW, [q * 0.24, r, z], { seg: 24, r: [0, 0, FLAT], vary: 0 }); b.cyl(r * 0.4, r * 0.4, 0.09, RED, [q * 0.24, r, z], { seg: 16, r: [0, 0, FLAT], vary: 0 }); }
      if (awake) steam(b, 0, 0.96, 0.24, awake, 1.5);
      b.at(0, 0.43, 0.38, side * TO_CAMERA * 0.4, 1, () => { b.ball(0.2, '#fbe6c8', [0, 0, -0.02], { s: [1, 1, 0.45], seg: 28, rows: 20, vary: 0 }); const at = egg(0.2, 0.2, 0.09, 0, -0.02); face(b, at, awake, { gap: 0.075, y: 0.035, size: 0.034, cheek: 0.125 }); lips(b, at, -0.05, awake); b.ball(0.03, RED, at(0, 0, 0.01), { seg: 12, rows: 9, vary: 0 }); }, LOOK_UP * 0.4);
    });
  },
};

// ---- Things ----

const LIGHTS = [RED, YELLOW, BLUE, '#ef7fa0', ORANGE];
/** A gold star, bright when the light is on. */
const topStar = (b, y, R, on) => { b.at(0, y, 0, PI / 4, 1, () => star(b, 0, 0, 0, R, on ? '#ffe14d' : GOLD)); };
const bow = (b, y, s, color) => b.at(0, y, 0, 0, s, () => { for (const q of [-1, 1]) b.ring(0.1, 0.04, color, [q * 0.1, 0.05, 0], { r: [0, 0, 0], s: [1.15, 0.72, 1], seg: 24, vary: 0 }); b.ball(0.055, color, [0, 0.03, 0], { seg: 14, rows: 10, vary: 0 }); });
/** A box with a ribbon. When it is open, the lid is up. */
const giftBox = (b, w, h, color, ribbon, open, out = null) => {
  b.box(w, h, w, color, [0, h / 2, 0], { round: 0.03, seg: 4, vary: 0 }); for (const [x, z] of [[w * 0.2, w + 0.02], [w + 0.02, w * 0.2]]) b.box(x, h - 0.01, z, ribbon, [0, h / 2, 0], { round: 0.02, seg: 3, vary: 0 });
  const lid = () => { const c = C(color).multiplyScalar(1.12); b.box(w + 0.08, 0.13, w + 0.08, () => c, [0, 0, 0], { round: 0.03, seg: 4, vary: 0 }); for (const [x, z] of [[w * 0.2, w + 0.1], [w + 0.1, w * 0.2]]) b.box(x, 0.14, z, ribbon, [0, 0, 0], { round: 0.02, seg: 3, vary: 0 }); bow(b, 0.1, w * 2.1, ribbon); };
  if (!open) b.at(0, h, 0, 0, 1, lid); else { b.box(w - 0.06, 0.02, w - 0.06, '#fff2b8', [0, h + 0.002, 0], { round: 0.005, vary: 0 }); out?.(); b.at(-0.1, h + 0.5, -0.1, 0.3, 1, lid, -0.45, 0.45); }
};
const flame = (b, k) => { for (const [r, h, c, y] of [[0.2, 0.62, '#f2743a', 0.12], [0.14, 0.44, '#ffc23a', 0.1], [0.08, 0.28, '#fff2a0', 0.08]]) b.lathe([[0.01, 0], [r * 0.8, h * 0.1], [r, h * 0.28], [r * 0.62, h * 0.6], [r * 0.2, h * 0.86], [0.005, h]].map(([x, q]) => [x * k, q * k]), c, [(0.2 - r) * 1.2 * k, y, (0.2 - r) * 1.2 * k], { seg: 24, vary: 0 }); };
const stick = (b, a, c, r, color) => b.tube([a, a.map((v, i) => (v + c[i]) / 2), c], r, color, { n: 6, seg: 12 });
const stripes = (n, one = RED, two = '#fffaf2') => (t) => C(Math.floor(t * n) % 2 ? one : two);

/** Things with a face and two feet. They look at the camera, as the animals do. */
const LIVELY = {
  // A golden bell with a red bow. It swings.
  bell: (b, awake) => {
    feet(b, '#c4503a', { x: 0.16, z: 0.24, r: 0.12 });
    b.at(0, awake ? 0.14 : 0.05, 0, 0, 1, () => {
      const side = [[0.4, 0.1], [0.415, 0.15], [0.36, 0.24], [0.32, 0.4], [0.3, 0.56], [0.24, 0.72], [0.12, 0.83], [0.02, 0.86]];
      b.lathe([[0.02, 0.1], ...side], (x, y) => (y < 0.18 ? C('#dd9a24') : C(GOLD).lerp(C('#ffe48c'), smooth(0.35, 0.85, y) * 0.6)), [0, 0, 0], { seg: 60, vary: 0 });
      b.ring(0.325, 0.022, '#dd9a24', [0, 0.38, 0], { r: [FLAT, 0, 0], seg: 50, vary: 0 }); b.ball(0.08, '#c98a26', [0, 0.08, 0.12], { seg: 18, rows: 12, vary: 0 });
      b.ring(0.075, 0.028, '#dd9a24', [0, 0.93, 0], { seg: 26, vary: 0 }); bow(b, 0.8, 1.15, RED);
      const at = (x, y, out = 0) => { const Y = 0.55 + y, r = 0.32 - 0.3 * Math.max(0, Y - 0.5) ** 1.5 - 0.02; return [x, Y, Math.sqrt(Math.max(0.01, r * r - x * x)) + out]; };
      face(b, at, awake, { gap: 0.115, y: 0.05, size: 0.05, cheek: 0.19 }); lips(b, at, -0.04, awake);
    }, 0, awake * 0.22);
  },
  // A thick candy cane.
  candy: (b, awake) => b.at(0, 0, 0, 0, 1.24, () => {
    feet(b, '#fffaf2', { x: 0.12, z: 0.08, r: 0.1 });
    b.at(-0.1, awake ? 0.14 : 0.04, 0, 0, 1, () => {
      b.tube([[0.06, 0.02, 0], [0.05, 0.3, 0], [0.04, 0.62, 0], [0.09, 0.86, 0], [0.24, 0.98, 0], [0.39, 0.88, 0], [0.42, 0.72, 0]], (q) => 0.135 - 0.03 * q, (x, y, z) => { const way = y < 0.72 && x < 0.24 ? y : 0.72 + 0.19 * (PI - Math.atan2(y - 0.72, x - 0.24)); return C(Math.sin((way + 0.45 * (x < 0.24 ? x : 0) + 0.3 * z) * 34) > 0 ? RED : '#fffaf2'); }, { n: 150, seg: 40, vary: 0 });
      b.ball(0.137, RED, [0.06, 0.04, 0], { s: [1, 0.6, 1], seg: 24, rows: 16, vary: 0 }); b.ball(0.104, '#fffaf2', [0.42, 0.715, 0], { s: [1, 0.75, 1], seg: 20, rows: 14, vary: 0 });
      // The face is on a white part, so that the stripes do not hide it.
      b.ball(1, '#fffaf2', [0.045, 0.47, 0.03], { s: [0.22, 0.195, 0.15], seg: 40, rows: 30, vary: 0 });
      const f = egg(0.22, 0.195, 0.15, 0.47, 0.03), at = (x, y, out) => { const q = f(x, y, out); return [q[0] + 0.045, q[1], q[2]]; };
      face(b, at, awake, { gap: 0.08, y: 0.035, size: 0.044, cheek: 0.14 }); b.at(0, 0, 0, 0, 1, () => lips(b, at, -0.05, awake));
      b.at(0.05, 0.27, 0.06, 0, 0.8, () => bow(b, 0, 1, GREEN));
    }, 0, awake * 0.2);
  }),
  // A snow globe with a small house. The glass is a painted ball, and the face is on the foot of the globe.
  globe: (b, awake) => {
    feet(b, '#8a5636', { x: 0.17, z: 0.23, r: 0.11 });
    b.at(0, awake ? 0.14 : 0.07, 0, 0, 1, () => {
      const wood = (r) => [[0.02, 0.05], [r + 0.06, 0.05], [r + 0.085, 0.1], [r + 0.05, 0.2], [r + 0.02, 0.3], [r - 0.03, 0.36], [0.02, 0.36]];
      b.lathe(wood(0.3), (x, y) => C('#4f93c9').lerp(C('#3f78b0'), smooth(0.3, 0.05, y)), [0, 0, 0], { seg: 60, vary: 0 }); b.ring(0.3, 0.032, GOLD, [0, 0.34, 0], { r: [FLAT, 0, 0], seg: 54, vary: 0 });
      const at = (x, y, out = 0) => { const Y = 0.2 + y, r = 0.35 - 0.12 * (Y - 0.2); return [x, Y, Math.sqrt(Math.max(0.01, r * r - x * x)) + out]; };
      face(b, at, awake, { gap: 0.115, y: 0.035, size: 0.045, cheek: 0.19 }); lips(b, at, -0.045, awake);
      b.at(0, 0.68, 0, 0, 1, () => {
        b.ball(1, (x, y) => { const hill = -0.18 + 0.12 * Math.sin(x * 3 + 1); return y < hill ? C('#ffffff') : C(awake ? '#8fc4e8' : '#a9cfe6').lerp(C('#d8ecf6'), smooth(0.2, -0.5, y)); }, [0, 0, 0], { s: 0.36, seg: 90, rows: 70, vary: 0 });
        const on = (x, y, out = 0) => [x, y, Math.sqrt(Math.max(0, 1 - (x / 0.36) ** 2 - (y / 0.36) ** 2)) * 0.36 + out];
        b.at(...on(0.01, -0.07, -0.01), 0, 1.25, () => { b.box(0.17, 0.13, 0.05, '#f6d9a0', [0, 0.05, 0], { round: 0.015, vary: 0 }); b.slab(shape([[-0.13, 0], [0.13, 0], [0, 0.12]]), 0.05, RED, { p: [0, 0.11, -0.02], bevel: 0.01, vary: 0 }); b.box(0.05, 0.08, 0.02, awake ? '#fff2a4' : '#7a5338', [0, 0.03, 0.03], { round: 0.005, vary: 0 }); }, -0.2);
        const dots = awake ? 30 : 8; for (let k = 0; k < dots; k++) { const a = k * 2.4 + (awake < 0 ? 1.1 : 0), r = 0.06 + 0.25 * Math.sqrt((k + 0.5) / dots), y = awake ? Math.sin(a) * r : -0.2 + Math.abs(Math.sin(a)) * r * 0.5 + (k % 3) * 0.12; b.ball(0.018, '#ffffff', on(Math.cos(a) * r, y, 0.002), { seg: 8, rows: 6, vary: 0 }); }
        b.tube([[-0.22, 0.12], [-0.17, 0.2], [-0.09, 0.26]].map(([x, y]) => on(x, y, 0.004)), 0.02, '#ffffff', { n: 10, seg: 8 });
      });
    }, 0, awake * 0.16);
  },
  // A present with a face. When it wakes, its lid jumps.
  present: (b, awake) => {
    feet(b, TEAL, { x: 0.16, z: 0.14, r: 0.105 });
    b.at(0, awake ? 0.1 : 0.03, 0, 0, 1, () => {
      const paper = (x, y) => (Math.abs(x) < 0.055 ? C(RED) : Math.sin(x * 34) * Math.sin(y * 34) > 0.86 ? C('#ffe9a8') : C(YELLOW));
      b.box(0.58, 0.46, 0.5, paper, [0, 0.31, 0], { round: 0.06, seg: 22, vary: 0 });
      const at = (x, y, out = 0) => [x, 0.33 + y, 0.255 + out - 0.05 * Math.max(0, Math.abs(x) - 0.22)];
      // The face hides the ribbon in front.
      b.ball(1, YELLOW, [0, 0.33, 0.24], { s: [0.25, 0.17, 0.02], seg: 40, rows: 24, vary: 0 });
      face(b, at, awake, { gap: 0.12, y: 0.03, size: 0.05, cheek: 0.2 }); lips(b, at, -0.06, awake);
      b.at(awake * 0.05, awake ? 0.72 : 0.58, 0, 0, 1, () => { b.box(0.66, 0.13, 0.58, (x, y) => (Math.abs(x) < 0.06 ? C(RED) : C('#fbd96a')), [0, 0, 0], { round: 0.05, seg: 14, vary: 0 }); b.box(0.665, 0.06, 0.12, RED, [0, 0.055, 0], { round: 0.02, vary: 0 }); bow(b, 0.07, 1.7, RED); }, 0, awake * 0.2);
      if (awake) for (const [x, y, z, c] of [[0.34, 0.86, 0.1, BLUE], [-0.36, 0.9, 0.14, PINK], [0.28, 1.08, -0.1, GREEN]]) b.ball(0.04, c, [x * awake, y, z], { seg: 10, rows: 8, vary: 0 });
    }, 0, awake * 0.08);
  },
  // A gingerbread house. The two windows are over the face.
  cake: (b, awake) => {
    const w = '#c4803f', ice = '#fffaf2';
    feet(b, '#8f5533', { x: 0.17, z: 0.17, r: 0.1 });
    b.at(0, awake ? 0.1 : 0.04, 0, 0, 1, () => {
      b.box(0.64, 0.46, 0.5, w, [0, 0.27, 0], { round: 0.05, seg: 4, vary: 0 }); b.slab(shape([[-0.31, 0], [0.31, 0], [0, 0.34]]), 0.44, w, { p: [0, 0.48, -0.22], bevel: 0.02, vary: 0 });
      for (const q of [-1, 1]) b.at(q * 0.19, 0.68, 0, 0, 1, () => { b.box(0.54, 0.08, 0.66, '#8f5533', [0, 0, 0], { round: 0.03, seg: 4, vary: 0 }); b.box(0.52, 0.06, 0.62, ice, [0, 0.05, 0], { round: 0.028, seg: 4, vary: 0 }); for (let i = 0; i < 5; i++) b.ball(0.04, LIGHTS[(i + (q > 0 ? 2 : 0)) % 5], [-0.12 + (i % 2) * 0.2, 0.09, -0.22 + i * 0.11], { seg: 12, rows: 9, vary: 0 }); }, 0, -q * 0.83);
      for (let i = 0; i < 6; i++) b.ball(0.046, ice, [0, 0.89, -0.27 + i * 0.108], { seg: 12, rows: 9, vary: 0 });
      // Drops of sugar hang from the roof, and the wall has a white line.
      for (let i = 0; i < 7; i++) b.ball(0.034, ice, [-0.3 + i * 0.1, 0.06 + (i % 2) * 0.012, 0.25], { s: [1.2, 0.8, 0.6], seg: 12, rows: 9, vary: 0 });
      const at = (x, y, out = 0) => [x, 0.29 + y, 0.254 + out]; face(b, at, awake, { gap: 0.13, y: 0.04, size: 0.05, cheek: 0.215 }); lips(b, at, -0.055, awake);
      b.ball(0.085, awake ? '#fff0a0' : '#ffd062', [0, 0.6, 0.235], { s: [1, 1, 0.3], seg: 20, rows: 14, vary: 0 }); b.ring(0.088, 0.014, ice, [0, 0.6, 0.25], { seg: 28, vary: 0 });
      b.box(0.13, 0.26, 0.13, w, [0.22, 0.86, -0.12], { round: 0.02, vary: 0 }); cap(b, 0.22, 0.99, -0.12, 0.1, 0.45);
      if (awake) { const h = new T.Shape(); h.moveTo(0, -0.11); h.bezierCurveTo(-0.2, 0.04, -0.09, 0.17, 0, 0.07); h.bezierCurveTo(0.09, 0.17, 0.2, 0.04, 0, -0.11); b.slab(h, 0.05, '#f0708a', { p: [awake > 0 ? 0.24 : 0.1, awake > 0 ? 1.24 : 1.34, -0.12], s: awake > 0 ? 1.1 : 1.4, bevel: 0.025, vary: 0 }); }
    }, 0, awake * 0.08);
  },
};

const DECOS = {
  fir(b, awake) { b.cyl(0.07, 0.09, 0.24, '#8a5f3e', [0, 0.12, 0], { seg: 14 }); b.at(0, 0, 0, 0, 1, () => { branches(b, 0.2, 0.46, 0.5, 0.5); branches(b, 0.52, 0.36, 0.44, 2.2); branches(b, 0.82, 0.25, 0.4, 4); if (awake) for (let k = 0; k < 13; k++) { const a = k * 2.1, q = k / 13, r = mix(0.41, 0.16, q); b.ball(0.05, LIGHTS[(k + (awake < 0 ? 2 : 0)) % 5], [Math.cos(a) * r, 0.24 + q * 0.72, Math.sin(a) * r], { seg: 14, rows: 10, vary: 0 }); } topStar(b, 1.2, awake ? 0.13 : 0.1, awake); }, 0, awake * 0.05); },
  // The star lantern of the Mid-Autumn festival, on a stick.
  lantern(b, awake) { b.cyl(0.03, 0.035, 0.7, WOOD, [0, 0.35, 0], { seg: 10 }); cap(b, 0, 0.02, 0, 0.17, 0.3); b.at(0, 0.88, 0, PI / 4, 1, () => { b.ring(0.33, 0.018, GOLD, [0, 0, 0], { seg: 44, vary: 0 }); star(b, 0, 0, 0, 0.33, awake ? '#ff5a35' : '#d8452f'); star(b, 0, 0, 0.07, 0.17, awake ? '#ffe876' : YELLOW); for (const q of [-1, 1]) for (let k = 0; k < 3; k++) b.tube([[q * 0.2, -0.27, 0], [q * (0.2 + (k - 1) * 0.03), -0.36, 0], [q * (0.2 + (k - 1) * 0.045), -0.46, 0]], 0.012, YELLOW, { n: 5, seg: 6 }); }, 0, awake * 0.22); },
  campfire(b, awake) { for (let k = 0; k < 9; k++) { const a = (k * PI * 2) / 9; b.ball(0.095, ['#9aa3ae', '#b4bbc3', '#868f9a'][k % 3], [Math.cos(a) * 0.36, 0.06, Math.sin(a) * 0.36], { s: [1, 0.8, 1], seg: 14, rows: 10 }); } for (let k = 0; k < 4; k++) { const a = k * (PI / 4) + 0.3; stick(b, [Math.cos(a) * 0.27, 0.07, Math.sin(a) * 0.27], [-Math.cos(a) * 0.27, 0.12, -Math.sin(a) * 0.27], 0.05, '#8a5f3e'); } b.at(0, 0, 0, awake < 0 ? 1.6 : 0, 1, () => flame(b, awake > 0 ? 1.45 : awake ? 1.2 : 0.85), awake * 0.06); if (awake) for (const [x, y, z] of [[0.24, 0.72, 0.1], [-0.18, 0.86, 0.16], [0.08, 1.06, -0.06], [-0.24, 0.6, -0.1]]) b.ball(0.026, '#ffd34d', [x * awake, y + (awake < 0 ? 0.12 : 0), z], { seg: 8, rows: 6, vary: 0 }); },
  // An igloo. When it wakes, the light is on.
  igloo(b, awake) {
    const brick = (x, y, z) => { const row = Math.floor(y * 6.2), a = Math.atan2(z, x) / (PI * 2), n = [20, 18, 16, 12, 8, 4, 1][clamp(row, 0, 6)], u = a * n + (row % 2) * 0.5, line = Math.min(Math.abs(u - Math.round(u)) * (7 / n) * 2.6, (y * 6.2 - row) * 0.5); return C(line < 0.045 ? '#b5cfe4' : '#eef5fb'); };
    b.geo(new T.SphereGeometry(1, 180, 90, 0, PI * 2, 0, PI / 2), brick, { s: [0.47, 0.52, 0.47], vary: 0 });
    b.at(0, 0, 0, PI / 4, 1, () => { b.geo(new T.CylinderGeometry(0.21, 0.21, 0.24, 30, 1, false, -FLAT, PI).rotateX(-FLAT).rotateZ(PI), SNOW, { p: [0, 0.02, 0.44], vary: 0 }); b.slab((() => { const q = new T.Shape(); q.moveTo(-0.145, 0); q.lineTo(-0.145, 0.05); q.absarc(0, 0.05, 0.145, PI, 0, true); q.lineTo(0.145, 0); q.closePath(); return q; })(), 0.01, awake ? '#ffe894' : '#f0b04e', { p: [0, 0, 0.555], bevel: 0.004, vary: 0 }); if (awake) b.at(0, 0.0, 0.6, 0, 0.42, () => { const at = egg(0.3, 0.28, 0.25, 0.22); b.ball(1, '#8a6a58', [0, 0.22, 0], { s: [0.3, 0.28, 0.25], seg: 26, rows: 20, vary: 0 }); for (const q of [-1, 1]) b.ball(0.12, '#8a6a58', [q * 0.24, 0.48, 0], { s: [1, 1, 0.5], seg: 16, rows: 12, vary: 0 }); joy(b, at, 0.12, 0.03, 0.06); const [, y, z] = at(0, -0.07); b.ball(0.045, PINK, [0, y, z + 0.02], { seg: 10, rows: 8 }); }); });
    cap(b, 0, 0.5, 0, 0.2, 0.25);
  },
  lamp(b, awake) { const iron = '#3f5a5c'; cap(b, 0, 0.02, 0, 0.2, 0.3); b.lathe([[0.13, 0], [0.13, 0.06], [0.07, 0.12], [0.04, 0.2], [0.035, 1.0], [0.07, 1.04], [0.01, 1.06]], iron, [0, 0, 0], { seg: 20, vary: 0 }); b.lathe([[0.02, 1.04], [0.09, 1.06], [0.15, 1.3], [0.02, 1.32]], awake ? '#fff0a0' : '#ffd062', [0, 0, 0], { seg: 6, vary: 0 }); for (let k = 0; k < 6; k++) { const a = (k * PI) / 3 + FLAT; stick(b, [Math.cos(a) * 0.09, 1.06, Math.sin(a) * 0.09], [Math.cos(a) * 0.15, 1.3, Math.sin(a) * 0.15], 0.012, iron); } b.lathe([[0.2, 1.3], [0.1, 1.41], [0.01, 1.47]], iron, [0, 0, 0], { seg: 6, vary: 0 }); cap(b, 0, 1.4, 0, 0.12, 0.45); b.at(0, 0.88, 0, PI / 4, 0.62, () => { bow(b, 0, 1.4, RED); }); },
  // A sled with a basket of oranges.
  sled(b, awake) { b.at(0, awake ? 0.12 : 0, 0, PI / 2, 1, () => { for (const q of [-1, 1]) { b.tube([[q * 0.24, 0.05, -0.42], [q * 0.24, 0.045, 0.1], [q * 0.24, 0.07, 0.36], [q * 0.24, 0.22, 0.47], [q * 0.24, 0.34, 0.4]], 0.032, RED, { n: 20, seg: 10, vary: 0 }); for (const z of [-0.28, 0.12]) b.cyl(0.025, 0.025, 0.16, WOOD, [q * 0.24, 0.13, z], { seg: 8 }); } for (const x of [-0.2, 0, 0.2]) b.box(0.17, 0.05, 0.84, '#d9a066', [x, 0.23, -0.04], { round: 0.02, seg: 3 }); b.lathe([[0.02, 0.26], [0.2, 0.26], [0.27, 0.48], [0.23, 0.48], [0.02, 0.36]], (x, y, z) => C('#c98f4a').multiplyScalar(0.9 + 0.14 * Math.sin(Math.atan2(z, x) * 22) * Math.sin(y * 80)), [0, 0, -0.14], { seg: 60, vary: 0 }); for (let k = 0; k < 6; k++) { const a = k * 1.05, up = awake ? 0.12 + (k % 3) * 0.1 : 0; b.ball(0.088, ORANGE, [Math.cos(a) * 0.13, 0.49 + up, -0.14 + Math.sin(a) * 0.13], { seg: 18, rows: 14 }); } b.ball(0.09, ORANGE, [0, 0.58 + (awake ? 0.34 : 0), -0.14], { seg: 18, rows: 14 }); b.ball(0.035, GREEN, [0.03, 0.66 + (awake ? 0.34 : 0), -0.14], { s: [1.4, 0.4, 0.8], seg: 10, rows: 8 }); }, awake * -0.16); },
  // Three rockets in the snow. The game draws the fire flowers in the sky.
  firework(b, awake) {
    cap(b, 0, 0, 0, 0.42, 0.42); b.at(0, 0, 0, 0, 1.2, () => {
    for (const [k, [x, z, h, c, d]] of [[-0.2, 0.06, 0.62, RED, YELLOW], [0.04, -0.12, 0.8, BLUE, CREAM], [0.2, 0.14, 0.52, PURPLE, YELLOW]].entries()) b.at(x * 1.15, awake ? 0.12 + 0.05 * k * awake : 0, z, 0, 1, () => {
      b.cyl(0.016, 0.016, h, WOOD, [0, h / 2, 0], { seg: 8 }); b.cyl(0.085, 0.085, 0.34, (px, y) => (Math.sin((y + px * 0.6) * 46) > 0 ? C(c) : C(d)), [0, h + 0.1, 0], { seg: 26, rows: 26, vary: 0 }); b.cone(0.12, 0.17, c, [0, h + 0.35, 0], { seg: 22, vary: 0 });
      if (awake) for (const [q, r, col] of [[0.05, 0.06, '#ffae3c'], [-0.03, 0.045, '#fff2a0'], [-0.1, 0.03, '#ffd34d']]) b.ball(r, col, [0, h - 0.12 + q, 0], { s: [1, 1.5, 1], seg: 12, rows: 9, vary: 0 });
    }, 0, -x * 0.6); });
  },
  // It stands across the front, so that two of them make a line.
  fence(b, awake) { b.at(0, 0, 0, PI / 2, 1, () => { for (const y of [0.2, 0.4]) b.box(1.0, 0.06, 0.045, '#a8683f', [0, y, 0], { round: 0.015 }); [-0.4, -0.2, 0, 0.2, 0.4].forEach((x, i) => { b.at(x, awake ? 0.05 + 0.07 * Math.sin(i * 1.6 + (awake < 0 ? 2.5 : 0)) : 0, 0, 0, 1, () => { b.slab(shape([[-0.065, 0], [0.065, 0], [0.065, 0.48], [0, 0.57], [-0.065, 0.48]]), 0.05, [CREAM, '#f3d9a8'][i % 2], { p: [0, 0, -0.025], bevel: 0.012 }); b.ball(0.06, SNOW, [0, 0.55, 0], { s: [1.1, 0.6, 0.85], seg: 12, rows: 9, vary: 0 }); }, 0, awake * 0.12 * Math.sin(i * 2.2)); }); }); },
};

/** The large tree in the middle of the island: thick snow, a chain of lights, and many balls. */
function tree(b, awake) {
  const LAYERS = [[0.42, 1.34, 1.0], [1.02, 1.12, 0.92], [1.6, 0.9, 0.86], [2.14, 0.67, 0.78], [2.62, 0.44, 0.66]];
  b.cyl(0.2, 0.26, 0.6, '#7a4f3a', [0, 0.28, 0], { seg: 20 }); cap(b, 0, 0, 0, 0.62, 0.16);
  LAYERS.forEach(([y, r, h], i) => branches(b, y, r, h, i * 1.7 + 0.4, { low: '#2c7150', high: '#4f9c5c' }));
  const on = (q, out = 0) => { const k = Math.min(4, Math.floor(q * 5)), u = q * 5 - k, [y, r, h] = LAYERS[k]; return [mix(r * 1.0, r * 0.5, u) + out, y + 0.05 + u * h * 0.5]; };
  // The balls and the lights.
  for (let k = 0; k < 66; k++) {
    const a = k * 2.4, [r, y] = on(((k + 0.5) / 66) ** 0.86), lamp = k % 3 === 0;
    b.ball(lamp ? 0.066 : 0.105, lamp ? (awake ? ['#fff2a0', '#ffd34d'][(Math.floor(k / 3) + (awake < 0 ? 1 : 0)) % 2] : '#ffe08a') : awake ? ['#ff5a3c', '#ffe14d', '#5ab8ff', '#ff8fc0', '#ffae3c'][(k + (awake < 0 ? 2 : 0)) % 5] : LIGHTS[k % 5], [Math.cos(a) * r, y, Math.sin(a) * r], { seg: 16, rows: 12, vary: 0 });
  }
  // A red ribbon that goes around the tree.
  for (const [k, [y, r, h]] of LAYERS.slice(0, 4).entries()) { const pts = Array.from({ length: 40 }, (_, i) => { const a = (i / 39) * PI * 2 + k; return [Math.cos(a) * r * 0.84, y + h * 0.2 + 0.05 * Math.sin(a * 8), Math.sin(a) * r * 0.84]; }); b.tube(pts, 0.03, '#c9403c', { n: 120, seg: 8, vary: 0 }); }
  topStar(b, 3.42, awake ? 0.34 : 0.29, awake);
}
const soi = (b, awake) => b.at(0, awake ? 0.1 : 0, 0, 0, 1, () => puppy(b, 0, 0, 0, 0, 0.92, { mood: 'happy', shut: awake && 'joy' }), 0, awake * 0.1);
const gift = (b, awake) => giftBox(b, 0.68, 0.5, RED, GOLD, awake, () => { for (const [x, y, z, c] of [[0.1, 0.7, 0.2, YELLOW], [0.26, 0.86, -0.02, BLUE], [-0.06, 0.94, 0.26, PINK], [0.2, 1.05, 0.2, GREEN]]) b.at(x, y, z, PI / 4, 1, () => star(b, 0, 0, 0, 0.09, c)); });

const MODELS = { ...FRIENDS, ...LIVELY, ...DECOS, ...LAND, tree, soi, gift };
export const SNOW_THINGS = Object.keys(MODELS);
/** Draw a thing. A thing with a line looks along x or along y, and the others look at the camera. */
export function snowThing(b, id, turn, state) {
  const awake = { b: 1, c: -1 }[state] || 0, front = id in FRIENDS || id in LIVELY || id === 'soi', { pass } = THINGS[id] || FIXED[id] || RIM[id];
  // In the dance a friend looks to the one side, and then to the other side.
  const way = pass === 'line' || pass === 'shot' ? (turn === 'x' ? FLAT : 0) : RIM[id]?.turns ? (turn === 'y' ? FLAT : 0) : front ? PI / 4 + awake * 0.3 : 0;
  b.at(0, 0, 0, way, 1, () => MODELS[id](b, awake, turn === 'x' ? -1 : 1));
}

/** A snowball, for the button and for the throw. */
export const snowBall = (b) => b.ball(1, (x, y, z) => C('#fafdff').lerp(C(SHADE), smooth(0.45, 0.75, fbm(x * 4 + 8, y * 4 + z * 3 + 8)) * 0.7), [0, 0, 0], { seg: 60, rows: 44, vary: 0 });

/** The foot of a snow globe: dark wood with a gold ring. */
function globeFoot(b) {
  b.lathe([[0.02, 0], [0.74, 0], [0.78, 0.12], [0.62, 0.36], [0.02, 0.36]], '#a8683f', [0, 0, 0], { seg: 60, vary: 0 }); b.ring(0.7, 0.05, GOLD, [0, 0.24, 0], { r: [FLAT, 0, 0], seg: 60, vary: 0 });
}
/** The edge of the glass, with two lines of light. */
function globeGlass(b, thick = 0.028) {
  b.ring(0.87, thick, '#e6f5fc', [0, 0, 0], { seg: 90, vary: 0 });
  const arc = (r, a, c, w) => b.tube(Array.from({ length: 9 }, (_, i) => { const t = a + ((c - a) * i) / 8; return [Math.cos(t) * r, Math.sin(t) * r, 0.36]; }), w, '#ffffff', { n: 20, seg: 9, vary: 0 });
  arc(0.78, 2.45, 2.95, 0.026); arc(0.78, 2.28, 2.33, 0.026);
}

/** The picture of the game: the island in a snow globe. */
export function snowGlobe(b) {
  globeFoot(b);
  b.at(0, 1.14, 0, 0, 1, () => {
    b.ball(0.86, (x, y) => C('#7fbfe6').lerp(C('#dcf0fa'), smooth(0.4, -0.5, y)), [0, 0, -0.5], { s: [0.98, 0.98, 0.1], seg: 70, rows: 50, vary: 0 });
    b.ball(1, (x, y) => (y > -0.1 ? '#f6fafd' : '#cfe6f3'), [0, -0.52, 0], { s: [0.72, 0.24, 0.6], seg: 50, rows: 30, vary: 0 });
    b.at(0.26, -0.36, -0.12, 0, 0.78, () => DECOS.fir(b, true)); b.at(-0.24, -0.34, 0.16, 0.15, 0.72, () => FRIENDS.snowman(b, true));
    globeGlass(b);
    for (let k = 0; k < 17; k++) { const a = k * 2.4, r = 0.72 * Math.sqrt((k + 0.5) / 17); b.ball(0.026, '#ffffff', [Math.cos(a) * r, Math.sin(a) * r * 0.9 + 0.08, 0.3 - r * 0.25], { seg: 9, rows: 7, vary: 0 }); }
  });
}

/** The magic globe in the house (js/core/globe.js): a foot and an empty glass. The app shows the island of the child in it. */
export function openGlobe(b) {
  b.lathe([[0.02, 0], [0.7, 0], [0.74, 0.05], [0.72, 0.13], [0.64, 0.17], [0.6, 0.34], [0.5, 0.42], [0.02, 0.42]], '#9c5a34', [0, 0, 0], { seg: 90, vary: 0 });
  b.ring(0.675, 0.034, GOLD, [0, 0.15, 0], { r: [FLAT, 0, 0], seg: 90, vary: 0 });
  star(b, 0, 0.262, 0.655, 0.098, '#ffd34d', { r: [-0.12, 0, 0] });
  // Snow lies on the foot, around the lower edge of the glass.
  b.ball(1, '#f4f4ff', [0, 0.4, 0], { s: [0.56, 0.05, 0.56], seg: 60, rows: 16, vary: 0 });
  for (let k = 0; k < 15; k++) { const t = -1.45 + (k * 2.9) / 14, w = 0.12 + 0.05 * Math.abs(Math.sin(k * 2.3)); b.ball(1, (x, y) => C('#fbfcff').lerp(C(SHADE), smooth(0.1, -0.9, y) * 0.8), [Math.sin(t) * 0.53, 0.41 + 0.012 * Math.cos(k * 1.7), Math.cos(t) * 0.53], { s: [w, w * 0.62, w], seg: 30, rows: 20, vary: 0 }); }
  b.at(0, 1.2, 0, 0, 1, () => globeGlass(b, 0.034));
}
