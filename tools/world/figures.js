// The people and the animals as smooth bodies, all with one scale.
//
// SIZE has the real height of each figure in centimeters. Each model is made in its own units, and scaleOf() gives it the
// right size. So a dog is always smaller than a goat, and a goat is smaller than a child.

import { T, V, C, clamp, mix, smooth, reseed } from './lib.js';
import { Clay, stamp, fur, setHair } from './clay.js';

const PI = Math.PI, FLAT = PI / 2, len = Math.hypot;
const GOLD = '#f0b42c', RED = '#d42a22', INK = '#1d1512';

/** cm: the height in centimeters. model: the height of the model in its own units. */
export const SIZE = {
  child: { cm: 112, model: 1.74 }, small: { cm: 98, model: 1.74 }, elder: { cm: 160, model: 2.42 }, dancer: { cm: 165, model: 2.42 },
  dog: { cm: 52, model: 1.0 }, goat: { cm: 82, model: 1.36 }, kid: { cm: 44, model: 1.24 }, rooster: { cm: 45, model: 0.85 }, buffalo: { cm: 150, model: 2.0 }, lion: { cm: 205, model: 2.9 },
};
/** One meter in units of the village. */
export const METER = 1.3;
export const scaleOf = (id) => (SIZE[id].cm / 100) * METER / SIZE[id].model;

/** How fine the surfaces are: 1 for a near view, 0.4 for the map. */
let fine = 1;
export const setFine = (k) => { fine = k; setHair(k ** -0.7); };
const cell = (s) => s / fine, hairs = (n) => Math.round(n * fine * fine);

// ---- Eyes and other small parts ----

/** A round eye with a brown iris, and two lights. It looks to the front. at: its center on the face. turn: to the side. */
export function eye(b, [x, y, z], r, { turn = 0, up = 0, iris = '#4a2a18', white = true, tall = 1.12, look = [0, 0], lid = null, lash = INK, shut = false } = {}) {
  b.at(x, y, z, turn, r, () => {
    if (shut) { b.tube([-1, -0.5, 0, 0.5, 1].map((k) => [k * 0.95, 0.1 + 0.55 * (1 - k * k), 0.28 - 0.1 * k * k]), (t) => 0.17 * (0.5 + 0.5 * Math.sin(PI * clamp(t * 0.8 + 0.1))), lash, { n: 16, seg: 10, vary: 0 }); return; }
    const [lx, ly] = look;
    b.glossy(0.96, () => {
      if (white) b.ball(1, '#fffaf2', [0, 0, 0], { s: [1, tall, 0.62], seg: 36, rows: 26, vary: 0 });
      const base = white ? 0.79 : 1, dark = C(iris), light = C(iris).lerp(C('#c8813f'), 0.55);
      b.ball(1, (px, py) => { const q = len(px, py); return dark.clone().lerp(light, clamp(0.35 - py * 1.1)).lerp(C(INK), Math.max(smooth(0.58, 0.46, q), smooth(0.84, 0.94, q))); }, [lx * 0.18, ly * 0.14 - 0.02, white ? 0.27 : 0], { s: [base, base * tall, white ? 0.4 : 0.62], seg: 72, rows: 54, vary: 0 });
    });
    const front = white ? 0.68 : 0.6; b.ball(0.2, '#ffffff', [lx * 0.24 + 0.2, ly * 0.2 + 0.34, front - 0.02], { s: [1, 1.15, 0.4], seg: 14, rows: 10, vary: 0 }); b.ball(0.09, '#ffffff', [lx * 0.24 - 0.22, ly * 0.2 - 0.3, front - 0.02], { s: [1, 1, 0.4], seg: 10, rows: 8, vary: 0 });
    if (lid) { const arc = (R, k0, k1, Z) => Array.from({ length: 9 }, (_, k) => { const a = mix(k0, k1, k / 8); return [Math.cos(a) * R, Math.sin(a) * R * tall, Z + 0.3 * Math.sin(a) ** 2]; }); b.tube(arc(1.03, 0.12, PI - 0.12, 0.12), (t) => 0.2 * Math.sin(PI * clamp(t * 0.86 + 0.07)) ** 0.7, lid, { n: 26, seg: 10, vary: 0 }); b.tube(arc(0.97, 0.2, PI - 0.2, 0.3), (t) => 0.1 * Math.sin(PI * clamp(t * 0.9 + 0.05)) ** 0.6, lash, { n: 26, seg: 8, vary: 0 }); }
  }, up);
}
/** A mai flower with five thin round petals. It looks along +z. */
export function blossom(b, r = 0.1, color = '#ffd016', { open = 0.35, deep = '#f5a800' } = {}) {
  const a0 = C(color), a1 = C(deep);
  for (let k = 0; k < 5; k++) b.at(0, 0, 0, 0, r, () => b.sheet(6, 6, (t, q) => { const w = (q - 0.5) * 2, W = 0.6 * Math.sin(PI * clamp(0.04 + t * 0.82)) ** 0.75, s = t * (1 - 0.1 * w * w); return [w * W, 0.1 + s * 0.98, open * s * s * 0.9 + 0.12 * w * w * s + 0.05 * Math.sin(w * 7 + k) * s]; }, (t) => a1.clone().lerp(a0, clamp(t * 1.9)), { flip: true }), 0, k * 1.2566 + 0.1);
  for (let k = 0; k < 16; k++) { const a = k * 2.4, q = 0.05 + 0.2 * Math.sqrt(k / 16); b.tube([[Math.cos(a) * q * 0.4 * r, Math.sin(a) * q * 0.4 * r, 0], [Math.cos(a) * q * r, Math.sin(a) * q * r, 0.42 * r]], 0.022 * r, '#ffcf3f', { n: 2, seg: 4, vary: 0 }); b.ball(0.055 * r, '#e0641a', [Math.cos(a) * q * r, Math.sin(a) * q * r, 0.44 * r], { seg: 6, rows: 5, vary: 0 }); }
}

// ---- People ----

const SKIN = { base: '#f4c49c', warm: '#ee8f74', lip: '#c4544a' };
const BODY = {
  child: { hip: 0.56, chest: 0.9, neck: 1.0, head: 1.36, R: 0.335, wide: 0.135, arm: 0.075, leg: 0.1, foot: 1 },
  elder: { hip: 1.02, chest: 1.55, neck: 1.7, head: 2.03, R: 0.305, wide: 0.2, arm: 0.085, leg: 0.115, foot: 1.25 },
};
/** A small round gold pattern on silk. (u, v) is the place on the cloth. */
const silk = (u, v, size = 0.17) => { const row = Math.round(v / size), x = u / size + (row % 2 ? 0.5 : 0), dx = (x - Math.round(x)) * size, dy = v - row * size, q = len(dx, dy), a = Math.atan2(dy, dx), k = size / 0.17; return Math.max(smooth(0.016, 0.009, q / k), smooth(0.0105, 0.0045, Math.abs(q / k - 0.034 - 0.009 * Math.cos(a * 5)))); };

/**
 * A person. who: child or elder. hands: the points of the two hands (left of the picture first). feet: the points of the feet.
 * cloth: { top, low, trim, print, kind: 'aodai' | 'baba' | 'team' }. hair: { style, color }. mood: smile, laugh, or joy (closed happy eyes).
 * mood can also be sad or angry. young: a grown person who is not old.
 * sit: with crossed legs. mask: a function that draws a different head. over: a function that puts a hat on the head. beard: true (white), or a color.
 */
