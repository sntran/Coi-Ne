// The devices of the books for older children: equal rows (multiplication), fair shares (division), parts of a whole, hours, multiples,
// weight, and the light of the sun. They have the same functions as the devices in js/logic/devices.js, and some more:
//   ask(task, state)   the problem with its numbers, as { key, params }. Sỏi says it after the story and after each part of the problem.
//   how: 'say'         there is nothing to take. The text `tip` tells what to touch, and the help does not show the good place at once.
//   spots with near    these places are near each other. A touch goes to the place whose middle is the nearest.
//   note.then          a second sentence.
//   steps, ms          in the result of a move: states that show one after the other, each for ms milliseconds.
//
// The rules are the same too: the idea is the only way to the goal, and the world shows what a move does. In most of these devices the
// child thinks first, and then the world answers: how many coops, which jump, which hour.
//
// A product has the group first, as in the schools of Vietnam: 7 × 3 is seven, three times.

import { pick, randInt, shuffle } from './random.js';
import { pieces, round, sizeTray, sum } from './device-kit.js';

const card = (id, text, x, y, w = 1.3, h = 1) => ({ id, kind: 'number', x, y, z: 1, w, h, text: String(text) });
/** A number with a small picture that tells what it counts. */
const count = (id, pic, n, x, y, s, up = 0.12) => [{ ...card(id, `\u2003\u2002${n}`, x, y, 2.3, 1.05), z: 1 }, { id: `${id}-of`, pic, x: round(x - 0.55), y: round(y + up), z: 1.1, s }];
const line = (id, text, x, y, w = 5) => ({ id, kind: 'sum', x, y, z: 1.2, w, h: 0.82, text });
const range = (n) => Array.from({ length: n }, (_, i) => i);
/** On the page, a thing that is nearer to the child is lower. The spots have no z, so this gives their y. */
const flat = (z) => round(-z * 0.365);
/** The sky with its stars, behind the Earth and the moon. */
const SPACE = { id: 'space', kind: 'space', x: 0, y: -0.35, z: -2.4, w: 10.5, h: 6.7 };

// ---- Rows: equal rows on a shelf, and all the cakes of the king ----

/** racks: how many boards the shelf has. Each problem: the number of the king, and the rows to choose from. */
export const ROWS = [
  { racks: 5, jobs: [[12, [3, 4, 5]], [15, [2, 4, 5]], [16, [3, 4, 5]], [20, [3, 4, 5]]] },
  { racks: 6, jobs: [[24, [5, 6, 7]], [28, [5, 6, 7]], [27, [6, 7, 9]], [32, [6, 7, 8]], [36, [5, 6, 7]], [30, [4, 6, 7]]] },
  { racks: 7, jobs: [[42, [5, 6, 8]], [48, [7, 8, 9]], [54, [7, 8, 9]], [56, [6, 8, 9]], [63, [7, 8, 9]], [49, [6, 7, 8]]] },
];
const RACK = { x: -1.15, step: 0.7, cake: 0.6 };
export const rows = {
  task(step, rand, { skin }) {
    const { racks, jobs } = ROWS[step - 1], [goal, sizes] = pick(rand, jobs);
    return { skin, step, racks, goal, sizes };
  },
  start: () => ({ size: 0, rows: 0 }),
  ask: (t) => ({ key: 'ask', params: { n: t.goal } }),
  tray: (t) => t.sizes.map((n) => ({ id: String(n), pic: 'chung', n, num: n, left: Infinity })),
  spots: (t, s) => [{ id: 'shelf', box: [RACK.x, 0, 6.2, t.racks * RACK.step + 0.2], tap: s.rows > 0 }],
  put(t, s, thing) {
    const n = Number(thing), now = s.size * s.rows + n;
    if (s.rows && n !== s.size) return { state: s, flash: { ...s, odd: n }, note: { key: 'odd', params: { c: s.size }, miss: true } };
    if (now > t.goal) return { state: s, flash: { ...s, odd: n }, note: { key: 'over', params: { n: now - t.goal }, miss: true } };
    const state = { size: n, rows: s.rows + 1 }, params = { c: n, r: state.rows, n: now };
    if (now === t.goal) return { state, note: { key: 'done', params } };
    return { state, note: state.rows === t.racks ? { key: 'full', params, miss: true } : { key: 'have', params } };
  },
  tap: (t, s) => (s.rows ? { state: s.rows > 1 ? { ...s, rows: s.rows - 1 } : { size: 0, rows: 0 }, note: { key: 'back' } } : null),
  done: (t, s) => s.size * s.rows === t.goal,
  fits: (t, n) => t.goal % n === 0 && t.goal / n <= t.racks,
  next(t, s) {
    if (s.rows) return this.fits(t, s.size) ? { thing: String(s.size), spot: 'shelf' } : { tap: 'shelf' };
    return { thing: String(t.sizes.find((n) => this.fits(t, n))), spot: 'shelf' };
  },
  look(t, s) {
    const { x, step, cake } = RACK, list = [], high = t.racks * step;
    for (const q of [-1, 1]) list.push({ id: `post${q}`, kind: 'wood', x: x + q * 2.95, y: 0, z: -0.3, w: 0.2, h: high + 0.35 });
    range(t.racks).forEach((i) => list.push({ id: `board${i}`, kind: 'wood', x, y: round(i * step + 0.02), z: 0, w: 6, h: 0.12 }));
    const row = (n, i, name, more = {}) => range(n).forEach((k) => list.push({ id: `${name}${i}-${k}`, pic: 'chung', x: round(x + (k - (n - 1) / 2) * cake), y: round(i * step + 0.13), z: 0.1 + k * 0.001, s: 0.88, from: String(n), ...more }));
    range(s.rows).forEach((i) => row(s.size, i, 'c'));
    // A row that does not fit lies over the shelf and falls.
    if (s.odd) row(s.odd, Math.min(s.rows, t.racks) + 0.25, 'odd', { turn: 7 });
    list.push(line('sum', s.rows ? `${s.size} × ${s.rows} = ${s.size * s.rows}` : '?', x, round(high + 0.5), 4.4));
    list.push(...count('goal', 'chung', t.goal, 3.65, 3.1, 0.95, 0.2));
    return list;
  },
};

