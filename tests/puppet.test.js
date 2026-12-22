// Tests for the joints and the movement of the paper children.

import test from 'node:test';
import assert from 'node:assert/strict';
import { RIG, POSES, MOVES, endOf, reach, solve, joints, startState, springStep, idle, plant, poseAt } from '../js/logic/puppet.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('an arm reaches its target, and a target that is too far gets a straight arm', () => {
  for (const [x, y] of [[20, 30], [-35, 10], [0, 50], [-10, -40], [30, -30]]) {
    for (const side of [-1, 1]) {
      const [a, b] = reach({ x: 0, y: 0 }, { x, y }, 27, 27, side);
      const elbow = endOf(0, 0, 27, a);
      assert.ok(far(endOf(elbow.x, elbow.y, 27, b), { x, y }) < 0.2, `${x} ${y} ${side}`);
    }
  }
  const [a, b] = reach({ x: 0, y: 0 }, { x: 0, y: 500 }, 27, 27, 1);
  assert.ok(Math.abs(a - b) < 12);
});

test('in each pose the hands and the feet are at their places', () => {
  for (const [name, pose] of Object.entries(POSES)) {
    const j = joints(solve(name));
    const feet = pose.feet || [[50, 191], [70, 191]];
    [[j.handL, pose.hands[0], j.shoulderL, RIG.upper + RIG.lower], [j.handR, pose.hands[1], j.shoulderR, RIG.upper + RIG.lower],
      [j.footL, feet[0], j.hipL, RIG.thigh + RIG.shin], [j.footR, feet[1], j.hipR, RIG.thigh + RIG.shin]].forEach(([end, [x, y], from, length]) => {
      // A target can be a little farther than the arm. Then the arm shows the direction.
      const over = Math.max(0, far(from, { x, y }) - length);
      assert.ok(far(end, { x, y }) <= over + 0.6, `${name}: ${far(end, { x, y }).toFixed(1)}`);
      assert.ok(over < 14, `${name}: a target is too far (${over.toFixed(1)})`);
    });
    for (const [key, p] of Object.entries(j)) if (key !== 'k') assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${name} ${key}`);
  }
});

test('the two sides are a mirror when a pose is the same at the left and at the right', () => {
  for (const name of ['down', 'up', 'out', 'head', 'hips', 'shoulders', 'ears', 'tummy', 'knees']) {
    const j = joints({ ...solve(name), head: 0 });
    for (const part of ['elbow', 'hand', 'knee', 'foot']) {
      assert.ok(Math.abs(120 - j[`${part}L`].x - j[`${part}R`].x) < 0.5 && Math.abs(j[`${part}L`].y - j[`${part}R`].y) < 0.5, `${name} ${part}`);
    }
    assert.ok(j.elbowL.x <= j.shoulderL.x + 0.5, `${name}: the left elbow goes out`);
  }
});

test('the springs take the child to the pose, and the movement comes to a stop', () => {
  for (const name of Object.keys(POSES)) {
    const state = startState('down');
    const target = solve(name);
    for (let i = 0; i < 60 * 6; i++) springStep(state, target, 1 / 60);
    for (const key of Object.keys(target)) assert.ok(Math.abs(state.now[key] - target[key]) < 0.5, `${name} ${key}`);
    assert.ok(Object.values(state.speed).every((v) => Math.abs(v) < 0.5), name);
  }
});

test('the movement does not depend on the speed of the screen, and a long wait is safe', () => {
  const run = (rate) => {
    const state = startState('down');
    for (let i = 0; i < rate; i++) springStep(state, solve('cheer'), 1 / rate);
    return state.now;
  };
  const [slow, fast] = [run(30), run(120)];
  for (const key of Object.keys(slow)) assert.ok(Math.abs(slow[key] - fast[key]) < 4, key);
  const state = springStep(startState('down'), solve('jump'), 60);
  assert.ok(Object.values(state.now).every((v) => Number.isFinite(v) && Math.abs(v) < 400));
});

test('the feet stay on the ground while the child breathes and moves its weight', () => {
  for (const name of ['down', 'hips', 'up']) {
    const feet = POSES[name].feet || [[50, 191], [70, 191]];
    for (let time = 0; time < 9; time += 0.3) {
      const j = joints(plant(idle(solve(name), time), name));
      assert.ok(far(j.footL, { x: feet[0][0], y: feet[0][1] }) < 1.2, `${name} left at ${time}`);
      assert.ok(far(j.footR, { x: feet[1][0], y: feet[1][1] }) < 1.2, `${name} right at ${time}`);
    }
  }
});

test('each movement has good poses, and it ends', () => {
  for (const [name, parts] of Object.entries(MOVES)) {
    for (const [pose] of parts) assert.ok(POSES[pose], `${name}: ${pose}`);
    assert.equal(poseAt(name, 0).pose, parts[0][0]);
    assert.equal(poseAt(name, 0).done, false);
    assert.deepEqual(poseAt(name, 5), { pose: 'down', done: true });
  }
  // The name of a pose is a movement too.
  assert.deepEqual(poseAt('nose', 0.2), { pose: 'nose', done: false });
  assert.equal(poseAt('nose', 2).done, true);
});