export function person(b, { who = 'child', hands = null, feet = null, cloth = {}, hair = {}, skin = SKIN, mood = 'smile', turn = 0, nod = 0, tilt = 0, sit = false, look = [0, 0], mask = null, over = null, beard = false, young = false, seed = 5 } = {}) {
  reseed(seed); const H = { ...BODY[who] }, old = who === 'elder';
  const { top = RED, low = '#fff8ea', trim = GOLD, print = true, kind = 'aodai' } = cloth;
  const drop = sit ? H.hip - 0.13 : 0, at = (y) => y - drop, hip = at(H.hip), chest = at(H.chest), neck = at(H.neck), k = old ? 1.25 : 1;
  const topC = C(top), trimC = C(trim), deep = C(top).multiplyScalar(0.8), under = C(top).multiplyScalar(0.55);
  const reach = old ? 0.62 : 0.4;
  hands ||= [[-(H.wide + 0.17 * k), hip + 0.02, 0.05], [H.wide + 0.17 * k, hip + 0.02, 0.05]];
  // The arms: the elbow goes out and down.
  const arms = hands.map((h, i) => { const q = i ? 1 : -1, S = [q * H.wide, chest, 0], d = len(h[0] - S[0], h[1] - S[1], h[2] - S[2]), bend = Math.sqrt(Math.max(0.002, (reach / 1.9) ** 2 - (Math.min(d, reach) / 2) ** 2)), E = [(S[0] + h[0]) / 2 + q * bend * 0.75, (S[1] + h[1]) / 2 - bend * 0.55, (S[2] + h[2]) / 2 - bend * 0.35]; const w = V(h[0] - E[0], h[1] - E[1], h[2] - E[2]).normalize(); return { q, S, E, h, w }; });
  // The clothes.
  const suit = new Clay(), round = H.leg * 1.9;
  const color = (x, y, z) => { if (!print) return topC; const a = Math.atan2(x, z); return topC.clone().lerp(trimC, silk(a * 0.2 * k, y, 0.165 * k)); };
  suit.limb([[0, chest - 0.02, 0, 0.115 * k], [0, mix(chest, hip, 0.5), 0, (old ? 0.15 : 0.135) * k], [0, hip + 0.04, 0, 0.165 * k]], color, { k: 0.06, gloss: 0.32 });
  suit.limb([[-H.wide * 0.8, chest, 0, 0.088 * k], [H.wide * 0.8, chest, 0, 0.088 * k]], color, { k: 0.06, gloss: 0.32 });
  if (old && !young) suit.ball([0, hip + 0.2, 0.05], [0.2, 0.22, 0.17], color, { k: 0.08, gloss: 0.32 });
  for (const { S, E, h, w } of arms) { const W = [h[0] - w.x * 0.035, h[1] - w.y * 0.035, h[2] - w.z * 0.035]; suit.limb([[...S, H.arm * 1.12], [...E, H.arm], [...W, H.arm * (kind === 'team' ? 0.8 : 1.12)]], kind === 'team' ? topC : color, { k: 0.05, gloss: 0.32 }); }
  if (kind === 'aodai' || kind === 'baba') {
    // The long front and back parts. They are thin, open at the sides, and they have soft waves.
    const end = kind === 'baba' ? hip - 0.17 : sit ? hip + 0.02 : hip * 0.33, start = hip + 0.1;
    if (!sit) suit.part((x, y, z) => {
      const t = clamp((start - y) / (start - end)), a = Math.atan2(x, z), rx = (kind === 'baba' ? mix(0.178, 0.196, t) : mix(0.165, 0.265, t)) * k, rz = (kind === 'baba' ? mix(0.165, 0.172, t) : mix(0.15, 0.2, t)) * k, R = 1 + 0.05 * t * Math.sin(a * 7 + 1) + 0.03 * t * Math.cos(a * 4);
      const q = len(x / (rx * R), z / (rz * R)), d = (q - 1) * Math.min(rx, rz); const shell = Math.abs(d) - 0.012;
      const slit = (0.012 + 0.09 * smooth(0.18, 1, t)) - Math.abs(z), open = y < hip - 0.02 ? slit : -1;
      return Math.max(shell, y - start, end - y, kind === 'aodai' ? open : -1);
    }, [[-0.34 * k, end - 0.01, -0.28 * k], [0.34 * k, start, 0.28 * k]], (x, y, z) => { const t = (y - end) / 0.05, hem = smooth(0.1, 0.3, t) * smooth(0.85, 0.65, t); const a = Math.atan2(x, z), r = len(x, z); if (kind === 'aodai' && r < mix(0.15, 0.2, clamp((start - y) / (start - end))) * k * 0.93) return under; return topC.clone().lerp(trimC, Math.max(hem, print ? silk(a * 0.24 * k, y, 0.165 * k) : 0)); }, { k: 0.02, gloss: 0.32 });
  }
  if (sit) suit.ball([0, 0.13, 0.05], [0.24 * k, 0.12, 0.2 * k], topC, { k: 0.07, gloss: 0.25 });
  // The collar, and the line where the cloth closes.
  if (kind === 'aodai') { suit.part((x, y, z) => Math.max(Math.abs(len(x, z + 0.005) - 0.094 * k) - 0.014, Math.abs(y - neck - 0.012) - 0.045 * k), [[-0.13 * k, neck - 0.05 * k, -0.13 * k], [0.13 * k, neck + 0.07 * k, 0.13 * k]], (x, y) => (y > neck + 0.036 * k ? trimC : topC), { k: 0.02, gloss: 0.35 }); }
  stamp(b, suit.mesh(cell(old ? 0.0105 : 0.0082)));
  const seam = (y, z = 0.2) => suit.front(0.0, y, 0.004, z + 0.25);
  if (kind === 'aodai') b.glossy(1.75, () => { for (const [x, y] of [[0.03, neck - 0.035], [0.065, neck - 0.075], [0.1, neck - 0.13]]) b.ball(0.0135 * k, trim, suit.front(x * k, y * 1, 0.004, 0.4), { seg: 12, rows: 9, vary: 0 }); });
  if (kind === 'baba') { b.tube([neck - 0.03, chest - 0.05, hip + 0.2, hip - 0.05].map((y) => seam(y)), 0.006, deep, { n: 12, seg: 6, vary: 0 }); b.glossy(0.7, () => { for (let i = 0; i < 4; i++) b.ball(0.014, '#f3e3bd', seam(mix(chest - 0.02, hip + 0.02, i / 3)), { s: [1, 1, 0.5], seg: 12, rows: 9, vary: 0 }); }); }
  // Trousers and shoes.
  const legs = new Clay(), lowC = C(low), Fy = 0.055 * H.foot;
  const F = feet || [[-0.09 * k, 0, 0.0], [0.09 * k, 0, 0.0]];
  if (sit) for (const q of [-1, 1]) legs.limb([[q * 0.1 * k, 0.13, 0.02, H.leg * 1.1], [q * 0.36 * k, 0.1, 0.2 * k, H.leg * 0.85], [q * -0.1 * k, 0.075, 0.33 * k, H.leg * 0.62]], lowC, { k: 0.05, gloss: 0.22 });
  else F.forEach(([x, y, z], i) => { const q = i ? 1 : -1; const kn = [mix(q * 0.08 * k, x, 0.5) + q * 0.01, mix(hip, y + 0.1, 0.5) + (y > 0.05 ? 0.05 : 0), mix(0, z, 0.5) + 0.03 + Math.abs(z) * 0.25 + (y > 0.05 ? 0.09 : 0)]; legs.limb([[q * 0.075 * k, hip, 0, H.leg * 1.05], [...kn, H.leg * 0.92], [x, y + 0.115 * H.foot, z, H.leg * (kind === 'team' ? 0.75 : 1.02)]], kind === 'team' ? (px, py) => (Math.sin(py * 34) > 0.25 ? C('#fff3d8') : lowC) : lowC, { k: 0.05, gloss: 0.22 }); });
  stamp(b, legs.mesh(cell(0.0115)));
  const shoes = new Clay(); const shoe = C(old ? '#4a3227' : kind === 'team' ? RED : C(top).multiplyScalar(0.62));
  (sit ? [[-0.17 * k, 0.03, 0.36 * k], [0.17 * k, 0.03, 0.36 * k]] : F).forEach(([x, y, z], i) => shoes.ball([x, y + Fy, z + 0.045 * H.foot], [0.07 * H.foot, 0.055 * H.foot, 0.112 * H.foot], (px, py) => (py < y + 0.022 ? C('#f6ead2') : shoe), { k: 0.02, gloss: 0.45, turn: [0, (i ? 1 : -1) * 0.14, 0] }));
  stamp(b, shoes.mesh(cell(0.011)));
  // The hands, with a thumb and four fingers.
  const paw = new Clay(), sk = C(skin.base), hs = old ? 1.12 : 1;
  for (const { q, h, w } of arms) {
    const side = V(0, 0, 1).cross(w).normalize(), out = w.clone().cross(side).normalize(), P = (a, c, d) => [h[0] + w.x * a + side.x * c + out.x * d, h[1] + w.y * a + side.y * c + out.y * d, h[2] + w.z * a + side.z * c + out.z * d];
    paw.limb([[...P(-0.05, 0, 0), 0.036 * hs], [...P(0.02, 0, 0), 0.046 * hs]], sk, { k: 0.02 });
    for (let f = 0; f < 4; f++) { const c = (f - 1.5) * 0.024 * hs; paw.limb([[...P(0.04, c, 0), 0.0165 * hs], [...P(0.078 - Math.abs(f - 1.4) * 0.006, c * 1.25, 0.004), 0.0158 * hs], [...P(0.104 - Math.abs(f - 1.4) * 0.009, c * 1.35, 0.016), 0.014 * hs]], sk, { k: 0.01 }); }
    const th = q * (w.y > 0 ? -1 : 1) * (w.z > 0.8 ? -1 : 1); paw.limb([[...P(0.005, th * 0.03, 0.01), 0.02 * hs], [...P(0.045, th * 0.066, 0.022), 0.0165 * hs]], sk, { k: 0.015 });
  }
  stamp(b, paw.mesh(cell(0.0075)));
  b.at(0, neck + 0.02, 0, turn, 1, () => b.at(0, -neck - 0.02, 0, 0, 1, () => { if (mask) mask(b, at(H.head), H.R); else head(b, { Y: at(H.head), R: H.R, neck, skin, mood, hair, look, old: old && !young, beard, k }); over?.(b, at(H.head), H.R / 0.335); }), nod, tilt);
}

/** The head: round cheeks, a small nose, a mouth that is open, ears, and hair. */
function head(b, { Y, R, neck, skin, mood, hair, look, old, beard, k }) {
  const base = C(skin.base), warm = C(skin.warm), c = new Clay(), L = R / 0.335, cross = mood === 'sad' || mood === 'angry', laugh = mood !== 'smile' && !cross;
  c.ball([0, Y, 0], [R, R * 0.95, R * 0.92], base, { k: 0.05 });
  for (const q of [-1, 1]) c.ball([q * 0.165 * L, Y - 0.115 * L, 0.135 * L], [0.145 * L, 0.125 * L, 0.14 * L], base, { k: 0.09 });
  c.ball([0, Y - 0.215 * L, 0.115 * L], [0.13 * L, (old ? 0.12 : 0.095) * L, 0.15 * L], base, { k: 0.1 });
  c.ball([0, Y - 0.055 * L, 0.318 * L], old ? [0.05, 0.045, 0.045] : [0.033, 0.027, 0.03], base, { k: 0.035 });
  for (const q of [-1, 1]) { c.ball([q * 0.335 * L, Y - 0.035 * L, -0.015], [0.03 * L, 0.078 * L, 0.06 * L], base, { k: 0.025, turn: [0, q * 0.35, q * -0.12] }); c.cutBall([q * 0.372 * L, Y - 0.03 * L, 0.02], [0.02 * L, 0.045 * L, 0.034 * L], '#e29a7c', { k: 0.015, edge: 0.02 }); }
  c.limb([[0, neck - 0.08, 0, 0.078 * k], [0, neck + 0.14, 0.0, 0.074 * k]], base, { k: 0.03 });
  // The mouth.
  const my = Y - 0.148 * L, mw = (mood === 'laugh' || mood === 'joy' ? 0.092 : 0.078) * L, mh = (laugh ? 0.082 : cross ? 0.036 : 0.05) * L;
  const lift = (cross ? -0.03 : 0.02) * L; c.cut((x, y, z) => { const a = Math.min(1.4, Math.abs(x / mw)), up = my + lift * a * a, down = my - mh + (mh + lift) * a * a; return Math.max((y - up) * 0.9, (down - y) * 0.62, 0.2 * L - z); }, '#8a2a26', { k: 0.007, edge: 0.004, gloss: 0.4 });
  const m = c.mesh(cell(0.0074), (p, n, o) => { for (const q of [-1, 1]) { const d = len((p[0] - q * 0.205 * L) / 0.085, (p[1] - (Y - 0.105 * L)) / 0.06) / L, h = 0.62 * (1 - smooth(0.25, 1.15, d)) * (p[2] > 0.05 ? 1 : 0) * (o.gloss < 0.1 ? 1 : 0); o.r = mix(o.r, warm.r, h); o.g = mix(o.g, warm.g, h); o.b = mix(o.b, warm.b, h); } o.gloss = Math.max(o.gloss, 0.16); });
  stamp(b, m);
  if (!cross) b.ball(0.05 * L, '#ef8478', [0, my - mh * 0.78, 0.262 * L], { s: [1, 0.5, 0.75], seg: 22, rows: 14, vary: 0 }); b.tube([-0.72, -0.36, 0, 0.36, 0.72].map((a) => [a * mw, my + lift * a * a - 0.006 * L, (0.292 - 0.022 * a * a) * L]), (t) => 0.0125 * L * Math.sin(PI * clamp(0.12 + t * 0.76)) ** 0.5, '#fffdf6', { n: 16, seg: 10, vary: 0 });
  // Eyes and brows.
  const joy = mood === 'joy' || (old && mood !== 'laugh'), ey = Y + 0.01 * L, ex = 0.128 * L;
  for (const q of [-1, 1]) {
    const p = c.front(q * ex, ey, joy ? -0.006 : -0.024 * L); eye(b, p, 0.066 * L, { turn: q * 0.3, up: -0.02, look: [look[0], look[1]], lid: C(skin.base).multiplyScalar(0.93), shut: joy });
    const brow = C(hair.color || '#241915'); b.tube([-1, 0, 1].map((t) => c.front(q * ex + q * t * 0.06 * L, ey + (0.112 + 0.02 * (1 - t * t) - (t > 0 ? 0.016 : 0) + (mood === 'sad' ? -0.03 : mood === 'angry' ? 0.036 : 0) * t - (mood === 'angry' ? 0.022 : 0)) * L, 0.003)), (t) => (old ? 0.018 : 0.0125) * L * Math.sin(PI * clamp(0.15 + t * 0.75)), brow, { n: 12, seg: 8, vary: 0 });
  }
  hairOf(b, { Y, L, ...hair });
  if (beard) { const g = new Clay(), wh = C(beard === true ? '#f3efe6' : beard); g.ball([0, Y - 0.32 * L, 0.2 * L], [0.085, 0.1, 0.05], wh, { k: 0.05 }); g.limb([[0, Y - 0.36 * L, 0.2 * L, 0.055], [0, Y - 0.56 * L, 0.19 * L, 0.012]], wh, { k: 0.06 }); const s = g.mesh(cell(0.011)); stamp(b, s); fur(b, s, { n: hairs(2600), long: 0.085, wide: 0.008, flow: () => [0, -1, 0.1], stand: 0.12, mess: 0.12 }); for (const q of [-1, 1]) b.tube([c.front(q * 0.012, my + 0.034 * L, 0.008), c.front(q * 0.07 * L, my + 0.028 * L, 0.012), [q * 0.125 * L, my - 0.03 * L, 0.27 * L]], (t) => 0.02 * (1.1 - t), wh, { n: 12, seg: 9, vary: 0 }); }
}

