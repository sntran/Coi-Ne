// Rules of Đường hoa Tết (The Tết flower street). These functions do not use the DOM.
//
// Before Tết, a boat with flowers comes to the landing of the village on each day. It brings two things, and the child puts each of
// them at a place of the street. After nine boats, the street is ready: the child cuts the ribbon, and the village comes to see it.
//
// Nothing gets lost: the boats of the days without a game wait. The child can move each thing to a different place.

import { inSeason, tetFor } from './season.js';

// ---- The things and the places ----

/** What the places take. over: over the street. large: at the outer side. small: at the edge of the street. */
export const KINDS = Object.freeze({
  over: ['cong', 'long', 'co', 'nonla'],
  large: ['mai', 'tac', 'dua', 'giay', 'xuong', 'giap'],
  small: ['vantho', 'cuc', 'cuctim', 'maoga', 'huongduong', 'dongtien', 'chongchong', 'du'],
});
export const THINGS = Object.freeze(Object.values(KINDS).flat());
export const kindOf = (id) => Object.keys(KINDS).find((k) => KINDS[k].includes(id)) || null;
/** The things that give light in the evening. */
export const LIGHTS = Object.freeze(['cong', 'long']);

/** The places: over-0 is the nearest one. Their points on the pictures are in data/world.json. */
export const PLACES = Object.freeze(Object.entries(KINDS).flatMap(([kind, ids]) => ids.map((_, n) => `${kind}-${n}`)));
export const placeKind = (place) => place.split('-')[0];

/** What each boat brings. The animal of the year comes with the last boat. */
export const BOATS = Object.freeze([
  ['cong', 'vantho'], ['dua', 'cuc'], ['mai', 'maoga'], ['long', 'huongduong'], ['tac', 'dongtien'], ['co', 'cuctim'], ['giay', 'du'], ['xuong', 'chongchong'], ['nonla', 'giap'],
]);
/** The first boat comes 14 days before Tết. */
export const FIRST_BOAT = 14;

/** The animals of the years with a model from flowers. The number is the place in the circle of 12 years: 0 is the rat (tý). */
const ANIMALS = { 7: 'goat' };
/** The picture of a thing. The animal of a year with no model is a tower of bánh tét. */
export const pictureOf = (id, year) => (id === 'giap' ? ANIMALS[(((year - 4) % 12) + 12) % 12] || 'banh' : id);

/** The visitors of the street. A new one comes after each boat. */
export const VISITORS = Object.freeze(['soi', 'be', 'chi', 'ba', 'decon', 'ong', 'de']);

// ---- The street ----

export const newStreet = () => ({ placed: {}, boats: 0, opened: false });
/** The year of the Tết of this day. */
export const yearOf = (today) => Number((tetFor(today) || today).slice(0, 4));

/** The number of boats that came to the village until today. left: the days until Tết. On a trip with the calendar, all of them. */
export const boatsUntil = (left, trip = false) => (trip ? BOATS.length : Math.min(BOATS.length, Math.max(0, FIRST_BOAT - left + 1)));
/** The things on the boat that is at the landing now. An empty list: no boat waits. */
export const cargo = (street, left, trip = false) => (street.boats < boatsUntil(left, trip) ? BOATS[street.boats].filter((id) => !(id in street.placed)) : []);

export const thingAt = (street, place) => Object.keys(street.placed).find((id) => street.placed[id] === place) || null;
/** The free places for a thing, from the nearest to the farthest. */
export const freeFor = (street, id) => PLACES.filter((p) => placeKind(p) === kindOf(id) && !thingAt(street, p));

/** Put a thing of the boat at a place. The boat goes when it is empty. */
export function put(street, id, place) {
  if (!freeFor(street, id).includes(place) || id in street.placed || !BOATS[street.boats]?.includes(id)) return street;
  const placed = { ...street.placed, [id]: place }, empty = BOATS[street.boats].every((t) => t in placed);
  return { ...street, placed, boats: street.boats + (empty ? 1 : 0) };
}
/** Move a thing to a different place. A thing that is there goes to the old place. */
export function move(street, id, place) {
  const from = street.placed[id], other = thingAt(street, place);
  if (!from || from === place || placeKind(place) !== kindOf(id)) return street;
  return { ...street, placed: { ...street.placed, ...(other ? { [other]: from } : {}), [id]: place } };
}

