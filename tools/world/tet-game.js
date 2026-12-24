// The models of the game "Cây mai Tết" (js/games/tet.js): the tree with the places of its leaves, the leaves, the buds and
// the flowers, the hands, the water, the calendar, and the small animals that visit the tree.
//
// The tree has SPOTS places. At each place the game shows a twig with leaves, then buds, and then flowers. So the picture
// of the tree is bare, and the places are in data/world.json.

import { T, V, C, rnd, rr, pickOf, clamp, mix, smooth, reseed } from './lib.js';
import { Clay, stamp } from './clay.js';
import { blossom, puppy, rooster, goat } from './figures.js';

const PI = Math.PI, FLAT = PI / 2, len = Math.hypot;
const RED = '#d42a22', GOLD = '#f0b42c', INK = '#1d1512';
export const SPOTS = 48;

/** Turn the next shapes, so that their +y goes along n. turn: around their own line. */
const up = (b, [x, y, z], [nx, ny, nz], turn, fn) => {
  const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(nx, ny, nz).normalize()), e = new T.Euler().setFromQuaternion(q, 'YXZ');
  b.at(x, y, z, e.y, 1, () => b.at(0, 0, 0, turn, 1, fn), e.x, e.z);
};

/** A turned shape from a few points of its edge. It has many small faces, so that its paint can have a fine pattern. */
const turned = (b, pts, sx, sy, paint, rows = 90, round = 200) => { const line = new T.CatmullRomCurve3(pts.map(([x, y]) => V(x * sx, y * sy, 0)), false, 'catmullrom', 0.35).getSpacedPoints(rows); b.geo(new T.LatheGeometry(line.map((q) => new T.Vector2(Math.max(0.001, q.x), q.y)), round), paint, { vary: 0 }); };

// ---- The tree ----

/** A white glazed pot with blue flowers, leaves, and lines. */
function pot(b, r, h) {
  const blue = C('#2b5fa8'), pale = C('#7ea6d8'), white = C('#fbf7ee');
  const paint = (x, y, z) => {
    const a = Math.atan2(z, x), t = y / h, n = 7, u = (a * n) / (2 * PI) + 0.25, i = Math.round(u), dx = ((u - i) * 2 * PI * r) / n, dy = (t - 0.47) * h; let k = 0, soft = 0;
    for (const [at, w] of [[0.83, 0.017], [0.785, 0.007], [0.12, 0.017], [0.165, 0.007]]) k = Math.max(k, smooth(w, w * 0.6, Math.abs(t - at)));
    const q = len(dx, dy), e = Math.atan2(dy, dx), R = 0.075 * (0.78 + 0.26 * Math.abs(Math.cos(e * 2.5 + 0.8)));
    k = Math.max(k, smooth(0.0085, 0.0045, Math.abs(q - R)), smooth(0.016, 0.01, q)); soft = Math.max(soft, smooth(R, R * 0.75, q) * smooth(0.02, 0.03, q));
    // A branch that goes in waves from flower to flower, with leaves.
    const v = u * 2 * PI, wave = 0.05 * h * Math.sin(v) * 1.6; if (q > 0.092) { k = Math.max(k, smooth(0.0085, 0.0045, Math.abs(dy - wave))); for (const [c, s] of [[0.5, 1], [0.34, -1], [0.66, 1]]) { const w = u - Math.floor(u) - c, X = (w * 2 * PI * r) / n, Y = dy - wave - s * 0.045, l = len(X * 0.9 + Y * 0.35 * s, (Y - X * 0.35 * s) * 1.0 * 0.62); soft = Math.max(soft, smooth(0.032, 0.026, l)); k = Math.max(k, smooth(0.007, 0.0035, Math.abs(l - 0.031))); } }
    return white.clone().lerp(pale, soft * 0.85).lerp(blue, k);
  };
  b.glossy(0.78, () => turned(b, [[0.02, 0], [0.62, 0], [0.68, 0.04], [0.84, 0.3], [0.97, 0.62], [0.985, 0.84], [1.0, 0.9], [1.09, 0.93], [1.1, 0.975], [1.04, 1], [0.92, 0.98], [0.88, 0.9]], r, h, paint, 230, 760));
}

/** The shape of the two trees: for a tall and for a wide screen. mid: the middle of the crown, wide and high: its radii. */
export const TREES = {
  tall: { mid: 1.98, wide: 0.98, high: 1.16, pot: [0.5, 0.46], stem: [[0, 0, 0], [0.13, 0.3, 0.04], [-0.08, 0.72, 0], [0.06, 1.12, -0.04], [-0.02, 1.62, 0], [0.04, 2.3, 0.02]], view: [2.5, 3.5, 1.62] },
  wide: { mid: 1.6, wide: 1.72, high: 0.88, pot: [0.62, 0.42], stem: [[0, 0, 0], [0.2, 0.26, 0.04], [-0.1, 0.56, 0], [0.12, 0.86, -0.04], [-0.04, 1.2, 0], [0.06, 1.62, 0.02]], view: [4.1, 2.75, 1.24] },
};
/** The places of the twigs: evenly in the crown, as the viewer sees it. */
function spotsOf({ mid, wide, high }) {
  const list = [];
  for (let n = 0; n < SPOTS; n++) {
    let best = null, far = -1;
    for (let k = 0; k < 90; k++) {
      const x = rr(-1, 1), y = rr(-1, 1), R = len(x, y);
      // The crown is flat below, and it has no place in the middle of its lower edge, where the trunk is.
      if (R > 1 || y < -0.86 || (y < -0.5 && Math.abs(x) < 0.2)) continue;
      const p = [x * wide, mid + y * high], d = Math.min(9, ...list.map((q) => len(q.x - p[0], (q.y - p[1]) * 1.05)));
      if (d > far) { far = d; best = { x: p[0], y: p[1], R }; }
    }
    best.z = rr(-0.42, 0.5) * Math.sqrt(1 - 0.7 * best.R ** 2);
    list.push(best);
  }
  return list;
}
/** A bare mai tree in its pot. It returns its places: { x, y, z, way }. way: the direction of the last twig. */
export function gameTree(b, layout) {
  const shape = TREES[layout], [pr, ph] = shape.pot, base = ph * 0.92, places = spotsOf(shape);
  pot(b, pr, ph);
  // Earth, moss, and small stones.
  b.geo(new T.SphereGeometry(pr * 0.88, 40, 12), (x, y, z) => C('#5b4030').lerp(C('#7f9a45'), smooth(0.35, 0.7, 0.5 + 0.5 * Math.sin(x * 19 + 3 * Math.sin(z * 13)))), { p: [0, ph * 0.88, 0], s: [1, 0.2, 1], vary: 0 });
  for (let k = 0; k < 26; k++) { const a = rr(0, 6.28), q = pr * rr(0.35, 0.8); b.ball(rr(0.02, 0.045), pickOf(['#b9b2a4', '#d6cdbb', '#8f887c']), [Math.cos(a) * q, ph * 0.98, Math.sin(a) * q], { seg: 9, rows: 7, s: [1, 0.7, 1] }); }
  const stem = new T.CatmullRomCurve3(shape.stem.map(([x, y, z]) => V(x, y + base, z)));
  const nodes = Array.from({ length: 21 }, (_, i) => ({ p: stem.getPoint(i / 20), up: null, n: 0, stem: true })); nodes.forEach((q, i) => { q.up = nodes[i - 1] || null; });
  const start = 7, runs = [];
  // Each place grows from the nearest part of the tree that is lower and nearer to the trunk.
  places.forEach((q) => { q.v = V(q.x, q.y, q.z); q.far = Math.min(...nodes.slice(start).map((n) => n.p.distanceTo(q.v))); });
  for (const q of [...places].sort((a, c) => a.far - c.far)) {
    let from = null, cost = 1e9;
    nodes.forEach((n, i) => {
      if (n.stem && i < start) return;
      const d = q.v.clone().sub(n.p), l = d.length(), rise = d.y / l, out = Math.sign(q.x || 1) * d.x / l, c = l * (1.55 - 0.45 * rise - 0.3 * out) + (n.tip ? 0.12 : 0) + (l < 0.12 ? 1 : 0);
      if (c < cost) { cost = c; from = n; }
    });
    const a = from.p, d = q.v.clone().sub(a), l = d.length(), side = V(-d.y, d.x, rr(-0.5, 0.5)).normalize(), bow = rr(0.06, 0.17) * (rnd() < 0.5 ? 1 : -1);
    const line = new T.CatmullRomCurve3([a, a.clone().addScaledVector(d, 0.35).addScaledVector(side, bow * l).add(V(0, -0.05 * l, 0)), a.clone().addScaledVector(d, 0.7).addScaledVector(side, -bow * 0.55 * l), q.v]), steps = Math.max(3, Math.round(l / 0.1));
    let last = from; const run = [from];
    for (let i = 1; i <= steps; i++) { const n = { p: line.getPoint(i / steps), up: last, n: 0, tip: i === steps }; nodes.push(n); run.push(n); last = n; }
    q.way = line.getTangent(1).normalize(); runs.push(run); for (let n = last; n; n = n.up) n.n++;
  }
  const thick = (n) => 0.0105 * Math.sqrt(n.n) + 0.0035;
  const bark = (x, y, z) => { const a = Math.atan2(z, x), k = 0.5 + 0.5 * Math.sin(a * 5 + y * 31 + 2 * Math.sin(y * 17)), moss = smooth(0.62, 0.95, 0.5 + 0.5 * Math.sin(y * 9 + x * 14) * Math.cos(z * 11 + y * 5)); return C('#54423a').lerp(C('#a48f7e'), k).lerp(C('#b4bd96'), moss * 0.55); };
  b.tube(nodes.slice(0, 21).map((n) => n.p.toArray()), (t) => { const n = nodes[Math.min(20, Math.round(t * 20))]; return thick(n) * (1.6 - 0.55 * t) * (1 + 0.1 * Math.sin(t * 41) + 0.07 * Math.sin(t * 23 + 1)) + 0.1 * Math.max(0, 0.1 - t) * 6 + 0.008; }, bark, { n: 90, seg: 22, vary: 0 });
  // Roots at the foot, and knots on the trunk.
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; b.tube([[0, base + 0.12, 0], [Math.cos(a) * 0.13, base + 0.03, Math.sin(a) * 0.13], [Math.cos(a) * pr * 0.52, base - 0.045, Math.sin(a) * pr * 0.52]], (t) => 0.062 * (1 - 0.75 * t), bark, { n: 14, seg: 12, vary: 0 }); }
  for (const run of runs) b.tube(run.map((n) => n.p.toArray()), (t) => { const i = Math.min(run.length - 1, Math.round(t * (run.length - 1))); return thick(i ? run[i] : run[1]) * (1 + 0.12 * Math.sin(t * 27)); }, bark, { n: run.length * 3, seg: 10, vary: 0 });
  // Round ends, and thin bare twigs along the branches.
  const top = nodes[20]; b.ball(thick(top) * 1.05 + 0.008, bark, top.p.toArray(), { seg: 16, rows: 12, vary: 0 });
  for (const run of runs) {
    const end = run.at(-1); b.ball(thick(end) * 1.12, bark, end.p.toArray(), { seg: 10, rows: 8, vary: 0 });
    for (let i = 2; i < run.length - 1; i += 2) { if (rnd() < 0.35) continue; const p = run[i].p, d = V(rr(-1, 1), rr(-0.1, 1), rr(-0.6, 0.9)).normalize(), L = rr(0.07, 0.17), e = p.clone().addScaledVector(d, L), m = p.clone().addScaledVector(d, L * 0.5).add(V(rr(-0.02, 0.02), 0.015, 0)); b.tube([p, m, e].map((q) => q.toArray()), (t) => 0.0085 * (1.1 - 0.6 * t), bark, { n: 6, seg: 7, vary: 0 }); b.ball(0.0085, '#9aa85a', e.toArray(), { seg: 8, rows: 6, s: [1, 1.6, 1] }); }
  }
  return places.map(({ x, y, z, way }) => ({ x, y, z, way: way.toArray() }));
}

