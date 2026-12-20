// Tests for the finding games: Tìm điểm khác (spot) and Tìm đồ (seek).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../js/logic/random.js';
import { readJson } from './helpers.js';
import * as spot from '../js/logic/spot.js';

const images = readJson('data/images.json');

test('spot: each picture is in the list of pictures', () => {
  for (const id of spot.PICTURES) assert.ok(images[id], id);
});

test('spot: the two scenes differ only at the differences', () => {
  for (const level of [1, 2, 3]) {
    for (let seed = 1; seed <= 60; seed++) {
      const r = spot.makeRound(level, seeded(seed));
      const L = spot.LEVELS[level];
      assert.equal(r.left.length, L.count);
      assert.equal(r.diffs.length, L.diffs);
      assert.ok(spot.sameExcept(r), `level ${level} seed ${seed}`);
      for (const d of r.diffs) assert.ok(L.kinds.includes(d.kind), d.kind);
    }
  }
});

test('spot: no two pictures touch, also when a picture grows', () => {
  for (const level of [1, 2, 3]) {
    for (let seed = 1; seed <= 60; seed++) {
      const r = spot.makeRound(level, seeded(seed));
      const room = (p) => (p.size * spot.GROW) / 2;
      for (const p of r.right) {
        assert.ok(p.x - room(p) >= -0.01 && p.x + room(p) <= spot.WIDTH + 0.01, 'inside the scene');
        assert.ok(p.y - room(p) >= -0.01 && p.y + room(p) <= spot.HEIGHT + 0.01, 'inside the scene');
      }
      for (let i = 0; i < r.right.length; i++) {
        for (let j = i + 1; j < r.right.length; j++) {
          const a = r.right[i];
          const b = r.right[j];
          const apart = Math.abs(a.x - b.x) >= room(a) + room(b) - 0.01 || Math.abs(a.y - b.y) >= room(a) + room(b) - 0.01;
          assert.ok(apart, `level ${level} seed ${seed}: ${a.pic} and ${b.pic}`);
        }
      }
    }
  }
});

test('spot: a round picture does not turn upside down', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const r = spot.makeRound(3, seeded(seed));
    for (const d of r.diffs) if (d.kind === 'turn') assert.ok(!['ball', 'watermelon', 'gift', 'cake', 'balloon'].includes(d.from));
  }
});

test('spot: a tap finds a difference once', () => {
  const r = spot.makeRound(2, seeded(7));
  const d = r.diffs[0];
  assert.equal(spot.diffAt(r, [], d.x, d.y), 0);
  assert.equal(spot.diffAt(r, [0], d.x, d.y), -1);
  // A tap far from all the differences finds nothing.
  const far = r.left.find((p) => r.diffs.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > q.r));
  if (far) assert.equal(spot.diffAt(r, [], far.x, far.y), -1);
});
