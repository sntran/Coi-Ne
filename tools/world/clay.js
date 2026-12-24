// Smooth bodies. A body is a list of soft parts that flow into each other, as with clay.
//
// Each part is a distance function: a number less than 0 is in the part. The parts are joined with a soft minimum, and
// the surface (where the number is 0) becomes triangles. So a neck, a cheek, or a leg has no hard line at its start.

import { T, V, C, rnd, rr, clamp, mix } from './lib.js';

const len = Math.hypot;
/** The distance to an egg with three radii. */
const egg = (x, y, z, a, b, c) => { const k0 = len(x / a, y / b, z / c); if (k0 < 1e-6) return -Math.min(a, b, c); return (k0 * (k0 - 1)) / len(x / (a * a), y / (b * b), z / (c * c)); };

export class Clay {
  constructor() { this.parts = []; this.cuts = []; this.lo = [1e9, 1e9, 1e9]; this.hi = [-1e9, -1e9, -1e9]; }
  /**
   * A part from a function. box: [[x, y, z], [x, y, z]], where the part is.
   * k: how far it flows into the other parts. edge: how soft the change of the color is. gloss: see Build. hair: the length of the fur, 0 to 1 or more.
   */
  part(f, box, color, { k = 0.04, edge = 0.008, gloss = 0, hair = 1 } = {}) {
    this.parts.push({ f, lo: box[0], hi: box[1], color: typeof color === 'function' ? color : C(color), k, edge, gloss, hair });
    for (let a = 0; a < 3; a++) { this.lo[a] = Math.min(this.lo[a], box[0][a]); this.hi[a] = Math.max(this.hi[a], box[1][a]); }
    return this;
  }
  /** An egg. r: one radius, or three. turn: angles around x, y, z. */
  ball(p, r, color, o = {}) {
    const [a, b, c] = typeof r === 'number' ? [r, r, r] : r, R = Math.max(a, b, c), box = [p.map((q) => q - R), p.map((q) => q + R)];
    if (!o.turn) return this.part((x, y, z) => egg(x - p[0], y - p[1], z - p[2], a, b, c), box, color, o);
    const e = new T.Matrix4().makeRotationFromEuler(new T.Euler(...o.turn, 'YXZ')).elements;
    return this.part((x, y, z) => { x -= p[0]; y -= p[1]; z -= p[2]; return egg(e[0] * x + e[1] * y + e[2] * z, e[4] * x + e[5] * y + e[6] * z, e[8] * x + e[9] * y + e[10] * z, a, b, c); }, box, color, o);
  }
  /** A line of points [x, y, z, radius]: an arm, a leg, or a tail. flat: the thickness in z, for an ear. */
  limb(pts, color, o = {}) {
    const R = Math.max(...pts.map((q) => q[3])), box = [0, 1].map((e) => [0, 1, 2].map((a) => (e ? Math.max(...pts.map((q) => q[a])) + R : Math.min(...pts.map((q) => q[a])) - R)));
    const seg = pts.slice(1).map((q, i) => { const p = pts[i], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; return [p, d, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9, q[3] - p[3]]; }), f = 1 / (o.flat || 1);
    return this.part((x, y, z) => {
      let best = 1e9;
      for (const [p, d, l, dr] of seg) { const X = x - p[0], Y = y - p[1], Z = z - p[2], t = clamp((X * d[0] + Y * d[1] + Z * d[2]) / l); const q = len(X - d[0] * t, Y - d[1] * t, (Z - d[2] * t) * f) - p[3] - dr * t; if (q < best) best = q; }
      return best;
    }, box, color, o);
  }
  /** Take a part away. color: the color of the inner side. */
  cut(f, color = null, { k = 0.01, edge = 0.006, gloss = 0, hair = 0 } = {}) { this.cuts.push({ f, color: color && C(color), k, edge, gloss, hair }); return this; }
  cutBall(p, r, color, o) { const [a, b, c] = typeof r === 'number' ? [r, r, r] : r; return this.cut((x, y, z) => egg(x - p[0], y - p[1], z - p[2], a, b, c), color, o); }

