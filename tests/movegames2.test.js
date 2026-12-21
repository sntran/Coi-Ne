// Tests for the rules of Nhảy dây (js/logic/rope.js), Tàu lửa (js/logic/train.js), and Trống lân
// (js/logic/drum.js), and for the parts of js/logic/body.js that they use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seeded } from '../js/logic/random.js';
import { MAX_LEVELS, STEPS } from '../js/logic/progress.js';
import { P, toPoints, bodySize, bounceStep, runSide, runStep, JUMP_UP, SQUAT_DOWN } from '../js/logic/body.js';
import * as rope from '../js/logic/rope.js';
import * as train from '../js/logic/train.js';
import * as drum from '../js/logic/drum.js';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const data = read('./data/poses.json');
const ONE = toPoints(data.one.poses[0].map(([x, y, visibility]) => ({ x, y, visibility })), data.one.w, data.one.h);
const SIZE = bodySize(ONE);

/** The pose moved up (dy > 0) or down (dy < 0), in body sizes. */
const moved = (pose, dy) => pose.map((p) => ({ ...p, y: p.y - dy * SIZE }));

/** Look at a list of poses, one each 0.08 seconds. The result has the jumps and the squats. */
function looks(poses, state = null) {
  let s = state;
  const out = { jumps: 0, squats: 0 };
  for (const pose of poses) {
    const r = bounceStep(s, pose, 0.08);
    s = r.state;
    out.jumps += r.jump ? 1 : 0;
    out.squats += r.squat ? 1 : 0;
  }
  return { ...out, state: s };
}

test('the steps of the three games match the progress', () => {
  for (const [id, steps] of [['rope', rope.ROPE_STEPS], ['train', train.TRAIN_STEPS], ['drum', drum.DRUM_STEPS]]) {
    assert.equal(MAX_LEVELS[id], steps.length, id);
    assert.deepEqual(STEPS[id], [...steps], id);
  }
});

test('jumps and squats from the height of the neck', () => {
  const stand = Array(10).fill(ONE);
  assert.deepEqual([looks(stand).jumps, looks(stand).squats], [0, 0], 'a child that stands');
  const jump = [...stand, ...Array(4).fill(moved(ONE, JUMP_UP + 0.15)), ...stand];
  assert.equal(looks(jump).jumps, 1, 'one jump, also with 4 looks in the air');
  const two = [...jump, ...Array(3).fill(moved(ONE, 0.4)), ...stand];
  assert.equal(looks(two).jumps, 2);
  const shake = [...stand, moved(ONE, 0.08), moved(ONE, -0.08), moved(ONE, 0.1), ...stand];
  assert.deepEqual([looks(shake).jumps, looks(shake).squats], [0, 0], 'a small shake is not a jump');
  const squat = [...stand, ...Array(5).fill(moved(ONE, -(SQUAT_DOWN + 0.3))), ...stand];
  const r = looks(squat);
  assert.deepEqual([r.jumps, r.squats], [0, 1], 'one squat, and standing up again is not a jump');
});

test('the standing place follows a child that moves slowly', () => {
  // The child goes down in the picture by a full body size, slowly: no squat.
  const slow = Array.from({ length: 60 }, (_, i) => moved(ONE, -i / 60));
  assert.equal(looks(slow).squats, 0);
  // Then a jump from the new place.
  const after = looks([...Array(4).fill(moved(ONE, -1 + JUMP_UP + 0.2)), ...Array(4).fill(moved(ONE, -1))], looks(slow).state);
  assert.equal(after.jumps, 1);
  // A child that stays at a new place for a long time: the place changes, and there is no new jump.
  const away = looks([...Array(80).fill(moved(ONE, 0.6))], looks(Array(5).fill(ONE)).state);
  assert.equal(away.jumps, 1, 'only the first look up');
  assert.equal(away.state.air, false);
});

