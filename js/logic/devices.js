// The devices of the library (Thư viện). A device is one kind of problem that the child solves with the hands, for example to join
// pieces to a length, or to raise the water in a jar. A book (js/logic/books.js) uses a device with its own numbers and its own
// pictures (the skin). So a new book needs no new code when it uses these devices. These functions do not use the DOM.
//
// All the devices have the same functions:
//   task(step, rand, opts)  the numbers of a new problem. opts come from the book.
//   start(task)             the state at the start
//   tray(task, state)       the things that the child can take: [{ id, pic, n, count, left, dots }]. count: how many pictures show.
//                           left: how many the child can still take. dots: the child must see this number.
//   spots(task, state)      the places for the things: [{ id, box: [x, y, w, h], tap }]. x is the middle and y is the lower edge, in units of
//                           the book. A thing with one tap goes to the first spot. tap: a tap on the spot does something.
//                           wide: the finger can touch all of the page for it, not only the box.
//   put(task, state, thing, spot)   put a thing. Returns { state, note, flash }.
//   tap(task, state, spot, item)    tap a spot with an empty hand. The same result, or null. item: on a wide spot, the picture with
//                           `touch` that is the nearest to the finger.
//   done(task, state)
// The devices for older children are in js/logic/devices-older.js. They have some more functions.
//   how                     true when the text `tip` tells how to play, and not how to think. Then the child hears it at the start.
//   next(task, state)       a good next move: { thing, spot } or { tap: spot, item }. The help shows it, and the tests play with it.
//   look(task, state)       the pictures of the state (see js/core/popup.js)
//
// The rules of a device:
// - The idea is the only way to the goal. There is no answer to choose, and no button gives the answer.
// - The world shows at once what a move does, and why it is too short, too long, or not equal. Nobody says "wrong".
// - The child can take each thing back at no cost.
// note: { key, params, miss }. The text is book.<device>.<skin>.<key>. miss: the move did not help.
// flash: a state that shows for a moment only, for example a piece that is too long and falls down.

import { pick, randInt, shuffle } from './random.js';
import { clamp, pieces, round, sizeTray, sum, used } from './device-kit.js';
import { OLDER } from './devices-older.js';

export { pieces };

/** How far the camera of all the book pictures looks down, in radians. */
export const BOOK_UP = 0.35;

// ---- Join: pieces go end to end, and the length must fit ----

/** The length of one joint (đốt) of bamboo, in units of the book. */
export const JOINT = 0.62;
const JOIN = {
  stream: { gaps: [[3, 5], [6, 7], [8, 10]], sizes: [[{ n: 1 }, { n: 2 }, { n: 3 }], [{ n: 2 }, { n: 3 }, { n: 4 }], [{ n: 2, max: 2 }, { n: 3, max: 2 }, { n: 5, max: 1 }]] },
  dike: { gaps: [[4, 5], [6, 7], [8, 9]], sizes: [[{ n: 1 }, { n: 2 }], [{ n: 1, max: 1 }, { n: 2 }, { n: 3 }], [{ n: 1, max: 1 }, { n: 2, max: 2 }, { n: 3, max: 2 }]] },
};
export const join = {
  task(step, rand, { skin }) {
    const { gaps, sizes } = JOIN[skin], list = sizes[step - 1], [a, b] = gaps[step - 1];
    const good = Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((g) => pieces(list, g));
    return { skin, step, gap: pick(rand, good), sizes: list };
  },
  start: () => ({ put: [] }),
  tray: (t, s) => sizeTray(t.sizes, s.put, (n) => (t.skin === 'dike' ? `sack-${n}` : `bam-${n}`)),
  spots: (t, s) => [{ id: 'gap', box: [0, 0, Math.max(3, t.gap * JOINT), 2.2], tap: s.put.length > 0 }],
  put(t, s, thing) {
    const n = Number(thing), have = sum(s.put) + n;
    if (have > t.gap) return { state: s, flash: { ...s, over: n }, note: { key: 'over', params: { n: have - t.gap }, miss: true } };
    const state = { put: [...s.put, n] };
    return { state, note: have === t.gap ? { key: 'done', params: { n: have } } : { key: 'have', params: { n: have } } };
  },
  tap: (t, s) => (s.put.length ? { state: { put: s.put.slice(0, -1) }, note: { key: 'back' } } : null),
  done: (t, s) => sum(s.put) === t.gap,
  next(t, s) {
    const rest = pieces(t.sizes.map((q) => ({ ...q, max: (q.max ?? Infinity) - used(s.put, q.n) })), t.gap - sum(s.put));
    return rest?.length ? { thing: String(rest[0]), spot: 'gap' } : { tap: 'gap' };
  },
  look(t, s) {
    const half = (t.gap * JOINT) / 2, wide = 5.75 - half, dike = t.skin === 'dike', y = dike ? 0 : 0.42, list = [];
    const side = dike ? 'dike' : 'bank';
    for (const q of [-1, 1]) list.push({ id: `side${q}`, pic: side, x: q * (half + wide / 2), z: dike ? 0 : -0.2, sx: wide / 5, flip: q > 0 });
    let at = -half;
    s.put.forEach((n, i) => { list.push({ id: `piece${i}`, pic: dike ? `sack-${n}` : `bam-${n}`, x: round(at + (n * JOINT) / 2), y, z: 0.5, from: String(n) }); at += n * JOINT; });
    const left = t.gap - sum(s.put);
    // The part that is still open shows its joints.
    if (left && !s.over) for (let i = 0; i < left; i++) list.push({ id: `open${t.gap - left + i}`, kind: 'joint', x: round(at + (i + 0.5) * JOINT), y: y + 0.17, z: 0.5, w: JOINT * 0.86, h: 0.34 });
    if (dike && left) list.push({ id: 'flow', pic: 'flow', x: round(at + (left * JOINT) / 2), z: 0.75, sx: round((left * JOINT) / 2) });
    // Too long: the piece lies over the other side and falls.
    if (s.over) list.push({ id: `piece${s.put.length}`, pic: dike ? `sack-${s.over}` : `bam-${s.over}`, x: round(at + (s.over * JOINT) / 2), y: y + 0.75, z: 0.7, turn: 13, from: String(s.over) });
    return list;
  },
};

