// The picture of Ông Táo về trời (js/games/tao.js): the river, the sky that gets darker on the way up, the clouds, the carps with
// the kitchen gods, the sky lanterns, the gate, the dragons, the stars, and the hall of Ngọc Hoàng. One canvas draws all of them.
//
// The pictures are 3D toys (tools/world/tet-tao.js). Lengths are pixels of the stage. U is the number of pixels for one unit of the models.

import { worldData, worldFile } from './scene.js';
import { seeded } from '../logic/random.js';
import { faceOf, rollOf } from '../logic/tao.js';

/** The height of the view of each picture in units, and the place in it that goes to the point (0 is the top, 1 is the lower edge). */
const CARP = { size: 3.15, at: 0.6 };
const HEAD = { size: 2.7, at: 0.56 };
const GOD = { size: 2.15, at: 0.9 };
/** The body of a dragon: its picture is 9 units long. The neck starts `neck` units from the right edge. */
const BODY = { long: 9, high: 2.4, middle: 0.375, neck: 0.12 };
const GATE = { size: 7.2, wide: 1100 / 850, floor: 0.845, middle: 0.62 };
const KING = { size: 3.1, at: 0.96 };
const LANTERN = { size: 1.5 };
const STAR = { size: 1.24 };
/** The colors of the sky on the way up. The same number of steps is in css/tao.css. */
const SKY_STEPS = [0, 0.25, 0.5, 0.62, 0.76, 1];
/** The clouds of the far, the middle, and the near sky: how many, how large (a part of the smaller side), how fast, and how clear. */
const CLOUDS = [{ n: 5, size: 0.34, speed: 0.3, alpha: 0.75 }, { n: 4, size: 0.56, speed: 0.62, alpha: 0.95 }, { n: 2, size: 0.95, speed: 1.5, alpha: 0.9 }];
/** Not more pixels than this in the canvas, so that a tablet also draws each frame in time. */
const MOST_PIXELS = 2.6e6;
const SWIM = 'abcb';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const images = new Map();
function image(name) {
  let img = images.get(name);
  if (!img) { img = Object.assign(new Image(), { src: worldFile(name) }); images.set(name, img); }
  return img;
}
const isReady = (img) => img.complete && img.naturalWidth > 0;
/** Load the pictures before the game needs them. */
export const loadTao = (names) => Promise.all(names.map((n) => image(n).decode().catch(() => {})));

/** The names of the pictures of a carp, and of a dragon with the gods. */
export const carpFiles = (n) => [0, 1, 2, 3].flatMap((k) => ['a', 'b', 'c'].map((s) => `tao-carp-${n + 1}-${k}${s}`));
export const dragonFiles = (n) => [...[0, 1, 2, 3].map((k) => `tao-head-${n + 1}-${k}`), ...[0, 1, 2].map((k) => `tao-body-${n + 1}-${k}`)];
export const godFiles = (n) => [0, 1, 2, 3].map((k) => `tao-god-${n + 1}-${k}`);

