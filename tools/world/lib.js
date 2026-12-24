import * as T from 'three';
export { T };
// A random number that is the same each time.
let seed = 7; export const reseed = (n) => { seed = n; };
export const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const rr = (a, b) => a + (b - a) * rnd();
export const pickOf = (a) => a[Math.floor(rnd() * a.length)];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); const f = smooth(0, 1, x - i), g = smooth(0, 1, y - j); return mix(mix(h2(i, j), h2(i + 1, j), f), mix(h2(i, j + 1), h2(i + 1, j + 1), f), g); };
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 5, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 9) * 0.15;
export const C = (h) => new T.Color(h);
export const V = (x, y, z) => new T.Vector3(x, y, z);
const _c = new T.Color(), _n = new T.Matrix3(), _v = new T.Vector3();

/** A box with round edges. r: the radius of the edges, seg: the steps of a corner. */
function roundBox(w, h, d, seg, r) {
  const n = seg * 2 + 1, g = new T.BoxGeometry(2, 2, 2, n, n, n), P = g.attributes.position, N = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2];
  const place = (c, H) => { const i = Math.round(((c + 1) / 2) * n); return i <= seg ? -H + (r * i) / seg : H - r + (r * (i - seg - 1)) / seg; };
  for (let k = 0; k < P.count; k++) {
    const p = [P.getX(k), P.getY(k), P.getZ(k)].map((c, a) => place(c, half[a]));
    const q = p.map((c, a) => clamp(c, r - half[a], half[a] - r)); const v = V(p[0] - q[0], p[1] - q[1], p[2] - q[2]).normalize();
    P.setXYZ(k, q[0] + v.x * r, q[1] + v.y * r, q[2] + v.z * r); N.setXYZ(k, v.x, v.y, v.z);
  }
  return g;
}

