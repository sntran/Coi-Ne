// The picture of Đảo tuyết (Snow island): one canvas with the ground, the forest, the blocks, and the friends.
//
// The things are pictures of 3D models (tools/world/snow.js). The canvas draws them from the back to the front. Each
// friend has its own dance (danceOf in js/logic/snow.js). The canvas draws again only the parts where something moves, so
// that a phone has time for the camera. The colors are in css/snow.css.

import {
  THINGS, AROUND, RIM, CELL_H, UP, BLOCK_H, DANCE_S, HIT_S, snowFile, pictureBox, toScreen, onIsland, stackAt, allThings, danceOf, hitOf,
} from '../logic/snow.js';

/** The lights of the evening: how large they are, in cells, and how high. */
const LIGHTS = { tree: [2.6, 1.6], lamp: [1.5, 1.2], campfire: [1.7, 0.35], lantern: [1.2, 0.9], igloo: [0.9, 0.2], glow: [1.25, 0.45], cabin: [3.4, 0.6], post: [1.3, 0.95], fir: [0.7, 0.8] };
/** The lights of a flame. They are never quite still: a new look after each FLAME_MS. */
const FLAMES = ['campfire', 'lantern'];
const FLAME_MS = 140;
/** How far a dance goes out of the picture of the thing, in cells. */
const DANCE_OUT = 0.85;
const LAND_S = 0.45;
/** A new thing in the hand comes down from above in this time, in milliseconds. */
const FALL_MS = 260;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const keyOf = (t) => `${t.x},${t.y},${t.h}`;