/** Hair as one smooth form with the lines of the comb. style: short, bob, buns, braids, or thin (an old person). wrap: the color of a cloth ring (khăn đóng). flower: at the side. */
function hairOf(b, { Y, L, style = 'short', color = '#2a1c17', wrap = null, flower = false, ribbon = RED, hat = null }) {
  const h = new Clay(), dark = C(color), light = C(color).lerp(C(style === 'thin' ? '#ffffff' : '#8a5a3c'), 0.35), girl = style === 'bob' || style === 'buns' || style === 'braids';
  const R = [0.357 * L, 0.345 * L, 0.345 * L], c0 = [0, Y + 0.018 * L, -0.028 * L];
  const comb = (x, y, z) => { const a = Math.atan2(x, z + 0.03), up = clamp((y - Y) / (0.36 * L)); return Math.sin(a * (style === 'thin' ? 34 : 19) + 2.2 * Math.sin(y * 9 / L) + 0.6 * Math.sin(a * 5)) * (1 - up * up); };
  const paint = (x, y, z) => dark.clone().lerp(light, clamp(0.3 + 0.38 * comb(x, y, z)));
  const low = style === 'bob' ? Y - 0.27 * L : girl ? Y - 0.2 * L : Y - 0.19 * L;
  h.part((x, y, z) => { const X = x - c0[0], Yy = y - c0[1], Z = z - c0[2], k0 = len(X / R[0], Yy / R[1], Z / R[2]) || 1e-6; const drop = style === 'bob' && y < Y ? 0.05 * L * smooth(0, -0.28 * L, y - Y) : 0; return (k0 * (k0 - 1)) / len(X / R[0] ** 2, Yy / R[1] ** 2, Z / R[2] ** 2) - drop - 0.0085 * L * comb(x, y, z); }, [[-0.44 * L, low - 0.05, -0.44 * L], [0.44 * L, Y + 0.4 * L, 0.36 * L]], paint, { gloss: 0.5, k: 0.03 });
  // The face stays free. The line of the hair has small points.
  const back = style === 'knot', line = girl ? 0.128 : style === 'thin' ? 0.27 : back ? 0.235 : 0.185;
  h.cut((x, y, z) => { const e = (x / (girl ? 0.287 : 0.292)) ** 2 / L / L; const topY = Y + line * L - 0.03 * L * Math.abs(Math.sin(x / L * (girl ? 21 : 15) + 0.6)) * (style === 'thin' ? 0.3 : back ? 0 : 1) - (girl ? 0.05 : back ? 0.15 : 0.08) * L * e; const side = Math.abs(x) - (girl ? 0.283 : 0.3) * L; return Math.max(y - topY, side, -(z - 0.0 * L)); }, null, { k: 0.02 });
  h.cut((x, y, z) => { const wave = 0.012 * L * Math.sin(Math.atan2(x, z) * 19); return y - low - wave; }, null, { k: 0.02 });
  if (!girl && !back) for (const q of [-1, 1]) h.cutBall([q * 0.36 * L, Y - 0.05 * L, 0.03 * L], [0.1 * L, 0.13 * L, 0.13 * L], null, { k: 0.03 });
  if (style === 'buns') for (const q of [-1, 1]) h.part((x, y, z) => { const X = x - q * 0.235 * L, Yy = y - Y - 0.32 * L, Z = z + 0.06 * L, a = Math.atan2(Yy, X * q); return len(X, Yy * 1.05, Z) - 0.105 * L - 0.008 * L * Math.sin(a * 3 + len(X, Yy) * 60 / L); }, [[q * 0.235 * L - 0.13, Y + 0.18 * L, -0.2 * L], [q * 0.235 * L + 0.13, Y + 0.46 * L, 0.08 * L]], (x, y) => dark.clone().lerp(light, 0.3 + 0.3 * Math.sin((x + y) * 60)), { gloss: 0.5, k: 0.02 });
  if (style === 'braids') for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { const t = i / 5; h.ball([q * (0.33 + 0.05 * Math.sin(t * 2.4)) * L, Y - (0.13 + 0.088 * i) * L, (0.02 + 0.05 * t) * L], [0.062 * L * (1 - 0.35 * t), 0.056 * L, 0.055 * L], (x, y) => dark.clone().lerp(light, 0.35 + 0.35 * Math.sin(y * 95 + x * q * 60)), { gloss: 0.5, k: 0.012 }); }
  if (style === 'knot') h.ball([0, Y + 0.2 * L, -0.36 * L], [0.17 * L, 0.16 * L, 0.13 * L], paint, { gloss: 0.4, k: 0.02 });
  stamp(b, h.mesh(cell(0.0088)));
  if (style === 'buns') for (const q of [-1, 1]) b.at(q * 0.21 * L, Y + 0.255 * L, 0.03 * L, q * 0.3, L, () => bow(b, ribbon));
  if (style === 'braids') for (const q of [-1, 1]) b.at(q * 0.35 * L, Y - 0.6 * L, 0.09 * L, 0, L * 0.85, () => bow(b, ribbon));
  if (wrap) {
    // Khăn đóng: many thin layers of silk, one over the other. In front the layers cross.
    const w = new Clay(), wc = C(wrap); w.part((x, y, z) => { const X = x, Z = z + 0.02 * L, yy = y - Y - 0.19 * L - Z * 0.2, a = Math.atan2(X, Z), rr0 = len(X / (0.352 * L), Z / (0.352 * L)) * 0.352 * L, lay = (yy + 0.075 * L * smooth(0.9, 0, Math.abs(a)) * Math.sign(X || 1) * 0.4) / (0.03 * L); const out = 0.028 * L + 0.0075 * L * Math.abs(Math.sin(lay * PI)); return len(Math.max(Math.abs(rr0 - 0.33 * L) - out * 0.6, 0), Math.max(Math.abs(yy) - 0.062 * L, 0)) - out * 0.55; }, [[-0.42 * L, Y + 0.02 * L, -0.44 * L], [0.42 * L, Y + 0.38 * L, 0.42 * L]], wc, { gloss: 0.4 });
    stamp(b, w.mesh(cell(0.0085)));
  }
  if (hat) {
    // Nón lá: a cone of palm leaves on thin rings, with a silk band.
    const top = [[0.003, 0.33], [0.13, 0.245], [0.27, 0.135], [0.43, 0.0], [0.555, -0.095]].map(([p, q]) => new T.Vector2(p * L, q * L)); for (const f of [0, 1]) b.geo(new T.LatheGeometry(top.map((q) => new T.Vector2(q.x, q.y - f * 0.012)), 96), (x, y, z) => C('#f1dfb2').multiplyScalar((f ? 0.8 : 0.96) + 0.05 * Math.sin(Math.atan2(z, x) * 48) + (Math.abs(Math.sin(y * 62 / L)) > 0.97 ? -0.1 : 0)), { p: [0, Y + 0.24 * L, -0.02], r: [-0.13, 0, 0], vary: 0 });
    for (const q of [-1, 1]) b.tube([[q * 0.36 * L, Y + 0.14 * L, 0.02], [q * 0.335 * L, Y - 0.14 * L, 0.09 * L], [q * 0.04 * L, Y - 0.325 * L, 0.15 * L]], 0.014 * L, hat === true ? '#d65a78' : hat, { n: 14, seg: 8 });
  }
  if (flower) b.at(0.27 * L, Y + 0.17 * L, 0.21 * L, 0.75, L, () => blossom(b, 0.088), -0.25);
}
/** A silk bow. */
function bow(b, color) { const c = new Clay(), q0 = C(color); for (const q of [-1, 1]) { c.ball([q * 0.052, 0.012, 0], [0.052, 0.034, 0.02], q0, { k: 0.01, gloss: 0.4, turn: [0, 0, q * 0.35] }); c.limb([[q * 0.012, -0.01, 0, 0.012], [q * 0.045, -0.085, 0.008, 0.017]], q0, { k: 0.008, gloss: 0.4, flat: 0.6 }); } c.ball([0, 0, 0.01], 0.019, C(color).multiplyScalar(0.85), { k: 0.004, gloss: 0.4 }); stamp(b, c.mesh(cell(0.0065))); }

// ---- Animals ----

/** Color a fur with soft borders: from a to b, k = 0 to 1. */
const blend = (o, c, k) => { o.r = mix(o.r, c.r, k); o.g = mix(o.g, c.g, k); o.b = mix(o.b, c.b, k); };

/**
 * A Vietnamese goat (dê cỏ): low and strong, with short yellow-brown hair, a dark line on the back, dark legs, horns that go
 * back, and a beard. young: a small goat with a large head, and horns that only begin. leap: the front legs are in the air.
 */
