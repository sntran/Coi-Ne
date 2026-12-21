// Tests for the rules of the body games: "Đầu, vai, đầu gối" and "Bắt bong bóng".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../js/logic/random.js';
import { MAX_LEVELS, STEPS } from '../js/logic/progress.js';
import { PARTS, LEG_PARTS } from '../js/logic/body.js';
import * as bp from '../js/logic/bodyparts.js';
import * as bb from '../js/logic/bubbles.js';

test('the levels and steps of the body games match the progress', () => {
  assert.equal(bp.BODY_STEPS.length, MAX_LEVELS.body);
  assert.deepEqual(STEPS.body, bp.BODY_STEPS);
  assert.equal(bb.BUBBLE_STEPS.length, MAX_LEVELS.bubbles);
  assert.deepEqual(STEPS.bubbles, bb.BUBBLE_STEPS);
});

test('each part of a level is a part of the body', () => {
  for (const list of Object.values(bp.LEVEL_PARTS)) for (const p of list) assert.ok(PARTS.includes(p), p);
  // Level 1 has only big parts of the upper body.
  assert.ok(bp.LEVEL_PARTS[1].every((p) => !LEG_PARTS.includes(p)));
});

test('without the legs in the picture, the game asks only for the upper body', () => {
  const rand = seeded(3);
  for (let level = 1; level <= 4; level++) {
    for (let k = 0; k < 40; k++) {
      const r = bp.makeRound(level, 2, rand, { legs: false });
      assert.ok(r.parts.every((p) => !LEG_PARTS.includes(p)), `${level}: ${r.parts}`);
    }
  }
  assert.ok(bp.partsFor(2, true).includes('knees'));
});

test('the rounds of each level', () => {
  const rand = seeded(5);
  const one = bp.makeRound(1, 1, rand);
  assert.equal(one.parts.length, 1);
  assert.equal(one.picture, 'now');
  assert.equal(one.other, false);
  assert.equal(bp.makeRound(1, 2, rand).picture, 'late');
  for (let k = 0; k < 30; k++) {
    const row = bp.makeRound(3, 2, rand);
    assert.equal(row.parts.length, 3);
    assert.equal(new Set(row.parts).size, 3, 'no part two times');
    assert.ok(!row.parts.includes('up'), 'no hands up in a row');
  }
  assert.equal(bp.makeRound(3, 1, rand).parts.length, 2);
  const english = bp.makeRound(4, 1, rand);
  assert.equal(english.other, true);
  assert.equal(english.parts.length, 1);
  assert.equal(bp.makeRound(4, 2, rand).parts.length, 2);
});

test('a round does not start with the part of the last round', () => {
  const rand = seeded(9);
  for (let k = 0; k < 50; k++) assert.notEqual(bp.makeRound(1, 1, rand, { last: 'head' }).parts[0], 'head');
});

test('a child must hold the touch for some looks', () => {
  let p = bp.startProgress();
  let r;
  for (let k = 0; k < bp.HOLD_LOOKS - 1; k++) {
    r = bp.stepProgress(p, true, 2);
    assert.equal(r.done, false);
    p = r.progress;
  }
  // A look without the touch starts the count again.
  p = bp.stepProgress(p, false, 2).progress;
  assert.equal(p.hold, 0);
  for (let k = 0; k < bp.HOLD_LOOKS; k++) {
    r = bp.stepProgress(p, true, 2);
    p = r.progress;
  }
  assert.equal(r.done, true);
  assert.equal(p.index, 1);
  assert.equal(bp.finished(p, 2), false);
  assert.equal(bp.finished({ index: 2, hold: 0 }, 2), true);
  // After the last part, nothing changes.
  assert.deepEqual(bp.stepProgress({ index: 2, hold: 0 }, true, 2), { progress: { index: 2, hold: 0 }, done: false });
});

test('the round ends when each child in the picture finished', () => {
  const progress = new Map([[0, { index: 1 }], [1, { index: 0 }]]);
  assert.equal(bp.roundDone(progress, [0, 1], 1), false);
  assert.equal(bp.roundDone(progress, [0], 1), true, 'the other child left');
  assert.equal(bp.roundDone(new Map([[0, { index: 0 }]]), [], 1), false, 'nobody finished');
  progress.set(1, { index: 1 });
  assert.equal(bp.roundDone(progress, [0, 1], 1), true);
});

const LETTERS = [
  { id: 'a', base: 'a' }, { id: 'aw', base: 'a' }, { id: 'aa', base: 'a' }, { id: 'b', base: 'b' },
  { id: 'c', base: 'c' }, { id: 'd', base: 'd' }, { id: 'dd', base: 'dd' }, { id: 'e', base: 'e' },
];

test('the bubble rounds of each level', () => {
  const rand = seeded(2);
  assert.deepEqual([bb.makeRound(1, 1, rand).goal, bb.makeRound(1, 2, rand).goal], [6, 10]);
  const color = bb.makeRound(2, 2, rand);
  assert.equal(color.kind, 'color');
  assert.equal(color.pool.length, 3);
  assert.equal(new Set(color.pool).size, 3);
  assert.ok(color.pool.includes(color.target));
  const number = bb.makeRound(3, 1, rand);
  assert.ok(number.target >= 1 && number.target <= 5);
  assert.equal(new Set(number.pool).size, 3);
  assert.equal(bb.makeRound(3, 2, rand).kind, 'order');
  for (let k = 0; k < 30; k++) {
    const letter = bb.makeRound(4, 2, rand, LETTERS);
    assert.equal(letter.pool.length, 4);
    const bases = letter.pool.map((id) => LETTERS.find((l) => l.id === id).base);
    assert.equal(new Set(bases).size, 4, 'no two letters with the same first part');
  }
});

