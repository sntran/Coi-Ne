// Change a flat SVG picture (for example from Twemoji) into cut paper: each shape becomes a piece of
// paper with an uneven edge and a hard shadow, each line becomes a crayon line, and each color becomes
// the nearest color of PAPER. The result is in a box of 64 x 64, as all the paper pictures.

import { PAPER, cut, crayon } from '../../js/core/paper.js';
import { pathPoints, oval } from '../../js/logic/paper.js';

const BOX = 64;

const rgb = (hex) => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
};
/** The place of a color in the Lab space. There, the distance is how different the colors look. */
function lab(hex) {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [x, y, z] = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883].map(f);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const LAB = Object.entries(PAPER).map(([name, hex]) => [name, lab(hex)]);

// The colors that the nearest color does not show well.
const SAME = {
  '#ffcc4d': 'yellow', '#ffac33': 'orange', '#f4900c': 'orange', '#ffd983': 'straw', '#ffe8b6': 'cream', '#fff8e8': 'white', '#ffffff': 'white',
  '#dd2e44': 'red', '#be1931': 'red', '#a0041e': 'brown', '#a80018': 'brown', '#ea596e': 'pink', '#f4abba': 'pink', '#e75a70': 'pink',
  '#f7dece': 'skin', '#eec2ad': 'tan', '#e0aa94': 'tan', '#c1694f': 'wood', '#d99e82': 'tan', '#662113': 'brown', '#bf6952': 'brown', '#77b255': 'leaf', '#a6d388': 'leaf', '#5c913b': 'green', '#3e721d': 'green',
  '#55acee': 'blue', '#5dadec': 'blue', '#3b88c3': 'sea', '#226699': 'sea', '#1c6399': 'sea', '#bbddf5': 'mist', '#ccd6dd': 'mist', '#e1e8ed': 'white', '#f5f8fa': 'white',
  '#99aab5': 'pale', '#66757f': 'stone', '#292f33': 'ink', '#31373d': 'ink', '#272b2b': 'ink', '#9266cc': 'purple', '#744eaa': 'purple', '#553788': 'purple', '#aa8dd8': 'pale',
};
const long = (hex) => (hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex).toLowerCase();
/** The name in PAPER of the color that looks most like this one. */
export function nearest(hex) {
  const key = long(hex);
  if (SAME[key]) return SAME[key];
  const p = lab(key);
  return LAB.map(([name, q]) => [name, Math.hypot(...p.map((v, i) => v - q[i]))]).sort((a, b) => a[1] - b[1])[0][0];
}

const num = (attrs, name, other = 0) => (attrs[name] === undefined ? other : Number(attrs[name]));
const turnOf = (text = '') => {
  const m = text.match(/rotate\(([^)]+)\)/);
  if (!m) return (p) => p;
  const [a, cx = 0, cy = 0] = m[1].split(/[\s,]+/).map(Number);
  const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
  return ({ x, y }) => ({ x: cx + (x - cx) * c - (y - cy) * s, y: cy + (x - cx) * s + (y - cy) * c });
};

/** The shapes of an SVG text, one after the other: the points in the box of 64 x 64, and the colors. */
export function shapesOf(text) {
  const [left, top, width, height] = text.match(/viewBox="([^"]+)"/)[1].split(/[\s,]+/).map(Number);
  const k = BOX / Math.max(width, height);
  const dx = (BOX - width * k) / 2 - left * k;
  const dy = (BOX - height * k) / 2 - top * k;
  const parents = [{}];
  const out = [];
  for (const [, close, tag, inside, self] of text.matchAll(/<(\/?)(svg|g|path|circle|ellipse|rect)\b([^>]*?)(\/?)>/g)) {
    if (close) {
      parents.pop();
      continue;
    }
    const own = Object.fromEntries([...inside.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    const attrs = { ...parents.at(-1), ...own };
    if (tag === 'svg' || tag === 'g') {
      if (!self) parents.push(Object.fromEntries(['fill', 'stroke', 'stroke-width', 'opacity'].filter((n) => attrs[n]).map((n) => [n, attrs[n]])));
      continue;
    }
    let d = own.d;
    if (tag === 'circle') d = oval(num(own, 'cx'), num(own, 'cy'), num(own, 'r'));
    if (tag === 'ellipse') d = oval(num(own, 'cx'), num(own, 'cy'), num(own, 'rx'), num(own, 'ry'));
    if (tag === 'rect') d = `M${num(own, 'x')} ${num(own, 'y')}h${own.width}v${own.height}h-${own.width}Z`;
    const turn = turnOf(own.transform);
    const place = (step) => pathPoints(d, step / k).map(({ points, closed }) => ({ closed, points: points.map(turn).map(({ x, y }) => ({ x: x * k + dx, y: y * k + dy })) }));
    const lines = place(1.2);
    const all = lines.flatMap((l) => l.points);
    const box = { x: Math.min(...all.map((p) => p.x)), y: Math.min(...all.map((p) => p.y)), x2: Math.max(...all.map((p) => p.x)), y2: Math.max(...all.map((p) => p.y)) };
    const small = Math.min(box.x2 - box.x, box.y2 - box.y);
    out.push({
      // The scissors make small flat parts. They are shorter on a small piece.
      d: place(small < 6 ? 1.4 : small < 14 ? 2.4 : 3.8).map((l) => `M${l.points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}${l.closed ? 'Z' : ''}`).join(''),
      lines,
      box,
      area: (box.x2 - box.x) * (box.y2 - box.y),
      small,
      fill: attrs.fill === undefined ? '#000000' : attrs.fill,
      stroke: attrs.stroke,
      line: num(attrs, 'stroke-width', 1) * k,
    });
  }
  return out;
}

const around = (s, name) => (s.fill === 'none' ? '' : `<path d="${s.d}" fill="${PAPER[name]}" stroke="${PAPER[name]}" stroke-width="3.6" stroke-linejoin="round"/>`);

// The crayon that a child takes for a paper of this color.
const CRAYON = {
  red: 'pink', orange: 'yellow', yellow: 'orange', leaf: 'green', green: 'leaf', blue: 'sea', sea: 'blue', purple: 'pale', pale: 'stone', stone: 'pale',
  brown: 'wood', wood: 'brown', tan: 'brown', pink: 'red', straw: 'wood', cream: 'straw', white: 'pale', mist: 'blue', skin: 'tan', ink: 'stone',
};

/** The parts of a horizontal line that are inside a shape: [from, to], from left to right. */
function inside(lines, y) {
  const xs = [];
  for (const { points } of lines) {
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      if ((p.y > y) !== (q.y > y)) xs.push(p.x + ((y - p.y) / (q.y - p.y)) * (q.x - p.x));
    });
  }
  xs.sort((a, b) => a - b);
  return Array.from({ length: xs.length >> 1 }, (_, i) => [xs[2 * i], xs[2 * i + 1]]);
}