export const isFull = (street) => street.boats >= BOATS.length;
/** The child cut the ribbon. */
export const cut = (street) => (isFull(street) && !street.opened ? { ...street, opened: true } : street);

/**
 * What the street needs now.
 * @returns {'boat'|'ribbon'|'open'|'rest'} rest: the next boat comes tomorrow. open: the street is ready, and the village visits it.
 */
export function phase(street, left, trip = false) {
  if (cargo(street, left, trip).length) return 'boat';
  if (isFull(street)) return street.opened ? 'open' : 'ribbon';
  return 'rest';
}
/** The visitors that came until now. */
export const guestsOf = (street) => (street.opened ? [...VISITORS] : VISITORS.slice(0, Math.min(VISITORS.length, street.boats)));

/** The nearest place for a thing: { place, far }. points: the points of all the places by their name. ok: only these places. */
export function nearPlace(points, id, p, ok = () => true) {
  let best = null;
  for (const place of PLACES) {
    if (placeKind(place) !== kindOf(id) || !points[place] || !ok(place)) continue;
    const q = points[place], far = Math.hypot(q.x - p.x, q.y - p.y) / q.unit;
    if (!best || far < best.far) best = { place, far };
  }
  return best;
}

/** Each thing has a note, so that a hand that goes over the street plays music. The far things have the high notes. */
export function noteOf(place) {
  const [kind, n] = place.split('-');
  return { over: [0, 4, 7, 9], large: [1, 2, 4, 5, 7, 8], small: [0, 2, 3, 5, 6, 7, 9, 10] }[kind][Number(n)];
}

// ---- The saved data ----

function normalizeStreet(raw) {
  const street = newStreet();
  if (!raw || typeof raw !== 'object') return street;
  if (Number.isInteger(raw.boats)) street.boats = Math.min(BOATS.length, Math.max(0, raw.boats));
  const here = BOATS.slice(0, street.boats + 1).flat();
  for (const [id, place] of Object.entries(raw.placed && typeof raw.placed === 'object' ? raw.placed : {})) if (here.includes(id) && freeFor(street, id).includes(place)) street.placed[id] = place;
  // Each thing of a boat that left has a place.
  for (const id of BOATS.slice(0, street.boats).flat()) if (!(id in street.placed)) street.placed[id] = freeFor(street, id)[0];
  if (BOATS[street.boats]?.every((id) => id in street.placed)) street.boats++;
  street.opened = raw.opened === true && isFull(street);
  return street;
}
const isDay = (day) => /^\d{4}-\d\d-\d\d$/.test(day);
/** Good data from the saved data: the street of each year, and the street for the days of the calendar. */
export function normalizeHoa(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const data = Object.fromEntries(Object.entries(raw).filter(([k]) => /^\d{4}$/.test(k)).map(([k, street]) => [k, normalizeStreet(street)]));
  if (isDay(raw.trip?.day)) data.trip = { ...normalizeStreet(raw.trip), day: raw.trip.day };
  return data;
}
/** The street of this Tết. On a trip with the calendar, it is a second street. */
export function streetOf(data, today, trip = false) {
  const tet = tetFor(today);
  if (!trip) return data[yearOf(today)] || newStreet();
  if (!data.trip || tetFor(data.trip.day) !== tet) return newStreet();
  const { day, ...street } = data.trip;
  return street;
}
export const keepStreet = (data, today, street, trip = false) => ({ ...data, [trip ? 'trip' : yearOf(today)]: trip ? { ...street, day: today } : street });
/** A boat or the ribbon waits for the child. Then the map shows it. */
export const streetCalls = (data, today, left, trip = false) => inSeason('hoa', today) && ['boat', 'ribbon'].includes(phase(streetOf(data, today, trip), left, trip));