/** @param {boolean} [options.small] only one small picture of the island, where nothing dances (js/core/globe.js) */
export function snowView(canvas, { small = false } = {}) {
  const g = canvas.getContext('2d'), still = small || calm();
  const style = getComputedStyle(canvas), white = style.getPropertyValue('--sn-white') || 'white', line = style.getPropertyValue('--sn-grid') || 'white', yes = style.getPropertyValue('--sn-yes') || 'green', no = style.getPropertyValue('--sn-no') || 'red';
  const pictures = new Map(), dances = new Map(), landed = new Map(), hits = new Map(), open = new Set();
  let list = [], W = 0, H = 0, k = 1, flameAt = 0, seen = '', dirty = true, marked = [];
  /** The boxes that changed in the last drawing. The things there must go back to their place. */
  let before = [];

  /** The picture of a file, or null when it is not here yet. */
  function picture(file) {
    let img = pictures.get(file);
    if (!img) {
      img = Object.assign(new Image(), { decoding: 'async', src: file });
      img.addEventListener('load', () => { dirty = true; });
      pictures.set(file, img);
    }
    return img.complete && img.naturalWidth ? img : null;
  }
  /** The picture of a thing in the size of the screen, so that the canvas does not make it smaller in each drawing. */
  const sprites = new Map();
  let spriteT = 0;
  function sprite(file, id, T, size = 1) {
    if (T !== spriteT) { sprites.clear(); spriteT = T; }
    const name = `${file} ${size}`, img = !sprites.has(name) && picture(file);
    if (img) {
      const b = pictureBox(id), s = T * size * k, c = Object.assign(document.createElement('canvas'), { width: Math.ceil(b.width * s), height: Math.ceil(b.height * s) }), q = c.getContext('2d');
      q.imageSmoothingQuality = 'high';
      q.drawImage(img, 0, 0, c.width, c.height);
      sprites.set(name, c);
    }
    return sprites.get(name) || null;
  }
  /** A copy of a sprite in one color. solid: only the thing, without its soft shadow. */
  function painted(from, color, power, solid) {
    const c = Object.assign(document.createElement('canvas'), { width: from.width, height: from.height }), q = c.getContext('2d', { willReadFrequently: solid });
    q.drawImage(from, 0, 0);
    if (solid) {
      const d = q.getImageData(0, 0, c.width, c.height);
      for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.min(255, Math.max(0, (d.data[i] - 185) * 5));
      q.putImageData(d, 0, 0);
    }
    q.globalCompositeOperation = 'source-atop';
    q.globalAlpha = power;
    q.fillStyle = color;
    q.fillRect(0, 0, c.width, c.height);
    return c;
  }
  /** The white line around a thing, in its exact shape. */
  function outline(file, id, T, size = 1) {
    const name = `line ${file} ${size}`, from = !sprites.has(name) && sprite(file, id, T, size);
    if (from) {
      const shape = painted(from, white, 1, true), c = Object.assign(document.createElement('canvas'), { width: from.width, height: from.height }), q = c.getContext('2d'), r = Math.max(2.5, T * 0.026) * k;
      for (let i = 0; i < 16; i++) q.drawImage(shape, Math.cos((i * Math.PI) / 8) * r, Math.sin((i * Math.PI) / 8) * r);
      q.globalCompositeOperation = 'destination-out';
      q.drawImage(shape, 0, 0);
      sprites.set(name, c);
    }
    return sprites.get(name) || null;
  }
  /** The thing in red: it cannot stand here. */
  function red(file, id, T) {
    const name = `red ${file}`, from = !sprites.has(name) && sprite(file, id, T);
    if (from) sprites.set(name, painted(from, no, 0.62, false));
    return sprites.get(name) || null;
  }
  const ground = snowFile('ground'), light = snowFile('glow-light');
  const rim = AROUND.map((r) => ({ ...r, size: Math.round(r.size * 10) / 10, h: 0, rim: true, key: keyOf({ ...r, h: 0 }), depth: (r.x + r.y) * 10 }));

  /** Draw a picture of a thing at a point of the island. p: the point on the screen. m: the dance. */
  function stamp(img, id, p, T, size = 1, m = null, alpha = 1) {
    const b = pictureBox(id), s = T * size;
    g.globalAlpha = alpha;
    if (!m) { g.drawImage(img, Math.round((p.x + b.left * s) * k) / k, Math.round((p.y + b.top * s) * k) / k, img.nodeName === 'CANVAS' ? img.width / k : b.width * s, img.nodeName === 'CANVAS' ? img.height / k : b.height * s); return; }
    g.save();
    g.translate(p.x + m.x * T, p.y + m.y * T);
    g.rotate(m.turn);
    g.scale(m.wide, m.tall);
    g.drawImage(img, b.left * s, b.top * s, b.width * s, b.height * s);
    g.restore();
  }
  /** The dance of a thing at this moment, or null. */
  function moveOf(t, now) {
    const d = dances.get(t.key);
    if (d && now >= d.at) {
      const part = (now - d.at) / 1000 / DANCE_S;
      if (part < 1) {
        const m = danceOf(t.id, part), q = still ? 0 : d.power, way = t.turn === 'y' ? -1 : 1;
        return { state: d.power < 1 ? 'a' : m.state, x: (m.go * way * 0.5 + m.side) * q, y: (m.go * CELL_H * 0.5 - m.up * UP) * q, turn: m.turn * q, wide: 1 + (m.wide - 1) * q, tall: 1 + (m.tall - 1) * q };
      }
      dances.delete(t.key);
    }
    const hit = hits.get(t.key);
    if (hit !== undefined) {
      const part = (now - hit) / 1000 / HIT_S;
      if (part < 1 && !still) return { state: 'a', x: 0, y: 0, turn: 0, ...hitOf(t.id, part) };
      hits.delete(t.key);
    }
    const at = landed.get(t.key);
    if (at !== undefined) {
      const part = (now - at) / 1000 / LAND_S;
      if (part < 1 && !still) return { state: 'a', x: 0, y: -Math.max(0, 1 - part * 2.4) * 0.5, turn: 0, wide: 1 + Math.sin(Math.max(0, part - 0.4) * 5.2) * 0.12, tall: 1 - Math.sin(Math.max(0, part - 0.4) * 5.2) * 0.14 };
      landed.delete(t.key);
    }
    return null;
  }

  /** The box of a thing on the screen, with its light. out: more space on each side, in cells. */
  function boxOf(t, p, T, out = 0) {
    const b = pictureBox(t.id), s = T * t.size, lamp = LIGHTS[t.id], o = out * T;
    let x0 = p.x + b.left * s - o, y0 = p.y + b.top * s - o, x1 = p.x + (b.left + b.width) * s + o, y1 = p.y + (b.top + b.height) * s + o * 0.6;
    if (lamp && out) {
      const r = lamp[0] * T * 1.4, y = p.y - lamp[1] * UP * T;
      x0 = Math.min(x0, p.x - r); x1 = Math.max(x1, p.x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r);
    }
    return [Math.floor(x0), Math.floor(y0), Math.ceil(x1), Math.ceil(y1)];
  }
  const meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

  const path = (points, p, T) => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(p.x + x * T, p.y + y * T) : g.moveTo(p.x + x * T, p.y + y * T))); g.closePath(); };
  const FLOOR = [[-0.5, 0], [0, -CELL_H / 2], [0.5, 0], [0, CELL_H / 2]];
  /** The cells around the thing in a hand, and the frame of the cell where it goes down. */
  function drawGrid(snow, drop, to, T) {
    g.strokeStyle = line;
    g.lineWidth = Math.max(1.5, T * 0.016);
    for (let x = drop.x - 3; x <= drop.x + 3; x++) for (let y = drop.y - 3; y <= drop.y + 3; y++) {
      const far = Math.hypot(x - drop.x, y - drop.y);
      if (far > 3.2 || !onIsland(x, y) || stackAt(snow, x, y).length) continue;
      g.globalAlpha = 0.85 * (1 - far / 3.6);
      path(FLOOR, to(toScreen(x, y)), T);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  /** The thing in the hand at its cell: a green tile and a white line. A thing that cannot stand here is red. */
  function drawDrop(drop, to, T, now) {
    const p = to(toScreen(drop.x, drop.y, drop.h)), file = snowFile(drop.id, drop.look);
    if (drop.no) {
      const img = red(file, drop.id, T);
      if (img) stamp(img, drop.id, p, T, 1, null, 0.9);
      g.globalAlpha = 1;
      return;
    }
    const part = still ? 1 : Math.min(1, (now - drop.since) / FALL_MS), fall = (1 - part) ** 2 * T * 2.6;
    g.globalAlpha = 0.72;
    g.fillStyle = yes;
    path(FLOOR, p, T);
    g.fill();
    if (fall > 1) {
      // Lines of light behind the thing that comes down.
      g.globalAlpha = 0.6 * (1 - part);
      g.fillStyle = white;
      for (const [x, w, long] of [[-0.3, 0.05, 1.7], [-0.08, 0.08, 2.3], [0.16, 0.05, 1.9], [0.32, 0.035, 1.4]]) g.fillRect(p.x + x * T, p.y - fall - (0.4 + long) * T, w * T, long * T);
    }
    const q = { x: p.x, y: p.y - fall }, img = sprite(file, drop.id, T), edge = outline(file, drop.id, T);
    if (img) stamp(img, drop.id, q, T);
    if (edge) stamp(edge, drop.id, q, T);
    g.globalAlpha = 1;
  }

  return {
    size(w, h, sharp = Math.min(2, devicePixelRatio || 1)) {
      if (w === W && h === H) return;
      W = w; H = h; k = sharp; spriteT = 0;
      canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
      dirty = true;
    },
    /** The island changed. */
    set(snow) {
      const all = allThings(snow).map((t) => ({ ...t, key: keyOf(t), depth: (t.x + t.y) * 10 + t.h, size: 1 }));
      const block = new Set(all.filter((t) => THINGS[t.id]?.kind === 'block').map((t) => t.key)), has = (x, y, h) => block.has(`${x},${y},${h}`);
      // A block behind three other blocks is not on the screen.
      list = [...all.filter((t) => !(has(t.x + 1, t.y, t.h) && has(t.x, t.y + 1, t.h) && has(t.x, t.y, t.h + 1))), ...rim].sort((a, b) => a.depth - b.depth);
      for (const t of list) {
        picture(snowFile(t.id, t.turn));
        // The pictures of the dance come a moment later.
        if (!small && !RIM[t.id] && THINGS[t.id]?.kind !== 'block') setTimeout(() => ['b', 'c'].forEach((s) => picture(snowFile(t.id, t.turn, s))), 400);
      }
      dirty = true;
    },
    /** A thing dances. power: 1 for a dance, less for a small move. wait: milliseconds before it starts. */
    wake(t, power = 1, wait = 0) {
      const key = keyOf(t), now = performance.now(), d = dances.get(key);
      if (power < 1 && d) return;
      dances.set(key, { at: now + wait, power });
    },
    land(t) { landed.set(keyOf(t), performance.now()); },
    /** A snowball presses a thing down. */
    hit(t) { hits.set(keyOf(t), performance.now()); },
    /** The present with this key is open. */
    open(t, on) { open[on ? 'add' : 'delete'](keyOf(t)); dirty = true; },
    /** A friend on the screen, for a small move. */
    someFriend(rand) {
      const friends = list.filter((t) => (THINGS[t.id]?.kind === 'friend' || t.id === 'soi') && t.inside);
      return friends[Math.floor(rand() * friends.length)] || null;
    },
    /** True when the ground, the tree, the lights, and the things have their pictures. */
    ready: () => Boolean(picture(ground)) && Boolean(picture(light)) && list.every((t) => picture(snowFile(t.id, t.turn))),
    /** Make the pictures of the things one at a time, with a short stop after each, so that the page does not stand still. */
    async prepare(T) {
      const stop = () => new Promise((done) => { setTimeout(done, 0); });
      sprite(ground, 'ground', T);
      await stop();
      for (const t of list) {
        const n = sprites.size;
        sprite(snowFile(t.id, t.turn), t.id, T, t.size);
        if (sprites.size !== n) await stop();
      }
    },
    /**
     * Draw the island. T: the width of a cell in pixels. to(q): the point on the screen of a point of the island.
     * drops: { id, look, x, y, h, no, since } where the things in the hands go down. no: it cannot stand here. since: when
     * the hand took it. marks: the things under the hands. They get a white line around them.
     */
    frame({ now, T, to, snow, drops, marks = [] }) {
      const o = to({ x: 0, y: 0 }), place = `${o.x.toFixed(1)},${o.y.toFixed(1)},${T},${drops.map((d) => `${d.id}${d.look}${d.x},${d.y},${d.h}${d.no ? 'no' : ''}`).join(' ')}`;
      const all = dirty || place !== seen || drops.some((d) => now - d.since < FALL_MS + 40), flames = !still && now - flameAt > FLAME_MS, screen = [0, 0, W, H];
      const at = (t) => to(toScreen(t.x, t.y, t.h));
      if (all) for (const t of list) t.box = boxOf(t, at(t), T);
      // The boxes to draw again: where a thing moves now, and where a thing moved in the last drawing.
      const moving = all ? [] : list.filter((t) => dances.has(t.key) || landed.has(t.key) || hits.has(t.key) || (flames && FLAMES.includes(t.id))).map((t) => boxOf(t, at(t), T, DANCE_OUT)).filter((b) => meet(b, screen));
      const line = marks.map(keyOf), change = [...line.filter((q) => !marked.includes(q)), ...marked.filter((q) => !line.includes(q))];
      const boxes = all ? [screen] : [...moving, ...before, ...(change.length ? list.filter((t) => change.includes(t.key)).map((t) => t.box) : [])];
      marked = line;
      before = moving;
      if (flames) flameAt = now;
      if (!boxes.length) return;
      dirty = false;
      seen = place;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.save();
      if (!all) {
        g.beginPath();
        for (const b of boxes) g.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
        g.clip();
      }
      g.clearRect(0, 0, W, H);
      g.imageSmoothingQuality = 'medium';
      // On a sharp screen a copy of the ground needs too much memory.
      const land = k > 1 ? picture(ground) : sprite(ground, 'ground', T);
      if (land) stamp(land, 'ground', o, T);
      for (const d of drops) if (!d.no) drawGrid(snow, d, to, T);
      const glow = picture(light), waiting = drops.filter((d) => !d.no).sort((a, b) => a.x + a.y - b.x - b.y);
      for (const t of list) {
        while (waiting.length && (waiting[0].x + waiting[0].y) * 10 + waiting[0].h < t.depth) drawDrop(waiting.shift(), to, T, now);
        t.inside = meet(t.box, screen);
        const m = moveOf(t, now), lamp = LIGHTS[t.id], p = at(t), reach = m || lamp ? boxOf(t, p, T, DANCE_OUT) : t.box;
        if (!boxes.some((b) => meet(b, reach))) continue;
        // The light lies on the snow and on the things behind the lamp.
        if (glow && lamp) {
          const seed = t.x * 3 + t.y, [size, high] = lamp, r = T * size * (1 + (m ? 0.35 : 0) + (still || !FLAMES.includes(t.id) ? 0 : 0.05 * Math.sin(now / 210 + seed) + 0.03 * Math.sin(now / 90 + seed * 2)));
          g.globalAlpha = (m ? 0.8 : 0.55) * (t.id === 'tree' ? 0.7 : 1);
          g.drawImage(glow, p.x - r, p.y - high * UP * T - r * 0.85, r * 2, r * 1.7);
        }
        const state = open.has(t.key) ? 'b' : m?.state || 'a';
        const awake = state !== 'a' && sprite(snowFile(t.id, t.turn, state), t.id, T, t.size), file = snowFile(t.id, t.turn, awake ? state : 'a'), img = awake || sprite(file, t.id, T, t.size);
        if (img) stamp(img, t.id, p, T, t.size, m);
        const edge = line.includes(t.key) && outline(file, t.id, T, t.size);
        if (edge) stamp(edge, t.id, p, T, t.size, m);
      }
      for (const d of waiting) drawDrop(d, to, T, now);
      // The red thing is over everything. The white line of the other things shows also through the tree and the walls.
      for (const d of drops) {
        if (d.no) { drawDrop(d, to, T, now); continue; }
        const edge = now - d.since > FALL_MS && outline(snowFile(d.id, d.look), d.id, T);
        if (edge) stamp(edge, d.id, to(toScreen(d.x, d.y, d.h)), T, 1, null, 0.5);
        g.globalAlpha = 1;
      }
      g.restore();
    },
  };
}