// ---- Stack: the mountain must be higher than the water ----

/** The height of one layer of the mountain. */
export const LAYER = 0.46;
const STACK = [
  { waves: [[2, 3], [4, 5]], sizes: [{ n: 1 }, { n: 2 }] },
  { waves: [[2, 3], [5, 6]], sizes: [{ n: 1 }, { n: 2 }, { n: 3 }] },
  { waves: [[3, 4], [6, 7]], sizes: [{ n: 1, max: 2 }, { n: 2, max: 2 }, { n: 3, max: 2 }] },
];
export const stack = {
  task(step, rand, { skin }) {
    const { waves, sizes } = STACK[step - 1];
    return { skin, step, waves: waves.map(([a, b]) => randInt(rand, a, b)), sizes };
  },
  start: () => ({ put: [], wave: 0 }),
  tray: (t, s) => sizeTray(t.sizes, s.put, (n) => `rock-${n}`),
  spots: (t, s) => [{ id: 'hill', box: [0, 0, 3.6, Math.max(2.2, sum(s.put) * LAYER + 1.6)], tap: s.put.length > 0 }],
  put(t, s, thing) {
    const put = [...s.put, Number(thing)], high = sum(put), mark = t.waves[s.wave];
    if (high < mark) return { state: { ...s, put }, note: { key: 'have', params: { n: high } } };
    if (high === mark) return { state: { ...s, put }, note: { key: 'same' } };
    const wave = s.wave + 1;
    return { state: { put, wave }, note: { key: wave === t.waves.length ? 'done' : 'safe', params: { n: high } } };
  },
  /** A tap takes the top layer away, but the hill does not go under the water that is there. */
  tap(t, s) {
    const put = s.put.slice(0, -1), water = s.wave ? t.waves[s.wave - 1] : 0;
    return s.put.length && sum(put) > water ? { state: { ...s, put }, note: { key: 'back' } } : null;
  },
  done: (t, s) => s.wave >= t.waves.length,
  next(t, s) {
    const need = t.waves[s.wave] + 1 - sum(s.put), free = t.sizes.filter((q) => (q.max ?? Infinity) > used(s.put, q.n));
    const best = free.find((q) => q.n >= need) || free[free.length - 1];
    return { thing: String(best.n), spot: 'hill' };
  },
  look(t, s) {
    const list = [], water = s.wave ? t.waves[s.wave - 1] : 0, mark = t.waves[s.wave];
    let y = 0;
    s.put.forEach((n, i) => { list.push({ id: `rock${i}`, pic: `rock-${n}`, y: round(y), z: 0, order: i, from: String(n) }); y += n * LAYER; });
    list.push({ id: 'house', pic: 'stilt', x: -0.45, y: round(y), z: 0, order: 20 }, { id: 'lord', pic: 'sontinh', x: 0.95, y: round(y), z: 0.02, s: 0.72, order: 21 });
    // The ruler: the child sees the height of the hill and of the water, and can count the layers.
    const most = Math.max(...t.waves) + 2;
    for (let i = 1; i <= most; i++) list.push({ id: `rule${i}`, kind: 'rule', x: 3.35, y: round((i - 1) * LAYER), z: 0, w: 0.3, h: LAYER, tone: i % 2, text: t.step === 1 || i % 2 ? '' : String(i) });
    if (mark) list.push({ id: 'mark', kind: 'mark', x: 0, y: round(mark * LAYER), z: -0.9, w: 7.4, h: 0.1 });
    // The water lies behind the hill and in front of it.
    for (const [id, z] of [['flood-back', -1.3], ['flood', 1.5]]) list.push({ id, kind: id, w: 10.6, h: round(water * LAYER), z, alpha: water ? 1 : 0 });
    return list;
  },
};

// ---- Jar: things go into the water, and the water rises ----

