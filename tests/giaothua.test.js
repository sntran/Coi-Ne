// The rules of Đêm giao thừa (js/logic/giaothua.js).

import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/logic/giaothua.js';

test('giao thừa: first the fire, then the cakes, then the family counts, and then the fireworks', () => {
  let night = N.newNight();
  assert.equal(N.hangCake(night), night, 'the cakes are not ready');
  const seen = [N.phaseOf(night)];
  for (let k = 0; k < N.LOGS; k++) night = N.addLog(night);
  seen.push(N.phaseOf(night));
  assert.equal(N.addLog(night), night, 'the fire is large');
  for (let k = 0; k < N.CAKES; k++) night = N.hangCake(night);
  assert.equal(N.hangCake(night), night, 'the pot is empty');
  seen.push(N.phaseOf(night), N.phaseOf(night, true));
  assert.deepEqual(seen, [...N.PHASES]);
  night = N.addFire(night);
  assert.deepEqual(N.cookAgain(night), { logs: 0, cakes: 0, fires: 1 });
});

test('giao thừa: each firework is a set of points around its middle', () => {
  for (const [id, { n, at, fall, stay }] of Object.entries(N.SHAPES)) {
    const list = at(n);
    assert.equal(list.length, n, id);
    for (const [x, y, c] of list) assert.ok(Math.abs(x) <= 1.08 && Math.abs(y) <= 1.08 && [0, 1, 2].includes(c), `${id}: ${x} ${y} ${c}`);
    const width = Math.max(...list.map((p) => p[0])) - Math.min(...list.map((p) => p[0])), high = Math.max(...list.map((p) => p[1])) - Math.min(...list.map((p) => p[1]));
    assert.ok(width > 1.4 && high > 0.75, `${id}: ${width} x ${high}`);
    // The left half and the right half have nearly the same weight.
    assert.ok(Math.abs(list.reduce((s, p) => s + p[0], 0) / n) < 0.3, id);
    assert.ok(fall > 0 && stay > 0, id);
  }
});

test('giao thừa: each shape comes once before a shape comes again, and the neighbors have different colors', () => {
  const first = Array.from({ length: 8 }, (_, n) => N.fireOf(n).shape);
  assert.equal(new Set(first).size, 8);
  assert.ok(!first.includes('goat'), 'the animal of the year is for the finale');
  for (let n = 0; n < 60; n++) { assert.ok(N.SHAPES[N.fireOf(n).shape]); assert.notDeepEqual(N.fireOf(n).colors, N.fireOf(n + 1).colors, String(n)); }
  // A star is blue or green, and the first mai flower is gold.
  for (let n = 0; n < 60; n++) if (N.fireOf(n).shape === 'star') assert.ok(['blue', 'green'].includes(N.fireOf(n).colors[0]), String(n));
  for (const f of N.finale(2027)) if (f.shape === 'star') assert.ok(['blue', 'green'].includes(f.colors[0]));
  assert.equal(N.fireOf(first.indexOf('mai')).colors[0], 'gold');
  assert.equal(N.finale(2027).at(-1).colors[0], 'gold');
  assert.deepEqual([2027, 2028, 2039].map(N.finaleOf), ['goat', 'mai', 'goat']);
  const show = N.finale(2027);
  assert.equal(show.at(-1).shape, 'goat');
  for (const f of show) assert.ok(f.x > 0 && f.x < 1 && f.y > 0 && f.y < 0.6 && N.SHAPES[f.shape]);
});

test('giao thừa: a hand that goes up throws, and a hand that stays up throws again after some time', () => {
  const run = (heights, s = 0.05) => { let state = null, fires = 0; for (const y of heights) { state = N.throwUp(state, y, s); fires += state.fires; } return fires; };
  assert.equal(run([0.9, 0.8, 0.6, 0.4, 0.3, 0.3]), 1);
  // A hand that goes up and down two times. Between them is less time than for a hand that stays up.
  assert.equal(run([0.9, 0.4, 0.4, 0.8, 0.8, 0.8, 0.4]), 2);
  // A small movement at the line throws only one time.
  assert.equal(run([0.9, 0.49, 0.51, 0.49, 0.51, 0.49, 0.51]), 1);
  // A hand stays up for 5 seconds.
  const up = run(Array(100).fill(0.3));
  assert.ok(up >= 4 && up <= 5, String(up));
  assert.equal(run(Array(100).fill(0.8)), 0);
});

test('giao thừa: the saved evenings', () => {
  assert.deepEqual(N.normalizeNights(null), {});
  assert.deepEqual(N.normalizeNights([]), {});
  assert.deepEqual(N.normalizeNights({ 2027: { logs: 9, cakes: 'x', fires: 3 }, 2028: { logs: 1, cakes: 4 }, bad: {}, trip: { logs: 3, cakes: 4, fires: 1, day: 'x' } }), { 2027: { logs: 3, cakes: 0, fires: 3 }, 2028: { logs: 1, cakes: 0, fires: 0 } });
  // An evening of a trip does not change the evening of the year.
  const day = '2027-02-05', done = { logs: 3, cakes: 4, fires: 20 };
  let data = N.keepNight({}, day, done, true);
  assert.deepEqual(N.nightOf(data, day, true), done);
  assert.deepEqual(N.nightOf(data, day), N.newNight());
  assert.deepEqual(N.nightOf(data, '2028-01-25', true), N.newNight());
  data = N.keepNight(data, day, done);
  assert.deepEqual(N.nightOf(N.normalizeNights(JSON.parse(JSON.stringify(data))), day), done);
  assert.equal(N.nightCalls({}, day), true);
  assert.equal(N.nightCalls(data, day), false);
});