/** Many shapes with their colors in one mesh. */
export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.stack = [new T.Matrix4()]; this.g = null; this.gloss = 0; }
  /**
   * The gloss of the next shapes: 0 is dull, 1 is like glass, and 1 to 2 is metal. Only the paint `rich` shows it.
   * With a function, the gloss is only for the shapes of this function.
   */
  glossy(k = 0, fn = null) { if (!this.g) this.g = new Array(this.p.length / 3).fill(0); const old = this.gloss; this.gloss = k; if (fn) { fn(); this.gloss = old; } return this; }
  get m() { return this.stack[this.stack.length - 1]; }
  at(x, y, z, ry = 0, s = 1, fn, rx = 0, rz = 0) {
    const sc = typeof s === 'number' ? V(s, s, s) : V(...s);
    this.stack.push(this.m.clone().multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), sc)));
    fn(); this.stack.pop(); return this;
  }
  /** color: a color, or a function (x, y, z, nx, ny, nz) in the space of the shape. vary: small changes for each shape. */
  geo(g, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, vary = 0.03, keepNormals = true } = {}) {
    if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal || !keepNormals) g.computeVertexNormals();
    const sc = typeof s === 'number' ? V(s, s, s) : V(...s);
    const m = this.m.clone().multiply(new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r, 'YXZ')), sc)); _n.getNormalMatrix(m);
    const P = g.attributes.position, N = g.attributes.normal; const k = 1 + (rnd() - 0.5) * 2 * vary; const base = typeof color === 'function' ? null : C(color); const flip = m.determinant() < 0;
    for (let t = 0; t < P.count; t += 3) for (const q of flip ? [0, 2, 1] : [0, 1, 2]) { const i = t + q;
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (base) _c.copy(base); else { const q = color(x, y, z, N.getX(i), N.getY(i), N.getZ(i)); q.isColor ? _c.copy(q) : _c.set(q); }
      _v.set(x, y, z).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _v.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r * k, _c.g * k, _c.b * k); if (this.g) this.g.push(this.gloss); }
    return this;
  }
  box(w, h, d, color, p, o = {}) { return this.geo(roundBox(w, h, d, o.seg ?? 2, Math.min(o.round ?? 0.04, w / 2.01, h / 2.01, d / 2.01)), color, { p, ...o }); }
  cyl(a, b, h, color, p, o = {}) { return this.geo(new T.CylinderGeometry(a, b, h, o.seg ?? 14, o.rows ?? 1, o.open ?? false), color, { p, ...o }); }
  ball(r, color, p, o = {}) { return this.geo(new T.SphereGeometry(r, o.seg ?? 18, o.rows ?? 12), color, { p, ...o }); }
  cone(r, h, color, p, o = {}) { return this.geo(new T.ConeGeometry(r, h, o.seg ?? 16, 1, o.open ?? false), color, { p, ...o }); }
  ring(r, t, color, p, o = {}) { return this.geo(new T.TorusGeometry(r, t, 8, o.seg ?? 24, o.arc ?? Math.PI * 2), color, { p, ...o }); }
  lathe(pts, color, p, o = {}) { const ends = pts.reduce((n, [x, y], i) => (i ? n + (y - pts[i - 1][1]) * (x + pts[i - 1][0]) : 0), 0); if (ends < 0) pts = [...pts].reverse(); return this.geo(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), o.seg ?? 24), color, { p, ...o }); }
  tube(pts, r, color, o = {}) {
    const curve = new T.CatmullRomCurve3(pts.map((q) => V(...q))); const n = o.n ?? 16; const g = new T.TubeGeometry(curve, n, 1, o.seg ?? 8);
    const P = g.attributes.position; const seg = (o.seg ?? 8) + 1; const f = typeof r === 'function' ? r : () => r;
    for (let i = 0; i <= n; i++) { const c = curve.getPointAt(i / n); const k = f(i / n); for (let j = 0; j < seg; j++) { const q = i * seg + j; P.setXYZ(q, c.x + (P.getX(q) - c.x) * k, c.y + (P.getY(q) - c.y) * k, c.z + (P.getZ(q) - c.z) * k); } }
    const cols = typeof color === 'function' && o.along ? null : color;
    if (cols) return this.geo(g, cols, { ...o, p: [0, 0, 0] });
    const ts = new Float32Array(P.count); for (let q = 0; q < P.count; q++) ts[q] = Math.floor(q / seg) / n; g.setAttribute('uvx', new T.BufferAttribute(ts, 1));
    return this.geo(g, color, { ...o, p: [0, 0, 0] });
  }
  /** A flat shape with a thickness. */
  slab(shape, depth, color, o = {}) { return this.geo(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: o.bevel !== 0, bevelSize: o.bevel ?? 0.03, bevelThickness: o.bevel ?? 0.03, bevelSegments: 2, curveSegments: o.curve ?? 16 }), color, o); }
  /** A surface from a function (a, b) => [x, y, z], with a color function (a, b, i, j). */
  sheet(na, nb, fn, color, o = {}) {
    const pos = [], col = []; const P = (i, j) => fn(i / na, j / nb);
    const grid = Array.from({ length: na + 1 }, (_, i) => Array.from({ length: nb + 1 }, (_, j) => P(i, j)));
    const norm = (i, j) => { const a = grid[Math.max(0, i - 1)][j], b = grid[Math.min(na, i + 1)][j], c = grid[i][Math.max(0, j - 1)], d = grid[i][Math.min(nb, j + 1)]; return V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(V(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize().multiplyScalar(o.flip ? -1 : 1); };
    const nn = []; const push = (i, j) => { pos.push(...grid[i][j]); const n = norm(i, j); if (o.up && n.y < 0) n.multiplyScalar(-1); nn.push(n.x, n.y, n.z); };
    const tint = (i, j) => { const q = color(i / na, j / nb, i, j); const c = q.isColor ? q : C(q); col.push(c.r, c.g, c.b); };
    for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const t = o.flip ? [[i, j], [i + 1, j + 1], [i + 1, j], [i, j], [i, j + 1], [i + 1, j + 1]] : [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]; for (const [a, b] of t) { push(a, b); tint(...(o.cell ? [i, j] : [a, b])); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); let k = 0;
    return this.geo(g, () => { _c.setRGB(col[k], col[k + 1], col[k + 2]); k += 3; return _c.clone(); }, { vary: 0, ...o });
  }
  /** A corner without a direction gets the direction of the other corners, or of the face. Without this, it makes white dots. */
  mend() {
    const { p, n } = this, none = (i) => Math.abs(n[i]) + Math.abs(n[i + 1]) + Math.abs(n[i + 2]) < 1e-6;
    for (let i = 0; i < n.length; i += 9) {
      const bad = [i, i + 3, i + 6].filter(none); if (!bad.length) continue;
      const f = V(n[i] + n[i + 3] + n[i + 6], n[i + 1] + n[i + 4] + n[i + 7], n[i + 2] + n[i + 5] + n[i + 8]);
      if (f.lengthSq() < 1e-6) { f.set(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]).cross(V(p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2])); if (f.y < 0) f.negate(); }
      f.normalize(); if (!f.lengthSq()) f.set(0, 1, 0);
      for (const k of bad) { n[k] = f.x; n[k + 1] = f.y; n[k + 2] = f.z; }
    }
  }
  mesh(material) { this.mend(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); if (this.g) g.setAttribute('gloss', new T.Float32BufferAttribute(this.g, 1)); const m = new T.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m; }
}

