// Sỏi, the friend of the child.

import { T, C, clamp } from './lib.js';
const PI = Math.PI, RIGHT = PI / 2;
const INK = '#23272f';
/** A leaf from a point. dir: -1 left, 1 right. */
function sprout(b, y, z = 0, s = 1) {
  b.at(0, y, z, 0, s, () => {
    b.tube([[0, -0.06, 0], [0.01, 0.05, 0], [0, 0.13, 0]], 0.022, '#6f9a45', { n: 4, seg: 7 });
    for (const q of [-1, 1]) for (const under of [0, 1]) b.sheet(10, 6, (t, u) => { const w = (u - 0.5) * 2, W = 0.13 * Math.sin(PI * clamp(t * 0.92 + 0.06)); return [q * t * 0.36, 0.12 - under * 0.006 + 0.17 * Math.sin(t * 2.1) - Math.abs(w) * 0.03 - w * W * 0.75, w * W * 0.7]; }, (t, u) => C(under ? '#5f9440' : '#86bd52').multiplyScalar(Math.abs(u - 0.5) < 0.12 ? 1.18 : 1), { flip: under ? q < 0 : q > 0 });
  });
}
/** The eyes, the brows, and the tears of a mood. at(x, y) gives a point on the front of the head. */
function look(b, mood, at, { gap = 0.2, y = 0.06, size = 0.066, brow = '#4b5563', cheeks = '#ef9a8c', cheekX = 1.65, cheekY = -0.17, shut = false } = {}) {
  const big = { surprised: 1.22, scared: 1.12, curious: 1.12 }[mood] || 1;
  for (const q of [-1, 1]) {
    const [ex, ey, ez] = at(q * gap, y);
    if (shut || mood === 'sleepy') b.tube([-1, -0.5, 0, 0.5, 1].map((k) => at(q * gap + k * 0.085, y - 0.035 * (1 - k * k))), 0.016, INK, { n: 8, seg: 7 });
    else {
      b.ball(size * big, INK, [ex, ey, ez], { s: [0.88, 1.18, 0.5], seg: 18, rows: 14, r: [0, q * 0.3, 0] });
      const up = mood === 'thinking' ? 0.034 : 0.022; const side = mood === 'thinking' ? 0.03 : 0.02;
      const [hx, hy, hz] = at(q * gap + side, y + up * big, 0.034 * big * big); b.ball(0.021 * big, '#fff', [hx, hy, hz], { seg: 9, rows: 7 });
      const [kx, ky, kz] = at(q * gap - 0.024, y - 0.03 * big, 0.031 * big * big); b.ball(0.0105 * big, '#fff', [kx, ky, kz], { seg: 7, rows: 6 });
    }
    const dy = { surprised: 0.18, curious: 0.17, scared: 0.17 }[mood] ?? 0.15; const slope = { angry: -0.075, sad: 0.07, scared: 0.06, thinking: q * 0.03, curious: 0 }[mood] ?? 0;
    if (mood !== 'happy' && mood !== 'sleepy') b.tube([-1, 0, 1].map((k) => at(q * gap + k * 0.075, y + dy + (mood === 'thinking' && q > 0 ? 0.03 : 0) - slope * k * q * 0.7 + 0.018 * (1 - k * k), 0.004)), mood === 'angry' ? 0.021 : 0.015, brow, { n: 6, seg: 6 });
    const [cx, cy, cz] = at(q * gap * cheekX, y + cheekY); b.ball(0.072, mood === 'angry' ? '#e8705f' : cheeks, [cx, cy, cz], { s: [1, 0.62, 0.32], r: [0, q * 0.8, 0], seg: 14, rows: 9 });
    if (mood === 'sad' && q < 0) { const [tx, ty, tz] = at(q * gap * 1.2, y - 0.13, 0.02); b.ball(0.034, '#8fd0ee', [tx, ty, tz], { s: [0.85, 1.25, 0.6], seg: 12, rows: 10 }); }
  }
}
function mouth(b, mood, [x, y, z], s = 1) {
  b.at(x, y, z, 0, s, () => {
    const line = (pts, r = 0.014) => b.tube(pts, r, '#7c3b38', { n: 10, seg: 6 });
    if (mood === 'happy') {
      const smile = (w, h) => { const q = new T.Shape(); q.moveTo(-w, 0); q.quadraticCurveTo(0, h * 0.16, w, 0); q.bezierCurveTo(w * 0.95, -h * 1.1, -w * 0.95, -h * 1.1, -w, 0); return q; };
      b.slab(smile(0.115, 0.125), 0.012, '#7a2c2c', { p: [0, 0.015, -0.012], bevel: 0.006 });
      b.ball(0.062, '#ee8276', [0, -0.062, 0.004], { s: [1, 0.46, 0.22], seg: 18, rows: 10 });
    }
    else if (mood === 'surprised') b.ball(0.062, '#8c2f2d', [0, -0.02, 0], { s: [0.85, 1.15, 0.3], seg: 16, rows: 12 });
    else if (mood === 'curious' || mood === 'sleepy') b.ball(0.042, '#8c2f2d', [0, -0.01, 0], { s: [1, 0.9, 0.3], seg: 14, rows: 10 });
    else if (mood === 'thinking') line([[-0.06, -0.02, 0], [0, -0.005, 0.004], [0.075, 0.015, -0.004]]);
    else if (mood === 'scared') line([-3, -2, -1, 0, 1, 2, 3].map((k) => [k * 0.028, -0.015 + (k % 2 ? 0.016 : -0.012), 0]));
    else line([[-0.075, -0.04, -0.004], [-0.035, -0.008, 0], [0, 0, 0.003], [0.035, -0.008, 0], [0.075, -0.04, -0.004]]);
  });
}
/** A point on an egg: radii (a, b, c), with the center at Y. */
const egg = (a, h, c, Y, Z = 0) => (x, y, out = 0) => { const k = Math.max(0.02, 1 - (x / a) ** 2 - (y / h) ** 2); return [x, Y + y, Z + c * Math.sqrt(k) + out]; };