// ---- Share: each one gets the same, and what is left is less than the number of the shares ----

const SHARE = {
  cake: [{ k: [3, 4], q: [3, 5], rest: false, sizes: [1, 2] }, { k: [4, 5], q: [4, 7], rest: true, sizes: [1, 2, 3] }, { k: [6, 6], q: [5, 9], rest: true, sizes: [1, 3, 5] }],
  paper: [{ k: [3, 4], q: [3, 5], rest: false, sizes: [1, 2] }, { k: [4, 5], q: [5, 7], rest: false, sizes: [1, 2, 5] }, { k: [6, 6], q: [6, 9], rest: false, sizes: [1, 2, 5] }],
};
const placeX = (k, i) => round((i - (k - 1) / 2) * Math.min(2.3, 9.3 / k));
export const share = {
  task(step, rand, { skin }) {
    const { k: [a, b], q: [c, d], rest, sizes } = SHARE[skin][step - 1], k = randInt(rand, a, b), q = randInt(rand, c, d), r = rest ? randInt(rand, 1, k - 1) : 0;
    return { skin, step, k, q, r, n: k * q + r, sizes };
  },
  start: () => ({ each: [] }),
  ask: (t) => ({ key: 'ask', params: { n: t.n, k: t.k } }),
  tray: (t) => t.sizes.map((n) => ({ id: String(n), pic: t.skin === 'cake' ? 'chung' : 'to', n, count: n, left: Infinity })),
  spots: (t, s) => [{ id: 'places', box: [0, -0.7, 9.4, 3], tap: s.each.length > 0 }],
  left: (t, s) => t.n - t.k * sum(s.each),
  put(t, s, thing) {
    const m = Number(thing), left = this.left(t, s);
    if (m * t.k > left) return { state: s, note: { key: 'short', params: { n: left, m }, miss: true } };
    const state = { each: [...s.each, m] }, now = left - m * t.k, q = sum(state.each);
    if (now >= t.k) return { state, note: { key: 'have', params: { q, n: now } } };
    return { state, note: { key: now ? 'rest' : 'done', params: { n: t.n, k: t.k, q, ...(now && { r: now }) } } };
  },
  tap: (t, s) => (s.each.length ? { state: { each: s.each.slice(0, -1) }, note: { key: 'back' } } : null),
  done(t, s) { return this.left(t, s) < t.k; },
  next(t, s) { const most = Math.floor(this.left(t, s) / t.k); return { thing: String(Math.max(...t.sizes.filter((n) => n <= most))), spot: 'places' }; },
  look(t, s) {
    const cake = t.skin === 'cake', q = sum(s.each), left = this.left(t, s), list = [];
    // The stack of paper is as long as the ruler. So the sheets of one share are exactly as thick as one part.
    const sheet = Math.min(0.36, 9 / t.n), wide = cake ? Math.min(2.3, 9.3 / t.k) : sheet * t.q;
    const paper = (n, x, z) => ({ id: `t${n}`, kind: 'sheet', x: round(x), y: z > 0 ? 0 : 1.2, z, w: round(sheet), h: 1.5 });
    range(t.k).forEach((i) => {
      const x = cake ? placeX(t.k, i) : (i - (t.k - 1) / 2) * wide;
      list.push(cake ? { id: `plate${i}`, pic: 'dia', x, z: 1.5, s: Math.min(1, wide / 1.75) } : { id: `gap${i}`, kind: 'gap', x: round(x), y: -0.5, z: 1.4, w: round(wide), h: 0.5, tone: i % 2, text: String(i + 1) });
      // The things of a place are numbered over all the places, so that each one flies from the heap to its place.
      range(q).forEach((j) => list.push(cake
        ? { id: `t${j * t.k + i}`, pic: 'chung', x: round(x + ((j % 3) - 1) * 0.4), y: round(0.14 + Math.floor(j / 3) * 0.33), z: 1.55 + (j % 3) * 0.01, s: 0.72 }
        : paper(j * t.k + i, x - wide / 2 + (j + 0.5) * sheet, 1.4)));
    });
    const inRow = 15;
    list.push({ id: 'table', kind: 'wood', x: 0, y: 1.05, z: -1.6, w: cake ? 7 : round(Math.min(9.6, sheet * t.n + 0.6)), h: 0.14 });
    range(left).forEach((i) => list.push(cake
      ? { id: `t${q * t.k + i}`, pic: 'chung', x: round(((i % inRow) - (Math.min(left, inRow) - 1) / 2) * 0.45), y: round(1.2 + Math.floor(i / inRow) * 0.34), z: -1.55, s: 0.66 }
      : paper(q * t.k + i, (i - (left - 1) / 2) * sheet, -1.5)));
    const rest = this.done(t, s) && left ? ` + ${left}` : '';
    list.push(line('sum', this.done(t, s) ? (rest ? `${t.n} = ${t.k} × ${q}${rest}` : `${t.n} ÷ ${t.k} = ${q}`) : `${t.n} ÷ ${t.k}`, 0, cake ? 4.1 : 4.4, 5.4));
    return list;
  },
};

// ---- Cut: strings cut a square cake into equal parts ----