/** One slope of a tile roof. (0,0) is the middle of the eave. The slope goes up and back (-z). */
export function tiles(b, { low, high, run, rise, hue = ['#c4553a', '#b94a34', '#d0654a', '#a94431', '#c96a4c'], w = 0.34, l = 0.42, sag = 0.12, lift = 0, liftPow = 4, gaps = [], only = null, thick = 0.1 }) {
  const cols = Math.round(low / w), rows = Math.max(3, Math.round(Math.hypot(run, rise) / l)); const per = 6; const tint = new Map();
  const at = (a, s, up) => { const half = mix(low, high, s) / 2; const x = (a * 2 - 1) * half; const curl = lift * Math.abs(a * 2 - 1) ** liftPow * (1 - s) ** 1.6; return [x, rise * s - sag * Math.sin(Math.PI * s) * rise * 0.6 + curl + up, -run * s + curl * 0.25]; };
  // A gap is a circle [column, row, radius], or a list of tiles { cells: [[column, row], ...] }.
  const gone = (i, j) => gaps.some((g) => (g.cells ? g.cells.some(([c, r]) => c === i && r === j) : (i - g[0]) ** 2 + (j - g[1]) ** 2 * 1.3 < g[2] * g[2]));
  const color = (a, s) => { const i = Math.min(cols - 1, Math.floor(a * cols + 1e-6)), j = Math.min(rows - 1, Math.floor(s * rows + 1e-6)); const k = i * 100 + j; if (!tint.has(k)) tint.set(k, C(hue[Math.floor(h2(i * 1.3 + low, j * 2.7 + 1) * hue.length)]).multiplyScalar(mix(0.88, 1.1, h2(i + 7, j * 3.1 + low)))); const f = s * rows - j; const g = a * cols - i; return tint.get(k).clone().multiplyScalar((0.72 + 0.28 * Math.sin(Math.PI * clamp(g))) * (f < 0.08 ? 1.08 : 1 - 0.18 * f)); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (only ? !only.some(([c, r]) => c === i && r === j) : gone(i, j)) continue;
    b.sheet(per, 1, (p, q) => { const a = (i + p) / cols, s = (j + q * 1.12) / rows; return at(a, Math.min(1, s), 0.045 + 0.085 * Math.sin(Math.PI * p) + 0.06 * (1 - q)); }, (p, q) => color((i + clamp(p, 0.001, 0.999)) / cols, (j + q * 0.9) / rows)); 
    b.sheet(per, 1, (p, q) => { const a = (i + p) / cols, s = j / rows; const h = 0.105 + 0.085 * Math.sin(Math.PI * p); const u = at(a, s, h * (1 - q) + (q ? -0.02 : 0)); return u; }, () => C('#8f3a2b'), { flip: true }); }
  if (only) return at;
  b.sheet(12, 6, (a, s) => at(a, s, 0), () => C('#7a4a30')); b.sheet(12, 6, (a, s) => at(a, s, -thick), () => C('#8a5a3a'), { flip: true });
  return at;
}
/** One slope of a roof of palm leaves. */
export function thatch(b, { low, high, run, rise, hue = ['#c9a25e', '#b98f4d', '#d8b572', '#a87f43'], sag = 0.1, layers = 6, belly = 0 }) {
  const at = (a, s, up) => { const half = mix(low, high, s) / 2; return [(a * 2 - 1) * half, rise * s - sag * Math.sin(Math.PI * s) + up, -run * s + belly * Math.sin(Math.PI * s)]; }; const L = Math.hypot(run, rise);
  b.sheet(24, 8, (a, s) => at(a, s, 0), () => C('#94713c')); b.sheet(12, 6, (a, s) => at(a, s, -0.12), () => C('#7d5c32'), { flip: true });
  for (let k = 0; k < layers; k++) { const s0 = k / layers, n = Math.round(mix(low, high, s0) * 11);
    for (let i = 0; i < n; i++) { const a = (i + rr(-0.4, 1.4)) / n; const s1 = s0 - rr(0.015, 0.09) / 1, w = rr(0.05, 0.1); const col = C(pickOf(hue)).multiplyScalar(rr(0.85, 1.12)); const top = Math.min(1, s0 + 1.35 / layers);
      const u = clamp(a, -0.012, 1.012); const p0 = at(u, s1, 0.1 + 0.04 * rnd() - (s1 < 0 ? 0.08 : 0)), p1 = at(u + rr(-0.01, 0.01), (s1 + top) / 2, 0.12), p2 = at(u, top, 0.035);
      b.sheet(2, 1, (t, q) => { const p = t < 0.4 ? p0 : t < 0.8 ? p1 : p2; return [p[0] + (q - 0.5) * w, p[1], p[2]]; }, (t) => col.clone().multiplyScalar(0.8 + 0.3 * t), { flip: true }); } }
  return at;
}
/** A round group of leaves. Each leaf looks away from the middle, so the light makes one soft shape. */
export function leaves(b, x, y, z, r, { n = 260, size = 0.26, low = '#2f6340', high = '#94b45a', squash = 0.82, core = true } = {}) { if (core) { n = Math.round(n * 2.1); size *= 0.68; }
  const a0 = C(low), a1 = C(high); const pos = [], nor = [], col = [];
  if (core) b.geo(new T.IcosahedronGeometry(r * 0.86, 2), (px, py) => a0.clone().lerp(a1, clamp(0.12 + py / r * 0.25)).multiplyScalar(0.8), { p: [x, y, z], s: [1, squash, 1], vary: 0 });
  for (let i = 0; i < n; i++) { const t = Math.acos(1 - 2 * (i + 0.5) / n), f = i * 2.39996 + rr(-0.2, 0.2); const d = V(Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)); if (d.y < -0.75) continue;
    const c = V(d.x * r, d.y * r * squash, d.z * r).multiplyScalar(rr(0.86, 1.06)); const u = V(rr(-1, 1), rr(-0.2, 1), rr(-1, 1)).cross(d).normalize(), w = d.clone().cross(u).addScaledVector(d, rr(0.05, 0.5)).normalize(); const s = size * rr(0.7, 1.25);
    const k = clamp(0.5 + d.y * 0.45 + rr(-0.16, 0.16)); const q = a0.clone().lerp(a1, k); const nn = d.clone().multiplyScalar(0.8).add(V(0, 0.35, 0)).normalize();
    for (const [e, g] of [[0, -0.1], [0.8, 0.45], [0, 1.15], [0, -0.1], [0, 1.15], [-0.8, 0.45]]) { pos.push(x + c.x + u.x * e * s * 0.42 + w.x * (g - 0.5) * s, y + c.y + u.y * e * s * 0.42 + w.y * (g - 0.5) * s, z + c.z + u.z * e * s * 0.42 + w.z * (g - 0.5) * s); nor.push(nn.x, nn.y, nn.z); col.push(q); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); let i = 0; b.geo(g, () => col[i++], { vary: 0 });
}
