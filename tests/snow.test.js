// Tests for the rules of Đảo tuyết (js/logic/snow.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readJson } from './helpers.js';
import { seeded } from '../js/logic/random.js';
import { P, toPoints, bodySize, neckOf } from '../js/logic/body.js';
import { MOVE_GAMES } from '../js/core/game-icons.js';
import { SEASON_GAMES } from '../js/logic/season.js';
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
const row = (...ids) => ids.reduce((snow, id, i) => s.put(snow, id, 1 + i, 12, 'x'), empty());
const has = (file) => assert.ok(existsSync(join(ROOT, file)), file);

test('snow: each thing has its pictures and its name in both languages', () => {
  const names = ['vi', 'en'].map((lang) => readJson(`lang/${lang}.json`));
  for (const id of [...Object.keys(s.THINGS), ...Object.keys(s.FIXED)]) {
    for (const turn of s.TURNS) for (const state of ['a', 'b', 'c']) has(s.snowFile(id, turn, state));
    for (const words of names) assert.ok(words[`snow.thing.${id}`], id);
  }
  for (const words of names) for (const id of s.GIFTS) assert.ok(words[`snow.fun.${id}`], id);
  for (const id of [...Object.keys(s.RIM), 'ground', 'ball', 'glow-light', 'podium', 'cap', 'cliffs', 'lock', 'globe-frame', 'flakes', 'mitten-1', 'mitten-2', 'mitten-3']) for (const turn of s.TURNS) has(id.startsWith('mitten') ? `pictures/world/snow-${id}.webp` : s.snowFile(id, turn));
  assert.equal(s.GIFTS.length, 25);
  assert.equal(s.GIFTS.length + s.FIRST.length, Object.keys(s.THINGS).length);
});

test('snow: Sỏi asks for each of the other move games that are open all year', () => {
  assert.deepEqual([...s.QUESTS].sort(), MOVE_GAMES.filter((g) => !SEASON_GAMES.includes(g)).sort());
});

test('snow: the island of the first day has a snowman, fir trees, some blocks, and a present', () => {
  const snow = s.newSnow(), kinds = s.listThings(snow).map((t) => t.id);
  assert.equal(kinds.filter((id) => id === 'snowman').length, 1);
  assert.ok(kinds.filter((id) => id === 'fir').length > 1 && kinds.some((id) => s.BLOCKS.includes(id)));
  for (const t of s.listThings(snow)) assert.ok(s.onIsland(t.x, t.y) && !s.fixedAt(t.x, t.y), `${t.id} ${t.x},${t.y}`);
  assert.equal(s.topAt(snow, s.FIXED.gift.x, s.FIXED.gift.y).id, 'gift');
  assert.deepEqual(s.owned(snow, 'friends'), ['snowman', 'fir']);
  assert.deepEqual(s.owned(snow, 'blocks'), [...s.BLOCKS]);
  assert.deepEqual(s.owned({ ...snow, got: ['penguin', 'lantern'] }, 'friends').slice(0, 2), ['lantern', 'penguin'], 'the newest thing is first');
  assert.deepEqual(s.normalizeSnow(JSON.parse(JSON.stringify(snow))), snow);
});

test('snow: things stand on the snow and on blocks, and not on each other', () => {
  let snow = empty();
  for (const [x, y, why] of [[10, 10, 'the tree stays'], [9, 11, 'the tree is wide'], [0, 0, 'the corner is water'], [s.SIZE, 6, 'outside'], [9, 13, 'Sỏi stays'], [12, 12, 'the presents have their place']]) assert.equal(s.put(snow, 'fox', x, y), snow, why);
  for (let i = 0; i < s.HIGH + 2; i++) snow = s.put(snow, s.BLOCKS[i % s.BLOCKS.length], 2, 2);
  assert.equal(s.stackAt(snow, 2, 2).length, s.HIGH, 'a stack has a limit');
  snow = s.put(s.take(snow, 2, 2).snow, 'fox', 2, 2);
  assert.equal(s.topAt(snow, 2, 2).id, 'fox');
  assert.equal(s.canPut(snow, 2, 2), false, 'nothing stands on a fox');
  const taken = s.take(snow, 2, 2);
  assert.equal(taken.thing.id, 'fox');
  assert.equal(s.stackAt(taken.snow, 2, 2).length, s.HIGH - 1);
  assert.equal(s.take(snow, 15, 15).thing, null);
});

test('snow: a full island takes no more things', () => {
  let snow = empty();
  for (let i = 0; i < s.MAX_THINGS + 20; i++) { const c = s.freeNear(snow, 7, 7); if (!c) break; snow = s.put(snow, 'snow', c.x, c.y); }
  assert.equal(s.countThings(snow), s.MAX_THINGS);
});

