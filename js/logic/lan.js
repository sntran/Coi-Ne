// Rules of Múa lân (The lion dance). These functions do not use the DOM.
//
// On the first days of the year, the child wishes the grandparents a good year, and gets a red envelope (lì xì) with a wish. Then the
// lion comes through the flower street of the child. The child leads it, and each thing that it passes dances. At each gate the lion
// stands up and takes the luck (hái lộc): the lettuce, the envelope, and at last the scroll with the words of the new year.

import { bodySize, neckOf, handsOf, seen } from './body.js';
import { BOATS, freeFor } from './hoa.js';
import { daysBetween, inSeason, tetFor } from './season.js';

/** The number of wishes in the envelopes. */
export const WISHES = 8;
/**
 * What the lion takes, the gate of the street where it hangs, and the side of the gate (in units from its middle). The lion comes from
 * the far end, so the first one is the farthest. The sides change, so that the luck never hangs in front of the face of the lion.
 */
export const LUCK = Object.freeze([['rau', 'over-2', -0.9], ['lixi', 'over-1', 0.9], ['chu', 'over-0', -0.9]]);
/** Who walks behind the lion. The first one comes at the start, and one more comes with each luck. */
export const PARADE = Object.freeze(['soi', 'be', 'decon', 'chi']);
export const paradeOf = (taken, danced) => (danced ? [...PARADE] : PARADE.slice(0, 1 + taken));
/** The village calls the child on the first three days of Tết. */
const CALL_DAYS = 3;

// ---- The street ----

/** The street for the lion. When the child has only some things there, the village brings the others for this day. */
export function fullStreet(street) {
  const next = { ...street, placed: { ...street.placed } };
  for (const id of BOATS.flat()) if (!(id in next.placed)) next.placed[id] = freeFor(next, id)[0];
  return next;
}

// ---- The lion ----

/** The lion walks from 0 (the far end of the street) to 1 (the landing). side: how far it goes from the middle, in units. */
export const SIDE = 0.9;
/** The part of the street that the lion crosses in one second, and how fast it goes to the side (units in one second). */
export const PACE = 0.17;
const STEP_ASIDE = 1.6;
/** The lion comes out of the far gate, and it does not go behind this gate again. */
export const START = Object.freeze({ t: 0.3, side: 0, goes: 0 });
/** The lion is at a gate when it is not farther from it than this. */
export const AT_GATE = 0.02;
/** The lion stands up for the luck when it is not farther from the gate than this. */
export const NEAR_GATE = 0.11;

/** The point of the way that is nearest to a point on the screen. way: points { x, y, unit } from the far end to the landing. */
export function onWay(way, p) {
  let best = null;
  for (let i = 0; i < way.length - 1; i++) {
    const a = way[i], b = way[i + 1], q = b.y === a.y ? 0 : Math.min(1, Math.max(0, (p.y - a.y) / (b.y - a.y))), y = a.y + (b.y - a.y) * q, far = Math.abs(y - p.y);
    if (!best || far < best.far) best = { far, t: (i + q) / (way.length - 1), x: a.x + (b.x - a.x) * q, unit: a.unit + (b.unit - a.unit) * q };
  }
  return { t: best.t, side: Math.min(SIDE, Math.max(-SIDE, (p.x - best.x) / best.unit)) };
}
/** The lion does not walk past the next luck: it stops at the gate and looks up. gate: where the luck hangs, { t, side }, or null. */
export const stopAt = (lion, to, gate) => (to && gate && lion.t <= gate.t + AT_GATE && to.t > gate.t ? { t: gate.t, side: gate.side } : to && { ...to, t: Math.max(START.t, to.t) });
/** One step of the lion to the place where the hand is. goes: how much it moves now, from 0 to 1. */
export function walkTo(lion, to, seconds) {
  if (!to) return { ...lion, goes: Math.max(0, lion.goes - seconds * 3) };
  const near = (from, want, most) => from + Math.min(most, Math.max(-most, want - from)), t = near(lion.t, to.t, PACE * seconds), side = near(lion.side, to.side, STEP_ASIDE * seconds);
  const moves = Math.abs(t - lion.t) > PACE * seconds * 0.2 || Math.abs(side - lion.side) > STEP_ASIDE * seconds * 0.2;
  return { t, side, goes: Math.min(1, Math.max(0, lion.goes + (moves ? 5 : -3) * seconds)) };
}

