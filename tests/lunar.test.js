// Tests for the Vietnamese lunar calendar (js/logic/lunar.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lunarOf, animalOf } from '../js/logic/lunar.js';
import { TET_DAYS, addDays } from '../js/logic/season.js';

const say = (day) => { const l = lunarOf(day); return `${l.day}/${l.month}${l.leap ? '*' : ''}/${l.year}`; };

test('lunar: days that everybody knows', () => {
  const days = {
    '2020-01-25': '1/1/2020', '2023-01-22': '1/1/2023', '2024-02-10': '1/1/2024', '2025-01-29': '1/1/2025', '2026-02-17': '1/1/2026', '2027-02-06': '1/1/2027',
    // Trung Thu (15 of month 8), and the day of the Hùng kings (10 of month 3).
    '2023-09-29': '15/8/2023', '2024-09-17': '15/8/2024', '2025-10-06': '15/8/2025', '2024-04-18': '10/3/2024', '2025-04-07': '10/3/2025',
    // Ông Táo goes to the sky, and the last evening of the year.
    '2025-01-22': '23/12/2024', '2027-01-30': '23/12/2026', '2027-02-05': '29/12/2026', '2026-02-10': '23/12/2025', '2025-01-28': '29/12/2024',
    // The leap months: month 2 in 2023, and month 6 in 2025.
    '2023-03-22': '1/2*/2023', '2023-04-20': '1/3/2023', '2025-07-25': '1/6*/2025', '2025-08-23': '1/7/2025',
  };
  assert.deepEqual(Object.fromEntries(Object.keys(days).map((d) => [d, say(d)])), days);
});

test('lunar: Tết has the same days as the table of the seasons', () => {
  for (const day of TET_DAYS) {
    assert.equal(say(day), `1/1/${day.slice(0, 4)}`);
    const last = lunarOf(addDays(day, -1));
    assert.equal(last.month, 12, day);
    assert.ok(last.day === 29 || last.day === 30, day);
    assert.equal(last.year, Number(day.slice(0, 4)) - 1);
  }
});

test('lunar: each day comes after the day before, for 30 years', () => {
  let before = lunarOf('2020-01-01');
  for (let day = '2020-01-02'; day < '2050-01-01'; day = addDays(day, 1)) {
    const now = lunarOf(day);
    if (now.day === 1) {
      assert.ok(before.day === 29 || before.day === 30, day);
      assert.ok(now.leap ? now.month === before.month : now.month === (before.month % 12) + 1, `${day}: ${before.month} -> ${now.month}`);
      assert.equal(now.year, before.year + (now.month === 1 && !now.leap ? 1 : 0), day);
    } else assert.deepEqual({ ...now, day: now.day - 1 }, before, day);
    before = now;
  }
});

test('lunar: 2026 is a year of the horse, and 2027 is a year of the goat', () => {
  assert.deepEqual([2019, 2020, 2026, 2027, 2028].map(animalOf), ['pig', 'rat', 'horse', 'goat', 'monkey']);
});
