// Tests for the rules of Bé làm tượng (js/logic/freeze.js) and Con cò bay (js/logic/stork.js), and
// for the parts of js/logic/body.js that they use. The test person stands with the arms out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seeded } from '../js/logic/random.js';
import { MAX_LEVELS, STEPS } from '../js/logic/progress.js';
import { P, toPoints, bodySize, neckOf, partSpots, oneLegOf, motionOf, holdStep } from '../js/logic/body.js';
import * as fz from '../js/logic/freeze.js';
import * as st from '../js/logic/stork.js';

const data = JSON.parse(readFileSync(new URL('./data/poses.json', import.meta.url), 'utf8'));
const ONE = toPoints(data.one.poses[0].map(([x, y, visibility]) => ({ x, y, visibility })), data.one.w, data.one.h);
const SIZE = bodySize(ONE);
const HANDS = { left: [P.leftWrist, P.leftPinky, P.leftIndex], right: [P.rightWrist, P.rightPinky, P.rightIndex] };

/** The pose with the hands at the given places. */
function withHands(pose, places) {
  const out = pose.map((p) => ({ ...p }));
  for (const [side, at] of Object.entries(places)) for (const i of HANDS[side]) out[i] = { x: at.x, y: at.y, v: 0.99 };
  return out;
}

/** The pose with a point moved up (in the picture) by some pixels. */
function lifted(pose, ids, dy) {
  return pose.map((p, i) => (ids.includes(i) ? { ...p, y: p.y - dy } : p));
}

test('the steps of the two games match the progress', () => {
  assert.equal(MAX_LEVELS.freeze, fz.FREEZE_STEPS.length);
  assert.deepEqual(STEPS.freeze, [...fz.FREEZE_STEPS]);
  assert.equal(MAX_LEVELS.stork, st.STORK_STEPS.length);
  assert.deepEqual(STEPS.stork, [...st.STORK_STEPS]);
});

test('one leg: a lifted foot or knee', () => {
  assert.equal(oneLegOf(ONE), null, 'both feet on the ground');
  const left = lifted(ONE, [P.leftAnkle, P.leftFoot], SIZE * 0.6);
  assert.equal(oneLegOf(left), 'left');
  const right = lifted(ONE, [P.rightAnkle, P.rightFoot], SIZE * 0.6);
  assert.equal(oneLegOf(right), 'right');
  // A small step is not one leg.
  assert.equal(oneLegOf(lifted(ONE, [P.leftAnkle], SIZE * 0.1)), null);
  // With no feet in the picture, the knees tell.
  const noFeet = lifted(ONE, [P.rightKnee], SIZE * 0.5).map((p, i) => ([P.leftAnkle, P.rightAnkle].includes(i) ? { ...p, v: 0 } : p));
  assert.equal(oneLegOf(noFeet), 'right');
  // With no legs in the picture, there is no answer.
  const noLegs = ONE.map((p, i) => (i >= 25 ? { ...p, v: 0 } : p));
  assert.equal(oneLegOf(noLegs), null);
});

test('motion: a still child is near 0, a dancing child is fast', () => {
  assert.equal(motionOf(ONE, ONE, 0.07), 0);
  const moved = ONE.map((p) => ({ ...p, x: p.x + SIZE * 0.1 }));
  assert.ok(Math.abs(motionOf(ONE, moved, 0.1) - 1) < 1e-9);
  assert.equal(motionOf(null, ONE, 0.1), 0);
  assert.ok(fz.STILL < 1 && fz.MOVING > 1);
});

test('a hold grows while the child does it, and a wobble does not start it again', () => {
  let h = { held: 0, done: false };
  for (let i = 0; i < 10; i++) h = holdStep(h.held, true, 0.1, 2);
  assert.ok(Math.abs(h.held - 1) < 1e-9 && !h.done);
  h = holdStep(h.held, false, 0.1, 2);
  assert.ok(h.held > 0.8, 'a short wobble takes only a little');
  for (let i = 0; i < 20; i++) h = holdStep(h.held, true, 0.1, 2);
  assert.equal(h.done, true);
  assert.equal(h.held, 2);
  assert.equal(holdStep(0.1, false, 1, 2).held, 0);
});

