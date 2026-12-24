// The models of the game "Ông Táo về trời" (js/games/tao.js): the three carps with the three kitchen gods, the dragons, the sky
// lanterns, the clouds, the gate of the sky, and Ngọc Hoàng on his throne.
//
// A carp and a head of a dragon look to +z. The game has pictures of them from 0 to 85 degrees, and turns the pictures over for the other side.

import { T, V, C, rnd, rr, clamp, mix, smooth, reseed } from './lib.js';
import { Clay, stamp, fur } from './clay.js';
import { person, eye, blossom } from './figures.js';

const PI = Math.PI, FLAT = PI / 2, len = Math.hypot;
const RED = '#d42a22', GOLD = '#f0b42c', INK = '#1d1512';
const blend = (o, c, k) => { k = clamp(k); o.r = mix(o.r, c.r, k); o.g = mix(o.g, c.g, k); o.b = mix(o.b, c.b, k); };
/** The scales of a fish or of a dragon: 1 at the edge of a scale. (u, v) is the place on the skin. */
const scales = (u, v) => { let best = 9; for (const d of [0, 1]) { const row = Math.floor(v) + d, x = u + (((row % 2) + 2) % 2) * 0.5, dx = x - Math.round(x), dy = v - row + 0.1, q = len(dx * 1.05, dy * 0.6); if (d === 0 || q < 0.52) best = q; } return smooth(0.4, 0.5, best); };

/** The angles of the pictures of a carp, of a head, and of a rider. */
export const YAWS = [0, 0.52, 1.05, 1.5];
/** The colors of the three carps, of the three dragons, and of the three gods. */
export const TEAMS = [
  { id: 'red', fish: '#ee3f2a', back: '#c41f1c', fin: '#ff8a26', dragon: '#d8301f', mane: '#ffb52e', robe: '#c9242a', low: '#7d1520' },
  { id: 'gold', fish: '#ffab22', back: '#ef7d10', fin: '#ffc53a', dragon: '#f2a41c', mane: '#e8432c', robe: '#e2477e', low: '#8f1d52' },
  { id: 'jade', fish: '#fff3e2', back: '#ff7a33', fin: '#ff9f63', dragon: '#1c9c80', mane: '#ffc53a', robe: '#1f6cb4', low: '#143a70' },
];

// ---- The gods ----

/** Mũ cánh chuồn: the hat of a mandarin, with two wings as the wings of a dragonfly. */
function wingHat(b, Y, L, color) {
  const c = new Clay(), base = C(color), dark = C(color).multiplyScalar(0.7), gold = C(GOLD);
  c.ball([0, Y + 0.235 * L, -0.03 * L], [0.365 * L, 0.21 * L, 0.36 * L], base, { k: 0.05, gloss: 0.5 });
  c.ball([0, Y + 0.44 * L, -0.12 * L], [0.235 * L, 0.2 * L, 0.17 * L], base, { k: 0.05, gloss: 0.5 });
  c.cut((x, y, z) => y - (Y + 0.13 * L + 0.06 * Math.max(0, -z)), null, { k: 0.01 });
  stamp(b, c.mesh(0.0115 * L, (p, n, o) => { const a = Math.atan2(p[0], p[2]); blend(o, gold, smooth(Y + 0.205 * L, Y + 0.19 * L, p[1] - 0.06 * Math.max(0, -p[2]))); blend(o, dark, 0.5 * smooth(0.75, 0.95, Math.sin(a * 14)) * smooth(Y + 0.24 * L, Y + 0.26 * L, p[1])); if (Math.abs(p[1] - Y - 0.345 * L) < 0.012 * L) blend(o, gold, 0.9); o.gloss = 0.55; }));
  for (const q of [-1, 1]) b.at(q * 0.35 * L, Y + 0.26 * L, -0.1 * L, q * 0.28, L, () => {
    b.glossy(1.6, () => b.tube([[0, 0, 0], [q * 0.12, 0.015, 0]], 0.014, GOLD, { n: 4, seg: 10, vary: 0 }));
    const wing = (k, z, col, g) => b.glossy(g, () => b.ball(1, col, [q * 0.33, 0.02, z], { s: [0.235 * k, 0.095 * k, 0.016], seg: 44, rows: 20, vary: 0 }));
    wing(1, 0, GOLD, 1.55); wing(0.84, 0.006, color, 0.5); b.glossy(1.55, () => { for (const [x, r] of [[0.24, 0.022], [0.33, 0.034], [0.42, 0.022]]) b.ring(r, 0.006, GOLD, [q * x, 0.02, 0.024], { seg: 26, vary: 0 }); });
  }, 0, q * 0.1);
  b.glossy(1.7, () => { b.ring(0.052 * L, 0.014 * L, GOLD, [0, Y + 0.27 * L, 0.33 * L], { r: [-0.3, 0, 0], seg: 30, vary: 0 }); b.ball(0.02 * L, GOLD, [0, Y + 0.65 * L, -0.12 * L], { seg: 16, rows: 12, vary: 0 }); });
  b.glossy(0.95, () => b.ball(0.042 * L, '#2fc2a0', [0, Y + 0.27 * L, 0.328 * L], { seg: 24, rows: 18, vary: 0 }));
}
/** The round turban of a lady, with gold and flowers. */
function ladyHat(b, Y, L, color) {
  const c = new Clay(), base = C(color), gold = C(GOLD);
  c.part((x, y, z) => { const yy = y - Y - 0.25 * L - z * 0.28, r = len(x, z + 0.03 * L); return len(r - 0.33 * L, yy * 0.86) - 0.105 * L; }, [[-0.48 * L, Y - 0.02 * L, -0.5 * L], [0.48 * L, Y + 0.5 * L, 0.46 * L]], base, { gloss: 0.45 });
  stamp(b, c.mesh(0.0115 * L, (p, n, o) => { const yy = p[1] - Y - 0.25 * L - p[2] * 0.28, r = len(p[0], p[2] + 0.03 * L) - 0.33 * L, a = Math.atan2(yy, r); blend(o, gold, 0.95 * smooth(0.82, 0.93, Math.cos(a * 5 + 0.4))); }));
  for (const [x, y, r] of [[0, 0.3, 0.12], [-0.17, 0.265, 0.085], [0.17, 0.265, 0.085]]) b.at(x * L, Y + y * L, (0.42 - Math.abs(x) * 0.42) * L, x * 1.6, 1, () => blossom(b, r * L), -0.1);
}
/** A long tablet of ivory, which a mandarin holds before the king. */
const tablet = (b, x, y, z) => b.at(x, y, z, 0, 1, () => { b.glossy(0.5, () => b.box(0.1, 0.44, 0.022, '#fff1d0', [0, 0.1, 0], { round: 0.012, seg: 4, vary: 0 })); }, -0.18);