export function goat(b, { young = false, leap = 0, turn = 0, nod = 0, coat = ['#c98a4b', '#f3e0c0', '#3d2a20'], bell = true, flower = false, mood = 'happy', seed = 11 } = {}) {
  reseed(seed); const [main, pale, dark] = coat.map((q) => C(q)), c = new Clay(), y = young ? 1 : 0, g = young ? 0.8 : 1;
  b.at(0, 0, 0, 0, 1, () => {
    c.ball([0, 0.66, -0.06], [0.2 * g, 0.205 * g, 0.36 * g], main, { k: 0.1 }); if (!young) c.ball([0, 0.585, -0.07], [0.215, 0.185, 0.27], main, { k: 0.1 });
    c.ball([0, 0.7, 0.2 * g], [0.155 * g, 0.19 * g, 0.16 * g], main, { k: 0.09 }); c.ball([0, 0.7, -0.33 * g], [0.165 * g, 0.18 * g, 0.16 * g], main, { k: 0.09 });
    const N = [0, 0.99 - y * 0.05, 0.4 * g]; c.limb([[0, 0.76, 0.22 * g, 0.135 * g], [...N, 0.105 * g]], main, { k: 0.08 });
    // The legs: a knee in front, and a hock behind.
    for (const q of [-1, 1]) {
      const f = 0.2 * g, r = -0.33 * g, x = q * 0.105 * g;
      const F = leap ? [[x, 0.58, f, 0.078 * g], [x, 0.44, f + 0.2, 0.05], [x, 0.26 + q * 0.03, f + 0.15, 0.036]] : [[x, 0.58, f, 0.08 * g], [x, 0.33, f + 0.012, 0.05 * g], [x, 0.09, f, 0.036 * g]];
      const B = leap ? [[x, 0.62, r, 0.115 * g], [x, 0.42, r - 0.06, 0.066], [x, 0.27, r - 0.2, 0.043], [x, 0.09, r - 0.23, 0.036]] : [[x, 0.62, r, 0.115 * g], [x, 0.43, r + 0.05, 0.066 * g], [x, 0.28, r - 0.075, 0.042 * g], [x, 0.09, r - 0.045, 0.036 * g]];
      c.limb(F, main, { k: 0.04 }); c.limb(B, main, { k: 0.05 });
      for (const leg of [F, B]) { const [hx, hy, hz] = leg[leg.length - 1], down = leap && leg === F; b.glossy(0.4, () => { for (const s of [-1, 1]) b.ball(0.04 * g, '#2b201b', [hx + s * 0.017 * g, hy - (down ? 0.05 : 0.055), hz + (down ? -0.02 : 0.018)], { s: [0.62, 1.05, 1.15], seg: 18, rows: 12, vary: 0 }); }); }
    }
    c.limb([[0, 0.83, -0.45 * g, 0.045], [0, 0.95, -0.52 * g, 0.034], [0, 0.985, -0.6 * g, 0.018]], main, { k: 0.03, hair: 1.6 });
    const mark = (p, n, o) => { blend(o, dark, 0.92 * smooth(0.05, 0.018, Math.abs(p[0])) * smooth(0.3, 0.7, n[1]) * smooth(0.42 * g, 0.28 * g, p[2])); blend(o, pale, smooth(-0.35, -0.75, n[1]) * smooth(0.4, 0.5, p[1])); if (p[1] < 0.42) blend(o, dark, smooth(0.35, 0.25, p[1])); if (p[1] < 0.62 && p[2] > 0.28 * g) blend(o, pale, 0.4 * smooth(0.62, 0.55, p[1])); };
    const body = c.mesh(cell(0.012), mark); stamp(b, body);
    fur(b, body, { n: hairs(young ? 42000 : 52000), long: ([, py, pz], n) => (young ? 0.034 : 0.03) + (n[1] > 0.6 ? 0.012 : 0) + (pz > 0.3 && py < 0.85 ? 0.02 : 0) - (py < 0.35 ? 0.014 : 0), wide: 0.0068, flow: ([, py, pz]) => (py < 0.45 ? [0, -1, 0] : [0, -0.42, -1 + (pz > 0.3 ? 0.4 : 0)]), stand: 0.22, mess: 0.16 });
    b.at(N[0], N[1], N[2], turn, young ? 1.08 : 1, () => goatHead(b, { young, main, pale, dark, flower, mood }), nod);
    if (bell) { const Ny = 0.87, Nz = 0.3 * g; b.glossy(0.35, () => b.ring(0.152 * g, 0.018, RED, [0, Ny, Nz], { r: [FLAT - 0.62, 0, 0], seg: 44, vary: 0 })); b.glossy(1.72, () => { b.lathe([[0.004, 0.03], [0.02, 0.028], [0.03, 0], [0.042, -0.035], [0.036, -0.036], [0.004, -0.02]], GOLD, [0, Ny - 0.125 * g, Nz + 0.15 * g], { seg: 26, vary: 0 }); b.ball(0.012, GOLD, [0, Ny - 0.166 * g, Nz + 0.15 * g], { seg: 10, rows: 8 }); }); }
  });
}
function goatHead(b, { young, main, pale, dark, flower, mood }) {
  const c = new Clay();
  c.ball([0, 0.11, 0.04], [0.148, 0.14, 0.155], main, { k: 0.05 }); c.limb([[0, 0.085, 0.1, 0.122], [0, 0.02, 0.27, 0.078]], main, { k: 0.06 }); c.ball([0, 0.0, 0.29], [0.075, 0.062, 0.062], pale, { k: 0.04, edge: 0.03, hair: 0.5 });
  c.ball([0, 0.185, 0.03], [0.09, 0.07, 0.09], main, { k: 0.05 }); c.limb([[0, -0.03, 0.12, 0.065], [0, -0.05, 0.25, 0.04]], main, { k: 0.05 });
  for (const q of [-1, 1]) { c.limb([[q * 0.13, 0.12, 0.0, 0.03], [q * 0.22, 0.105, 0.01, 0.047], [q * 0.32, 0.055, 0.03, 0.012]], main, { k: 0.02, flat: 0.45, hair: 0.7 }); c.cut((x, y, z) => { const t = clamp((x * q - 0.15) / 0.14); return len((x - q * 0.225) * 0.45, y - 0.1 + 0.05 * t, (z - 0.045) * 1.1) - 0.026; }, '#eab09a', { k: 0.01, edge: 0.012 }); }
  // The mouth: a small smile.
  c.cut((x, y, z) => len((y + 0.032 - x * x * 5) * 1, Math.max(0, Math.abs(x) - 0.045), Math.max(0, 0.25 - z)) - 0.0065, '#7a3a30', { k: 0.006, edge: 0.004 });
  const cream = pale, m = c.mesh(cell(0.0078), (p, n, o) => {
    const [x, y, z] = p; if (o.hair < 0.1) return;
    // Two light stripes go from the eyes to the nose. The nose bridge is dark.
    const s = Math.abs(Math.abs(x) - mix(0.075, 0.045, smooth(0.1, 0.27, z))); if (z > 0.1 && y > 0.02) blend(o, cream, 0.85 * smooth(0.026, 0.012, s) * smooth(0.08, 0.13, z)); if (z > 0.08 && Math.abs(x) < 0.05 && y > 0.05) blend(o, dark, 0.55 * smooth(0.045, 0.02, Math.abs(x)) * smooth(0.27, 0.2, z)); if (y < -0.02 && z < 0.24) blend(o, cream, 0.7 * smooth(-0.02, -0.06, y)); if (z > 0.33) { blend(o, C('#8a5648'), smooth(0.335, 0.347, z) * smooth(0.05, 0.04, Math.abs(x)) * smooth(-0.005, 0.005, y)); o.hair *= 0.2; }
  });
  stamp(b, m); fur(b, m, { n: hairs(20000), long: ([, y], n) => 0.02 + (n[1] > 0.7 ? 0.016 : 0) + (y < -0.02 ? 0.01 : 0), wide: 0.006, flow: ([, , z]) => [0, 0.1 - (z < 0 ? 0.8 : 0), -1], stand: 0.2, mess: 0.18 });
  // Nose, eyes, horns, the hair between the horns, and the beard.
  for (const q of [-1, 1]) { b.ball(0.0105, '#3d221c', c.front(q * 0.026, 0.017, -0.003), { s: [1.2, 0.75, 0.5], r: [0, 0, q * 0.5], seg: 10, rows: 8, vary: 0 });
    const p = [q * 0.112, 0.125, 0.138]; if (mood === 'joy') eye(b, [q * 0.122, 0.12, 0.15], 0.042, { turn: q * 0.72, shut: true }); else eye(b, p, 0.047, { turn: q * 0.72, iris: '#6b3d17', white: false, tall: 1.15 }); }
  const horn = C('#8d7458'), end = C('#4a382c'), n = young ? 5 : 12; b.glossy(0.38, () => { for (const q of [-1, 1]) { const pts = Array.from({ length: n }, (_, k) => { const t = k / 11, a = 0.35 + t * 1.75; return [q * (0.05 + 0.085 * t), 0.2 + Math.sin(a) * 0.27 - 0.09, 0.03 - (1 - Math.cos(a)) * 0.2]; }); b.tube(pts, (t) => (young ? 0.03 : 0.04) * (1.06 - 0.9 * t ** 1.2) * (1 + (young ? 0.02 : 0.07) * Math.sin(t * 62)), (x, y, z) => horn.clone().lerp(end, clamp((0.02 - z) * 3.2)), { n: young ? 16 : 70, seg: 16, vary: 0 }); } });
  const tuft = (p, r, count, long, flow, color) => { const t = new Clay(); t.ball(p, r, color, {}); fur(b, t.mesh(cell(0.012)), { n: hairs(count), long, wide: 0.0075, flow: () => flow, stand: 0.25, mess: 0.3 }); };
  tuft([0, 0.215, 0.065], [0.052, 0.03, 0.05], 900, 0.075, [0, 0.1, 1], C(main).multiplyScalar(0.72)); tuft([0, -0.075, 0.19], [0.026, 0.024, 0.038], young ? 420 : 1100, young ? 0.05 : 0.17, [0, -1, 0.12], C(main).lerp(dark, 0.45));
  if (flower) b.at(0.125, 0.225, 0.1, 0.6, 1, () => blossom(b, 0.066), -0.35);
}

/**
 * Sỏi: a small tan and cream dog, as the Shiba and the yellow village dog. Two leaves grow on the head.
 * pose: sit, stand, or run. mood: happy, or joy (closed eyes).
 */