  /** The distance from a point to the surface. With out, also the color, the gloss, and the length of the fur. */
  at(x, y, z, out = null) {
    let d = 1e3;
    for (const q of this.parts) {
      const bx = Math.max(q.lo[0] - x, x - q.hi[0], 0), by = Math.max(q.lo[1] - y, y - q.hi[1], 0), bz = Math.max(q.lo[2] - z, z - q.hi[2], 0), far = len(bx, by, bz);
      if (far > q.k + 0.03) { if (far < d) d = far; continue; }
      const e = q.f(x, y, z);
      if (out) {
        const h = d > 500 ? 1 : clamp(0.5 + (0.5 * (d - e)) / q.edge);
        if (h > 0) { const c = typeof q.color === 'function' ? q.color(x, y, z) : q.color; out.r = mix(out.r, c.r, h); out.g = mix(out.g, c.g, h); out.b = mix(out.b, c.b, h); out.gloss = mix(out.gloss, q.gloss, h); out.hair = mix(out.hair, q.hair, h); }
      }
      const h = clamp(0.5 + (0.5 * (d - e)) / q.k); d = mix(d, e, h) - q.k * h * (1 - h);
    }
    for (const q of this.cuts) {
      const e = -q.f(x, y, z); if (e < d - q.k * 2 - 0.02) continue;
      if (out && q.color) { const h = clamp(0.5 + (0.5 * (e - d)) / q.edge); if (h > 0) { out.r = mix(out.r, q.color.r, h); out.g = mix(out.g, q.color.g, h); out.b = mix(out.b, q.color.b, h); out.gloss = mix(out.gloss, q.gloss, h); out.hair = mix(out.hair, q.hair, h); } }
      const h = clamp(0.5 - (0.5 * (d - e)) / q.k); d = mix(d, e, h) + q.k * h * (1 - h);
    }
    return d;
  }
  /** The direction away from the surface. */
  way(x, y, z, e = 0.004) { const n = [this.at(x + e, y, z) - this.at(x - e, y, z), this.at(x, y + e, z) - this.at(x, y - e, z), this.at(x, y, z + e) - this.at(x, y, z - e)], l = len(...n) || 1; return n.map((q) => q / l); }
  /** The point on the front (+z) of the body at (x, y). out: how far before the surface. */
  front(x, y, out = 0, from = null) { let z = from ?? this.hi[2] + 0.05; for (let i = 0; i < 90; i++) { const d = this.at(x, y, z); if (d < 0.0005) break; z -= Math.max(0.0006, d * 0.7); } return [x, y, z + out]; }