export const CAKE = { half: 2.7, y: 2.98 };
const third = 1 / 3, H = CAKE.half;
/** The strings: a x + b y = c in a square from -1 to 1, and the place of the peg on the edge. */
export const STRINGS = {
  v2: { a: 1, b: 0, c: 0, peg: [0, 1] }, h2: { a: 0, b: 1, c: 0, peg: [-1, 0] },
  d1: { a: 1, b: -1, c: 0, peg: [1, 1] }, d2: { a: 1, b: 1, c: 0, peg: [-1, 1] },
  v1: { a: 1, b: 0, c: -third, peg: [-third, -1] }, v3: { a: 1, b: 0, c: third, peg: [third, -1] },
  h1: { a: 0, b: 1, c: -third, peg: [1, -third] }, h3: { a: 0, b: 1, c: third, peg: [1, third] },
};
const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
/** The part of a shape on one side of a string. */
function half(shape, { a, b, c }, side) {
  const out = [], f = ([x, y]) => side * (a * x + b * y - c);
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length], u = f(p), v = f(q);
    if (u >= 0) out.push(p);
    if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const k = u / (u - v); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
  });
  return out;
}
const area = (shape) => Math.abs(sum(shape.map(([x, y], i) => { const [p, q] = shape[(i + 1) % shape.length]; return x * q - p * y; }))) / 2;
const middle = (shape) => [0, 1].map((k) => sum(shape.map((p) => p[k])) / shape.length);
/** The parts of the cake: [{ size, at }]. The size of the full cake is 1. */
export function partsOf(strings) {
  let list = [SQUARE];
  for (const id of strings) list = list.flatMap((q) => [half(q, STRINGS[id], 1), half(q, STRINGS[id], -1)]).filter((q) => q.length > 2 && area(q) > 1e-6);
  return list.map((q) => ({ size: area(q) / 4, at: middle(q) }));
}
const isEven = (parts) => parts.every((q) => Math.abs(q.size - parts[0].size) < 1e-6);
const GOOD_CUT = { 2: ['v2'], 4: ['v2', 'h2'], 8: ['v2', 'h2', 'd1', 'd2'], 6: ['v1', 'v3', 'h2'], 9: ['v1', 'v3', 'h1', 'h3'] };
const partName = (n) => ({ key: `book.part.${n}` });
export const cut = {
  how: 'say',
  task: (step, rand, { skin }) => ({ skin, step, goals: [[2, 4], [4, 8], [6, 9]][step - 1] }),
  start: () => ({ round: 0, on: [] }),
  ask: (t, s) => ({ key: 'ask', params: { n: t.goals[s.round] } }),
  tray: () => [],
  spots: () => Object.entries(STRINGS).map(([id, { peg: [x, y] }]) => ({ id, box: [round(x * (H + 0.3)), round(CAKE.y + y * (H + 0.3) - 0.5), 1, 1], tap: true, near: true })),
  put: (t, s) => ({ state: s, note: null }),
  tap(t, s, id) {
    const goal = t.goals[s.round], on = s.on.includes(id) ? s.on.filter((q) => q !== id) : [...s.on, id], parts = partsOf(on), n = parts.length, state = { ...s, on };
    if (n === goal && isEven(parts)) {
      const last = s.round === t.goals.length - 1, params = { n, p: partName(n) };
      return { state: { round: s.round + 1, on: last ? on : [] }, flash: { ...state, apart: true }, note: last ? { key: 'done', params } : { key: 'good', params, then: { key: 'ask', params: { n: t.goals[s.round + 1] } } } };
    }
    if (on.length < s.on.length) return { state, note: { key: 'back' } };
    if (n < goal) return { state, note: { key: 'have', params: { n } } };
    return { state, note: { key: n > goal ? 'many' : 'uneven', params: { n }, miss: true } };
  },
  done: (t, s) => s.round >= t.goals.length,
  next(t, s) {
    const good = GOOD_CUT[t.goals[s.round]], bad = s.on.find((id) => !good.includes(id));
    return { tap: bad || good.find((id) => !s.on.includes(id)) };
  },
  look(t, s) {
    const over = s.round >= t.goals.length, apart = s.apart || over, goal = t.goals[Math.min(s.round, t.goals.length - 1)];
    const list = [{ id: 'cake', pic: 'chung-big', x: 0, y: CAKE.y - H, z: 0 }];
    for (const [id, { a, b, c, peg: [x, y] }] of Object.entries(STRINGS)) {
      const on = s.on.includes(id), long = a && b ? H * 2 * Math.SQRT2 : H * 2 + 0.5, turn = a && b ? (b < 0 ? -43.2 : 43.2) : a ? 90 : 0;
      list.push({ id: `peg-${id}`, kind: 'peg', x: round(x * (H + 0.3)), y: round(CAKE.y + y * (H + 0.3) - 0.2), z: 0.5, w: 0.42, h: 0.42, tone: on ? 1 : 0 });
      if (on) list.push({ id: `string-${id}`, kind: 'string', x: round(a && !b ? c * H : 0), y: round(CAKE.y + (b && !a ? c * H : 0)), z: 0.3, w: round(long), h: 0.1, turn });
    }
    if (apart) partsOf(s.on).forEach(({ at: [x, y] }, i) => list.push({ id: `part${i}`, kind: 'part', x: round(x * H), y: round(CAKE.y + y * H - 0.32), z: 0.8, w: 1, h: 0.64, text: `1/${goal}` }));
    list.push(card('goal', goal, 4.25, 5.0, 1.1, 1));
    return list;
  },
};

// ---- Clock: after so many hours, where is the short hand? ----

