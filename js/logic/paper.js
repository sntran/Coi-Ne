// The edges of the cut paper pictures. A person cuts paper with scissors: the edges are a little
// uneven, with small flat parts. roughPath() changes a smooth SVG path in this way. The change
// depends only on the place, so that two pieces with the same edge still fit. No DOM.

const NUMBER = '-?(?:\\d+\\.?\\d*|\\.\\d+)(?:e-?\\d+)?';
const NUMBERS = new RegExp(NUMBER, 'gi');
// The two flags of an arc can stand with no space after them ("0 0110 10").
const ARC = new RegExp(`(${NUMBER})[\\s,]*(${NUMBER})[\\s,]*(${NUMBER})[\\s,]*([01])[\\s,]*([01])[\\s,]*(${NUMBER})[\\s,]*(${NUMBER})`, 'gi');
const SIZE = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

const lerp = (a, b, t) => a + (b - a) * t;

/** A fixed "random" number from -1 to 1 for a point of a grid. */
function grid(x, y, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
}

/** Smooth noise from -1 to 1: near points have near values. */
export function noise(x, y, seed = 0) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const u = (x - x0) ** 2 * (3 - 2 * (x - x0));
  const v = (y - y0) ** 2 * (3 - 2 * (y - y0));
  return lerp(lerp(grid(x0, y0, seed), grid(x0 + 1, y0, seed), u), lerp(grid(x0, y0 + 1, seed), grid(x0 + 1, y0 + 1, seed), u), v);
}

/** The points of an arc of an ellipse (the A command of SVG). */
function arcPoints(from, rx, ry, turn, large, sweep, to, step) {
  if (!rx || !ry) return [to];
  const phi = (turn * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (from.x - to.x) / 2;
  const dy = (from.y - to.y) / 2;
  const px = cos * dx + sin * dy;
  const py = -sin * dx + cos * dy;
  const grow = Math.max(1, Math.sqrt((px / rx) ** 2 + (py / ry) ** 2));
  const a = Math.abs(rx) * grow;
  const b = Math.abs(ry) * grow;
  const top = Math.max(0, a * a * b * b - a * a * py * py - b * b * px * px);
  const k = (large === sweep ? -1 : 1) * Math.sqrt(top / (a * a * py * py + b * b * px * px || 1));
  const cx = (k * a * py) / b;
  const cy = (-k * b * px) / a;
  const mx = cos * cx - sin * cy + (from.x + to.x) / 2;
  const my = sin * cx + cos * cy + (from.y + to.y) / 2;
  const start = Math.atan2((py - cy) / b, (px - cx) / a);
  let angle = Math.atan2((-py - cy) / b, (-px - cx) / a) - start;
  if (sweep && angle < 0) angle += 2 * Math.PI;
  if (!sweep && angle > 0) angle -= 2 * Math.PI;
  const n = Math.max(3, Math.ceil((Math.abs(angle) * Math.max(a, b)) / step));
  return Array.from({ length: n }, (_, i) => {
    const w = start + (angle * (i + 1)) / n;
    return { x: mx + a * Math.cos(w) * cos - b * Math.sin(w) * sin, y: my + a * Math.cos(w) * sin + b * Math.sin(w) * cos };
  });
}

/**
 * The points of a path: a list of lines, and each line has its points and "closed".
 * @param {string} d the path, with all the commands of SVG
 * @param {number} step the distance between two points
 */
export function pathPoints(d, step = 4) {
  const lines = [];
  let line = null;
  let at = { x: 0, y: 0 };
  let start = at;
  let handle = null; // the last control point, for S and T
  let last = '';
  const add = (points) => {
    if (!line) lines.push(line = { points: [at], closed: false });
    line.points.push(...points);
    at = points[points.length - 1];
  };
  const curve = (points) => {
    let length = 0;
    for (let i = 1; i < points.length; i++) length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    const n = Math.max(1, Math.ceil(length / step));
    add(Array.from({ length: n }, (_, i) => {
      const t = (i + 1) / n;
      let list = points;
      while (list.length > 1) list = list.slice(1).map((p, k) => ({ x: lerp(list[k].x, p.x, t), y: lerp(list[k].y, p.y, t) }));
      return list[0];
    }));
  };
  for (const [, letter, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    let type = letter.toUpperCase();
    const relative = letter !== type;
    const values = (type === 'A' ? [...rest.matchAll(ARC)].flatMap((m) => m.slice(1)) : rest.match(NUMBERS) || []).map(Number);
    const size = SIZE[type];
    for (let i = 0; i < Math.max(1, size ? values.length / size : 1); i++) {
      const v = values.slice(i * size, (i + 1) * size);
      const p = (k) => ({ x: v[k] + (relative ? at.x : 0), y: v[k + 1] + (relative ? at.y : 0) });
      if (type === 'Z') {
        if (line) line.closed = true;
        line = null;
        at = start;
      } else if (type === 'M') {
        at = p(0);
        start = at;
        line = null;
        type = 'L'; // More pairs of numbers after M are lines.
      } else if (type === 'L') curve([at, p(0)]);
      else if (type === 'H') curve([at, { x: v[0] + (relative ? at.x : 0), y: at.y }]);
      else if (type === 'V') curve([at, { x: at.x, y: v[0] + (relative ? at.y : 0) }]);
      else if (type === 'C' || type === 'S') {
        const smooth = type === 'S';
        const first = smooth ? (/[CS]/.test(last) ? { x: 2 * at.x - handle.x, y: 2 * at.y - handle.y } : at) : p(0);
        const second = p(smooth ? 0 : 2);
        const end = p(smooth ? 2 : 4);
        curve([at, first, second, end]);
        handle = second;
      } else if (type === 'Q' || type === 'T') {
        const middle = type === 'Q' ? p(0) : /[QT]/.test(last) ? { x: 2 * at.x - handle.x, y: 2 * at.y - handle.y } : at;
        curve([at, middle, p(type === 'Q' ? 2 : 0)]);
        handle = middle;
      } else if (type === 'A') add(arcPoints(at, v[0], v[1], v[2], v[3], v[4], p(5), step));
      last = type;
    }
  }
  return lines;
}

const memory = new Map();
const short = (n) => String(Math.round(n * 10) / 10);

/**
 * A path with the edge of cut paper.
 * @param {string} d a smooth path
 * @param {{size?: number, step?: number, seed?: number}} options size: how far a point can move;
 *   step: the length of the small flat parts; seed: another number gives another edge
 */
export function roughPath(d, { size = 0.9, step = 4.5, seed = 1 } = {}) {
  const key = `${size}|${step}|${seed}|${d}`;
  let out = memory.get(key);
  if (!out) {
    const move = ({ x, y }) => `${short(x + noise(x / 11, y / 11, seed) * size)} ${short(y + noise(x / 11 + 40, y / 11, seed) * size)}`;
    out = pathPoints(d, step).map(({ points, closed }) => `M${points.map(move).join('L')}${closed ? 'Z' : ''}`).join('');
    memory.set(key, out);
  }
  return out;
}

/** The path of a circle or an ellipse. */
export function oval(x, y, rx, ry = rx) {
  return `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
}
