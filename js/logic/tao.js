// The rules of Ông Táo về trời (The kitchen gods go to the sky). On the 23rd day of the last lunar month, the three kitchen gods ride
// on carps to the sky, and they tell Ngọc Hoàng about the year of the family. The child steers the carps with the arms, and catches
// the sky lanterns. In each lantern is a good thing that the child did in this app. At the gate of the sky the carps become dragons.
// These functions do not use the DOM.

import { inSeason, tetFor } from './season.js';

/** The sky lanterns of one flight. */
export const LANTERNS = 5;
/** The ways of stars after the gate, and the stars in each way. */
export const WAVES = 3;
export const WAVE_STARS = 8;
/** The parts of a flight, in their order. */
export const PHASES = Object.freeze(['river', 'sky', 'gate', 'stars', 'palace']);

// ---- The good things ----

const any = (...games) => ({ stars }) => games.some((g) => stars(g) > 0);
/**
 * The good things that the gods can tell. Each of them is true: the first ones look at what the child did in the app, and the
 * last ones are true for each child who plays this game. picture: a game, or a file of pictures/world.
 */
const DEEDS = {
  roof: { is: ({ repairs }) => repairs.includes('roof'), picture: 'deed-roof' },
  garden: { is: ({ repairs }) => repairs.includes('garden'), picture: 'deed-garden' },
  bridge: { is: ({ repairs }) => repairs.includes('bridge'), picture: 'deed-bridge' },
  mai: { is: ({ leaves }) => leaves > 0, picture: 'game-tet' },
  room: { is: ({ things }) => things > 2, picture: 'room-bed-a' },
  snow: { is: ({ snow }) => snow, picture: 'game-snow' },
  farm: { is: any('farm'), picture: 'game-farm' },
  build: { is: any('build'), picture: 'game-build' },
  market: { is: any('market'), picture: 'game-market' },
  share: { is: any('share'), picture: 'game-share' },
  tidy: { is: any('sorting'), picture: 'game-sorting' },
  read: { is: any('letters', 'tones', 'trace'), picture: 'game-letters' },
  count: { is: any('numbers', 'dots', 'patterns', 'shapes'), picture: 'game-numbers' },
  draw: { is: any('coloring'), picture: 'game-coloring' },
  music: { is: any('music', 'lessons', 'band', 'drum'), picture: 'game-music' },
  feel: { is: any('feelings'), picture: 'game-feelings' },
  think: { is: any('go', 'chess', 'cards', 'fish', 'oanquan', 'memory'), picture: 'game-go' },
  move: { is: any('body', 'bubbles', 'freeze', 'stork', 'rope', 'train', 'fruit', 'kite', 'cau'), picture: 'game-body' },
  folk: { is: any('taptamvong', 'oantuti', 'choichuyen', 'chichi', 'nuna', 'loco', 'bitmat', 'rongran'), picture: 'game-rongran' },
  soi: { always: true, picture: 'tet-soi-b' },
  carp: { always: true, picture: 'tet-carp' },
  village: { always: true, picture: 'deed-village' },
  brave: { always: true, picture: 'tao-stork-1' },
  lantern: { always: true, picture: 'tet-lantern' },
};
export const DEED_IDS = Object.freeze(Object.keys(DEEDS));
export const deedPicture = (id) => DEEDS[id].picture;

/**
 * The good things for one flight: first those that no flight told, and then the others. The ones that are true for each child come last.
 * @param {{stars: (game: string) => number, repairs: string[], things: number, leaves: number, snow: boolean}} facts
 * @param {string[]} told the good things of the flights before
 */