export const FACE = { x: 0, y: 3.0, r: 2.7, digits: 2.12 };
const CLOCK_JOBS = [
  (rand) => [{ from: randInt(rand, 6, 8), need: randInt(rand, 3, 4) }],
  (rand) => [{ from: randInt(rand, 8, 10), need: randInt(rand, 5, 8) }],
  (rand) => { const [a, b] = pick(rand, [[2, 4], [3, 3], [2, 5], [3, 4]]); return [{ from: randInt(rand, 6, 9), need: randInt(rand, 9, 11) }, { need: a * b, a, b }]; },
];
const hourOf = (h) => ((h - 1) % 12) + 1;
export const clock = {
  how: 'say',
  task: (step, rand, { skin }) => ({ skin, step, jobs: CLOCK_JOBS[step - 1](rand) }),
  start: (t) => ({ round: 0, at: t.jobs[0].from }),
  ask: (t, s) => clock.askFor(t, s.round, s.at),
  askFor(t, i, h) { const { need, a, b } = t.jobs[i]; return a ? { key: 'again', params: { a, b } } : { key: 'ask', params: { h: hourOf(h), n: need } }; },
  tray: () => [],
  spots: () => range(12).map((i) => { const a = ((i + 1) / 6) * Math.PI; return { id: `h${i + 1}`, box: [round(FACE.x + Math.sin(a) * FACE.digits), round(FACE.y + Math.cos(a) * FACE.digits - 0.5), 1, 1], tap: true, near: true }; }),
  put: (t, s) => ({ state: s, note: null }),
  tap(t, s, id) {
    const h = Number(id.slice(1)), from = hourOf(s.at), n = (h - from + 12) % 12 || 12, { need } = t.jobs[s.round], steps = range(n).map((i) => ({ ...s, at: s.at + i + 1 }));
    if (n !== need) return { state: s, steps, ms: 260, flash: { ...s, at: s.at + n, bad: true }, note: { key: n < need ? 'early' : 'late', params: { n }, miss: true } };
    const last = s.round === t.jobs.length - 1, state = { round: s.round + 1, at: s.at + n };
    return { state, steps, ms: 260, note: last ? { key: 'done', params: { h } } : { key: 'good', params: { h }, then: this.askFor(t, s.round + 1, s.at + n) } };
  },
  done: (t, s) => s.round >= t.jobs.length,
  next: (t, s) => ({ tap: `h${hourOf(s.at + t.jobs[s.round].need)}` }),
  look(t, s) {
    const { x, y, r } = FACE, list = [{ id: 'face', pic: 'clock', x, y: y - r, z: 0 }];
    range(12).forEach((i) => { const a = ((i + 1) / 6) * Math.PI; list.push({ id: `n${i + 1}`, kind: 'digit', x: round(x + Math.sin(a) * FACE.digits), y: round(y + Math.cos(a) * FACE.digits - 0.36), z: 0.2, w: 0.8, h: 0.72, text: String(i + 1) }); });
    list.push({ id: 'long', pic: 'hand-long', x, y, z: 0.3 }, { id: 'short', pic: 'hand-short', x, y, z: 0.32, turn: s.at * 30 });
    const over = this.done(t, s), job = t.jobs[Math.min(s.round, t.jobs.length - 1)];
    list.push({ id: 'pot', pic: over ? 'noi-xong' : 'noi', x: -3.75, z: 1.9 });
    if (!over) list.push({ id: 'steam', kind: 'steam', x: -3.75, y: 1.5, z: 1.8, w: 0.8, h: 1.8 }, card('need', job.a ? `${job.a} × ${job.b}` : `+${job.need}`, 3.95, 4.75, job.a ? 1.9 : 1.6, 1));
    return list;
  },
};

// ---- Boat: a thing that is too heavy for each scale. The water tells its weight ----

const BOAT = [
  { w: [4, 6], sizes: [{ n: 1 }, { n: 2 }] },
  { w: [7, 9], sizes: [{ n: 1, max: 1 }, { n: 2 }, { n: 3 }] },
  { w: [11, 13], sizes: [{ n: 2, max: 2 }, { n: 3, max: 2 }, { n: 5, max: 1 }] },
];
/** draft: how deep the empty boat is. sink: how much deeper it goes with the elephant. The mark must stay under the edge of the boat. */
export const RIVER = { top: 2.0, draft: 0.35, sink: 1.0, deck: 2.05, boat: 1.58 };
const LOAD_W = { 1: 0.74, 2: 0.93, 3: 1.1, 5: 1.34 };
export const boat = {
  task(step, rand, { skin }) {
    const { w: [a, b], sizes } = BOAT[step - 1];
    return { skin, step, sizes, weight: pick(rand, range(b - a + 1).map((i) => a + i).filter((n) => pieces(sizes, n))) };
  },
  start: () => ({ mark: false, put: [] }),
  tray: (t, s) => [{ id: 'voi', pic: 'elephant', n: 0, left: s.mark ? 0 : 1, own: true }, ...sizeTray(t.sizes, s.put, (n) => `thung-${n}`).map((q) => ({ ...q, num: q.n }))],
  spots: (t, s) => [{ id: 'boat', box: [0.2, 0.4, 6.4, 3.8], tap: s.put.length > 0 }],
  put(t, s, thing) {
    if (thing === 'voi') return { state: { ...s, mark: true }, flash: { ...s, voi: true, mark: true }, note: { key: 'mark' } };
    if (!s.mark) return { state: s, note: { key: 'first', miss: true } };
    const n = Number(thing), now = sum(s.put) + n;
    if (now > t.weight) return { state: s, flash: { ...s, put: [...s.put, n] }, note: { key: 'over', miss: true } };
    const state = { ...s, put: [...s.put, n] };
    return { state, note: { key: now === t.weight ? 'done' : 'have' } };
  },
  tap: (t, s) => (s.put.length ? { state: { ...s, put: s.put.slice(0, -1) }, note: { key: 'back' } } : null),
  done: (t, s) => s.mark && sum(s.put) === t.weight,
  next(t, s) {
    if (!s.mark) return { thing: 'voi', spot: 'boat' };
    const rest = pieces(t.sizes.map((q) => ({ ...q, max: (q.max ?? Infinity) - s.put.filter((n) => n === q.n).length })), t.weight - sum(s.put));
    return rest?.length ? { thing: String(rest[0]), spot: 'boat' } : { tap: 'boat' };
  },
  look(t, s) {
    const { top, draft, sink, deck, boat: size } = RIVER, load = sum(s.put) + (s.voi ? t.weight : 0), y = round(top - draft - (load / t.weight) * sink), x = 0.2, list = [];
    list.push({ id: 'boat', pic: 'thuyen', x, y, z: 0, s: size });
    if (s.mark) list.push({ id: 'mark', kind: 'stripe', x: x + 0.1, y: round(y + draft + sink), z: 0.1, w: 5.4, h: 0.1 });
    if (s.voi) list.push({ id: 'voi', pic: 'elephant', x: x + 0.1, y: round(y + deck), z: -0.05, s: 0.62, from: 'voi' });
    let px = -2.75, row = 0;
    s.put.forEach((n, i) => {
      const w = LOAD_W[n];
      if (px + w > 2.95) { px = -2.3; row++; }
      list.push({ id: `load${i}`, pic: `thung-${n}`, x: round(x + px + w / 2), y: round(y + deck + row * 0.74), z: -0.02 + row * 0.005, s: 1.2, from: String(n) });
      px += w;
    });
    // The water lies in front of the lower part of the boat.
    list.push({ id: 'stream', kind: 'stream', x: 0, y: 0, z: 0.4, w: 10.6, h: top });
    return list;
  },
};