test('a run in place: the legs, or the arms when the legs are not seen', () => {
  assert.equal(runSide(ONE), null);
  const lift = (ids) => ONE.map((p, i) => (ids.includes(i) ? { ...p, y: p.y - SIZE * 0.6 } : p));
  assert.equal(runSide(lift([P.leftAnkle, P.leftFoot])), 'left');
  assert.equal(runSide(lift([P.rightAnkle, P.rightFoot])), 'right');
  // No legs: the hand that is higher.
  const noLegs = ONE.map((p, i) => (i >= P.leftHip + 2 ? { ...p, v: 0 } : p));
  const hand = (pose, ids, dy) => pose.map((p, i) => (ids.includes(i) ? { ...p, y: p.y - dy * SIZE } : p));
  const leftHand = [P.leftWrist, P.leftPinky, P.leftIndex];
  assert.equal(runSide(noLegs), null);
  assert.equal(runSide(hand(noLegs, leftHand, 0.6)), 'left');
  assert.equal(runSide(hand(noLegs, leftHand, -0.6)), 'right');
  // The steps: a change of side. The same side again is not a step.
  let last = null;
  let steps = 0;
  for (const side of ['left', 'left', null, 'right', null, 'right', 'left', null, null, 'right']) {
    const r = runStep(last, side);
    last = r.last;
    steps += r.step ? 1 : 0;
  }
  assert.equal(steps, 4);
});

test('rope: the rounds of each level', () => {
  for (let level = 1; level <= 4; level++) {
    for (const step of [1, 2]) {
      const r = rope.makeRound(level, step);
      assert.ok(r.jumps >= 4 && r.jumps <= 6, `${level}.${step}`);
      if (level === 1) assert.equal(r.turnMs, 0, 'the rope waits at level 1');
      else assert.ok(r.turnMs >= 1800 && r.turnMs <= 3000);
      assert.equal(r.count, level === 3);
      assert.equal(r.kinds, level < 4 ? 'low' : step === 1 ? 'turns' : 'mixed');
    }
  }
  assert.ok(rope.makeRound(3, 1).turnMs < rope.makeRound(2, 1).turnMs, 'a faster rope at level 3');
});

test('rope: low and high turns', () => {
  const rand = seeded(5);
  assert.equal(rope.ropeKind('low', ['low', 'low'], rand), 'low');
  assert.equal(rope.ropeKind('turns', ['low'], rand), 'high');
  assert.equal(rope.ropeKind('turns', ['high'], rand), 'low');
  const past = [];
  for (let i = 0; i < 300; i++) past.push(rope.ropeKind('mixed', past, rand));
  const run = past.join(',');
  assert.ok(!run.includes('low,low,low') && !run.includes('high,high,high'), 'never three in a row');
  assert.ok(past.filter((k) => k === 'high').length > 80, 'both kinds come');
});

test('rope: a jump in the time of the rope', () => {
  const win = [600, 400];
  const low = 10000;
  assert.equal(rope.cleared('low', low, low - 200, -Infinity, win), true, 'in the air at the time');
  assert.equal(rope.cleared('low', low, low - 900, -Infinity, win), false, 'too early');
  assert.equal(rope.cleared('low', low, -Infinity, -Infinity, win), false, 'no jump');
  assert.equal(rope.cleared('high', low, -Infinity, low - 100, win), true, 'down under the high rope');
  assert.equal(rope.cleared('high', low, low - 100, low - 100, win), false, 'a jump into the high rope');
  assert.equal(rope.cleared('high', low, low - 2000, low + 200, win), true, 'an old jump does not matter');
  assert.equal(rope.cleared('high', low, -Infinity, -Infinity, win), false, 'standing');
  // The rope goes slower when nobody gets over it, but not slower than 1.5 times.
  let ms = 2000;
  for (let i = 0; i < 20; i++) ms = rope.nextTurnMs(ms, 2000, false);
  assert.equal(ms, 3000);
  for (let i = 0; i < 40; i++) ms = rope.nextTurnMs(ms, 2000, true);
  assert.equal(ms, 2000);
  assert.ok(rope.maxTurns(rope.makeRound(2, 1)) > 4 * 2);
  assert.deepEqual(rope.ropeAt(0.5), { height: -1, front: true });
  assert.deepEqual(rope.ropeAt(0), { height: 1, front: false });
});

