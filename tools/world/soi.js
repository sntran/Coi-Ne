// Sỏi, the friend of the child.

import { T, C, clamp, smooth } from './lib.js';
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
export function look(b, mood, at, { gap = 0.2, y = 0.06, size = 0.066, brow = '#4b5563', thick = 1, spots = false, cheeks = '#ef9a8c', cheekX = 1.65, cheekY = -0.17, shut = false } = {}) {
  const big = { surprised: 1.22, scared: 1.12, curious: 1.12 }[mood] || 1;
  for (const q of [-1, 1]) {
    const [ex, ey, ez] = at(q * gap, y);
    if (shut || mood === 'sleepy') b.tube([-1, -0.5, 0, 0.5, 1].map((k) => at(q * gap + k * 0.085, y - (shut === 'joy' ? -0.045 : 0.035) * (1 - k * k))), 0.016, INK, { n: 8, seg: 7 });
    else {
      b.ball(size * big, INK, [ex, ey, ez], { s: [0.88, 1.18, 0.5], seg: 18, rows: 14, r: [0, q * 0.3, 0] });
      const up = mood === 'thinking' ? 0.034 : 0.022; const side = mood === 'thinking' ? 0.03 : 0.02;
      const [hx, hy, hz] = at(q * gap + side, y + up * big, 0.034 * big * big); b.ball(0.021 * big, '#fff', [hx, hy, hz], { seg: 9, rows: 7 });
      const [kx, ky, kz] = at(q * gap - 0.024, y - 0.03 * big, 0.031 * big * big); b.ball(0.0105 * big, '#fff', [kx, ky, kz], { seg: 7, rows: 6 });
    }
    const dy = { surprised: 0.18, curious: 0.17, scared: 0.17 }[mood] ?? 0.15; const slope = { angry: -0.075, sad: 0.07, scared: 0.06, thinking: q * 0.03, curious: 0 }[mood] ?? 0;
    if (mood !== 'happy' && mood !== 'sleepy') b.tube([-1, 0, 1].map((k) => at(q * gap + k * 0.075, y + dy + (mood === 'thinking' && q > 0 ? 0.03 : 0) - slope * k * q * 0.7 + 0.018 * (1 - k * k), 0.004)), (mood === 'angry' ? 0.021 : 0.015) * thick, brow, { n: 8, seg: 8 });
    else if (spots) { const [sx, sy, sz] = at(q * gap * 0.92, y + dy + 0.015, -0.006); b.ball(0.04, brow, [sx, sy, sz], { s: [1.15, 0.85, 0.45], r: [-0.35, q * 0.35, 0], seg: 16, rows: 10 }); }
    const [cx, cy, cz] = at(q * gap * cheekX, y + cheekY); b.ball(0.072, mood === 'angry' ? '#e8705f' : cheeks, [cx, cy, cz], { s: [1, 0.62, 0.32], r: [0, q * 0.8, 0], seg: 14, rows: 9 });
    if (mood === 'sad' && q < 0) { const [tx, ty, tz] = at(q * gap * 1.2, y - 0.13, 0.02); b.ball(0.034, '#8fd0ee', [tx, ty, tz], { s: [0.85, 1.25, 0.6], seg: 12, rows: 10 }); }
  }
}
export function mouth(b, mood, [x, y, z], s = 1) {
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
export const egg = (a, h, c, Y, Z = 0) => (x, y, out = 0) => { const k = Math.max(0.02, 1 - (x / a) ** 2 - (y / h) ** 2); return [x, Y + y, Z + c * Math.sqrt(k) + out]; };

/** A pointed ear that stands up. The inner side is light. */
export const earShape = (w, h) => { const q = new T.Shape(); q.moveTo(-w, 0); q.bezierCurveTo(-w * 0.95, h * 0.5, -w * 0.5, h * 0.98, 0, h); q.bezierCurveTo(w * 0.5, h * 0.98, w * 0.95, h * 0.5, w, 0); q.quadraticCurveTo(0, -h * 0.2, -w, 0); return q; };

/**
 * Sỏi, a puppy: a Shiba Inu, which looks like the yellow village dog of Vietnam (chó cỏ). The fur is tan, and the
 * cheeks, the chest, and the feet are cream. The ears stand up, and the tail curls. Two leaves grow on the head.
 * pose: sit, or stand. step: -1 to 1, the legs of a walk. turn: the head looks to a side.
 * shut: the eyes close for a moment. With 'joy', they are happy arcs.
 * wave: 0 to 1, a front foot goes up and moves to the side. With both, the two front feet go up.
 */
export function puppy(b, x, y, z, ry, s = 1, { mood = 'happy', pose = 'sit', step = 0, turn = 0, shut = false, wave = null, both = false } = {}) {
  const fur = '#d8ae7c', dark = '#c2935f', pale = '#fdf5e8', INKY = '#2e2723';
  const two = (k) => C(fur).lerp(C(pale), k);
  // The tail is a curl. Its inner side is cream.
  const tail = ([cx, cy, cz], size, side) => {
    const spot = (t) => { const a = -2.5 + t * 6.1, r = size * (1.1 - 0.72 * t); return side ? [cx + r * Math.cos(a), cy + r * Math.sin(a), cz + 0.1 * t] : [cx + 0.1 * t, cy + r * Math.sin(a), cz - r * Math.cos(a)]; };
    b.tube(Array.from({ length: 14 }, (_, k) => spot(k / 13)), (t) => size * (0.4 + 0.22 * Math.sin(PI * clamp(t * 0.9 + 0.12)) - 0.16 * t), (px, py, pz) => two(smooth(size * 1.0, size * 0.66, side ? Math.hypot(px - cx, py - cy) : Math.hypot(pz - cz, py - cy))), { n: 44, seg: 16 });
    const [ex, ey, ez] = spot(1); b.ball(size * 0.27, pale, [ex, ey, ez], { seg: 14, rows: 10 });
  };
  b.at(x, y, z, ry, s, () => {
    let Y = 0.66, Z = 0.05, big = 1.2;
    if (pose === 'sit') {
      b.ball(0.38, fur, [0, 0.38, -0.05], { s: [0.96, 1.05, 0.9], seg: 30, rows: 22 }); b.ball(0.26, pale, [0, 0.42, 0.17], { s: [0.95, 1.15, 0.62], seg: 26, rows: 18 });
      for (const q of [-1, 1]) {
        b.ball(0.17, fur, [q * 0.29, 0.14, 0.1], { s: [0.85, 0.82, 1.25], seg: 20, rows: 14, r: [0, q * 0.45, 0] }); b.ball(0.105, pale, [q * 0.36, 0.09, 0.27], { s: [1, 0.8, 1.05], seg: 16, rows: 12, r: [0, q * 0.45, 0] });
        if (wave !== null && (both || q < 0)) {
          const px = q * (0.6 + 0.12 * wave), py = 0.86 - 0.1 * wave;
          b.tube([[q * 0.2, 0.5, 0.16], [q * 0.42, 0.52, 0.3], [px, py, 0.34]], 0.09, (x0, y0) => two(smooth(0.64, 0.78, y0)), { n: 16, seg: 16 }); b.ball(0.112, pale, [px + q * 0.01, py + 0.04, 0.35], { s: [1, 1.05, 0.85], seg: 20, rows: 14 });
          for (const k of [-1, 0, 1]) b.ball(0.026, '#f0a996', [px + q * 0.01 + k * 0.046, py + 0.085 - Math.abs(k) * 0.018, 0.435], { s: [1, 1, 0.5], seg: 10, rows: 8 });
          b.ball(0.04, '#f0a996', [px + q * 0.01, py + 0.01, 0.44], { s: [1.1, 0.85, 0.5], seg: 12, rows: 8 });
          continue;
        }
        b.tube([[q * 0.19, 0.56, 0.14], [q * 0.17, 0.32, 0.27], [q * 0.14, 0.14, 0.32]], 0.088, (px, py) => two(smooth(0.36, 0.24, py)), { n: 14, seg: 14 }); b.ball(0.102, pale, [q * 0.14, 0.085, 0.36], { s: [1, 0.78, 1.15], seg: 16, rows: 12 });
      }
      b.tube([[0.05, 0.16, -0.32], [0.22, 0.2, -0.38], [0.33, 0.34, -0.38]], 0.09, fur, { n: 8, seg: 14 }); tail([0.45, 0.52, -0.38], 0.2, true);
    } else {
      Y = 0.68; Z = 0.4; big = 1.1; b.ball(0.36, (px, py) => two(smooth(-0.17, -0.25, py)), [0, 0.58, -0.08], { s: [0.86, 0.84, 1.25], seg: 34, rows: 26 }); b.ball(0.24, pale, [0, 0.58, 0.24], { s: [0.9, 0.98, 0.62], seg: 22, rows: 16 });
      for (const [q, w, f] of [[-1, 0.2, 1], [1, 0.2, -1], [-1, -0.36, -1], [1, -0.36, 1]]) { const k = f * step, lift = Math.max(0, k) * 0.2; b.tube([[q * 0.19, 0.5, w], [q * 0.19, 0.28, w + k * 0.12], [q * 0.19, 0.11 + lift, w + k * 0.26]], 0.092, (px, py) => two(smooth(0.3 + lift, 0.2 + lift, py)), { n: 12, seg: 14 }); b.ball(0.105, pale, [q * 0.19, 0.075 + lift, w + k * 0.27 + 0.035], { s: [1, 0.78, 1.2], seg: 16, rows: 12 }); }
      b.at(0, 0, 0, 0, 1, () => tail([0.03, 0.98, -0.42], 0.2, false), 0, -step * 0.1);
    }
    // A red collar with a yellow bell.
    b.ring(0.235, 0.036, '#d9483a', [0, Y + 0.02, Z - 0.02], { r: [RIGHT - 0.16, 0, 0], seg: 34 }); b.ball(0.055, '#f4c542', [0, Y - 0.055, Z + 0.245], { seg: 16, rows: 12 });
    b.at(0, Y - 0.08, Z, turn, big, () => {
      const H = 0.4, at = egg(0.47, 0.42, 0.44, H);
      // Cream goes from the muzzle under the eyes to the cheeks. The nose bridge and the forehead stay tan.
      b.ball(1, (px, py, pz) => { const line = -0.34 + 0.52 * smooth(0.16, 0.86, Math.abs(px)); return C(fur).lerp(C(dark), clamp((py - 0.35) * 0.6)).lerp(C(pale), smooth(-0.04, 0.04, line - py) * smooth(-0.3, -0.05, pz)); }, [0, H, 0], { s: [0.47, 0.42, 0.44], seg: 420, rows: 300 });
      for (const q of [-1, 1]) b.ball(0.17, (px, py, pz) => C(pale).lerp(C(fur), smooth(-0.02, -0.07, pz)), [q * 0.325, H - 0.135, 0.1], { s: [0.95, 0.88, 1.05], seg: 40, rows: 28 });
      b.ball(1, (px, py) => C(pale).lerp(C(fur), smooth(0.48, 0.62, py - Math.abs(px) * 0.9)), [0, H - 0.135, 0.31], { s: [0.205, 0.15, 0.18], seg: 64, rows: 44 }); b.ball(0.058, INKY, [0, H - 0.055, 0.475], { s: [1.2, 0.82, 0.6], seg: 18, rows: 12 }); b.ball(0.014, '#fff', [0.02, H - 0.03, 0.507], { seg: 8, rows: 6 });
      mouth(b, mood, [0, H - 0.165, 0.485], 0.82);
      look(b, mood, at, { gap: 0.195, y: 0.065, size: 0.07, cheekX: 1.72, cheekY: -0.16, brow: pale, thick: 1.5, spots: true, cheeks: '#f6a58f', shut });
      // The ears tell the mood: up when Sỏi is curious, and to the sides when Sỏi is sad or scared.
      const lean = { sad: 0.95, scared: 0.85, sleepy: 0.6, surprised: 0.12, curious: 0.14, angry: 0.62 }[mood] ?? 0.34;
      for (const q of [-1, 1]) b.at(q * 0.28, H + 0.27, -0.03, q * 0.22, 1, () => { b.slab(earShape(0.145, 0.27), 0.05, (px, py) => C(fur).lerp(C(dark), clamp(py * 1.6)), { p: [0, 0, -0.05], bevel: 0.035, curve: 24 }); b.slab(earShape(0.085, 0.175), 0.012, '#f7d3bd', { p: [0, 0.025, 0.03], bevel: 0.012, curve: 24 }); }, -0.12, -q * lean);
      sprout(b, H + 0.42, -0.02, 0.8);
    });
  });
}
