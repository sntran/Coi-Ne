// Tests for the rules of Hứng trái cây (js/logic/fruit.js), Thả diều (js/logic/kite.js), and Đá cầu
// (js/logic/cau.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seeded } from '../js/logic/random.js';
import { MAX_LEVELS, STEPS } from '../js/logic/progress.js';
import { P, toPoints, bodySize, neckOf } from '../js/logic/body.js';
import { PALETTE } from '../js/logic/colors.js';
import * as fruit from '../js/logic/fruit.js';
import * as kite from '../js/logic/kite.js';
import * as cau from '../js/logic/cau.js';
import { paperArt } from '../js/core/paper-art.js';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const data = read('./data/poses.json');
const ONE = toPoints(data.one.poses[0].map(([x, y, visibility]) => ({ x, y, visibility })), data.one.w, data.one.h);
const SIZE = bodySize(ONE);
const NECK = neckOf(ONE);
const HANDS = { left: [P.leftWrist, P.leftPinky, P.leftIndex], right: [P.rightWrist, P.rightPinky, P.rightIndex] };

/** The pose with the hands at a place: how far out from the neck, and how high over the shoulders (body sizes). */
function withHands(left, right) {
  return ONE.map((p, i) => {
    if (HANDS.left.includes(i)) return { ...p, x: NECK.x + left[0] * SIZE, y: NECK.y - left[1] * SIZE, v: 0.99 };
    if (HANDS.right.includes(i)) return { ...p, x: NECK.x - right[0] * SIZE, y: NECK.y - right[1] * SIZE, v: 0.99 };
    return p;
  });
}

test('the steps of the three games match the progress', () => {
  for (const [id, steps] of [['fruit', fruit.FRUIT_STEPS], ['kite', kite.KITE_STEPS], ['cau', cau.CAU_STEPS]]) {
    assert.equal(MAX_LEVELS[id], steps.length, id);
    assert.deepEqual(STEPS[id], [...steps], id);
  }
});

test('fruit: each fruit has a picture and a name, and it hangs high in the South of Vietnam', () => {
  for (const lang of ['vi', 'en']) {
    const words = read(`../lang/${lang}.json`);
    for (const id of fruit.FRUITS) assert.ok(paperArt(id) && words[`pic.${id}`], `${lang} ${id}`);
  }
  for (const id of ['strawberry', 'apple', 'pear', 'peach', 'watermelon', 'pineapple']) assert.ok(!fruit.FRUITS.includes(id), `a monkey in a tree has no ${id}`);
});

test('fruit: rounds at each level', () => {
  const rand = seeded(5);
  let last = '';
  for (let i = 0; i < 200; i++) {
    for (const [level, step] of [[1, 1], [1, 2], [2, 1], [2, 2], [3, 1], [3, 2], [4, 1], [4, 2]]) {
      const r = fruit.makeRound(level, step, rand, { last });
      assert.equal(r.kind, ['any', 'one', 'count', 'list'][level - 1]);
      assert.equal(new Set(r.kinds).size, r.kinds.length, 'no fruit two times');
      assert.ok(r.goal >= 2 && r.goal <= 9, `goal ${r.goal}`);
      if (level > 1) {
        assert.equal(r.goal, r.list.reduce((a, x) => a + x.n, 0));
        assert.ok(r.list.every((x) => r.kinds.includes(x.id)), 'each fruit of the list falls');
        assert.ok(r.kinds.length > r.list.length, 'also a fruit that is not on the list');
        assert.notEqual(r.list[0].id, last);
        last = r.list[0].id;
      }
      if (level === 3) assert.ok(step === 1 ? r.goal >= 3 && r.goal <= 5 : r.goal >= 5 && r.goal <= 8);
    }
  }
  const time = (l, s) => fruit.makeRound(l, s, rand).fallMs;
  assert.ok(time(1, 1) > time(1, 2) && time(1, 2) > time(3, 1) && time(3, 1) > time(4, 2), 'the fruit falls faster at higher levels');
});

