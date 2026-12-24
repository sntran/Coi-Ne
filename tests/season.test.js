// Tests for the seasons of the big games (js/logic/season.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/logic/season.js';

// The Vietnamese lunar calendar in the time zone +7: the new moons (Meeus, the short form), and the place of the sun.
const { floor, sin, PI } = Math, ZONE = 7 / 24, s = (a) => sin((a * PI) / 180);
function newMoon(k) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T;
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3, N = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3, F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  return 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * s(166.56 + 132.87 * T - 0.009173 * T2)
    + (0.1734 - 0.000393 * T) * s(M) + 0.0021 * s(2 * M) - 0.4068 * s(N) + 0.0161 * s(2 * N) - 0.0004 * s(3 * N) + 0.0104 * s(2 * F) - 0.0051 * s(M + N) - 0.0074 * s(M - N)
    + 0.0004 * s(2 * F + M) - 0.0004 * s(2 * F - M) - 0.0006 * s(2 * F + N) + 0.001 * s(2 * F - N) + 0.0005 * s(2 * N + M) - (-0.000278 + 0.000265 * T + 0.000262 * T2);
}
const EPOCH = 2440588, dayOfMoon = (k) => floor(newMoon(k) + 0.5 + ZONE);
/** The place of the sun at midnight in Vietnam, in degrees. */
function sun(day) {
  const T = (day - 0.5 - ZONE - 2451545) / 36525, M = 357.5291 + 35999.0503 * T;
  return (((280.46645 + 36000.76983 * T + (1.9146 - 0.004817 * T) * s(M) + 0.019993 * s(2 * M) + 0.00029 * s(3 * M)) % 360) + 360) % 360;
}
/** The first day of the first month. The month with the winter solstice is month 11. */
function tetOf(year) {
  const month11 = (y) => {
    const k = floor((Date.UTC(y, 11, 31) / 86400000 + EPOCH - 2415021) / 29.530588853), late = sun(dayOfMoon(k));
    return late >= 270 && late < 300 ? k - 1 : k;
  };
  const a = month11(year - 1), long = dayOfMoon(month11(year)) - dayOfMoon(a) > 365, sign = (k) => floor(sun(dayOfMoon(k)) / 30);
  // A year with 13 months: a leap month can be before Tết.
  const n = long && [1, 2].some((i) => sign(a + i) === sign(a + i + 1)) ? 3 : 2;
  return new Date((dayOfMoon(a + n) - EPOCH) * 86400000).toISOString().slice(0, 10);
}

test('season: the days of Tết are the days of the moon in Vietnam', () => {
  // Days that everybody knows, to check the calculation.
  for (const day of ['2020-01-25', '2023-01-22', '2024-02-10', '2025-01-29', '2026-02-17']) assert.equal(tetOf(Number(day.slice(0, 4))), day);
  assert.deepEqual(S.TET_DAYS, Array.from({ length: S.TET_DAYS.length }, (_, i) => tetOf(2027 + i)));
});

test('season: the mai tree comes 15 days before Tết and stays 14 days after it', () => {
  const open = (day) => S.inSeason('tet', day);
  assert.deepEqual(['2027-01-21', '2027-01-22', '2027-02-06', '2027-02-20', '2027-02-21'].map(open), [false, true, true, true, false]);
  assert.deepEqual(['2027-01-22', '2027-02-05', '2027-02-06', '2027-02-20', '2027-02-21'].map(S.daysToTet), [15, 1, 0, -14, 339]);
  assert.equal(S.daysToTet('2051-01-01'), null);
});

test('season: the snow island is open from December until the mai tree comes', () => {
  const open = (day) => S.inSeason('snow', day);
  assert.deepEqual(['2026-11-30', '2026-12-01', '2027-01-01', '2027-01-21', '2027-01-22', '2027-02-25', '2027-07-01'].map(open), [false, true, true, true, false, false, false]);
  assert.deepEqual(['2028-01-10', '2028-01-11'].map(open), [true, false]);
  // The two seasons are never open on the same day.
  for (let n = 0; n < 366 * 24; n++) {
    const day = new Date(Date.UTC(2026, 11, 1) + n * 86400000).toISOString().slice(0, 10);
    assert.ok(!(S.inSeason('snow', day) && S.inSeason('tet', day)), day);
  }
});

test('season: a parent can keep all the seasons open', () => {
  assert.deepEqual(S.asleep('2026-12-24'), ['tet']);
  assert.deepEqual(S.asleep('2027-02-06'), ['snow']);
  assert.deepEqual(S.asleep('2027-07-01'), ['snow', 'tet']);
  assert.deepEqual(S.asleep('2027-07-01', true), []);
  assert.equal(S.inSeason('music', '2027-07-01'), true);
});