// ---- Leaves, buds, and flowers. The foot of a twig is at (0, 0, 0), and it goes up. ----

/** A mai leaf: long, with a light line in the middle and small teeth at its edge. It starts at (0, 0, 0) and goes along +y. */
function leaf(b, L, { low = '#2f7a34', high = '#86c04a', wide = 0.3, bend = 0.3, fold = 0.35 } = {}) {
  const a0 = C(low), a1 = C(high), line = C('#d3e6a0'), n = 22, m = 10;
  const at = (t, u, under) => { const w = (u - 0.5) * 2, W = L * wide * Math.sin(PI * clamp(t * 0.93 + 0.045)) ** 0.85 * (1 + 0.035 * Math.sin(t * 60)); return [w * W, L * t * (1 - 0.12 * bend * t), -bend * L * t * t + Math.abs(w) * W * fold + 0.012 * L * Math.sin(t * 22) * Math.abs(w) - under * 0.0035]; };
  b.glossy(0.42, () => b.sheet(n, m, (t, u) => at(t, u, 0), (t, u) => { const w = Math.abs(u - 0.5) * 2, rib = Math.max(smooth(0.13, 0.03, w), 0.45 * smooth(0.6, 0.95, Math.sin((t * 11 - w * 1.5) * 6.28)) * (1 - w)); return a0.clone().lerp(a1, clamp(0.35 + 0.45 * t + 0.25 * (1 - w))).lerp(line, rib * 0.6); }, { flip: true, vary: 0.05 }));
  b.sheet(n, m, (t, u) => at(t, u, 1), () => C('#9cc06a'), { vary: 0.04 });
}
const TWIG = '#8a6547';
const NEW = { low: '#b8643a', high: '#d8a452' };
/** A twig with leaves: what the child takes off. */
export function sprig(b, k) {
  const n = [6, 5, 7, 6, 5][k % 5], H = 0.2;
  b.tube([[0, -0.02, 0], [0.012, H * 0.5, 0.01], [-0.006, H, 0]], (t) => 0.0125 * (1.1 - 0.5 * t), TWIG, { n: 10, seg: 9 });
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), q = i % 2 ? 1 : -1, open = i === n - 1 ? 0.06 : mix(1.25, 0.55, t) + rr(-0.12, 0.12), a = q * open, fresh = i === n - 1 && k % 2 === 0;
    b.at(0, mix(0.03, H, t), 0.006 * i, 0, 1, () => leaf(b, mix(0.25, 0.19, t) * rr(0.92, 1.08), { wide: rr(0.25, 0.31), bend: rr(0.05, 0.42), fold: rr(0.2, 0.45), ...(fresh ? NEW : { low: pickOf(['#2c7433', '#357f35', '#2a6c3a']), high: pickOf(['#83bd48', '#93c94e', '#74b148']) }) }), rr(-0.35, 0.5), -a);
  }
}
/** One leaf that falls. */
export const oneLeaf = (b, k) => b.at(0, -0.12, 0, 0, 1, () => leaf(b, 0.25, { wide: [0.29, 0.26, 0.31][k], bend: [0.3, -0.25, 0.6][k], fold: [0.3, 0.45, 0.2][k], low: ['#2f7a34', '#3d8638', '#2a6c3a'][k], high: ['#8cc64c', '#a2d055', '#78b548'][k] }), [0.35, -0.5, 0.75][k]);
/** A bud. ripe: 0 is green and closed, 1 is yellow and near to open. */
function bud(b, r, ripe) {
  b.glossy(0.5, () => b.geo(new T.SphereGeometry(r, 28, 22), (x, y) => { const t = clamp(y / r * 0.5 + 0.5), husk = mix(0.95, 0.34, ripe) + 0.05 * Math.sin(Math.atan2(x, 0.01) * 5); return t > husk ? C('#ffcf1c').lerp(C('#fff08a'), clamp((t - husk) * 1.6)) : C(ripe > 0.5 ? '#8fb23e' : '#7fae3a').lerp(C('#c2d765'), t).lerp(C('#b98a48'), 0.35 * smooth(0.24, 0.02, t)); }, { p: [0, r * 1.05, 0], s: [mix(0.72, 0.86, ripe), mix(1.3, 1.22, ripe), mix(0.72, 0.86, ripe)], vary: 0 }));
  for (let k = 0; k < 5; k++) b.at(0, r * 0.1, 0, k * 1.2566, 1, () => b.sheet(5, 4, (t, u) => { const w = (u - 0.5) * 2; return [w * r * 0.42 * Math.sin(PI * clamp(t * 0.8 + 0.16)), t * r * 0.95, r * (0.22 + 0.62 * Math.sin(t * 1.9))]; }, (t) => C('#6f9a35').lerp(C('#a8c456'), t), { flip: true }));
}
/** A twig with buds. */
export function buds(b, k, ripe) {
  const n = [6, 7, 5][k % 3], H = 0.22;
  b.tube([[0, -0.02, 0], [0.014, H * 0.5, 0.012], [-0.008, H, 0.01]], (t) => 0.013 * (1.1 - 0.45 * t), TWIG, { n: 10, seg: 9 });
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = i * 2.39996 + k, tilt = i === n - 1 ? 0 : mix(1.15, 0.6, t), y = mix(0.05, H, t), l = mix(0.075, 0.03, t), d = [Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.abs(Math.sin(a)) + 0.05];
    b.tube([[0, y, 0], [d[0] * l * 0.6, y + d[1] * l * 0.4, d[2] * l * 0.6], [d[0] * l, y + d[1] * l, d[2] * l]], 0.0065, '#87a04a', { n: 5, seg: 7 });
    up(b, [d[0] * l, y + d[1] * l, d[2] * l], d, 0, () => bud(b, mix(0.027, 0.043, ripe) * rr(0.9, 1.12), clamp(ripe + rr(-0.12, 0.08))));
  }
}
/** A twig with open flowers. */
export function bloom(b, k) {
  const H = 0.2, set = [[[-0.115, 0.13, 0.05, 0.118], [0.105, 0.17, 0.07, 0.126], [-0.02, 0.285, 0.04, 0.12], [0.0, 0.05, 0.115, 0.1]], [[0.01, 0.16, 0.12, 0.138], [-0.15, 0.225, 0.02, 0.108], [0.14, 0.27, 0.0, 0.112], [0.115, 0.055, 0.04, 0.09]], [[-0.09, 0.225, 0.07, 0.132], [0.115, 0.235, 0.04, 0.114], [0.03, 0.09, 0.115, 0.122]], [[0.0, 0.29, 0.03, 0.11], [-0.135, 0.12, 0.05, 0.112], [0.1, 0.13, 0.09, 0.134], [-0.055, 0.21, 0.1, 0.1], [0.17, 0.265, -0.02, 0.09]]][k % 4];
  b.tube([[0, -0.02, 0], [0.014, H * 0.5, 0], [-0.008, H, 0]], (t) => 0.013 * (1.1 - 0.45 * t), TWIG, { n: 10, seg: 9 });
  for (const [x, y, z, r] of set) {
    b.tube([[0, clamp(y - 0.07, 0.02, H), 0], [x * 0.6, y - 0.03, z * 0.4], [x, y, z - 0.012]], 0.0065, '#8ba24a', { n: 6, seg: 7 });
    const d = V(x * 1.9, (y - 0.16) * 1.1 + 0.16, 0.62).normalize(); b.at(x, y, z, Math.atan2(d.x, d.z), 1, () => blossom(b, r, pickOf(['#ffd21a', '#ffca0c', '#ffdb34']), { open: rr(0.06, 0.24) }), -Math.asin(d.y), rr(0, 6));
  }
  for (const [x, y] of [[0.055, 0.37], [-0.17, 0.32], [0.2, 0.12]].slice(0, 2 + (k % 2))) { const d = [x * 1.6, 0.3, 0.1]; b.tube([[0, H, 0], [x * 0.6, y - 0.05, 0.01], [x, y, 0.02]], 0.0055, '#8ba24a', { n: 5, seg: 6 }); up(b, [x, y, 0.02], d, 0, () => bud(b, 0.03, 0.85)); }
  for (const q of [-1, 1]) b.at(q * 0.03, 0.16, -0.02, 0, 1, () => leaf(b, 0.15, { ...NEW, wide: 0.24, bend: 0.2 }), 0, -q * rr(0.9, 1.5));
}
/** One petal, and one flower that falls. */
export const petal = (b) => b.sheet(10, 10, (t, q) => { const w = (q - 0.5) * 2, W = 0.66 * Math.sin(PI * clamp(0.05 + t * 0.93)) ** 0.62; return [w * W * 0.13, (t - 0.5) * 0.15, 0.04 * t * t + 0.02 * w * w]; }, (t) => C('#f7ae0c').lerp(C('#ffd62a'), clamp(t * 1.8)), { flip: true });
export const flower = (b) => blossom(b, 0.13, '#ffd21a', { open: 0.16 });

