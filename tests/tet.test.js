// Tests for the rules of Cây mai Tết (js/logic/tet.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/logic/tet.js';

const at = (tree, today) => T.dayFor(tree, today);
const bare = (tree = T.newTree()) => T.ORDER.reduce(T.pull, tree);
const date = (n) => new Date(Date.UTC(2027, 1, 6 - n)).toISOString().slice(0, 10);

test('tet: each leaf goes off one time, and the buds are under the leaves', () => {
  let tree = T.pull(T.newTree(), 5);
  assert.equal(T.pull(tree, 5), tree);
  assert.equal(T.pull(tree, 99), tree);
  assert.equal(T.leavesLeft(tree), T.SPOTS - 1);
  assert.equal(T.look(tree, 5).kind, 'green');
  assert.equal(T.look(tree, 6).kind, 'leaf');
  assert.equal(T.phase(tree, at(tree, date(15))), 'leaves');
  assert.deepEqual([...T.ORDER].sort((a, b) => a - b), Array.from({ length: T.SPOTS }, (_, i) => i));
  // The hidden animals come out with their leaves.
  assert.deepEqual(T.guests(tree), []);
  tree = T.pull(tree, T.HIDDEN.snail);
  assert.deepEqual(T.guests(tree), ['snail']);
  assert.deepEqual(T.guests(bare()), ['ladybug', 'snail']);
});

test('tet: no water before all the leaves are off', () => {
  const tree = T.pull(T.newTree(), 0);
  assert.equal(T.wantsWater(tree, at(tree, date(15))), false);
  assert.equal(T.water(tree, at(tree, date(15))).tree, tree);
});

test('tet: a child who comes on each day gets a gift on each day, and all the flowers open from Tết', () => {
  let tree = bare();
  const got = [], open = [];
  for (let n = 15; n >= 0; n--) {
    let day = at(tree, date(n));
    assert.equal(T.phase(tree, day), 'water', `day ${n}`);
    const before = T.ORDER.map((i) => T.look(tree, i).size), r = T.water(tree, day);
    if (n < 15) assert.notDeepEqual(T.ORDER.map((i) => T.look(r.tree, i)), before, 'the buds grow');
    got.push(r.gifts.length);
    tree = r.tree;
    day = at(tree, date(n));
    assert.equal(T.water(tree, day).tree, tree, 'one time each day');
    for (const id of T.toHang(tree)) tree = T.hang(tree, id, 3, T.ORDER);
    for (const i of T.ripe(tree)) tree = T.openBud(tree, i);
    open.push(tree.open.length);
    assert.equal(T.phase(tree, day), n ? 'rest' : 'full');
  }
  assert.deepEqual(got, [...Array(14).fill(1), 0, 0]);
  assert.deepEqual(open.slice(-5), [0, 3, 6, 10, T.SPOTS]);
  assert.equal(T.allOpen(tree), true);
  assert.equal(new Set(Object.values(tree.hung)).size, T.THINGS.length);
});

test('tet: a child who starts late loses nothing', () => {
  let tree = bare(), all = [];
  for (let n = 2; n >= -6 && all.length < T.GIFTS.length; n--) {
    const r = T.water(tree, at(tree, date(n)));
    assert.ok(r.gifts.length, `day ${n}`);
    all = all.concat(r.gifts);
    tree = r.tree;
  }
  assert.deepEqual(all, T.GIFTS);
  // The first visit is after Tết: one water, and all the buds can open.
  const late = T.water(bare(), at(bare(), date(-3))).tree;
  assert.equal(T.ripe(late).length, T.SPOTS);
});

test('tet: the story goes from day 15 to Tết without the season', () => {
  const today = '2026-12-24';
  let tree = bare();
  const days = [];
  for (let n = 0; n < T.STORY.length; n++) {
    const r = T.water(tree, at(tree, today));
    tree = r.tree;
    days.push(at(tree, today).left);
    for (const id of T.toHang(tree)) tree = T.hang(tree, id, 0, T.ORDER);
    for (const i of T.ripe(tree)) tree = T.openBud(tree, i);
  }
  assert.deepEqual(days, T.STORY);
  assert.deepEqual(tree.gifts, T.GIFTS);
  assert.equal(T.phase(tree, at(tree, today)), 'full');
  assert.equal(T.wantsWater(tree, at(tree, today)), false);
});

