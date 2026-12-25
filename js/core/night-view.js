// The picture of the last evening of the year (js/games/giaothua.js): the village at night, the family at the fire, the pot of bánh
// tét, and the fireworks. One canvas draws all of them.
//
// The pictures come from the models in tools/world/tet-night.js. data/world.json has their places on the picture of the village:
// x and y in percent, and the length 1 of the models in percent of the height. The view is near to the fire at first. For the
// fireworks it goes back, and shows the sky.

import { worldData, worldFile } from './scene.js';
import { seeded } from '../logic/random.js';
import { CAKES, LOGS, SHAPES } from '../logic/giaothua.js';

/** The view of each picture in the models: its width and height, and the height of its middle over the ground (tools/world/tet-night.js). */
const VIEWS = { pot: [2.3, 1.7, 0.62], front: [2.3, 1.7, 0.62], lid: [1.5, 0.5, 1.12], flame: [2.1, 1.5, 0.62], log: [1.3, 0.6, 0.12], logs: [1.7, 0.8, 0.24], cake: [0.8, 1.15, -0.48], ong: [2.0, 1.75, 0.72], ba: [2.0, 1.75, 0.72], be: [1.6, 1.85, 0.8], chi: [1.5, 1.7, 0.72], soi: [1.0, 0.95, 0.36], de: [1.7, 1.5, 0.6], decon: [1.0, 1.0, 0.4] };
const LOOK = Math.cos(0.12);
/** The family, from the back to the front. The pot is between them. */
export const FAMILY = ['de', 'be', 'ong', 'ba', 'chi', 'soi', 'decon'];
export const NAMES = ['land-tall', 'land-wide', 'pot', 'front', 'lid', 'log', 'logs', 'cake', ...[0, 1, 2, 3].map((k) => `flame-${k}`), ...FAMILY.flatMap((id) => [`${id}-0`, `${id}-1`])];
/** The height of the opening of the pot, and how far the cakes stand from its middle. */
const RIM = 1.02;
const IN_POT = [-0.33, -0.11, 0.12, 0.34];
const MOST_PIXELS = 2.4e6;
const TRAVEL_MS = 2600;
const CHEER_MS = 1500;
const LID_MS = 1100;
/** The part of the picture that the near view shows, in units: how wide it is, and how high. */
const NEAR = [6.6, 5.4];
/** The free part at the two ends of the family, in percent of the width of the picture. */
const SPARE = 4.5;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const soft = (t) => t * t * (3 - 2 * t);
const images = new Map();
function image(name) {
  let img = images.get(name);
  if (!img) { img = Object.assign(new Image(), { src: worldFile(name.startsWith('tet-') ? name : `dem-${name}`) }); images.set(name, img); }
  return img;
}
const isReady = (img) => img.complete && img.naturalWidth > 0;
/** Load the pictures before the game needs them. */
export const loadNight = (layout) => Promise.all(NAMES.filter((n) => !n.startsWith('land') || n === `land-${layout}`).map((n) => image(n).decode().catch(() => {})));