test('which bubble pops', () => {
  assert.equal(bb.isTarget({ kind: 'any' }, 'red'), true);
  assert.equal(bb.isTarget({ kind: 'color', target: 'red' }, 'blue'), false);
  const order = { kind: 'order', order: [1, 2, 3, 4] };
  assert.equal(bb.isTarget(order, 1, 0), true);
  assert.equal(bb.isTarget(order, 2, 0), false);
  assert.equal(bb.isTarget(order, 2, 1), true);
});

test('the screen always has bubbles that pop', () => {
  const rand = seeded(4);
  const round = { kind: 'color', target: 'red', pool: ['red', 'blue'], goal: 3 };
  assert.equal(bb.nextValue(round, ['blue', 'blue'], 0, rand), 'red');
  assert.equal(bb.nextValue(round, ['red', 'blue'], 0, rand), 'red');
  assert.equal(bb.nextValue(round, ['red', 'red'], 0, rand), 'blue');
  const order = { kind: 'order', order: [1, 2, 3, 4], pool: [1, 2, 3, 4], goal: 4 };
  assert.equal(bb.nextValue(order, [3, 4], 1, rand), 2, 'the next number comes first');
  for (let k = 0; k < 20; k++) assert.ok([3, 4].includes(bb.nextValue(order, [2], 1, rand)));
});

test('the bubbles stay in their box and slow down after a push', () => {
  const rand = seeded(7);
  const box = { x0: 100, y0: 100, x1: 300, y1: 260 };
  let list = Array.from({ length: 5 }, (_, i) => bb.makeBubble(i, 'red', box, 40, rand));
  list = list.map((b) => bb.pushAway(b, { x: b.x - 10, y: b.y, r: 30 }));
  for (let k = 0; k < 600; k++) {
    list = bb.moveBubbles(list, 1 / 60, box);
    for (const b of list) assert.ok(b.x >= box.x0 && b.x <= box.x1 && b.y >= box.y0 && b.y <= box.y1);
  }
  for (const b of list) assert.ok(Math.hypot(b.vx, b.vy) <= b.r * 0.9 + 1e-6, 'slow again');
});

test('a hand pops a bubble that it touches', () => {
  const b = { x: 100, y: 100, r: 40 };
  assert.equal(bb.touches(b, { x: 150, y: 100, r: 30 }), true);
  assert.equal(bb.touches(b, { x: 170, y: 100, r: 30 }), false);
  const pushed = bb.pushAway({ ...b, vx: 0, vy: 0 }, { x: 80, y: 100, r: 30 });
  assert.ok(pushed.vx > 0 && pushed.vy === 0);
});

test('the float box is in the safe part, and never too small', () => {
  const safe = { x0: 0, y0: 90, x1: 400, y1: 800 };
  const all = bb.floatBox(null, safe, 40);
  assert.deepEqual(all, { x0: 40, y0: 130, x1: 360, y1: 760 });
  // A tiny reach box (a far child) grows to the size of four bubbles.
  const small = bb.floatBox({ x0: 190, y0: 300, x1: 210, y1: 320 }, safe, 40);
  assert.ok(small.x1 - small.x0 >= 160 && small.y1 - small.y0 >= 160);
  assert.ok(small.x0 >= 40 && small.y0 >= 130);
  // A reach box under the buttons moves down into the safe part.
  const high = bb.floatBox({ x0: 100, y0: 0, x1: 300, y1: 60 }, safe, 40);
  assert.ok(high.y0 >= 130);
  assert.ok(bb.bubbleRadius(412, 750) >= 34 && bb.bubbleRadius(1920, 1080) <= 84);
});

test('a round for taps has no "hands up"', () => {
  const rand = seeded(11);
  for (let k = 0; k < 60; k++) assert.ok(!bp.makeRound(1, 1, rand, { touch: true }).parts.includes('up'));
});

test('a new bubble comes away from a hand', () => {
  const box = { x0: 0, y0: 0, x1: 400, y1: 400 };
  const hand = { x: 100, y: 100, r: 60 };
  const rand = seeded(7);
  for (let i = 0; i < 50; i++) {
    const b = bb.makeBubble(i, 'red', box, 40, rand, [hand]);
    assert.ok(Math.hypot(b.x - hand.x, b.y - hand.y) > hand.r + 40, `bubble ${i} is on the hand`);
  }
});

test('two bubbles that touch go apart', () => {
  const box = { x0: 0, y0: 0, x1: 1000, y1: 1000 };
  let list = [
    { id: 1, value: 1, x: 500, y: 500, r: 50, vx: 0, vy: 0, phase: 0 },
    { id: 2, value: 5, x: 520, y: 510, r: 50, vx: 0, vy: 0, phase: 0 },
    { id: 3, value: 3, x: 500, y: 500, r: 50, vx: 0, vy: 0, phase: 0 },
  ];
  for (let i = 0; i < 120; i++) list = bb.moveBubbles(list, 1 / 30, box);
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const d = Math.hypot(list[i].x - list[j].x, list[i].y - list[j].y);
      assert.ok(d > 95, `bubbles ${i} and ${j} are ${d.toFixed(0)} px apart`);
    }
  }
  for (const b of list) assert.ok(b.x >= box.x0 && b.x <= box.x1 && b.y >= box.y0 && b.y <= box.y1);
});