// ---- The hand of the child ----

/** A hand with the sleeve of an áo dài. closed: the fingers hold something. */
export function hand(b, color, closed) {
  const silk = new Clay(), top = C(color), deep = C(color).multiplyScalar(0.62), gold = C(GOLD), skin = C('#f4c49c');
  const spot = (x, y) => { const s = 0.13, row = Math.round(y / s), u = x / s + (row % 2 ? 0.5 : 0), q = len((u - Math.round(u)) * s, y - row * s); return Math.max(smooth(0.014, 0.008, q), smooth(0.01, 0.004, Math.abs(q - 0.03))); };
  silk.part((x, y, z) => { const t = clamp((y + 0.45) / 0.42), a = Math.atan2(z, x), R = mix(0.205, 0.128, t ** 0.8) * (1 + 0.05 * Math.sin(a * 3 + 1 + y * 5) * (1 - 0.5 * t) + 0.022 * Math.sin(y * 34 + 2 * Math.sin(a + 0.6))), q = len(x, z / 0.78); return Math.max(q - R, y + 0.03, -0.55 - y, y > -0.13 ? 0.11 * smooth(-0.13, -0.05, y) - q : -1); }, [[-0.25, -0.55, -0.22], [0.25, -0.02, 0.22]], (x, y, z) => (y > -0.072 ? gold : top.clone().lerp(deep, 0.35 * smooth(0.3, 0.9, 0.5 + 0.5 * Math.sin(y * 34 + 2 * Math.sin(Math.atan2(z, x) + 0.6)))).lerp(gold, spot(x, y + 0.03 * Math.sin(x * 9)))), { k: 0.02, gloss: 0.35 });
  stamp(b, silk.mesh(0.0085));
  b.at(0, -0.03, 0, 0, 1.22, () => {
  const c = new Clay(); c.limb([[0, -0.12, 0, 0.066], [0, 0.03, 0, 0.07]], skin, { k: 0.04 }); c.ball([0, 0.14, 0], [0.112, 0.118, 0.06], skin, { k: 0.05 });
  const F = [[-0.082, 0.185, 0.082], [-0.029, 0.212, 0.1], [0.027, 0.208, 0.096], [0.078, 0.18, 0.076]];
  for (const [x, y, l] of F) {
    if (closed) c.limb([[x, y - 0.01, 0.004, 0.032], [x * 0.8, y + l * 0.55, -0.045, 0.031], [x * 0.5, y + l * 0.32, -0.105, 0.028]], skin, { k: 0.014 });
    else c.limb([[x, y - 0.01, 0, 0.032], [x * 1.18, y + l * 0.6, 0.006, 0.031], [x * 1.3, y + l * 1.18, -0.014, 0.0275]], skin, { k: 0.014 });
  }
  c.limb(closed ? [[-0.08, 0.075, -0.01, 0.036], [-0.1, 0.145, -0.075, 0.033], [-0.035, 0.205, -0.12, 0.029]] : [[-0.082, 0.075, 0, 0.037], [-0.155, 0.13, 0.004, 0.034], [-0.192, 0.19, -0.004, 0.029]], skin, { k: 0.02 });
  stamp(b, c.mesh(0.0062, (p, n, o) => { const tip = smooth(closed ? 0.24 : 0.27, closed ? 0.3 : 0.33, p[1]) * 0.4; o.r = mix(o.r, C('#f0987c').r, tip); o.g = mix(o.g, C('#f0987c').g, tip); o.b = mix(o.b, C('#f0987c').b, tip); }));
  });
}

// ---- Water ----