/**
 * Sỏi, a puppy: gray as a pebble, with a white stripe, and with two leaves on the head.
 * pose: sit, or stand. step: -1 to 1, the legs of a walk. turn: the head looks to a side.
 * shut: the eyes close for a moment.
 */
export function puppy(b, x, y, z, ry, s = 1, { mood = 'happy', pose = 'sit', step = 0, turn = 0, shut = false } = {}) {
  const fur = '#9aa7bd', dark = '#6f7d97', pale = '#f1ede6', paw = '#f7f3ec', INKY = '#2b2f38';
  b.at(x, y, z, ry, s, () => {
    let Y = 0.66, Z = 0.05, big = 1.2;
    if (pose === 'sit') {
      b.ball(0.38, fur, [0, 0.38, -0.05], { s: [0.96, 1.05, 0.9], seg: 30, rows: 22 }); b.ball(0.25, pale, [0, 0.4, 0.17], { s: [0.95, 1.15, 0.6], seg: 24, rows: 16 });
      for (const q of [-1, 1]) {
        b.ball(0.17, fur, [q * 0.29, 0.14, 0.1], { s: [0.85, 0.82, 1.25], seg: 20, rows: 14, r: [0, q * 0.45, 0] }); b.ball(0.105, paw, [q * 0.36, 0.09, 0.27], { s: [1, 0.8, 1.05], seg: 16, rows: 12, r: [0, q * 0.45, 0] });
        b.tube([[q * 0.19, 0.56, 0.14], [q * 0.17, 0.32, 0.27], [q * 0.14, 0.14, 0.32]], 0.088, fur, { n: 8, seg: 12 }); b.ball(0.102, paw, [q * 0.14, 0.085, 0.36], { s: [1, 0.78, 1.15], seg: 16, rows: 12 });
      }
      b.tube([[0.05, 0.16, -0.34], [0.32, 0.2, -0.42], [0.5, 0.42, -0.36], [0.44, 0.6, -0.3]], (t) => 0.075 * (1.05 - 0.35 * t), fur, { n: 14, seg: 12 }); b.ball(0.062, paw, [0.43, 0.63, -0.29], { s: [0.9, 1.2, 0.9], seg: 14, rows: 10 });
    } else {
      Y = 0.68; Z = 0.4; big = 1.1; b.ball(0.36, fur, [0, 0.58, -0.08], { s: [0.86, 0.84, 1.25], seg: 30, rows: 22 }); b.ball(0.23, pale, [0, 0.58, 0.24], { s: [0.9, 0.95, 0.6], seg: 20, rows: 14 });
      for (const [q, w, f] of [[-1, 0.2, 1], [1, 0.2, -1], [-1, -0.36, -1], [1, -0.36, 1]]) { const k = f * step, lift = Math.max(0, k) * 0.2; b.tube([[q * 0.19, 0.5, w], [q * 0.19, 0.28, w + k * 0.12], [q * 0.19, 0.11 + lift, w + k * 0.26]], 0.092, fur, { n: 6, seg: 12 }); b.ball(0.105, paw, [q * 0.19, 0.075 + lift, w + k * 0.27 + 0.035], { s: [1, 0.78, 1.2], seg: 16, rows: 12 }); }
      b.tube([[0, 0.72, -0.48], [0.04 + step * 0.06, 0.92, -0.62], [0.06 + step * 0.14, 1.1, -0.54]], (t) => 0.07 * (1.05 - 0.35 * t), fur, { n: 10, seg: 12 }); b.ball(0.058, paw, [0.06 + step * 0.15, 1.13, -0.52], { s: [0.9, 1.2, 0.9], seg: 14, rows: 10 });
    }
    // A red collar with a yellow bell.
    b.ring(0.235, 0.036, '#d9483a', [0, Y + 0.02, Z - 0.02], { r: [RIGHT - 0.16, 0, 0], seg: 34 }); b.ball(0.055, '#f4c542', [0, Y - 0.055, Z + 0.245], { seg: 16, rows: 12 });
    b.at(0, Y - 0.08, Z, turn, big, () => {
      const H = 0.4, at = egg(0.47, 0.42, 0.44, H);
      b.ball(1, (px, py) => C(fur).lerp(C(dark), clamp(-py * 0.35)), [0, H, 0], { s: [0.47, 0.42, 0.44], seg: 44, rows: 30 });
      // The white stripe of the pebble goes from the forehead to the nose.
      b.sheet(16, 8, (t, u) => { const yy = 0.36 - t * 0.44, w = (0.035 + 0.05 * t) * (u - 0.5) * 2; return at(w, yy, 0.006); }, () => C(pale));
      b.ball(1, pale, [0, H - 0.135, 0.31], { s: [0.215, 0.155, 0.18], seg: 30, rows: 20 }); b.ball(0.06, INKY, [0, H - 0.055, 0.475], { s: [1.2, 0.82, 0.6], seg: 18, rows: 12 }); b.ball(0.014, '#fff', [0.02, H - 0.03, 0.507], { seg: 8, rows: 6 });
      mouth(b, mood, [0, H - 0.165, 0.485], 0.82);
      look(b, mood, at, { gap: 0.195, y: 0.065, size: 0.074, cheekX: 1.68, cheekY: -0.15, brow: '#47526a', shut });
      const ears = { sad: -0.12, scared: -0.16, sleepy: -0.06, surprised: 0.5, curious: 0.36, angry: 0.12 }[mood] ?? 0.1;
      for (const q of [-1, 1]) b.at(q * 0.36, H + 0.26, -0.02, 0, 1, () => { b.ball(0.2, dark, [q * 0.085, -0.15, 0.02], { s: [0.56, 1.12, 0.42], seg: 22, rows: 16 }); b.ball(0.12, '#eab0a6', [q * 0.1, -0.17, 0.075], { s: [0.5, 1.05, 0.3], seg: 16, rows: 12 }); }, 0, q * (0.3 + ears));
      sprout(b, H + 0.41, 0, 0.92);
    });
  });
}