/**
 * The crayon on a large piece, along its right edge.
 * @param {'zig'|'lines'|'edge'} kind a line from side to side, short lines, or one line along the edge
 */
function shade(shape, name, kind) {
  const { y, y2 } = shape.box;
  const right = [];
  const step = kind === 'edge' ? 2.4 : Math.max(3.6, (y2 - y) / (kind === 'zig' ? 12 : 9));
  for (let at = y + (y2 - y) * 0.2; at < y + (y2 - y) * 0.76; at += step) {
    const last = inside(shape.lines, at).at(-1);
    if (last && last[1] - last[0] > 13) right.push([last[1], at]);
    else if (right.length) break;
  }
  if (right.length < 4) return '';
  const p = (x, yy) => `${x.toFixed(1)} ${yy.toFixed(1)}`;
  if (kind === 'lines') return crayon(right.map(([x, at]) => `M${p(x - 11, at + 2)}L${p(x - 5, at - 2)}`).join(''), name, 2.6, 0.4);
  return crayon(`M${right.map(([x, at], i) => p(x - (kind === 'edge' ? 5.4 : i % 2 ? 4.4 : 10.5), at)).join('L')}`, name, 2.8, 0.5);
}

/**
 * The paper version of a picture.
 * @param {string} text the SVG text
 * @param {Record<number, string>} change other colors for shapes: the number of the shape, and a name from PAPER,
 *   '' for a shape that is not there, or 'crayon:name' for the area of the shape in crayon
 * @param {{back?: string, shades?: number}} options back: the color of a piece behind the picture that is a
 *   little larger, for a white thing on white paper; shades: how many large pieces get crayon lines, and
 *   kind: how the lines go (see shade)
 */
export function cutPicture(text, change = {}, { back = '', shades = 0, kind = 'zig' } = {}) {
  const shapes = shapesOf(text);
  const large = shapes.map((s, i) => ({ s, i })).filter(({ s, i }) => s.fill !== 'none' && s.small > 20 && change[i] !== '')
    .sort((a, b) => b.s.area - a.s.area).slice(0, shades).map(({ i }) => i);
  const edge = back ? `<g transform="translate(0.7 1.8)" opacity="0.2">${shapes.map((s) => around(s, 'ink')).join('')}</g>${shapes.map((s) => around(s, back)).join('')}` : '';
  return edge + shapes.map((s, i) => {
    const other = change[i];
    if (other === '') return '';
    const flat = s.small < 11;
    let out = '';
    if (s.fill !== 'none') {
      const fill = other || nearest(s.fill);
      const small = Math.max(0.12, Math.min(0.75, s.small / 22));
      out = fill.startsWith('crayon:')
        ? `<path d="${s.d}" fill="url(#crayon-${fill.slice(7)}) ${PAPER[fill.slice(7)]}"/>`
        : cut(s.d, fill, { flat, rough: small, step: 5, seed: 1 + (i % 3) });
      if (large.includes(i) && CRAYON[fill]) out += shade(s, CRAYON[fill], kind);
    }
    if (s.fill === 'none' && s.stroke && s.stroke !== 'none') out += crayon(s.d, other || nearest(s.stroke), Math.max(1.4, s.line * 0.8), 0.3);
    return out;
  }).join('');
}