/** A brown water jar (lu nước) full of water. full: the dipper lies on it. */
export function jar(b, full) {
  const wood = (x, y, z) => { const a = Math.atan2(z, x), at = 0.4 + 0.026 * Math.sin(a * 7), base = C('#6a3820').lerp(C('#a9622f'), 0.5 + 0.5 * Math.sin(y * 21 + 1.6 * Math.sin(a * 2 + 1))).multiplyScalar(0.94 + 0.08 * Math.sin(a * 23 + y * 9)); return base.lerp(C('#e9b45c'), Math.max(smooth(0.012, 0.007, Math.abs(y - at)), smooth(0.008, 0.004, Math.abs(y - at + 0.045)), smooth(0.008, 0.004, Math.abs(y - 0.6)))); };
  b.glossy(0.7, () => turned(b, [[0.02, 0], [0.5, 0], [0.57, 0.05], [0.85, 0.34], [0.98, 0.64], [0.94, 0.9], [0.8, 1.06], [0.79, 1.12], [0.88, 1.17], [0.89, 1.22], [0.82, 1.24], [0.73, 1.2], [0.7, 1.08]], 0.42, 0.62, wood, 120));
  b.glossy(0.98, () => b.geo(new T.CircleGeometry(0.305, 64, 0, PI * 2), '#5fb9da', { p: [0, 0.7, 0], r: [-FLAT, 0, 0], vary: 0 }));
  for (const [R, x] of [[0.08, 0.1], [0.16, 0.06], [0.24, 0.02]]) b.ring(R, 0.004, '#d4f1f7', [x, 0.703, 0.04], { r: [FLAT, 0, 0], seg: 50, vary: 0 });
  if (full) b.at(-0.06, 0.775, 0.06, -0.35, 0.92, () => dipper(b, false), 0, 0.05);
}
/** A water dipper: half a coconut with a long handle (gáo dừa). It looks to the left. */
export function dipper(b, full = true) {
  const R = 0.17; b.glossy(0.4, () => { b.geo(new T.SphereGeometry(R, 44, 24, 0, PI * 2, FLAT, FLAT), (x, y, z) => C('#5a3822').multiplyScalar(0.8 + 0.4 * Math.abs(Math.sin(Math.atan2(z, x) * 13 + y * 40))), { vary: 0 }); b.geo(new T.SphereGeometry(R * 0.9, 44, 24, 0, PI * 2, FLAT, FLAT), '#e9d2aa', { vary: 0 }); b.ring(R * 0.95, 0.012, '#c79a68', [0, 0, 0], { r: [FLAT, 0, 0], seg: 48, vary: 0 }); });
  if (full) b.glossy(0.98, () => b.cyl(R * 0.88, R * 0.88, 0.01, (x, y, z) => C('#4bb0d4').lerp(C('#d2f2f7'), clamp(0.4 + 0.4 * Math.sin(len(x, z) * 70))), [0, -0.03, 0], { seg: 40, vary: 0 }));
  b.glossy(0.35, () => b.tube([[0.12, -0.04, 0], [0.34, 0.05, 0.01], [0.66, 0.2, 0.0]], (t) => 0.021 + 0.006 * Math.sin(t * 3), '#b9824f', { n: 24, seg: 14 }));
}

// ---- The calendar: one page for each day (lịch bloc) ----

export function calendar(b) {
  b.glossy(0.45, () => b.box(1.0, 1.32, 0.05, RED, [0, 0.66, 0], { round: 0.05, vary: 0 }));
  b.glossy(1.7, () => { for (const [w, h, x, y] of [[0.9, 0.018, 0, 1.25], [0.9, 0.018, 0, 0.07], [0.018, 1.18, -0.45, 0.66], [0.018, 1.18, 0.45, 0.66]]) b.box(w, h, 0.02, GOLD, [x, y, 0.03], { round: 0.006, vary: 0 }); b.ring(0.06, 0.014, GOLD, [0, 1.36, 0], { seg: 30, vary: 0 }); });
  for (let k = 0; k < 7; k++) b.box(0.74 - k * 0.001, 0.86, 0.012, k % 2 ? '#ffffff' : '#efe6d6', [0.0, 0.5 + k * 0.0015, 0.035 + k * 0.011], { round: 0.004, vary: 0.02 });
  // The upper page bends at its lower corner.
  b.sheet(24, 24, (t, u) => { const x = (u - 0.5) * 0.74, y = 0.94 - t * 0.86, k = Math.max(0, t + u - 1.62); return [x - k * 0.1, y + k * 0.12, 0.116 + k * k * 0.9]; }, () => C('#ffffff'), { flip: false, vary: 0 });
  b.glossy(0.3, () => b.box(0.76, 0.13, 0.1, DEEP_RED, [0, 0.97, 0.075], { round: 0.012, vary: 0 })); for (const q of [-1, 1]) b.at(q * 0.25, 1.12, 0.055, 0, 1, () => blossom(b, 0.095), 0, q);
}
const DEEP_RED = '#b3201b';

/** The size of the large calendar: the board, and the paper block on it (the middle, the width, and the height). */
export const WALL_CALENDAR = { w: 1.5, h: 2.3, page: { x: 0, y: 0.86, w: 1.22, h: 1.4 } };
/** The large wall calendar of the calendar screen (js/core/calendar.js). The app writes the date on the empty page. */
export function wallCalendar(b) {
  const { w, h, page } = WALL_CALENDAR, z = 0.03;
  // The board: thick red card with a round gold frame, and with a gold moon at the top.
  b.glossy(0.5, () => b.box(w, h, 0.06, (x, y) => C('#c9211b').lerp(C('#e8402e'), smooth(0.2, 1, y / h) * 0.7), [0, h / 2, 0], { round: 0.09, vary: 0 }));
  b.glossy(1.6, () => {
    for (const [i, t] of [[0.05, 0.016], [0.085, 0.006]]) for (const [W, H, x, y] of [[w - i * 2, t, 0, h - i], [w - i * 2, t, 0, i], [t, h - i * 2, i - w / 2, h / 2], [t, h - i * 2, w / 2 - i, h / 2]]) b.box(W, H, 0.02, GOLD, [x, y, z], { round: t * 0.35, vary: 0 });
    b.at(0, 1.93, z + 0.012, 0, 1, () => b.cyl(0.3, 0.3, 0.016, (x, y, q) => C('#f2bd3a').lerp(C('#ffe9a0'), smooth(0.34, 0, len(x + 0.08, q + 0.1))), [0, 0, 0], { seg: 60, vary: 0 }), FLAT);
    b.ring(0.31, 0.012, '#f3b52a', [0, 1.93, z + 0.02], { seg: 60, vary: 0 });
    b.ring(0.055, 0.013, GOLD, [0, h + 0.035, 0], { seg: 30, vary: 0 });
  });
  // A branch of mai goes over the moon.
  const lift = h - 2.06; b.at(0, lift, 0, 0, 1, () => {
  const branch = [[-0.62, 1.44, z + 0.03], [-0.36, 1.56, z + 0.05], [-0.1, 1.62, z + 0.06], [0.16, 1.74, z + 0.06], [0.42, 1.8, z + 0.05], [0.6, 1.92, z + 0.04]];
  b.tube(branch, (t) => 0.026 * (1.1 - 0.75 * t), TWIG, { n: 50, seg: 12 });
  for (const [from, mid, to] of [[[-0.36, 1.56], [-0.42, 1.7], [-0.52, 1.8]], [[-0.1, 1.62], [-0.12, 1.78], [-0.22, 1.9]], [[0.16, 1.74], [0.3, 1.66], [0.46, 1.6]], [[0.42, 1.8], [0.5, 1.72], [0.62, 1.7]]]) b.tube([from, mid, to].map(([x, y]) => [x, y, z + 0.05]), (t) => 0.014 * (1.1 - 0.6 * t), TWIG, { n: 20, seg: 9 });
  const flowers = [[-0.5, 1.52, 0.1], [-0.3, 1.66, 0.125], [-0.06, 1.7, 0.145], [0.17, 1.62, 0.12], [0.3, 1.82, 0.13], [0.52, 1.86, 0.1], [-0.2, 1.87, 0.085], [0.47, 1.6, 0.085], [-0.5, 1.8, 0.075]];
  flowers.forEach(([x, y, r], i) => b.at(x, y, z + 0.085, 0, 1, () => b.at(0, 0, 0, 0, 1, () => blossom(b, r, '#ffd016', { open: 0.4 }), 0.12 * Math.sin(i * 2), i * 0.8)));
  for (const [x, y, r] of [[-0.6, 1.66, 0.4], [0.07, 1.86, -0.2], [0.61, 1.72, -0.9], [0.62, 1.97, -0.4], [-0.4, 1.89, 0.3], [0.4, 1.95, 0.1]]) b.at(x, y, z + 0.06, 0, 1.0, () => up(b, [0, 0, 0], [Math.sin(-r), Math.cos(r), 0.25], 0, () => { b.tube([[0, -0.04, 0], [0, 0.02, 0]], 0.007, '#87a04a', { n: 3, seg: 7 }); bud(b, 0.042, 0.95); }));
  });
  // The paper block: many thin pages, a cloth band with a gold cord, and two gold pins.
  const top = page.y + page.h / 2;
  for (let k = 0; k < 16; k++) b.box(page.w - rr(0, 0.006), page.h, 0.009, k % 2 ? '#fffdf6' : '#c9b893', [rr(-0.003, 0.003), page.y - (15 - k) * 0.0042, z + 0.008 + k * 0.0095], { round: 0.003, vary: 0.015 });
  b.glossy(0.35, () => b.box(page.w + 0.03, 0.12, 0.19, DEEP_RED, [0, top + 0.005, z + 0.085], { round: 0.02, vary: 0 }));
  b.glossy(1.6, () => { for (const q of [-1, 1]) { b.box(page.w + 0.035, 0.009, 0.012, GOLD, [0, top + 0.005 + q * 0.042, z + 0.18], { round: 0.003, vary: 0 }); b.ball(0.03, GOLD, [q * 0.36, top + 0.005, z + 0.18], { s: [1, 1, 0.5], seg: 20, rows: 14, vary: 0 }); } });
}