export const LEVEL = 0.4;
/** Things that go under water (up: how much the water rises), and things that float (up: 0). */
export const DROPS = { 'stone-1': 1, 'stone-2': 2, 'stone-3': 3, shell: 1, leaf: 0, feather: 0, stick: 0 };
const JAR = {
  sink: [
    { water: 3, goal: 5, things: ['stone-1', 'leaf'] },
    { water: 3, goal: 6, things: ['stone-1', 'leaf', 'shell', 'feather'] },
    { water: 3, goal: 7, things: ['shell', 'stick', 'stone-2', 'leaf'] },
  ],
  fill: [
    { water: 3, goal: 6, things: ['stone-1', 'stone-2'] },
    { water: 2, goal: 7, things: ['stone-1', 'stone-2', 'stone-3'] },
    { water: 2, goal: 8, things: ['stone-1', 'stone-2', 'stone-3'], max: { 'stone-1': 3, 'stone-2': 1, 'stone-3': 1 } },
  ],
};
const JAR_HIGH = 9;
export const JAR_X = 0.9;
const levelOf = (t, s) => Math.min(JAR_HIGH, t.water + sum(s.put.map((id) => DROPS[id])));
export const jar = {
  task(step, rand, { skin }) {
    const { water, goal, things, max = {} } = JAR[skin][step - 1];
    return { skin, step, water, goal, things: shuffle(rand, things), max };
  },
  start: () => ({ put: [] }),
  tray: (t, s) => t.things.map((id) => ({ id, pic: id, n: DROPS[id], dots: id in t.max, left: (t.max[id] ?? (DROPS[id] ? 8 : 2)) - s.put.filter((q) => q === id).length })),
  spots: (t, s) => [{ id: 'jar', box: [JAR_X, 0, 3, 4.6], tap: s.put.length > 0 }],
  put(t, s, thing) {
    const state = { put: [...s.put, thing] }, level = levelOf(t, state);
    if (!DROPS[thing]) return { state, note: { key: 'float', params: { t: { key: `book.thing.${thing}` } }, miss: true } };
    return { state, note: level >= t.goal ? { key: 'done' } : { key: 'sink', params: { t: { key: `book.thing.${thing}` } } } };
  },
  /** A tap takes a floating thing out first, and then the last stone. */
  tap(t, s) {
    if (!s.put.length) return null;
    const floats = s.put.findLastIndex((id) => !DROPS[id]), at = floats >= 0 ? floats : s.put.length - 1;
    return { state: { put: s.put.filter((_, i) => i !== at) }, note: { key: 'back' } };
  },
  done: (t, s) => levelOf(t, s) >= t.goal,
  next(t, s) {
    const free = this.tray(t, s).filter((q) => q.n > 0 && q.left > 0).sort((a, b) => b.n - a.n);
    return free.length ? { thing: free[0].id, spot: 'jar' } : { tap: 'jar' };
  },
  look(t, s) {
    const level = levelOf(t, s), list = [
      { id: 'jar-back', pic: 'jar-back', x: JAR_X, z: 0 },
      { id: 'water', kind: 'water', x: JAR_X, y: 0.14, z: 0.01, w: 2.3, h: round(level * LEVEL) },
      { id: 'jar-front', pic: 'jar-front', x: JAR_X, z: 0.5 },
      // The beak of the crow comes down to this line.
      { id: 'goal', kind: 'goal', x: JAR_X, y: round(0.14 + t.goal * LEVEL), z: 0.6, w: 2.3, h: 0.09 },
    ];
    // The stones lie on the bottom in rows, and the floating things are on the water.
    let x = -1.1, y = 0.16, row = 0, floats = 0;
    s.put.forEach((id, i) => {
      const up = DROPS[id];
      if (!up) { list.push({ id: `drop${i}`, pic: id, x: JAR_X + [-0.55, 0.45, 0, -0.2][floats % 4], y: round(0.1 + level * LEVEL), z: 0.2 + floats * 0.02, s: 0.8, from: id }); floats++; return; }
      const r = SIZE_OF[id];
      if (x + r * 2 > 1.12) { x = -1.1 + (row % 2 ? 0 : 0.14); y += row ? 0.42 : 0.46; row++; }
      list.push({ id: `drop${i}`, pic: id, x: round(JAR_X + x + r), y: round(y), z: 0.1 + i * 0.01, from: id });
      x += r * 2 * 0.94;
    });
    return list;
  },
};
/** Half of the width of a thing in the jar. */
const SIZE_OF = { 'stone-1': 0.27, 'stone-2': 0.38, 'stone-3': 0.47, shell: 0.27 };

// ---- Pour: the same amount of water in cups with different shapes ----