export function puppy(b, { pose = 'stand', turn = 0, nod = 0, tilt = 0, mood = 'happy', seed = 21 } = {}) {
  reseed(seed); const tan = C('#d9a066'), rust = C('#bf7f45'), pale = C('#fff4e2'), c = new Clay(), sit = pose === 'sit', run = pose === 'run';
  const HEAD = sit ? [0, 0.66, 0.1] : [0, 0.62, 0.26];
  if (sit) {
    c.ball([0, 0.24, -0.1], [0.185, 0.2, 0.19], tan, { k: 0.08 }); c.limb([[0, 0.34, -0.02, 0.16], [0, 0.52, 0.06, 0.125]], tan, { k: 0.08 }); c.ball([0, 0.4, 0.06], [0.125, 0.15, 0.1], tan, { k: 0.07 });
    for (const q of [-1, 1]) { c.ball([q * 0.145, 0.14, -0.05], [0.085, 0.115, 0.14], tan, { k: 0.05, turn: [0, q * 0.35, 0] }); c.ball([q * 0.175, 0.045, 0.1], [0.05, 0.042, 0.085], pale, { k: 0.03, turn: [0, q * 0.3, 0], edge: 0.03 }); c.limb([[q * 0.085, 0.36, 0.1, 0.068], [q * 0.08, 0.2, 0.16, 0.048], [q * 0.08, 0.07, 0.165, 0.045]], tan, { k: 0.04 }); c.ball([q * 0.08, 0.042, 0.195], [0.05, 0.04, 0.066], pale, { k: 0.025, edge: 0.03 }); }
  } else {
    c.ball([0, 0.4, -0.08], [0.155, 0.155, 0.25], tan, { k: 0.08 }); c.ball([0, 0.41, 0.12], [0.145, 0.17, 0.14], tan, { k: 0.08 }); c.ball([0, 0.41, -0.23], [0.14, 0.15, 0.13], tan, { k: 0.08 }); c.limb([[0, 0.48, 0.14, 0.128], [0, 0.6, 0.22, 0.118]], tan, { k: 0.07 });
    for (const q of [-1, 1]) {
      const f = run ? q * 0.16 : 0, lift = run && q > 0 ? 0.09 : 0, r = run ? -q * 0.13 : 0, up = run && q < 0 ? 0.07 : 0;
      c.limb([[q * 0.085, 0.36, 0.13, 0.066], [q * 0.085, 0.21 + lift * 0.7, 0.13 + f * 0.6, 0.046], [q * 0.085, 0.07 + lift, 0.13 + f, 0.042]], tan, { k: 0.04 }); c.ball([q * 0.085, 0.04 + lift, 0.155 + f], [0.049, 0.039, 0.064], pale, { k: 0.025, edge: 0.03 });
      c.limb([[q * 0.085, 0.36, -0.24, 0.095], [q * 0.085, 0.22 + up * 0.6, -0.21 + r * 0.6, 0.058], [q * 0.085, 0.14 + up, -0.29 + r, 0.038], [q * 0.085, 0.07 + up, -0.265 + r, 0.04]], tan, { k: 0.04 }); c.ball([q * 0.085, 0.04 + up, -0.235 + r], [0.047, 0.038, 0.06], pale, { k: 0.025, edge: 0.03 });
    }
  }
  // The tail curls over the back.
  const T0 = sit ? [0.1, 0.17, -0.27] : [0, 0.5, -0.33], curl = Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = -0.5 + t * 4.6, r = 0.105 * (1 - 0.35 * t); return sit ? [T0[0] + 0.12 + r * Math.sin(a) * 0.9, T0[1] + 0.12 - r * Math.cos(a), T0[2] + 0.02, 0.05 - 0.018 * t] : [T0[0] + 0.05 * t, T0[1] + 0.1 - r * Math.cos(a), T0[2] - 0.0 - r * Math.sin(a), 0.052 - 0.018 * t]; });
  const mid = sit ? [T0[0] + 0.12, T0[1] + 0.12] : [T0[2], T0[1] + 0.1];
  c.limb(sit ? [[0.05, 0.12, -0.24, 0.05], ...curl] : [[0, 0.46, -0.28, 0.055], ...curl], (x, y, z) => { const q = sit ? len(x - mid[0], y - mid[1]) : len(z - mid[0], y - mid[1]); return tan.clone().lerp(pale, smooth(0.115, 0.07, q)); }, { k: 0.03, hair: 1.5 });
  const m = c.mesh(cell(0.0105), (p, n, o) => { const [x, y, z] = p; if (o.r > 0.93) return; blend(o, rust, 0.4 * smooth(0.5, 0.95, n[1])); if (z > -0.3) blend(o, pale, smooth(0.15, 0.6, n[2]) * smooth(0.12, 0.07, Math.abs(x)) * smooth(0.18, 0.24, y)); blend(o, pale, smooth(-0.3, -0.7, n[1]) * smooth(0.16, 0.24, y)); blend(o, pale, 0.9 * smooth(0.17, 0.09, y)); });
  stamp(b, m); fur(b, m, { n: hairs(56000), long: ([x, y, z], n) => 0.034 + (n[2] > 0.3 && y > 0.3 ? 0.014 : 0) - (y < 0.2 ? 0.014 : 0) - (y < 0.1 ? 0.009 : 0), wide: 0.0066, flow: ([, y]) => (y < 0.3 || sit ? [0, -1, -0.15] : [0, -0.45, -1]), stand: 0.3, mess: 0.2 });
  const [hx, hy, hz] = HEAD, Cy = hy - 0.08, Cz = hz - 0.03; b.glossy(0.4, () => b.ring(0.142, 0.019, RED, [0, Cy, Cz], { r: [FLAT - 0.3, 0, 0], seg: 48, vary: 0 })); b.glossy(1.75, () => b.ball(0.036, GOLD, [0, Cy - 0.075, Cz + 0.145], { seg: 24, rows: 18, vary: 0 })); b.box(0.045, 0.006, 0.012, '#6b430f', [0, Cy - 0.085, Cz + 0.177], { round: 0.003, vary: 0 });
  b.at(hx, hy, hz, turn, 1.06, () => puppyHead(b, { tan, rust, pale, mood }), nod, tilt);
}
function puppyHead(b, { tan, rust, pale, mood }) {
  const c = new Clay();
  c.ball([0, 0.12, 0], [0.2, 0.175, 0.17], tan, { k: 0.05 }); for (const q of [-1, 1]) c.ball([q * 0.115, 0.065, 0.055], [0.095, 0.085, 0.095], tan, { k: 0.06, hair: 1.1 });
  c.ball([0, 0.075, 0.17], [0.078, 0.06, 0.09], pale, { k: 0.05, edge: 0.03, hair: 0.55 }); c.ball([0, 0.035, 0.14], [0.06, 0.04, 0.075], pale, { k: 0.03, edge: 0.03, hair: 0.55 });
  for (const q of [-1, 1]) { c.limb([[q * 0.112, 0.215, -0.01, 0.078], [q * 0.138, 0.32, -0.012, 0.042], [q * 0.15, 0.395, -0.008, 0.009]], tan, { k: 0.025, flat: 0.45, hair: 0.5 }); c.cut((x, y, z) => { const t = clamp((y - 0.23) / 0.13); return len((x - q * mix(0.115, 0.146, t)) / 1, z - 0.032, Math.max(0, 0.25 - y, y - 0.34)) - mix(0.038, 0.009, t); }, '#f3c2a8', { k: 0.012, edge: 0.012, hair: 0.25 }); }
  // An open mouth with a tongue.
  c.cut((x, y, z) => { const a = x / 0.058; return Math.max((len(a, (y - 0.036) / 0.036, (z - 0.2) / 0.085) - 1) * 0.034, y - 0.036 - 0.02 * a * a); }, '#7c2a28', { k: 0.006, edge: 0.004, gloss: 0.4 });
  const m = c.mesh(cell(0.0072), (p, n, o) => {
    const [x, y, z] = p, ax = Math.abs(x); if (o.hair < 0.4) return;
    // Cream on the cheeks and under the eyes. The nose bridge and the forehead are tan.
    const line = -0.01 + 0.135 * smooth(0.07, 0.17, ax); blend(o, pale, smooth(-0.012, 0.02, line - y) * smooth(-0.09, -0.02, z)); if (y > 0.2) blend(o, rust, 0.35 * smooth(0.2, 0.33, y)); const d = len((ax - 0.072) / 0.036, (y - 0.208) / 0.022); if (z > 0.05) blend(o, pale, smooth(1.15, 0.75, d));
  });
  stamp(b, m); fur(b, m, { n: hairs(34000), long: ([x, y, z]) => 0.024 + (Math.abs(x) > 0.13 && y < 0.14 ? 0.01 : 0) - (z > 0.17 ? 0.014 : 0), wide: 0.0058, flow: ([x, y, z]) => (Math.abs(x) > 0.1 && y < 0.15 ? [Math.sign(x) * 0.5, -0.75, -0.8] : y > 0.24 ? [0, 1, -0.2] : [x * 2, 0.25, -1]), stand: 0.24, mess: 0.17 });
  b.glossy(0.85, () => { b.ball(0.029, INK, [0, 0.107, 0.252], { s: [1.25, 0.86, 0.75], seg: 26, rows: 18, vary: 0 }); }); b.ball(0.033, '#f0837c', [0, 0.006, 0.19], { s: [0.95, 0.42, 1.15], r: [0.35, 0, 0], seg: 20, rows: 12, vary: 0 });
  for (const q of [-1, 1]) { if (mood === 'joy') eye(b, c.front(q * 0.088, 0.137, 0.014), 0.036, { turn: q * 0.42, shut: true }); else eye(b, c.front(q * 0.088, 0.135, 0.004), 0.034, { turn: q * 0.42, up: -0.06, iris: '#2c1710', white: false, tall: 1.12 }); }
  // Two leaves.
  b.at(0, 0.29, 0.02, 0, 1, () => { b.tube([[0, -0.02, 0], [0.004, 0.03, 0], [0, 0.06, 0]], 0.0095, '#6f9a45', { n: 6, seg: 9 }); b.glossy(0.35, () => { for (const q of [-1, 1]) for (const under of [0, 1]) b.sheet(16, 10, (t, u) => { const w = (u - 0.5) * 2, W = 0.058 * Math.sin(PI * clamp(t * 0.93 + 0.05)) ** 0.8; return [q * t * 0.155, 0.055 - under * 0.0035 + 0.07 * Math.sin(t * 2.2) - Math.abs(w) * 0.012 * (1 - t) - w * W * 0.7, w * W * 0.75]; }, (t, u) => C(under ? '#5f9440' : '#7fbb48').multiplyScalar(Math.abs(u - 0.5) < 0.07 ? 1.25 : 0.94 + 0.12 * Math.sin(t * 24 + Math.abs(u - 0.5) * 14) ** 2), { flip: under ? q < 0 : q > 0 }); }); });
}

