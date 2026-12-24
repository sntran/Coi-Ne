// Rules of Đêm giao thừa (The last evening of the year). These functions do not use the DOM.
//
// The family sits at the pot of bánh tét. The child puts logs on the fire until the water boils, and then hangs the cakes on the rack.
// The family counts from five to one, and the new year comes. Then the child throws fireworks into the sky with the arms.

import { tetFor } from './season.js';

/** The fire needs this number of logs, and the pot has this number of cakes. */
export const LOGS = 3;
export const CAKES = 4;
/** The family counts from this number to one. */
export const COUNT = 5;
/** After this number of fireworks there is a large finale. Then the child can go on. */
export const FINALE = 12;

/** The parts of the evening, in their order. */
export const PHASES = Object.freeze(['fire', 'cakes', 'count', 'sky']);

export const newNight = () => ({ logs: 0, cakes: 0, fires: 0 });
/** What the child does now. In the second game of the same year, the pot is ready, and the family counts at once. */
export const phaseOf = (night, counted = false) => (night.logs < LOGS ? 'fire' : night.cakes < CAKES ? 'cakes' : counted ? 'sky' : 'count');
export const addLog = (night) => (night.logs < LOGS ? { ...night, logs: night.logs + 1 } : night);
export const hangCake = (night) => (night.logs >= LOGS && night.cakes < CAKES ? { ...night, cakes: night.cakes + 1 } : night);
export const addFire = (night) => ({ ...night, fires: night.fires + 1 });
/** Cook again: a new pot. The fireworks of the year stay. */
export const cookAgain = (night) => ({ ...newNight(), fires: night.fires });

// ---- The shapes of the fireworks ----

const TAU = Math.PI * 2;
const ring = (n, at) => Array.from({ length: n }, (_, i) => at((i / n) * TAU, i));
/** n points at equal distances along a list of lines. Each line is a list of [x, y]. */
export function alongLines(lines, n) {
  const parts = lines.flatMap((line) => line.slice(1).map((b, i) => ({ a: line[i], b, long: Math.hypot(b[0] - line[i][0], b[1] - line[i][1]) })));
  const all = parts.reduce((s, p) => s + p.long, 0), list = [];
  let k = 0, before = 0;
  for (let i = 0; i < n; i++) {
    const want = (i / n) * all;
    while (k < parts.length - 1 && before + parts[k].long < want) { before += parts[k].long; k++; }
    const { a, b, long } = parts[k], q = long ? (want - before) / long : 0;
    list.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]);
  }
  return list;
}
const curve = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const oval = (x, y, rx, ry, n = 18, from = 0, to = 1) => curve(n, (q) => { const a = (from + (to - from) * q) * TAU; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
/** A soft line through a list of points. */
const soft = (pts, closed = false) => {
  const at = (i) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.min(pts.length - 1, Math.max(0, i))]), list = [];
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 6; k++) { const t = k / 6; list.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3))); }
  }
  return [...list, closed ? list[0] : pts.at(-1)];
};
/** A line on the left side, and the same line on the right side. */
const twice = (pts, closed) => [soft(pts, closed), soft(pts.map(([x, y]) => [-x, y]), closed)];
const CHEEK = [[0.27, -0.36], [0.34, -0.16], [0.29, 0.1], [0.2, 0.34], [0.2, 0.5], [0.1, 0.62]];
/** The face of a goat: the horns that bend to the outside, the ears, the head, the eyes, the nose, the mouth, and the beard. y goes down. */
const GOAT = [
  ...twice([[-0.25, -0.38], [-0.33, -0.68], [-0.55, -0.9], [-0.82, -0.86], [-0.98, -0.6], [-0.78, -0.68], [-0.56, -0.68], [-0.4, -0.54], [-0.08, -0.42]]),
  ...twice([[-0.33, -0.2], [-0.58, -0.28], [-0.9, -0.08], [-0.64, 0.02], [-0.32, -0.04]]),
  soft([[0, -0.42], ...CHEEK, [0, 0.66], ...CHEEK.map(([x, y]) => [-x, y]).reverse()], true),
  oval(-0.15, -0.04, 0.045, 0.07, 10), oval(0.15, -0.04, 0.045, 0.07, 10),
  soft([[-0.09, 0.36], [0, 0.44], [0.09, 0.36]]), soft([[-0.1, 0.5], [0, 0.55], [0.1, 0.5]]),
  soft([[-0.1, 0.66], [-0.07, 0.84], [0.02, 1], [0.08, 0.84], [0.1, 0.66]]),
];
const FISH = [curve(24, (q) => { const a = q * TAU; return [-0.12 + Math.cos(a) * 0.68, Math.sin(a) * 0.4 * (1 - 0.25 * Math.cos(a))]; }), [[0.5, 0], [0.98, -0.42], [0.84, 0], [0.98, 0.42], [0.5, 0]], oval(-0.5, -0.08, 0.05, 0.05, 6), curve(8, (q) => [-0.25 + 0.1 * Math.sin(q * Math.PI), -0.28 + 0.56 * q])];
const STAR = [Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 0.42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; })];