// ---- The visitors ----

const eyeOf = (b, p, r) => b.glossy(0.95, () => { b.ball(r, INK, p, { seg: 20, rows: 14, vary: 0 }); b.ball(r * 0.34, '#ffffff', [p[0] + r * 0.3, p[1] + r * 0.42, p[2] + r * 0.72], { seg: 10, rows: 8, vary: 0 }); });
const smile = (b, [x, y, z], w, color = INK) => b.tube([-1, -0.5, 0, 0.5, 1].map((k) => [x + k * w, y + 0.45 * w * k * k, z - 0.12 * w * k * k]), w * 0.13, color, { n: 12, seg: 8, vary: 0 });

/** A ladybug. open: the wings are up. */
function ladybug(b, open) {
  b.glossy(0.85, () => {
    b.ball(0.3, INK, [0, 0.24, -0.02], { s: [1, 0.72, 1.12], seg: 36, rows: 24, vary: 0 });
    for (const q of [-1, 1]) b.at(q * 0.02, 0.3, -0.24, open ? q * 0.55 : 0, 1, () => b.geo(new T.SphereGeometry(0.34, 48, 36, q > 0 ? FLAT : -FLAT, PI, 0, FLAT * 1.12), (x, y, z) => { for (const [X, Z] of [[0.15, 0.16], [0.21, -0.07], [0.09, -0.2]]) if (len(Math.abs(x) - X, z - Z) < 0.058) return C(INK); return Math.abs(x) < 0.008 ? C(INK) : C('#e0281e').lerp(C('#ff6a4a'), clamp(y * 1.6)); }, { p: [0, -0.02, 0.24], s: [1, 0.86, 1.08], vary: 0 }), open ? -0.5 : 0, open ? -q * 0.35 : 0);
    b.ball(0.185, INK, [0, 0.25, 0.32], { s: [1.1, 0.95, 0.9], seg: 36, rows: 24, vary: 0 });
  });
  for (const q of [-1, 1]) { b.ball(0.055, '#fff6e6', [q * 0.082, 0.3, 0.455], { s: [1, 1.15, 0.6], seg: 18, rows: 14, vary: 0 }); eyeOf(b, [q * 0.079, 0.3, 0.478], 0.03); b.tube([[q * 0.06, 0.4, 0.36], [q * 0.11, 0.51, 0.42], [q * 0.17, 0.56, 0.5]], 0.0125, INK, { n: 10, seg: 8 }); b.ball(0.026, INK, [q * 0.17, 0.56, 0.5], { seg: 12, rows: 9 }); for (let k = 0; k < 3; k++) b.tube([[q * 0.2, 0.17, 0.2 - k * 0.2], [q * 0.36, 0.13, 0.24 - k * 0.24], [q * 0.4, 0.015, 0.26 - k * 0.26]], 0.021, INK, { n: 8, seg: 8 }); }
  smile(b, [0, 0.215, 0.478], 0.045, '#ff9c86');
}
/** A snail with a striped house. out: how far its head is out. */
function snail(b, out) {
  const c = new Clay(), skin = C('#f0c795'), pale = C('#ffe9cc'), L = mix(0.2, 0.4, out), Y = mix(0.2, 0.4, out);
  c.limb([[-0.44, 0.03, 0, 0.022], [-0.2, 0.065, 0, 0.075], [0.12, 0.075, 0, 0.09], [L * 0.8, 0.12, 0, 0.085], [L, Y, 0.02, 0.1]], skin, { k: 0.06, gloss: 0.35 }); c.ball([L + 0.01, Y + 0.03, 0.03], [0.125, 0.12, 0.115], skin, { k: 0.05, gloss: 0.35 });
  for (const q of [-1, 1]) c.limb([[L + q * 0.045, Y + 0.1, 0.03, 0.027], [L + q * 0.075, Y + mix(0.14, 0.27, out), 0.05, 0.022]], skin, { k: 0.02, gloss: 0.35 });
  stamp(b, c.mesh(0.0085, (p, n, o) => { const k = smooth(0.06, 0.02, p[1]) * 0.8; o.r = mix(o.r, pale.r, k); o.g = mix(o.g, pale.g, k); o.b = mix(o.b, pale.b, k); }));
  for (const q of [-1, 1]) { eyeOf(b, [L + q * 0.077, Y + mix(0.15, 0.285, out), 0.055], 0.036); b.ball(0.03, '#f2937a', [L + q * 0.082, Y + 0.0, 0.125], { s: [1, 0.7, 0.3], seg: 14, rows: 10, vary: 0 }); } smile(b, [L + 0.005, Y + 0.0, 0.147], 0.036, '#8a3f2c');
  // The house: a tube that winds.
  const turn = Array.from({ length: 46 }, (_, i) => { const t = i / 45, a = -0.9 + t * 2 * PI * 2.35, r = 0.235 * (1 - t) ** 0.9 + 0.012; return [-0.1 + Math.cos(a) * r, 0.35 + Math.sin(a) * r, 0.1 * t]; });
  b.glossy(0.6, () => { b.tube(turn, (t) => 0.128 * (1 - t) ** 0.62 + 0.02, (x, y, z) => { const a = Math.atan2(y - 0.35, x + 0.1); return C('#d9683c').lerp(C('#ffd08a'), smooth(0.2, 0.8, 0.5 + 0.5 * Math.sin(a * 9 + len(x + 0.1, y - 0.35) * 24))); }, { n: 170, seg: 24, vary: 0 }); });
}
/** A butterfly that we see from the front and above. fold: 0 is flat wings, 1 is closed wings. */
function butterfly(b, fold) {
  for (const q of [-1, 1]) b.at(q * 0.02, 0.44, 0, -q * fold * 1.12, 1, () => {
    for (const [top, X, Y, W, H, tint] of [[1, 0.27, 0.17, 0.27, 0.25, '#ff8f2a'], [0, 0.2, -0.16, 0.2, 0.19, '#ffb03a']]) {
      const s = new T.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * 2 * PI, r = 1 + 0.12 * Math.cos(a * 2 - (top ? 1.0 : -1.2)) + 0.035 * Math.cos(a * 9); const x = q * (X + Math.cos(a) * W * r), y = Y + Math.sin(a) * H * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
      const paint = (x, y) => { const k = len((x - q * X) / W, (y - Y) / H), a = Math.atan2((y - Y) / H, ((x * q) - X) / W); if (k > 0.9) return Math.sin(a * 14) > 0.55 && k < 1.02 ? C('#fff2d8') : C('#3a1c14'); if (Math.abs(Math.sin(a * 3 + 0.5)) < 0.07 && k > 0.3) return C('#5a2a18'); return C(tint).lerp(C('#ffe27a'), smooth(0.8, 0.1, k)); };
      const flat = new T.ShapeGeometry(s, 8), fine = []; const P = flat.attributes.position, I = flat.index.array;
      for (let t = 0; t < I.length; t += 3) { const v = [0, 1, 2].map((j) => [P.getX(I[t + j]), P.getY(I[t + j])]); const cut = (A, B, D, n) => { if (!n) { fine.push(...[A, B, D].flatMap(([x, y]) => [x, y, 0.05 * Math.sin(Math.abs(x) * 5)])); return; } const m = (p, r) => [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], ab = m(A, B), bd = m(B, D), da = m(D, A); cut(A, ab, da, n - 1); cut(ab, B, bd, n - 1); cut(da, bd, D, n - 1); cut(ab, bd, da, n - 1); }; cut(...v, 4); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(fine, 3)); g.computeVertexNormals(); b.glossy(0.3, () => b.geo(g, paint, { vary: 0, p: [0, 0, top * 0.008] }));
    }
  });
  const c = new Clay(), body = C('#5a3324'); c.limb([[0, 0.2, 0.02, 0.026], [0, 0.42, 0.04, 0.045], [0, 0.56, 0.045, 0.05]], body, { k: 0.03 }); c.ball([0, 0.68, 0.06], [0.1, 0.092, 0.088], C('#7a4a34'), { k: 0.03 }); stamp(b, c.mesh(0.0075));
  for (const q of [-1, 1]) { eyeOf(b, [q * 0.043, 0.69, 0.135], 0.024); b.tube([[q * 0.03, 0.75, 0.06], [q * 0.07, 0.87, 0.08], [q * 0.145, 0.93, 0.08]], 0.009, '#5a3324', { n: 12, seg: 7 }); b.ball(0.022, '#ffb03a', [q * 0.145, 0.93, 0.08], { seg: 12, rows: 9 }); } smile(b, [0, 0.645, 0.143], 0.026, '#ffb9a0');
}
/** A sparrow. flap: the wings are up. */
function sparrow(b, flap) {
  const c = new Clay(), brown = C('#a8693c'), pale = C('#fbeedb'), dark = C('#6b3f24');
  c.ball([0, 0.3, 0], [0.24, 0.245, 0.28], brown, { k: 0.08 }); c.ball([0, 0.6, 0.09], [0.21, 0.195, 0.2], brown, { k: 0.08 });
  stamp(b, c.mesh(0.0095, (p, n, o) => { const [x, y, z] = p, front = smooth(-0.05, 0.12, z - Math.abs(x) * 0.25), belly = front * smooth(0.62, 0.5, y), cheek = smooth(0.11, 0.075, len(Math.abs(x) - 0.13, y - 0.55)) * front, cap = smooth(0.66, 0.72, y); const to = (q, k) => { o.r = mix(o.r, q.r, k); o.g = mix(o.g, q.g, k); o.b = mix(o.b, q.b, k); }; to(pale, Math.max(belly, cheek)); to(dark, 0.75 * cap); to(dark, 0.55 * smooth(0.06, 0.03, len(x, (y - 0.49) * 1.3)) * front); }));
  b.glossy(0.6, () => b.cone(0.05, 0.12, '#f0a83a', [0, 0.585, 0.325], { r: [FLAT + 0.1, 0, 0], seg: 20, vary: 0 })); for (const q of [-1, 1]) eyeOf(b, [q * 0.1, 0.645, 0.245], 0.034);
  for (const q of [-1, 1]) for (let k = 0; k < 6; k++) b.at(q * 0.215, 0.38, 0.05 - k * 0.012, 0, 1, () => b.sheet(8, 4, (t, u) => { const w = (u - 0.5) * 0.1 * Math.sin(PI * clamp(t * 0.8 + 0.16)), L = 0.36 - k * 0.02; return flap ? [q * (0.02 + t * L * 0.95), t * L * (0.75 - k * 0.2) + w, -0.03 * t] : [q * (0.03 + 0.03 * Math.sin(t * 3) - 0.05 * t), -t * L * 0.75 + k * 0.012, -t * L * 0.75 + w]; }, (t) => (k % 2 ? dark : brown).clone().multiplyScalar(0.85 + 0.35 * t), { flip: flap ? q < 0 : q > 0 }));
  for (let k = 0; k < 5; k++) b.sheet(6, 3, (t, u) => [(k - 2) * 0.022 + (u - 0.5) * 0.06 + (k - 2) * 0.03 * t, 0.26 + t * 0.12, -0.22 - t * 0.28], () => dark, { flip: true });
  for (const q of [-1, 1]) { b.cyl(0.012, 0.012, 0.1, '#e08a3a', [q * 0.075, 0.05, 0.05], { seg: 9 }); for (const a of [-0.45, 0, 0.45]) b.tube([[q * 0.075, 0.012, 0.05], [q * 0.075 + Math.sin(a) * 0.09, 0.008, 0.05 + Math.cos(a) * 0.09]], 0.011, '#e08a3a', { n: 3, seg: 7 }); }
}
/** A dragonfly. flap: the place of the wings, -1 to 1. */
function dragonfly(b, flap) {
  const c = new Clay(), red = C('#d8402c'); c.limb([[0, 0.46, 0.05, 0.075], [0, 0.4, -0.06, 0.06], [0, 0.3, -0.3, 0.036], [0, 0.24, -0.62, 0.03]], (x, y, z) => (Math.sin(z * 58) > 0.72 && z < -0.12 ? C('#8f1f18') : red), { k: 0.03, gloss: 0.5 }); c.ball([0, 0.52, 0.17], [0.085, 0.08, 0.075], C('#e8604a'), { k: 0.03, gloss: 0.5 }); stamp(b, c.mesh(0.0075));
  for (const q of [-1, 1]) { b.glossy(0.95, () => b.ball(0.075, '#7a1f2a', [q * 0.075, 0.56, 0.2], { seg: 26, rows: 18, vary: 0 })); b.ball(0.022, '#ffffff', [q * 0.075 + 0.018, 0.592, 0.265], { seg: 10, rows: 8, vary: 0 }); }
  smile(b, [0, 0.48, 0.243], 0.03, '#7a1f2a');
  b.glossy(0.8, () => { for (const q of [-1, 1]) for (const [z, sweep, L] of [[0.02, 0.16, 0.62], [-0.08, -0.1, 0.56]]) for (const under of [0, 1]) b.sheet(18, 8, (t, u) => { const w = (u - 0.5) * 2, W = 0.085 * Math.sin(PI * clamp(t * 0.86 + 0.1)) ** 0.6; return [q * (0.04 + t * L), 0.5 + t * (0.1 + 0.2 * flap) - under * 0.003, z + t * sweep + w * W]; }, (t, u) => (Math.abs(u - 0.5) > 0.44 || Math.abs(Math.sin(t * 26)) < 0.13 || Math.abs(u - 0.5) < 0.03 ? C('#5f9aa8') : t > 0.86 && u > 0.6 ? C('#d8402c') : C('#d6f2f4')), { flip: under ? q < 0 : q > 0 }); });
}
/** A frog. leap: it jumps. */
function frog(b, leap) {
  const c = new Clay(), green = C('#6fb23c'), pale = C('#f4f3c0'), y0 = leap ? 0.22 : 0;
  c.ball([0, 0.24 + y0, 0], [0.27, 0.215, 0.26], green, { k: 0.08, gloss: 0.5 }); c.ball([0, 0.4 + y0, 0.12], [0.26, 0.17, 0.2], green, { k: 0.08, gloss: 0.5 });
  for (const q of [-1, 1]) {
    c.ball([q * 0.145, 0.55 + y0, 0.13], [0.088, 0.088, 0.08], green, { k: 0.04, gloss: 0.5 });
    if (leap) { c.limb([[q * 0.2, 0.36, -0.06, 0.09], [q * 0.32, 0.2, -0.16, 0.055], [q * 0.27, 0.03, -0.08, 0.04]], green, { k: 0.05, gloss: 0.5 }); c.limb([[q * 0.21, 0.42, 0.12, 0.05], [q * 0.36, 0.5, 0.18, 0.038]], green, { k: 0.04, gloss: 0.5 }); for (const a of [-0.5, 0, 0.5]) { c.limb([[q * 0.27, 0.03, -0.08, 0.024], [q * 0.27 + Math.sin(a) * 0.09, -0.05, -0.08 + a * 0.04, 0.02]], green, { k: 0.012 }); c.limb([[q * 0.36, 0.5, 0.18, 0.02], [q * 0.43, 0.52 + a * 0.12, 0.2, 0.019]], green, { k: 0.012 }); } } else { c.ball([q * 0.25, 0.14, -0.06], [0.1, 0.12, 0.19], green, { k: 0.05, gloss: 0.5, turn: [0, q * 0.3, 0] }); c.ball([q * 0.29, 0.03, 0.12], [0.075, 0.028, 0.11], green, { k: 0.03, gloss: 0.5 }); c.limb([[q * 0.14, 0.24, 0.2, 0.05], [q * 0.13, 0.05, 0.27, 0.036]], green, { k: 0.04, gloss: 0.5 }); for (const a of [-0.6, 0, 0.6]) c.limb([[q * 0.13, 0.03, 0.27, 0.024], [q * 0.13 + Math.sin(a) * 0.075, 0.018, 0.27 + Math.cos(a) * 0.075, 0.02]], green, { k: 0.012 }); }
  }
  stamp(b, c.mesh(0.009, (p, n, o) => { const [x, y, z] = p, k = smooth(0.1, 0.45, n[2]) * smooth(0.36 + y0, 0.28 + y0, y) * smooth(0.22, 0.14, Math.abs(x)); o.r = mix(o.r, pale.r, k); o.g = mix(o.g, pale.g, k); o.b = mix(o.b, pale.b, k); if (n[1] > 0.3 && z < 0.1) { const s = smooth(0.05, 0.03, len(Math.abs(x) - 0.1, z + 0.08)); o.r *= 1 - 0.35 * s; o.g *= 1 - 0.2 * s; } }));
  for (const q of [-1, 1]) { b.glossy(0.95, () => b.ball(0.062, '#fffaf0', [q * 0.15, 0.565 + y0, 0.175], { seg: 24, rows: 18, vary: 0 })); eyeOf(b, [q * 0.148, 0.567 + y0, 0.21], 0.04); b.ball(0.035, '#f2937a', [q * 0.175, 0.4 + y0, 0.295], { s: [1, 0.7, 0.35], seg: 14, rows: 10, vary: 0 }); }
  smile(b, [0, 0.36 + y0, 0.322], 0.105, '#3f6a22');
}
/** A brown cricket would be hard to see. The green mantis (bọ ngựa) is easy to know: it holds its arms up. wave: the arms move. */
function mantis(b, wave) {
  const c = new Clay(), g = C('#8cc63f'), d = C('#6aa52e');
  c.limb([[0, 0.24, -0.3, 0.05], [0, 0.3, -0.05, 0.075], [0, 0.42, 0.05, 0.045], [0, 0.66, 0.1, 0.04]], g, { k: 0.04, gloss: 0.4 }); c.ball([0, 0.76, 0.12], [0.125, 0.085, 0.075], g, { k: 0.04, gloss: 0.4 }); c.ball([0, 0.71, 0.14], [0.055, 0.06, 0.055], g, { k: 0.04, gloss: 0.4 });
  for (const q of [-1, 1]) { const u = q > 0 ? wave * 0.1 : 0; c.limb([[q * 0.03, 0.6, 0.1, 0.03], [q * (0.17 + u), 0.5 + u, 0.2, 0.038], [q * (0.12 + u * 2.6), 0.68 + u * 1.6, 0.3, 0.03], [q * (0.09 + u * 3), 0.56 + u * 2.4, 0.34, 0.015]], g, { k: 0.02, gloss: 0.4 }); for (const [z, x] of [[-0.02, 0.26], [-0.18, 0.28]]) c.limb([[q * 0.05, 0.27, z, 0.022], [q * x, 0.3, z - 0.03, 0.017], [q * (x + 0.07), 0.01, z - 0.06, 0.013]], d, { k: 0.02, gloss: 0.4 }); }
  stamp(b, c.mesh(0.0075));
  for (const q of [-1, 1]) { b.glossy(0.95, () => b.ball(0.055, '#f6f7c8', [q * 0.1, 0.79, 0.155], { seg: 22, rows: 16, vary: 0 })); eyeOf(b, [q * 0.102, 0.792, 0.186], 0.03); b.tube([[q * 0.03, 0.84, 0.13], [q * 0.1, 0.96, 0.17], [q * 0.2, 1.0, 0.18]], 0.007, '#6aa52e', { n: 12, seg: 6 }); b.at(q * 0.02, 0.35, -0.02, 0, 1, () => leaf(b, 0.34, { wide: 0.2, low: '#5c9a2c', high: '#a4d655', bend: 0.05 }), -FLAT - 0.12, 0); }
  smile(b, [0, 0.705, 0.198], 0.024, '#3f6a22');
}