/** The widths of the cups. One scoop makes the water high in a thin cup, and low in a wide cup. */
export const CUPS = [{ id: 'wide', w: 2.3, bird: 'duck', far: 1.85 }, { id: 'mid', w: 1.45, bird: 'sparrow', far: 1.3 }, { id: 'tall', w: 0.95, bird: 'stork', far: 1.4 }];
/** The places of two cups or of three cups. The bird of a cup stands at the right side of the cup, and it looks at the cup. */
const CUP_X = { 2: [-3, 1.5], 3: [-3.7, -0.15, 2.55] };
const cupsOf = (t) => t.cups.map((id, i) => ({ ...CUPS.find((q) => q.id === id), x: CUP_X[t.cups.length][i] }));
const SCOOP = 0.92;
export const pour = {
  task(step, rand, { skin }) {
    const n = step === 1 ? 2 : 3, each = [2, 2, 3][step - 1];
    const cups = step === 1 ? [CUPS[0], CUPS[2]] : CUPS;
    return { skin, step, cups: cups.map((c) => c.id), each, all: n * each };
  },
  start: (t) => ({ cups: t.cups.map(() => 0) }),
  tray: (t, s) => [{ id: 'scoop', pic: 'ladle', n: 1, dots: true, left: t.all - sum(s.cups) }],
  spots: (t, s) => cupsOf(t).map((c, i) => { const wide = c.w / 2 + c.far + 0.55; return { id: c.id, box: [round(c.x - c.w / 2 + wide / 2), 0, round(wide), 3.4], tap: s.cups[i] > 0 }; }),
  put(t, s, thing, spot) {
    const i = t.cups.indexOf(spot);
    if (s.cups[i] > t.each) return { state: s, note: { key: 'full', miss: true } };
    const cups = s.cups.map((n, k) => (k === i ? n + 1 : n)), state = { cups }, left = t.all - sum(cups);
    if (left) return { state, note: { key: 'have', params: { n: cups[i] } } };
    if (cups.every((n) => n === t.each)) return { state, note: { key: 'done' } };
    const few = cups.indexOf(Math.min(...cups));
    return { state, note: { key: cups[few] ? 'few' : 'none', params: { who: { key: `book.pour.${t.skin}.${t.cups[few]}` }, n: cups[few] }, miss: true } };
  },
  tap(t, s, spot) {
    const i = t.cups.indexOf(spot);
    return s.cups[i] ? { state: { cups: s.cups.map((n, k) => (k === i ? n - 1 : n)) }, note: { key: 'back' } } : null;
  },
  done: (t, s) => s.cups.every((n) => n === t.each),
  next(t, s) {
    const many = s.cups.findIndex((n) => n > t.each);
    if (many >= 0) return { tap: t.cups[many] };
    return { thing: 'scoop', spot: t.cups[s.cups.findIndex((n) => n < t.each)] };
  },
  look: (t, s) => cupsOf(t).flatMap((c, i) => {
    const { id } = c, h = round((s.cups[i] * SCOOP) / c.w);
    return [
      { id: `${id}-bird`, pic: c.bird, x: round(c.x + c.far), z: 0.7, s: 0.72, flip: true },
      { id: `${id}-back`, pic: `cup-${id}-back`, x: c.x, z: 0.8 },
      { id: `${id}-water`, kind: 'water', x: c.x, y: 0.1, z: 0.9, w: round(c.w - 0.14), h },
      { id: `${id}-cup`, pic: `cup-${id}`, x: c.x, z: 1 },
      // One point for each scoop: the child can count what the eye does not see. At the last step the child counts alone.
      ...(t.step < 3 ? Array.from({ length: s.cups[i] }, (_, k) => ({ id: `${id}-dot${k}`, kind: 'dot', x: round(c.x + (k - (s.cups[i] - 1) / 2) * 0.42), y: -0.62, z: 1.2, w: 0.3, h: 0.3 })) : []),
    ];
  }),
};

// ---- Balance: the two sides must be equally heavy ----

