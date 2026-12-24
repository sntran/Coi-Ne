// The picture of Cây mai Tết (js/games/tet.js): the tree with its leaves, buds, and flowers, the visitors, the things that
// hang on the tree, the water, and the leaves and petals in the air. One canvas draws all of them over the picture of the yard.
//
// The pictures are 3D toys (tools/world/tet-game.js). data/world.json tells where each leaf is on the picture of the bare tree.
// Lengths here are in units of the models: the pot is about 1 wide. U is the number of pixels for one unit.

import { worldData, worldFile } from './scene.js';
import { seeded } from '../logic/random.js';
import { SPOTS, HIDDEN, guests, look } from '../logic/tet.js';

/** The size of the view of each picture in units, and the height of the ground in it (0 is the top, 1 is the lower edge). */
const FIGURES = {
  ladybug: [1.12, 0.82], snail: [1.16, 0.83], butterfly: [1.15, 0.5], sparrow: [1.1, 0.88], dragonfly: [1.35, 0.5], frog: [1.25, 0.87], mantis: [1.15, 0.92],
  rooster: [1.35, 0.9], goat: [1.5, 0.94], soi: [1.35, 0.9], jar: [1.3, 0.88],
};
/** The view of a twig: its size, and where the twig begins. The same for a thing on its cord. */
const TWIG = { size: 0.62, at: 0.774 };
const CORD = { size: 0.66, at: 0.083 };
/** The bowl of the dipper is at the left of its picture. */
const DIPPER = { size: 1.3, x: 0.3, y: 0.56 };
const KINDS = { leaf: [5, 1], green: [3, 1.45], gold: [3, 1.45], bloom: [4, 1.22] };
/**
 * Where the visitors are: [how far to the side, how far down from the foot of the tree, size]. The side is a part of the free
 * width, from 0 (left) to 1 (right). With 'tree', the first two numbers are units from the foot of the tree.
 */
const PLACES = {
  tall: { jar: [0.16, 0.2, 0.82], soi: [0.85, 0.16, 0.78], rooster: [0.14, 0.82, 0.62], frog: [0.42, 0.62, 0.46], goat: [0.78, 0.86, 0.72], snail: ['tree', -0.36, -0.44, 0.34], ladybug: ['tree', 0.12, -1.02, 0.26] },
  wide: { jar: [0.17, 0.1, 0.95], soi: [0.78, 0.08, 0.92], rooster: [0.06, 0.2, 0.74], frog: [0.29, 0.24, 0.5], goat: [0.93, 0.2, 0.92], snail: ['tree', -0.42, -0.38, 0.34], ladybug: ['tree', 0.12, -0.86, 0.26] },
};
/** On a tall screen, the small camera picture is at the right below the tree. So the visitors in front stand more to the left. */
const BESIDE_CAMERA = { rooster: [0.12, 0.98, 0.58], frog: [0.36, 0.72, 0.42], goat: [0.57, 1, 0.66] };
/** These visitors sit on a branch. The number is a part of the crown, from the left. */
const ON_BRANCH = { sparrow: 0.2, mantis: 0.68 };
const BRANCH_SIZE = { sparrow: 0.42, mantis: 0.44 };
const FLYING = { butterfly: 0.46, dragonfly: 0.52 };

const COLORS = ['gold', 'light', 'water', 'spray'];
const AWAKE_MS = 1100;
const COME_MS = 1500;
const OPEN_MS = 620;
/** A gust of wind: it comes again after this time, it moves a twig for this time, and it needs this time to go over the screen (ms). */
const GUST = { every: 7000, lasts: 1500, over: 2600 };
/** With no frame for this time, the app was in the background. */
const AWAY_MS = 1000;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** A quick start, a little too far, and back. */
const spring = (t) => (t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2);

const images = new Map();
function image(name) {
  let img = images.get(name);
  if (!img) {
    img = Object.assign(new Image(), { src: worldFile(`tet-${name}`) });
    images.set(name, img);
  }
  return img;
}
const isReady = (img) => img.complete && img.naturalWidth > 0;