// ---- Coops: how many coops for all the hens? The child says it first, and then the hens go in ----

const COOPS = [{ m: [3, 4], q: [2, 3], rest: false }, { m: [4, 5], q: [3, 4], rest: true }, { m: [6, 8], q: [4, 5], rest: true }];
const MOST_COOPS = 8;
const coopAt = (i) => [round(-3.55 + (i % 4) * 2.1), round(Math.floor(i / 4) * 1.62), -1.7];
export const coops = {
  task(step, rand, { skin }) {
    const { m: [a, b], q: [c, d], rest } = COOPS[step - 1], m = randInt(rand, a, b), q = randInt(rand, c, d), r = rest ? randInt(rand, 1, m - 1) : 0;
    return { skin, step, m, n: m * q + r, need: q + (r ? 1 : 0), q, r };
  },
  start: () => ({ k: 0, shut: false }),
  ask: (t) => ({ key: 'ask', params: { n: t.n, m: t.m } }),
  tray: (t, s) => [{ id: 'chuong', pic: 'chuong', n: 1, num: t.m, left: MOST_COOPS - s.k }],
  spots: (t, s) => [
    { id: 'yard', box: [-0.4, 0.4, 8.4, 3.4], tap: s.k > 0 },
    ...(s.k ? [{ id: 'mo', box: [4.0, -0.75, 1.9, 2], tap: true, only: 'tap' }] : []),
  ],
  put(t, s) { return { state: { ...s, k: s.k + 1 }, note: { key: 'have', params: { n: s.k + 1 } } }; },
  tap(t, s, spot) {
    if (spot === 'yard') return s.k ? { state: { ...s, k: s.k - 1 }, note: { key: 'back' } } : null;
    // Coop after coop, the hens go in.
    const steps = range(Math.min(s.k, t.need)).map((i) => ({ ...s, go: i + 1 })), last = { ...s, go: s.k };
    if (s.k < t.need) return { state: s, steps, ms: 420, flash: last, note: { key: 'few', params: { n: t.n - s.k * t.m }, miss: true } };
    if (s.k > t.need) return { state: s, steps, ms: 420, flash: last, note: { key: 'many', params: { n: s.k - t.need }, miss: true } };
    return { state: { ...s, shut: true, go: s.k }, steps, ms: 420, note: t.r ? { key: 'rest', params: { n: t.n, m: t.m, q: t.q, r: t.r } } : { key: 'done', params: { n: t.n, m: t.m, q: t.q } } };
  },
  done: (t, s) => s.shut,
  next: (t, s) => (s.k < t.need ? { thing: 'chuong', spot: 'yard' } : { tap: s.k > t.need ? 'yard' : 'mo' }),
  look(t, s) {
    const list = range(s.k).map((i) => { const [x, y, z] = coopAt(i); return { id: `coop${i}`, pic: 'chuong', x, y, z, order: i, from: 'chuong' }; });
    range(t.n).forEach((i) => {
      const c = Math.floor(i / t.m), j = i % t.m;
      if (c < (s.go || 0) && c < s.k) { const [x, y, z] = coopAt(c), four = t.m > 4 ? 4 : t.m; list.push({ id: `hen${i}`, pic: 'ga', x: round(x + ((j % four) - (four - 1) / 2) * 0.4), y: round(y + 0.2 + Math.floor(j / four) * 0.52), z: z + 0.1, order: 10, s: 0.3 }); return; }
      const inRow = 10, row = Math.floor(i / inRow);
      list.push({ id: `hen${i}`, pic: 'ga', x: round(-4.35 + (i % inRow) * 0.82 + (row % 2) * 0.35), y: 0, z: round(2.25 - row * 0.62 - (i % 3) * 0.08), s: 0.44, flip: (i * 7) % 3 === 0 });
    });
    list.push({ id: 'mo', pic: 'mo', x: 4.1, z: 2.1, alpha: s.k ? 1 : 0.45 });
    if (s.shut) list.push(line('sum', t.r ? `${t.n} = ${t.m} × ${t.q} + ${t.r}` : `${t.n} ÷ ${t.m} = ${t.q}`, -0.3, 4.6, 5.4));
    else list.push(...count('all', 'ga', t.n, 3.7, 3.55, 0.42, 0.14));
    return list;
  },
};

// ---- Jump: jumps of the same length, over the frogs, and exactly to the end ----

