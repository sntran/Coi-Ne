// The rules of the game Cây mai Tết (The Tết mai tree). These functions do not use the DOM.
//
// In the south of Vietnam, families pull the leaves off the mai tree about 15 days before Tết. Then the tree uses its
// strength for the flowers, and they open at Tết. In the game, the child does the same with the real days:
// 1. The child pulls all the leaves off the tree. The tree keeps each pulled leaf, so the child can stop at any time.
// 2. The child waters the tree on each day. The buds grow to the size of the day. A day without water is not a problem:
//    the next water makes the buds grow for all the days. Each water also brings a visitor or a thing for the tree.
// 3. In the last three days, some buds open early. From the first day of Tết, all of them can open. Each flower has its note.
//
// With the calendar at the house, the child can go to a different day (js/core/clock.js). Then there is a second tree, so that the
// tree of the year does not change. It is as if Sỏi cared for it on the days before (timeGoes).

import { seeded, shuffle } from './random.js';
import { BEFORE_TET, addDays, daysToTet, inSeason, tetFor } from './season.js';

/** The places of the leaves and the flowers on the tree. tools/world/tet-game.js makes a tree with the same number. */
export const SPOTS = 48;
const ALL = Array.from({ length: SPOTS }, (_, i) => i);
/** The flowers open in this order in the days before Tết. */
export const ORDER = Object.freeze(shuffle(seeded(6), ALL));
/** The number of buds that can be open, for the days until Tết. */
export const RIPE = Object.freeze({ 3: 3, 2: 6, 1: 10, 0: SPOTS });
/** The dippers of water that the tree drinks each day. */
export const POURS = 3;

/** These animals sleep behind a leaf. They come out when the child pulls it. */
export const HIDDEN = Object.freeze({ ladybug: ORDER[14], snail: ORDER[33] });
export const VISITORS = Object.freeze(['butterfly', 'sparrow', 'dragonfly', 'frog', 'mantis', 'rooster', 'goat']);
/** The things that the child hangs on the tree. */
export const THINGS = Object.freeze(['lixi', 'lantern', 'hat', 'carp', 'drum', 'cake', 'pinwheel']);
/** What each water brings: first a visitor, then a thing, and so on. */
export const GIFTS = Object.freeze(VISITORS.flatMap((v, i) => [v, THINGS[i]]));

const NEVER = BEFORE_TET + 1;
export const newTree = () => ({ pulled: [], grown: NEVER, water: null, gifts: [], hung: {}, open: [] });

// ---- The trees and the days ----

/**
 * The tree on a different day of the calendar. On the days between, Sỏi cares for it: the leaves are off, the buds grow, the
 * animals come, and the things hang on the tree. The water of the new day waits for the child. After Tết, all the flowers are
 * open. Before that, and out of the season, the tree has all its leaves.
 * @param {object} tree the tree of an earlier day (tree.day). The work of the child stays. A later tree is not used.
 */
export function timeGoes(tree, day) {
  if (tree.day === day) return tree;
  const left = daysToTet(day);
  if (!inSeason('tet', day) || left >= BEFORE_TET) return { ...newTree(), day };
  const before = tree.day && tree.day < day && inSeason('tet', tree.day) && tetFor(tree.day) === tetFor(day) ? tree : newTree();
  const gifts = [...before.gifts, ...GIFTS.filter((g) => !before.gifts.includes(g))].slice(0, Math.max(before.gifts.length, BEFORE_TET - left));
  const grown = left < 0 ? 0 : Math.min(before.grown, left + 1);
  let next = { ...before, day, pulled: ALL, grown, gifts, water: left < 0 ? day : null, open: [...new Set([...before.open, ...(left < 0 ? ORDER : ORDER.slice(0, RIPE[left + 1] || 0))])] };
  toHang(next).forEach((id) => { next = hang(next, id, ORDER[(THINGS.indexOf(id) * 7 + 3) % SPOTS], ORDER); });
  return next;
}
export const treeOn = (day) => timeGoes(newTree(), day);

/** The tree for this day. trip: the calendar is at a different day, so this is the second tree. */
export const treeOf = (data, today, trip = false) => (trip ? timeGoes(data.trip || newTree(), today) : data[tetFor(today)?.slice(0, 4)] || newTree());
export const keepTree = (data, today, tree, trip = false) => ({ ...data, [trip ? 'trip' : tetFor(today).slice(0, 4)]: trip ? { ...tree, day: today } : tree });
/** left: the days until Tết. */
export const dayFor = (today) => ({ today, left: daysToTet(today) });
/** Is there a next day for the tree on the calendar? */
export const hasTomorrow = (today) => inSeason('tet', addDays(today, 1));

// ---- The leaves ----

export const leavesLeft = (tree) => SPOTS - tree.pulled.length;
export const pull = (tree, i) => (tree.pulled.includes(i) || !ALL.includes(i) ? tree : { ...tree, pulled: [...tree.pulled, i] });

// ---- The water ----

/** The buds are smaller than they can be today. */
export const thirsty = (tree, { left }) => !leavesLeft(tree) && tree.grown > Math.max(0, left);
/** Water does something now: the buds grow, or a gift still waits. */
export const wantsWater = (tree, day) => thirsty(tree, day) || (!leavesLeft(tree) && tree.water !== day.today && tree.gifts.length < GIFTS.length);

/**
 * The tree drank all its water.
 * @returns {{tree: object, gifts: string[]}} gifts: what comes now
 */