const BALANCE = [
  { a: [[3, 5], 1], sizes: [{ n: 1 }, { n: 2 }] },
  { a: [[5, 7], 2], sizes: [{ n: 1, max: 1 }, { n: 2 }, { n: 3 }] },
  { a: [[7, 9], 2], sizes: [{ n: 1, max: 2 }, { n: 2, max: 2 }, { n: 3, max: 2 }] },
];
/** The skin 'can': so many baskets of stones, and each has the same weight. The weights of iron are tens, fives, twos, and ones. */
const CAN = [{ k: [3, 5], m: [2, 5] }, { k: [3, 6], m: [3, 4] }, { k: [6, 8], m: [6, 7, 8] }];
const IRON = [{ n: 5, max: 1 }, { n: 2, max: 2 }, { n: 1, max: 1 }];
/** The same pieces go to both sides, and all of them must go. */
const LOADS = [[1, 1, 2, 2], [1, 2, 3, 3, 3], [1, 1, 2, 3, 3, 2]];
export const SIDE_X = 2.5;
/** The length of the ropes under the bar. */
export const HANG = 2.1;
/** How far the bar turns, in degrees. A larger difference turns it more. */
export const tiltOf = (s) => clamp((sum(s.b) - sum(s.a)) * 4, -15, 15);
export const balance = {
  task(step, rand, { skin, both = false }) {
    if (skin === 'can') { const { k: [lo, hi], m } = CAN[step - 1], k = randInt(rand, lo, hi), each = pick(rand, m); return { skin, step, both, k, each, a: Array(k).fill(each), sizes: [{ n: 10, max: Math.floor((k * each) / 10) + 1 }, ...IRON], all: 0 }; }
    if (both) { const all = LOADS[step - 1]; return { skin, step, both, a: [], sizes: [...new Set(all)].map((n) => ({ n, max: used(all, n) })), all: sum(all) }; }
    const { a: [[lo, hi], many], sizes } = BALANCE[step - 1], good = [];
    for (let n = lo; n <= hi; n++) if (pieces(sizes, n)) good.push(n);
    const weight = pick(rand, good), first = many === 1 ? weight : Math.ceil(weight / 2);
    return { skin, step, both, a: many === 1 ? [weight] : [first, weight - first], sizes, all: 0 };
  },
  start: (t) => ({ a: [...t.a], b: [] }),
  ask: (t) => (t.skin === 'can' ? { key: 'ask', params: { k: t.k, m: t.each } } : null),
  tray: (t, s) => sizeTray(t.sizes, t.both ? [...s.a, ...s.b] : s.b, (n) => (t.skin === 'bird' ? `gold-${n}` : t.skin === 'can' ? `can-${n}` : `sticks-${n}`)).map((q) => (t.skin === 'can' ? { ...q, num: q.n } : q)),
  spots(t, s) {
    const side = (id, q) => ({ id, box: [q * SIDE_X, 0, 2.7, 4.4], tap: t.both ? s[id].length > 0 : id === 'b' && s.b.length > 0 });
    return t.both ? [side('a', -1), side('b', 1)] : [side('b', 1)];
  },
  put(t, s, thing, spot) {
    const state = { ...s, [spot]: [...s[spot], Number(thing)] }, a = sum(state.a), b = sum(state.b), left = t.both ? t.all - a - b : 0;
    if (this.done(t, state)) return { state, note: { key: 'done', params: t.skin === 'can' ? { m: t.each, k: t.k, n: a } : { n: a } } };
    if (left) return { state, note: a === b ? { key: 'even' } : { key: 'more' } };
    const late = t.both || b > a;
    return { state, note: { key: b > a ? 'right' : 'left', params: { n: Math.abs(a - b) }, miss: late } };
  },
  tap(t, s, spot) {
    if (!s[spot].length || (!t.both && spot === 'a')) return null;
    return { state: { ...s, [spot]: s[spot].slice(0, -1) }, note: { key: 'back' } };
  },
  done: (t, s) => sum(s.a) === sum(s.b) && sum(s.b) > 0 && (!t.both || sum(s.a) + sum(s.b) === t.all),
  next(t, s) {
    const free = t.sizes.map((q) => ({ ...q, max: (q.max ?? Infinity) - used(t.both ? [...s.a, ...s.b] : s.b, q.n) }));
    const goal = t.both ? t.all / 2 : sum(s.a);
    for (const spot of t.both ? ['a', 'b'] : ['b']) {
      const rest = goal - sum(s[spot]), list = rest >= 0 && pieces(free, rest);
      if (list?.length) return { thing: String(list[0]), spot };
      if (!list && s[spot].length) return { tap: spot };
    }
    // One side is good, but the other side has no fit: the good side gives something back.
    if (t.both && s.a.length) return { tap: 'a' };
    return { tap: 'b' };
  },
  look(t, s) {
    const turn = tiltOf(s), rad = (turn * Math.PI) / 180, bird = t.skin === 'bird', y0 = bird ? 3.35 : 2.5, list = [];
    const flap = bird ? { x: 0, y: y0, z: 0 } : { x: 0, y: y0, z: 0.35 };
    list.push({ id: 'bar', pic: bird ? 'phoenix-front' : 'pole', ...flap, turn });
    for (const [id, q] of [['a', -1], ['b', 1]]) {
      const x = round(q * SIDE_X * Math.cos(rad)), y = round(y0 - q * SIDE_X * Math.sin(rad) - HANG);
      list.push({ id: `${id}-pan`, pic: bird ? 'pouch-hang' : 'basket', x, y, z: 0.4 });
      // The camera looks into the basket: the things show over its inner side.
      let px = -0.62, py = 0.36, high = 0;
      s[id].forEach((n, i) => {
        const w = WEIGHT_W[n];
        if (px + w > 0.78) { px = -0.62 + (i % 2) * 0.1; py += high * 0.72; high = 0; }
        if (t.skin === 'can') {
          // The baskets are all the same, so the child sees the groups. The weights show their number.
          const load = id === 'a', cols = load ? 4 : 3, wide = load ? 0.44 : 0.56, tall = load ? 0.4 : 0.5, q0 = { x: round(x + ((i % cols) - (cols - 1) / 2) * wide), y: round(y + 0.34 + Math.floor(i / cols) * tall), z: 0.5 - i * 0.005 };
          list.push({ id: `${id}${i}`, pic: load ? 'thung-1' : `can-${n}`, ...q0, s: load ? 0.72 : 0.7, from: String(n) }, { id: `${id}${i}-n`, kind: 'tag', x: q0.x, y: round(q0.y + 0.03), z: q0.z + 0.002, w: 0.42, h: 0.3, text: String(n), tone: load ? 0 : 1 });
          return;
        }
        list.push({ id: `${id}${i}`, pic: `${bird ? 'gold' : 'sticks'}-${n}`, x: round(x + px + w / 2), y: round(y + py), z: 0.5 - i * 0.005, from: String(n) });
        px += w; high = Math.max(high, 0.4 + n * 0.05);
      });
    }
    if (t.skin === 'can') list.push({ id: 'sum', kind: 'sum', x: 0, y: 4.9, z: 1.2, w: 4.6, h: 0.82, text: `${t.each} × ${t.k} = ${this.done(t, s) ? sum(s.a) : '?'}` });
    return list;
  },
};
const WEIGHT_W = { 1: 0.42, 2: 0.56, 3: 0.7, 4: 0.72, 5: 0.82 };

// ---- Make: put parts until there are nine ----