/** Each problem: the last leaf, the leaves with a frog, and the jumps to choose from. */
export const JUMPS = [
  [[12, [8], [2, 3, 5]], [10, [4], [2, 3, 5]], [15, [6], [2, 3, 5]], [12, [6], [3, 4, 5]]],
  [[20, [12], [4, 5, 6]], [24, [12], [4, 6, 8]], [18, [12], [4, 6, 9]], [21, [12], [3, 5, 7]], [24, [18], [5, 6, 8]]],
  [[30, [12, 25], [5, 6, 10]], [28, [12, 16], [4, 7, 8]], [27, [12, 15], [3, 6, 9]], [30, [18, 20], [5, 6, 15]]],
];
const LEAVES = 6;
export const leafAt = (i) => { if (!i) return [-4.35, 0.5]; const row = Math.floor((i - 1) / LEAVES), c = (i - 1) % LEAVES; return [round(-3.2 + (row % 2 ? LEAVES - 1 - c : c) * 1.42), round(0.5 + row * 1.04)]; };
export const jump = {
  task(step, rand, { skin }) {
    const [end, frogs, sizes] = pick(rand, JUMPS[step - 1]);
    return { skin, step, end, frogs, sizes };
  },
  start: () => ({ at: 0, by: 0 }),
  ask: (t) => ({ key: 'ask', params: { n: t.end } }),
  tray: (t) => t.sizes.map((n) => ({ id: String(n), pic: 'chan', n, num: n, left: Infinity })),
  spots: (t) => [{ id: 'pond', box: [0, 0, 9.4, Math.ceil(t.end / LEAVES) * 1.04 + 0.6], tap: false }],
  fits: (t, n) => t.end % n === 0 && !t.frogs.some((f) => f % n === 0),
  put(t, s, thing) {
    const n = Number(thing), steps = [];
    for (let at = n; ; at += n) {
      if (at > t.end) return { state: s, steps, ms: 420, flash: { at: t.end, by: n, wet: true }, note: { key: 'over', params: { n }, miss: true } };
      steps.push({ at, by: n });
      if (t.frogs.includes(at)) return { state: s, steps, ms: 420, flash: { at, by: n, frog: true }, note: { key: 'frog', params: { n: at }, miss: true } };
      if (at === t.end) return { state: { at, by: n }, steps, ms: 420, note: { key: 'done', params: { c: n, r: at / n, n: at } } };
    }
  },
  tap: () => null,
  done: (t, s) => s.at === t.end,
  next(t) { return { thing: String(t.sizes.find((n) => this.fits(t, n))), spot: 'pond' }; },
  look(t, s) {
    const rowsUp = Math.ceil(t.end / LEAVES), list = [{ id: 'pond', kind: 'pond', x: 0.35, y: 0.05, z: -1, w: 9.1, h: rowsUp * 1.04 + 0.35 }];
    for (let i = 1; i <= t.end; i++) {
      const [x, y] = leafAt(i), mine = s.by && i % s.by === 0 && i <= s.at;
      list.push({ id: `leaf${i}`, kind: 'pad', x, y: round(y - 0.42), z: 0, w: 1.12, h: 0.86, text: String(i), tone: mine ? 1 : t.frogs.includes(i) || i === t.end ? 2 : 0 });
      if (t.frogs.includes(i)) list.push({ id: `frog${i}`, pic: 'ech', x: round(x + 0.38), y: round(y + 0.12), z: 0.2, s: s.frog && s.at === i ? 0.58 : 0.45 });
    }
    const [ex, ey] = leafAt(t.end), [x, y] = leafAt(s.at), over = this.done(t, s);
    list.push({ id: 'chick', pic: 'gacon', x: round(ex + 0.36), y: round(ey + 0.1), z: 0.2, s: 0.55 });
    list.push({ id: 'dog', pic: over ? 'cho-vui' : 'cho', x: s.wet ? round(x + 0.7) : x, y: s.wet ? round(y - 0.35) : y, z: 0.4, s: 0.56 });
    if (s.wet) list.push({ id: 'splash', kind: 'splash', x: round(x + 0.7), y: round(y - 0.5), z: 0.5, w: 1.5, h: 0.6 });
    if (over) list.push(line('sum', `${s.by} × ${s.at / s.by} = ${s.at}`, 0, round(rowsUp * 1.04 + 0.6), 4.4));
    return list;
  },
};

// ---- Legs: so many heads and so many legs. How many hens, and how many dogs? ----

const LEGS = [[4, 5], [6, 8], [9, 10]];
const animalAt = (i, h) => { const front = Math.ceil(h / 2), back = i >= front, n = back ? h - front : front, k = back ? i - front : i; return [round((k - (n - 1) / 2) * 1.86), back ? -1.7 : 1.9]; };
export const legs = {
  how: 'say',
  task(step, rand, { skin }) {
    const [a, b] = LEGS[step - 1], h = randInt(rand, a, b), dogs = randInt(rand, 2, h - 2);
    return { skin, step, h, dogs, legs: h * 2 + dogs * 2 };
  },
  start: () => ({ dogs: [], ok: false }),
  ask: (t) => ({ key: 'ask', params: { h: t.h, n: t.legs } }),
  tray: () => [],
  spots: (t) => [
    ...range(t.h).map((i) => { const [x, z] = animalAt(i, t.h); return { id: `a${i}`, box: [x, flat(z), 1.7, 1.5], tap: true, near: true }; }),
    { id: 'ba', box: [0, t.h > 5 ? 2.6 : 2.35, 2.2, 1.6], tap: true, only: 'tap' },
  ],
  put: (t, s) => ({ state: s, note: null }),
  count: (t, s) => t.h * 2 + s.dogs.length * 2,
  tap(t, s, id) {
    if (id !== 'ba') return { state: { dogs: s.dogs.includes(id) ? s.dogs.filter((q) => q !== id) : [...s.dogs, id], ok: false }, note: null };
    // The grandmother counts the legs. The child thinks first, and then comes the answer.
    const n = this.count(t, s), dogs = s.dogs.length;
    if (n === t.legs) return { state: { ...s, ok: true }, note: { key: 'done', params: { g: t.h - dogs, c: dogs, n } } };
    return { state: s, flash: { ...s, told: true }, note: { key: n < t.legs ? 'few' : 'many', params: { n }, miss: true } };
  },
  done: (t, s) => s.ok,
  next(t, s) {
    const n = this.count(t, s);
    return { tap: n < t.legs ? range(t.h).map((i) => `a${i}`).find((id) => !s.dogs.includes(id)) : n > t.legs ? s.dogs.at(-1) : 'ba' };
  },
  look(t, s) {
    const dogs = s.dogs.length, hens = t.h - dogs, list = [{ id: 'bench', kind: 'wood', x: 0, y: 0, z: -2.3, w: 1.9, h: t.h > 5 ? 0.6 : 0.2 }, { id: 'ba', pic: 'ba', x: 0, y: t.h > 5 ? 0.6 : 0.2, z: -2.35 }];
    range(t.h).forEach((i) => { const [x, z] = animalAt(i, t.h), dog = s.dogs.includes(`a${i}`); list.push({ id: `${dog ? 'dog' : 'hen'}${i}`, pic: dog ? 'cho' : 'ga', x, z, flip: i % 2 === 1, s: dog ? 0.82 : 0.86 }); });
    const parts = [hens && `2 × ${hens}`, dogs && `4 × ${dogs}`].filter(Boolean).join(' + ');
    // In the first step the child sees the sum all the time.
    list.push({ id: 'sum', kind: 'sum', x: -0.9, y: 4.95, z: 1.2, w: 6.4, h: 0.82, text: `${parts} = ${t.step === 1 || s.told || s.ok ? this.count(t, s) : '?'}` });
    list.push(...count('goal', 'chan', t.legs, 3.65, 4.85, 0.72, 0.18));
    return list;
  },
};