test('the shapes of a statue', () => {
  const nose = ONE[P.nose];
  const spots = partSpots(ONE);
  // The test person has the arms out, as a plane.
  assert.equal(fz.doesShape(ONE, 'out'), true);
  for (const s of ['up', 'head', 'hips', 'oneUp', 'leg', 'knees']) assert.equal(fz.doesShape(ONE, s), false, s);
  const up = withHands(ONE, { left: { x: nose.x - 20, y: nose.y - SIZE }, right: { x: nose.x + 20, y: nose.y - SIZE } });
  assert.equal(fz.doesShape(up, 'up'), true);
  assert.equal(fz.doesShape(up, 'out'), false);
  const head = spots.head[0];
  assert.equal(fz.doesShape(withHands(ONE, { left: head, right: head }), 'head'), true);
  const hips = withHands(ONE, { left: ONE[P.leftHip], right: ONE[P.rightHip] });
  assert.equal(fz.doesShape(hips, 'hips'), true);
  const crossed = withHands(ONE, { left: ONE[P.rightHip], right: ONE[P.leftHip] });
  assert.equal(fz.doesShape(crossed, 'hips'), true);
  const oneUp = withHands(ONE, { left: { x: nose.x, y: nose.y - SIZE }, right: ONE[P.rightHip] });
  assert.equal(fz.doesShape(oneUp, 'oneUp'), true);
  assert.equal(fz.doesShape(oneUp, 'up'), false);
  assert.equal(fz.doesShape(lifted(ONE, [P.rightAnkle, P.rightFoot], SIZE * 0.7), 'leg'), true);
  const knees = withHands(ONE, { left: spots.knees[0], right: spots.knees[1] });
  assert.equal(fz.doesShape(knees, 'knees'), true);
});

test('statue rounds at each level', () => {
  const rand = seeded(4);
  const one = fz.makeRound(1, 1, rand);
  assert.equal(one.shape, null);
  assert.equal(one.hold, 2);
  assert.ok(one.danceMs >= 4000 && one.danceMs <= 8000);
  for (let i = 0; i < 40; i++) {
    const two = fz.makeRound(2, 1, rand);
    assert.ok(['up', 'out', 'head', 'hips'].includes(two.shape));
    assert.equal(two.picture, 'now');
    const noLegs = fz.makeRound(3, 2, rand, { legs: false });
    assert.ok(!fz.LEG_SHAPES.includes(noLegs.shape), noLegs.shape);
    assert.equal(noLegs.picture, 'late');
    assert.notEqual(fz.makeRound(3, 1, rand, { last: 'up' }).shape, 'up');
    const four = fz.makeRound(4, 2, rand);
    assert.equal(four.other, true);
    assert.equal(four.hold, 4);
    // With touch, level 1 asks for a shape too: the child chooses its picture.
    assert.ok(fz.makeRound(1, 1, rand, { touch: true }).shape);
  }
});

test('the pictures to choose with touch', () => {
  const rand = seeded(9);
  for (const level of [1, 2, 3, 4]) {
    for (let i = 0; i < 20; i++) {
      const r = fz.makeRound(level, 1, rand, { touch: true });
      const list = fz.touchChoices(level, r.shape, rand);
      assert.equal(list.length, level === 1 ? 2 : level === 2 ? 3 : 4);
      assert.ok(list.includes(r.shape));
      assert.equal(new Set(list).size, list.length);
    }
  }
});

test('the round ends when each child is a statue', () => {
  assert.equal(fz.allStill(new Set(), [0]), false);
  assert.equal(fz.allStill(new Set([0]), [0, 1]), false);
  assert.equal(fz.allStill(new Set([0, 1]), [0, 1]), true);
  assert.equal(fz.allStill(new Set([0]), [1]), false);
  assert.equal(fz.allStill(new Set([0]), []), true, 'the statue left the picture');
});