export const NINE = 9;
/** The places of the nine parts of each animal: [x, y, turn]. The pictures of the animals have the same places (tools/world/books.js). */
export const PARTS = {
  elephant: { pic: 'tusk', at: Array.from({ length: 9 }, (_, i) => { const q = i - 4, a = q * 0.27; return [round(Math.sin(a) * 1.55), round(2.02 - Math.cos(a) * 0.55), round(q * -13)]; }) },
  rooster: { pic: 'spur', at: Array.from({ length: 9 }, (_, i) => (i < 5 ? [round(-0.62 - (i % 2) * 0.02), round(0.42 + i * 0.27), 0] : [round(0.5 + (i % 2) * 0.02), round(0.5 + (i - 5) * 0.3), 0])) },
  horse: { pic: 'mane', at: Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [round(-1.1 + k * 1.75 - 0.35 * Math.sin(k * Math.PI)), round(4.35 - k * 1.7 + 0.2 * Math.sin(k * Math.PI)), round(-24 - k * 18)]; }) },
};
const MAKE = [
  { have: [6, 8], sizes: [1, 2] },
  { have: [4, 6], sizes: [1, 2, 3] },
  { have: [2, 5], sizes: [2, 3, 4] },
];
export const make = {
  task(step, rand, { skin, animals = Object.keys(PARTS) }) {
    const { have: [lo, hi], sizes } = MAKE[step - 1];
    return { skin, step, sizes: sizes.map((n) => ({ n })), rounds: animals.map((animal) => {
      const good = [];
      for (let n = lo; n <= hi; n++) if (pieces(sizes.map((q) => ({ n: q })), NINE - n)) good.push(n);
      return { animal, have: pick(rand, good) };
    }) };
  },
  start: () => ({ round: 0, put: [] }),
  tray(t, s) { const { pic } = PARTS[t.rounds[Math.min(s.round, t.rounds.length - 1)].animal]; return t.sizes.map(({ n }) => ({ id: String(n), pic, n, count: n, left: Infinity })); },
  spots: (t, s) => [{ id: 'animal', box: [0, 0, 4.6, 4.6], tap: s.put.length > 0 }],
  put(t, s, thing) {
    const { animal, have } = t.rounds[s.round], n = Number(thing), now = have + sum(s.put) + n, name = { a: { key: `book.make.${t.skin}.${animal}` }, p: { key: `book.make.${t.skin}.${PARTS[animal].pic}` } };
    if (now > NINE) return { state: s, flash: { ...s, over: n }, note: { key: 'over', params: { n: now, ...name }, miss: true } };
    if (now < NINE) return { state: { ...s, put: [...s.put, n] }, note: { key: 'have', params: { n: now, ...name } } };
    const last = s.round === t.rounds.length - 1;
    // The child sees the nine parts, and then the next animal comes.
    return { state: { round: s.round + 1, put: [] }, flash: { ...s, put: [...s.put, n] }, note: { key: last ? 'done' : 'nine', params: name } };
  },
  tap: (t, s) => (s.put.length ? { state: { ...s, put: s.put.slice(0, -1) }, note: { key: 'back' } } : null),
  done: (t, s) => s.round >= t.rounds.length,
  next(t, s) {
    const rest = pieces(t.sizes, NINE - t.rounds[s.round].have - sum(s.put));
    return rest?.length ? { thing: String(rest[0]), spot: 'animal' } : { tap: 'animal' };
  },
  look(t, s) {
    const i = Math.min(s.round, t.rounds.length - 1), { animal, have } = t.rounds[i], { pic, at } = PARTS[animal], full = s.round > i, now = full ? NINE : have + sum(s.put);
    const list = [{ id: `animal-${animal}`, pic: animal, z: 0 }];
    at.forEach(([x, y, turn], k) => list.push({ id: `${animal}-part${k}`, pic, x, y, z: 0.4 + k * 0.01, turn, ghost: k >= now, late: k >= have && k < now }));
    for (let k = 0; k < (s.over || 0); k++) list.push({ id: `over${k}`, pic, x: round(-2.6 + k * 0.5), y: 0.2, z: 1.8, turn: 80 });
    list.push({ id: 'count', kind: 'number', x: 3.4, y: 3.4, z: 1, w: 1.3, h: 1.3, text: String(now) });
    return list;
  },
};

// ---- Chain: one thing makes the next thing happen ----