test('fruit: each round can end, and a needed fruit comes soon', () => {
  const rand = seeded(9);
  for (let i = 0; i < 300; i++) {
    const round = fruit.makeRound(1 + (i % 4), 1 + (i % 2), rand);
    let got = {};
    const past = [];
    let done = false;
    let notNeeded = 0;
    for (let k = 0; k < 60 && !done; k++) {
      const id = fruit.nextFruit(round, got, past, rand);
      past.push(id);
      const r = fruit.catchFruit(round, got, id);
      notNeeded = r.good ? 0 : notNeeded + 1;
      assert.ok(notNeeded <= 2, 'not more than two fruits in a row that the children do not need');
      got = r.got;
      done = r.done;
    }
    assert.ok(done);
    for (const x of round.list) assert.equal(got[x.id], x.n, 'not more than the list');
  }
});

test('fruit: the places, the lanes, and the basket', () => {
  const rand = seeded(2);
  const box = { x0: 40, x1: 760 };
  for (const x of [40, 120, 400, 700, 760]) {
    for (let i = 0; i < 100; i++) {
      const at = fruit.dropPlace({ x, size: 100 }, box, rand);
      assert.ok(at >= box.x0 && at <= box.x1, 'in the stage');
      assert.ok(Math.abs(at - x) >= 79 && Math.abs(at - x) <= 201, `one or two steps away: ${Math.abs(at - x)}`);
    }
  }
  // A narrow stage: the fruit still falls in the stage.
  const near = fruit.dropPlace({ x: 100, size: 100 }, { x0: 60, x1: 140 }, rand);
  assert.ok(near >= 60 && near <= 140);
  for (let lane = 0; lane < fruit.LANES; lane++) assert.equal(fruit.laneAt(fruit.laneX(lane, box), box), lane);
  assert.equal(fruit.laneAt(-50, box), 0);
  assert.equal(fruit.laneAt(5000, box), fruit.LANES - 1);
  const basket = { x: 200, y: 500, w: 120 };
  assert.equal(fruit.inBasket({ x: 210, r: 30 }, 490, 505, basket), true);
  assert.equal(fruit.inBasket({ x: 210, r: 30 }, 505, 520, basket), false, 'it went past before');
  assert.equal(fruit.inBasket({ x: 300, r: 30 }, 490, 505, basket), false, 'at the side');
  let ms = 3000;
  for (let row = 1; row <= 3; row++) ms = fruit.nextFallMs(ms, 3000, row);
  assert.ok(ms > 3000, 'slower after three misses');
  for (let i = 0; i < 40; i++) ms = fruit.nextFallMs(ms, 3000, 0);
  assert.equal(ms, 3000, 'then back to the time of the round');
});

test('kite: the arms turn the kite', () => {
  const s = (l, r) => kite.steerOf(withHands(l, r));
  assert.deepEqual(s([2, 0], [2, 0]), { x: 0, y: 0 }, 'the arms out: the kite stays');
  assert.ok(s([1.8, -1], [1.8, 1]).x < -0.8, 'the left arm down, the right arm up: to the left');
  assert.ok(s([1.8, 1], [1.8, -1]).x > 0.8, 'the other way: to the right');
  assert.ok(s([2, 0], [0.4, -1.8]).x < -0.5, 'only the left arm out: to the left');
  assert.ok(s([0.4, -1.8], [2, 0.5]).x > 0.5, 'only the right arm out: to the right');
  assert.deepEqual(s([0.5, 1.8], [0.5, 1.8]), { x: 0, y: 1 }, 'both arms up');
  assert.deepEqual(s([0.5, -1.8], [0.5, -1.8]), { x: 0, y: -1 }, 'both arms down');
  assert.ok(Math.abs(s([2, 0.1], [2, -0.1]).x) < 0.01, 'a small shake does not turn the kite');
  // The child leans to the side with straight arms: the shoulders and the arms turn together.
  const a = 0.45;
  const lean = withHands([2, 0], [2, 0]).map((p) => ({ ...p, x: NECK.x + (p.x - NECK.x) * Math.cos(a) - (p.y - NECK.y) * Math.sin(a), y: NECK.y + (p.x - NECK.x) * Math.sin(a) + (p.y - NECK.y) * Math.cos(a) }));
  assert.ok(kite.steerOf(lean).x < -0.8, 'the child leans to the left');
  const noHands = ONE.map((p, i) => ([...HANDS.left, ...HANDS.right].includes(i) ? { ...p, v: 0 } : p));
  assert.equal(kite.steerOf(noHands), null);
});