/** One of the three kitchen gods. He or she sits. n: the team. wave: a hand is up. */
export function god(b, n, { wave = false, mood = 'laugh' } = {}) {
  const team = TEAMS[n], lady = n === 1, hold = [[-0.075, 0.44, 0.42], [0.075, 0.44, 0.42]], hands = wave ? [[-0.16, 0.42, 0.4], [0.58, 1.02, 0.16]] : hold;
  person(b, {
    who: 'elder', sit: true, seed: 71 + n, mood, hands, cloth: { top: team.robe, low: team.low, trim: GOLD, print: true, kind: 'aodai' },
    hair: lady ? { style: 'knot', color: '#2a1c17' } : { style: 'short', color: '#2a1c17' }, beard: lady ? false : n === 0 ? '#2b1f1a' : '#f3efe6',
    over: (q, Y, L) => (lady ? ladyHat(q, Y, L, '#f0b42c') : wingHat(q, Y, L, n === 0 ? '#8e1620' : '#173f78')),
  });
  tablet(b, wave ? -0.16 : 0, 0.46, 0.47);
}

// ---- The carp ----

/** The line of the fish: the middle of the body at z. swim: -1 to 1, where the tail is. */
const spineX = (z, swim) => { const t = clamp((0.55 - z) / 2.1); return swim * (0.44 * t * t - 0.1 * Math.sin(t * PI)); };
const high = (z) => { const t = clamp((1.05 - z) / 2.05); return 0.47 * Math.sin(PI * clamp(t ** 0.62 * 0.93 + 0.03)) ** 0.8 * (1 - 0.18 * t) + 0.075 * smooth(0.75, 1, t); };
const wide = (z) => { const t = clamp((1.05 - z) / 2.05); return 0.345 * Math.sin(PI * clamp(t ** 0.6 * 0.95 + 0.02)) ** 0.75 * (1 - 0.35 * t) + 0.03; };

/** A fin with rays. pts(t, u): t goes from the body to the edge, and u along the body. */
const fin = (b, fn, color, light, { na = 14, nb = 34, rays = 12 } = {}) => { const c0 = C(color), c1 = C(light); for (const flip of [false, true]) b.glossy(0.4, () => b.sheet(na, nb, (t, u) => { const p = fn(t, u); return flip ? [p[0] + 0.004, p[1] + 0.004, p[2] + 0.004] : p; }, (t, u) => c0.clone().lerp(c1, clamp(0.02 + 0.7 * t ** 2 + 0.2 * Math.cos(u * rays * 2 * PI) * t)), { flip })); };

export function carp(b, n, swim = 0, rider = true) {
  const team = TEAMS[n], fish = C(team.fish), back = C(team.back), pale = C('#fff2dc'), edge = C(n === 2 ? '#ffd9b8' : '#ffd23f'), koi = n === 2;
  const c = new Clay();
  c.part((x, y, z) => { const a = wide(z), h = high(z), q = len((x - spineX(z, swim)) / a, y / h); return Math.max((q - 1) * Math.min(a, h) * 0.8, z - 1.06, -1.02 - z); }, [[-0.7, -0.55, -1.02], [0.7, 0.55, 1.06]], fish, { k: 0.05, gloss: 0.62 });
  // The mouth, with round lips, and the cheeks.
  for (const q of [-1, 1]) c.ball([q * 0.16, -0.08, 0.74], [0.16, 0.19, 0.2], fish, { k: 0.12, gloss: 0.62 });
  c.ball([0, -0.03, 0.96], [0.17, 0.09, 0.12], C(koi ? '#ffb98f' : team.fin), { k: 0.07, gloss: 0.6, edge: 0.03 });
  // An open mouth that smiles.
  c.cut((x, y, z) => { const a = Math.min(1.4, Math.abs(x / 0.17)), top = -0.1 + 0.05 * a * a, low = -0.215 + 0.165 * a * a; return Math.max((y - top) * 0.9, (low - y) * 0.6, 0.7 - z); }, '#8a2a26', { k: 0.012, edge: 0.008, gloss: 0.4 });
  stamp(b, c.mesh(0.0135, (p, m, o) => {
    const [x, y, z] = p; if (z > 0.86 && Math.abs(x) < 0.17 && y > -0.25 && y < 0.05) return;
    const X = x - spineX(z, swim), a = Math.atan2(X / wide(z), y / high(z)), body = smooth(0.56, 0.44, z) * smooth(-0.98, -0.9, z);
    blend(o, back, koi ? (Math.sin(z * 3.4 + 1.2) + 0.7 * Math.sin(a * 2 + z * 5) > 0.25 ? 1 : 0) * smooth(2.0, 1.75, Math.abs(a)) : smooth(1.35, 0.35, Math.abs(a)));
    if (body > 0) { const s = scales(a * 3.1, -z * 7.2); blend(o, edge, 0.85 * s * body * smooth(2.65, 2.2, Math.abs(a))); }
    blend(o, pale, 0.92 * smooth(1.95, 2.5, Math.abs(a)));
    // The edge of the gill.
    const g = len(X / 1.15, y + 0.0, (z - 0.72) * 1.0); if (Math.abs(a) > 0.5 && z < 0.72) blend(o, edge, 0.9 * smooth(0.028, 0.012, Math.abs(g - 0.31)));
    for (const q of [-1, 1]) { const d = len(x - q * 0.29, y + 0.13, z - 0.72); if (!koi || d < 0.12) blend(o, C('#ff8f7a'), 0.55 * smooth(0.13, 0.05, d)); }
  }));
  for (const q of [-1, 1]) { eye(b, [q * 0.205, 0.15, 0.8], 0.14, { turn: q * 0.62, iris: '#3a2416', tall: 1.1, look: [q * -0.16, 0.05] }); b.glossy(0.5, () => b.tube([[q * 0.13, -0.09, 0.98], [q * 0.24, -0.16, 1.1], [q * 0.3, -0.3, 1.1], [q * 0.38, -0.36, 1.04]], (t) => 0.021 * (1.15 - t), team.fin, { n: 20, seg: 10, vary: 0 })); }
  // The tail, the back fin, and the side fins, which are open as wings.
  const X = (z) => spineX(z, swim), way = swim * 0.5;
  for (const q of [-1, 1]) fin(b, (t, u) => { const s = q * (0.08 + u * 0.92), L = 0.5 + 0.55 * u ** 0.8 - 0.1 * Math.sin(u * 9); const z = -0.95 - t * L * (1 - 0.18 * u); return [X(-1) + way * (t * L) * 0.75 + 0.06 * Math.sin(t * 5 + u * 3) * t, s * (0.09 + t * 0.78), z]; }, team.fin, '#fff0c0');
  fin(b, (t, u) => { const z = 0.02 - u * 0.86; return [X(z) + 0.05 * Math.sin(u * 8) * t, high(z) * 0.93 + t * (0.34 * Math.sin(PI * clamp(0.16 + u * 0.8)) ** 0.7), z - t * 0.2]; }, team.fin, '#fff0c0', { rays: 9 });
  for (const q of [-1, 1]) {
    fin(b, (t, u) => { const a = -0.15 + u * 1.15, L = 0.72 - 0.3 * u; return [q * (0.27 + Math.cos(a) * t * L), -0.17 + 0.13 * Math.sin(t * PI * 0.9) - 0.1 * t * u, 0.42 - Math.sin(a) * t * L - u * 0.12]; }, team.fin, '#fff0c0', { rays: 7 });
    fin(b, (t, u) => { const a = 0.35 + u * 0.95, L = 0.38 - 0.12 * u, z = -0.32; return [X(z) + q * (0.13 + Math.cos(a) * t * L * 0.8), -0.3 - 0.16 * t, z - Math.sin(a) * t * L - u * 0.08]; }, team.fin, '#fff0c0', { rays: 5 });
  }
  if (rider) b.at(X(0.1), 0.33, 0.1, 0, 0.84, () => god(b, n, { wave: n !== 0 }));
}