/** A rooster with a long green tail. */
export function rooster(b, { turn = 0, crow = false, seed = 31 } = {}) {
  reseed(seed); const gold = C('#e8932c'), rust = C('#b8431f'), c = new Clay(), N = crow ? [0, 0.72, 0.2] : [0, 0.68, 0.24];
  c.ball([0, 0.4, 0], [0.17, 0.17, 0.24], rust, { k: 0.08 }); c.ball([0, 0.42, 0.13], [0.14, 0.17, 0.13], C('#2f3b34'), { k: 0.08, edge: 0.05 }); c.limb([[0, 0.46, 0.12, 0.13], [...N, 0.068]], gold, { k: 0.07, edge: 0.05, hair: 1.5 }); c.ball([N[0], N[1] + 0.035, N[2] + 0.015], [0.072, 0.075, 0.08], gold, { k: 0.03, hair: 0.8 });
  for (const q of [-1, 1]) c.limb([[q * 0.075, 0.33, -0.01, 0.075], [q * 0.075, 0.2, 0.01, 0.04]], C('#3a2a22'), { k: 0.04, edge: 0.03 });
  const m = c.mesh(cell(0.0095)); stamp(b, m); fur(b, m, { n: hairs(12000), long: ([, y]) => 0.05 + (y > 0.5 ? 0.03 : 0), wide: 0.017, flow: ([, y, z]) => [0, y > 0.45 ? -1 : -0.35, z > 0.1 ? -0.4 : -1], stand: 0.12, mess: 0.12, tip: 1.2 });
  b.glossy(0.3, () => {
    for (const q of [-1, 1]) for (let k = 0; k < 9; k++) b.sheet(6, 3, (t, u) => [q * (0.165 - 0.02 * t + 0.008 * Math.sin(u * PI)), 0.46 - k * 0.012 - t * 0.05 - (u - 0.5) * 0.06 * Math.sin(PI * clamp(0.2 + t * 0.75)), 0.1 - k * 0.022 - t * 0.2], (t) => (k % 3 ? rust.clone().multiplyScalar(1 - 0.3 * t) : C('#26443c')), { flip: q < 0 });
    // The tail: long feathers that go up, bend back, and hang down. Seen from the side, they make a fan.
    for (let k = 0; k < 18; k++) {
      const u = (k >> 1) / 8, q = k % 2 ? 1 : -1, L = mix(0.74, 0.34, u), first = mix(1.5, 0.35, u), bend = mix(2.5, 1.0, u), side = q * (0.012 + 0.02 * u), n = 16, pts = [[0, 0, first]]; let y = 0, z = 0;
      for (let i = 1; i <= n; i++) { const a = first - bend * (i / n) ** 1.15; y += (Math.sin(a) * L) / n; z -= (Math.cos(a) * L) / n; pts.push([y, z, a]); }
      const col = C(['#1c5f50', '#24457a', '#1f6d46'][k % 3]), P = (t, v) => { const [Y, Z, a] = pts[Math.round(t * n)], w = (v - 0.5) * 0.085 * Math.sin(PI * clamp(0.12 + t * 0.8)) ** 0.7; return [side + q * (0.13 * t * (0.4 + u)) + q * 0.012 * Math.cos((v - 0.5) * PI), 0.47 - 0.07 * u + Y + Math.cos(a) * w, -0.17 + Z + Math.sin(a) * w]; };
      for (const f of [0, 1]) b.sheet(n, 4, (t, v) => { const e = P(t, v); return [e[0] - f * q * 0.003, e[1], e[2]]; }, (t, v) => col.clone().multiplyScalar(0.75 + 0.6 * t - 0.5 * Math.abs(v - 0.5)), { flip: (q > 0) === !!f });
    }
  });
  b.at(N[0], N[1] + 0.035, N[2] + 0.015, turn, 1, () => {
    const k = new Clay(), red = C('#e02a22'); for (let i = 0; i < 5; i++) k.ball([0, 0.085 + 0.022 * Math.sin(i * 0.9), 0.075 - i * 0.033], [0.014, 0.036, 0.022], red, { k: 0.014, gloss: 0.25 }); for (const q of [-1, 1]) { k.ball([q * 0.024, -0.065, 0.07], [0.017, 0.036, 0.018], red, { k: 0.01, gloss: 0.25 }); k.ball([q * 0.066, 0.0, 0.03], [0.012, 0.026, 0.026], red, { k: 0.01, gloss: 0.2 }); } stamp(b, k.mesh(cell(0.0065)));
    b.glossy(0.4, () => { b.cone(0.024, 0.075, '#f2b233', [0, 0.004, 0.115], { r: [FLAT + 0.12, 0, 0], seg: 16, s: [1, 1, 0.8] }); if (crow) b.cone(0.017, 0.055, '#d9952a', [0, -0.026, 0.1], { r: [FLAT + 0.6, 0, 0], seg: 14 }); }); for (const q of [-1, 1]) eye(b, [q * 0.062, 0.028, 0.045], 0.0165, { turn: q * 1.1, white: false, iris: '#8a3a12', tall: 1 });
  }, crow ? -0.5 : 0);
  for (const q of [-1, 1]) { b.cyl(0.013, 0.013, 0.17, '#eeb03a', [q * 0.075, 0.1, 0.012], { seg: 10 }); for (const a of [-0.5, 0, 0.5, PI]) b.tube([[q * 0.075, 0.02, 0.012], [q * 0.075 + Math.sin(a) * 0.045, 0.02, 0.012 + Math.cos(a) * (a > 3 ? 0.035 : 0.055)], [q * 0.075 + Math.sin(a) * 0.075, 0.008, 0.012 + Math.cos(a) * (a > 3 ? 0.055 : 0.09)]], 0.011, '#eeb03a', { n: 6, seg: 8 }); }
}

/** A buffalo: large and dark, with wide horns. */
export function buffalo(b, { turn = 0, seed = 41 } = {}) {
  reseed(seed); const grey = C('#5b5a5e'), light = C('#8b8684'), c = new Clay();
  c.ball([0, 1.05, -0.1], [0.44, 0.46, 0.8], grey, { k: 0.2 }); c.ball([0, 1.2, 0.45], [0.33, 0.4, 0.36], grey, { k: 0.2 }); c.ball([0, 1.16, -0.7], [0.36, 0.38, 0.32], grey, { k: 0.2 }); c.limb([[0, 1.22, 0.55, 0.3], [0, 1.28, 0.98, 0.21]], grey, { k: 0.15 });
  for (const q of [-1, 1]) { c.limb([[q * 0.24, 0.95, 0.42, 0.19], [q * 0.24, 0.5, 0.45, 0.115], [q * 0.24, 0.12, 0.42, 0.105]], grey, { k: 0.1 }); c.limb([[q * 0.25, 1.0, -0.72, 0.25], [q * 0.25, 0.58, -0.66, 0.14], [q * 0.25, 0.4, -0.8, 0.1], [q * 0.25, 0.12, -0.76, 0.105]], grey, { k: 0.1 }); b.glossy(0.35, () => { for (const z of [0.43, -0.75]) b.cyl(0.115, 0.13, 0.12, '#2c2a2b', [q * 0.24, 0.06, z], { seg: 24 }); }); }
  c.limb([[0, 1.35, -1.0, 0.05], [0.03, 1.0, -1.12, 0.035], [0.06, 0.62, -1.08, 0.03]], grey, { k: 0.05 });
  const m = c.mesh(cell(0.026), (p, n, o) => { blend(o, light, 0.4 * smooth(-0.2, -0.8, n[1])); if (p[1] < 0.45) blend(o, light, 0.45 * smooth(0.45, 0.2, p[1])); }); stamp(b, m); fur(b, m, { n: hairs(26000), long: 0.045, wide: 0.011, flow: () => [0, -0.6, -1], stand: 0.12, mess: 0.15 }); 
  b.at(0, 1.3, 1.02, turn, 1, () => {
    const h = new Clay(); h.ball([0, 0.05, 0.05], [0.225, 0.22, 0.24], grey, { k: 0.08 }); h.limb([[0, 0.0, 0.15, 0.185], [0, -0.13, 0.46, 0.135]], grey, { k: 0.08 }); h.ball([0, -0.14, 0.52], [0.145, 0.115, 0.1], light, { k: 0.06, edge: 0.05, hair: 0.1, gloss: 0.35 }); for (const q of [-1, 1]) { h.limb([[q * 0.2, 0.06, -0.02, 0.05], [q * 0.35, 0.02, 0.0, 0.09], [q * 0.48, -0.06, 0.03, 0.02]], grey, { k: 0.04, flat: 0.45 }); h.cutBall([q * 0.055, -0.11, 0.625], [0.026, 0.018, 0.03], '#2a2424', { k: 0.012 }); } h.cut((x, y, z) => len(y + 0.2 - x * x * 1.6, Math.max(0, Math.abs(x) - 0.1), Math.max(0, 0.42 - z)) - 0.011, '#3a2a2a', { k: 0.01 });
    const s = h.mesh(cell(0.016)); stamp(b, s); fur(b, s, { n: hairs(9000), long: 0.035, wide: 0.009, flow: () => [0, 0, -1], stand: 0.15, mess: 0.2 });
    for (const q of [-1, 1]) { eye(b, h.front(q * 0.15, 0.06, -0.012), 0.047, { turn: q * 0.75, white: false, iris: '#3a2016', lid: '#4b4a4e' }); b.glossy(0.35, () => b.tube([[q * 0.13, 0.2, 0.0], [q * 0.36, 0.27, -0.08], [q * 0.55, 0.36, -0.24], [q * 0.56, 0.44, -0.46], [q * 0.44, 0.48, -0.6]], (t) => 0.082 * (1.06 - t ** 1.3) * (1 + 0.05 * Math.sin(t * 60)), (x, y, z) => C('#a89c86').lerp(C('#4c453e'), clamp(-z * 1.7)), { n: 60, seg: 18, vary: 0 })); }
  });
}

/** Ông Địa of the lion dance: a dancer with a large round mask that smiles, a round belly, and a fan. */
export function ongDia(b, { hands = [[-0.62, 1.55, 0.2], [0.55, 0.95, 0.25]], feet = null, turn = 0, seed = 51 } = {}) {
  person(b, { who: 'elder', seed, feet, hands, turn, cloth: { top: '#f0a52a', low: '#c42a20', trim: '#c42a20', kind: 'baba', print: true }, mask: (q, Y) => {
    const c = new Clay(), skin = C('#f9bfa6'), rose = C('#f0806c'), O = [0, Y + 0.02, 0.02], P = (x, y, z) => [O[0] + x, O[1] + y, O[2] + z];
    c.ball(O, [0.4, 0.385, 0.37], skin, { k: 0.05, gloss: 0.6 }); for (const s of [-1, 1]) { c.ball(P(s * 0.2, -0.08, 0.2), [0.155, 0.135, 0.14], skin, { k: 0.09, gloss: 0.6 }); c.ball(P(s * 0.41, -0.05, -0.02), [0.05, 0.15, 0.09], skin, { k: 0.04, gloss: 0.6 }); } c.ball(P(0, -0.05, 0.36), [0.06, 0.05, 0.05], skin, { k: 0.04, gloss: 0.6 }); c.ball(P(0, -0.3, 0.16), [0.17, 0.1, 0.15], skin, { k: 0.08, gloss: 0.6 });
    const my = O[1] - 0.15, mw = 0.17, mh = 0.12; c.cut((x, y, z) => { const a = Math.min(1.4, Math.abs(x / mw)); return Math.max((y - my - 0.05 * a * a) * 0.9, (my - mh + (mh + 0.05) * a * a - y) * 0.6, 0.2 - z); }, '#8a2a26', { k: 0.008, edge: 0.005, gloss: 0.4 });
    const m = c.mesh(cell(0.0095), (p, n, o) => { for (const s of [-1, 1]) { const d = len((p[0] - s * 0.235) / 0.1, (p[1] - O[1] + 0.075) / 0.085); if (p[2] > 0.05 && o.b > 0.3) blend(o, rose, 0.85 * smooth(1.05, 0.5, d)); } }); stamp(q, m);
    q.ball(0.09, '#ef7f75', [0, my - 0.105, 0.29], { s: [1, 0.42, 0.7], seg: 22, rows: 14, vary: 0 }); q.tube([-0.75, -0.4, 0, 0.4, 0.75].map((a) => [a * mw, my + 0.05 * a * a - 0.006, 0.345 - 0.035 * a * a]), (t) => 0.02 * Math.sin(PI * clamp(0.12 + t * 0.76)) ** 0.5, '#fffdf6', { n: 18, seg: 10, vary: 0 });
    for (const s of [-1, 1]) { q.tube([-1, -0.5, 0, 0.5, 1].map((t) => c.front(s * 0.15 + t * 0.075, O[1] + 0.055 + 0.05 * (1 - t * t), 0.004)), (t) => 0.02 * Math.sin(PI * clamp(0.15 + t * 0.7)), INK, { n: 16, seg: 10, vary: 0 }); q.tube([-1, 0, 1].map((t) => c.front(s * 0.16 + t * 0.08, O[1] + 0.19 + 0.025 * (1 - t * t), 0.004)), (t) => 0.022 * Math.sin(PI * clamp(0.12 + t * 0.76)), INK, { n: 14, seg: 10, vary: 0 }); }
    q.glossy(0.5, () => { q.ball(0.13, '#241915', P(0, 0.375, -0.04), { s: [1, 0.55, 1], seg: 26, rows: 16, vary: 0 }); q.ball(0.075, '#241915', P(0, 0.475, -0.04), { seg: 24, rows: 16, vary: 0 }); q.ring(0.058, 0.02, RED, P(0, 0.425, -0.04), { r: [FLAT, 0, 0], seg: 26, vary: 0 }); });
  } });
  // The fan of palm leaf is in the hand that is up.
  const h = hands[0]; b.at(h[0], h[1] + 0.02, h[2] + 0.02, 0.15, 1, () => { b.tube([[0, -0.1, 0], [0, 0.12, 0]], 0.016, '#8a5a34', { n: 4, seg: 10 }); const n = 34; for (const f of [0, 1]) b.sheet(n * 2, 6, (t, u) => { const a = 0.42 + t * (PI - 0.84), r = 0.07 + u * 0.36; return [Math.cos(a) * r, 0.06 + Math.sin(a) * r * 1.05, 0.008 * (Math.round(t * n * 2) % 2 ? 1 : -1) * u + (f ? -0.003 : 0.003)]; }, (t, u) => (u > 0.93 ? C(RED) : C('#ecd59a').multiplyScalar(Math.round(t * n * 2) % 2 ? 1 : 0.86)), { flip: !!f }); }, 0, 0.3);
}

