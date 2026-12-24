// The picture of the flower street (js/games/hoa.js): the street with its things, the boat, the visitors, and the evening with its
// lights. One canvas draws all of them, from the back to the front.
//
// The pictures are 3D toys (tools/world/tet-street.js). data/world.json tells where each place of the street is. u is the number of
// pixels for the length 1 of the models at a place: far things are smaller.

import { worldData, worldFile } from './scene.js';
import { seeded } from '../logic/random.js';
import { PLACES, LIGHTS, kindOf, placeKind, pictureOf } from '../logic/hoa.js';

/** The view of each picture in the models: its width and height, and the height of its middle over the ground (tools/world/tet-street.js). */
const VIEWS = { small: [2.0, 2.1, 0.8], large: [3.2, 3.5, 1.42], over: [5.7, 4.6, 1.95], boat: [6.2, 3.5, 1.0], child: [1.5, 1.6, 0.68], elder: [1.75, 2.05, 0.94], goat: [1.5, 1.5, 0.6], little: [1.0, 0.95, 0.36],
  lion: [4.2, 4.7, 1.85], dia: [2.4, 2.9, 1.2], drum: [2.3, 2.5, 0.95], luck: [1.5, 1.5, -0.3] };
export const GUEST_VIEW = { soi: 'little', be: 'child', chi: 'child', ba: 'elder', ong: 'elder', de: 'goat', decon: 'little' };
/** The camera of the pictures looks down by this angle. */
const LOOK = Math.cos(0.36);
/** The middle of a thing over its place. The hand takes a thing there. */
export const MIDDLE = { small: 0.55, large: 1.15, over: 1.5 };
/** The two things on the boat: how far from its middle, and the size of each kind there. */
const DECK = [-1.45, 0.2];
const ON_BOAT = { small: 0.86, large: 0.66, over: 0.4 };
/** From post to post of a gate. */
const HALF_GATE = 1.95;
/** The part of the picture that a small screen does not show: at the top, and at the left. */
const CROP = { tall: [0.5, 0.45], wide: [0.5, 1] };
/** Not more pixels than this in the canvas, so that a tablet also draws each frame in time. */
const MOST_PIXELS = 2.6e6;
const DANCE_MS = 950;
const LAND_MS = 560;
const NIGHT_MS = 1400;
const CUT_MS = 1100;
/** The visitors: the time to walk through the street, and the time between two of them. */
const WALK_S = 21;
const NEXT_S = 5.5;
const STEP_MS = 260;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const soft = (t) => t * t * (3 - 2 * t);
const images = new Map();
function image(name) {
  let img = images.get(name);
  if (!img) { img = Object.assign(new Image(), { src: worldFile(/^(tet|lan)-/.test(name) ? name : `hoa-${name}`) }); images.set(name, img); }
  return img;
}
const isReady = (img) => img.complete && img.naturalWidth > 0;
/** Load the pictures before the game needs them. */
export const loadStreet = (names) => Promise.all(names.map((n) => image(n).decode().catch(() => {})));

