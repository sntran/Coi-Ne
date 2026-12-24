// The Vietnamese lunar calendar (âm lịch), in the time of Vietnam. These functions do not use the DOM.
//
// A lunar month starts on the day of the new moon. The month with the winter solstice is month 11. A year with 13 months has
// a leap month: the first month in which the sun does not go into a new sign. The formulas for the moon and the sun are the
// short forms of Jean Meeus (Astronomical Algorithms). tests/lunar.test.js compares the result with known days.

const { floor, sin, PI } = Math;
const ZONE = 7 / 24;
const EPOCH = 2440588; // the Julian day of 1 January 1970
const NEW_MOON = 29.530588853;
const s = (a) => sin((a * PI) / 180);

/** The Julian day of a new moon. k: the number of the new moon after 1 January 1900. */
function newMoon(k) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T;
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const N = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  return 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * s(166.56 + 132.87 * T - 0.009173 * T2)
    + (0.1734 - 0.000393 * T) * s(M) + 0.0021 * s(2 * M) - 0.4068 * s(N) + 0.0161 * s(2 * N) - 0.0004 * s(3 * N) + 0.0104 * s(2 * F)
    - 0.0051 * s(M + N) - 0.0074 * s(M - N) + 0.0004 * s(2 * F + M) - 0.0004 * s(2 * F - M) - 0.0006 * s(2 * F + N)
    + 0.001 * s(2 * F - N) + 0.0005 * s(2 * N + M) - (-0.000278 + 0.000265 * T + 0.000262 * T2);
}
/** The day in Vietnam with the new moon k. */
const moonDay = (k) => floor(newMoon(k) + 0.5 + ZONE);
/** The place of the sun at midnight in Vietnam, in degrees. */
function sun(day) {
  const T = (day - 0.5 - ZONE - 2451545) / 36525, M = 357.5291 + 35999.0503 * T;
  const at = 280.46645 + 36000.76983 * T + (1.9146 - 0.004817 * T) * s(M) + 0.019993 * s(2 * M) + 0.00029 * s(3 * M);
  return ((at % 360) + 360) % 360;
}
const sign = (k) => floor(sun(moonDay(k)) / 30);
const julian = (y, m, d) => Date.UTC(y, m - 1, d) / 86400000 + EPOCH;

const known = new Map();
/** The new moon that starts month 11 of a year. */
function month11(year) {
  if (!known.has(year)) {
    const k = floor((julian(year, 12, 31) - 2415021) / NEW_MOON), late = sun(moonDay(k));
    known.set(year, late >= 270 && late < 300 ? k - 1 : k);
  }
  return known.get(year);
}

/**
 * The lunar day.
 * @param {string} day a day such as 2027-01-22
 * @returns {{day: number, month: number, year: number, leap: boolean}} The year starts at Tết.
 */
export function lunarOf(day) {
  const [y, m, d] = day.split('-').map(Number), j = julian(y, m, d);
  let k = floor((j - 2415021) / NEW_MOON) + 1;
  while (moonDay(k) > j) k--;
  // The lunar year from month 11 to the next month 11.
  let from = month11(y), to;
  if (from > k) { from = month11(y - 1); to = month11(y); } else to = month11(y + 1);
  const n = k - from;
  let month = n + 11, leap = false;
  if (to - from === 13) {
    let i = 1;
    while (i < 13 && sign(from + i) !== sign(from + i + 1)) i++;
    if (n >= i) month--;
    leap = n === i;
  }
  if (month > 12) month -= 12;
  // Months 11 and 12 of the count are before Tết. They are a part of the lunar year before.
  const start = Number(new Date((moonDay(from) - EPOCH) * 86400000).toISOString().slice(0, 4));
  return { day: j - moonDay(k) + 1, month, year: month >= 11 && n < 4 ? start : start + 1, leap };
}

/** The animals of the years: 2020 is a year of the rat (Tý). */
export const ANIMALS = Object.freeze(['rat', 'buffalo', 'tiger', 'cat', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig']);
export const animalOf = (lunarYear) => ANIMALS[(((lunarYear - 2020) % 12) + 12) % 12];