export function deedsFor(facts, told = [], rand = Math.random, count = LANTERNS) {
  const mix = (ids) => ids.map((id) => [rand(), id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
  const own = DEED_IDS.filter((id) => !DEEDS[id].always && DEEDS[id].is(facts)), always = DEED_IDS.filter((id) => DEEDS[id].always);
  const isNew = (id) => !told.includes(id);
  const list = [...mix(own.filter(isNew)), ...mix(always.filter(isNew)), ...mix(own.filter((id) => !isNew(id))), ...mix(always.filter((id) => !isNew(id)))];
  return list.slice(0, count);
}

// ---- The sky ----

/** The place of the next lantern, from 0 (left) to 1 (right): not where the last one was, and not too far away. */
export function lanternAt(last, rand = Math.random) {
  if (last === null) return 0.5;
  const way = last < 0.35 ? 1 : last > 0.65 ? -1 : rand() < 0.5 ? -1 : 1;
  return Math.min(0.92, Math.max(0.08, last + way * (0.3 + rand() * 0.28)));
}
/** How far the flight is, for the color of the sky: 0 at the river, and 1 at the palace. */
export function wayUp(phase, done = 0) {
  if (phase === 'river') return 0;
  if (phase === 'sky') return 0.06 + (0.44 * Math.min(done, LANTERNS)) / LANTERNS;
  if (phase === 'gate') return 0.58;
  return phase === 'stars' ? 0.7 + (0.22 * Math.min(done, WAVES)) / WAVES : 1;
}
/** The stars of one way: x from 0 to 1, and y is how far up the star is (0 is the first one, 1 is the last one). */
export function starWay(wave) {
  return Array.from({ length: WAVE_STARS }, (_, i) => {
    const t = i / (WAVE_STARS - 1), side = wave % 2 ? -1 : 1;
    // A long curve, then an S, and then a ring.
    if (wave % 3 === 2) { const a = t * Math.PI * 1.75 - Math.PI / 2; return { x: 0.5 + side * 0.32 * Math.cos(a), y: 0.5 + 0.5 * Math.sin(a) }; }
    return { x: 0.5 + side * 0.36 * Math.sin(t * Math.PI * (wave % 3 ? 2 : 1)) * (wave % 3 ? 1 : 1.05), y: t };
  });
}

// ---- The carps and the dragons ----

/** Which way a carp looks: -1 (left) to 1 (right). It turns softly after its speed. full: the speed for a full turn. */
export function turnTo(turn, vx, full, dt) {
  const to = Math.min(1, Math.max(-1, vx / full));
  return turn + (to - turn) * Math.min(1, dt * 5);
}
/** The picture for a turn: its number (0 is the front, `last` is the side), and if it is turned over. */
export const faceOf = (turn, last = 3) => ({ k: Math.min(last, Math.round(Math.abs(turn) * last)), left: turn < 0 });

/** A place in a line of old places: where the first carp was some time ago. trail: [{x, y, at}], the newest is the last one. */
export function placeAgo(trail, at) {
  for (let i = trail.length - 1; i >= 0; i--) if (trail[i].at <= at) return trail[i];
  return trail[0] || null;
}

/**
 * The body of a dragon follows its head as a rope: each point stays at the same distance from the point before it.
 * @param {Array<{x: number, y: number}>} chain the points; the first one is the head
 * @param {{x: number, y: number}} head where the head is now
 * @param {number} gap the distance between two points
 * @param {number} fall how far the points go down first, because the dragon flies up
 */
export function pullChain(chain, head, gap, fall = 0) {
  const next = [{ x: head.x, y: head.y }];
  for (let i = 1; i < chain.length; i++) {
    const before = next[i - 1], p = { x: chain[i].x, y: chain[i].y + fall };
    let dx = p.x - before.x, dy = p.y - before.y, d = Math.hypot(dx, dy);
    if (d < 1e-6) { dx = 0; dy = 1; d = 1; }
    next.push({ x: before.x + (dx / d) * gap, y: before.y + (dy / d) * gap });
  }
  return next;
}

/** Which side of the dragon the child sees, from its direction (x is 1 when it flies to the right): roll 0 is the side, 1 is the back. */
export function rollOf(dirX) {
  const s = Math.min(1, Math.abs(dirX));
  return { roll: s > 0.72 ? 0 : s < 0.18 ? 1 : (0.72 - s) / 0.54, flip: dirX < 0 };
}

// ---- The saved data ----

const newYear = () => ({ flights: 0, told: [] });
const isDay = (v) => /^\d{4}-\d\d-\d\d$/.test(v);
function normalizeYear(raw) {
  if (!raw || typeof raw !== 'object') return newYear();
  return {
    flights: Number.isInteger(raw.flights) ? Math.max(0, raw.flights) : 0,
    told: Array.isArray(raw.told) ? [...new Set(raw.told)].filter((id) => DEED_IDS.includes(id)) : [],
  };
}
/** Good data from the saved data: the flights of each year, and the flights on the days of the calendar. */
export function normalizeTao(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const data = Object.fromEntries(Object.entries(raw).filter(([k]) => /^\d{4}$/.test(k)).map(([k, year]) => [k, normalizeYear(year)]));
  if (isDay(raw.trip?.day)) data.trip = { ...normalizeYear(raw.trip), day: raw.trip.day };
  return data;
}
/** The flights of this Tết. On a trip with the calendar, the flights of the same Tết on a trip. */
export function flightsOf(data, today, trip = false) {
  const tet = tetFor(today);
  if (!tet) return newYear();
  if (!trip) return data[tet.slice(0, 4)] || newYear();
  return data.trip && tetFor(data.trip.day) === tet ? { flights: data.trip.flights, told: data.trip.told } : newYear();
}
/** The gods arrived, and they told these good things. */
export function arrived(data, today, trip, deeds) {
  const old = flightsOf(data, today, trip), year = { flights: old.flights + 1, told: [...new Set([...old.told, ...deeds])] };
  // When all the good things are told, the next flight starts again with them.
  if (year.told.length >= DEED_IDS.length) year.told = [];
  return { ...data, [trip ? 'trip' : tetFor(today).slice(0, 4)]: trip ? { ...year, day: today } : year };
}
/** The three gods wait at the river for their first flight. Then the bridge on the map shows it. */
export const taoCalls = (data, today, trip = false) => inSeason('tao', today) && !flightsOf(data, today, trip).flights;
