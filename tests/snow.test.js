// Tests for the rules of Đảo tuyết (js/logic/snow.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readJson } from './helpers.js';
import { seeded } from '../js/logic/random.js';
import { P, toPoints, bodySize, neckOf } from '../js/logic/body.js';
import { MOVE_GAMES } from '../js/core/game-icons.js';
import * as s from '../js/logic/snow.js';

const data = readJson('tests/data/poses.json');
const ONE = toPoints(data.one.poses[0].map(([x, y, visibility]) => ({ x, y, visibility })), data.one.w, data.one.h);
const BODY = bodySize(ONE), NECK = neckOf(ONE);
const HANDS = { left: [P.leftWrist, P.leftPinky, P.leftIndex], right: [P.rightWrist, P.rightPinky, P.rightIndex] };
/** The pose with the hands at a place: how far out from the neck, and how high over the shoulders (body sizes). */
const withHands = (left, right) => ONE.map((p, i) => {
  if (HANDS.left.includes(i)) return { ...p, x: NECK.x + left[0] * BODY, y: NECK.y - left[1] * BODY, v: 0.99 };
  if (HANDS.right.includes(i)) return { ...p, x: NECK.x - right[0] * BODY, y: NECK.y - right[1] * BODY, v: 0.99 };
  return p;
});
const empty = () => ({ ...s.newSnow(), cells: {} });
const row = (...ids) => ids.reduce((snow, id, i) => s.put(snow, id, 1 + i, 7, 'x'), empty());

test('snow: each thing has its pictures and its name in both languages', () => {
  const names = ['vi', 'en'].map((lang) => readJson(`lang/${lang}.json`));
  for (const id of [...Object.keys(s.THINGS), ...Object.keys(s.FIXED)]) {
    for (const turn of s.TURNS) for (const state of ['a', 'b']) assert.ok(existsSync(join(ROOT, s.snowFile(id, turn, state))), s.snowFile(id, turn, state));
    for (const words of names) assert.ok(words[`snow.thing.${id}`], id);
  }
  assert.equal(s.GIFTS.length + s.FIRST.length, Object.keys(s.THINGS).length);
});

test('snow: Sỏi asks for each of the other move games', () => {
  assert.deepEqual([...s.QUESTS].sort(), MOVE_GAMES.filter((g) => g !== 'snow').sort());
});

test('snow: the island of the first day has a snowman, a fir tree, and a present', () => {
  const snow = s.newSnow();
  assert.deepEqual(s.listThings(snow).map((t) => t.id).sort(), ['fir', 'snowman']);
  assert.equal(s.topAt(snow, s.FIXED.gift.x, s.FIXED.gift.y).id, 'gift');
  assert.deepEqual(s.owned(snow), ['fir', 'snowman', 'snow', 'ice']);
  assert.deepEqual(s.normalizeSnow(JSON.parse(JSON.stringify(snow))), snow);
});

test('snow: things stand on the snow and on blocks, and not on each other', () => {
  let snow = empty();
  assert.equal(s.put(snow, 'fox', 4, 4), snow, 'the tree stays');
  assert.equal(s.put(snow, 'fox', 0, 0), snow, 'the corner is water');
  assert.equal(s.put(snow, 'fox', 9, 3), snow);
  for (let i = 0; i < s.HIGH + 2; i++) snow = s.put(snow, 'snow', 2, 2);
  assert.equal(s.stackAt(snow, 2, 2).length, s.HIGH, 'a stack has a limit');
  snow = s.put(s.take(snow, 2, 2).snow, 'fox', 2, 2);
  assert.equal(s.topAt(snow, 2, 2).id, 'fox');
  assert.equal(s.canPut(snow, 2, 2), false, 'nothing stands on a fox');
  const taken = s.take(snow, 2, 2);
  assert.equal(taken.thing.id, 'fox');
  assert.equal(s.stackAt(taken.snow, 2, 2).length, s.HIGH - 1);
  assert.equal(s.take(snow, 7, 7).thing, null);
});

test('snow: a full island takes no more things', () => {
  let snow = empty();
  for (let i = 0; i < 400; i++) { const c = s.freeNear(snow, 4, 4); if (!c) break; snow = s.put(snow, 'snow', c.x, c.y); }
  assert.equal(s.countThings(snow), s.MAX_THINGS);
});

test('snow: the free cell is near, and it has nothing on it', () => {
  const snow = s.put(empty(), 'snow', 4, 7);
  const c = s.freeNear(snow, 4, 7);
  assert.equal(Math.abs(c.x - 4) + Math.abs(c.y - 7), 1);
  assert.equal(s.stackAt(snow, c.x, c.y).length, 0);
});