// ---- The things that the child hangs on the tree ----

/** A gold cord with a loop. The thing hangs under it. */
const cord = (b, y = -0.1, color = GOLD) => { b.tube([[0, y, 0], [0, y * 0.4, 0.004], [0, -0.012, 0]], 0.0055, color, { n: 6, seg: 7, vary: 0 }); b.ring(0.017, 0.005, color, [0, 0.004, 0], { seg: 20, vary: 0 }); };
/** Soft threads under a thing. */
const tassel = (b, y, color, L = 0.1) => { b.ball(0.017, GOLD, [0, y, 0], { seg: 12, rows: 9, vary: 0 }); for (let k = 0; k < 18; k++) { const a = k * 2.4, q = 0.018 * Math.sqrt(k / 18); b.tube([[Math.cos(a) * 0.006, y - 0.01, Math.sin(a) * 0.006], [Math.cos(a) * q, y - L * 0.5, Math.sin(a) * q], [Math.cos(a) * q * 1.4, y - L, Math.sin(a) * q * 1.4]], 0.0036, color, { n: 3, seg: 5, vary: 0 }); } };
const box = (b, w, h, d, color, p, round) => b.box(w, h, d, color, p, { round, seg: 4, vary: 0 });
const HANG = {
  /** A red envelope (lì xì) with a gold flower. */
  lixi(b) { cord(b); b.glossy(0.35, () => { box(b, 0.235, 0.34, 0.026, RED, [0, -0.275, 0], 0.012); box(b, 0.2, 0.3, 0.006, '#e23a2c', [0, -0.275, 0.013], 0.003); }); b.glossy(0.9, () => { for (const [w, h, x, y] of [[0.19, 0.007, 0, -0.14], [0.19, 0.007, 0, -0.41], [0.007, 0.277, -0.092, -0.275], [0.007, 0.277, 0.092, -0.275]]) box(b, w, h, 0.006, GOLD, [x, y, 0.017], 0.002); b.ring(0.062, 0.006, GOLD, [0, -0.275, 0.018], { seg: 40, vary: 0 }); }); b.at(0, -0.275, 0.02, 0, 1, () => blossom(b, 0.05, '#ffcf2a', { open: 0.1 })); tassel(b, -0.45, RED, 0.09); },
  /** A round silk lantern with ribs. */
  lantern(b) { cord(b); const c = C('#ff7f3a'), ribs = 12; b.glossy(0.4, () => b.geo(new T.LatheGeometry(Array.from({ length: 25 }, (_, i) => { const a = -1.2 + (i * 2.4) / 24; return new T.Vector2(Math.cos(a) * 0.17, Math.sin(a) * 0.135); }), 144), (x, y, z) => { const k = Math.abs(Math.sin((Math.atan2(z, x) * ribs) / 2)) ** 0.5; return c.clone().multiplyScalar(0.62 + 0.42 * k).lerp(C('#ffe6a0'), 0.35 * k * smooth(0.13, 0, Math.abs(y))); }, { p: [0, -0.255, 0], vary: 0 })); b.glossy(0.9, () => { for (const q of [-1, 1]) b.cyl(0.066, 0.06, 0.028, GOLD, [0, -0.255 + q * 0.133, 0], { seg: 30, vary: 0 }); }); tassel(b, -0.41, '#ff9a4a', 0.11); },
  /** A leaf hat (nón lá) with a ribbon. */
  hat(b) { cord(b, -0.11, '#e8779a'); const straw = C('#fbe9c0'), dark = C('#d9b478'); b.glossy(0.25, () => b.geo(new T.LatheGeometry(Array.from({ length: 60 }, (_, i) => { const t = 1 - i / 59; return new T.Vector2(0.004 + 0.215 * t, -0.19 * t ** 0.94); }), 120), (x, y, z) => { const t = -y / 0.19, a = Math.atan2(z, x); return straw.clone().lerp(dark, 0.6 * smooth(0.3, 0.12, Math.abs(((t * 11) % 1) - 0.5)) + 0.14 * Math.sin(a * 46) ** 2); }, { p: [0, -0.11, 0], vary: 0 })); b.ring(0.219, 0.008, '#d9b77c', [0, -0.302, 0], { r: [FLAT, 0, 0], seg: 60, vary: 0 }); for (const q of [-1, 1]) b.sheet(16, 3, (t, u) => [q * (0.15 - 0.09 * t + 0.02 * Math.sin(t * 6)), -0.29 - t * 0.2, 0.05 + (u - 0.5) * 0.045], () => C('#f06a94'), { flip: false }); },
  /** A red and gold carp (cá chép). */
  carp(b) {
    cord(b, -0.14); const c = new Clay(), red = C('#f0512c'), pale = C('#fff0d8'), gold = C('#ffb52e');
    c.limb([[-0.13, -0.265, 0, 0.066], [-0.03, -0.25, 0, 0.09], [0.08, -0.262, 0, 0.06], [0.16, -0.25, 0, 0.028]], red, { k: 0.04, gloss: 0.6 });
    stamp(b, c.mesh(0.0055, (p, n, o) => { const [x, y] = p, belly = smooth(-0.27, -0.31, y), row = Math.floor(x / 0.034), u = ((y / 0.034 + (row % 2 ? 0.5 : 0)) % 1 + 1) % 1 - 0.5, v = x / 0.034 - row, scale = x > -0.09 && x < 0.14 ? smooth(0.12, 0.03, Math.abs(len(u, v) - 0.55)) : 0; const to = (q, k) => { o.r = mix(o.r, q.r, k); o.g = mix(o.g, q.g, k); o.b = mix(o.b, q.b, k); }; to(gold, 0.75 * scale); to(pale, belly * 0.9); }));
    const fin = (pts, z = 0) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); b.glossy(0.4, () => b.slab(s, 0.008, '#ffa62e', { p: [0, 0, z - 0.004], bevel: 0.005, vary: 0 })); };
    fin([[0.15, -0.25], [0.21, -0.17], [0.27, -0.16], [0.235, -0.245], [0.275, -0.34], [0.21, -0.33]]); fin([[-0.06, -0.172], [-0.02, -0.115], [0.05, -0.135], [0.085, -0.205]]); fin([[-0.05, -0.33], [-0.01, -0.39], [0.045, -0.375], [0.03, -0.32]]);
    for (const q of [-1, 1]) b.glossy(0.95, () => { b.ball(0.024, '#fffaf0', [-0.142, -0.245, q * 0.05], { seg: 18, rows: 14, vary: 0 }); b.ball(0.014, INK, [-0.148, -0.244, q * 0.067], { seg: 14, rows: 10, vary: 0 }); });
  },
  /** A small drum of the lion dance. */
  drum(b) { cord(b); b.glossy(0.6, () => b.at(0, -0.255, 0, 0.35, 1, () => { b.geo(new T.LatheGeometry([[0.128, -0.085], [0.152, -0.05], [0.162, 0], [0.152, 0.05], [0.128, 0.085]].map(([x, y]) => new T.Vector2(x, y)), 60), '#c8321f', { r: [FLAT, 0, 0], vary: 0 }); for (const q of [-1, 1]) { b.cyl(0.13, 0.13, 0.012, '#fbe9c4', [0, 0, q * 0.085], { seg: 50, r: [FLAT, 0, 0], vary: 0 }); b.ring(0.13, 0.01, GOLD, [0, 0, q * 0.085], { seg: 50, vary: 0 }); b.ring(0.05, 0.007, '#e0602c', [0, 0, q * 0.092], { seg: 40, vary: 0 }); for (let k = 0; k < 16; k++) { const a = (k * PI) / 8; b.ball(0.0095, GOLD, [Math.cos(a) * 0.146, Math.sin(a) * 0.146, q * 0.062], { seg: 10, rows: 8, vary: 0 }); } } })); tassel(b, -0.43, RED, 0.08); },
  /** A small bánh tét: rice in a banana leaf, with strings. */
  cake(b) { cord(b, -0.12, '#d9b77c'); b.at(0, -0.29, 0, 0, 1, () => { const leafy = C('#4f8a34'), deep = C('#2f6226'); b.glossy(0.45, () => b.geo(new T.LatheGeometry(new T.CatmullRomCurve3([[0.001, -0.172], [0.06, -0.17], [0.083, -0.15], [0.088, 0], [0.083, 0.15], [0.06, 0.17], [0.001, 0.172]].map(([x, y]) => V(x, y, 0)), false, 'catmullrom', 0.2).getSpacedPoints(50).map((q) => new T.Vector2(Math.max(0.001, q.x), q.y)), 80), (x, y, z) => leafy.clone().lerp(deep, 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 9 + y * 14 + 2 * Math.sin(y * 20))), { vary: 0 })); for (let k = -3; k <= 3; k++) b.ring(0.0895, 0.0055, '#ecd29a', [0, k * 0.041, 0], { r: [FLAT, 0, 0], seg: 40, vary: 0 }); for (const a of [0.6, 2.2, 3.7, 5.3]) b.tube([[Math.cos(a) * 0.066, 0.17, Math.sin(a) * 0.066], [Math.cos(a) * 0.094, 0.1, Math.sin(a) * 0.094], [Math.cos(a) * 0.095, -0.1, Math.sin(a) * 0.095], [Math.cos(a) * 0.066, -0.17, Math.sin(a) * 0.066]], 0.005, '#ecd29a', { n: 12, seg: 7, vary: 0 }); }, 0, 0.12); },
  /** A paper pinwheel (chong chóng). */
  pinwheel(b) { cord(b, -0.09); const colors = ['#f0567c', '#3fa7c9', '#8cc63f', '#ffa62e', '#a878c8', '#2fb39a']; b.at(0, -0.27, 0, 0, 1, () => { colors.forEach((q, k) => b.at(0, 0, 0, 0, 1, () => { const c0 = C(q), c1 = C(q).lerp(C('#ffffff'), 0.45); b.glossy(0.35, () => b.sheet(12, 8, (t, u) => { const a = u * 1.0, R = t * (0.19 - 0.035 * u); return [Math.cos(a) * R, Math.sin(a) * R, 0.05 * u * t * (1 - 0.35 * t) + 0.002]; }, (t, u) => c1.clone().lerp(c0, smooth(0, 0.9, u)), { flip: false })); }, 0, (k * PI) / 3)); b.glossy(0.9, () => b.ball(0.024, GOLD, [0, 0, 0.03], { seg: 20, rows: 14, vary: 0 })); }); tassel(b, -0.47, '#ffa62e', 0.08); },
};