test('snow: the free cell is near, and it has nothing on it', () => {
  const snow = s.put(empty(), 'snow', 4, 12);
  const c = s.freeNear(snow, 4, 12);
  assert.equal(Math.abs(c.x - 4) + Math.abs(c.y - 12), 1);
  assert.equal(s.stackAt(snow, c.x, c.y).length, 0);
});

test('snow: friends give the hit to the things beside them, and a deco ends the chain', () => {
  const list = s.chain(row('snowman', 'fox', 'cat', 'lamp', 'bear'), 1, 12);
  assert.deepEqual(list.map((t) => [t.id, t.step]), [['snowman', 0], ['fox', 1], ['cat', 2], ['lamp', 3]]);
  assert.equal(s.friendsIn(list), 3);
  assert.deepEqual(s.chain(empty(), 1, 12), [], 'only snow');
});

test('snow: a penguin gives the hit only along its line', () => {
  let snow = row('snowman', 'penguin', 'fox');
  snow = s.put(snow, 'cat', 2, 11);
  assert.deepEqual(s.chain(snow, 2, 12).map((t) => t.id), ['penguin', 'fox', 'snowman']);
  snow = s.turn(snow, 2, 12);
  assert.deepEqual(s.chain(snow, 2, 12).map((t) => t.id), ['penguin', 'cat']);
  assert.equal(s.turn(snow, 1, 12), snow, 'a snowman has no line');
});

test('snow: a new penguin looks along the line where a friend stands', () => {
  const snow = s.put(empty(), 'fox', 2, 11);
  assert.equal(s.topAt(s.put(snow, 'penguin', 2, 12), 2, 12).turn, 'y');
  assert.equal(s.topAt(s.put(snow, 'penguin', 3, 11), 3, 11).turn, 'x');
});

test('snow: ice gives the hit, the other blocks do not, and a high friend is too far', () => {
  assert.deepEqual(s.chain(row('fox', 'ice', 'cat'), 1, 12).map((t) => t.id), ['fox', 'ice', 'cat']);
  for (const id of s.BLOCKS.filter((b) => b !== 'ice')) assert.deepEqual(s.chain(row('fox', id, 'cat'), 1, 12).map((t) => t.id), ['fox', id]);
  let snow = row('fox');
  for (const id of ['snow', 'snow', 'cat']) snow = s.put(snow, id, 2, 12);
  assert.deepEqual(s.chain(snow, 1, 12).map((t) => t.id), ['fox']);
});

test('snow: an elephant throws its snowball to a friend that is far away', () => {
  let snow = s.put(empty(), 'elephant', 1, 12, 'x');
  snow = s.put(s.put(snow, 'fox', 6, 12), 'cat', 7, 12);
  const list = s.chain(snow, 1, 12);
  assert.deepEqual(list.map((t) => t.id), ['elephant', 'fox', 'cat']);
  assert.deepEqual(list[0].shot, { x: 6, y: 12, h: 0, hit: true });
  assert.ok(list[1].step > 1, 'the ball needs time');
  // With nothing in front, the ball falls on the snow of the island.
  const miss = s.shotOf(snow, { id: 'elephant', x: 3, y: 3, h: 0, turn: 'y' });
  assert.equal(miss.hit, false);
  assert.ok(s.onIsland(miss.x, miss.y));
});

test('snow: a ring of friends stops, and each friend moves one time', () => {
  let snow = empty();
  for (const [x, y] of [[1, 11], [2, 11], [2, 12], [1, 12]]) snow = s.put(snow, 'fox', x, y);
  for (const [x, y] of [[3, 3], [3, 4]]) snow = s.put(snow, 'elephant', x, y, 'y');
  const list = s.chain(snow, 1, 11);
  assert.equal(list.length, 4);
  assert.equal(new Set(list.map((t) => `${t.x},${t.y}`)).size, 4);
  assert.ok(s.chain(snow, 3, 3).length >= 2);
});

test('snow: each new day brings a present, and 5 presents can wait', () => {
  let snow = s.newDay(s.newSnow(), '2026-12-23');
  assert.equal(snow.waiting, 1, 'the first day has its own present');
  assert.equal(s.newDay(snow, '2026-12-23'), snow);
  snow = s.newDay(snow, '2026-12-24');
  assert.equal(snow.waiting, 2);
  assert.deepEqual(s.allThings(snow).filter((t) => t.id === 'gift').map((t) => [t.x, t.y]), s.GIFT_CELLS.slice(0, 2));
  assert.equal(s.newDay(snow, '2027-03-02').waiting, s.MAX_WAITING);
  assert.equal(s.newDay(snow, '2026-12-01').waiting, 2, 'a clock that goes back takes nothing away');
  assert.equal(s.dayOf(new Date(2026, 0, 5)), '2026-01-05');
});