/** A checked scarf of the South (khăn rằn) around the neck of an elder. y: the height of the neck. */
export function scarf(b, y, k = 1.25, color = '#26211f') {
  const c = new Clay(), a0 = C(color), a1 = C('#f6efe2'), check = (u, v) => a1.clone().lerp(a0, 0.5 * (Math.sin(u) > 0 ? 1 : 0) + 0.5 * (Math.sin(v) > 0 ? 1 : 0));
  c.part((x, yy, z) => { const r = len(x, z - 0.01), Y = yy - y - 0.02 + 0.09 * clamp(z / 0.15), a = Math.atan2(x, z); return len(r - 0.135 * k, Y * 0.8) - 0.036 * k - 0.004 * Math.sin(a * 11 + Y * 40); }, [[-0.26 * k, y - 0.2, -0.26 * k], [0.26 * k, y + 0.12, 0.26 * k]], (x, yy, z) => check(Math.atan2(x, z) * 17, yy * 130), { gloss: 0.05 });
  for (const [q, l] of [[-1, 0.52], [1, 0.42]]) c.part((x, yy, z) => { const t = clamp((y - 0.08 - yy) / l), X = x - q * (0.075 + 0.03 * t) * k, Z = z - (0.185 - 0.0 * t + 0.02 * Math.sin(t * 5)) * k; return Math.max(Math.abs(X) - (0.055 + 0.012 * t) * k, Math.abs(Z + 0.01 * Math.sin(X * 60)) - 0.012, yy - y + 0.08, y - 0.08 - l - yy); }, [[q * 0.09 * k - 0.12, y - 0.1 - l, 0.12 * k], [q * 0.09 * k + 0.12, y - 0.06, 0.26 * k]], (x, yy) => check(x * 130, yy * 130), { k: 0.02 });
  stamp(b, c.mesh(cell(0.0088)));
}

// ---- The lion dance ----

/** A line of long fur. pts: [x, y, z, radius]. */
function trim(b, pts, color, { n = 2600, long = 0.12, wide = 0.012, flow = () => [0, -1, 0.2], stand = 0.4, mess = 0.35, step = 0.016 } = {}) { const c = new Clay(); c.limb(pts, C(color), {}); /* A cell must be smaller than the thin parts. If not, there is no surface. */ const m = c.mesh(Math.min(cell(step), 0.7 * Math.min(...pts.map((p) => p[3])))); stamp(b, m); fur(b, m, { n: hairs(n), long, wide, flow, stand, mess, root: 0.78, tip: 1.12 }); }
/** A round ball of fur. */
const pompom = (b, p, r, color, n = 1500) => trim(b, [[...p, r * 0.62], [p[0], p[1] + 0.001, p[2], r * 0.62]], color, { n, long: r * 0.48, wide: r * 0.1, stand: 1, mess: 0.25, step: r * 0.16, flow: () => [0, 1, 0] });

/**
 * The lion (lân) with two dancers. The head has painted lacquer, gold, large eyes, and fur. The cloth of the body has gold scales.
 * up: how high the first dancer holds the head. bend: how much the body goes to a side. It looks to +z.
 */