// ---- The dragon ----

/** One curl of a mane: a flame that bends at its end. */
const curl = (b, p, d, L, r, color, tip) => { const c0 = C(color), c1 = C(tip); b.glossy(0.5, () => b.tube([p, [p[0] + d[0] * L * 0.45, p[1] + d[1] * L * 0.45 + L * 0.05, p[2] + d[2] * L * 0.45], [p[0] + d[0] * L * 0.85, p[1] + d[1] * L * 0.85 + L * 0.2, p[2] + d[2] * L * 0.85], [p[0] + d[0] * L * 0.9, p[1] + d[1] * L * 0.9 + L * 0.42, p[2] + d[2] * L * 0.95]], (t) => r * (1.05 - t) ** 0.8 * (0.75 + 0.6 * Math.sin(PI * clamp(t * 1.3))), (x, y) => c0.clone().lerp(c1, clamp((y - p[1]) / L * 1.1)), { n: 22, seg: 12, vary: 0.04 })); };

/** The head of a dragon. The neck goes back from the origin. */
export function dragonHead(b, n) {
  const team = TEAMS[n], skin = C(team.dragon), dark = C(team.dragon).multiplyScalar(0.72), pale = C('#ffeec4'), gold = C(GOLD), c = new Clay();
  c.limb([[0, -0.36, -0.75, 0.36], [0, -0.1, -0.3, 0.37], [0, 0.06, 0.0, 0.36]], skin, { k: 0.1, gloss: 0.55 });
  c.ball([0, 0.12, 0.08], [0.42, 0.37, 0.4], skin, { k: 0.1, gloss: 0.55 });
  c.ball([0, 0.0, 0.52], [0.27, 0.19, 0.34], skin, { k: 0.12, gloss: 0.55 });
  for (const q of [-1, 1]) { c.ball([q * 0.13, 0.09, 0.78], [0.115, 0.1, 0.12], skin, { k: 0.05, gloss: 0.55 }); c.cutBall([q * 0.125, 0.095, 0.89], [0.04, 0.035, 0.05], '#5a1a14', { k: 0.015, edge: 0.01 }); c.ball([q * 0.29, -0.04, 0.27], [0.17, 0.16, 0.19], skin, { k: 0.08, gloss: 0.55 }); c.limb([[q * 0.08, 0.38, 0.38, 0.05], [q * 0.22, 0.45, 0.33, 0.062], [q * 0.38, 0.37, 0.2, 0.03]], gold, { k: 0.03, gloss: 0.6, edge: 0.012 }); }
  // The lower jaw, with an open and happy mouth.
  c.ball([0, -0.23, 0.42], [0.23, 0.09, 0.32], pale, { k: 0.05, gloss: 0.4, edge: 0.012 });
  c.cut((x, y, z) => { const a = len(x / 0.31, (z - 0.42) / 0.42); return Math.max((a - 1) * 0.3, Math.abs(y + 0.135 - 0.1 * (x / 0.3) ** 2) - 0.045 - 0.03 * clamp((z - 0.2) / 0.5), 0.12 - z); }, '#8f1d1a', { k: 0.02, edge: 0.012, gloss: 0.3 });
  stamp(b, c.mesh(0.0135, (p, m, o) => {
    const [x, y, z] = p; if (o.g > 0.55 && o.r > 0.7) return; const a = Math.atan2(x, y - (z < 0 ? 0.5 * z : 0));
    if (z < 0.02) { blend(o, gold, 0.75 * scales(a * 2.6, -z * 7) * smooth(2.5, 2.1, Math.abs(a))); blend(o, pale, smooth(2.15, 2.5, Math.abs(a))); }
    blend(o, dark, 0.45 * smooth(0.6, 0.2, Math.abs(a)) * (z < 0.6 ? 1 : 0)); for (const q of [-1, 1]) blend(o, C('#ff9a7a'), 0.55 * smooth(0.13, 0.05, len(x - q * 0.36, y + 0.02, z - 0.4)));
  }));
  b.glossy(0.6, () => { for (const q of [-1, 1]) { b.cone(0.034, 0.11, '#fffdf4', [q * 0.17, -0.135, 0.68], { r: [PI, 0, 0], seg: 16, vary: 0 }); b.cone(0.026, 0.08, '#fffdf4', [q * 0.09, -0.12, 0.76], { r: [PI, 0, 0], seg: 16, vary: 0 }); } b.ball(0.13, '#f0726c', [0, -0.165, 0.5], { s: [1, 0.28, 1.6], seg: 30, rows: 18, vary: 0 }); });
  for (const q of [-1, 1]) {
    eye(b, [q * 0.2, 0.23, 0.36], 0.135, { turn: q * 0.42, iris: '#2a1a12', tall: 1.15, look: [q * -0.12, 0.02] });
    // The antlers, the ears, the long whiskers, and the beard.
    const horn = (pts, r) => b.glossy(0.6, () => b.tube(pts, (t) => r * (1.1 - 0.8 * t) * (1 + 0.05 * Math.sin(t * 40)), (x, y) => C('#fff0c4').lerp(C('#c98a3a'), smooth(1.05, 0.45, y)), { n: 40, seg: 16, vary: 0 }));
    horn([[q * 0.17, 0.42, 0.02], [q * 0.25, 0.66, -0.12], [q * 0.4, 0.86, -0.2], [q * 0.42, 1.08, -0.28]], 0.062); horn([[q * 0.27, 0.68, -0.13], [q * 0.18, 0.86, -0.1], [q * 0.19, 0.97, -0.08]], 0.042);
    b.at(q * 0.4, 0.26, -0.05, q * 0.5, 1, () => { const e = new Clay(); e.limb([[0, 0, 0, 0.06], [q * 0.15, 0.08, 0, 0.09], [q * 0.32, 0.15, 0, 0.02]], skin, { k: 0.03, flat: 0.4, gloss: 0.5 }); stamp(b, e.mesh(0.012)); });
    b.glossy(0.7, () => b.tube([[q * 0.2, 0.05, 0.8], [q * 0.44, 0.13, 0.84], [q * 0.68, 0.02, 0.74], [q * 0.86, 0.16, 0.58], [q * 1.02, 0.12, 0.44]], (t) => 0.03 * (1.12 - t), team.mane, { n: 36, seg: 12, vary: 0 }));
    for (let k = 0; k < 3; k++) curl(b, [q * (0.05 + k * 0.08), -0.3, 0.6 - k * 0.16], [q * 0.25, -0.95, 0.12], 0.3 - k * 0.03, 0.05, team.mane, '#fff0b0');
    // The mane: three rows of flames that go back.
    for (let k = 0; k < 9; k++) { const a = 0.15 + k * 0.27; for (const [z, L, r] of [[-0.14, 0.44, 0.085], [-0.36, 0.5, 0.09]]) curl(b, [q * Math.sin(a) * 0.36, 0.06 + Math.cos(a) * 0.34 + (z + 0.14) * 0.4, z], [q * Math.sin(a) * 0.75, Math.cos(a) * 0.6, -0.65], L * (1 - 0.03 * k), r, team.mane, '#fff0b0'); }
  }
  // A pearl on the forehead.
  b.glossy(1.6, () => b.ring(0.07, 0.018, GOLD, [0, 0.4, 0.37], { r: [-0.75, 0, 0], seg: 34, vary: 0 })); b.glossy(0.95, () => b.ball(0.062, n === 2 ? '#ff6a4a' : '#4fd0c0', [0, 0.405, 0.375], { seg: 26, rows: 18, vary: 0 }));
}