  /** The surface as triangles. step: the size of one cell. tint(point, normal, look): a last change of the color. */
  mesh(step, tint = null) {
    const pad = step * 3, lo = this.lo.map((q) => q - pad), n = this.hi.map((q, a) => Math.ceil((q + pad - lo[a]) / step) + 1), [nx, ny, nz] = n;
    const val = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), B = 5, live = [];
    // First a few points, to find the blocks near the surface. Then all the points of these blocks.
    for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) if (Math.abs(this.at(lo[0] + (i + B / 2) * step, lo[1] + (j + B / 2) * step, lo[2] + (k + B / 2) * step)) < step * B * 1.35 + 0.01) live.push([i, j, k]);
    const done = new Uint8Array(val.length);
    for (const [i0, j0, k0] of live) for (let k = k0; k <= Math.min(nz - 1, k0 + B); k++) for (let j = j0; j <= Math.min(ny - 1, j0 + B); j++) for (let i = i0; i <= Math.min(nx - 1, i0 + B); i++) { const q = id(i, j, k); if (!done[q]) { done[q] = 1; val[q] = this.at(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step); } }
    // One point for each cell that the surface goes through (surface nets).
    const spot = new Int32Array(val.length).fill(-1), P = [], tri = [];
    const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (const [i0, j0, k0] of live) for (let k = k0; k < Math.min(nz - 1, k0 + B); k++) for (let j = j0; j < Math.min(ny - 1, j0 + B); j++) for (let i = i0; i < Math.min(nx - 1, i0 + B); i++) {
      const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => val[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]); const inside = c.filter((q) => q < 0).length; if (!inside || inside === 8) continue;
      let X = 0, Y = 0, Z = 0, m = 0;
      for (const [a, b] of edges) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); X += mix(a & 1, b & 1, t); Y += mix((a >> 1) & 1, (b >> 1) & 1, t); Z += mix(a >> 2, b >> 2, t); m++; }
      spot[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + X / m) * step, lo[1] + (j + Y / m) * step, lo[2] + (k + Z / m) * step);
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; tri.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d])); };
    for (const [i0, j0, k0] of live) for (let k = Math.max(1, k0); k < Math.min(nz - 1, k0 + B); k++) for (let j = Math.max(1, j0); j < Math.min(ny - 1, j0 + B); j++) for (let i = Math.max(1, i0); i < Math.min(nx - 1, i0 + B); i++) {
      const a = val[id(i, j, k)] < 0;
      if (a !== val[id(i + 1, j, k)] < 0) quad(spot[id(i, j - 1, k - 1)], spot[id(i, j, k - 1)], spot[id(i, j, k)], spot[id(i, j - 1, k)], !a);
      if (a !== val[id(i, j + 1, k)] < 0) quad(spot[id(i - 1, j, k - 1)], spot[id(i - 1, j, k)], spot[id(i, j, k)], spot[id(i, j, k - 1)], !a);
      if (a !== val[id(i, j, k + 1)] < 0) quad(spot[id(i - 1, j - 1, k)], spot[id(i, j - 1, k)], spot[id(i, j, k)], spot[id(i - 1, j, k)], !a);
    }
    const count = P.length / 3, N = new Float32Array(P.length), K = new Float32Array(P.length), G = new Float32Array(count), H = new Float32Array(count), look = {};
    for (let q = 0; q < count; q++) {
      const p = [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]];
      for (let t = 0; t < 2; t++) { const d = clamp(this.at(...p), -step, step), w = this.way(...p, step * 0.4); for (let a = 0; a < 3; a++) p[a] -= w[a] * d; }
      const w = this.way(...p, step * 0.8); look.r = look.g = look.b = look.gloss = 0; look.hair = 1; this.at(...p, look); if (tint) tint(p, w, look);
      for (let a = 0; a < 3; a++) { P[q * 3 + a] = p[a]; N[q * 3 + a] = w[a]; } K[q * 3] = look.r; K[q * 3 + 1] = look.g; K[q * 3 + 2] = look.b; G[q] = look.gloss; H[q] = look.hair;
    }
    return { P, N, K, G, H, tri };
  }
}

/** Put a surface into a set of shapes. */
export function stamp(b, { P, N, K, G, tri }) {
  const m = b.m, nm = new T.Matrix3().getNormalMatrix(m), v = V(0, 0, 0), n = P.length / 3, p2 = new Float32Array(P.length), n2 = new Float32Array(P.length), flip = m.determinant() < 0;
  for (let q = 0; q < n; q++) { v.set(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]).applyMatrix4(m); p2.set([v.x, v.y, v.z], q * 3); v.set(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]).applyMatrix3(nm).normalize(); n2.set([v.x, v.y, v.z], q * 3); }
  if (!b.g && G.some((q) => q)) b.glossy();
  for (let t = 0; t < tri.length; t += 3) for (const e of flip ? [0, 2, 1] : [0, 1, 2]) { const q = tri[t + e]; b.p.push(p2[q * 3], p2[q * 3 + 1], p2[q * 3 + 2]); b.n.push(n2[q * 3], n2[q * 3 + 1], n2[q * 3 + 2]); b.c.push(K[q * 3], K[q * 3 + 1], K[q * 3 + 2]); if (b.g) b.g.push(G[q]); }
}

/** For a far view there are fewer hairs, and each of them is thicker. */
let thick = 1;
export const setHair = (k) => { thick = k; };

/**
 * Fur on a surface. n: the number of hairs. long: the length, or a function (point, normal). flow(point): where the hair goes.
 * stand: 1 for hair that stands up, 0 for hair that lies flat.
 */