export function lion(b, { up = 0, turn = 0, nod = 0, bend = 0.2, step = 0.2, lift = 0, fur1 = '#fff6e4', fur2 = '#ffc22e', main = RED, seed = 61 } = {}) {
  reseed(seed); const red = C(main), gold = C(GOLD), green = C('#13806a'), white = C('#fff7e8'), Hy = 1.92 + up, Hz = 0.72;
  const spine = (t) => [bend * Math.sin(t * PI * 1.15) * 1.2, mix(1.98 + up * 0.75, 1.62, smooth(0, 0.5, t)) - 0.12 * smooth(0.55, 1, t) + 0.05 * Math.sin(t * 9), 0.32 - t * 2.75];
  const wide = (t) => 0.5 + 0.1 * Math.sin(PI * clamp(t * 1.05)) - 0.12 * smooth(0.82, 1, t), hang = (t) => 0.62 + 0.05 * Math.sin(t * 26);
  // A point on the cloth. q: -1 to 1 from one hem to the other one.
  const cloth = (t, q) => { const [cx, cy, cz] = spine(t), w = wide(t), a = q * 2.35, side = clamp((Math.abs(a) - 1.25) / 1.1), wave = 0.045 * side * Math.sin(t * 44 + Math.sign(q) * 0.8); const aa = Math.min(Math.abs(a), 1.25) * Math.sign(q); return [cx + Math.sin(aa) * w * 1.04 + Math.sign(q) * (side * 0.07 + wave), cy - (1 - Math.cos(aa)) * w * 0.82 - side * hang(t) * 0.95, cz + 0.015 * Math.sin(t * 60)]; };
  const NA = Math.round(210 * fine), NB = Math.round(120 * fine);
  const scale = (t, q) => { const u = t * 20, row = Math.floor(u), v = q * 13 + (row % 2) * 0.5; let best = 0; for (const dr of [0, 1]) { const r = row + dr, vv = q * 13 + ((r % 2 + 2) % 2) * 0.5, dx = vv - Math.round(vv), dy = u - r + 0.15, d = len(dx * 1.0, dy * 0.62); if (dr === 0 || d < 0.52) best = d; } return [best, row, v]; };
  b.glossy(0.62, () => b.sheet(NA, NB, (t, q) => cloth(t, q * 2 - 1), (t, q) => { const s = q * 2 - 1; const [d] = scale(t, s); const inner = red.clone().lerp(C('#ff6a2a'), 0.55 * smooth(0.42, 0.08, d)); return inner.lerp(gold, smooth(0.4, 0.47, d) * 0.95); }, { flip: true }));
  b.sheet(Math.round(NA / 2), Math.round(NB / 2), (t, q) => { const p = cloth(t, (q * 2 - 1) * 0.995); return [p[0] * 0.985 + spine(t)[0] * 0.015, p[1] - 0.012, p[2]]; }, () => C('#7d1714'), { flip: false });
  // Bands of fur over the cloth, at the hems, and a line of gold on the back.
  const band = (t, color, long = 0.13) => trim(b, Array.from({ length: 25 }, (_, i) => { const q = -0.97 + (i / 24) * 1.94, p = cloth(t, q), c = spine(t); const o = V(p[0] - c[0], p[1] - c[1] + 0.3, 0).normalize(); return [p[0] + o.x * 0.02, p[1] + o.y * 0.02, p[2], 0.03]; }), color, { n: 5200, long, flow: ([, y]) => [0, y > 1.5 ? -0.35 : -1, -1], stand: 0.3 });
  [0.1, 0.36, 0.62, 0.87].forEach((t, i) => { band(t, i % 2 ? fur2 : fur1); if (fine > 0.6) band(t + 0.035, i % 2 ? fur1 : fur2, 0.09); });
  for (const s of [-1, 1]) trim(b, Array.from({ length: 34 }, (_, i) => [...cloth(i / 33, s * 0.985), 0.03]), fur1, { n: 9000, long: 0.17, flow: () => [0, -1, 0], stand: 0.18, mess: 0.2 });
  for (let i = 0; i < 15; i++) { const p = cloth(0.05 + i * 0.0635, 0); b.glossy(0.4, () => b.cone(0.062, 0.17, i % 2 ? green : gold, [p[0], p[1] + 0.07, p[2]], { seg: 18, s: [0.55, 1, 1], r: [-0.45, 0, 0], vary: 0 })); }
  // The tail.
  const e = spine(1); trim(b, [[e[0], e[1] - 0.1, e[2] + 0.05, 0.11], [e[0], e[1] + 0.12, e[2] - 0.22, 0.1], [e[0] + 0.05, e[1] + 0.42, e[2] - 0.28, 0.09]], main, { n: 5200, long: 0.09, flow: () => [0, 1, -0.3] }); pompom(b, [e[0] + 0.07, e[1] + 0.62, e[2] - 0.27], 0.24, fur1, 4200);
  // The dancers: we see their legs, with rings of fur, and their shoes.
  const leg = (hip, foot, bendZ) => { const c = new Clay(), k = [mix(hip[0], foot[0], 0.5) + Math.sign(foot[0] - hip[0] || 1) * 0.03, mix(hip[1], foot[1], 0.5), mix(hip[2], foot[2], 0.5) + bendZ]; c.limb([[...hip, 0.17], [...k, 0.145], [foot[0], foot[1] + 0.13, foot[2], 0.1]], (x, y) => (Math.sin((y - foot[1]) * 24) > 0 ? white : red), { k: 0.05, edge: 0.03 }); const m = c.mesh(cell(0.02), (p, n, o) => { o.hair = Math.sin((p[1] - foot[1]) * 24) > -0.1 ? 1 : 0; }); stamp(b, m); fur(b, m, { n: hairs(6500), long: 0.085, wide: 0.0115, flow: () => [0, -1, 0], stand: 0.3, mess: 0.25 }); const s = new Clay(); s.ball([foot[0], foot[1] + 0.07, foot[2] + 0.06], [0.095, 0.075, 0.16], (x, y) => (y < foot[1] + 0.03 ? white : C('#e0a21e')), { gloss: 0.4 }); stamp(b, s.mesh(cell(0.016))); };
  // lift: the first dancer stands on the legs of the second one.
  leg([-0.13, 1.05 + lift, 0.3], [-0.24, (step > 0.25 ? 0.2 : 0) + lift, 0.32 + step], 0.16); leg([0.13, 1.05 + lift, 0.3], [0.24, lift * 0.8, 0.32 - step], 0.12); const m2 = spine(0.78); leg([m2[0] - 0.13, 0.95, -1.75], [m2[0] - 0.25, 0, -1.72 - step], 0.16); leg([m2[0] + 0.13, 0.95, -1.75], [m2[0] + 0.25, 0, -1.72 + step], 0.14);
  // The arms of the first dancer hold the head.
  b.at(0, Hy, Hz, turn, 1, () => lionHead(b, { red, gold, green, white, fur1, fur2, main }), nod);
}
function lionHead(b, { red, gold, green, white, fur1, fur2, main }) {
  const c = new Clay(), S = 0.55;
  c.ball([0, 0.1, 0], [0.62, 0.5, 0.52], red, { k: 0.1, gloss: S }); c.ball([0, 0.42, 0.16], [0.4, 0.25, 0.32], red, { k: 0.12, gloss: S });
  for (const q of [-1, 1]) { c.ball([q * 0.42, -0.07, 0.27], [0.21, 0.2, 0.21], red, { k: 0.07, gloss: S }); c.limb([[q * 0.1, 0.4, 0.53, 0.07], [q * 0.29, 0.5, 0.45, 0.08], [q * 0.53, 0.38, 0.26, 0.05]], gold, { k: 0.04, gloss: S, edge: 0.012 }); }
  c.ball([0, 0.0, 0.6], [0.19, 0.135, 0.13], green, { k: 0.05, gloss: S, edge: 0.012 }); for (const q of [-1, 1]) { c.ball([q * 0.125, -0.02, 0.63], [0.085, 0.075, 0.08], green, { k: 0.04, gloss: S, edge: 0.012 }); c.cutBall([q * 0.115, -0.045, 0.715], [0.034, 0.026, 0.04], '#0a3a30', { k: 0.015, edge: 0.01 }); }
  const lip = (y, z, w, r, dy, color) => c.limb(Array.from({ length: 13 }, (_, i) => { const a = -1.3 + (i * 2.6) / 12; return [Math.sin(a) * w, y + dy * (1 - Math.cos(a)), z * Math.cos(a) + 0.06, r]; }), color, { k: 0.03, gloss: S, edge: 0.01 });
  lip(-0.2, 0.6, 0.53, 0.068, 0.1, gold);
  c.cut((x, y, z) => { const a = len(x / 0.47, (z - 0.02) / 0.68); return Math.max((a - 1) * 0.45, Math.abs(y + 0.4) - 0.145, -z - 0.05); }, '#8f1d1a', { k: 0.03, edge: 0.012, gloss: 0.3 });
  c.ball([0, -0.585, 0.16], [0.43, 0.095, 0.42], red, { k: 0.05, gloss: S }); lip(-0.53, 0.52, 0.45, 0.06, 0.05, gold);
  const m = c.mesh(cell(0.0145), (p, n, o) => {
    const [x, y, z] = p, ax = Math.abs(x); if (o.g > 0.2 || o.r < 0.3) return;
    // Painted rings on the cheeks, and gold flames on the forehead and at the temples.
    const d = len(ax - 0.45, y + 0.05); if (z > 0.1 && d < 0.2) { blend(o, white, smooth(0.185, 0.175, d)); blend(o, green, smooth(0.145, 0.135, d)); blend(o, gold, smooth(0.095, 0.085, d)); blend(o, red, smooth(0.05, 0.042, d)); }
    if (y > 0.42 && z > -0.1) { const a = Math.atan2(x, 0.95 - y + 0.2), w = Math.abs(Math.sin(a * 6.5)); blend(o, gold, smooth(0.8, 0.9, w) * smooth(0.44, 0.5, y)); }
    if (z < 0.24 && ax > 0.4 && y < 0.36) blend(o, gold, smooth(0.72, 0.85, Math.sin(z * 26 + y * 13)));
  });
  stamp(b, m);
  // Teeth and tongue.
  b.glossy(0.6, () => { for (let i = 0; i < 9; i++) { const a = -0.92 + i * 0.23; b.box(0.095, 0.1, 0.05, '#fffdf4', [Math.sin(a) * 0.5, -0.285, 0.555 * Math.cos(a) + 0.055], { r: [0, a, 0], round: 0.022, seg: 4, vary: 0 }); } b.ball(0.24, '#f0726c', [0, -0.55, 0.36], { s: [1, 0.3, 1.15], seg: 34, rows: 22, vary: 0 }); });
  // The eyes, with lids of fur.
  for (const q of [-1, 1]) { eye(b, [q * 0.255, 0.215, 0.475], 0.165, { turn: q * 0.3, iris: '#2a1a12', tall: 1.12, look: [-q * 0.12, 0] }); const arc = (R, k0, k1, r, dy = 0) => Array.from({ length: 11 }, (_, i) => { const a = mix(k0, k1, i / 10); return [q * 0.255 + Math.cos(a) * R, 0.215 + dy + Math.sin(a) * R * 1.12, 0.5 - 0.16 * Math.cos(a) * q + 0.02 * Math.sin(a), r]; }); trim(b, arc(0.2, 0.1, PI - 0.1, 0.028, 0.02), fur1, { n: 3400, long: 0.08, flow: ([x, y]) => [x - q * 0.255, y - 0.215 + 0.05, 0.05], stand: 0.35, mess: 0.25 }); trim(b, arc(0.186, PI + 0.1, 2 * PI - 0.1, 0.015), fur2, { n: 1500, long: 0.05, flow: ([x, y]) => [x - q * 0.255, y - 0.215, 0], stand: 0.35 }); }
  // Fur at the lips, the beard, and the mane.
  const row = (y, z, w, dy, a0) => Array.from({ length: 15 }, (_, i) => { const a = -a0 + (i * 2 * a0) / 14; return [Math.sin(a) * w, y + dy * (1 - Math.cos(a)), z * Math.cos(a) + 0.06, 0.032]; });
  trim(b, row(-0.125, 0.615, 0.55, 0.1, 1.2), fur1, { n: 5200, long: 0.115, flow: ([x]) => [x * 1.4, 0.35, 0.5], stand: 0.4 }); trim(b, row(-0.61, 0.53, 0.45, 0.05, 1.4), fur1, { n: 9000, long: ([x]) => 0.36 - 0.16 * Math.abs(x) / 0.45, wide: 0.0125, flow: () => [0, -1, 0.12], stand: 0.12, mess: 0.13 });
  const mane = (R, z, r, a0) => Array.from({ length: 21 }, (_, i) => { const a = -a0 + (i * 2 * a0) / 20; return [Math.sin(a) * R * 1.08, Math.cos(a) * R * 0.9 + 0.08, z, r]; });
  trim(b, mane(0.61, -0.08, 0.05, 2.2), fur1, { n: 13000, long: 0.23, wide: 0.0135, flow: ([x, y]) => [x, y - 0.08, -0.45], stand: 0.3, mess: 0.24 }); trim(b, mane(0.58, -0.26, 0.05, 2.2), fur2, { n: 11000, long: 0.27, wide: 0.0135, flow: ([x, y]) => [x, y - 0.08, -0.6], stand: 0.3, mess: 0.24 });
  // The ears.
  for (const q of [-1, 1]) b.at(q * 0.6, 0.4, 0.05, q * 0.45, 1, () => { const e = new Clay(); e.limb([[0, 0, 0, 0.09], [q * 0.12, 0.09, 0.0, 0.13], [q * 0.29, 0.2, 0.0, 0.03]], red, { k: 0.03, flat: 0.45, gloss: S }); e.cut((x, y, z) => len((x - q * 0.12) * 0.8 - (y - 0.09) * 0.3 * q, (y - 0.09) * 1.1, z - 0.085) - 0.075, GOLD, { k: 0.02, edge: 0.012, gloss: S }); stamp(b, e.mesh(cell(0.0125))); trim(b, [[q * 0.02, 0.1, 0, 0.018], [q * 0.13, 0.23, 0, 0.018], [q * 0.29, 0.235, 0, 0.018], [q * 0.24, 0.1, 0, 0.018], [q * 0.08, -0.06, 0, 0.018]], fur2, { n: 2600, long: 0.08, flow: ([x, y]) => [x - q * 0.13, y - 0.09, 0], stand: 0.3 }); });
  // The horn, the mirror, and balls of fur on springs.
  b.glossy(0.6, () => { b.tube([[0, 0.6, 0.12], [0, 0.8, 0.1], [0, 0.98, -0.02]], (t) => 0.105 * (1.12 - t ** 1.1) * (1 + 0.06 * Math.sin(t * 40)), (x, y) => C('#13806a').lerp(C(GOLD), smooth(0.8, 1.0, y)), { n: 44, seg: 24, vary: 0 }); }); trim(b, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * PI; return [Math.sin(a) * 0.115, 0.625, 0.12 + Math.cos(a) * 0.115, 0.02]; }), fur1, { n: 2600, long: 0.085, flow: ([x, , z]) => [x, 0.05, z - 0.12], stand: 0.4 });
  b.glossy(1.94, () => b.ball(0.075, '#e8f4fa', [0, 0.5, 0.47], { s: [1, 1, 0.35], r: [-0.55, 0, 0], seg: 30, rows: 20, vary: 0 })); b.glossy(1.7, () => b.ring(0.083, 0.02, GOLD, [0, 0.5, 0.475], { r: [-0.55, 0, 0], seg: 34, vary: 0 }));
  for (const q of [-1, 1]) for (const [x, y, z, col] of [[0.2, 0.82, 0.22, '#ff5a86'], [0.38, 0.72, 0.18, '#27a98c']]) { const P = (t) => [q * mix(x * 0.8, x, t), mix(0.56, y, t), z]; b.glossy(1.6, () => b.tube(Array.from({ length: 40 }, (_, i) => { const t = i / 39, p = P(t); return [p[0] + 0.016 * Math.cos(t * 38), p[1], p[2] + 0.016 * Math.sin(t * 38)]; }), 0.005, GOLD, { n: 110, seg: 6, vary: 0 })); pompom(b, P(1.12), 0.082, col, 1500); }
  pompom(b, [-0.63, -0.17, 0.2], 0.1, '#27a98c', 1600); pompom(b, [0.63, -0.17, 0.2], 0.1, '#27a98c', 1600);
}

// ---- The people of the village ----

const STYLES = { tails: 'braids', bun: 'buns', bob: 'bob', long: 'bob', short: 'short', tuft: 'short' };
/** The functions of people.js with the new figures and the one scale. */
export const villagers = (old) => ({
  ...old, rider: true,
  kid: (b, x, y, z, ry, { top = '#e2574a', low = '#3b4a5a', style = 'short', arms = [0.35, 0.35], front = [0, 0], walk = 0, hat = null, mood = 'smile', hair } = {}) => b.at(x, y, z, ry, scaleOf('child'), () => person(b, {
    cloth: { top, low, kind: 'baba', print: false, trim: C(top).multiplyScalar(0.75) }, hair: { style: STYLES[style], hat: hat ? '#d65a78' : null, ...(hair && { color: hair }) }, mood: mood === 'open' ? 'laugh' : 'smile', seed: 5,
    hands: [-1, 1].map((q, i) => [q * (0.17 + Math.sin(arms[i]) * 0.38), 0.88 - Math.cos(arms[i]) * 0.38, 0.05 + Math.sin(front[i]) * 0.36]), feet: [[-0.09, 0, -walk], [0.09, 0, walk]],
  })),
  grandpa: (b, x, y, z, ry) => b.at(x, y, z, ry, scaleOf('elder'), () => { person(b, { who: 'elder', cloth: { top: '#7d6a5c', low: '#4a3e36', kind: 'baba', print: false, trim: '#5d4c40' }, hair: { style: 'thin', color: '#e9e4da' }, mood: 'joy', beard: true, hands: [[-0.4, 1.12, 0.3], [0.38, 1.02, 0.26]] }); scarf(b, 1.69); }),
  buffalo: (b, x, y, z, ry) => b.at(x, y, z, ry, scaleOf('buffalo'), () => buffalo(b, { turn: 0.25 })),
  cat: (b, x, y, z, ry) => old.cat(b, x, y, z, ry, 0.66),
  hen: (b, x, y, z, ry, s, color) => old.hen(b, x, y, z, ry, s * 0.85, color),
});