test('snow: friends give the hit to the things beside them, and a deco ends the chain', () => {
  const list = s.chain(row('snowman', 'fox', 'cat', 'bell', 'bear'), 1, 7);
  assert.deepEqual(list.map((t) => [t.id, t.step]), [['snowman', 0], ['fox', 1], ['cat', 2], ['bell', 3]]);
  assert.equal(s.friendsIn(list), 3);
  assert.deepEqual(s.chain(empty(), 1, 7), [], 'only snow');
});

test('snow: a penguin gives the hit only along its line', () => {
  let snow = row('snowman', 'penguin', 'fox');
  snow = s.put(snow, 'cat', 2, 6);
  assert.deepEqual(s.chain(snow, 2, 7).map((t) => t.id), ['penguin', 'fox', 'snowman']);
  snow = s.turn(snow, 2, 7);
  assert.deepEqual(s.chain(snow, 2, 7).map((t) => t.id), ['penguin', 'cat']);
  assert.equal(s.turn(snow, 1, 7), snow, 'a snowman has no line');
});

test('snow: a new penguin looks along the line where a friend stands', () => {
  const snow = s.put(empty(), 'fox', 2, 6);
  assert.equal(s.topAt(s.put(snow, 'penguin', 2, 7), 2, 7).turn, 'y');
  assert.equal(s.topAt(s.put(snow, 'penguin', 3, 6), 3, 6).turn, 'x');
});

test('snow: ice gives the hit, snow does not, and a high friend is too far', () => {
  assert.deepEqual(s.chain(row('fox', 'ice', 'cat'), 1, 7).map((t) => t.id), ['fox', 'ice', 'cat']);
  assert.deepEqual(s.chain(row('fox', 'snow', 'cat'), 1, 7).map((t) => t.id), ['fox', 'snow']);
  let snow = row('fox');
  for (const id of ['snow', 'snow', 'cat']) snow = s.put(snow, id, 2, 7);
  assert.deepEqual(s.chain(snow, 1, 7).map((t) => t.id), ['fox']);
});

test('snow: a ring of friends stops, and each friend moves one time', () => {
  let snow = empty();
  for (const [x, y] of [[1, 6], [2, 6], [2, 7], [1, 7]]) snow = s.put(snow, 'fox', x, y);
  const list = s.chain(snow, 1, 6);
  assert.equal(list.length, 4);
  assert.equal(new Set(list.map((t) => `${t.x},${t.y}`)).size, 4);
});

test('snow: each new day brings a present, and presents wait', () => {
  let snow = s.newDay(s.newSnow(), '2026-12-23');
  assert.equal(snow.waiting, 1, 'the first day has its own present');
  assert.equal(s.newDay(snow, '2026-12-23'), snow);
  snow = s.newDay(snow, '2026-12-24');
  assert.equal(snow.waiting, 2);
  assert.equal(s.newDay(snow, '2027-03-02').waiting, s.MAX_WAITING);
  assert.equal(s.newDay(snow, '2026-12-01').waiting, 2, 'a clock that goes back takes nothing away');
  assert.equal(s.dayOf(new Date(2026, 0, 5)), '2026-01-05');
});

test('snow: presents come from rounds in other move games until the child has all the things', () => {
  let snow = s.newSnow();
  const rand = seeded(4), got = [];
  assert.equal(s.askQuest(snow, rand).quest, null, 'a present waits: no new wish');
  for (let i = 0; i < 100 && !s.hasAll(snow); i++) {
    const open = s.openGift(snow);
    got.push(open.id);
    snow = s.askQuest(open.snow, rand);
    if (!snow.quest) break;
    assert.notEqual(snow.quest, snow.last);
    const other = s.QUESTS.find((g) => g !== snow.quest);
    assert.equal(s.gameDone(snow, other), snow, 'a different game gives nothing');
    snow = s.gameDone(snow, snow.quest);
    assert.equal(snow.waiting, 1);
  }
  assert.deepEqual(got, s.GIFTS);
  assert.ok(s.hasAll(snow));
  assert.equal(s.openGift(snow).id, null);
  assert.equal(s.newDay({ ...snow, day: '2026-12-01' }, '2026-12-09').waiting, 0);
  assert.equal(s.owned(snow).length, Object.keys(s.THINGS).length);
});

test('snow: bad saved data gives a good island', () => {
  for (const bad of [null, 3, 'x', [], { cells: 5 }, { cells: { 'a,b': [{ id: 'fox' }], '4,4': [{ id: 'snow' }], '2,2': 'x' }, waiting: -3, opened: 'z', quest: 'go' }]) {
    const snow = s.normalizeSnow(bad);
    assert.ok(snow.waiting >= 0 && snow.opened >= 0 && snow.quest === null);
    for (const t of s.listThings(snow)) assert.ok(s.onIsland(t.x, t.y) && !s.fixedAt(t.x, t.y));
  }
  const snow = s.normalizeSnow({ cells: { '2,2': [{ id: 'fox' }, { id: 'snow' }] }, opened: 0 });
  assert.deepEqual(s.listThings(snow).map((t) => t.id), ['snow'], 'the fox is still in its present');
});