test('tet: each year has its tree, and the story has its own tree', () => {
  const data = T.keepTree(T.keepTree({}, '2026-12-24', bare()), date(10), T.pull(T.newTree(), 1));
  assert.deepEqual(Object.keys(data), ['2027', 'story']);
  assert.equal(T.treeOf(data, date(9)).pulled.length, 1);
  assert.equal(T.treeOf(data, '2028-01-20').pulled.length, 0);
  assert.equal(T.treeOf(data, '2027-06-01').pulled.length, T.SPOTS);
});

test('tet: the house on the map calls only when the tree needs the child', () => {
  const day = date(8);
  assert.equal(T.treeCalls({}, '2026-12-24'), false);
  assert.equal(T.treeCalls({}, day), true);
  let tree = bare();
  assert.equal(T.treeCalls({ 2027: tree }, day), true);
  tree = T.water(tree, at(tree, day)).tree;
  for (const id of T.toHang(tree)) tree = T.hang(tree, id, 1, T.ORDER);
  assert.equal(T.treeCalls({ 2027: tree }, day), false);
  assert.equal(T.treeCalls({ 2027: tree }, date(7)), true);
});

test('tet: the buds change from green to gold, and they get larger', () => {
  const size = (grown) => T.ORDER.map((i) => T.look({ ...bare(), grown }, i));
  assert.ok(size(15).every((b) => b.kind === 'green'));
  assert.ok(size(3).every((b) => b.kind === 'gold'));
  assert.ok(new Set(size(8).map((b) => b.kind)).size === 2, 'not all at the same time');
  for (const grown of [15, 9, 6, 0]) for (const b of size(grown)) assert.ok(b.size > 0.5 && b.size < 1.2);
});

test('tet: the saved data is good after each change', () => {
  let tree = bare();
  tree = T.water(tree, at(tree, date(1))).tree;
  tree = T.hang(tree, 'lixi', 4, [4]);
  tree = T.openBud(tree, T.ORDER[0]);
  const data = { 2027: tree };
  assert.deepEqual(T.normalizeTet(JSON.parse(JSON.stringify(data))), data);
  assert.deepEqual(T.normalizeTet(null), {});
  assert.deepEqual(T.normalizeTet([1]), {});
  assert.deepEqual(T.normalizeTet({ x: 1, story: 'no' }), { story: T.newTree() });
  const bad = T.normalizeTet({ 2027: { pulled: [1, 1, 99, 'a'], grown: 2, open: [1], gifts: ['goat'] } })[2027];
  assert.deepEqual(bad, { ...T.newTree(), pulled: [1] });
  assert.deepEqual(T.normalizeTet({ 2027: { ...bare(), grown: 9, open: [1, 2], gifts: ['lixi', 'x'], hung: { lixi: 3, hat: 4 } } })[2027].open, []);
});

test('tet: a thing hangs at a free place', () => {
  let tree = { ...bare(), gifts: ['lixi', 'lantern'] };
  tree = T.hang(tree, 'lixi', 7, [7, 8]);
  assert.equal(T.hang(tree, 'lixi', 9, [9]), tree, 'only one time');
  assert.equal(T.hang(tree, 'hat', 9, [9]), tree, 'only a gift');
  assert.deepEqual(T.hang(tree, 'lantern', 7, [7, 8]).hung, { lixi: 7, lantern: 8 });
});

test('tet: the hand finds the nearest leaf', () => {
  const points = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 40, y: 0 }];
  assert.equal(T.nearest(points, { x: 8, y: 1 }, 20), 1);
  assert.equal(T.nearest(points, { x: 8, y: 1 }, 20, (i) => i !== 1), 0);
  assert.equal(T.nearest(points, { x: 90, y: 0 }, 20), -1);
  assert.deepEqual(T.byDistance(points, { x: 30, y: 0 }), [2, 1, 0]);
});

test('tet: the song has a note for each flower', async () => {
  const { SCALE } = await import('../js/core/sound.js');
  assert.equal(T.SONG.length, T.SPOTS);
  assert.ok(T.SONG.every((n) => SCALE[n]));
});
