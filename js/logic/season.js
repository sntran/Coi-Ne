// The big games of a season: the snow island and the mai tree of Tết. These functions do not use the DOM.
//
// A day is a text such as 2027-01-22, in the time of the child. A parent can keep all the seasons open in the settings.

/**
 * The first day of Tết in Vietnam. Calendars of browsers use the time of China, and then some years are wrong
 * (2030: 2 February in Vietnam, 3 February in China). tests/season.test.js calculates each day from the moon.
 */
export const TET_DAYS = Object.freeze([
  '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02', '2031-01-23', '2032-02-11', '2033-01-31', '2034-02-19',
  '2035-02-08', '2036-01-28', '2037-02-15', '2038-02-04', '2039-01-24', '2040-02-12', '2041-02-01', '2042-01-22',
  '2043-02-10', '2044-01-30', '2045-02-17', '2046-02-06', '2047-01-26', '2048-02-14', '2049-02-02', '2050-01-23',
]);
/** The leaves go off the mai tree at the full moon before Tết. The season ends at the full moon after Tết. */
export const BEFORE_TET = 15;
export const AFTER_TET = 14;
/** The first day of the snow island. It stays open until the mai tree comes. */
const SNOW_FROM = '12-01';

export const SEASON_GAMES = Object.freeze(['snow', 'tet']);

const number = (day) => { const [y, m, d] = day.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
/** The days from one day to another day. */
export const daysBetween = (from, to) => number(to) - number(from);

/** The Tết that comes next, or the Tết of the season that is open now. null: the table has no more days. */
export const tetFor = (day) => TET_DAYS.find((tet) => daysBetween(tet, day) <= AFTER_TET) || null;
/** The days until Tết: 0 on the first day of Tết, and less than 0 after it. */
export const daysToTet = (day) => { const tet = tetFor(day); return tet ? daysBetween(day, tet) : null; };

/** Is the season of the game open on this day? */
export function inSeason(game, day) {
  const left = daysToTet(day);
  if (game === 'tet') return left !== null && left <= BEFORE_TET;
  // In January and February, the island is open only before the season of the tree of the same year.
  if (game === 'snow') return day.slice(5) >= SNOW_FROM || (left !== null && left > BEFORE_TET && tetFor(day).slice(0, 4) === day.slice(0, 4));
  return true;
}
/** The games that sleep on this day. */
export const asleep = (day, always = false) => (always ? [] : SEASON_GAMES.filter((g) => !inSeason(g, day)));