/** Join two parts of the canvas when one larger part is less work than the two. */
function joinParts(parts) {
  const area = (p) => (p.x1 - p.x0) * (p.y1 - p.y0), out = [];
  for (let p of parts) {
    for (let i = 0; i < out.length;) {
      const q = out[i], both = { x0: Math.min(p.x0, q.x0), y0: Math.min(p.y0, q.y0), x1: Math.max(p.x1, q.x1), y1: Math.max(p.y1, q.y1) };
      if (area(both) <= (area(p) + area(q)) * 1.1) { p = both; out.splice(i, 1); i = 0; } else i++;
    }
    out.push(p);
  }
  return out;
}

/** The single leaves of a twig on the ground around the pot: [side, down, turn, which leaf, size]. */
const pile = Array.from({ length: SPOTS }, (_, i) => {
  const rand = seeded(90 + i);
  return Array.from({ length: 3 }, () => { const side = rand() < 0.5 ? -1 : 1; return [side * (0.42 + rand() ** 1.4 * 1.05), -0.12 + rand() * 0.42, rand() * 6.3, 1 + Math.floor(rand() * 3), 0.8 + rand() * 0.45]; });
});

/** @param {boolean} [options.small] only the tree, for a small picture */
export function tetView(canvas, { small = false } = {}) {
  const g = canvas.getContext('2d'), style = getComputedStyle(canvas), color = Object.fromEntries(COLORS.map((c) => [c, style.getPropertyValue(`--tt-${c}`).trim()]));
  let W = 0, H = 0, dpr = 1, U = 100, layout = 'tall', tree = null, foot = { x: 0, y: 0 }, box = null, points = [], free = [0, 0];
  let sprites = new Map();
  const spots = Array.from({ length: SPOTS }, (_, i) => ({ turn: 0, v: 0, size: null, kind: null, since: -1e9, late: (i * 37) % 11 }));
  const awake = new Map(), came = new Map(), left = new Map();
  let bits = [], swept = null;

  /** A picture at its size on the screen, with a soft shadow under it. back: a leaf or a flower behind the tree is darker. */
  function sprite(name, size, { shadow = 0, back = false } = {}) {
    const px = Math.max(8, Math.round(size * dpr)), key = `${name}|${px}|${shadow}|${back}`;
    let s = sprites.get(key);
    if (s) return s;
    const img = image(name);
    if (!isReady(img)) return null;
    const pad = Math.ceil(px * 0.08);
    s = Object.assign(document.createElement('canvas'), { width: px + pad * 2, height: px + pad * 2 });
    const q = s.getContext('2d');
    q.imageSmoothingQuality = 'high';
    if (shadow) { q.shadowColor = `rgb(40 30 20 / ${shadow})`; q.shadowBlur = px * 0.035; q.shadowOffsetY = px * 0.03; }
    q.drawImage(img, pad, pad, px, px);
    if (back) { q.shadowColor = 'transparent'; q.globalCompositeOperation = 'source-atop'; q.fillStyle = back === 'leaf' ? 'rgb(38 44 30 / 0.26)' : 'rgb(150 84 0 / 0.24)'; q.fillRect(0, 0, s.width, s.height); }
    s.pad = pad; s.px = px; s.id = key;
    sprites.set(key, s);
    return s;
  }
  // Each frame makes a list of what is on the screen, from the back to the front. Only the parts of the canvas where the list
  // is not the same as before are drawn again, so that the device has time for the camera.
  let list = [], shown = null, last = 0;
  // A device can clear the canvas while the app is in the background. Then all the parts must be drawn again.
  canvas.addEventListener('contextrestored', () => { sprites = new Map(); shown = null; });
  /** A small movement that nobody sees must not draw a part again. So the numbers go in steps. */
  const steps = (v, step) => Math.round(v / step) * step;
  /** Put a sprite into the list, with its fixed point (ax, ay: parts of the picture) at a place. */
  function put(s, x, y, ax, ay, { turn = 0, sx = 1, sy = 1, alpha = 1 } = {}) {
    if (!s || alpha <= 0.01) return;
    x = steps(x, 0.25); y = steps(y, 0.25); turn = steps(turn, 0.005); sx = steps(sx, 0.004); sy = steps(sy, 0.004); alpha = steps(alpha, 0.03);
    const l = -s.pad - s.px * ax, u = -s.pad - s.px * ay, c = Math.cos(turn), n = Math.sin(turn);
    const xs = [l * sx, (l + s.width) * sx], ys = [u * sy, (u + s.height) * sy], px = [], py = [];
    for (const a of xs) for (const b of ys) { px.push(x + (a * c - b * n) / dpr); py.push(y + (a * n + b * c) / dpr); }
    list.push({
      key: `${s.id}|${x}|${y}|${turn.toFixed(3)}|${sx.toFixed(3)}|${sy.toFixed(3)}|${alpha.toFixed(2)}`,
      x0: Math.min(...px), y0: Math.min(...py), x1: Math.max(...px), y1: Math.max(...py),
      draw() { g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.scale(sx / dpr, sy / dpr); g.globalAlpha = Math.min(1, alpha); g.drawImage(s, l, u); g.restore(); },
    });
  }
  /** Draw the parts of the canvas where something changed. */
  function show() {
    const now = new Map(list.map((o) => [o.key, o]));
    let parts = [];
    if (!shown) parts = [{ x0: 0, y0: 0, x1: W, y1: H }];
    else {
      const add = (o) => parts.push({ x0: Math.max(0, Math.floor(o.x0) - 1), y0: Math.max(0, Math.floor(o.y0) - 1), x1: Math.min(W, Math.ceil(o.x1) + 1), y1: Math.min(H, Math.ceil(o.y1) + 1) });
      for (const [key, o] of now) if (!shown.has(key)) add(o);
      for (const [key, o] of shown) if (!now.has(key)) add(o);
      parts = joinParts(parts.filter((p) => p.x1 > p.x0 && p.y1 > p.y0));
    }
    shown = now;
    for (const p of parts) {
      g.save();
      g.beginPath(); g.rect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); g.clip();
      g.clearRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
      for (const o of list) if (o.x0 < p.x1 && o.x1 > p.x0 && o.y0 < p.y1 && o.y1 > p.y0) o.draw();
      g.restore();
    }
  }

  /** Measure. top: the leaves are below this line. side: the free part begins here. start: the leaves are at the right of this line. camera: the size of the small camera picture at the right: its width on a wide screen, and its height on a tall screen. */
  function size(w, h, { top = 0, side = 0, start = 0, camera = 0 } = {}) {
    if (w === W && h === H && box?.camera === camera && box?.top === top && box?.start === start) return false;
    W = w; H = h; dpr = Math.min(small ? 1 : 2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    layout = small || H > W ? 'tall' : 'wide';
    tree = worldData().tet.tree[layout];
    const [tw, th] = tree.size, fy = tree.foot[1] / 100, high = fy - Math.min(...tree.spots.map((s) => s[1])) / 100;
    if (small) { U = Math.min((W * 1.02) / tw, (H * 0.965) / (high * th + 0.62)); foot = { x: W / 2, y: H * 0.965 }; }
    else if (layout === 'tall') { const y = camera ? H - camera - H * 0.03 : H * 0.82; U = Math.min((W * 1.03) / tw, (y - top) / (high * th + 0.42)); foot = { x: W / 2, y: Math.min(y, H - U * 0.98) }; }
    else { U = Math.min((W * 0.7) / tw, (H * 0.88) / (th * fy)); foot = { x: (Math.max(start, camera ? 0 : 20) + W - Math.max(20, camera)) / 2, y: Math.min(H * 0.93, Math.max(H * 0.84, U * th * fy + H * 0.05)) }; }
    box = { x: foot.x - (tree.foot[0] / 100) * tw * U, y: foot.y - fy * th * U, w: tw * U, h: th * U, camera, top, start };
    free = [side, W - (layout === 'wide' ? camera : 0)];
    points = tree.spots.map(([x, y, turn, near]) => ({ x: box.x + (x / 100) * box.w, y: box.y + (y / 100) * box.h, turn: 1.05 * Math.sin((turn * Math.PI) / 360), near }));
    sprites = new Map();
    shown = null;
    return true;
  }

  const crown = () => ({ x: foot.x, y: box.y + box.h * 0.36, rx: box.w * 0.44, ry: box.h * 0.33 });
  const potAt = () => ({ x: foot.x, y: box.y + (tree.pot[1] / 100) * box.h });
  /** The place where a visitor stands: its foot, its size, and if it is in front of the tree. */
  function standing(id) {
    const at = (layout === 'tall' && box.camera && BESIDE_CAMERA[id]) || PLACES[layout][id];
    if (at) return at[0] === 'tree' ? { x: foot.x + at[1] * U, y: foot.y + at[2] * U, s: at[3] } : { x: free[0] + (free[1] - free[0]) * at[0], y: Math.min(H - 6, foot.y + at[1] * U), s: at[2], ground: true };
    if (id in ON_BRANCH) {
      const c = crown(), x = c.x + (ON_BRANCH[id] - 0.5) * 2 * c.rx, i = points.reduce((a, p, k) => (Math.hypot(p.x - x, p.y - c.y) < Math.hypot(points[a].x - x, points[a].y - c.y) ? k : a), 0);
      return { x: points[i].x, y: points[i].y + U * 0.03, s: BRANCH_SIZE[id] };
    }
    return { x: foot.x, y: foot.y, s: 0.5 };
  }
  const isAwake = (id, now) => now - (awake.get(id) ?? -1e9) < AWAKE_MS;
  /** The place of a visitor now, and the picture that shows. */
  function figure(id, now) {
    const [view, ground] = FIGURES[id], still = calm(), up = isAwake(id, now), a = (now - (awake.get(id) ?? 0)) / AWAKE_MS, t = clamp((now - (came.get(id) ?? -1e9)) / COME_MS);
    if (id in FLYING) {
      const c = crown(), q = still ? 0 : now / 1000, bee = id === 'butterfly' ? 0 : 2.4, wide = c.rx * (id === 'butterfly' ? 0.92 : 1.06);
      const x = c.x + Math.sin(q * 0.32 + bee) * wide, y = c.y + Math.sin(q * 0.61 + bee * 2) * c.ry * 0.8 + Math.sin(q * 3.1) * U * 0.05;
      const far = 1 - spring(t), s = FLYING[id] * (up ? 1 + 0.25 * Math.sin(a * Math.PI) : 1);
      return { x: x + far * W * 0.7, y: y - far * H * 0.3 - (up ? Math.sin(a * Math.PI) * U * 0.25 : 0), s, view, ground, turn: Math.cos(q * 0.32 + bee) * 0.16, flip: false, state: still ? 'a' : Math.floor(now / (id === 'butterfly' ? 150 : 90)) % 2 ? 'b' : 'a' };
    }
    const p = standing(id), hops = t < 1 ? Math.abs(Math.sin(t * Math.PI * 4)) * (1 - t) : 0, from = p.x < foot.x ? -1 : 1;
    const high = up ? Math.abs(Math.sin(a * Math.PI * 2)) * 0.16 * (id === 'ladybug' || id === 'snail' ? 0.5 : 1) : 0, breathe = still ? 0 : Math.sin(now / 620 + p.x) * 0.012;
    const state = id === 'soi' ? (up ? 'b' : 'a') : id === 'snail' ? (up ? 'b' : 'a') : up || (t > 0 && t < 1) ? 'b' : 'a';
    return { x: p.x + from * (1 - t) ** 1.6 * W * 0.4, y: p.y - (high + hops * 0.22) * U * p.s * 1.6, s: p.s, view, ground, turn: 0, squash: breathe, state, floor: p.y, front: p.ground && p.y > foot.y + U * 0.12 };
  }
  function drawFigure(id, now, name = id) {
    const f = figure(id, now);
    put(sprite(`${name}-${f.state}`, f.view * f.s * U), f.x, f.y, 0.5, f.ground, { turn: f.turn, sx: 1 - (f.squash || 0), sy: 1 + (f.squash || 0) });
  }

  // ---- Small things in the air ----

  const bit = (o) => { if (bits.length < 300) bits.push({ age: 0, life: 1, vx: 0, vy: 0, fall: 0, turn: 0, spin: 0, size: 0.1, ...o }); };
  function drawBits(dt) {
    bits = bits.filter((b) => (b.age += dt) < b.life);
    for (const b of bits) {
      const t = b.age / b.life;
      if (b.leaf) {
        // A leaf goes down from side to side, and lies at its place on the ground.
        const q = t * t * (3 - 2 * t), x = b.x + (b.to.x - b.x) * q + Math.sin(b.age * 4.2 + b.spin) * U * 0.13 * (1 - t), y = b.y + (b.to.y - b.y) * (0.35 * t + 0.65 * t * t) - Math.sin(Math.min(1, t * 4) * Math.PI) * U * 0.08;
        put(sprite(`one-${b.leaf}`, 0.34 * b.size * U, { shadow: 0.25 }), x, y, 0.5, 0.5, { turn: b.turn + Math.sin(b.age * 4.2 + b.spin) * 0.7 * (1 - t), sx: 0.45 + 0.55 * Math.abs(Math.cos(b.age * 3 * (1 - t) + b.spin * (1 - t))) });
      } else {
        b.vy += b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        const alpha = clamp((1 - t) * 3);
        if (b.petal) put(sprite('petal', 0.2 * b.size * U), b.x + Math.sin(b.age * 2.6 + b.spin) * U * 0.12, b.y, 0.5, 0.5, { turn: b.turn + b.age * b.spin, sx: 0.3 + 0.7 * Math.abs(Math.cos(b.age * 2.1 + b.spin)), alpha });
        else {
          const r = b.size * U * (b.star ? 1 - t * 0.6 : 1), { x, y } = b, turn = b.star ? b.turn + b.age * 3 : Math.atan2(b.vx, -b.vy);
          list.push({
            key: `bit|${x}|${y}|${b.age}`, x0: x - r, y0: y - r, x1: x + r, y1: y + r,
            draw() {
              g.save(); g.globalAlpha = alpha; g.fillStyle = color[b.color]; g.translate(x, y); g.rotate(turn); g.beginPath();
              if (b.star) for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.34 : r, a = (i * Math.PI) / 4; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } else g.ellipse(0, 0, r * 0.7, r, 0, 0, 6.29);
              g.fill(); g.restore();
            },
          });
        }
      }
    }
  }
  const any = (n) => (Math.random() - 0.5) * 2 * n;
  function sparkle(x, y, n = 6, far = 0.3, tint = 'gold') {
    for (let i = 0; i < (calm() ? Math.ceil(n / 3) : n); i++) { const a = Math.random() * 6.28, v = U * far * (1 + Math.random() * 2.4); bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - U * 0.2, fall: U * 0.5, life: 0.5 + Math.random() * 0.4, size: 0.03 + Math.random() * 0.045, color: tint, star: true, turn: a }); }
  }
  function petals(x, y, n = 3, wide = 0.1) {
    for (let i = 0; i < n; i++) bit({ x: x + any(wide) * U, y: y + any(wide * 0.5) * U, vx: any(0.25) * U, vy: (0.25 + Math.random() * 0.3) * U, life: 2.6 + Math.random() * 2, size: 0.5 + Math.random() * 0.45, petal: true, turn: Math.random() * 6, spin: any(2) });
  }

  // ---- The tree ----

  /** Move the twigs near a place: the branch shakes. */
  function nudge(p, force = 1, reach = 0.75) {
    points.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.y - p.y) / U; if (d < reach) spots[i].v += any(1) * 0.6 * force + (q.x < p.x ? -1 : 1) * 2.4 * force * (1 - d / reach); });
  }

  /** The wind goes over the tree from the left to the right, and only the twigs in it move. */
  function gust(p, now) {
    const t = ((now - (p.x / W) * GUST.over) % GUST.every) / GUST.lasts;
    return t > 0 && t < 1 ? Math.sin(t * Math.PI) * Math.sin(t * Math.PI * 4) * 0.075 : 0;
  }
  function drawSpot(i, state, now, held, still) {
    const p = points[i], s = spots[i], want = look(state, i), back = p.near < 3, [count, big] = KINDS[want.kind];
    if (s.kind !== want.kind) { if (s.kind) { s.since = now + (want.kind === 'bloom' || s.kind === 'leaf' ? 0 : s.late * 70); s.before = { kind: s.kind, size: s.size }; } s.kind = want.kind; if (s.size === null) s.size = want.size; }
    const wind = small || still ? 0 : gust(p, now), near = 0.93 + p.near * 0.017;
    const waits = now < s.since, kind = waits ? s.before.kind : want.kind, [n, scale] = waits ? KINDS[kind] : [count, big], grow = waits ? 1 : 0.25 + 0.75 * spring((now - s.since) / OPEN_MS);
    let { x, y } = p, turn = p.turn + s.turn + wind, long = 1;
    if (held && kind === 'leaf') {
      // The hand pulls the twig: the branch bends to it, and the leaf gets longer.
      const dx = held.x - p.x, dy = held.y - p.y, d = Math.hypot(dx, dy), to = Math.atan2(dx, -dy), part = clamp(d / (U * 0.3));
      let by = to - turn; by = Math.atan2(Math.sin(by), Math.cos(by));
      turn += by * part; x += dx * 0.2; y += dy * 0.2; long = 1 + Math.min(0.45, (d / U) * 0.6);
    }
    const S = TWIG.size * scale * s.size * near * grow * U;
    // The sprite has one size for each step of the growth, so that the canvas does not make a new picture in each frame.
    const step = Math.max(0.1, Math.ceil(s.size * grow * 12) / 12);
    const pic = sprite(`${kind}-${1 + (i * 3 + (i >> 2)) % n}`, TWIG.size * scale * near * step * U, { shadow: back ? 0 : 0.28, back: back && (kind === 'leaf' ? 'leaf' : 'flower') }), fit = S / (TWIG.size * scale * near * step * U);
    put(pic, x, y, 0.5, TWIG.at, { turn, sx: fit / Math.sqrt(long), sy: fit * long });
  }
  const hangPoint = (i) => ({ x: points[i].x, y: points[i].y - U * 0.02 });

  function drawGround(state, now) {
    // The leaves on the ground stay for some days. Then they are gone.
    const to = state.grown < 13 ? 0 : 1;
    swept = swept === null ? to : swept + (to - swept) * 0.03;
    if (swept < 0.02) return;
    const alpha = swept > 0.98 ? 1 : swept;
    for (const i of state.pulled) if (now >= (left.get(i) ?? 0)) for (const [dx, dy, turn, k, s] of pile[i]) put(sprite(`one-${k}`, 0.34 * s * U, { shadow: 0.25 }), foot.x + dx * U, foot.y + dy * U, 0.5, 0.5, { turn, sx: 0.8, alpha });
  }

  const me = {
    size,
    get U() { return U; },
    get foot() { return foot; },
    get layout() { return layout; },
    points: () => points,
    crown, potAt, standing, sparkle, petals, nudge,
    /** The middle of a visitor, for a touch. */
    middleOf(id, now) { const f = figure(id, now); return { x: f.x, y: f.y - (f.ground - 0.5) * f.view * f.s * U, r: Math.max(44, f.view * f.s * U * 0.36) }; },
    hangPoint,
    wake(id, now) { awake.set(id, now); },
    isAwake,
    arrive(id, now) { came.set(id, now); awake.set(id, now + COME_MS * 0.8); },
    /** A twig goes off the tree at a place: its leaves go down to the ground. */
    drop(i, at, now) {
      left.set(i, now + 2300);
      for (const [dx, dy, turn, k, s] of pile[i]) bit({ leaf: k, x: at.x + any(0.12) * U, y: at.y + any(0.1) * U, to: { x: foot.x + dx * U, y: foot.y + dy * U }, turn, spin: any(3), life: calm() ? 0.6 : 1.6 + Math.random() * 0.7, size: s });
      nudge(points[i], 1.3);
      spots[i].v += any(4);
    },
    /** Water falls out of the dipper. */
    pour(x, y) { for (let i = 0; i < 5; i++) bit({ x: x + any(0.07) * U, y: y + any(0.03) * U, vx: any(0.12) * U, vy: (0.2 + Math.random() * 0.5) * U, fall: 4.4 * U, life: 0.75, size: 0.022 + Math.random() * 0.024, color: Math.random() < 0.6 ? 'water' : 'spray' }); },
    /** All the tree moves, as when a child shakes it. */
    shake(force = 1) { for (const s of spots) s.v += any(3.4) * force; },
    ready() { return ['tree-tall', 'tree-wide'].some((n) => isReady(image(n))) && ['leaf', 'green', 'gold', 'bloom'].every((k) => Array.from({ length: KINDS[k][0] }, (_, n) => image(`${k}-${n + 1}`)).every(isReady)); },
    load() { const names = [`tree-${layout}`, ...Object.entries(KINDS).flatMap(([k, [n]]) => Array.from({ length: n }, (_, i) => `${k}-${i + 1}`))]; return Promise.all(names.map((n) => image(n).decode().catch(() => {}))); },

    /**
     * @param {object} o.state the tree (js/logic/tet.js)
     * @param {Array<{i: number, x: number, y: number}>} [o.held] the twigs in a hand
     * @param {Array<{x: number, y: number, tilt: number, full: boolean}>} [o.dippers]
     * @param {Array<{id: string, x: number, y: number}>} [o.carried] things in a hand or in the air
     * @param {Array<{x: number, y: number, n: number, closed: boolean, side: string}>} [o.hands]
     */
    frame({ now, dt, state, held = [], dippers = [], carried = [], hands = [], jar = true }) {
      if (!W) return;
      if (now - last > AWAY_MS) shown = null;
      last = now;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      list = [];
      const still = calm();
      const here = small ? [] : guests(state), order = points.map((_, i) => i).sort((a, b) => points[a].near - points[b].near);
      for (const s of spots) { s.v += (-70 * s.turn - 5.5 * s.v) * dt; s.turn = clamp(s.turn + s.v * dt, -0.7, 0.7); }
      spots.forEach((s, i) => { const to = look(state, i).size; s.size = s.size === null ? to : s.size + (to - s.size) * (now < s.since ? 0 : 1 - Math.exp(-dt * 2.4)); });
      if (!small) drawGround(state, now);
      const ground = small ? [] : ['soi', ...(jar ? ['jar'] : []), ...here.filter((id) => PLACES[layout][id] && standing(id).ground)].map((id) => ({ id, y: standing(id).y })).sort((a, b) => a.y - b.y);
      const stand = ({ id }) => (id === 'jar' ? put(sprite(`jar-${dippers.length ? 'b' : 'a'}`, FIGURES.jar[0] * standing('jar').s * U), standing('jar').x, standing('jar').y, 0.5, FIGURES.jar[1]) : drawFigure(id, now));
      const front = foot.y + U * 0.3;
      for (const f of ground) if (f.y < front) stand(f);
      for (const i of order) if (points[i].near < 3) drawSpot(i, state, now, held.find((h) => h.i === i), still);
      const bare = image(`tree-${layout}`);
      if (isReady(bare)) list.push({ key: 'tree', x0: box.x, y0: box.y, x1: box.x + box.w, y1: box.y + box.h, draw() { g.drawImage(bare, box.x, box.y, box.w, box.h); } });
      for (const id of ['snail', 'ladybug']) if (here.includes(id)) drawFigure(id, now);
      for (const i of order) if (points[i].near >= 3) drawSpot(i, state, now, held.find((h) => h.i === i), still);
      for (const [id, i] of Object.entries(state.hung)) { const p = hangPoint(i); put(sprite(id, CORD.size * U, { shadow: 0.3 }), p.x, p.y, 0.5, CORD.at, { turn: spots[i].turn * 0.8 + (still || small ? 0 : gust(p, now) * 1.6) }); }
      for (const id of Object.keys(ON_BRANCH)) if (here.includes(id)) drawFigure(id, now);
      for (const f of ground) if (f.y >= front) stand(f);
      for (const id of Object.keys(FLYING)) if (here.includes(id)) drawFigure(id, now);
      drawBits(dt);
      for (const d of dippers) put(sprite('dipper', DIPPER.size * U * 0.86, { shadow: 0.3 }), d.x, d.y, DIPPER.x, DIPPER.y, { turn: -d.tilt });
      for (const c of carried) put(sprite(c.id, CORD.size * U * 1.25, { shadow: 0.35 }), c.x, c.y, 0.5, CORD.at + 0.2, { turn: Math.sin(now / 260) * 0.08 });
      for (const h of hands) { const px = clamp(Math.min(W, H) * 0.2, 84, 190); put(sprite(`hand-${h.n}-${h.closed ? 'b' : 'a'}`, px, { shadow: 0.35 }), h.x, h.y, 0.5, 0.28, { sx: h.side === 'left' ? 1 : -1, turn: h.side === 'left' ? 0.12 : -0.12 }); }
      show();
    },
    /** A hidden animal is behind the leaf that goes off now. */
    hiddenAt: (i) => Object.keys(HIDDEN).find((id) => HIDDEN[id] === i) || null,
  };
  return me;
}

/** A small picture of the tree of the child, for the house. The promise ends when the picture is ready. */
export async function treePicture(state, px = 480) {
  const canvas = document.createElement('canvas'), view = tetView(canvas, { small: true });
  view.size(px, px);
  await view.load();
  view.frame({ now: 0, dt: 0, state, jar: false });
  return canvas;
}
