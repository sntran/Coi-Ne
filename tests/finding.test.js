// Tests for the finding games: Tìm điểm khác (spot) and Tìm đồ (seek).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../js/logic/random.js';
import { readJson } from './helpers.js';
import * as spot from '../js/logic/spot.js';
import * as seek from '../js/logic/seek.js';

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

test('spot: each picture stands on the board of its shelf, also when a picture grows', () => {
  for (const level of [1, 2, 3]) {
    const r = spot.makeRound(level, seeded(level));
    assert.equal(r.rows, spot.LEVELS[level].rows);
    for (const p of [...r.left, ...r.right]) {
      for (const grow of [false, true]) {
        const { size, y } = spot.standAt({ ...p, grow });
        const board = (y + size / 2 + spot.BOARD) / (spot.HEIGHT / r.rows);
        assert.ok(Math.abs(board - Math.round(board)) < 0.01, `level ${level}: a picture hangs in the air`);
      }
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

test('spot: a picture that is mostly white, gray, or black does not only change its color', () => {
  for (const id of spot.PALE) assert.ok(spot.PICTURES.includes(id), id);
  for (let i = 0; i < 300; i++) {
    const { right, diffs } = spot.makeRound(3, seeded(i));
    for (const d of diffs) assert.equal(right[d.id].hue !== 0, d.kind === 'color');
    for (const p of right) assert.ok(!p.hue || !spot.PALE.has(p.pic), p.pic);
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

test('seek: each picture is in the list of pictures', () => {
  for (const id of seek.POOL) assert.ok(images[id], id);
  assert.equal(new Set(seek.POOL).size, seek.POOL.length);
});

test('seek: each picture to find shows its middle, and a tap there finds it', () => {
  for (const level of [1, 2, 3, 4]) {
    for (const tall of [false, true]) {
      for (let seed = 1; seed <= 40; seed++) {
        const r = seek.makeRound(level, seeded(seed), tall);
        assert.equal(r.targets.length, seek.LEVELS[level].find);
        assert.equal(r.items.length, seek.LEVELS[level].count + (level === 4 ? 1 : 0));
        assert.equal(new Set(r.items.map((it) => it.pic)).size, r.items.length, 'each picture one time');
        for (const it of r.items) {
          assert.ok(it.x - it.size / 2 >= -0.1 && it.x + it.size / 2 <= r.w + 0.1, 'inside');
          assert.ok(it.y - it.size / 2 >= -0.1 && it.y + it.size / 2 <= r.h + 0.1, 'inside');
        }
        for (const i of r.targets) {
          assert.ok(seek.isOpen(r.items, i));
          assert.equal(seek.itemAt(r, r.items[i].x, r.items[i].y), i);
        }
      }
    }
  }
});

test('seek: at level 1 no pictures touch; at level 4 Sỏi hides a little', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const r = seek.makeRound(1, seeded(seed));
    for (let i = 0; i < r.items.length; i++) assert.ok(!seek.isCovered(r.items, i));
    const r4 = seek.makeRound(4, seeded(seed));
    const soi = r4.targets[0];
    assert.equal(r4.items[soi].pic, seek.SOI);
    assert.ok(seek.isCovered(r4.items, soi));
  }
});