test('kite: the kite flies in the sky, and a near star pulls it', () => {
  const box = { x0: 50, y0: 50, x1: 750, y1: 450 };
  let k = { x: 400, y: 250, vx: 0, vy: 0 };
  for (let i = 0; i < 60; i++) k = kite.flyKite(k, { x: 1, y: 1 }, 1 / 60, box);
  assert.ok(k.x > 550 && k.y < 150, 'to the right and up');
  for (let i = 0; i < 300; i++) k = kite.flyKite(k, { x: 1, y: 1 }, 1 / 60, box);
  assert.deepEqual([k.x, k.y], [750, 50], 'not out of the sky');
  for (let i = 0; i < 60; i++) k = kite.flyKite({ ...k }, null, 1 / 60, box);
  assert.ok(Math.abs(k.vx) < 15, 'with no arms, the kite stops');
  let near = { x: 300, y: 200, vx: 0, vy: 0 };
  for (let i = 0; i < 180; i++) near = kite.flyKite(near, null, 1 / 60, box, { x: 360, y: 230 });
  assert.ok(Math.hypot(near.x - 360, near.y - 230) < 12);
});

test('kite: rounds at each level', () => {
  const rand = seeded(4);
  for (let i = 0; i < 200; i++) {
    for (const [level, step] of [[1, 1], [1, 2], [2, 1], [2, 2], [3, 1], [3, 2], [4, 1], [4, 2]]) {
      const r = kite.makeRound(level, step, rand);
      assert.equal(r.kind, ['any', 'way', 'order', 'memory'][level - 1]);
      if (r.kind !== 'any') assert.equal(r.list.length, r.goal);
      for (const v of r.list) assert.ok(r.stars.includes(v), 'each star of the list is in the sky');
      if (r.kind === 'way') {
        assert.deepEqual([...new Set(r.list)].sort(), [...r.stars].sort(), 'each way comes');
        for (let k = 2; k < r.list.length; k++) assert.ok(new Set(r.list.slice(k - 2, k + 1)).size > 1, 'not 3 times the same way');
      }
      if (r.kind === 'memory') assert.equal(new Set(r.list).size, r.goal);
    }
  }
  const order = kite.makeRound(3, 1, rand);
  assert.equal(kite.isNext(order, 0, 1), true);
  assert.equal(kite.isNext(order, 1, 1), false);
  assert.equal(kite.isNext(kite.makeRound(1, 1, rand), 2, 'yellow'), true);
  for (const c of kite.STAR_COLORS) assert.ok(PALETTE.some((x) => x.id === c), c);
});