export function streetView(canvas, year) {
  const g = canvas.getContext('2d'), slow = calm(), rand = seeded(year), css = (name) => getComputedStyle(canvas).getPropertyValue(`--ho-${name}`).trim();
  let W = 0, H = 0, ratio = 1, layout = 'tall', land = null, box = null, points = {}, dock = null, way = [], colors = {}, glow = null, lamp = null, night = 0, cutAt = 0;
  let sprites = new Map(), bits = [], guests = [], guestAt = 0, turn = 0;
  const moves = new Map(), landed = new Map(), clear = new Map();
  /** Small lights in the trees, for the evening: parts of the picture. */
  const bulbs = Array.from({ length: 26 }, () => { const a = rand() * 6.28, r = Math.sqrt(rand()); return [Math.cos(a) * r, Math.sin(a) * r, rand() * 6.28, Math.floor(rand() * 4)]; });

  function readColors() {
    colors = Object.fromEntries(['light', 'gold', 'red', 'shine', 'pink', 'dark', 'deep', 'leaf', 'lamp'].map((n) => [n, css(n)]));
    glow = disc(colors.light); lamp = disc(colors.lamp);
  }
  /** A round light of one color. */
  function disc(color) {
    const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), q = c.getContext('2d'), r = q.createRadialGradient(64, 64, 2, 64, 64, 64), n = parseInt(color.slice(1), 16);
    for (const [at, k] of [[0, 1], [0.22, 0.6], [0.55, 0.17], [1, 0]]) r.addColorStop(at, `rgb(${n >> 16} ${(n >> 8) & 255} ${n & 255} / ${k})`);
    q.fillStyle = r; q.fillRect(0, 0, 128, 128);
    return c;
  }
  /** The canvas fills the stage. The picture of the street covers it, and its places move with it. */
  function size(w, h) {
    if (!glow) readColors();
    W = w; H = h; layout = w >= h ? 'wide' : 'tall';
    ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(MOST_PIXELS / (w * h)));
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    const data = worldData().hoa.street[layout], [pw, ph] = data.size, k = Math.max(w / pw, h / ph), [cx, cy] = CROP[layout];
    box = { w: pw * k, h: ph * k, x: (w - pw * k) * cx, y: (h - ph * k) * cy };
    const at = ([x, y, unit]) => ({ x: box.x + (x * box.w) / 100, y: box.y + (y * box.h) / 100, unit: (unit * box.h) / 100 });
    points = Object.fromEntries(PLACES.map((place) => { const [kind, n] = place.split('-'); return [place, at(data[kind][Number(n)])]; }));
    dock = at(data.dock); way = data.way.map(at);
    sprites = new Map(); land = null;
  }
  /** A picture at its size on the screen. The sizes go in steps, so that a thing in the hand does not make a new one in each frame. */
  function sprite(name, height) {
    const px = Math.max(8, Math.ceil((height * ratio) / 12) * 12), key = `${name}|${px}`;
    let s = sprites.get(key);
    if (s) return s;
    const img = image(name);
    if (!isReady(img)) return null;
    s = Object.assign(document.createElement('canvas'), { width: Math.round((px * img.naturalWidth) / img.naturalHeight), height: px });
    const q = s.getContext('2d');
    q.imageSmoothingQuality = 'high';
    q.drawImage(img, 0, 0, s.width, s.height);
    if (sprites.size > 160) sprites = new Map();
    sprites.set(key, s);
    return s;
  }
  /** Draw a picture so that the ground of its model is at (x, y). */
  function draw(name, view, x, y, u, { turn: r = 0, sx = 1, sy = 1, up = 0, alpha = 1 } = {}) {
    const [vw, vh, middle] = VIEWS[view], s = sprite(name, vh * u);
    if (!s || alpha <= 0.01) return;
    g.save();
    g.translate(x, y - up * u); if (r) g.rotate(r); g.scale(sx, sy); g.globalAlpha = alpha;
    g.drawImage(s, (-vw * u) / 2, (-vh / 2 - middle * LOOK) * u, vw * u, vh * u);
    g.restore();
  }

  // ---- What moves ----

  const dance = (key, at) => { if (at - (moves.get(key) ?? -1e9) > DANCE_MS * 0.6) { moves.set(key, at); return true; } return false; };
  function moved(key, now) {
    const t = (now - (moves.get(key) ?? -1e9)) / DANCE_MS;
    if (t < 0 || t >= 1) return {};
    const wave = Math.sin(t * Math.PI * 4) * (1 - t);
    return { turn: wave * 0.09, up: Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t) * 0.42, sy: 1 + Math.sin(t * Math.PI * 4) * 0.06 * (1 - t) };
  }
  function fallen(place, now) {
    const t = (now - (landed.get(place) ?? -1e9)) / LAND_MS;
    if (t < 0 || t >= 1) return {};
    return t < 0.45 ? { up: (1 - (t / 0.45) ** 2) * 1.5 } : { sy: 1 - Math.sin(((t - 0.45) / 0.55) * Math.PI) * 0.13, sx: 1 + Math.sin(((t - 0.45) / 0.55) * Math.PI) * 0.08 };
  }
  const windOf = (n, now) => (slow ? 0 : Math.sin(now / 1500 + n * 1.7) * 0.007);

  /** Petals and small stars in the air. far: how far they fly, in pixels. */
  function burst(x, y, n, { far = 60, up = 1, kinds = ['gold', 'light', 'pink'], fall = 1 } = {}) {
    for (let i = 0; i < (slow ? Math.ceil(n / 3) : n); i++) {
      const a = Math.random() * 6.28, v = far * (0.5 + Math.random());
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - far * up, r: 3 + Math.random() * 4.5, a: Math.random() * 6, spin: (Math.random() - 0.5) * 9, c: kinds[i % kinds.length], t: 0, life: 1.1 + Math.random() * 1.3 * fall, g: far * 1.5 * fall });
    }
  }
  function drawBits(dt) {
    for (const b of bits) {
      b.t += dt; b.vy += b.g * dt; b.vx *= 1 - dt * 0.7; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = clamp((b.life - b.t) * 2.5); g.fillStyle = colors[b.c];
      g.beginPath(); g.ellipse(0, 0, b.r, b.r * (0.45 + 0.3 * Math.sin(b.a * 2)), 0, 0, 6.29); g.fill(); g.restore();
    }
    bits = bits.filter((b) => b.t < b.life && b.y < H + 20);
  }

  // ---- The visitors ----

  const along = (t) => { const q = clamp(t) * (way.length - 1), i = Math.min(way.length - 2, Math.floor(q)), a = way[i], b = way[i + 1], k = q - i; return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), unit: mix(a.unit, b.unit, k) }; };
  /** The visitors walk from the far end of the street to the landing, one after the other, and then to the side. */
  function walk(ids, now, dt, most) {
    if (ids.length && guests.length < Math.min(most, ids.length) && now > guestAt) {
      const free = ids.filter((id) => !guests.some((v) => v.id === id)), id = free[turn++ % free.length];
      // When the game starts, the first visitor is already in the middle of the street.
      guests.push({ id, t: turn === 1 ? 0.45 : 0, lane: (turn % 2 ? 1 : -1) * (0.3 + 0.3 * rand()), side: turn % 2 ? 1 : -1, joyAt: -1e9, from: now, next: 0.18 + rand() * 0.2 });
      guestAt = now + NEXT_S * 1000;
    }
    for (const v of guests) {
      const joy = now - v.joyAt < 1300;
      if (!joy) v.t += dt / WALK_S;
      const p = along(v.t), out = Math.max(0, v.t - 1) * WALK_S;
      Object.assign(v, { x: p.x + v.lane * p.unit + v.side * out * p.unit * 0.72, y: p.y, unit: p.unit });
      // The things beside a visitor dance, and sometimes the visitor stops for a moment.
      if (!joy && v.t > v.next && v.t < 0.95 && v.t > 0.1) { v.next = v.t + 0.2 + rand() * 0.2; v.joyAt = now; }
      for (const [place, q] of Object.entries(points)) if (Math.abs(q.y - v.y) < q.unit * 0.22 && Math.abs(q.x - v.x) < q.unit * 4 && now - (v[place] || -1e9) > 6000) { v[place] = now; moves.set(place, now); }
    }
    guests = guests.filter((v) => v.x > -v.unit * 1.4 && v.x < W + v.unit * 1.4);
  }
  function drawGuest(v, now) {
    const joy = now - v.joyAt < 1300, step = Math.floor(now / STEP_MS + v.lane * 9) % 2, hop = Math.abs(Math.sin((now / STEP_MS + v.lane * 9) * Math.PI)) * 0.05;
    draw(`${v.id}-${joy ? 2 : step}`, GUEST_VIEW[v.id], v.x, v.y, v.unit, { up: joy ? Math.abs(Math.sin(((now - v.joyAt) / 1300) * Math.PI * 3)) * 0.22 : hop, alpha: clamp((now - v.from) / 600) });
  }

  // ---- The places, the boat, and the ribbon ----

  function drawFree(place, now, near) {
    const p = points[place], kind = placeKind(place), r = { small: 0.72, large: 0.95, over: 0.42 }[kind] * p.unit, k = slow ? 0.5 : 0.5 + 0.5 * Math.sin(now / 260 + p.y);
    for (const dx of kind === 'over' ? [-HALF_GATE, HALF_GATE] : [0]) {
      g.save(); g.translate(p.x + dx * p.unit, p.y);
      g.globalAlpha = near ? 0.75 : 0.42 + 0.2 * k; g.fillStyle = colors.light; g.beginPath(); g.ellipse(0, 0, r, r * 0.42, 0, 0, 6.29); g.fill();
      g.globalAlpha = 1; g.lineWidth = Math.max(2.5, p.unit * 0.06); g.strokeStyle = colors.gold; g.setLineDash([r * 0.34, r * 0.22]); g.lineDashOffset = -now / 60; g.beginPath(); g.ellipse(0, 0, r * (1 + 0.06 * k), r * 0.42 * (1 + 0.06 * k), 0, 0, 6.29); g.stroke();
      g.restore();
    }
    if (kind === 'over') { g.save(); g.globalAlpha = near ? 0.9 : 0.6; g.strokeStyle = colors.gold; g.lineWidth = Math.max(2.5, p.unit * 0.06); g.setLineDash([p.unit * 0.3, p.unit * 0.22]); g.lineDashOffset = -now / 60; g.beginPath(); g.moveTo(p.x - HALF_GATE * p.unit, p.y); g.lineTo(p.x - HALF_GATE * p.unit, p.y - 2.3 * p.unit); g.quadraticCurveTo(p.x, p.y - 3.5 * p.unit, p.x + HALF_GATE * p.unit, p.y - 2.3 * p.unit); g.lineTo(p.x + HALF_GATE * p.unit, p.y); g.stroke(); g.restore(); }
  }
  /** Where a thing of the boat is: its middle, and its size. n: 0 or 1. boatX: how far the boat is from the landing, in units. */
  function deck(id, n, boatX = 0) { const u = dock.unit * ON_BOAT[kindOf(id)], x = dock.x + (DECK[n] + boatX) * dock.unit, y = dock.y - 0.2 * dock.unit; return { x, y, unit: u, middle: { x, y: y - MIDDLE[kindOf(id)] * u }, r: Math.max(44, dock.unit * 0.78) }; }
  function drawBoat({ x, ids, wait }, now) {
    const u = dock.unit, bob = slow ? 0 : Math.sin(now / 800) * 0.035, o = { up: bob, turn: slow ? 0 : Math.sin(now / 1100) * 0.008 }, bx = dock.x + x * u;
    draw('boat', 'boat', bx, dock.y, u, { ...o, ...(now - (moves.get('lady') ?? -1e9) < DANCE_MS ? { turn: Math.sin((now - moves.get('lady')) / 90) * 0.02 } : {}) });
    ids.forEach((id, n) => {
      if (!id) return;
      const d = deck(id, n, x), hop = wait && !slow ? Math.max(0, Math.sin(now / 420 + n * 2.4)) * 0.12 : 0;
      if (wait) { g.save(); g.globalAlpha = 0.45; g.globalCompositeOperation = 'lighter'; const r = dock.unit * 1.25; g.drawImage(glow, d.x - r, d.middle.y - r, r * 2, r * 2); g.restore(); }
      draw(pictureOf(id, year), kindOf(id), d.x, d.y - (bob + hop) * u, d.unit);
    });
    draw('hull', 'boat', bx, dock.y, u, o);
  }
  /** The red ribbon between the posts of the first gate. After the cut, its two halves fall. */
  const ribbonAt = () => { const p = points['over-0']; return { x: p.x, y: p.y - p.unit * 1.05, unit: p.unit }; };
  function drawRibbon(now) {
    const { x, y, unit: u } = ribbonAt(), t = cutAt ? clamp((now - cutAt) / CUT_MS) : 0, half = (HALF_GATE - 0.12) * u;
    if (t === 1) return;
    g.save(); g.globalAlpha = 1 - soft(clamp(t * 1.6 - 0.6)); g.lineCap = 'round';
    for (const s of [-1, 1]) {
      const fall = soft(t), ex = x + s * mix(0, half * 0.86, fall), ey = y + mix(0.16, 1.0, fall) * u;
      for (const [w, c, up] of [[0.3, colors.deep, 0], [0.26, colors.red, 0.01], [0.07, colors.shine, 0.06]]) { g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); g.moveTo(x + s * half, y - up * u); g.quadraticCurveTo(x + s * half * 0.5, y + (0.17 - up + fall * 0.4) * u, ex, ey - up * u); g.stroke(); }
    }
    if (!cutAt) {
      const beat = slow ? 1 : 1 + 0.06 * Math.sin(now / 220);
      g.translate(x, y + 0.16 * u); g.scale(beat, beat);
      g.shadowColor = colors.deep; g.shadowBlur = 0.12 * u * ratio; g.shadowOffsetY = 0.05 * u * ratio;
      const bow = g.createRadialGradient(0, -0.3 * u, 0.05 * u, 0, 0, 0.95 * u);
      for (const [at, c] of [[0, colors.deep], [0.35, colors.red], [0.7, colors.shine], [1, colors.red]]) bow.addColorStop(at, c);
      for (const s of [-1, 1]) { g.fillStyle = bow; g.strokeStyle = colors.deep; g.lineWidth = 0.03 * u; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * 0.35 * u, -0.6 * u, s * 0.95 * u, -0.42 * u, s * 0.72 * u, 0); g.bezierCurveTo(s * 0.9 * u, 0.36 * u, s * 0.35 * u, 0.44 * u, 0, 0); g.fill(); g.stroke(); }
      g.fillStyle = colors.gold; g.beginPath(); g.arc(0, 0, 0.19 * u, 0, 6.29); g.fill(); g.stroke();
    }
    g.restore();
  }

  // ---- The evening ----

  function drawNight(placed, now) {
    if (night <= 0.01) return;
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = night * 0.86; g.fillStyle = colors.dark; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';
    const light = (x, y, r, a, img = glow) => { g.globalAlpha = clamp(a * night); g.drawImage(img, x - r, y - r, r * 2, r * 2); };
    for (const [id, place] of Object.entries(placed)) {
      const p = points[place], u = p.unit, n = PLACES.indexOf(place);
      if (LIGHTS.includes(id)) for (const [x, y] of id === 'long' ? [0, 1, 2, 3, 4].map((k) => [-HALF_GATE + (2 * HALF_GATE * (k + 0.5)) / 5, 2.59 - 0.35 * Math.sin((Math.PI * (k + 0.5)) / 5)]) : [[-0.95, 2.9], [0.95, 2.9]]) {
        const beat = slow ? 1 : 1 + 0.05 * Math.sin(now / 340 + x * 3); light(p.x + x * u, p.y - y * LOOK * u, u * 1.3 * beat, 0.3, lamp); light(p.x + x * u, p.y - y * LOOK * u, u * 0.42, 0.62, lamp);
      } else if (placeKind(place) === 'over') { for (let k = 0; k <= 10; k++) light(p.x + ((k / 5) - 1) * HALF_GATE * u, p.y - (2.85 + 0.35 * Math.sin((Math.PI * k) / 10)) * LOOK * u, u * 0.22, 0.5 + 0.3 * Math.sin(now / 300 + k * 2.1)); }
      else {
        const tall = placeKind(place) === 'large'; light(p.x, p.y - (tall ? 1.1 : 0.4) * u, u * (tall ? 1.6 : 1.1), 0.24, lamp);
        if (tall) for (const [x, y, late] of bulbs.slice((n * 3) % 9, ((n * 3) % 9) + 17)) light(p.x + x * 0.78 * u, p.y - (1.5 + y * 0.72) * u, u * 0.13, 0.45 + 0.4 * Math.sin(now / 380 + late));
      }
    }
    g.restore();
  }

  // ---- The figures of a different game (js/games/lan.js) ----

  /** A figure in the street: { name, view, x, y, unit } and how it moves. glow: a light at this place, with no figure. string: it hangs on a red string of this length. */
  function drawActor(a, now) {
    if (a.string) { g.save(); g.strokeStyle = colors.red; g.lineWidth = Math.max(1.5, a.unit * 0.035); g.beginPath(); g.moveTo(a.x, a.y - (a.up + a.string) * a.unit); g.lineTo(a.x, a.y - (a.up || 0) * a.unit); g.stroke(); g.restore(); }
    if (a.glow) { const r = a.unit * (slow ? 1.3 : 1.3 + 0.12 * Math.sin(now / 240)), y = a.y - ((a.up || 0) + (a.middle || 0)) * a.unit; g.save(); g.globalAlpha = 0.85; g.globalCompositeOperation = 'lighter'; g.drawImage(glow, a.x - r, y - r, r * 2, r * 2); g.restore(); return; }
    draw(a.name, a.view, a.x, a.y, a.unit, a);
  }
  /** The gates in front of the main figure are almost clear, so that we always see its face. */
  function clearOf(place, y, dt) {
    const p = points[place], covers = y !== null && p.y > y + 2 && p.y - 3.4 * p.unit < y, was = clear.get(place) ?? 1, next = clamp(was + (covers ? -1 : 1) * dt * 4, 0.24, 1);
    clear.set(place, next);
    return next;
  }

  // ---- One frame ----

  /**
   * street: the saved street (js/logic/hoa.js). boat: { x, ids, wait } or null. carried: the things in the hands: { id, x, y, place }.
   * free: the kinds with glowing places. guests: the visitors. isNight: the evening. ribbon: the ribbon hangs in the first gate.
   * actors: more figures (drawActor). main: the height on the screen of the figure that no gate covers.
   */
  function frame({ now, dt, street, boat, carried = [], free = [], visitors = [], most = 3, isNight = false, ribbon = false, hands = [], actors = [], main = null }) {
    if (!box) return;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!land) { const img = image(`street-${layout}`); if (isReady(img)) { land = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height }); const q = land.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(img, box.x * ratio, box.y * ratio, box.w * ratio, box.h * ratio); } }
    if (land) g.drawImage(land, 0, 0, W, H); else g.clearRect(0, 0, W, H);
    night = clamp(night + ((isNight ? 1 : -1) * dt * 1000) / NIGHT_MS);
    walk(visitors, now, dt, most);
    const held = carried.map((c) => c.id), near = carried.map((c) => c.place);
    for (const place of PLACES) if (free.includes(placeKind(place)) && !Object.entries(street.placed).some(([id, p]) => p === place && !held.includes(id))) drawFree(place, now, near.includes(place));
    const list = Object.entries(street.placed).filter(([id]) => !held.includes(id)).map(([id, place], n) => {
      const p = points[place], m = moved(place, now), f = fallen(place, now), over = placeKind(place) === 'over';
      return { y: p.y, draw: () => draw(pictureOf(id, year), kindOf(id), p.x, p.y, p.unit, { alpha: over ? clearOf(place, main, dt) : 1, turn: (over ? 0 : windOf(n, now)) + (m.turn || 0) * (over ? 0.12 : 1), up: (f.up || 0) + (m.up || 0) * (over ? 0 : 0.5), sx: f.sx || 1, sy: (f.sy || 1) * (over ? 1 + ((m.sy || 1) - 1) * 0.6 : m.sy || 1) }) };
    });
    for (const v of guests) list.push({ y: v.y, draw: () => drawGuest(v, now) });
    for (const a of actors) list.push({ y: a.y + (a.front || 0), draw: () => drawActor(a, now) });
    if (ribbon || cutAt) list.push({ y: points['over-0'].y + 1, draw: () => drawRibbon(now) });
    // In a hand near a free place, the thing also shows at that place.
    for (const c of carried) if (c.place) list.push({ y: points[c.place].y, draw: () => draw(pictureOf(c.id, year), kindOf(c.id), points[c.place].x, points[c.place].y, points[c.place].unit, { alpha: 0.5 }) });
    for (const o of list.sort((a, b) => a.y - b.y)) o.draw();
    if (boat) drawBoat(boat, now);
    drawNight(street.placed, now);
    for (const c of carried) {
      const kind = kindOf(c.id), u = c.unit, r = u * (kind === 'over' ? 2.2 : 1.35);
      g.save(); g.globalAlpha = 0.3; g.globalCompositeOperation = 'lighter'; g.drawImage(glow, c.x - r, c.y - r, r * 2, r * 2); g.restore();
      draw(pictureOf(c.id, year), kind, c.x, c.y + MIDDLE[kind] * u, u, { turn: slow ? 0 : Math.sin(now / 190) * 0.03 });
    }
    drawBits(dt);
    for (const h of hands) drawHand(h);
  }
  /** The hand of a child in front of the camera. */
  function drawHand({ x, y, n, side, closed }) {
    const img = image(`tet-hand-${n}-${closed ? 'b' : 'a'}`), s = clamp(Math.min(W, H) * 0.2, 84, 190), way = side === 'left' ? 1 : -1;
    if (!isReady(img)) return;
    g.save(); g.translate(x, y); g.rotate(way * 0.12); g.scale(way, 1); g.drawImage(img, -s / 2, -s * 0.28, s, s); g.restore();
  }

  return {
    size, frame, burst, deck, ribbonAt,
    get points() { return points; },
    get dock() { return dock; },
    /** The middle of the street, from the far end to the landing. */
    get way() { return way; },
    wayAt: (t, side = 0) => { const p = along(t); return { x: p.x + side * p.unit, y: p.y, unit: p.unit }; },
    get layout() { return layout; },
    get isNight() { return night > 0.5; },
    dance, land: (place, at) => landed.set(place, at),
    cutRibbon: (at) => { cutAt = at; },
    /** The visitor at a point, or null. */
    guestNear: (p) => [...guests].reverse().find((v) => Math.abs(p.x - v.x) < Math.max(30, v.unit * 0.6) && p.y < v.y + 12 && p.y > v.y - Math.max(60, v.unit * 1.5)) || null,
    greet: (v, at) => { if (at - v.joyAt < 1300) return false; v.joyAt = at; return true; },
    get guests() { return guests; },
    /** The unit at a height of the screen, for a thing in the hand: far things are smaller. */
    unitAt: (y) => { const a = points['over-3'], b = points['small-0']; return mix(a.unit, b.unit, clamp((y - (a.y - a.unit)) / (b.y - a.y + a.unit))); },
  };
}
