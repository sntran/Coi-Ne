// The rules of Múa lân (js/logic/lan.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic/lan.js';
import { BOATS, PLACES, kindOf, newStreet, placeKind, put } from '../js/logic/hoa.js';
import { P, bodySize, neckOf, toPoints } from '../js/logic/body.js';
import { readJson, readText } from './helpers.js';

const WAY = [{ x: 100, y: 100, unit: 20 }, { x: 110, y: 200, unit: 25 }, { x: 100, y: 300, unit: 30 }];

test('lan: the street is full for the lion, and the things of the child stay at their places', () => {
  const empty = L.fullStreet(newStreet());
  assert.equal(Object.keys(empty.placed).length, PLACES.length);
  assert.equal(new Set(Object.values(empty.placed)).size, PLACES.length);
  for (const [id, place] of Object.entries(empty.placed)) assert.equal(placeKind(place), kindOf(id));
  const mine = put(newStreet(), BOATS[0][0], 'over-3'), full = L.fullStreet(mine);
  assert.equal(full.placed[BOATS[0][0]], 'over-3');
  assert.equal(new Set(Object.values(full.placed)).size, PLACES.length);
  assert.deepEqual(Object.keys(mine.placed), [BOATS[0][0]], 'the saved street does not change');
});

test('lan: a point on the screen has a place on the way', () => {
  assert.deepEqual(L.onWay(WAY, { x: 110, y: 200 }), { t: 0.5, side: 0 });
  assert.equal(L.onWay(WAY, { x: 100, y: 20 }).t, 0);
  assert.equal(L.onWay(WAY, { x: 100, y: 900 }).t, 1);
  assert.equal(L.onWay(WAY, { x: 900, y: 200 }).side, L.SIDE);
  assert.ok(Math.abs(L.onWay(WAY, { x: 105, y: 150 }).t - 0.25) < 1e-9);
});

test('lan: the lion goes to the hand, and it stops at the gate with the luck', () => {
  let lion = { ...L.START };
  for (let i = 0; i < 300; i++) lion = L.walkTo(lion, L.stopAt(lion, { t: 1, side: 0.5 }, { t: 0.6, side: -0.9 }), 1 / 30);
  assert.ok(Math.abs(lion.t - 0.6) < 1e-6 && Math.abs(lion.side + 0.9) < 1e-6, 'it waits under the gate');
  assert.equal(lion.goes, 0);
  for (let i = 0; i < 300; i++) lion = L.walkTo(lion, L.stopAt(lion, { t: 1, side: 0.5 }, null), 1 / 30);
  assert.ok(Math.abs(lion.t - 1) < 1e-6 && Math.abs(lion.side - 0.5) < 1e-6);
  // It can go back past a gate, but not behind the far gate.
  for (let i = 0; i < 600; i++) lion = L.walkTo(lion, L.stopAt(lion, { t: 0, side: 0 }, { t: 0.6, side: 0 }), 1 / 30);
  assert.ok(Math.abs(lion.t - L.START.t) < 1e-6);
  const still = L.walkTo({ t: 0.5, side: 0, goes: 1 }, null, 0.1);
  assert.ok(still.t === 0.5 && still.goes < 1);
});

test('lan: one more friend walks behind the lion with each luck', () => {
  assert.deepEqual([0, 1, 2, 3].map((n) => L.paradeOf(n, 0).length), [1, 2, 3, 4]);
  assert.deepEqual(L.paradeOf(0, 1), [...L.PARADE]);
  assert.equal(L.PARADE.length, L.LUCK.length + 1);
  for (const [, place, side] of L.LUCK) assert.ok(PLACES.includes(place) && Math.abs(side) <= L.SIDE);
  // The next luck is always at the other side.
  L.LUCK.slice(1).forEach(([, , side], i) => assert.ok(side * L.LUCK[i][2] < 0));
});