export function water(tree, day) {
  if (!wantsWater(tree, day)) return { tree, gifts: [] };
  const left = Math.max(0, day.left);
  // A child who starts late gets two gifts each day, so that nothing is lost.
  const count = NEVER - day.left - tree.gifts.length > 1 ? 2 : 1;
  const gifts = GIFTS.filter((g) => !tree.gifts.includes(g)).slice(0, count);
  return { tree: { ...tree, grown: Math.min(tree.grown, left), water: day.today, gifts: [...tree.gifts, ...gifts] }, gifts };
}

// ---- The buds and the flowers ----

/** The buds that open when the child touches them now. */
export const ripe = (tree) => (leavesLeft(tree) ? [] : ORDER.slice(0, RIPE[tree.grown] || 0).filter((i) => !tree.open.includes(i)));
export const openBud = (tree, i) => (ripe(tree).includes(i) ? { ...tree, open: [...tree.open, i] } : tree);
export const allOpen = (tree) => tree.open.length === SPOTS;

/** What is at a place of the tree, and its size (1 is the full size). The buds do not all grow at the same time. */
export function look(tree, i) {
  if (!tree.pulled.includes(i)) return { kind: 'leaf', size: 1 };
  if (tree.open.includes(i)) return { kind: 'bloom', size: 1 };
  const early = ((i * 7) % 5) - 2, at = Math.min(NEVER, Math.max(0, tree.grown + (tree.grown < NEVER ? early : 0)));
  if (at > 8) return { kind: 'green', size: 0.55 + 0.45 * ((NEVER - at) / (NEVER - 9)) };
  return { kind: 'gold', size: 0.68 + 0.47 * ((8 - at) / 8) };
}

// A song of five notes, for all the flowers of the tree: the numbers are places in SCALE (js/core/sound.js).
export const SONG = Object.freeze([
  4, 5, 4, 3, 2, 3, 4, 4, 5, 6, 5, 5,
  6, 7, 6, 5, 4, 5, 3, 4, 5, 4, 3, 3,
  7, 7, 8, 7, 6, 5, 6, 6, 7, 6, 5, 4,
  4, 5, 4, 3, 2, 3, 4, 5, 3, 3, 2, 7,
]);

// ---- The visitors and the things ----

/** The animals that are at the tree now. */
export const guests = (tree) => [...Object.keys(HIDDEN).filter((id) => tree.pulled.includes(HIDDEN[id])), ...tree.gifts.filter((g) => VISITORS.includes(g))];
/** The things that wait for a place on the tree. */
export const toHang = (tree) => tree.gifts.filter((g) => THINGS.includes(g) && !(g in tree.hung));
/** Hang a thing at a place of the tree. A place holds one thing, so the thing goes to the nearest free place. */
export function hang(tree, id, i, near = [i]) {
  const used = Object.values(tree.hung), at = near.find((n) => !used.includes(n));
  return at === undefined || !toHang(tree).includes(id) ? tree : { ...tree, hung: { ...tree.hung, [id]: at } };
}

/**
 * What the tree needs now.
 * @returns {'leaves'|'water'|'hang'|'open'|'full'|'rest'} full: all the flowers are open. rest: come again tomorrow.
 */
export function phase(tree, day) {
  if (leavesLeft(tree)) return 'leaves';
  if (thirsty(tree, day)) return 'water';
  if (toHang(tree).length) return 'hang';
  if (ripe(tree).length) return 'open';
  if (wantsWater(tree, day)) return 'water';
  return allOpen(tree) ? 'full' : 'rest';
}
/** The tree waits for the child today. Then the house on the map shows it. */
export const treeCalls = (data, today, trip = false) => inSeason('tet', today) && !['rest', 'full'].includes(phase(treeOf(data, today, trip), dayFor(today)));

// ---- The saved data ----

const list = (raw, ok) => (Array.isArray(raw) ? [...new Set(raw)].filter((v) => ok.includes(v)) : []);
function normalizeTree(raw) {
  const tree = newTree();
  if (!raw || typeof raw !== 'object') return tree;
  tree.pulled = list(raw.pulled, ALL);
  if (leavesLeft(tree)) return tree;
  if (Number.isInteger(raw.grown)) tree.grown = Math.min(NEVER, Math.max(0, raw.grown));
  if (/^\d{4}-\d\d-\d\d$/.test(raw.water)) tree.water = raw.water;
  tree.gifts = list(raw.gifts, GIFTS);
  for (const [id, i] of Object.entries(raw.hung || {})) if (tree.gifts.includes(id) && THINGS.includes(id) && ALL.includes(i) && !Object.values(tree.hung).includes(i)) tree.hung[id] = i;
  tree.open = list(raw.open, ORDER.slice(0, RIPE[tree.grown] || 0));
  return tree;
}
/** Good data from the saved data: the tree of each year, and the tree for the days of the calendar. */
export function normalizeTet(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const data = Object.fromEntries(Object.entries(raw).filter(([k]) => /^\d{4}$/.test(k)).map(([k, tree]) => [k, normalizeTree(tree)]));
  if (/^\d{4}-\d\d-\d\d$/.test(raw.trip?.day)) data.trip = { ...normalizeTree(raw.trip), day: raw.trip.day };
  return data;
}

// ---- The tree on the screen ----

/** How far a hand pulls a leaf before it goes off, in sizes of the leaf. */
export const PULL = 0.62;
/** The nearest place of the tree. Returns its number, or -1 when no place is near. */
export function nearest(points, p, reach, ok = () => true) {
  let best = -1, far = reach;
  points.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < far && ok(i)) { far = d; best = i; } });
  return best;
}
/** All the places, from the nearest to the farthest. */
export const byDistance = (points, p) => ALL.slice(0, points.length).sort((a, b) => Math.hypot(points[a].x - p.x, points[a].y - p.y) - Math.hypot(points[b].x - p.x, points[b].y - p.y));