test('snow: each cell and each thing is where the screen shows it', () => {
  for (let x = 0; x < s.SIZE; x++) for (let y = 0; y < s.SIZE; y++) {
    const p = s.toScreen(x, y);
    assert.deepEqual(s.toCell(p.x, p.y), { x, y });
    if (s.canPut(empty(), x, y)) assert.deepEqual(s.dropAt(empty(), p.x, p.y), { x, y, h: 0 });
  }
  let snow = row('snow', 'fox');
  snow = s.put(snow, 'cat', 1, 7);
  for (const t of [s.topAt(snow, 1, 7), s.topAt(snow, 2, 7), s.topAt(snow, 4, 4)]) { const c = s.centerOf(t); assert.equal(s.thingAt(snow, c.x, c.y).id, t.id); }
  assert.equal(s.thingAt(snow, 9, 9), null);
});

test('snow: the hand moves the pointer to each corner of the screen', () => {
  const at = (side, out, high) => s.pointers(side === 'right' ? withHands([0.5, -2], [out, high]) : withHands([out, high], [0.5, -2])).find((h) => h.side === side);
  // The right hand of the child is at the right of the screen, as in a mirror.
  assert.ok(at('right', 1.5, 0.85).u > 0.98 && at('right', 1.5, 0.85).v < 0.02);
  assert.ok(at('right', -0.5, -0.78).u < 0.02 && at('right', -0.5, -0.78).v > 0.98);
  assert.ok(at('left', 1.5, 0.85).u < 0.02);
  assert.ok(at('left', -0.5, 0).u > 0.98);
  assert.ok(Math.abs(at('right', 0.5, 0).u - 0.5) < 0.02);
  assert.equal(at('right', 0.5, -1.5).up, false, 'a hand that hangs down does not point');
});

test('snow: the hand that is up points, and the pointer does not jump to the other hand', () => {
  const both = s.pointers(withHands([0.6, 0.1], [0.6, 0.4])), left = s.pointers(withHands([0.6, 0.1], [0.6, -2]));
  assert.equal(s.pointHand(null, both), 'right');
  assert.equal(s.pointHand('left', both), 'left');
  assert.equal(s.pointHand('right', left), 'left');
  assert.equal(s.pointHand('right', s.pointers(withHands([0.6, -2], [0.6, -2]))), null);
});

test('snow: the pointer is calm with a still hand and quick with a fast hand', () => {
  const calm = s.followHand({ x: 0.5, y: 0.5 }, { x: 0.51, y: 0.5 }, 0.016), quick = s.followHand({ x: 0.5, y: 0.5 }, { x: 0.8, y: 0.5 }, 0.016);
  assert.ok((calm.x - 0.5) / 0.01 < 0.15);
  assert.ok((quick.x - 0.5) / 0.3 > 0.25);
});

/** The throws of a hand that moves through heights: [time, height] pairs, with a look each 40 ms. */
function throwsOf(points) {
  let state = null, n = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [t0, h0] = points[i], [t1, h1] = points[i + 1];
    for (let t = t0; t < t1; t += 0.04) { const r = s.throwStep(state, h0 + ((h1 - h0) * (t - t0)) / (t1 - t0), t); state = r.state; n += r.thrown; }
  }
  return n;
}

test('snow: a quick move up of the other hand throws one time', () => {
  assert.equal(throwsOf([[0, -1.6], [0.5, -1.6], [0.8, 0.3], [2, 0.3]]), 1, 'up, and the hand stays up');
  assert.equal(throwsOf([[0, -1.6], [0.5, -1.6], [0.8, 0.3], [1.1, -1], [1.4, 0.3], [1.7, -1]]), 2, 'two throws');
  assert.equal(throwsOf([[0, 0.4], [0.5, 0.4], [0.7, -0.5], [1.5, -0.5]]), 0, 'only down');
  assert.equal(throwsOf([[0, -1.6], [6, 0.3]]), 0, 'a slow move');
  assert.equal(throwsOf([[0, -1.6], [1, -1.5], [2, -1.6], [3, -1.52], [4, -1.6]]), 0, 'a hand that shakes a little');
  assert.equal(s.throwStep({ low: 0, at: 0, top: 0, ready: true }, null, 1).state, null);
});

test('snow: a hand that stays chooses one time, and must go away before the next time', () => {
  let state = null, chosen = 0;
  const hold = (on, n) => { for (let i = 0; i < n; i++) { state = s.holdOn(state, on, 0.1, 1); chosen += state.chosen; } };
  hold('a', 8); hold('b', 8);
  assert.equal(chosen, 0);
  hold('b', 20);
  assert.equal(chosen, 1);
  hold(null, 1); hold('b', 12);
  assert.equal(chosen, 2);
});