export function taoView(canvas) {
  const g = canvas.getContext('2d');
  let W = 0, H = 0, ratio = 1, layout = 'tall', skies = [], glow = null, colors = {}, river = null, way = 0;
  const rand = seeded(23), slow = calm();
  const clouds = CLOUDS.flatMap((c, layer) => Array.from({ length: c.n }, (_, i) => ({ layer, x: (i + 0.2 + rand() * 0.6) / c.n, y: rand(), k: 1 + ((i + layer) % 3), s: 0.8 + rand() * 0.45, puff: 0 })));
  const dots = Array.from({ length: 90 }, () => ({ x: rand(), y: rand(), r: 0.6 + rand() * 1.5, t: rand() * 7 }));
  let sparks = [];

  const css = (name) => getComputedStyle(canvas).getPropertyValue(`--ta-${name}`).trim();
  const rgb = (text) => { const n = parseInt(text.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  function readColors() {
    skies = SKY_STEPS.map((_, i) => css(`sky-${i}`).split(' ').map(rgb));
    colors = Object.fromEntries(['light', 'gold', 'water', 'moon', 'pink'].map((n) => [n, css(n)]));
    glow = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
    const q = glow.getContext('2d'), r = q.createRadialGradient(64, 64, 2, 64, 64, 64), [a, b, c] = rgb(colors.light);
    for (const [at, k] of [[0, 1], [0.25, 0.62], [0.6, 0.18], [1, 0]]) r.addColorStop(at, `rgb(${a} ${b} ${c} / ${k})`);
    q.fillStyle = r;
    q.fillRect(0, 0, 128, 128);
  }
  /** Draw a picture with its middle at a point. */
  function put(name, x, y, h, { turn = 0, flip = false, alpha = 1, at = 0.5, sx = 1, sy = 1 } = {}) {
    const img = image(name);
    if (!isReady(img) || alpha <= 0) return;
    const w = (h * img.naturalWidth) / img.naturalHeight;
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y);
    if (turn) g.rotate(turn);
    g.scale((flip ? -1 : 1) * sx, sy);
    g.drawImage(img, -w / 2, -h * at, w, h);
    g.restore();
  }
  function shine(x, y, r, alpha = 1) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = alpha;
    g.drawImage(glow, x - r, y - r, r * 2, r * 2);
    g.restore();
  }
  /** A background picture that fills the stage. Returns where a point of the picture (in percent) is. */
  function cover(data) {
    const [w, h] = data.size, s = Math.max(W / w, H / h);
    return { s, x: (W - w * s) / 2, y: H - h * s, w: w * s, h: h * s, unit: (data.unit / 100) * h * s, at: ([px, py]) => ({ x: (W - w * s) / 2 + (px / 100) * w * s, y: H - h * s + (py / 100) * h * s }) };
  }
  const place = (what) => cover(worldData().tao[what][layout]);

  // ---- The parts of the picture ----

  function sky() {
    let i = 0;
    while (i < SKY_STEPS.length - 2 && way > SKY_STEPS[i + 1]) i++;
    const t = clamp((way - SKY_STEPS[i]) / (SKY_STEPS[i + 1] - SKY_STEPS[i])), mix = (a, b) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
    const [top, low] = [0, 1].map((k) => `rgb(${mix(skies[i][k], skies[i + 1][k]).join(' ')})`), r = g.createLinearGradient(0, 0, 0, H);
    r.addColorStop(0, top);
    r.addColorStop(1, low);
    g.fillStyle = r;
    g.fillRect(0, 0, W, H);
  }
  function night(now, scroll) {
    const a = clamp((way - 0.5) / 0.22);
    if (!a) return;
    g.fillStyle = colors.light;
    for (const d of dots) {
      const y = ((d.y * H + scroll * 0.08) % (H + 10)) - 5;
      g.globalAlpha = a * (0.45 + 0.5 * Math.sin(now / 600 + d.t));
      if (g.globalAlpha > 0.05) { g.beginPath(); g.arc(d.x * W, y, d.r, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
    const m = clamp((way - 0.6) / 0.14), R = Math.min(W, H) * 0.1, x = W * 0.84, y = H * (0.02 + 0.2 * m);
    if (m > 0 && way < 0.99) { shine(x, y, R * 2.6, 0.7 * m); g.globalAlpha = m; g.fillStyle = colors.moon; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.globalAlpha = 1; }
  }
  /** sight: how clear the clouds are. At the river there are none over the ground. */
  function cloudsOf(layer, scroll, now, sight = 1) {
    if (sight <= 0) return;
    const c = CLOUDS[layer], size = Math.min(W, H) * c.size, span = H + size * 1.6, dark = clamp(1 - (way - 0.62) / 0.12, 0.35), a = c.alpha * sight * (layer === 2 ? clamp(1 - (way - 0.42) / 0.1) : dark);
    for (const q of clouds) {
      if (q.layer !== layer) continue;
      const y = ((q.y * span + scroll * c.speed) % span) - size * 0.8, x = q.x * W + (slow ? 0 : Math.sin(now / 4000 + q.x * 9) * 12);
      q.at = { x, y, r: size * 0.3 * q.s };
      q.puff *= 0.94;
      put(`tao-cloud-${q.k}`, x, y, size * 0.5 * q.s, { alpha: a, sx: 1 + q.puff * 0.18, sy: 1 - q.puff * 0.14 });
    }
  }
  function drawRiver(down) {
    if (!river || down > H * 1.2) return;
    const at = place('start');
    g.drawImage(river, at.x, at.y + down, at.w, at.h);
  }
  /** The water goes over the lower part of a carp that is in the river, with rings around it. */
  function ripple(x, y, r, now) {
    g.save();
    g.strokeStyle = colors.light;
    for (let i = 0; i < 3; i++) {
      const t = ((now / 1700 + i / 3) % 1 + 1) % 1;
      g.globalAlpha = 0.55 * (1 - t);
      g.lineWidth = 2.5;
      g.beginPath(); g.ellipse(x, y, r * (0.5 + t * 0.75), r * (0.13 + t * 0.2), 0, 0, 7); g.stroke();
    }
    g.restore();
  }
  function carp(c, now) {
    const { k, left } = faceOf(c.turn), h = CARP.size * c.U, name = `tao-carp-${c.team + 1}-${k}${SWIM[Math.floor(now / 130 + c.team * 1.3) % 4]}`;
    const tilt = clamp(c.lift || 0, -1, 1) * (left ? 1 : -1) * 0.4 * (k ? 1 : 0);
    if (c.water) {
      g.save();
      g.beginPath(); g.rect(0, 0, W, c.y + h * 0.2); g.clip();
      put(name, c.x, c.y, h, { at: CARP.at, flip: left, turn: tilt });
      g.restore();
      ripple(c.x, c.y + h * 0.18, h * 0.42, now + c.team * 400);
    } else put(name, c.x, c.y, h, { at: CARP.at, flip: left, turn: tilt, alpha: c.alpha ?? 1 });
  }
  /** A triangle of a picture goes to a triangle of the stage: [x, y in the picture, x, y on the stage] for each corner. */
  function triangle(img, a, b, c) {
    const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (!det) return;
    const map = (k) => [((b[k] - a[k]) * (c[1] - a[1]) - (c[k] - a[k]) * (b[1] - a[1])) / det, ((c[k] - a[k]) * (b[0] - a[0]) - (b[k] - a[k]) * (c[0] - a[0])) / det];
    const [xx, xy] = map(2), [yx, yy] = map(3), mx = (a[2] + b[2] + c[2]) / 3, my = (a[3] + b[3] + c[3]) / 3;
    g.save();
    g.beginPath();
    // A little larger than the triangle, so that there is no line between two triangles.
    for (const q of [a, b, c]) { const dx = q[2] - mx, dy = q[3] - my, l = Math.hypot(dx, dy) || 1; g.lineTo(q[2] + (dx / l) * 1.2, q[3] + (dy / l) * 1.2); }
    g.clip();
    g.transform(xx, yx, xy, yy, a[2] - xx * a[0] - xy * a[1], a[3] - yx * a[0] - yy * a[1]);
    const x0 = Math.max(0, Math.min(a[0], b[0], c[0]) - 3), x1 = Math.min(img.naturalWidth, Math.max(a[0], b[0], c[0]) + 3);
    g.drawImage(img, x0, 0, x1 - x0, img.naturalHeight, x0, 0, x1 - x0, img.naturalHeight);
    g.restore();
  }
  /** The middle of the points around each point: a soft curve. */
  const soft = (points, r) => points.map((_, i) => {
    const k = Math.min(r, i, points.length - 1 - i);
    let x = 0, y = 0;
    for (let j = i - k; j <= i + k; j++) { x += points[j].x; y += points[j].y; }
    return { x: x / (k * 2 + 1), y: y / (k * 2 + 1) };
  });
  /**
   * A dragon. Its body is a picture of a straight body that follows a soft curve. There are three pictures: from the side, from
   * the side and above, and from above. The direction of each part says which of them shows.
   */
  function dragon(d, now) {
    const { team, U } = d, body = [0, 1, 2].map((k) => image(`tao-body-${team + 1}-${k}`)), n = d.chain.length - 1;
    if (!body.every(isReady)) return;
    const line = soft(d.chain, 3), dirOf = (points, i, r = 1) => { const a = points[Math.max(0, i - r)], b = points[Math.min(n, i + r)], l = Math.hypot(a.x - b.x, a.y - b.y) || 1; return { x: (a.x - b.x) / l, y: (a.y - b.y) / l }; };
    // The body moves as a wave, and the wave is larger at the tail.
    const points = line.map((p, i) => { const q = dirOf(line, i), w = slow ? 0 : Math.sin(now / 280 - i * 0.42) * U * 0.17 * Math.min(1, i / 7); return { x: p.x - q.y * w, y: p.y + q.x * w }; });
    // The same side shows for the whole body, and it changes only when the dragon really turns.
    const look = dirOf(points, Math.round(n / 3), Math.round(n / 3)).x;
    if (Math.abs(look) > 0.25 || d.flip === undefined) d.flip = look < 0;
    const roll = Array.from({ length: n + 1 }, (_, i) => 2 * rollOf(dirOf(points, i, 6).x).roll), up = d.flip ? -1 : 1;
    const parts = 14, s = body[0].naturalWidth / BODY.long, neck = body[0].naturalWidth - BODY.neck * s, high = body[0].naturalHeight, h0 = (high * BODY.middle * U) / s, h1 = (high * (1 - BODY.middle) * U) / s;
    const edge = Array.from({ length: parts + 1 }, (_, k) => {
      const at = (k / parts) * n, i = Math.min(n - 1, Math.floor(at)), t = at - i, p = points[i], q = points[i + 1], a = dirOf(points, i, 2), b = dirOf(points, i + 1, 2), dx = a.x + (b.x - a.x) * t, dy = a.y + (b.y - a.y) * t, l = Math.hypot(dx, dy) || 1;
      const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t, nx = (dy / l) * up, ny = (-dx / l) * up, sx = neck * (1 - k / parts);
      return { top: [sx, 0, x + nx * h0, y + ny * h0], low: [sx, high, x - nx * h1, y - ny * h1], roll: roll[i] + (roll[i + 1] - roll[i]) * t };
    });
    g.save();
    for (let k = parts - 1; k >= 0; k--) {
      const a = edge[k], b = edge[k + 1], r = (a.roll + b.roll) / 2, first = Math.min(1, Math.floor(r)), more = r - first;
      for (const [img, alpha] of [[body[first], 1], [body[first + 1], more]]) {
        if (alpha < 0.03) continue;
        g.globalAlpha = alpha;
        triangle(img, a.top, b.top, a.low);
        triangle(img, b.top, b.low, a.low);
      }
      g.globalAlpha = 1;
    }
    g.restore();
    // The gods sit on the back. Each of them looks where this part of the body goes. The lower one is nearer.
    for (const { god, p, dir } of d.gods.map((o) => ({ god: o.team, p: points[o.at], dir: dirOf(points, o.at, 3).x })).sort((a, b) => a.p.y - b.p.y)) {
      put(`tao-god-${god + 1}-${Math.min(3, Math.round(Math.abs(dir) * 3.4))}`, p.x, p.y - U * 0.12, GOD.size * U * 0.86, { at: GOD.at, flip: dir < 0, turn: dir * -0.12 });
    }
    const { k, left } = faceOf(d.turn);
    put(`tao-head-${team + 1}-${k}`, points[0].x, points[0].y, HEAD.size * U, { at: HEAD.at, flip: left, turn: clamp(d.turn, -1, 1) * 0.1 });
  }
  function lantern(l, now) {
    const h = l.size, swing = slow ? 0 : Math.sin(now / 700 + l.id) * 0.07, a = l.alpha ?? 1;
    shine(l.x, l.y, h * 1.15, a * (0.75 + 0.15 * Math.sin(now / 170 + l.id)));
    put('tao-lantern', l.x, l.y, h, { turn: swing, alpha: a });
    if (l.picture) {
      g.save();
      g.globalAlpha = a * 0.94;
      g.fillStyle = colors.light;
      g.beginPath(); g.arc(l.x, l.y + h * 0.02, h * 0.27, 0, 7); g.fill();
      g.restore();
      put(l.picture, l.x, l.y + h * 0.02, h * 0.44, { alpha: a });
    }
  }
  function drawSparks(dt) {
    sparks = sparks.filter((p) => (p.age += dt) < p.life);
    for (const p of sparks) {
      const t = p.age / p.life;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.fall * dt;
      g.globalAlpha = (1 - t) * 0.95;
      g.fillStyle = colors[p.color];
      g.beginPath(); g.arc(p.x, p.y, p.r * (1 - t * 0.6), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }

  return {
    /** The size of the stage. */
    size(w, h) {
      if (w === W && h === H && ratio === canvas.width / w) return;
      W = w; H = h;
      layout = w >= h ? 'wide' : 'tall';
      ratio = Math.min(2, devicePixelRatio || 1, Math.sqrt(MOST_PIXELS / (w * h)));
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      if (!glow) readColors();
      // The top of the river picture goes softly into the sky.
      river = null;
      const img = image(`tao-start-${layout}`), mine = layout;
      const make = () => {
        if (layout !== mine) return;
        const c = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight }), q = c.getContext('2d'), m = q.createLinearGradient(0, 0, 0, c.height * 0.3);
        q.drawImage(img, 0, 0);
        m.addColorStop(0, 'rgb(0 0 0 / 0)');
        m.addColorStop(1, 'rgb(0 0 0 / 1)');
        q.globalCompositeOperation = 'destination-in';
        q.fillStyle = m;
        q.fillRect(0, 0, c.width, c.height);
        river = c;
      };
      if (isReady(img)) make(); else img.decode().then(make, () => {});
    },
    get layout() { return layout; },
    /** The place of the carps on the water. */
    water: () => place('start').at(worldData().tao.start[layout].water),
    /** The place of the king, and the size of one unit in the hall. */
    hall() { const at = place('palace'); return { ...at.at(worldData().tao.palace[layout].king), unit: at.unit }; },
    /** The size of the gate, and how far its opening is above its middle point. */
    gate() { const unit = Math.min((W * 1.26) / (GATE.size * GATE.wide), (H * 0.94) / GATE.size); return { unit, high: unit * GATE.size, half: unit * 1.5 }; },
    /** The sky has the right color at once. */
    jump(to) { way = to; },
    /** The cloud that a carp flies through. */
    cloudAt: (p) => clouds.find((c) => c.layer === 1 && c.at && Math.hypot(c.at.x - p.x, (c.at.y - p.y) * 1.6) < c.at.r) || null,
    puff(cloud) { cloud.puff = 1; },
    sparkle(x, y, n, speed, color = 'gold', { r = 4, fall = 60, life = 0.9 } = {}) {
      for (let i = 0; i < (slow ? n / 3 : n); i++) { const a = Math.random() * 6.3, v = speed * (0.3 + Math.random() * 0.8); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: r * (0.5 + Math.random()), age: 0, life: life * (0.6 + Math.random() * 0.7), color, fall }); }
    },
    frame(s) {
      if (!W) return;
      way += (s.way - way) * Math.min(1, s.dt * 0.9);
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      sky();
      night(s.now, s.scroll);
      cloudsOf(0, s.scroll, s.now);
      const sight = s.river === null ? 1 : clamp(s.river / (H * 0.6) - 0.3);
      if (s.palace !== null) {
        const at = place('palace'), img = image(`tao-palace-${layout}`), k = this.hall();
        if (isReady(img)) {
          shine(k.x, k.y - k.unit * 1.6 + s.palace, k.unit * 4.4, 0.8);
          g.drawImage(img, at.x, at.y + s.palace, at.w, at.h);
          for (const d of s.dragons) dragon(d, s.now);
          put(`tao-king-${s.laugh ? 2 : 1}`, k.x, k.y + s.palace + (s.laugh && !slow ? Math.abs(Math.sin(s.now / 160)) * -k.unit * 0.07 : 0), KING.size * k.unit, { at: KING.at });
        }
      }
      if (s.river !== null) drawRiver(s.river);
      if (s.palace === null) cloudsOf(1, s.scroll, s.now, sight);
      for (const b of s.birds) put(`tao-stork-${Math.floor(s.now / 260 + b.id) % 2 + 1}`, b.x, b.y, b.size, { flip: b.way < 0 });
      if (s.gate) {
        const k = this.gate();
        shine(s.gate.x, s.gate.y, k.high * (0.42 + 0.3 * s.gate.light), 0.75);
        put('tao-gate', s.gate.x, s.gate.y, k.high, { at: GATE.middle });
      }
      for (const l of s.lanterns) lantern(l, s.now);
      for (const q of s.stars) { if (q.got) continue; shine(q.x, q.y, q.size * 0.9, 0.6); put('tao-star', q.x, q.y, q.size * STAR.size, { turn: slow ? 0 : Math.sin(s.now / 500 + q.id) * 0.18 }); }
      if (s.palace === null) for (const d of s.dragons) dragon(d, s.now);
      for (const c of s.carps) carp(c, s.now);
      if (s.palace === null) cloudsOf(2, s.scroll, s.now, sight);
      drawSparks(s.dt);
      if (s.flash > 0) { g.globalAlpha = clamp(s.flash); g.fillStyle = colors.light; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    },
    lanternSize: () => Math.min(W, H) * 0.34 * (LANTERN.size / 1.5),
  };
}