/** The length of the body, and its radius from the neck (t = 0) to the end of the tail (t = 1). */
export const DRAGON = { long: 9, high: 2.4 };
const thick = (t) => 0.36 * (0.95 + 0.14 * Math.sin(PI * clamp(t * 1.5))) * (1 - smooth(0.45, 1.04, t) * 0.84);
/** The body of a dragon as a straight line along x: the neck is at the right side. roll: 0 from the side, and 1 from above. */
export function dragonBody(b, n, roll = 0) {
  const team = TEAMS[n], skin = C(team.dragon), dark = C(team.dragon).multiplyScalar(0.72), pale = C('#ffeec4'), plate = C('#e8b45a'), gold = C(GOLD), L = DRAGON.long;
  const at = (t) => L / 2 - 0.12 - t * (L - 1.1);
  b.at(0, 0, 0, 0, 1, () => {
    b.glossy(0.55, () => b.sheet(420, 80, (t, u) => { const a = u * 2 * PI, r = thick(t); return [at(t), Math.cos(a) * r, Math.sin(a) * r]; }, (t, u) => {
      const a = Math.abs((u > 0.5 ? 1 - u : u) * 2 * PI), v = t * 46, o = { r: skin.r, g: skin.g, b: skin.b };
      blend(o, dark, 0.5 * smooth(0.7, 0.2, a)); blend(o, gold, 0.85 * scales((u < 0.5 ? u : u - 1) * 2 * PI * 1.9, v)); if (a > 2.2) { blend(o, pale, smooth(2.2, 2.28, a)); blend(o, plate, smooth(2.2, 2.28, a) * smooth(0.86, 0.94, Math.abs(((v * 0.75) % 1) * 2 - 1))); }
      return new T.Color(o.r, o.g, o.b);
    }));
    // The flames on the back, and the fan of the tail.
    for (let k = 0; k < 44; k++) { const t = 0.015 + k * 0.0218, r = thick(t), h = 0.46 * (1 - 0.4 * t); fin(b, (q, u) => { const w = 0.13 * (1 - q) ** 0.7; return [at(t) + (u - 0.5) * 2 * w - q * q * 0.24, r * 0.92 + q * h, 0.035 * (1 - q) * Math.cos(u * PI)]; }, team.mane, '#fff0b0', { na: 8, nb: 6, rays: 1 }); }
    for (let k = 0; k < 13; k++) { const a = (k - 6) * 0.2; curl(b, [at(0.985), 0, 0], [-Math.cos(a), Math.sin(a) * 0.9 - 0.15, 0.25 * Math.sin(k * 2.1)], 0.98 - 0.045 * Math.abs(k - 6), 0.1, team.mane, '#fff0b0'); }
    // Four legs with claws. They go back when the dragon flies.
    for (const t of [0.2, 0.62]) for (const q of [-1, 1]) {
      const r = thick(t), c = new Clay(), x = at(t) + q * 0.12, z = q * r * 0.7, foot = [x - 0.42, -r - 0.52, z + q * 0.16];
      c.limb([[x, -r * 0.35, z * 0.8, 0.2], [x + 0.14, -r - 0.16, z + q * 0.1, 0.125], [x - 0.24, -r - 0.38, z + q * 0.13, 0.085], [...foot, 0.1]], skin, { k: 0.06, gloss: 0.5 });
      for (let k = -1; k <= 1; k++) c.limb([[...foot, 0.055], [foot[0] - 0.16, foot[1] - 0.03 + k * 0.11, foot[2] + k * 0.07 * q, 0.045], [foot[0] - 0.24, foot[1] - 0.09 + k * 0.14, foot[2] + k * 0.09 * q, 0.03]], skin, { k: 0.03, gloss: 0.5 });
      stamp(b, c.mesh(0.014, (p, m, o) => blend(o, gold, 0.7 * scales(p[0] * 7, p[1] * 8) * smooth(foot[1] + 0.05, foot[1] + 0.12, p[1]))));
      b.glossy(0.8, () => { for (let k = -1; k <= 1; k++) b.tube([[foot[0] - 0.24, foot[1] - 0.09 + k * 0.14, foot[2] + k * 0.09 * q], [foot[0] - 0.34, foot[1] - 0.15 + k * 0.16, foot[2] + k * 0.1 * q]], (s) => 0.03 * (1.1 - s), '#fffaf0', { n: 6, seg: 10, vary: 0 }); });
      curl(b, [x + 0.1, -r - 0.12, z + q * 0.12], [0.5, 0.5, q * 0.3], 0.34, 0.06, team.mane, '#fff0b0');
    }
  }, roll * FLAT);
}