// ---- Shade: where must the sun be, so that the shadow of the tree goes to Cuội? ----

/** The places of the sun, from the right to the left. The shadow is on the other side. A low sun makes a long shadow. */
export const SUNS = [[4.25, 2.0], [3.6, 3.7], [2.1, 4.65], [0, 4.95], [-2.1, 4.65], [-3.6, 3.7], [-4.25, 2.0]];
export const TIPS = [-3.9, -2.7, -1.5, 0, 1.5, 2.7, 3.9];
export const shade = {
  how: 'say',
  task: (step, rand, { skin }) => ({ skin, step, beds: shuffle(rand, step === 1 ? [1, 5] : step === 2 ? [0, 2, 5] : [0, 1, 4, 6].slice(0, 3)) }),
  start: () => ({ round: 0, sun: 3 }),
  ask: () => ({ key: 'ask' }),
  tray: () => [],
  spots: () => SUNS.map(([x, y], i) => ({ id: `s${i}`, box: [x, round(y - 0.6), 1.3, 1.3], tap: true, near: true })),
  put: (t, s) => ({ state: s, note: null }),
  tap(t, s, id) {
    const sun = Number(id.slice(1)), bed = t.beds[s.round], state = { ...s, sun };
    if (sun === bed) { const last = s.round === t.beds.length - 1; return { state: { round: s.round + 1, sun }, flash: { ...state, sleep: true }, note: last ? { key: 'done' } : { key: 'good', then: { key: 'ask' } } }; }
    const same = Math.sign(sun - 3) !== Math.sign(bed - 3);
    return { state, note: { key: sun === 3 ? 'noon' : same ? 'side' : Math.abs(sun - 3) < Math.abs(bed - 3) ? 'short' : 'long', miss: true } };
  },
  done: (t, s) => s.round >= t.beds.length,
  next: (t, s) => ({ tap: `s${t.beds[s.round]}` }),
  look(t, s) {
    const over = this.done(t, s), bed = TIPS[t.beds[Math.min(s.round, t.beds.length - 1)]], tip = TIPS[s.sun], sleep = s.sleep || over, [x, y] = SUNS[s.sun], list = [];
    SUNS.forEach(([a, b], i) => { if (i !== s.sun) list.push({ id: `way${i}`, kind: 'way', x: a, y: round(b - 0.2), z: -2, w: 0.4, h: 0.4 }); });
    list.push({ id: 'sun', pic: 'sun', x, y, z: -1.9, s: 1.05 }, { id: 'tree', pic: 'da', x: 0, z: 0, s: 0.78 });
    // The shadow starts at the trunk. Its crown is at the tip.
    list.push({ id: 'trunk', kind: 'dark', x: round(tip / 2), y: flat(0.35) - 0.12, z: -0.02, w: round(Math.abs(tip) + 0.2), h: 0.26 }, { id: 'crown', kind: 'dark', x: tip, y: flat(0.35) - 0.36, z: -0.03, w: round(2.3 + Math.abs(tip) * 0.14), h: 0.74 });
    list.push({ id: 'cuoi', pic: sleep ? 'cuoi-ngu' : 'cuoi-nong', x: round(bed), y: 0, z: 0.75, flip: bed > 0 });
    return list;
  },
};

// ---- Spin: the Earth turns, and the village goes from the day into the night ----

