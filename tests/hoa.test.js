import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as H from '../js/logic/hoa.js';
import { daysToTet } from '../js/logic/season.js';

/** Put all the things of the boats at their first free places. */
function build(boats) {
  let s = H.newStreet();
  for (let n = 0; n < boats; n++) for (const id of H.cargo(s, 0)) s = H.put(s, id, H.freeFor(s, id)[0]);
  return s;
}

test('hoa: the boats bring each thing one time, and each thing has a place', () => {
  assert.deepEqual([...H.BOATS.flat()].sort(), [...H.THINGS].sort());
  assert.equal(H.PLACES.length, H.THINGS.length);
  const s = build(9);
  assert.equal(Object.keys(s.placed).length, H.THINGS.length);
  assert.equal(new Set(Object.values(s.placed)).size, H.THINGS.length);
  assert.ok(H.isFull(s));
});

test('hoa: one boat comes on each day, and the boats of the days without a game wait', () => {
  assert.equal(H.boatsUntil(15), 0);
  assert.equal(H.boatsUntil(14), 1);
  assert.equal(H.boatsUntil(6), 9);
  assert.equal(H.boatsUntil(-10), 9);
  let s = H.newStreet();
  assert.deepEqual(H.cargo(s, 14), ['cong', 'vantho']);
  s = H.put(s, 'cong', 'over-0');
  assert.deepEqual(H.cargo(s, 14), ['vantho']);
  s = H.put(s, 'vantho', 'small-3');
  assert.equal(H.phase(s, 14), 'rest');
  assert.equal(H.phase(s, 13), 'boat');
  assert.deepEqual(H.cargo(s, 0), ['dua', 'cuc']);
  // On a trip with the calendar, no boat has to wait for the next day.
  assert.equal(H.phase(s, 14, true), 'boat');
});

test('hoa: a thing goes only to a free place of its kind', () => {
  const s = H.newStreet();
  assert.equal(H.put(s, 'cong', 'small-0'), s);
  assert.equal(H.put(s, 'mai', 'large-0'), s, 'the third boat is not here yet');
  const one = H.put(s, 'vantho', 'small-0');
  assert.equal(H.put(one, 'vantho', 'small-1'), one);
  assert.equal(H.thingAt(one, 'small-0'), 'vantho');
});

test('hoa: the child can move a thing, and two things change their places', () => {
  let s = build(2);
  const [a, b] = [s.placed.vantho, s.placed.cuc];
  s = H.move(s, 'vantho', b);
  assert.equal(s.placed.vantho, b);
  assert.equal(s.placed.cuc, a);
  s = H.move(s, 'cuc', 'small-7');
  assert.equal(s.placed.cuc, 'small-7');
  assert.equal(H.move(s, 'cuc', 'over-3'), s);
});

test('hoa: the ribbon comes when the street is full, and then the village visits', () => {
  assert.equal(H.cut(build(8)).opened, false);
  let s = build(9);
  assert.equal(H.phase(s, 0), 'ribbon');
  s = H.cut(s);
  assert.equal(H.phase(s, 0), 'open');
  assert.deepEqual(H.guestsOf(s), [...H.VISITORS]);
  assert.deepEqual(H.guestsOf(build(2)), H.VISITORS.slice(0, 2));
});

test('hoa: the animal of the year', () => {
  assert.equal(H.pictureOf('giap', 2027), 'goat');
  assert.equal(H.pictureOf('giap', 2039), 'goat');
  assert.equal(H.pictureOf('giap', 2028), 'banh');
  assert.equal(H.pictureOf('mai', 2028), 'mai');
});

test('hoa: the nearest place takes the thing', () => {
  const points = { 'small-0': { x: 0, y: 0, unit: 50 }, 'small-1': { x: 100, y: 0, unit: 50 }, 'large-0': { x: 90, y: 0, unit: 50 } };
  assert.deepEqual(H.nearPlace(points, 'cuc', { x: 90, y: 0 }), { place: 'small-1', far: 0.2 });
  assert.equal(H.nearPlace(points, 'cuc', { x: 90, y: 0 }, (p) => p === 'small-0').place, 'small-0');
  assert.equal(H.nearPlace(points, 'cong', { x: 90, y: 0 }), null);
});

test('hoa: each year has its street, and a trip with the calendar has a second street', () => {
  const today = '2027-01-25', data = H.keepStreet({}, today, build(1));
  assert.equal(H.streetOf(data, today).boats, 1);
  assert.equal(H.streetOf(data, today, true).boats, 0);
  const more = H.keepStreet(data, '2027-01-23', build(3), true);
  assert.equal(H.streetOf(more, '2027-02-06', true).boats, 3);
  assert.equal(H.streetOf(more, '2028-01-20', true).boats, 0);
  assert.equal(H.streetOf(more, today).boats, 1);
  assert.deepEqual(H.normalizeHoa(JSON.parse(JSON.stringify(more))), more);
  assert.ok(H.streetCalls(data, today, daysToTet(today)));
  assert.ok(!H.streetCalls(data, '2027-01-23', 14));
  assert.ok(!H.streetCalls({}, '2027-01-22', 15));
});

test('hoa: bad saved data gives a good street', () => {
  for (const raw of [null, 3, [], 'x']) assert.deepEqual(H.normalizeHoa(raw), {});
  const s = H.normalizeHoa({ 2027: { boats: 2, placed: { cong: 'small-1', vantho: 'small-1', cuc: 'small-1', nonla: 'over-2' }, opened: true } })['2027'];
  assert.equal(s.opened, false);
  assert.equal(s.placed.vantho, 'small-1');
  assert.equal(s.placed.cong, 'over-0');
  assert.ok(s.placed.cuc && s.placed.cuc !== 'small-1');
  assert.ok(!('nonla' in s.placed));
  assert.equal(H.normalizeHoa({ 2027: { boats: 99, placed: {} } })['2027'].boats, 9);
});

test('hoa: the pictures have a point for each place, and a way for the visitors', (t) => {
  const { hoa } = JSON.parse(fs.readFileSync(new URL('../data/world.json', import.meta.url), 'utf8'));
  if (!hoa) { t.skip('no pictures yet'); return; }
  for (const layout of ['tall', 'wide']) {
    for (const kind of Object.keys(H.KINDS)) assert.equal(hoa.street[layout][kind].length, H.KINDS[kind].length);
    assert.ok(hoa.street[layout].way.length > 5);
    assert.equal(hoa.street[layout].dock.length, 3);
  }
});