export const HANG_IDS = Object.keys(HANG);

/** Things of the game: [function(b, state), the states, the height of the view, the middle of the view, the angle]. */
export const TET_GAME = {
  ladybug: [(b, s) => ladybug(b, s), [0, 1], 1.12, 0.36, 0.3], snail: [(b, s) => b.at(-0.06, 0, 0, 0, 1, () => snail(b, s ? 0.25 : 1)), [0, 1], 1.16, 0.38, 0.12], butterfly: [(b, s) => butterfly(b, s ? 0.95 : 0.2), [0, 1], 1.15, 0.52, 0.3], sparrow: [(b, s) => sparrow(b, s), [0, 1], 1.1, 0.42, 0.5], dragonfly: [(b, s) => b.at(0, 0.42, 0, 0, 1, () => b.at(0, -0.42, 0, 0, 1, () => dragonfly(b, s ? -0.6 : 1)), 0.85), [0, 1], 1.35, 0.42, 0.55], frog: [(b, s) => frog(b, s), [0, 1], 1.25, 0.46, 0.25], mantis: [(b, s) => mantis(b, s), [0, 1], 1.15, 0.5, 0.35],
  rooster: [(b, s) => rooster(b, { crow: !!s }), [0, 1], 1.35, 0.55, 0.9], goat: [(b, s) => goat(b, { young: true, leap: s, bell: true, flower: true, turn: 0.25, coat: ['#f3ead9', '#fffaf0', '#8a6a52'] }), [0, 1], 1.5, 0.66, 0.7],
  soi: [(b, s) => puppy(b, s === 2 ? { pose: 'run', mood: 'joy', nod: -0.15 } : { pose: 'sit', mood: s ? 'joy' : 'happy', turn: s ? 0 : 0.2, nod: s ? 0 : -0.12, tilt: s ? 0.12 : 0 }), [0, 1, 2], 1.35, 0.55, 0.45],
  jar: [(b, s) => jar(b, !s), [0, 1], 1.3, 0.5, 0], calendar: [(b) => calendar(b), [0], 1.6, 0.7, 0],
};
/** Small parts of the tree and of the hand, with no shadow: [function(b, k), how many, the height of the view, the middle of the view]. */
export const TET_PARTS = {
  leaf: [sprig, 5, 0.62, 0.17], one: [oneLeaf, 3, 0.34, 0], green: [(b, k) => buds(b, k, 0), 3, 0.62, 0.17], gold: [(b, k) => buds(b, k, 1), 3, 0.62, 0.17], bloom: [bloom, 4, 0.62, 0.17], petal: [petal, 1, 0.2, 0], flower: [flower, 1, 0.32, 0],
  ...Object.fromEntries(Object.entries(HANG).map(([id, fn]) => [id, [fn, 1, 0.66, -0.275]])),
  dipper: [(b) => b.at(-0.28, 0, 0, 0, 1, () => dipper(b, true)), 1, 1.3, 0.05],
};