export const EARTH = { x: 0.7, y: 2.85, r: 1.75, house: 2.55 };
/** A place on the way of the village: 0 is midnight, away from the sun. Each place is three hours. Seen from the north, the Earth turns to the left. */
export const PLACES_OF_DAY = 8;
const angleOf = (k) => (k / PLACES_OF_DAY) * Math.PI * 2;
const SPIN = [[{ to: 4, key: 'noon' }, { to: 0, key: 'night' }], [{ to: 6, key: 'dusk' }, { to: 0, key: 'night' }, { to: 2, key: 'dawn' }]];
export const spin = {
  how: 'say',
  task(step, rand, { skin }) {
    if (step < 3) return { skin, step, from: 2, jobs: SPIN[step - 1] };
    const from = pick(rand, [2, 4]), adds = shuffle(rand, [2, 3, 4, 5]).slice(0, 3);
    let at = from;
    return { skin, step, from, jobs: adds.map((n) => { at = (at + n) % PLACES_OF_DAY; return { to: at, key: 'after', n: n * 3 }; }) };
  },
  start: (t) => ({ round: 0, at: t.from }),
  ask: (t, s) => { const { key, n } = t.jobs[s.round]; return { key: `ask.${key}`, params: n ? { n } : {} }; },
  tray: () => [],
  spots: () => range(PLACES_OF_DAY).map((k) => ({ id: `p${k}`, box: [round(EARTH.x + Math.cos(angleOf(k)) * EARTH.house), round(EARTH.y + Math.sin(angleOf(k)) * EARTH.house - 0.7), 1.4, 1.4], tap: true, near: true })),
  put: (t, s) => ({ state: s, note: null }),
  tap(t, s, id) {
    const k = Number(id.slice(1)), n = (k - s.at + PLACES_OF_DAY * 9) % PLACES_OF_DAY || PLACES_OF_DAY, { to } = t.jobs[s.round], steps = range(n).map((i) => ({ ...s, at: s.at + i + 1 })), is = { key: `is.${k}` };
    // In the last step the child counts the hours from the place where the village is now. A wrong place turns back.
    if (k !== to) return { state: t.step < 3 ? { ...s, at: s.at + n } : s, steps, ms: 300, flash: { ...s, at: s.at + n }, note: { ...is, miss: true, ...(t.step === 3 && { then: { key: 'hours', params: { n: n * 3 } } }) } };
    const state = { round: s.round + 1, at: s.at + n }, last = state.round === t.jobs.length;
    return { state, steps, ms: 300, note: last ? { key: 'done' } : { ...is, then: this.ask(t, state) } };
  },
  done: (t, s) => s.round >= t.jobs.length,
  next: (t, s) => ({ tap: `p${t.jobs[s.round].to}` }),
  look(t, s) {
    const { x, y, r, house } = EARTH, a = angleOf(s.at), list = [SPACE];
    list.push({ id: 'sun', pic: 'sun-big', x: -4.1, y, z: -0.5, s: 0.78 });
    range(PLACES_OF_DAY).forEach((k) => list.push({ id: `way${k}`, kind: 'way', x: round(x + Math.cos(angleOf(k)) * house), y: round(y + Math.sin(angleOf(k)) * house - 0.2), z: -0.2, w: 0.4, h: 0.4 }));
    list.push({ id: 'earth', pic: 'dat', x, y, z: 0, turn: round(-s.at * 45) });
    // The far half of the Earth has no sun.
    list.push({ id: 'dark', kind: 'nightside', x: round(x + (r + 1.5) / 2), y: round(y - r - 1.5), z: 0.5, w: r + 1.5, h: r * 2 + 3 });
    list.push({ id: 'house', pic: 'stilt', x: round(x + Math.cos(a) * (r - 0.06)), y: round(y + Math.sin(a) * (r - 0.06)), z: 0.2, s: 0.78, turn: round(90 - s.at * 45) });
    if (t.step === 3) list.push(card('hour', `${(s.at % PLACES_OF_DAY) * 3}:00`, 3.9, 0.1, 1.7, 0.95));
    return list;
  },
};

// ---- Moon: where must the moon be, so that the village sees a round moon, a half moon, or no moon? ----

export const ORBIT = { x: -1.0, y: 2.75, r: 2.15 };
/** The names of the shapes. 0 is between the Earth and the sun. Then the moon goes around, and 4 is the full moon. */
export const PHASES = ['new', 'crescent', 'half', 'gibbous', 'full', 'gibbous', 'half', 'crescent'];
const moonAt = (k) => { const a = Math.PI + (k / 8) * Math.PI * 2; return [round(ORBIT.x + Math.cos(a) * ORBIT.r), round(ORBIT.y + Math.sin(a) * ORBIT.r)]; };
const MOONS = [[[4], [0]], [[2, 6], [1, 7], [4]], [[3, 5], [2, 6], [1, 7]]];
export const moon = {
  how: 'say',
  task: (step, rand, { skin }) => ({ skin, step, goals: MOONS[step - 1].map((list) => pick(rand, list)) }),
  start: () => ({ round: 0, at: 6 }),
  ask: (t, s) => ({ key: `ask.${PHASES[t.goals[s.round]]}` }),
  tray: () => [],
  spots: () => PHASES.map((_, k) => { const [x, y] = moonAt(k); return { id: `m${k}`, box: [x, round(y - 0.6), 1.2, 1.2], tap: true, near: true }; }),
  put: (t, s) => ({ state: s, note: null }),
  tap(t, s, id) {
    const k = Number(id.slice(1)), goal = t.goals[s.round], n = (k - s.at + 80) % 8 || 8, steps = range(n).map((i) => ({ ...s, at: s.at + i + 1 })), state = { ...s, at: s.at + n };
    if (k !== goal) return { state, steps, ms: 260, note: { key: PHASES[k] === PHASES[goal] ? 'side' : `see.${PHASES[k]}`, miss: true } };
    const next = { round: s.round + 1, at: s.at + n }, last = next.round === t.goals.length;
    return { state: next, steps, ms: 260, note: last ? { key: 'done' } : { key: `see.${PHASES[k]}`, then: this.ask(t, next) } };
  },
  done: (t, s) => s.round >= t.goals.length,
  next: (t, s) => ({ tap: `m${t.goals[s.round]}` }),
  look(t, s) {
    const k = s.at % 8, goal = t.goals[Math.min(s.round, t.goals.length - 1)], [x, y] = moonAt(k), list = [SPACE];
    list.push({ id: 'sun', pic: 'sun-big', x: -4.45, y: ORBIT.y, z: -0.5, s: 0.62 }, { id: 'orbit', kind: 'orbit', x: ORBIT.x, y: round(ORBIT.y - ORBIT.r), z: -0.4, w: ORBIT.r * 2, h: ORBIT.r * 2 });
    list.push({ id: 'earth', pic: 'dat', x: ORBIT.x, y: ORBIT.y, z: 0, s: 0.42 });
    PHASES.forEach((_, i) => { const [a, b] = moonAt(i); list.push({ id: `way${i}`, kind: 'way', x: a, y: round(b - 0.2), z: -0.2, w: 0.4, h: 0.4 }); });
    list.push({ id: 'moon', pic: 'trang', x, y, z: 0.3 });
    // The two windows: the moon that the child wants, and the moon that the village sees now.
    for (const [id, py, p] of [['want', 3.35, goal], ['see', 0.55, k]]) list.push({ id: `${id}-sky`, kind: 'sky', x: 3.6, y: py, z: 0.5, w: 2.3, h: 2.5, tone: id === 'want' ? 1 : 0 }, { id: `${id}-moon`, pic: `phase-${p}`, x: 3.6, y: round(py + 1.25), z: 0.6 });
    return list;
  },
};

export const OLDER = Object.freeze({ rows, share, cut, clock, boat, coops, jump, legs, shade, spin, moon });