export function fur(b, { P, N, K, H, tri }, { n = 20000, long = 0.04, wide = 0.007, flow = () => [0, -0.4, -1], stand = 0.35, mess = 0.25, tip = 1.1, root = 0.82 } = {}) {
  const sum = new Float32Array(tri.length / 3), a = V(0, 0, 0), e1 = V(0, 0, 0), e2 = V(0, 0, 0); let all = 0;
  const get = (v, A, q) => v.set(A[q * 3], A[q * 3 + 1], A[q * 3 + 2]);
  for (let t = 0; t < sum.length; t++) { const [i, j, k] = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]]; get(a, P, i); get(e1, P, j).sub(a); get(e2, P, k).sub(a); all += e1.cross(e2).length() * ((H[i] + H[j] + H[k]) / 3 > 0.02 ? 1 : 0); sum[t] = all; }
  if (!all) return;
  const m = b.m, nm = new T.Matrix3().getNormalMatrix(m), p0 = V(0, 0, 0), p1 = V(0, 0, 0), p2 = V(0, 0, 0), w = V(0, 0, 0), d = V(0, 0, 0), f = V(0, 0, 0), u = V(0, 0, 0), s = V(0, 0, 0);
  const put = (p, side, W, nn, c, k) => { a.copy(p).addScaledVector(u, side * W).applyMatrix4(m); b.p.push(a.x, a.y, a.z); b.n.push(nn.x, nn.y, nn.z); b.c.push(c[0] * k, c[1] * k, c[2] * k); if (b.g) b.g.push(0); };
  for (let i = 0; i < n; i++) {
    const want = rnd() * all; let x = 0, y = sum.length - 1; while (x < y) { const h = (x + y) >> 1; if (sum[h] < want) x = h + 1; else y = h; }
    let r1 = rnd(), r2 = rnd(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; } const r0 = 1 - r1 - r2, q = [tri[x * 3], tri[x * 3 + 1], tri[x * 3 + 2]];
    const on = (A, o) => A[q[0] * 3 + o] * r0 + A[q[1] * 3 + o] * r1 + A[q[2] * 3 + o] * r2; const hair = H[q[0]] * r0 + H[q[1]] * r1 + H[q[2]] * r2; if (hair < 0.05) continue;
    p0.set(on(P, 0), on(P, 1), on(P, 2)); w.set(on(N, 0), on(N, 1), on(N, 2)).normalize(); const c = [on(K, 0), on(K, 1), on(K, 2)].map((v) => v * rr(0.9, 1.08));
    const L = (typeof long === 'function' ? long([p0.x, p0.y, p0.z], w) : long) * hair * rr(0.7, 1.15); if (L < 0.002) continue;
    f.set(...flow([p0.x, p0.y, p0.z], w)); f.addScaledVector(w, -f.dot(w)).normalize(); d.copy(f).multiplyScalar(1 - stand).addScaledVector(w, stand); d.x += rr(-mess, mess); d.y += rr(-mess, mess); d.z += rr(-mess, mess); d.normalize();
    u.crossVectors(w, d); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); p1.copy(p0).addScaledVector(d, L * 0.55); p2.copy(p1).addScaledVector(d, L * 0.3).addScaledVector(f, L * 0.22);
    s.copy(w).multiplyScalar(0.86).addScaledVector(d, 0.2).applyMatrix3(nm).normalize(); s.x += rr(-0.12, 0.12); s.y += rr(-0.12, 0.12); s.normalize();
    const W = wide * thick * rr(0.75, 1.25) * 0.5;
    put(p0, -1, W, s, c, root); put(p0, 1, W, s, c, root); put(p1, 1, W * 0.8, s, c, 1); put(p0, -1, W, s, c, root); put(p1, 1, W * 0.8, s, c, 1); put(p1, -1, W * 0.8, s, c, 1); put(p1, -1, W * 0.8, s, c, 1); put(p1, 1, W * 0.8, s, c, 1); put(p2, 0, 0, s, c, tip);
  }
}