// ---- The body of the child ----

/** The arms are crossed, or the hands are together, in front of the chest: the child wishes the grandparents a good year. */
export function wishes(pose) {
  const neck = neckOf(pose), size = bodySize(pose) || 1, hands = handsOf(pose);
  if (!hands.every((h) => seen(h))) return false;
  const inFront = hands.every((h) => { const down = (h.y - neck.y) / size; return down > 0.05 && down < 0.95 && Math.abs(h.x - neck.x) / size < 0.55; });
  return inFront && Math.hypot(hands[0].x - hands[1].x, hands[0].y - hands[1].y) / size < 0.8;
}
/** Both hands are over the head: the lion stands up. */
export function lifts(pose) {
  const neck = neckOf(pose), size = bodySize(pose) || 1, hands = handsOf(pose);
  return hands.every((h) => seen(h) && (neck.y - h.y) / size > 0.55);
}
/** The child must do it for this time (seconds), so that a fast movement of the arms is not a wish. */
export const HOLD_S = 0.45;
export const holdFor = (time, on, seconds) => (on ? time + seconds : Math.max(0, time - seconds * 2));

// ---- The music ----

/** The drum of the lion, in eighth notes. D: the middle of the drum. k: the edge. C: the cymbal, with the drum. */
export const BEAT = 'D.DkD.DkDDDkC.k.';
export const BEAT_MS = 165;
export const beatAt = (n) => BEAT[((n % BEAT.length) + BEAT.length) % BEAT.length];

// ---- The saved data ----

const isDay = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d);
const newYear = () => ({ days: [], danced: 0 });
const normalizeYear = (raw) => ({ days: [...new Set(Array.isArray(raw?.days) ? raw.days.filter(isDay) : [])].sort().slice(0, 20), danced: Number.isInteger(raw?.danced) && raw.danced > 0 ? Math.min(raw.danced, 1e6) : 0 });
/** Good data from the saved data: for each year the days with an envelope, and the dances. trip: the days of a trip with the calendar. */
export function normalizeLan(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([k]) => /^\d{4}$/.test(k) || k === 'trip').map(([k, year]) => [k, normalizeYear(year)]));
}
const keyOf = (today, trip) => (trip ? 'trip' : (tetFor(today) || today).slice(0, 4));
export const lanOf = (data, today, trip = false) => data[keyOf(today, trip)] || newYear();
/** The grandparents have one envelope for each day. */
export const hasEnvelope = (data, today, trip = false) => !lanOf(data, today, trip).days.includes(today);
export function takeEnvelope(data, today, trip = false) {
  const year = lanOf(data, today, trip);
  return hasEnvelope(data, today, trip) ? { ...data, [keyOf(today, trip)]: { ...year, days: [...year.days, today].sort() } } : data;
}
/** Each day has a different wish, and all the wishes come before a wish comes again. From 1 to WISHES. */
export const wishOf = (today) => { const n = daysBetween(tetFor(today) || today, today); return (((n % WISHES) + WISHES) % WISHES) + 1; };
export const addDance = (data, today, trip = false) => { const year = lanOf(data, today, trip); return { ...data, [keyOf(today, trip)]: { ...year, danced: year.danced + 1 } }; };

/** The lion waits for the child: on each of the first days of Tết, until the child has the envelope of the day. */
export const lionCalls = (data, today, trip = false) => inSeason('lan', today) && daysBetween(tetFor(today), today) < CALL_DAYS && hasEnvelope(data, today, trip);