// ---- The things in the sky ----

/** Đèn trời: a paper lantern that a small fire takes up to the sky. */
export function skyLantern(b) {
  const warm = C('#ffd890'), red = C('#ff8a3c'), R = (t) => 0.42 * (0.72 + 0.42 * Math.sin(PI * clamp(0.12 + t * 0.66))) * (1 - 0.5 * smooth(0.84, 1, t) ** 1.5);
  b.glossy(0.12, () => b.sheet(44, 96, (t, u) => { const a = u * 2 * PI, r = R(t) * (1 + 0.022 * Math.cos(a * 8)); return [Math.cos(a) * r, t * 1.16, Math.sin(a) * r]; }, (t, u) => red.clone().lerp(warm, clamp(1.05 - t * 0.85 + 0.12 * Math.cos(u * 16 * PI)))));
  b.sheet(8, 60, (t, u) => { const a = u * 2 * PI, r = R(1) * (1 - t); return [Math.cos(a) * r, 1.16 + 0.05 * Math.sin(t * FLAT), Math.sin(a) * r]; }, () => C('#ff9a4a'));
  b.glossy(1.4, () => b.ring(R(0), 0.022, '#c98a3a', [0, 0, 0], { r: [FLAT, 0, 0], seg: 60, vary: 0 })); b.ball(0.1, '#fff3b0', [0, 0.02, 0.2], { s: [0.8, 1.5, 0.8], seg: 20, rows: 14, vary: 0 });
}
export const CLOUDS = [
  [[0, 0, 0.52], [-0.55, -0.1, 0.4], [0.55, -0.08, 0.43], [-1.0, -0.2, 0.27], [1.02, -0.2, 0.28], [0.2, 0.24, 0.36], [-0.28, 0.18, 0.32]],
  [[-0.3, 0, 0.46], [0.32, 0.06, 0.52], [-0.82, -0.14, 0.32], [0.88, -0.12, 0.35], [0.05, -0.1, 0.42]],
  [[0, 0, 0.38], [-0.45, -0.07, 0.29], [0.45, -0.07, 0.3], [-0.85, -0.13, 0.19], [0.86, -0.13, 0.19], [1.2, -0.17, 0.12], [-1.2, -0.17, 0.12]],
];
/** A soft cloud with the curls of old Vietnamese paintings. */
export function cloud(b, k, tint = '#ffffff') {
  const c = new Clay(), white = C(tint); for (const [x, y, r] of CLOUDS[k]) c.ball([x, y, 0], [r, r * 0.92, r * 0.72], white, { k: 0.09, gloss: 0.12 });
  stamp(b, c.mesh(0.02, (p, n, o) => blend(o, C('#bcd3f2'), 0.55 * smooth(0.1, -0.42, p[1]))));
  const spiral = (x, y, r, way) => b.glossy(0.2, () => b.tube(Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = 0.4 + t * 8.6, q = r * (1 - t * 0.86); const X = x + way * Math.cos(a) * q, Y = y + Math.sin(a) * q; return c.front(X, Y, 0.006); }), (t) => 0.03 * r * 3.2 * (1.1 - 0.7 * t), '#dfeaff', { n: 70, seg: 9, vary: 0 }));
  CLOUDS[k].slice(0, 3).forEach(([x, y, r], i) => spiral(x, y, r * 0.52, i % 2 ? -1 : 1));
}
/** A gold star with round points. */
export function star(b) { const s = new T.Shape(); for (let k = 0; k <= 60; k++) { const a = (k / 60) * 2 * PI, r = 0.36 + 0.13 * Math.cos(a * 5); const x = Math.sin(a) * r, y = Math.cos(a) * r; if (k) s.lineTo(x, y); else s.moveTo(x, y); } b.glossy(0.85, () => b.slab(s, 0.05, '#ffd02c', { p: [0, 0, -0.03], bevel: 0.075, curve: 4, vary: 0 })); for (const q of [-1, 1]) b.glossy(0.9, () => b.ball(0.036, INK, [q * 0.11, 0.04, 0.115], { s: [0.8, 1.2, 0.5], seg: 16, rows: 12, vary: 0 })); b.tube([[-0.08, -0.06, 0.112], [0, -0.1, 0.116], [0.08, -0.06, 0.112]], 0.016, INK, { n: 14, seg: 8, vary: 0 }); for (const q of [-1, 1]) b.ball(0.04, '#ff9a5a', [q * 0.2, -0.05, 0.1], { s: [1, 0.7, 0.3], seg: 14, rows: 10, vary: 0 }); }
/** A white stork that flies to the right. flap: 0 wings up, 1 wings down. */
export function stork(b, flap) {
  const c = new Clay(), white = C('#fffdf6'), ink = C('#2a2a33'); c.limb([[-0.42, 0.02, 0, 0.07], [-0.1, 0, 0, 0.17], [0.2, 0.03, 0, 0.13], [0.48, 0.12, 0, 0.055], [0.7, 0.15, 0, 0.055], [0.82, 0.16, 0, 0.08]], white, { k: 0.05, gloss: 0.15 }); stamp(b, c.mesh(0.013, (p, n, o) => blend(o, ink, smooth(-0.36, -0.42, p[0]))));
  b.glossy(0.5, () => { b.cone(0.042, 0.34, '#f0752c', [1.04, 0.15, 0], { r: [0, 0, -FLAT], seg: 18, vary: 0 }); for (const q of [-1, 1]) { b.tube([[-0.3, -0.05, q * 0.05], [-0.7, -0.08, q * 0.05], [-0.98, -0.06, q * 0.05]], 0.016, '#f0752c', { n: 10, seg: 8, vary: 0 }); b.ball(0.018, INK, [0.85, 0.18, q * 0.07], { seg: 12, rows: 10, vary: 0 }); } });
  for (const q of [-1, 1]) for (const f of [0, 1]) b.sheet(18, 26, (t, u) => { const a = flap ? -0.5 : 0.85, L = t * 1.0, w = 0.34 * Math.sin(PI * clamp(0.22 + t * 0.72)) ** 0.6, saw = t > 0.6 ? 0.05 * Math.abs(Math.sin(u * 20)) : 0; return [0.16 - t * 0.12 - (u * w * 1.25 + (u > 0.9 ? saw : 0)), 0.08 + Math.sin(a) * L * (1 - 0.25 * t) + 0.12 * Math.sin(t * PI) - f * 0.008, q * (0.08 + Math.cos(a) * L)]; }, (t, u) => (t > 0.66 || u > 0.72 ? ink : white), { flip: (q > 0) === (f === 0) });
}
/** Cuốn sớ: the open scroll with the report of the gods. */
export function scroll(b) {
  b.glossy(0.2, () => { for (const f of [0, 1]) b.sheet(40, 4, (t, u) => [(t - 0.5) * 2.3, (u - 0.5) * 0.92, 0.03 * Math.sin(t * PI * 3) - f * 0.012], (t, u) => (Math.abs(u - 0.5) > 0.43 ? C('#e2a63c') : C('#fff0c8')), { flip: f === 1 }); });
  for (const q of [-1, 1]) { b.glossy(0.35, () => b.cyl(0.115, 0.115, 0.92, '#ffe9b4', [q * 1.17, 0, 0.02], { seg: 40, vary: 0 })); b.glossy(0.7, () => b.cyl(0.05, 0.05, 1.2, RED, [q * 1.17, 0, 0.02], { seg: 28, vary: 0 })); b.glossy(1.7, () => { for (const w of [-1, 1]) b.ball(0.075, GOLD, [q * 1.17, w * 0.62, 0.02], { seg: 24, rows: 16, vary: 0 }); }); }
}