export const CHAINS = {
  tree: { needs: ['ladle', 'sun', 'bee'], extra: ['candy', 'moon'] },
  rain: { needs: ['sun', 'wind', 'cold'], extra: ['moon', 'candy'] },
  // A ball of fruit is in a deep hole. Only water lifts it. more: this problem has a wrong thing also at the first step.
  hole: { needs: ['thung-nuoc', 'thung-nuoc', 'thung-nuoc'], extra: ['sao', 'thung-cat'], more: 1 },
};
/** The hole: its place, how deep it is, and how high one bucket lifts the water. */
export const HOLE = { x: 0.2, y: 0.35, bucket: 1.05 };
export const chain = {
  task(step, rand, { skin }) {
    const { needs, extra, more = 0 } = CHAINS[skin];
    return { skin, step, needs, things: shuffle(rand, [...new Set(needs), ...extra.slice(0, step - 1 + more)]) };
  },
  start: () => ({ at: 0 }),
  tray: (t) => t.things.map((id) => ({ id, pic: id, n: 0, left: Infinity })),
  spots: (t) => [{ id: 'scene', box: { tree: [0, 0, 4.4, 4.8], rain: [0, 0, 8.4, 4.4], hole: [HOLE.x, 0, 5, 5.2] }[t.skin], tap: false }],
  put(t, s, thing) {
    if (thing !== t.needs[s.at]) return { state: s, flash: { ...s, use: thing }, note: { key: s.at && t.needs.indexOf(thing) >= 0 && t.needs.indexOf(thing) < s.at ? 'again' : `no.${thing}`, miss: true } };
    const at = s.at + 1;
    return { state: { at }, flash: { ...s, use: thing }, note: { key: t.skin === 'hole' && at === t.needs.length ? 'done' : `yes.${thing}` } };
  },
  tap: () => null,
  done: (t, s) => s.at >= t.needs.length,
  next: (t, s) => ({ thing: t.needs[s.at], spot: 'scene' }),
  look(t, s) {
    const list = [];
    if (t.skin === 'tree') {
      list.push({ id: `tree${s.at}`, pic: `khe-${s.at}`, z: 0 });
      if (s.use) list.push({ id: 'use', pic: s.use, x: s.use === 'ladle' ? -1.5 : 0.4, y: s.use === 'ladle' ? 0.9 : 3.9, z: 1, from: s.use });
    } else if (t.skin === 'hole') {
      const up = s.at * HOLE.bucket;
      list.push({ id: 'hole', pic: 'ho', x: HOLE.x, y: 0, z: 0 });
      if (up) list.push({ id: 'water', kind: 'well', x: HOLE.x, y: HOLE.y, z: 0.1, w: 1.36, h: round(up) });
      list.push({ id: 'fruit', pic: 'buoi', x: HOLE.x, y: round(HOLE.y + Math.max(0, up - 0.35)), z: 0.12, s: 0.62 });
      if (s.use) list.push({ id: 'use', pic: s.use, x: HOLE.x + (s.use === 'sao' ? 0.3 : 0.9), y: s.use === 'sao' ? 2.2 : 3.9, z: 1, turn: s.use === 'sao' ? 0 : -48, from: s.use });
    } else {
      list.push({ id: 'cloud', pic: s.at > 2 ? 'cloud-rain' : 'cloud', x: s.at < 2 ? -2.3 : 2.35, y: 3.7, z: 0.3, s: s.at ? 1 : 0.01, alpha: s.at ? 1 : 0 });
      if (s.at === 1) for (let i = 0; i < 3; i++) list.push({ id: `steam${i}`, kind: 'steam', x: -3 + i * 0.8, y: 0.7, z: 0.8, w: 0.3, h: 2.2 });
      if (s.at > 2) list.push({ id: 'rain', kind: 'rain', x: 2.35, y: 1.6, z: 0.5, w: 2.4, h: 2.2 }, { id: 'river', pic: 'river', x: 0.75, z: 1.1 });
      if (s.use) list.push({ id: 'use', pic: s.use, x: s.use === 'cold' ? 1 : -3.4, y: s.use === 'wind' ? 3 : 4.1, z: 1, from: s.use });
    }
    return list;
  },
};

// ---- Magic: the words of ông Bụt join and separate the tens ----

/** Where the parts lie on the ground: [x, z]. The middle is free for the pole. */
const LYING = [[-2.3, 0.95], [-1.0, 0.95], [1.0, 0.95], [-3.9, 2.05], [-2.6, 2.05], [-1.3, 2.05], [0, 2.05], [1.3, 2.05], [2.6, 2.05], [3.9, 2.05]];
/** A part on the ground is large, so that the child sees it as a thing to touch. */
const LYING_SIZE = 1.5;
export const magic = {
  how: true,
  task: (step, rand, { skin, way = 1, times = 10, each = 10 }) => ({ skin, step, way, times, each }),
  /** on: the parts in the pole, from the lowest to the highest. */
  start: (t) => ({ n: 0, on: t.way > 0 ? [] : Array.from({ length: (t.times * t.each) / 10 }, (_, i) => i) }),
  tray: () => [],
  spots: () => [{ id: 'hands', box: [0, 0, 6.4, 3.4], tap: true, wide: true }],
  put: (t, s) => ({ state: s, note: null }),
  /** The part that the child touches goes up. With no part (the hands in front of the camera), the next one goes. */
  tap(t, s, spot, item) {
    const n = s.n + 1, now = t.way > 0 ? n * t.each : (t.times - n) * t.each, many = t.each / 10;
    let on = s.on.slice(0, t.way > 0 ? s.on.length : -many);
    if (t.way > 0) {
      const free = this.lying(t, s), first = free.find((i) => `ten${i}` === item) ?? free[0];
      on = [...s.on, ...[first, ...free.filter((i) => i !== first)].slice(0, many)];
    }
    return { state: { n, on }, note: { key: n === t.times ? 'done' : 'count', params: { n: now } } };
  },
  done: (t, s) => s.n >= t.times,
  next(t, s) { return { tap: 'hands', item: `ten${t.way > 0 ? this.lying(t, s)[0] : s.on.at(-1)}` }; },
  /** The parts that are not in the pole. */
  lying: (t, s) => Array.from({ length: (t.times * t.each) / 10 }, (_, i) => i).filter((i) => !s.on.includes(i)),
  look(t, s) {
    const list = [...s.on, ...this.lying(t, s)].sort((a, b) => a - b).map((i) => {
      const at = s.on.indexOf(i), [x, z] = LYING[i % LYING.length], pic = i % 2 ? 'ten-b' : 'ten-a';
      if (at >= 0) return { id: `ten${i}`, pic, x: 0, y: round(at * TEN), z: 0, order: at };
      return { id: `ten${i}`, pic, x, y: 0.05, z, turn: 90, s: LYING_SIZE, ...(t.way > 0 && { touch: true, call: i }) };
    });
    list.push({ id: 'count', kind: 'number', x: 3.5, y: 3.9, z: 1, w: 1.5, h: 1.3, text: String(s.on.length * 10) });
    return list;
  },
};
/** The height of ten joints in the high pole. */
export const TEN = 0.54;

