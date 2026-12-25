// The seasons of the big games, and the special days of the calendar. These functions do not use the DOM.
//
// A day is a text such as 2027-01-22, in the time of the child. The calendar at the house can take the child to a different day
// (js/core/clock.js).

import { lunarOf } from './lunar.js';

/**
 * The first day of Tết in Vietnam. Calendars of browsers use the time of China, and then some years are wrong
 * (2030: 2 February in Vietnam, 3 February in China). tests/lunar.test.js compares each day with the moon.
 */
export const TET_DAYS = Object.freeze([
  '2026-02-17',
  '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02', '2031-01-23', '2032-02-11', '2033-01-31', '2034-02-19',
  '2035-02-08', '2036-01-28', '2037-02-15', '2038-02-04', '2039-01-24', '2040-02-12', '2041-02-01', '2042-01-22',
  '2043-02-10', '2044-01-30', '2045-02-17', '2046-02-06', '2047-01-26', '2048-02-14', '2049-02-02', '2050-01-23',
]);
/** The leaves go off the mai tree at the full moon before Tết. The season ends at the full moon after Tết. */
export const BEFORE_TET = 15;
export const AFTER_TET = 14;
/** The first day of the snow island. It stays open until the mai tree comes. */
const SNOW_FROM = '12-01';

/** The kitchen gods go to the sky on this day of the last lunar month (ông Táo về trời). They come back in the last night of the year. */
const TAO_DAY = 23;

/** The first boat with flowers comes on this day before Tết. The flower street stays as long as the mai tree. */
const HOA_FROM = 14;

/** The last evening of the year (giao thừa) is the day before Tết. The family sits at the fire again until the third day of Tết. */
const NIGHT_FROM = 1;
const NIGHT_TO = -2;

/** The lion dances from the first day of Tết until the season ends. */
const LAN_FROM = 0;

export const SEASON_GAMES = Object.freeze(['snow', 'tet', 'hoa', 'tao', 'giaothua', 'lan']);

const number = (day) => { const [y, m, d] = day.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
/** The days from one day to another day. */
export const daysBetween = (from, to) => number(to) - number(from);
/** The day that comes n days later, or earlier when n is less than 0. */
export const addDays = (day, n) => new Date((number(day) + n) * 86400000).toISOString().slice(0, 10);
/** 0 is Sunday. */
export const weekday = (day) => (((number(day) + 4) % 7) + 7) % 7;

/** The Tết that comes next, or the Tết of the season that is open now. null: the table has no more days. */
export const tetFor = (day) => TET_DAYS.find((tet) => daysBetween(tet, day) <= AFTER_TET) || null;
/** The days until Tết: 0 on the first day of Tết, and less than 0 after it. */
export const daysToTet = (day) => { const tet = tetFor(day); return tet ? daysBetween(day, tet) : null; };

/** Is the season of the game open on this day? */
export function inSeason(game, day) {
  const left = daysToTet(day);
  if (game === 'tet') return left !== null && left <= BEFORE_TET;
  if (game === 'hoa') return left !== null && left <= HOA_FROM;
  if (game === 'giaothua') return left !== null && left <= NIGHT_FROM && left >= NIGHT_TO;
  if (game === 'lan') return left !== null && left <= LAN_FROM;
  // The last lunar month has 29 or 30 days.
  if (game === 'tao') return left > 0 && left < 9 && lunarOf(day).day >= TAO_DAY;
  if (game === 'snow') return day.slice(5) >= SNOW_FROM || (left !== null && left > BEFORE_TET && tetFor(day).slice(0, 4) === day.slice(0, 4));
  return true;
}
/**
 * The games of the seasons in the order in which they call on the map. Some of them are at the same place, and only the first
 * one can call there. Until Tết, the last evening comes before the mai tree. From the first day of Tết, the tree comes first.
 */
export function callOrder(day) {
  const left = daysToTet(day), late = left !== null && left <= 0;
  return ['lan', ...(late ? ['tet', 'giaothua'] : ['giaothua', 'tao', 'tet']), 'hoa', ...(late ? ['tao'] : []), 'snow'];
}
/** The games that sleep on this day. */
export const asleep = (day) => SEASON_GAMES.filter((g) => !inSeason(g, day));

// ---- The special days ----

/** The special day with this date: its name, and the game of the day (the part of the address after #/play/). null: a usual day. */
export function specialOn(day) {
  const left = daysToTet(day);
  if (left === BEFORE_TET) return { id: 'mai', game: 'tet' };
  if (left === HOA_FROM) return { id: 'hoa', game: 'hoa' };
  if (inSeason('tao', day) && lunarOf(day).day === TAO_DAY) return { id: 'tao', game: 'tao' };
  if (left === NIGHT_FROM) return { id: 'giaothua', game: 'giaothua' };
  if (left === 0) return { id: 'tet', game: 'tet' };
  if (day.endsWith(`-${SNOW_FROM}`)) return { id: 'snow', game: 'snow' };
  // Trung Thu is on the 15th day of the lunar month 8. That is always in September or October.
  if (/-(09|10)-/.test(day)) { const l = lunarOf(day); if (l.day === 15 && l.month === 8 && !l.leap) return { id: 'trungthu', game: 'festival/trungthu' }; }
  return null;
}
/**
 * The nearest special day after a day (way 1) or before it (way -1).
 * @returns {{day: string, id: string, game: string}|null}
 */
export function nextSpecial(day, way = 1, most = 370) {
  for (let n = 1; n <= most; n++) { const at = addDays(day, n * way), special = specialOn(at); if (special) return { day: at, ...special }; }
  return null;
}

// ---- The calendar at the house ----

/** The calendar has pages for one year before today and for one year after today. */
export const PAGES = 366;
export const onPages = (day, today) => { const n = daysBetween(today, day); return n > PAGES ? addDays(today, PAGES) : n < -PAGES ? addDays(today, -PAGES) : day; };

/**
 * The pages that turn when the calendar runs from one day to another day: slow at the start and at the end, and quick between.
 * With many pages, each step turns more pages, so that a run is never long.
 * @returns {Array<{day: string, ms: number}>} the days that show, and how long each step is
 */
export function runTo(from, to) {
  const all = Math.abs(daysBetween(from, to)), way = Math.sign(daysBetween(from, to)), list = [];
  for (let n = 0; n < all;) {
    const edge = Math.min(n, all - n), step = edge < 6 ? 1 : Math.min(all - n - 5, Math.max(1, Math.round(all / 40)));
    n = Math.min(all, n + Math.max(1, step));
    list.push({ day: addDays(from, n * way), ms: Math.round(70 + 190 * Math.max(0, 1 - edge / 5) ** 2) });
  }
  return list;
}
