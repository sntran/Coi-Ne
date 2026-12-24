// Tests for the rules of Ông Táo về trời (js/logic/tao.js).

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../tools/site.js';
import * as T from '../js/logic/tao.js';
import { inSeason, addDays } from '../js/logic/season.js';
import { ALL_GAMES } from '../js/core/game-icons.js';
import { seeded } from '../js/logic/random.js';
import { readText } from './helpers.js';

const NOTHING = { stars: () => 0, repairs: [], things: 2, leaves: 0, snow: false };
const ALL = { stars: () => 3, repairs: ['roof', 'garden', 'bridge'], things: 6, leaves: 48, snow: true };

test('tao: the gods tell only things that are true', () => {
  const first = T.deedsFor(NOTHING, [], seeded(1));
  assert.equal(first.length, T.LANTERNS);
  assert.deepEqual([...first].sort(), ['brave', 'carp', 'lantern', 'soi', 'village']);
  const one = T.deedsFor({ ...NOTHING, stars: (g) => (g === 'market' ? 1 : 0), repairs: ['roof'] }, [], seeded(2));
  assert.deepEqual(one.slice(0, 2).sort(), ['market', 'roof']);
  assert.equal(new Set(one).size, T.LANTERNS);
});

test('tao: each flight tells new things until all of them are told', () => {
  let data = {};
  const seen = new Set(), day = '2027-01-30';
  for (let n = 0; n < 4; n++) {
    const deeds = T.deedsFor(ALL, T.flightsOf(data, day).told, seeded(n + 3));
    for (const id of deeds) { assert.ok(!seen.has(id), `${id} again in flight ${n + 1}`); seen.add(id); }
    data = T.arrived(data, day, false, deeds);
  }
  assert.equal(seen.size, 4 * T.LANTERNS);
  data = T.arrived(data, day, false, T.deedsFor(ALL, T.flightsOf(data, day).told, seeded(9)));
  assert.deepEqual(T.flightsOf(data, day), { flights: 5, told: [] }, 'all is told, and it starts again');
});

test('tao: the good things use games and pictures that exist', () => {
  const source = readText('js/logic/tao.js');
  for (const [, list] of source.matchAll(/any\(([^)]*)\)/g)) for (const [, game] of list.matchAll(/'(\w+)'/g)) assert.ok(ALL_GAMES.includes(game), game);
  for (const id of T.DEED_IDS) assert.ok(existsSync(join(ROOT, `pictures/world/${T.deedPicture(id)}.webp`)), T.deedPicture(id));
});

test('tao: the gods wait at the river from the 23rd day of the last lunar month until Tết', () => {
  assert.ok(!inSeason('tao', '2027-01-29'));
  for (let n = 0; n < 7; n++) assert.ok(inSeason('tao', addDays('2027-01-30', n)), `day ${n}`);
  assert.ok(!inSeason('tao', '2027-02-06'), 'Tết: the gods are at home again');
  assert.ok(T.taoCalls({}, '2027-01-30'));
  assert.ok(!T.taoCalls({}, '2027-01-20'));
  const data = T.arrived({}, '2027-01-30', false, ['soi']);
  assert.ok(!T.taoCalls(data, '2027-01-31'), 'one flight is enough, but the child can fly again');
  assert.ok(T.taoCalls(data, '2028-01-19'), 'a new year');
});

test('tao: a trip with the calendar has its own flights', () => {
  const data = T.arrived({}, '2027-01-30', true, ['soi']);
  assert.deepEqual(Object.keys(data), ['trip']);
  assert.ok(T.taoCalls(data, '2027-01-30'), 'the real year waits');
  assert.ok(!T.taoCalls(data, '2027-02-01', true));
  assert.deepEqual(T.normalizeTao(JSON.parse(JSON.stringify(data))), data);
  assert.deepEqual(T.normalizeTao({ 2027: { flights: -4, told: ['soi', 'x', 'soi'] }, a: 1, trip: { day: 'x' } }), { 2027: { flights: 0, told: ['soi'] } });
  assert.deepEqual(T.normalizeTao([]), {});
});

test('tao: the lanterns are in the sky, and the child must move', () => {
  const rand = seeded(5);
  let last = null;
  for (let n = 0; n < 200; n++) {
    const x = T.lanternAt(last, rand);
    assert.ok(x >= 0.08 && x <= 0.92);
    if (last !== null) assert.ok(Math.abs(x - last) > 0.2 && Math.abs(x - last) < 0.6, `${last} to ${x}`);
    last = x;
  }
  for (let wave = 0; wave < T.WAVES; wave++) {
    const way = T.starWay(wave);
    assert.equal(way.length, T.WAVE_STARS);
    for (const p of way) assert.ok(p.x > 0.08 && p.x < 0.92 && p.y >= 0 && p.y <= 1);
  }
});

test('tao: the sky gets darker on the whole way', () => {
  const list = [T.wayUp('river'), ...[0, 1, 2, 3, 4, 5].map((n) => T.wayUp('sky', n)), T.wayUp('gate'), ...[0, 1, 2, 3].map((n) => T.wayUp('stars', n)), T.wayUp('palace')];
  for (let i = 1; i < list.length; i++) assert.ok(list[i] > list[i - 1], `step ${i}`);
  assert.equal(list.at(-1), 1);
});

test('tao: a carp turns to its way, and the pictures of the right side also serve for the left side', () => {
  let turn = 0;
  for (let i = 0; i < 60; i++) turn = T.turnTo(turn, -300, 200, 1 / 60);
  assert.ok(turn < -0.95 && turn >= -1);
  assert.deepEqual(T.faceOf(turn), { k: 3, left: true });
  assert.deepEqual(T.faceOf(0.02), { k: 0, left: false });
});

test('tao: the body of a dragon follows its head and keeps its length', () => {
  let chain = Array.from({ length: 20 }, (_, i) => ({ x: 100, y: 100 + i * 10 }));
  for (let i = 0; i < 120; i++) chain = T.pullChain(chain, { x: 100 + i * 3, y: 100 }, 10, 1);
  for (let i = 1; i < chain.length; i++) assert.ok(Math.abs(Math.hypot(chain[i].x - chain[i - 1].x, chain[i].y - chain[i - 1].y) - 10) < 1e-6);
  assert.ok(chain[19].x < chain[0].x - 80, 'the tail is behind');
  assert.ok(chain[19].y > chain[0].y, 'the tail is lower');
  const same = T.pullChain([{ x: 5, y: 5 }, { x: 5, y: 5 }], { x: 5, y: 5 }, 10);
  assert.deepEqual(same[1], { x: 5, y: 15 });
  assert.deepEqual(T.rollOf(1), { roll: 0, flip: false });
  assert.deepEqual(T.rollOf(-1), { roll: 0, flip: true });
  assert.equal(T.rollOf(0).roll, 1);
});

test('tao: the other carps go where the first carp was', () => {
  const trail = [{ x: 1, y: 1, at: 0 }, { x: 2, y: 1, at: 100 }, { x: 3, y: 1, at: 200 }];
  assert.equal(T.placeAgo(trail, 150).x, 2);
  assert.equal(T.placeAgo(trail, -50).x, 1);
  assert.equal(T.placeAgo([], 5), null);
});