export function nightView(canvas) {
  const g = canvas.getContext('2d'), slow = calm(), css = (name) => getComputedStyle(canvas).getPropertyValue(`--gt-${name}`).trim(), rand = seeded(2027);
  let W = 0, H = 0, ratio = 1, layout = 'tall', data = null, near = null, whole = null, view = null, colors = {}, dots = {}, sprites = new Map();
  /** 0: near the fire. 1: the sky. */
  let far = 0, goal = 0, fire = 0, lidAt = 0, lidOff = false, dark = 0;
  let rockets = [], bursts = [], bits = [], steam = [], flash = null;
  const trails = new Map(), cheers = new Map(), stars = Array.from({ length: 90 }, () => [rand(), rand() ** 1.4, 0.5 + rand() * 1.3, rand() * 6.28]);

  function readColors() {
    colors = Object.fromEntries(['gold', 'white', 'red', 'pink', 'green', 'violet', 'blue', 'warm', 'sky', 'shade'].map((n) => [n, css(n)]));
    dots = Object.fromEntries(Object.entries(colors).map(([name, color]) => {
      const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), q = c.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32), n = parseInt(color.slice(1), 16), at = (a) => `rgb(${n >> 16} ${(n >> 8) & 255} ${n & 255} / ${a})`;
      for (const [p, k] of [[0, 1], [0.16, 0.85], [0.34, 0.32], [0.65, 0.09], [1, 0]]) r.addColorStop(p, at(k));
      q.fillStyle = r; q.fillRect(0, 0, 64, 64);
      return [name, c];
    }));
  }
  /** Two views of the picture: x and y of its middle in the picture (percent), and its height on the screen (pixels). */
  function size(w, h) {
    if (!colors.gold) readColors();
    W = w; H = h; layout = w >= h ? 'wide' : 'tall';
    data = worldData().dem[layout];
    ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(MOST_PIXELS / (w * h)));
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    const [pw, ph] = data.size, cover = Math.max(w / (pw / ph), h);
    // The far view: the ground at the bottom stays on the screen, and the family is in the middle.
    const half = (50 * w) / (cover * (pw / ph)), middle = clamp(data.pot[0] + 1, half, 100 - half);
    whole = { x: middle, y: 100 - (50 * h) / cover, high: cover };
    // On a narrow phone, the near view goes back until all the family is on the screen.
    const ends = FAMILY.map((id) => data[id][0]), left = Math.min(...ends) - SPARE, right = Math.max(...ends) + SPARE;
    const unit = data.pot[2] / 100, wish = Math.max(cover * 1.12, Math.min(w / NEAR[0], h / NEAR[1]) / unit), high = Math.max(cover, Math.min(wish, (100 * w) / ((right - left) * (pw / ph)))), up = h > w ? 0.6 : 0.68;
    const hx = (50 * w) / (high * (pw / ph)), hy = (50 * h) / high, x = right - left > 2 * hx ? (left + right) / 2 : clamp(data.pot[0] + 0.5, right - hx, left + hx);
    near = { x: clamp(x, hx, 100 - hx), y: clamp(data.pot[1] - data.pot[2] * 0.6 - ((up - 0.5) * 100 * h) / high, hy, 100 - hy), high };
    sprites = new Map();
    look();
  }
  function look() {
    const t = soft(far), high = near.high * (whole.high / near.high) ** t, k = near.high === whole.high ? t : (1 / high - 1 / near.high) / (1 / whole.high - 1 / near.high);
    view = { x: mix(near.x, whole.x, k), y: mix(near.y, whole.y, k), high, wide: (high * data.size[0]) / data.size[1] };
  }
  const place = ([x, y, unit]) => ({ x: W / 2 + ((x - view.x) / 100) * view.wide, y: H / 2 + ((y - view.y) / 100) * view.high, unit: (unit / 100) * view.high });
  const at = (id) => place(data[id]);

  function sprite(name, height) {
    const px = Math.max(8, Math.ceil((height * ratio) / 16) * 16), key = `${name}|${px}`;
    let s = sprites.get(key);
    if (s) return s;
    const img = image(name);
    if (!isReady(img)) return null;
    s = Object.assign(document.createElement('canvas'), { width: Math.round((px * img.naturalWidth) / img.naturalHeight), height: px });
    const q = s.getContext('2d');
    q.imageSmoothingQuality = 'high'; q.drawImage(img, 0, 0, s.width, s.height);
    if (sprites.size > 120) sprites = new Map();
    sprites.set(key, s);
    return s;
  }
  function draw(name, view0, x, y, u, { turn = 0, sx = 1, sy = 1, up = 0, alpha = 1 } = {}) {
    const [vw, vh, middle] = VIEWS[view0];
    // While the view moves, the size of a picture changes in each frame. Then the picture itself is quicker than a new copy.
    const moves = far !== goal, s = moves ? image(name) : sprite(name, vh * u);
    if (!s || (moves && !isReady(s)) || alpha <= 0.01) return;
    g.save(); g.translate(x, y - up * u); if (turn) g.rotate(turn); g.scale(sx, sy); g.globalAlpha = alpha;
    g.drawImage(s, (-vw * u) / 2, (-vh / 2 - middle * LOOK) * u, vw * u, vh * u);
    g.restore();
  }
  const light = (color, x, y, r, a = 1) => { g.globalAlpha = clamp(a); g.drawImage(dots[color], x - r, y - r, r * 2, r * 2); };

  // ---- The fireworks ----

  const radius = (k) => Math.min(Math.min(W, H) * (W > H ? 0.27 : 0.3) * k, H * 0.31);
  /** A rocket from the ground to a point of the screen. size: 1 is a usual firework. */
  function rocket(x, y, { shape, colors: c, size: k = 1, from = null, quick = 1 }) {
    const pot = at('pot');
    // A very large picture has its top on the screen.
    if (k > 1.2) y = Math.max(y, radius(k) * 1.04);
    rockets.push({ x0: from ?? clamp(mix(x, pot.x, 0.35) + (Math.random() - 0.5) * W * 0.12, W * 0.06, W * 0.94), y0: Math.min(H * 0.93, pot.y), x, y, t: 0, dur: (0.62 + (0.3 * (H - y)) / H) / quick, shape, colors: c, k, bend: (Math.random() - 0.5) * W * 0.08 });
  }
  /** The place of a rocket: fast at first, and slow at the end. */
  const flight = (r, q) => { const e = 1 - (1 - q) ** 1.8; return { x: mix(r.x0, r.x, e) + Math.sin(q * Math.PI) * r.bend, y: mix(r.y0, r.y, e) }; };
  let opened = null;
  function open(r) {
    const { n, at: points, stay } = SHAPES[r.shape], R = radius(r.k);
    // A picture stands a little oblique, so that two of them are not the same.
    const turn = stay > 1.3 ? (Math.random() - 0.5) * 0.3 : Math.random() * 6.28, cos = Math.cos(turn), sin = Math.sin(turn);
    bursts.push({ x: r.x, y: r.y, R, t: 0, life: 1.7 + stay * 0.75, shape: r.shape, colors: r.colors, points: points(slow ? Math.round(n * 0.6) : n).map(([x, y, c]) => { const j = 0.97 + Math.random() * 0.06; return [(x * cos - y * sin) * j, (x * sin + y * cos) * j, c, Math.random() * 6.28]; }) });
    flash = { color: r.colors[0], x: r.x, y: r.y, t: 0, k: r.k };
    opened?.(r);
  }
  const where = (b, p, t) => { const e = 1 - Math.exp(-4.2 * t), { fall } = SHAPES[b.shape]; return [b.x + p[0] * b.R * e, b.y + (p[1] * e + fall * 0.16 * t * t + 0.02 * t) * b.R]; };
  function drawSky(now, dt) {
    g.save(); g.globalCompositeOperation = 'lighter';
    if (flash) {
      flash.t += dt;
      const a = Math.max(0, 1 - flash.t / 0.7);
      if (a) { light(flash.color, flash.x, flash.y, Math.max(W, H) * 0.62 * flash.k ** 0.4, a * 0.34); light(flash.color, W / 2, H * 1.02, W * 0.75, a * 0.2); light('white', flash.x, flash.y, Math.min(W, H) * 0.12, a * a); } else flash = null;
    }
    for (const r of rockets) {
      r.t += dt / r.dur;
      const q = Math.min(1, r.t);
      for (let k = 0; k < 9; k++) { const w = q - k * 0.03; if (w < 0) break; const p = flight(r, w); light(k ? 'gold' : 'white', p.x + (k ? Math.sin(now / 30 + k * 2) * k * 0.5 : 0), p.y, (k ? 9 - k * 0.6 : 13) * (H / 900 + 0.35), k ? 0.75 - k * 0.075 : 1); }
      if (r.t >= 1) open(r);
    }
    rockets = rockets.filter((r) => r.t < 1);
    const thick = Math.max(1.6, Math.min(W, H) / 330);
    g.lineCap = 'round';
    for (const b of bursts) {
      b.t += dt;
      const q = b.t / b.life, a = clamp((1 - q) * 2.2), tail = Math.max(0.015, 0.16 * (1 - q * 1.35));
      if (SHAPES[b.shape].lined && b.t > 0.25) {
        // The lines of the picture, from each point to the next one.
        g.globalAlpha = a * 0.55 * clamp((b.t - 0.25) * 3); g.lineWidth = thick * 1.1;
        b.colors.forEach((color, c) => {
          g.strokeStyle = colors[color]; g.beginPath();
          b.points.forEach((p, i) => { const next = b.points[i + 1]; if (next && p[2] === c && Math.hypot(next[0] - p[0], next[1] - p[1]) < 0.17) { const [x, y] = where(b, p, b.t), [x1, y1] = where(b, next, b.t); g.moveTo(x, y); g.lineTo(x1, y1); } });
          g.stroke();
        });
      }
      b.colors.forEach((color, c) => {
        // The lines of light of one color, and then a point at the end of each line.
        g.globalAlpha = a * 0.6; g.strokeStyle = colors[color]; g.lineWidth = thick * (b.R > W * 0.4 ? 1.5 : 1); g.beginPath();
        for (const p of b.points) if (p[2] === c) { const [x, y] = where(b, p, b.t), [x0, y0] = where(b, p, Math.max(0, b.t - tail)); g.moveTo(x0, y0); g.lineTo(x, y); }
        g.stroke();
        const r = thick * (3.4 + 1.2 * (1 - q));
        for (const p of b.points) if (p[2] === c) { const blink = q < 0.4 ? 1 : 0.45 + 0.55 * Math.sin(now / 45 + p[3] * 9); if (blink <= 0.05) continue; const [x, y] = where(b, p, b.t); light(q < 0.12 ? 'white' : color, x, y, r, a * blink); }
      });
    }
    bursts = bursts.filter((b) => b.t < b.life);
    g.restore();
  }
  /** The light that a hand with a sparkler writes in the sky. */
  function spark(id, x, y, now) {
    let t = trails.get(id);
    if (!t) { t = []; trails.set(id, t); }
    const last = t.at(-1);
    if (!last || Math.hypot(last.x - x, last.y - y) > 5) t.push({ x, y, at: now });
    if (Math.random() < (slow ? 0.2 : 0.7)) { const a = Math.random() * 6.28, v = 30 + Math.random() * 90; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: Math.random() < 0.3 ? 'white' : 'gold', r: 3 + Math.random() * 4, t: 0, life: 0.25 + Math.random() * 0.4, g: 60 }); }
  }
  function drawTrails(now) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [id, t] of trails) {
      while (t.length && now - t[0].at > 1100) t.shift();
      if (!t.length) { trails.delete(id); continue; }
      for (let k = 1; k < t.length; k++) { const a = 1 - (now - t[k].at) / 1100, w = Math.min(W, H) / 60; g.globalAlpha = a * 0.55; g.strokeStyle = colors.gold; g.lineWidth = w * a; g.beginPath(); g.moveTo(t[k - 1].x, t[k - 1].y); g.lineTo(t[k].x, t[k].y); g.stroke(); g.globalAlpha = a; g.strokeStyle = colors.white; g.lineWidth = w * 0.3 * a; g.stroke(); }
    }
    g.restore();
  }
  function drawBits(dt) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const b of bits) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; light(b.c, b.x, b.y, b.r, (1 - b.t / b.life) * 1.2); }
    bits = bits.filter((b) => b.t < b.life);
    g.restore();
  }
  function burst(x, y, n, { far: v = 90, up = 1, kinds = ['gold', 'white', 'warm'] } = {}) {
    for (let i = 0; i < (slow ? n / 3 : n); i++) { const a = Math.random() * 6.28, s = v * (0.4 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - v * up, c: kinds[i % kinds.length], r: 3 + Math.random() * 5, t: 0, life: 0.6 + Math.random() * 0.8, g: v * 1.4 }); }
  }

  // ---- The fire ----

  const POT_ORDER = 3;
  /** The middle of a thing on the screen, and how far a hand can be from it. */
  function spotOf(id, n = 0) {
    const pot = at('pot'), u = pot.unit;
    if (id === 'logs') { const p = at('logs'); return { x: p.x, y: p.y - p.unit * 0.25, r: Math.max(44, p.unit * 0.75), unit: p.unit }; }
    if (id === 'fire') return { x: pot.x, y: pot.y - u * 0.35, r: Math.max(60, u * 1.15), unit: u };
    if (id === 'cake') return { x: pot.x + IN_POT[n] * u, y: pot.y - u * 1.5, r: Math.max(44, u * 0.62), unit: u };
    if (id === 'hook') { const p = place(data.hooks[n]); return { x: p.x, y: p.y + p.unit * 0.5, r: Math.max(56, p.unit * 1.1), unit: p.unit }; }
    const p = at(id);
    return { x: p.x, y: p.y - p.unit * VIEWS[id][2], r: Math.max(40, p.unit * 0.55), unit: p.unit };
  }
  function drawPot({ logs, cakes, held, wait }, now, dt) {
    const p = at('pot'), u = p.unit;
    fire = mix(fire, logs / LOGS, 1 - Math.exp(-dt * 2.4));
    const boil = logs >= LOGS && !lidOff, hop = boil && !slow ? Math.max(0, Math.sin(now / 90)) * 0.045 + Math.max(0, Math.sin(now / 53)) * 0.02 : 0;
    draw('pot', 'pot', p.x, p.y, u);
    if (lidOff) for (let n = CAKES - 1; n >= cakes + held; n--) { const up = wait && !slow ? Math.max(0, Math.sin(now / 420 + n * 1.3)) * 0.05 : 0; draw('cake', 'cake', p.x + IN_POT[n] * u, p.y - (RIM + 0.8 + up) * u, u, { turn: IN_POT[n] * 0.25 }); }
    draw('front', 'front', p.x, p.y, u);
    // The flames: two pictures at one time, so that the fire has no jumps.
    const k = now / 110, a = Math.floor(k) % 4, b = (a + 1) % 4, q = k % 1, high = 0.3 + 0.4 * fire, wide = 0.72 + 0.28 * fire;
    if (fire > 0.02 || logs) { draw(`flame-${a}`, 'flame', p.x, p.y, u, { sx: wide, sy: high * (0.96 + 0.05 * Math.sin(now / 70)), alpha: Math.min(1, 1.6 - q * 1.2) }); draw(`flame-${b}`, 'flame', p.x, p.y, u, { sx: wide, sy: high, alpha: Math.min(1, q * 1.6) }); }
    else draw('flame-0', 'flame', p.x, p.y, u, { sx: 0.7, sy: 0.24 + 0.03 * Math.sin(now / 120), alpha: 0.9 });
    const t = lidOff ? clamp((now - lidAt) / LID_MS) : 0;
    if (t < 1) draw('lid', 'lid', p.x + t * 1.6 * u, p.y, u, { up: hop + Math.sin(t * Math.PI * 0.8) * 1.0, turn: (boil && !slow ? Math.sin(now / 80) * 0.02 : 0) + t * 0.9, alpha: 1 - clamp(t * 3 - 2) });
    if ((boil || (lidOff && cakes < CAKES)) && Math.random() < dt * (slow ? 3 : 9)) steam.push({ x: p.x + (Math.random() - 0.5) * u * 0.9, y: p.y - u * 1.15, t: 0, r: u * (0.16 + Math.random() * 0.16), w: (Math.random() - 0.5) * u * 0.3 });
  }
  function drawSteam(dt) {
    g.save();
    for (const s of steam) { s.t += dt / 2.2; light('white', s.x + s.w * s.t + Math.sin(s.t * 5 + s.r) * 5, s.y - s.t * at('pot').unit * 1.5, s.r * (1 + s.t * 2.2), Math.sin(clamp(s.t) * Math.PI) * 0.2); }
    steam = steam.filter((s) => s.t < 1);
    g.restore();
  }
  function shadow(p, w) { g.save(); g.globalAlpha = 0.34; g.fillStyle = colors.shade; g.beginPath(); g.ellipse(p.x, p.y - p.unit * 0.02, w * p.unit, w * p.unit * 0.24, 0, 0, 6.29); g.fill(); g.restore(); }
  function drawFamily(ids, now, joyful) {
    for (const id of ids) {
      const p = at(id), joy = joyful || now - (cheers.get(id) ?? -1e9) < CHEER_MS, n = FAMILY.indexOf(id), sits = id === 'ong' || id === 'ba', hop = joy && !slow && !sits ? Math.abs(Math.sin(now / 210 + n * 1.3)) * 0.13 : 0;
      shadow(p, sits ? 0.62 : 0.34);
      draw(`${id}-${joy ? 1 : 0}`, id, p.x, p.y, p.unit, { up: hop, sy: joy ? 1 : 1 + (slow ? 0 : Math.sin(now / 900 + n * 2) * 0.006), turn: joy && !slow ? Math.sin(now / 240 + n) * 0.03 : 0 });
    }
  }

  // ---- One frame ----

  /**
   * night: the saved evening (js/logic/giaothua.js). carried: what the hands have: { what: 'log' or 'cake', x, y }.
   * joyful: the whole family looks at the sky. dim: the land is dark for the finale. tools: the hands: { x, y, n, side, closed, sparkler }.
   */
  function frame({ now, dt, night, phase, carried = [], joyful = false, dim = false, tools = [] }) {
    if (!data) return;
    if (far !== goal) { const step = (dt * 1000) / (slow ? 1 : TRAVEL_MS); far = goal > far ? Math.min(goal, far + step) : Math.max(goal, far - step); look(); }
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const img = image(`land-${layout}`), x0 = W / 2 - (view.x / 100) * view.wide, y0 = H / 2 - (view.y / 100) * view.high;
    g.fillStyle = colors.sky; g.fillRect(0, 0, W, H);
    if (isReady(img)) g.drawImage(img, x0, y0, view.wide, view.high);
    dark = mix(dark, dim ? 1 : 0, 1 - Math.exp(-dt * 1.6));
    if (dark > 0.01) { g.globalAlpha = dark * 0.5; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    // The stars are in the high part of the sky, over the trees.
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [sx, sy, r, late] of stars) { const y = y0 + sy * 0.21 * view.high; if (y > -4 && y < H) light('white', x0 + sx * view.wide, y, r * 2.4, slow ? 0.6 : 0.35 + 0.4 * Math.sin(now / 900 + late)); }
    // The light of the fire on the ground.
    const pot = at('pot'), beat = slow ? 1 : 1 + 0.05 * Math.sin(now / 95) + 0.04 * Math.sin(now / 57);
    light('warm', pot.x, pot.y - pot.unit * 0.3, pot.unit * (1.8 + 2.4 * fire) * beat, 0.16 + 0.2 * fire);
    g.restore();
    drawSky(now, dt);
    for (let n = 0; n < night.cakes; n++) { const p = place(data.hooks[n]); draw('cake', 'cake', p.x, p.y, p.unit, { turn: slow ? 0 : Math.sin(now / 700 + n) * 0.025 }); }
    if (carried.some((c) => c.what === 'cake')) { const p = place(data.hooks[night.cakes]); g.save(); g.globalCompositeOperation = 'lighter'; light('gold', p.x, p.y + p.unit * 0.5, p.unit * 0.9, 0.45 + 0.2 * Math.sin(now / 200)); g.restore(); }
    drawFamily(FAMILY.slice(0, POT_ORDER), now, joyful);
    drawFamily(FAMILY.slice(POT_ORDER, 5), now, joyful);
    drawPot({ ...night, held: carried.filter((c) => c.what === 'cake').length, wait: phase === 'cakes' }, now, dt);
    if (phase === 'fire') { const p = at('logs'); g.save(); g.globalCompositeOperation = 'lighter'; light('gold', p.x, p.y - p.unit * 0.2, p.unit * 1.15, 0.3 + (slow ? 0 : 0.14 * Math.sin(now / 260))); g.restore(); draw('logs', 'logs', p.x, p.y, p.unit); }
    drawFamily(FAMILY.slice(5), now, joyful);
    drawSteam(dt);
    for (const c of carried) { const u = pot.unit * 1.08; g.save(); g.globalCompositeOperation = 'lighter'; light('gold', c.x, c.y, u * 0.9, 0.35); g.restore(); if (c.what === 'log') draw('log', 'log', c.x, c.y + 0.12 * u, u, { turn: slow ? 0 : Math.sin(now / 180) * 0.05 }); else draw('cake', 'cake', c.x, c.y - 0.48 * u, u, { turn: slow ? 0 : Math.sin(now / 180) * 0.05 }); }
    for (const h of tools) if (h.sparkler) spark(`${h.n}-${h.side}`, h.x, h.y, now);
    drawTrails(now);
    drawBits(dt);
    for (const h of tools) if (h.n) drawHand(h);
  }
  function drawHand({ x, y, n, side, closed, sparkler }) {
    const img = image(`tet-hand-${n}-${closed || sparkler ? 'b' : 'a'}`), s = clamp(Math.min(W, H) * 0.2, 84, 190), way = side === 'left' ? 1 : -1;
    // The hand holds the sparkler below its light.
    const [hx, hy] = sparkler ? [x + way * s * 0.1, y + s * 0.62] : [x, y];
    if (sparkler) { g.save(); g.strokeStyle = colors.shade; g.lineWidth = s * 0.035; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(hx, hy); g.stroke(); g.globalCompositeOperation = 'lighter'; light('gold', x, y, s * 0.34, 0.8); light('white', x, y, s * 0.14, 1); g.restore(); }
    if (!isReady(img)) return;
    g.save(); g.translate(hx, hy); g.rotate(way * 0.12); g.scale(way, 1); g.drawImage(img, -s / 2, -s * 0.28, s, s); g.restore();
  }

  return {
    size, frame, rocket, burst, spotOf, spark,
    onOpen: (fn) => { opened = fn; },
    cheer: (id, now) => { if (now - (cheers.get(id) ?? -1e9) < CHEER_MS) return false; cheers.set(id, now); return true; },
    /** Go to the sky, or back to the fire. quick: with no journey. */
    toSky: (sky, quick = false) => { goal = sky ? 1 : 0; if (quick) far = goal; if (near) look(); },
    openLid: (now) => { lidOff = true; lidAt = now; },
    closeLid: () => { lidOff = false; },
    get isFar() { return far === 1; },
    get moves() { return far !== goal; },
    get layout() { return layout; },
    get busy() { return rockets.length + bursts.length; },
  };
}
