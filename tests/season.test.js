// Tests for the seasons of the big games (js/logic/season.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/logic/season.js';

test('season: each game of a season can call, and the mai tree calls before the last evening from the first day of Tết', () => {
  for (const day of ['2026-12-10', '2027-01-30', '2027-02-05', '2027-02-06', '2027-02-07', '2027-07-01']) assert.deepEqual([...S.callOrder(day)].sort(), [...S.SEASON_GAMES].sort(), day);
  const first = (day) => { const list = S.callOrder(day); return list.indexOf('tet') < list.indexOf('giaothua') ? 'tet' : 'giaothua'; };
  assert.equal(first('2027-02-05'), 'giaothua');
  assert.equal(first('2027-02-06'), 'tet');
  assert.equal(first('2027-02-07'), 'tet');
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

test('season: one of the two games sleeps, or both', () => {
  assert.deepEqual(S.asleep('2026-12-24'), ['tet', 'hoa', 'tao', 'giaothua', 'lan']);
  assert.deepEqual(S.asleep('2027-01-22'), ['snow', 'hoa', 'tao', 'giaothua', 'lan']);
  assert.deepEqual(S.asleep('2027-01-23'), ['snow', 'tao', 'giaothua', 'lan']);
  assert.deepEqual(S.asleep('2027-01-30'), ['snow', 'giaothua', 'lan']);
  assert.deepEqual(S.asleep('2027-02-05'), ['snow', 'lan']);
  for (const day of ['2027-02-06', '2027-02-08']) assert.deepEqual(S.asleep(day), ['snow', 'tao']);
  assert.deepEqual(S.asleep('2027-02-09'), ['snow', 'tao', 'giaothua']);
  assert.deepEqual(S.asleep('2027-07-01'), [...S.SEASON_GAMES]);
});

test('season: the special days come one after the other, and each game is open on its day', () => {
  const days = [];
  for (let at = '2026-12-24'; days.length < 14;) { const next = S.nextSpecial(at); days.push([next.day, next.id]); at = next.day; }
  assert.deepEqual(days, [
    ['2027-01-22', 'mai'], ['2027-01-23', 'hoa'], ['2027-01-30', 'tao'], ['2027-02-05', 'giaothua'], ['2027-02-06', 'tet'], ['2027-09-15', 'trungthu'], ['2027-12-01', 'snow'],
    ['2028-01-11', 'mai'], ['2028-01-12', 'hoa'], ['2028-01-19', 'tao'], ['2028-01-25', 'giaothua'], ['2028-01-26', 'tet'], ['2028-10-03', 'trungthu'], ['2028-12-01', 'snow'],
  ]);
  for (const [day] of days) { const { game } = S.specialOn(day); if (S.SEASON_GAMES.includes(game)) assert.ok(S.inSeason(game, day), day); }
  assert.deepEqual(S.nextSpecial('2027-01-22', -1), { day: '2026-12-01', id: 'snow', game: 'snow' });
  assert.equal(S.specialOn('2027-01-24'), null);
});

test('season: the pages of the calendar run to a day', () => {
  for (const [from, to] of [['2026-12-24', '2026-12-25'], ['2026-12-24', '2027-01-22'], ['2027-01-22', '2026-12-01'], ['2027-02-20', '2027-09-15'], ['2026-12-24', '2027-12-25']]) {
    const run = S.runTo(from, to), ms = run.reduce((n, p) => n + p.ms, 0), back = to < from;
    assert.equal(run.at(-1).day, to);
    assert.ok(ms < 5000, `${from} ${to}: ${ms} ms`);
    // The days go only in one direction, and the last pages turn one by one.
    run.forEach((p, i) => { const last = i ? run[i - 1].day : from; assert.ok(back ? p.day < last : p.day > last); if (i >= run.length - 3) assert.equal(Math.abs(S.daysBetween(last, p.day)), 1); });
  }
  assert.deepEqual(S.runTo('2027-01-22', '2027-01-22'), []);
  assert.equal(S.onPages('2027-01-22', '2026-12-24'), '2027-01-22');
  assert.equal(S.onPages('2030-01-22', '2026-12-24'), S.addDays('2026-12-24', S.PAGES));
  assert.equal(S.onPages('2020-01-22', '2026-12-24'), S.addDays('2026-12-24', -S.PAGES));
  assert.deepEqual(['2026-12-24', '2027-02-06', '2027-02-07'].map(S.weekday), [4, 6, 0]);
  assert.equal(S.addDays('2027-02-28', 1), '2027-03-01');
});