test('lan: the arms in front of the chest are a wish, and the hands over the head lift the lion', () => {
  const data = readJson('tests/data/poses.json'), one = toPoints(data.one.poses[0].map(([x, y, visibility]) => ({ x, y, visibility })), data.one.w, data.one.h);
  // Both hands at a place: right and down, in body sizes from the neck.
  const withHands = (left, right) => {
    const pose = one.map((q) => ({ ...q })), neck = neckOf(one), size = bodySize(one);
    for (const [[dx, dy], ids] of [[left, [P.leftWrist, P.leftPinky, P.leftIndex]], [right, [P.rightWrist, P.rightPinky, P.rightIndex]]]) for (const i of ids) pose[i] = { x: neck.x + dx * size, y: neck.y + dy * size, v: 0.9 };
    return pose;
  };
  const crossed = withHands([-0.3, 0.5], [0.3, 0.5]), together = withHands([0.05, 0.4], [-0.05, 0.4]), high = withHands([0.4, -1], [-0.4, -1]), wide = withHands([1, 0.3], [-1, 0.3]), down = withHands([0.5, 1.5], [-0.5, 1.5]), oneUp = withHands([0.4, -1], [-0.5, 1.4]);
  assert.deepEqual([crossed, together, high, wide, down, oneUp].map(L.wishes), [true, true, false, false, false, false]);
  assert.deepEqual([crossed, together, high, wide, down, oneUp].map(L.lifts), [false, false, true, false, false, false]);
  // The child does it for a short time first.
  let time = 0, frames = 0;
  while (time < L.HOLD_S) { time = L.holdFor(time, true, 1 / 30); frames++; }
  assert.ok(frames >= 13 && frames <= 15);
  assert.equal(L.holdFor(0.02, false, 0.1), 0);
});

test('lan: one envelope for each day, and the wishes are all different', () => {
  let data = L.normalizeLan(null);
  const days = ['2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09'];
  assert.deepEqual(days.map((d) => L.lionCalls(data, d)), [true, true, true, false], 'the village calls on the first three days');
  assert.ok(!L.lionCalls(data, '2027-02-05'));
  data = L.takeEnvelope(data, days[0]);
  assert.ok(!L.hasEnvelope(data, days[0]) && L.hasEnvelope(data, days[1]) && !L.lionCalls(data, days[0]));
  assert.equal(L.takeEnvelope(data, days[0]), data);
  data = L.addDance(L.addDance(data, days[0]), days[1]);
  assert.deepEqual(data, { 2027: { days: [days[0]], danced: 2 } });
  assert.deepEqual(L.normalizeLan(JSON.parse(JSON.stringify(data))), data);
  const wishes = Array.from({ length: L.WISHES }, (_, n) => L.wishOf(`2027-02-${String(6 + n).padStart(2, '0')}`));
  assert.deepEqual([...wishes].sort(), Array.from({ length: L.WISHES }, (_, n) => n + 1));
  // A trip with the calendar has its own envelopes.
  const trip = L.takeEnvelope(data, days[1], true);
  assert.ok(!L.hasEnvelope(trip, days[1], true) && L.hasEnvelope(trip, days[1]));
});

test('lan: bad saved data', () => {
  for (const raw of [null, 5, 'x', [], { 2027: null }, { 2027: { days: 'x', danced: -4 } }, { other: {} }]) { const d = L.normalizeLan(raw); assert.ok(L.hasEnvelope(d, '2027-02-06')); assert.equal(L.lanOf(d, '2027-02-06').danced, 0); }
});

test('lan: the drum has a beat', () => {
  assert.equal(L.BEAT.length, 16);
  assert.ok(/^[DkC.]+$/.test(L.BEAT));
  assert.equal(L.beatAt(-1), L.BEAT.at(-1));
  assert.equal(L.beatAt(16), 'D');
});

test('lan: the calendar has a picture for each game of its round buttons', () => {
  const text = readText('js/core/calendar.js'), ids = text.match(/IN_BUBBLES = \[(.*?)\]/)[1].match(/\w+/g), pictures = text.match(/const PICTURE = \{(.*?)\};/)[1];
  for (const id of ids) assert.ok(new RegExp(`\\b${id}: `).test(pictures), id);
});