// ---- Lift: a load that is too heavy ----

export const lift = {
  how: true,
  task: (step, rand, { skin, strong = 3 }) => ({ skin, step, strong, gold: strong + [3, 4, 5][step - 1] }),
  start: (t) => ({ gold: t.gold }),
  tray: () => [],
  spots: () => [{ id: 'bag', box: [0, 0.4, 4.6, 4.2], tap: true, wide: true }],
  put: (t, s) => ({ state: s, note: null }),
  tap(t, s) {
    const gold = s.gold - 1;
    return { state: { gold }, note: { key: gold > t.strong ? 'count' : 'done', params: { n: gold } } };
  },
  done: (t, s) => s.gold <= t.strong,
  next: () => ({ tap: 'bag' }),
  look(t, s) {
    const y = round(2.7 - ((s.gold - t.strong) / (t.gold - t.strong)) * 1.75), list = [{ id: 'bird', pic: 'phoenix-fly', y, z: 0 }, { id: 'rider', pic: 'anh-ride', x: -0.1, y: round(y + 1.02), z: 0.05 }, { id: 'sack', pic: 'big-bag', x: -1.55, y: round(y + 0.5), z: 0.1 }];
    for (let i = 0; i < t.gold; i++) {
      const on = i < s.gold;
      list.push(on ? { id: `gold${i}`, pic: 'gold-1', x: round(-2.1 + (i % 4) * 0.37), y: round(y + 2.0 + Math.floor(i / 4) * 0.3), z: 0.12 - Math.floor(i / 4) * 0.01 } : { id: `gold${i}`, pic: 'gold-1', x: round(-2.4 + (i - t.strong) * 0.7), y: -0.5, z: 1.4, alpha: 0 });
    }
    return list;
  },
};

// ---- Span: measure with the hand, and then cut ----

/** The length of one span of the hand (gang tay). */
export const SPAN = 1.16;
export const span = {
  how: true,
  task: (step, rand, { skin }) => ({ skin, step, most: 6, goals: [[3], [3, 5], [3, 4]][step - 1] }),
  start: () => ({ round: 0, n: 0 }),
  tray: (t, s) => [{ id: 'hand', pic: 'span', n: 1, left: t.most - s.n }],
  spots: (t, s) => [
    { id: 'cloth', box: [-0.2, 0.2, 7.6, 1.9], tap: s.n > 0 },
    ...(s.n ? [{ id: 'cut', box: [round(-3.48 + s.n * SPAN), 0.9, 1.9, 3.1], tap: true, only: 'tap' }] : []),
  ],
  put(t, s) {
    const n = s.n + 1;
    return { state: { ...s, n }, note: { key: 'have', params: { n } } };
  },
  tap(t, s, spot) {
    if (spot === 'cloth') return s.n ? { state: { ...s, n: s.n - 1 }, note: { key: 'back' } } : null;
    const goal = t.goals[s.round];
    if (s.n !== goal) return { state: s, note: { key: s.n < goal ? 'short' : 'long', params: { n: s.n, g: goal }, miss: true } };
    const last = s.round === t.goals.length - 1;
    return { state: { round: s.round + 1, n: 0 }, flash: { ...s, cut: true }, note: { key: last ? 'done' : 'belt', params: { n: goal, g: t.goals[s.round + 1] || 0 } } };
  },
  done: (t, s) => s.round >= t.goals.length,
  next(t, s) {
    const goal = t.goals[s.round];
    return s.n < goal ? { thing: 'hand', spot: 'cloth' } : { tap: s.n > goal ? 'cloth' : 'cut' };
  },
  look(t, s) {
    if (s.round >= t.goals.length) return [{ id: 'pouch', pic: 'pouch', y: 0.3, z: 0.6, s: 1.5 }];
    const x0 = -3.48, long = t.most * SPAN, list = [];
    // The cloth is two parts: the part that the hands measured, and the rest. After the cut they go apart.
    const w = s.n * SPAN, gap = s.cut ? 0.5 : 0;
    if (w) list.push({ id: 'cloth-a', kind: 'cloth', x: round(x0 + w / 2 - gap), y: 0.35, z: 0.4, w: round(w), h: 1.25 });
    if (long - w) list.push({ id: 'cloth-b', kind: 'cloth', x: round(x0 + w + (long - w) / 2 + gap), y: 0.35, z: 0.39, w: round(long - w), h: 1.25 });
    for (let i = 0; i < s.n; i++) list.push({ id: `hand${i}`, pic: 'span', x: round(x0 + (i + 0.5) * SPAN - gap), y: 0.42, z: 0.6, from: 'hand' });
    if (s.n) list.push({ id: 'scissors', pic: 'scissors', x: round(x0 + w), y: s.cut ? 0.9 : 1.75, z: 0.8 });
    return list;
  },
};

export const DEVICES = Object.freeze({ join, stack, jar, pour, balance, make, chain, magic, lift, span, ...OLDER });