// ---- The gate of the sky ----

/** One roof with corners that go up. wide, deep: half of its size. */
function roof(b, y, W, D, H, color = '#d8552c') {
  const c0 = C(color), c1 = C(color).multiplyScalar(0.72), lift = (x) => 0.34 * Math.abs(x) ** 5;
  const slope = (q) => b.glossy(0.4, () => b.sheet(150, 34, (u, t) => { const x = (u - 0.5) * 2, w = W * (1 - t * 0.3); return [x * w, y + lift(x) * (1 - t) ** 2 + H * (t ** 1.35) + 0.018 * Math.cos(x * W * 34) * (1 - t * 0.3), q * D * (1 - t)]; }, (u, t) => c1.clone().lerp(c0, clamp(0.5 + 0.5 * Math.cos((u - 0.5) * 2 * W * 34)) * (0.75 + 0.25 * Math.cos(t * 60))), { flip: q < 0 }));
  slope(1); slope(-1);
  b.glossy(0.5, () => { b.box(W * 1.42, 0.13, 0.15, '#f4d79a', [0, y + H + 0.03, 0], { round: 0.05, seg: 4, vary: 0 }); });
  // The edges of the roof, with gold curls at the corners.
  for (const q of [-1, 1]) { b.glossy(0.5, () => b.tube([0, 0.25, 0.5, 0.75, 1].map((t) => [q * W * (1 - (1 - t) * 0.3), y + lift(1) * t ** 2 + H * (1 - t) ** 1.35 + 0.04, D * t]), 0.05, '#f4d79a', { n: 30, seg: 12, vary: 0 })); b.glossy(1.55, () => b.tube(Array.from({ length: 16 }, (_, i) => { const a = -1.2 + i * 0.36, r = 0.17 * (1 - i / 20); return [q * (W + 0.06 + Math.cos(a) * r), y + 0.42 + Math.sin(a) * r, D]; }), (t) => 0.04 * (1.1 - 0.6 * t), GOLD, { n: 40, seg: 10, vary: 0 })); }
}
/** Cổng trời: red posts, two roofs, and gold clouds. The middle is open, so that the carps can fly through it. */
export function skyGate(b) {
  const post = (x, h, r = 0.17) => { b.glossy(0.6, () => b.cyl(r, r * 1.06, h, RED, [x, h / 2, 0], { seg: 40, vary: 0 })); b.glossy(1.6, () => { for (const y of [0.12, 0.3, h - 0.25, h - 0.1]) b.ring(r * 1.05, 0.03, GOLD, [x, y, 0], { r: [FLAT, 0, 0], seg: 44, vary: 0 }); }); b.box(r * 3.1, 0.2, r * 3.1, '#e6dcc4', [x, 0.02, 0], { round: 0.05, vary: 0 });
    // A gold dragon goes around the post.
    b.glossy(1.5, () => b.tube(Array.from({ length: 40 }, (_, i) => { const t = i / 39, a = t * 11 + x; return [x + Math.sin(a) * r * 1.12, 0.55 + t * (h - 1.1), Math.cos(a) * r * 1.12]; }), (t) => 0.036 * Math.sin(PI * clamp(0.08 + t * 0.88)) ** 0.5, GOLD, { n: 160, seg: 10, vary: 0 })); };
  for (const q of [-1, 1]) { post(q * 1.75, 3.5, 0.2); post(q * 3.0, 2.3, 0.16); }
  const beam = (x0, x1, y, h) => { b.glossy(0.55, () => b.box(x1 - x0, h, 0.26, '#b01f1d', [(x0 + x1) / 2, y, 0], { round: 0.03, vary: 0 })); b.glossy(1.55, () => { for (const w of [-1, 1]) b.box(x1 - x0, 0.045, 0.3, GOLD, [(x0 + x1) / 2, y + (w * h) / 2, 0], { round: 0.02, vary: 0 }); }); };
  beam(-1.95, 1.95, 3.32, 0.4); for (const q of [-1, 1]) beam(q > 0 ? 1.75 : -3.15, q > 0 ? 3.15 : -1.75, 2.15, 0.3);
  b.glossy(1.5, () => { for (let k = -4; k <= 4; k++) if (k) b.ring(0.1, 0.022, GOLD, [k * 0.36, 3.32, 0.145], { seg: 30, vary: 0 }); }); b.at(0, 3.33, 0.17, 0, 1, () => blossom(b, 0.24));
  roof(b, 3.55, 2.55, 0.85, 0.62); b.glossy(0.55, () => b.box(1.7, 0.5, 0.4, '#b01f1d', [0, 4.42, 0], { round: 0.03, vary: 0 })); roof(b, 4.66, 1.55, 0.6, 0.5); for (const q of [-1, 1]) b.at(q * 2.95, 0, 0, 0, 1, () => roof(b, 2.32, 0.95, 0.62, 0.42));
  // The sun between two flames on the highest roof.
  b.glossy(1.0, () => b.ball(0.2, '#ff8a2c', [0, 5.42, 0], { seg: 36, rows: 24, vary: 0 })); for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.42; curl(b, [Math.sin(a) * 0.17, 5.4 + Math.cos(a) * 0.17, 0], [Math.sin(a), Math.cos(a), 0], 0.28, 0.05, GOLD, '#fff0b0'); }
  for (const [x, y, k, s] of [[-2.5, -0.25, 0, 1.1], [2.5, -0.25, 1, 1.15], [-3.6, 0.0, 2, 0.8], [3.7, 0.05, 2, 0.85], [-1.45, -0.42, 2, 0.75], [1.5, -0.42, 2, 0.75]]) b.at(x, y, 0.5, 0, s, () => cloud(b, k));
}