test('train: the rounds of each level', () => {
  const rand = seeded(11);
  for (let level = 1; level <= 4; level++) {
    for (const step of [1, 2]) {
      const one = train.makeRound(level, step, rand, { players: 1 });
      const three = train.makeRound(level, step, rand, { players: 3 });
      assert.ok(three.length > one.length, 'more children, a longer track');
      assert.ok(train.FRIENDS.includes(one.friend));
      if (level === 2) {
        assert.equal(one.lights.length, step);
        for (const at of one.lights) assert.ok(at > 3 && at < one.length);
      } else assert.equal(one.lights.length, 0);
      if (level >= 3) {
        assert.equal(one.stations.length, step === 1 ? 3 : 4);
        assert.ok(one.target >= 0 && one.target < one.stations.length);
        assert.equal(new Set(one.stations.map((s) => s.friend)).size, one.stations.length, 'different friends');
        assert.ok(one.stations.every((s, i) => i === 0 || s.at - one.stations[i - 1].at > train.STATION_ZONE * 2), 'the stations do not touch');
        assert.ok(one.stations[one.stations.length - 1].at < one.length);
        assert.equal(one.friend, one.stations[one.target].friend);
      } else assert.equal(one.stations.length, 0);
      if (level === 4) {
        const ns = one.stations.map((s) => s.n);
        assert.equal(new Set(ns).size, ns.length, 'different numbers');
        assert.ok(ns.every((n) => n >= 1 && n <= (step === 1 ? 5 : 9)));
      }
    }
  }
  assert.notEqual(train.makeRound(1, 1, () => 0, { last: 'cat' }).friend, 'cat', 'not the friend of the last round');
});

test('train: moves, stations, lights, and a stop', () => {
  assert.equal(train.addStep(0, 0), 1);
  assert.equal(train.addStep(0, 1), train.MAX_AHEAD, 'the steps are not far in front of the train');
  assert.equal(train.addStep(5, 5, 5.6), 5.6, 'not past a red light');
  assert.equal(train.moveToward(0, 10, 0.5), 2);
  assert.equal(train.moveToward(9.5, 10, 0.5), 10);
  assert.equal(train.moveToward(5, 3, 0.5), 5, 'the train does not go back');
  const stations = [{ at: 8 }, { at: 16 }, { at: 24 }];
  assert.equal(train.stationAt(16.5, stations), 1);
  assert.equal(train.stationAt(12, stations), -1);
  const lights = [10, 20];
  assert.equal(train.redAhead(8, lights, new Set()), 0);
  assert.equal(train.redAhead(8, lights, new Set([0])), -1);
  assert.equal(train.redAhead(18.5, lights, new Set([0])), 1);
  assert.equal(train.redAhead(4, lights, new Set()), -1);
  assert.equal(train.allStopped([1000, 1500], 1500 + train.STOP_MS), true);
  assert.equal(train.allStopped([1000, 2000], 1500 + train.STOP_MS), false);
});

test('train: each friend has a picture and a name', () => {
  const images = read('../data/images.json');
  const vi = read('../lang/vi.json');
  const en = read('../lang/en.json');
  for (const f of train.FRIENDS) {
    assert.ok(images[f], f);
    assert.ok(vi[`pic.${f}`] && en[`pic.${f}`], f);
  }
});