test('snow: the globe in the house calls the child when a present waits', () => {
  let snow = s.newSnow();
  assert.equal(s.calls(snow, '2026-12-23'), true, 'the first present');
  snow = s.openGift(s.newDay(snow, '2026-12-23')).snow;
  assert.equal(s.calls(snow, '2026-12-23'), false, 'no present waits');
  assert.equal(s.calls(snow, '2026-12-24'), true, 'a new day, before the child opens the island');
  assert.equal(snow.waiting, 0, 'the question changes nothing');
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
  for (const bad of [null, 3, 'x', [], { cells: 5 }, { v: 2, cells: { 'a,b': [{ id: 'fox' }], '7,7': [{ id: 'snow' }], '2,2': 'x' }, waiting: -3, got: 'z', quest: 'go' }, { v: 2, got: ['fox', 'fox', 'cow'], waiting: 99 }]) {
    const snow = s.normalizeSnow(bad);
    assert.ok(snow.waiting >= 0 && snow.waiting <= s.MAX_WAITING && snow.quest === null);
    assert.equal(new Set(snow.got).size, snow.got.length);
    for (const id of snow.got) assert.ok(s.GIFTS.includes(id));
    for (const t of s.listThings(snow)) assert.ok(s.onIsland(t.x, t.y) && !s.fixedAt(t.x, t.y));
  }
  const snow = s.normalizeSnow({ v: 2, cells: { '2,2': [{ id: 'fox' }, { id: 'snow' }] }, got: [] });
  assert.deepEqual(s.listThings(snow).map((t) => t.id), ['snow'], 'the fox is still in its present');
});

test('snow: a smaller island of an earlier version goes to the middle, with the same things around the tree', () => {
  const snow = s.normalizeSnow({ v: 2, got: ['penguin'], waiting: 2, cells: { '9,6': [{ id: 'snowman' }], '3,11': [{ id: 'brick' }, { id: 'penguin', turn: 'y' }] } });
  assert.equal(s.stackAt(snow, 12, 9)[0].id, 'snowman');
  assert.deepEqual(s.stackAt(snow, 6, 14), [{ id: 'brick' }, { id: 'penguin', turn: 'y' }]);
  assert.equal(snow.waiting, 2);
  // Each place of the island with 15 x 15 cells is also a place of the large island.
  for (let x = 1; x < 14; x++) for (let y = 1; y < 14; y++) assert.ok(s.onIsland(x + 3, y + 3), `${x},${y}`);
});

test('snow: an island of the first version keeps all its things and its presents', () => {
  const cells = { '6,3': [{ id: 'snowman' }], '3,3': [{ id: 'penguin', turn: 'y' }], '4,5': [{ id: 'snow' }, { id: 'snow' }, { id: 'lantern' }], '1,1': [{ id: 'fir' }], '5,1': [{ id: 'ice' }] };
  const old = { cells, opened: 4, waiting: 1, day: '2026-12-22', quest: null, last: 'kite' }, snow = s.normalizeSnow(old);
  assert.equal(snow.v, 3);
  assert.deepEqual(snow.got, ['penguin', 'lantern', 'rabbit', 'campfire']);
  assert.equal(snow.waiting, 1);
  assert.equal(snow.last, 'kite');
  assert.deepEqual(s.listThings(snow).map((t) => t.id).sort(), Object.values(cells).flat().map((t) => t.id).sort());
  assert.equal(s.stackAt(snow, 12, 9)[0].id, 'snowman', 'the small island is in the middle of the large island');
  assert.deepEqual(s.normalizeSnow(JSON.parse(JSON.stringify(snow))), snow, 'only one time');
});