/**
 * What each firework draws in the sky: points from -1 to 1 around its middle, y goes down. c is the color of a point: 0, 1, or 2.
 * fall: how much the points go down at the end. A picture stays longer in the sky than a ball, and has lines between its points (lined).
 */
export const SHAPES = Object.freeze({
  ball: { n: 110, fall: 0.5, stay: 1, at: (n) => Array.from({ length: n }, (_, i) => { const t = Math.acos(1 - (2 * (i + 0.5)) / n), f = i * 2.39996; return [Math.sin(t) * Math.cos(f), Math.cos(t), i % 9 ? 0 : 1]; }) },
  mai: { lined: true, n: 120, fall: 0.16, stay: 1.5, at: (n) => [...ring(n - 24, (a) => { const r = 0.42 + 0.58 * Math.abs(Math.cos((a * 5) / 2)) ** 0.7; return [Math.sin(a) * r, -Math.cos(a) * r, 0]; }), ...ring(24, (a, i) => [Math.cos(a) * (i % 2 ? 0.2 : 0.1), Math.sin(a) * (i % 2 ? 0.2 : 0.1), 1])] },
  willow: { n: 96, fall: 1.35, stay: 1.6, at: (n) => ring(n, (a, i) => { const r = 0.35 + 0.65 * ((i * 7) % 12) / 11; return [Math.cos(a) * r, Math.sin(a) * r * 0.85 - 0.15, i % 5 ? 0 : 1]; }) },
  heart: { lined: true, n: 96, fall: 0.14, stay: 1.5, at: (n) => ring(n, (a, i) => [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16.5, i % 8 ? 0 : 1]) },
  rings: { n: 120, fall: 0.4, stay: 1.1, at: (n) => [...ring(n / 2, (a) => [Math.cos(a), Math.sin(a) * 0.96, 0]), ...ring(n / 3, (a) => [Math.cos(a) * 0.62, Math.sin(a) * 0.6, 1]), ...ring(n / 6, (a) => [Math.cos(a) * 0.28, Math.sin(a) * 0.27, 2])] },
  star: { lined: true, n: 100, fall: 0.14, stay: 1.5, at: (n) => alongLines(STAR, n).map(([x, y], i) => [x, y, i % 10 ? 0 : 1]) },
  fish: { lined: true, n: 112, fall: 0.14, stay: 1.6, at: (n) => alongLines(FISH, n).map(([x, y]) => [x, y, x > 0.42 ? 1 : 0]) },
  spiral: { n: 110, fall: 0.3, stay: 1.2, at: (n) => Array.from({ length: n }, (_, i) => { const q = i / n, a = q * TAU * 2.6; return [Math.cos(a) * (0.1 + 0.9 * q), Math.sin(a) * (0.1 + 0.9 * q), i % 6 ? 0 : 1]; }) },
  goat: { lined: true, n: 220, fall: 0.1, stay: 2, at: (n) => alongLines(GOAT, n).map(([x, y]) => [x, y, y < -0.43 ? 1 : 0]) },
});
/** The colors of the fireworks: names of colors in css/giaothua.css. */
export const COLORS = Object.freeze([['gold', 'white', 'red'], ['pink', 'gold', 'white'], ['green', 'white', 'gold'], ['violet', 'pink', 'white'], ['red', 'gold', 'white'], ['blue', 'white', 'pink']]);