test('the dance music uses the five-note scale', () => {
  for (const tune of fz.DANCE_TUNES) {
    assert.equal(tune.length, 16);
    for (const n of tune) if (n !== null) assert.ok([0, 2, 4, 7, 9].includes(n % 12), `note ${n}`);
  }
  assert.equal(fz.DANCE_DRUMS.length, 16);
  assert.ok(fz.DANCE_DRUMS[0].includes('kick') && fz.DANCE_DRUMS[4].includes('snare'));
});

test('the wings: a flap is up and then down', () => {
  const neck = neckOf(ONE);
  assert.ok(Math.abs(st.wingHeight(ONE)) < 0.5, 'arms out: the wings are at the shoulders');
  const upPose = withHands(ONE, { left: { x: neck.x - SIZE, y: neck.y - SIZE * 0.6 }, right: { x: neck.x + SIZE, y: neck.y - SIZE * 0.6 } });
  const downPose = withHands(ONE, { left: { x: neck.x - SIZE, y: neck.y + SIZE * 0.8 }, right: { x: neck.x + SIZE, y: neck.y + SIZE * 0.8 } });
  assert.ok(st.wingHeight(upPose) > st.WING_UP);
  assert.ok(st.wingHeight(downPose) < st.WING_DOWN);
  let wing = '';
  let flaps = 0;
  for (const h of [-0.8, 0.4, 0.0, -0.8, -0.9, 0.5, -0.5, 0.0, -0.2, 0.3, null, -0.6]) {
    const r = st.flapStep(wing, h);
    wing = r.wing;
    if (r.flap) flaps++;
  }
  assert.equal(flaps, 3);
  // A small shake in the middle does not count.
  wing = 'down';
  for (const h of [0, 0.1, -0.1, 0.12, -0.3]) assert.equal(st.flapStep(wing, h).flap, false);
});

test('stork rounds at each level', () => {
  const rand = seeded(2);
  assert.deepEqual(st.makeRound(1, 1, rand), { flaps: 5, count: false, leg: 0, swap: false });
  assert.equal(st.makeRound(2, 2, rand).leg, 3);
  for (let i = 0; i < 30; i++) {
    const three = st.makeRound(3, 1, rand, { last: 4 });
    assert.ok(three.count && three.flaps >= 3 && three.flaps <= 6 && three.flaps !== 4);
    const four = st.makeRound(4, 2, rand);
    assert.ok(four.swap && four.count && four.leg === 4);
  }
  assert.equal(st.makeRound(4, 1, rand, { touch: true }).leg, 0);
  assert.equal(st.makeRound(2, 1, rand, { legs: false }).leg, 0);
  assert.equal(st.makeRound(4, 1, rand, { legs: false }).swap, false);
});

test('a stork flies, stands on one leg, and then on the other leg', () => {
  const round = { flaps: 3, leg: 2, swap: true };
  assert.equal(st.nextPhase({ phase: 'fly', flaps: 2, held: 0 }, round), 'fly');
  assert.equal(st.nextPhase({ phase: 'fly', flaps: 3, held: 0 }, round), 'leg');
  assert.equal(st.nextPhase({ phase: 'leg', flaps: 3, held: 1 }, round), 'leg');
  assert.equal(st.nextPhase({ phase: 'leg', flaps: 3, held: 2 }, round), 'swap');
  assert.equal(st.nextPhase({ phase: 'swap', flaps: 3, held: 2 }, round), 'done');
  assert.equal(st.nextPhase({ phase: 'fly', flaps: 3, held: 0 }, { flaps: 3, leg: 0 }), 'done');
  assert.equal(st.nextPhase({ phase: 'leg', flaps: 3, held: 2 }, { flaps: 3, leg: 2, swap: false }), 'done');
});