// ---- Ngọc Hoàng ----

/** The hat of the king of the sky: a board with strings of pearls. */
function kingHat(b, Y, L) {
  b.glossy(1.5, () => b.cyl(0.33 * L, 0.36 * L, 0.24 * L, GOLD, [0, Y + 0.3 * L, -0.03 * L], { seg: 60, vary: 0 })); b.glossy(0.55, () => b.cyl(0.338 * L, 0.362 * L, 0.13 * L, '#b01f2a', [0, Y + 0.31 * L, -0.03 * L], { seg: 60, vary: 0 }));
  b.glossy(0.6, () => b.box(0.62 * L, 0.06 * L, 0.98 * L, '#2a2036', [0, Y + 0.46 * L, 0.02 * L], { round: 0.025, seg: 4, r: [0.08, 0, 0], vary: 0 })); b.glossy(1.6, () => { for (const w of [-1, 1]) b.box(0.66 * L, 0.03 * L, 0.05 * L, GOLD, [0, Y + (0.46 - w * 0.04) * L, (0.02 + w * 0.48) * L], { round: 0.01, vary: 0 }); });
  b.glossy(0.95, () => { for (let k = -3; k <= 3; k++) for (let i = 0; i < 4; i++) b.ball(0.019 * L, ['#ff5a4a', '#fff6e0', '#49c4b0', '#ffd24a'][(i + k + 6) % 4], [k * 0.09 * L, Y + (0.38 - i * 0.042) * L, 0.5 * L], { seg: 14, rows: 10, vary: 0 }); b.ball(0.05 * L, '#49c4b0', [0, Y + 0.31 * L, 0.33 * L], { seg: 24, rows: 16, vary: 0 }); });
}
/** Ngọc Hoàng on his throne. laugh: his arms are up. */
export function king(b, laugh) {
  // The throne: red lacquer, gold, and a sun behind his head.
  b.glossy(0.55, () => { b.box(2.0, 0.34, 1.2, '#a81c20', [0, 0.17, 0], { round: 0.07, seg: 5, vary: 0 }); b.box(1.62, 1.5, 0.2, '#a81c20', [0, 1.05, -0.5], { round: 0.09, seg: 5, vary: 0 }); });
  b.glossy(1.55, () => { for (const y of [0.05, 0.3]) b.box(2.04, 0.05, 1.24, GOLD, [0, y, 0], { round: 0.02, vary: 0 }); b.ring(0.72, 0.07, GOLD, [0, 1.62, -0.46], { seg: 80, vary: 0 }); for (const q of [-1, 1]) { b.box(0.08, 1.6, 0.24, GOLD, [q * 0.82, 1.1, -0.5], { round: 0.03, vary: 0 }); b.tube([[q * 0.86, 0.72, -0.4], [q * 0.92, 0.74, 0.2], [q * 0.92, 0.7, 0.52], [q * 0.92, 0.52, 0.62], [q * 0.92, 0.44, 0.5]], 0.075, GOLD, { n: 40, seg: 16, vary: 0 }); b.cyl(0.05, 0.05, 0.42, GOLD, [q * 0.92, 0.5, 0.2], { seg: 20, vary: 0 }); } });
  b.glossy(0.4, () => b.ball(0.7, '#ff9a34', [0, 1.62, -0.47], { s: [1, 1, 0.08], seg: 70, rows: 30, vary: 0 })); for (let k = 0; k < 19; k++) { const a = (k - 9) * 0.23; curl(b, [Math.sin(a) * 0.76, 1.62 + Math.cos(a) * 0.76, -0.46], [Math.sin(a), Math.cos(a), 0], 0.36, 0.075, GOLD, '#fff0b0'); }
  b.at(0, 0.33, 0.12, 0, 1, () => person(b, { who: 'elder', sit: true, seed: 91, mood: laugh ? 'laugh' : 'joy', hands: laugh ? [[-0.6, 1.12, 0.2], [0.6, 1.12, 0.2]] : [[-0.34, 0.46, 0.36], [0.3, 0.44, 0.38]], cloth: { top: '#f2b01e', low: '#d98e12', trim: '#c9242a', kind: 'aodai', print: true }, hair: { style: 'short', color: '#2a1c17' }, beard: '#2b1f1a', over: (q, Y, L) => kingHat(q, Y, L) }));
}

