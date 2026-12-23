// The picture of Đảo tuyết (Snow island): one canvas with the ground, the forest, the blocks, and the friends.
//
// The things are pictures of 3D models (tools/world/snow.js). The canvas draws them from the back to the front. Each
// friend has its own dance (danceOf in js/logic/snow.js). The canvas draws again only the parts where something moves, so
// that a phone has time for the camera. The colors are in css/snow.css.

import {
  THINGS, AROUND, RIM, CELL_H, UP, BLOCK_H, DANCE_S, snowFile, pictureBox, toScreen, onIsland, stackAt, allThings, danceOf,
} from '../logic/snow.js';

/** The lights of the evening: how large they are, in cells, and how high. */
const LIGHTS = { tree: [2.6, 1.6], lamp: [1.5, 1.2], campfire: [1.7, 0.35], lantern: [1.2, 0.9], igloo: [0.9, 0.2], cake: [0.9, 0.4], glow: [1.25, 0.45], cabin: [1.9, 0.7], fir: [0.7, 0.8] };
/** The lights of a flame. They are never quite still: a new look after each FLAME_MS. */
const FLAMES = ['campfire', 'lantern', 'cake'];
const FLAME_MS = 140;
/** How far a dance goes out of the picture of the thing, in cells. */
const DANCE_OUT = 0.85;
const LAND_S = 0.45;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const keyOf = (t) => `${t.x},${t.y},${t.h}`;

export function snowView(canvas) {
  const g = canvas.getContext('2d'), still = calm();
  const style = getComputedStyle(canvas), white = style.getPropertyValue('--sn-white') || 'white', line = style.getPropertyValue('--sn-grid') || 'white';
  const pictures = new Map(), dances = new Map(), landed = new Map(), open = new Set();
  let list = [], W = 0, H = 0, k = 1, flameAt = 0, seen = '', dirty = true;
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
  function drawDrop(drop, to, T) {
    const p = to(toScreen(drop.x, drop.y, drop.h)), img = picture(snowFile(drop.id, drop.look)), up = (THINGS[drop.id].kind === 'block' ? BLOCK_H : 0.9) * UP, c = CELL_H / 2;
    if (img) stamp(img, drop.id, p, T, 1, null, 0.62);
    g.globalAlpha = 1;
    path([[-0.5, 0], [0, c], [0.5, 0], [0.5, -up], [0, -c - up], [-0.5, -up]], p, T);
    g.lineJoin = 'round';
    g.strokeStyle = white;
    g.lineWidth = Math.max(4, T * 0.045);
    g.stroke();
  }

  return {
    size(w, h) {
      if (w === W && h === H) return;
      W = w; H = h; k = Math.min(2, devicePixelRatio || 1); spriteT = 0;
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
        if (!RIM[t.id] && THINGS[t.id]?.kind !== 'block') setTimeout(() => ['b', 'c'].forEach((s) => picture(snowFile(t.id, t.turn, s))), 400);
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
    /** The present with this key is open. */
    open(t, on) { open[on ? 'add' : 'delete'](keyOf(t)); dirty = true; },
    /** A friend on the screen, for a small move. */
    someFriend(rand) {
      const friends = list.filter((t) => (THINGS[t.id]?.kind === 'friend' || t.id === 'soi') && t.inside);
      return friends[Math.floor(rand() * friends.length)] || null;
    },
    /** True when the ground, the tree, and the things have their pictures. */
    ready: () => Boolean(picture(ground)) && list.every((t) => picture(snowFile(t.id, t.turn))),
    /**
     * Draw the island. T: the width of a cell in pixels. to(q): the point on the screen of a point of the island.
     * drop: { id, look, x, y, h } where the thing in the hand goes down, or null.
     */
    frame({ now, T, to, snow, drops }) {
      const o = to({ x: 0, y: 0 }), place = `${o.x.toFixed(1)},${o.y.toFixed(1)},${T},${drops.map((d) => `${d.id}${d.x},${d.y},${d.h}`).join(' ')}`;
      const all = dirty || place !== seen, flames = !still && now - flameAt > FLAME_MS, screen = [0, 0, W, H];
      const at = (t) => to(toScreen(t.x, t.y, t.h));
      if (all) for (const t of list) t.box = boxOf(t, at(t), T);
      // The boxes to draw again: where a thing moves now, and where a thing moved in the last drawing.
      const moving = all ? [] : list.filter((t) => dances.has(t.key) || landed.has(t.key) || (flames && FLAMES.includes(t.id))).map((t) => boxOf(t, at(t), T, DANCE_OUT)).filter((b) => meet(b, screen));
      const boxes = all ? [screen] : [...moving, ...before];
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
      for (const d of drops) drawGrid(snow, d, to, T);
      const glow = picture(light), waiting = [...drops].sort((a, b) => a.x + a.y - b.x - b.y);
      for (const t of list) {
        while (waiting.length && (waiting[0].x + waiting[0].y) * 10 + waiting[0].h < t.depth) drawDrop(waiting.shift(), to, T);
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
        const img = (state !== 'a' && sprite(snowFile(t.id, t.turn, state), t.id, T, t.size)) || sprite(snowFile(t.id, t.turn), t.id, T, t.size);
        if (img) stamp(img, t.id, p, T, t.size, m);
      }
      for (const d of waiting) drawDrop(d, to, T);
      g.restore();
    },
  };
}