/** The animals of the years with a firework. The number is the place in the circle of 12 years. */
const ANIMALS = { 7: 'goat' };
/** The large picture of the finale: the animal of the new year, or a mai flower. */
export const finaleOf = (year) => ANIMALS[(((year - 4) % 12) + 12) % 12] || 'mai';
const ORDER = ['ball', 'mai', 'heart', 'willow', 'rings', 'fish', 'star', 'spiral'];
/**
 * The shape and the colors of a firework. n: its number in this game, from 0. Each shape comes once before a shape comes again.
 * The first mai flower is gold, and a star is blue or green.
 */
export const fireOf = (n) => ({ shape: ORDER[n % ORDER.length], colors: COLORS[(n + 5 + Math.floor(n / ORDER.length)) % COLORS.length] });
/** The finale: [x, y, size, shape, delay in milliseconds], x and y from 0 to 1 in the sky. The animal of the year comes last. */
export const finale = (year) => [
  [0.2, 0.42, 0.7, 'ball', 0], [0.8, 0.4, 0.7, 'rings', 350], [0.5, 0.25, 0.8, 'willow', 800], [0.14, 0.3, 0.55, 'heart', 1350], [0.86, 0.32, 0.55, 'star', 1650], [0.22, 0.52, 0.6, 'mai', 2050], [0.78, 0.52, 0.6, 'ball', 2350], [0.5, 0.3, 1.4, finaleOf(year), 3300],
].map(([x, y, size, shape, at], i) => ({ x, y, size, shape, at, colors: i === 7 ? COLORS[0] : COLORS[(i + 1) % COLORS.length] }));

// ---- The hands ----

/** A hand below this height is ready, and a hand above the other one throws. The numbers are parts of the height of the screen. */
export const LOW = 0.66;
export const HIGH = 0.5;
/** A hand that stays up throws again after this time (seconds). */
export const AGAIN_S = 1.25;
/** The smallest time between two fireworks of one hand. */
export const PAUSE_S = 0.35;
/**
 * A hand goes up and throws a firework. A child who only holds the hand up also throws, but not so often.
 * @param {{up: boolean, wait: number}|null} state the state of this hand after the last picture
 * @param {number} y the height of the hand on the screen: 0 is the top
 * @returns {{up: boolean, wait: number, fires: boolean}}
 */
export function throwUp(state, y, seconds) {
  const wait = Math.max(0, (state?.wait ?? 0) - seconds), up = state?.up ?? false;
  if (y > LOW) return { up: false, wait: Math.min(wait, PAUSE_S), fires: false };
  if (y < HIGH && (!up ? wait <= PAUSE_S : wait === 0)) return { up: true, wait: AGAIN_S, fires: true };
  return { up: up || y < HIGH, wait, fires: false };
}

// ---- What the app keeps ----

const whole = (n, most) => (Number.isInteger(n) && n >= 0 ? Math.min(n, most) : 0);
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const normalizeNight = (raw) => { const logs = whole(raw?.logs, LOGS); return { logs, cakes: logs === LOGS ? whole(raw?.cakes, CAKES) : 0, fires: whole(raw?.fires, 1e6) }; };
/** The evening of each year, and the evening of a trip with the calendar. */
export function normalizeNights(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const data = Object.fromEntries(Object.entries(raw).filter(([k]) => /^\d{4}$/.test(k)).map(([k, night]) => [k, normalizeNight(night)]));
  if (isDay(raw.trip?.day)) data.trip = { ...normalizeNight(raw.trip), day: raw.trip.day };
  return data;
}
/** The year of the Tết of this day. */
export const yearOf = (today) => Number((tetFor(today) || today).slice(0, 4));
export function nightOf(data, today, trip = false) {
  if (!trip) return data[yearOf(today)] || newNight();
  if (!data.trip || tetFor(data.trip.day) !== tetFor(today)) return newNight();
  const { day, ...night } = data.trip;
  return night;
}
export const keepNight = (data, today, night, trip = false) => ({ ...data, [trip ? 'trip' : yearOf(today)]: trip ? { ...night, day: today } : night });
/** The fire waits for the child: the first game of this evening. */
export const nightCalls = (data, today, trip = false) => nightOf(data, today, trip).fires < FINALE;