/** The hall in the sky: a floor of clouds, red posts with gold, curtains, and two trees with peaches. */
export function palace(b, wide) {
  const X = wide ? 4.6 : 2.7;
  b.glossy(0.5, () => { for (const [w, y, z] of [[3.6, 0.12, 0.3], [3.0, 0.36, 0.1], [2.5, 0.58, -0.1]]) b.box(w, 0.24, 2.6 - y, y < 0.2 ? '#f7ead0' : y < 0.4 ? '#f0d9a8' : '#c8302a', [0, y, z - 0.3], { round: 0.05, seg: 4, vary: 0 }); });
  const post = (x, z, h, r) => { b.glossy(0.6, () => b.cyl(r, r * 1.05, h, '#c8241f', [x, h / 2, z], { seg: 44, vary: 0 })); b.glossy(1.55, () => { for (const y of [0.2, 0.5, h - 0.4]) b.ring(r * 1.05, 0.035, GOLD, [x, y, z], { r: [FLAT, 0, 0], seg: 44, vary: 0 }); b.tube(Array.from({ length: 40 }, (_, i) => { const t = i / 39, a = t * 13 + x * 3; return [x + Math.sin(a) * r * 1.13, 0.8 + t * (h - 1.6), z + Math.cos(a) * r * 1.13]; }), (t) => 0.05 * Math.sin(PI * clamp(0.08 + t * 0.88)) ** 0.5, GOLD, { n: 180, seg: 10, vary: 0 }); }); };
  const H = wide ? 5.2 : 8.2; for (const q of [-1, 1]) { post(q * X * 0.66, -1.0, H, 0.27); post(q * X * 1.08, 0.2, H, 0.32); }
  // The curtains and the tassels.
  const top = wide ? 4.5 : 6.6; for (const q of [-1, 1]) b.glossy(0.35, () => b.sheet(60, 70, (t, u) => { const s = q * u * X * 1.1, fall = (wide ? 1.0 : 1.7) * u ** 2.2 + 0.32 * Math.sin(u * PI); return [s, top + 0.5 - t * (0.35 + fall), -0.75 + 0.08 * Math.sin(u * 40) * (0.3 + t)]; }, (t, u) => (t > 0.93 ? C(GOLD) : C('#e03a52').lerp(C('#a81c3a'), 0.5 + 0.5 * Math.sin(u * 40 + 1.4))), { flip: q < 0 }));
  b.glossy(1.55, () => { b.ring(0.2, 0.05, GOLD, [0, top + 0.12, -0.62], { seg: 50, vary: 0 }); b.tube([[0, top - 0.06, -0.6], [0, top - 0.62, -0.6]], (t) => 0.05 + 0.07 * t, GOLD, { n: 12, seg: 20, vary: 0 }); }); b.at(0, top + 0.12, -0.58, 0, 1, () => blossom(b, 0.2));
  // Peach trees in the clouds.
  for (const q of [-1, 1]) b.at(q * X * 0.92, 0.1, 0.9, 0, wide ? 0.95 : 0.8, () => { b.tube([[0, 0, 0], [q * -0.08, 0.5, 0], [q * 0.1, 0.95, 0], [q * 0.02, 1.35, 0]], (t) => 0.12 * (1.1 - 0.6 * t), '#7a4a32', { n: 20, seg: 14 }); reseed(33 + q); for (let k = 0; k < 9; k++) { const a = k * 0.7, r = k ? 0.42 : 0; b.ball(0.36, C('#6fae4c').multiplyScalar(rr(0.88, 1.1)), [Math.cos(a) * r, 1.5 + Math.sin(a * 1.7) * 0.22, Math.sin(a) * r * 0.6], { seg: 26, rows: 18 }); } for (let k = 0; k < 8; k++) { const a = -1.2 + k * 0.62, y = 1.45 + Math.sin(k * 2.2) * 0.34; b.glossy(0.3, () => b.ball(0.13, (x, yy) => C('#ffd9a0').lerp(C('#f4577a'), clamp(0.5 + yy * 5)), [Math.sin(a) * 0.62, y, 0.3 + Math.cos(a) * 0.22], { s: [1, 1.06, 1], seg: 24, rows: 18, vary: 0 })); } });
  // The floor of clouds.
  reseed(7); for (let row = 0; row < 3; row++) for (let k = -5; k <= 5; k++) b.at(k * (wide ? 1.25 : 0.95) + (row % 2) * 0.5, -0.32 - row * 0.42, 0.9 + row * 0.6, 0, rr(0.85, 1.1), () => cloud(b, (k + row + 9) % 3));
}