test('snow: each cell and each thing is where the screen shows it', () => {
  for (let x = 0; x < s.SIZE; x++) for (let y = 0; y < s.SIZE; y++) {
    const p = s.toScreen(x, y);
    assert.deepEqual(s.toCell(p.x, p.y), { x, y });
    if (s.canPut(empty(), x, y)) assert.deepEqual(s.dropAt(empty(), p.x, p.y), { x, y, h: 0 });
  }
  // Between the cells, a block has no place, and a friend goes to the nearest free cell.
  const tree = s.toScreen(9, 11);
  assert.equal(s.dropAt(empty(), tree.x, tree.y), null);
  const near = s.dropAt(empty(), tree.x, tree.y, s.REACH.thing);
  assert.ok(Math.abs(near.x - 9) + Math.abs(near.y - 11) <= 2);
  let snow = row('snow', 'fox');
  snow = s.put(snow, 'cat', 1, 12);
  for (const t of [s.topAt(snow, 1, 12), s.topAt(snow, 2, 12), s.topAt(snow, 10, 10), s.topAt(snow, 9, 13)]) { const c = s.centerOf(t); assert.equal(s.thingAt(snow, c.x, c.y).id, t.id); }
  const free = s.toScreen(15, 13);
  assert.equal(s.thingAt(snow, free.x, free.y), null, 'only snow');
  const pine = { ...s.AROUND.find((r) => r.id === 'pine'), h: 0, rim: true }, c = s.centerOf(pine);
  assert.equal(s.thingAt(snow, c.x, c.y).rim, true, 'the forest wakes too');
});

test('snow: the forest does not stand on the cells or in the water, and no tall tree is in front', () => {
  assert.ok(s.AROUND.length > 50);
  for (const r of s.AROUND) {
    assert.ok(s.RIM[r.id], r.id);
    assert.ok(!s.onIsland(Math.round(r.x), Math.round(r.y)), `${r.id} ${r.x},${r.y}`);
    if (r.x + r.y > s.SIZE + 4) assert.ok(s.RIM[r.id].tall < 1, `${r.id} is too tall for the front`);
  }
});

test('snow: each dance starts and ends near the place of the thing, and it uses both pictures', () => {
  for (const id of [...Object.keys(s.THINGS), ...Object.keys(s.FIXED), ...Object.keys(s.RIM)]) {
    const seen = new Set();
    for (let k = 0; k <= 60; k++) {
      const m = s.danceOf(id, k / 60);
      seen.add(m.state);
      assert.ok([m.go, m.side, m.up, m.turn, m.wide, m.tall].every(Number.isFinite), id);
      assert.ok(m.up > -0.1 && m.up < 1 && Math.abs(m.go) < 1.2 && Math.abs(m.turn) < 0.4, `${id} ${JSON.stringify(m)}`);
      if (k === 0 || k === 60) assert.ok(Math.abs(m.go) + Math.abs(m.side) + Math.abs(m.up) < 0.02 && Math.abs(m.turn) < 0.02, `${id} at ${k}`);
    }
    assert.deepEqual([...seen].sort(), ['b', 'c'], id);
  }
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

test('snow: the view moves only when a hand is near an edge, and faster at the edge', () => {
  const box = { x0: 0, y0: 100, x1: 1200, y1: 800 };
  assert.deepEqual(s.edgePush({ x: 600, y: 450 }, box), { x: 0, y: 0 });
  assert.deepEqual(s.edgePush({ x: 1200, y: 100 }, box), { x: 1, y: -1 });
  assert.deepEqual(s.edgePush({ x: 0, y: 800 }, box), { x: -1, y: 1 });
  const near = s.edgePush({ x: 1100, y: 450 }, box), nearer = s.edgePush({ x: 1170, y: 450 }, box);
  assert.ok(near.x > 0 && near.x < 0.4 && nearer.x > near.x && near.y === 0);
  // On a narrow phone, the middle of the screen stays still too.
  const phone = { x0: 0, y0: 190, x1: 360, y1: 640 };
  for (const x of [70, 180, 290]) assert.equal(s.edgePush({ x, y: 400 }, phone).x, 0, `${x}`);
});

test('snow: a place where nothing can stand gives the cell under the hand, for the red thing', () => {
  const { x, y } = s.FIXED.tree, p = s.toScreen(x, y);
  assert.equal(s.dropAt(s.newSnow(), p.x, p.y, 0.4), null);
  assert.deepEqual(s.blockedAt(s.newSnow(), p.x, p.y), { x, y, h: 0 });
});

test('snow: a snowball presses a thing down, and then the thing is as before', () => {
  for (const id of ['cake', 'stone', 'tree', 'cabin']) {
    const all = Array.from({ length: 41 }, (_, k) => s.hitOf(id, k / 40));
    for (const e of [all[0], all.at(-1)]) assert.ok(Math.abs(e.wide - 1) < 0.02 && Math.abs(e.tall - 1) < 0.02, id);
    assert.ok(Math.min(...all.map((h) => h.tall)) < (id === 'cake' ? 0.6 : 0.9), id);
    assert.ok(Math.min(...all.map((h) => h.tall)) > 0.4, id);
  }
});