test('drum: the places of the drums and the hits', () => {
  const neck = { x: 400, y: 300 };
  const s = drum.drumSpots(neck, 100, { W: 800, H: 800, gong: true });
  assert.ok(s.left.x < neck.x && s.right.x > neck.x && s.left.y > neck.y, 'the drums at the sides, under the shoulders');
  assert.ok(s.gong.y < neck.y - 150, 'the gong over the head');
  const edge = drum.drumSpots({ x: 30, y: 30 }, 100, { W: 800, H: 800, gong: true });
  for (const p of Object.values(edge)) assert.ok(p.x >= p.r && p.y >= p.r, 'in the stage');
  // A child at the edge of the stage: the two drums do not cover each other.
  for (const x of [-200, 30, 770, 1000]) {
    const e = drum.drumSpots({ x, y: 400 }, 100, { W: 800, H: 800 });
    assert.ok(e.right.x - e.left.x >= e.left.r + e.right.r - 1e-6, `the drums do not cover each other at ${x}`);
    assert.ok(e.left.x >= e.left.r && e.right.x <= 800 - e.right.r, 'in the stage');
  }
  assert.equal(drum.drumSpots(neck, 100, { W: 800, H: 800 }).gong, undefined);

  const hand = (x, y, seenIt = true) => [{ side: 'left', x, y, seen: seenIt }, { side: 'right', x: 900, y: 900, seen: false }];
  let inside = { left: null, right: null };
  const hitsAt = (x, y, seenIt) => {
    const r = drum.hitStep(inside, hand(x, y, seenIt), s);
    inside = r.inside;
    return r.hits;
  };
  assert.deepEqual(hitsAt(300, 300), [], 'a hand near the body');
  assert.deepEqual(hitsAt(s.left.x, s.left.y), ['left'], 'into the drum');
  assert.deepEqual(hitsAt(s.left.x + 5, s.left.y), [], 'a hand that stays does not hit again');
  assert.deepEqual(hitsAt(s.left.x + s.left.r * 1.1, s.left.y), [], 'a little out is still in');
  assert.deepEqual(hitsAt(s.left.x + s.left.r * 1.6, s.left.y), []);
  assert.deepEqual(hitsAt(s.left.x, s.left.y), ['left'], 'out, then in again');
  assert.deepEqual(hitsAt(0, 0, false), [], 'a hand that the camera does not see');
  assert.deepEqual(hitsAt(s.left.x, s.left.y), ['left']);
  assert.deepEqual(hitsAt(s.gong.x, s.gong.y), ['gong']);
});

test('drum: beats and rounds', () => {
  const rand = seeded(3);
  for (let i = 0; i < 300; i++) {
    const n = 2 + (i % 3);
    const gong = i % 2 === 0 && n >= 3;
    const beat = drum.makeBeat(n, gong, rand);
    assert.equal(beat.length, n);
    assert.ok(beat.includes('left') && beat.includes('right'), beat.join());
    if (gong) {
      assert.ok(beat.includes('gong'));
      assert.ok(!beat.join().includes('gong,gong'), 'not two gongs in a row');
    } else assert.ok(!beat.includes('gong'));
  }
  const last = ['left', 'right'];
  for (let i = 0; i < 20; i++) assert.notDeepEqual(drum.makeBeat(2, false, rand, last), last, 'not the last beat again');
  assert.deepEqual(drum.makeRound(1, 1, rand), { hits: 10, beat: [], gong: false });
  assert.equal(drum.makeRound(2, 1, rand).beat.length, 2);
  assert.equal(drum.makeRound(2, 2, rand).beat.length, 3);
  assert.equal(drum.makeRound(3, 2, rand).beat.length, 4);
  assert.ok(drum.makeRound(4, 1, rand).beat.includes('gong'));

  const beat = ['left', 'right', 'left'];
  let done = 0;
  const play = (pad) => {
    const r = drum.beatStep(done, beat, pad);
    done = r.done;
    return r;
  };
  assert.equal(play('left').done, 1);
  assert.equal(play('left').wrong, true, 'the wrong drum');
  assert.equal(done, 1, 'a wrong pad that is the first pad is a new start');
  assert.equal(play('right').done, 2);
  assert.deepEqual(play('left'), { done: 3, end: true, wrong: false });
  done = 1;
  assert.deepEqual(play('right'), { done: 2, end: false, wrong: false });
  assert.deepEqual(play('right'), { done: 0, end: false, wrong: true });
});