test('kite: the stars are in the sky and away from each other', () => {
  const rand = seeded(8);
  const box = { x0: 60, y0: 90, x1: 340, y1: 560 };
  for (let i = 0; i < 200; i++) {
    const places = kite.starPlaces(6, box, 34, rand, [{ x: 200, y: 300 }]);
    assert.equal(places.length, 6);
    places.forEach((p, a) => {
      assert.ok(p.x >= box.x0 && p.x <= box.x1 && p.y >= box.y0 && p.y <= box.y1);
      for (const q of places.slice(a + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 68, 'the stars do not cover each other');
    });
  }
  assert.ok(kite.wayPlace('left', box).x < kite.wayPlace('right', box).x);
  assert.ok(kite.wayPlace('up', box).y < kite.wayPlace('down', box).y);
});

test('cau: rounds at each level', () => {
  const rand = seeded(6);
  let last = 0;
  for (let i = 0; i < 200; i++) {
    for (const legs of [true, false]) {
      const three = cau.makeRound(3, 1 + (i % 2), rand, { legs });
      assert.equal(three.parts.length, three.hits);
      assert.equal(three.parts.includes('leg'), legs, 'a leg only when the camera sees the legs');
      for (let k = 1; k < three.parts.length; k++) assert.notEqual(three.parts[k], three.parts[k - 1]);
    }
    const two = cau.makeRound(2, 1 + (i % 2), rand, { last });
    assert.ok(two.hits >= 3 && two.hits <= 10);
    assert.notEqual(two.hits, last);
    last = two.hits;
  }
  assert.deepEqual([cau.makeRound(4, 1, rand).hits, cau.makeRound(4, 2, rand).hits], [5, 10]);
});

test('cau: the parts of the body that hit', () => {
  const parts = (pose) => [...new Set(cau.hittersOf(pose).map((h) => h.part))].sort();
  assert.deepEqual(parts(withHands([2, 0], [2, 0])), ['head', 'leftHand', 'rightHand']);
  assert.deepEqual(parts(withHands([0.5, -1.9], [2, 0])), ['head', 'rightHand'], 'a hand that hangs down does not hit');
  const lift = withHands([0.5, -1.9], [0.5, -1.9]).map((p, i) => ([P.leftKnee, P.leftAnkle, P.leftFoot].includes(i) ? { ...p, y: p.y - SIZE * 0.8 } : p));
  assert.deepEqual(parts(lift), ['head', 'leg']);
  const hitters = [{ part: 'head', x: 100, y: 100, r: 40 }, { part: 'leftHand', x: 60, y: 110, r: 40 }, { part: 'leg', x: 100, y: 300, r: 60 }];
  const at = (x, y) => ({ x, y, r: 30 });
  assert.equal(cau.hitBy(at(100, 90), hitters), 'head');
  assert.equal(cau.hitBy(at(85, 100), hitters, 'hand'), 'leftHand', 'the part that Sỏi said wins');
  assert.equal(cau.hitBy(at(110, 90), hitters, 'rightHand'), 'head', 'a wrong part also hits');
  assert.equal(cau.hitBy(at(130, 90), hitters, 'leg'), null, 'the way to the leg is free');
  assert.equal(cau.hitBy(at(130, 300), hitters, 'leg'), 'leg');
  assert.equal(cau.hitBy(at(400, 90), hitters), null);
  assert.ok(cau.isPart('hand', 'leftHand') && cau.isPart('', 'leg') && !cau.isPart('leftHand', 'rightHand'));
});

test('cau: the shuttlecock goes up, comes down near the child, and rests on the ground', () => {
  const rand = seeded(3);
  const box = { x0: 40, x1: 760 };
  const child = { x: 400, size: 80 };
  for (let i = 0; i < 100; i++) {
    assert.ok(cau.landPlace(child, box, 'leftHand', rand) < 400 - 70);
    assert.ok(cau.landPlace(child, box, 'rightHand', rand) > 400 + 70);
    assert.ok(Math.abs(cau.landPlace(child, box, 'head', rand) - 400) < 20);
    assert.ok(Math.abs(cau.landPlace(child, box, '', rand) - 400) <= 113);
    const edge = cau.landPlace({ x: 20, size: 80 }, box, 'leftHand', rand);
    assert.ok(edge >= 40);
  }
  let c = cau.launch({ x: 300, y: 400, r: 30 }, 420, 60);
  let seconds = 0;
  let top = 400;
  while (c.phase !== 'rest' && seconds < 10) {
    c = cau.flyStep(c, 1 / 60, 600, 3000);
    top = Math.min(top, c.y);
    if (c.phase === 'up') assert.equal(cau.canTouch(c, 600), false);
    seconds += 1 / 60;
  }
  assert.ok(Math.abs(top - 60) < 1);
  assert.ok(Math.abs(seconds - 3.65) < 0.1, `up, then down in 3 seconds: ${seconds.toFixed(2)}`);
  assert.ok(Math.abs(c.x - 420) < 12 && c.y === 600);
  let ms = 3000;
  for (let row = 1; row <= 2; row++) ms = cau.nextDownMs(ms, 3000, row);
  assert.ok(ms > 3000);
});

test('cau: the shuttlecock starts over the heads, and the child has time to see it', () => {
  assert.equal(cau.topPlace(50, [], 40), 50);
  assert.equal(cau.topPlace(50, [400, 300], 40), 50, 'the heads are low');
  assert.equal(cau.topPlace(50, [400, 80], 40), -20, 'one head is near the top');
  assert.equal(cau.canHit({ phase: 'up', t: 0.5 }), false);
  assert.equal(cau.canHit({ phase: 'down', t: 0 }), false);
  assert.equal(cau.canHit({ phase: 'down', t: cau.SEE_S }), true);
  assert.equal(cau.canHit({ phase: 'rest', t: 2 }), false);
});
