// Tests for the village: the rules of Xây nhà (js/logic/build.js) and Nông trại (js/logic/farm.js), and the saved state.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../js/logic/random.js';
import { MAX_LEVELS, STEPS } from '../js/logic/progress.js';
import * as b from '../js/logic/build.js';
import * as f from '../js/logic/farm.js';
import { finishHouse, houseCount, newVillage, normalizeVillage } from '../js/logic/village.js';
import * as art from '../js/core/village-art.js';
import { readJson } from './helpers.js';

const each = (steps, fn) => steps.forEach((n, i) => { for (let step = 1; step <= n; step++) fn(i + 1, step); });
const kindsOf = (text) => [...text.replace(/\s/g, '')].map((c, id) => ({ id, kind: { w: 'wood', l: 'leaf', b: 'brick', s: 'stone' }[c] }));

test('the levels and steps are the same as in the progress', () => {
  assert.equal(MAX_LEVELS.build, b.BUILD_STEPS.length);
  assert.deepEqual(STEPS.build, [...b.BUILD_STEPS]);
  assert.equal(MAX_LEVELS.farm, f.FARM_STEPS.length);
  assert.deepEqual(STEPS.farm, [...f.FARM_STEPS]);
});

test('each house needs material that one tap or more can give, and more at a higher step', () => {
  let last = 0;
  each(b.BUILD_STEPS, (level, step) => {
    const { group, kinds } = b.ruleFor(level, step);
    let sum = 0;
    for (const house of b.HOUSE_IDS) {
      const needs = b.needsFor(house, level, step);
      for (const [kind, n] of Object.entries(needs)) {
        assert.ok(b.MATERIALS.includes(kind) && n >= group && n <= 12, `${house} ${kind} ${n}`);
        sum += n;
      }
      const list = b.kindsFor(b.newSite(house, level, step), level, step, seeded(3));
      assert.ok(new Set(list).size === list.length && list.length >= Math.min(kinds, 5), house);
      for (const kind of Object.keys(needs)) assert.ok(list.includes(kind));
    }
    if (group === 2) assert.ok(sum >= last, `level ${level} step ${step}`);
    last = sum;
  });
});

test('a group is the blocks of one kind that touch at a side', () => {
  const board = kindsOf(`wwlb
                         lwlb
                         lllb
                         wbbs
                         wssw`);
  assert.deepEqual(b.groupAt(board, 0), [0, 1, 5]);
  assert.deepEqual(b.groupAt(board, 4), [2, 4, 6, 8, 9, 10]);
  assert.deepEqual(b.groupAt(board, 3), [3, 7, 11]);
  assert.deepEqual(b.groupAt(board, 15), [15]);
  assert.deepEqual(b.groupAt(board, 99), []);
});

test('a tap gives the blocks to the site, and the blocks above fall', () => {
  const board = kindsOf(`wwlb
                         lwlb
                         lllb
                         wbbs
                         wssw`);
  const site = { house: 'hut', needs: { wood: 5, leaf: 4 }, have: { leaf: 1 } };
  const kinds = ['wood', 'leaf', 'brick'];
  const r = b.tapBlock(board, site, 4, kinds, 2, seeded(1));
  assert.equal(r.event, 'got');
  assert.equal(r.size, 6);
  assert.equal(r.gain, 3, 'the site takes only what it needs');
  assert.deepEqual(r.site.have, { leaf: 4 });
  assert.deepEqual(site.have, { leaf: 1 }, 'the old site does not change');
  assert.deepEqual(r.gone, [2, 4, 6, 8, 9, 10]);
  assert.equal(r.board.length, 20);
  assert.equal(new Set(r.board.map((x) => x.id)).size, 20);
  // The first column had leaf, leaf in rows 1 and 2: its top block fell two rows.
  assert.equal(r.board[8].id, 0);
  assert.equal(r.board[12].id, 12);
  assert.equal(b.tapBlock(board, site, 15, kinds, 2, seeded(1)).event, 'small');
  assert.equal(b.tapBlock(board, site, 3, kinds, 2, seeded(1)).event, 'notNeeded');
  assert.equal(b.tapBlock(board, { ...site, have: { leaf: 4 } }, 4, kinds, 2, seeded(1)).event, 'full');
  assert.equal(b.tapBlock(board, site, 0, kinds, 4, seeded(1)).event, 'small', 'three blocks are too few for a group of 4');
});

test('a child can always finish the house: there is always a group that helps', () => {
  each(b.BUILD_STEPS, (level, step) => {
    const { group } = b.ruleFor(level, step);
    for (let seed = 1; seed <= 40; seed++) {
      const rand = seeded(seed * 31 + level * 7 + step);
      let site = b.newSite(b.HOUSE_IDS[seed % b.HOUSE_IDS.length], level, step);
      const kinds = b.kindsFor(site, level, step, rand);
      const cols = seed % 2 ? b.COLS : b.WIDE_COLS;
      let board = b.makeBoard(site, kinds, group, rand, cols);
      let taps = 0;
      while (!b.isBuilt(site)) {
        assert.ok(b.hasMove(board, site, group, cols), `level ${level} step ${step} seed ${seed}`);
        const good = board.findIndex((x, i) => b.missing(site, x.kind) && b.groupAt(board, i, cols).length >= group);
        const r = b.tapBlock(board, site, good, kinds, group, rand, cols);
        assert.equal(r.event, 'got');
        ({ board, site } = r);
        taps += 1;
        assert.ok(taps < 20);
      }
      assert.ok(Object.keys(site.needs).every((k) => b.partOf(site, k) === 1));
    }
  });
});

test('when no group helps, the board changes as few blocks as possible', () => {
  // No wood and no leaf here has a neighbor of its kind. One block is enough to make a group of 2.
  const board = kindsOf(`bbsb
                         wsbl
                         bbss
                         sblb
                         bssw`);
  const site = { house: 'hut', needs: { wood: 3, leaf: 3 }, have: {} };
  assert.equal(b.hasMove(board, site, 2), false);
  // The child taps blocks that the house does not need.
  for (let seed = 1; seed <= 20; seed++) {
    const r = b.tapBlock(board, site, 0, ['brick'], 2, seeded(seed));
    assert.equal(r.event, 'notNeeded');
    assert.ok(b.hasMove(r.board, site, 2));
    const old = new Map(board.map((x) => [x.id, x.kind]));
    const changed = r.board.filter((x) => old.has(x.id) && old.get(x.id) !== x.kind);
    assert.ok(changed.length <= 1, `seed ${seed}`);
  }
});

test('the child chooses between the two houses that the village has the least of', () => {
  assert.deepEqual(b.nextHouses({}), b.HOUSE_IDS.slice(0, 2));
  assert.deepEqual(b.nextHouses({ [b.HOUSE_IDS[1]]: 1 }), [b.HOUSE_IDS[0], b.HOUSE_IDS[2]]);
  const all = Object.fromEntries(b.HOUSE_IDS.map((id) => [id, 1]));
  assert.deepEqual(b.nextHouses({ ...all, [b.HOUSE_IDS[0]]: 2 }), b.HOUSE_IDS.slice(1, 3));
});

/** Play one order as a child does who follows the hint of Sỏi. */
function playOrder(farm, level, step, rand) {
  let x = { ...farm, order: f.makeOrder(farm, level, step, rand) };
  let steps = 0;
  while (!f.canGive(x)) {
    const task = f.nextTask(x);
    if (task === 'plant') {
      const { crop } = x.order.items.find((i) => i.crop !== 'egg' && f.stillNeeded(x, i.crop) > x.beds.reduce((n, d) => n + (d?.crop === i.crop ? d.gives : 0), 0));
      assert.ok(x.order.seeds.includes(crop));
      x = f.plant(x, x.beds.indexOf(null), crop, f.givesFor(crop, level, step));
    } else if (task === 'rain') x = f.rain(x).farm;
    else if (task === 'sun') x = f.shine(x).farm;
    else if (task === 'pick') x = f.pick(x, x.beds.findIndex((d) => d?.stage === 'ripe')).farm;
    else if (task === 'egg') x = f.layEgg(x);
    steps += 1;
    assert.ok(steps < 60, `level ${level} step ${step}`);
  }
  assert.equal(f.nextTask(x), 'give');
  return { x, steps };
}

test('the farm: each order can be done with the hints, at each level', () => {
  each(f.FARM_STEPS, (level, step) => {
    const rand = seeded(level * 10 + step);
    let farm = normalizeVillage(null).farm;
    for (let k = 0; k < 30; k++) {
      const { x } = playOrder(farm, level, step, rand);
      assert.equal(x.order.seeds.length, 3);
      assert.equal(new Set(x.order.seeds).size, 3);
      assert.notEqual(x.order.friend, farm.order?.friend);
      const done = f.give(x);
      assert.equal(done.farm.helped, farm.helped + 1);
      farm = done.farm;
      assert.equal(farm.beds.length, f.bedCount(farm));
      assert.ok(Object.values(farm.basket).every((n) => n > 0));
    }
    assert.equal(farm.beds.length, f.MAX_BEDS);
    assert.deepEqual(f.livesHere(farm), [...f.ANIMALS]);
  });
});

test('the farm: a plant needs a seed, rain, and sun, in this order', () => {
  let farm = { ...normalizeVillage(null).farm, order: { friend: 'cat', items: [{ crop: 'corn', n: 2 }], seeds: ['corn', 'chili', 'carrot'] } };
  assert.equal(f.nextTask(farm), 'plant');
  farm = f.plant(farm, 1, 'corn', 2);
  assert.equal(f.plant(farm, 1, 'chili'), farm, 'the bed is not empty');
  assert.equal(f.shouldPlant(farm), false, 'one plant gives two things');
  assert.equal(f.shouldPlant({ ...farm, beds: [null, null] }, 'corn'), true);
  assert.equal(f.shouldPlant({ ...farm, beds: [null, null] }, 'chili'), false, 'the friend did not ask for it');
  assert.deepEqual(f.shine(farm).changed, [], 'the sun does not help a dry seed');
  let r = f.rain(farm);
  assert.deepEqual(r.changed, [1]);
  assert.deepEqual(f.rain(r.farm).changed, [], 'a small plant has enough water');
  assert.equal(f.pick(r.farm, 1).n, 0, 'the plant is not ripe');
  r = f.shine(r.farm);
  const got = f.pick(r.farm, 1);
  assert.deepEqual([got.crop, got.n, got.farm.beds[1], got.farm.basket], ['corn', 2, null, { corn: 2 }]);
  assert.deepEqual(f.give(got.farm), { farm: { ...got.farm, basket: {}, helped: 1 }, gift: 'hen' });
  assert.equal(f.give(farm).gift, null, 'the basket does not have all the things');
});

test('the farm: the plants grow one time more while the child is away, and nothing dies', () => {
  const bed = (stage) => ({ crop: 'corn', stage, gives: 1 });
  const farm = { ...f.newFarm(), beds: [bed('seed'), bed('sprout'), bed('ripe'), null] };
  assert.deepEqual(f.growAway(farm).beds.map((x) => x?.stage), ['sprout', 'ripe', 'ripe', undefined]);
});

test('level 1 has one kind, level 2 can ask for eggs only when the hen is there', () => {
  const rand = seeded(5);
  const farm = f.newFarm();
  for (let k = 0; k < 60; k++) {
    assert.equal(f.makeOrder(farm, 1, 2, rand).items.length, 1);
    const two = f.makeOrder(farm, 2, 1, rand).items;
    assert.equal(new Set(two.map((i) => i.crop)).size, 2);
    assert.ok(!two.some((i) => i.crop === 'egg'));
    assert.equal(f.makeOrder(farm, 3, 1, rand).items[0].n % 2, 0);
  }
  const eggs = Array.from({ length: 60 }, () => f.makeOrder({ ...farm, helped: 1 }, 2, 1, rand)).filter((o) => o.items.some((i) => i.crop === 'egg'));
  assert.ok(eggs.length > 5);
  for (const o of eggs) assert.ok(!o.seeds.includes('egg') && o.seeds.length === 3);
});

test('the village stays after a save, and bad data becomes a clean village', () => {
  let village = { ...newVillage(), site: { house: 'hut', needs: { wood: 3, leaf: 3 }, have: { wood: 2 } } };
  village.farm = normalizeVillage(village).farm;
  assert.deepEqual(normalizeVillage(JSON.parse(JSON.stringify(village))), village);
  village = finishHouse(village);
  assert.equal(village.site, null);
  assert.equal(houseCount(village), 1);
  assert.deepEqual(normalizeVillage({ built: { hut: -1, castle: 3, bridge: 2 }, site: { house: 'castle' }, farm: 7 }), { ...newVillage(), built: { bridge: 2 }, farm: normalizeVillage(null).farm });
  const farm = normalizeVillage({ farm: { helped: 2, beds: [{ crop: 'corn', stage: 'ripe', gives: 9 }, { crop: 'gold' }, 5], basket: { corn: 99, gold: 4, egg: 1 }, order: { friend: 'dragon', items: [] } } }).farm;
  assert.deepEqual(farm.beds, [{ crop: 'corn', stage: 'ripe', gives: 3 }, null, null, null, null]);
  assert.deepEqual(farm.basket, { corn: f.MAX_IN_BASKET, egg: 1 });
  assert.equal(farm.order, null);
});

test('the pictures: each house shows its material piece by piece, and a plant grows as in a garden', () => {
  for (const id of b.HOUSE_IDS) {
    assert.deepEqual(art.houseKinds(id).sort(), Object.keys(b.HOUSES[id]).sort(), id);
    assert.ok(art.piecesOf(id, () => 1).every(Boolean), id);
    // With all of one material and nothing else, the pieces of this material show, and the door does not.
    for (const kind of Object.keys(b.HOUSES[id])) {
      const some = art.piecesOf(id, (k) => (k === kind ? 1 : 0));
      assert.ok(some.some(Boolean) && !some.at(-1), `${id} ${kind}`);
    }
    assert.doesNotMatch(art.houseMarkup(id), /undefined|NaN/);
  }
  assert.deepEqual(f.CROPS.map(art.growth), ['root', 'tall', 'tall', 'tall', 'low', 'low', 'low', 'tall', 'tall']);
  for (const stage of ['empty', 'seed', 'sprout', 'ripe']) for (const crop of f.CROPS) assert.doesNotMatch(art.bedMarkup(stage, crop), /undefined|NaN/);
});

test('each house, material, plant, and animal has its texts', () => {
  for (const lang of ['vi', 'en']) {
    const text = readJson(`lang/${lang}.json`);
    const need = [
      ...b.HOUSE_IDS.flatMap((id) => [`build.house.${id}`]), ...b.MATERIALS.flatMap((m) => [`build.kind.${m}`, `build.block.${m}.1`, `build.block.${m}.n`]),
      ...f.CROPS.flatMap((c) => [`farm.crop.${c}.1`, `farm.crop.${c}.n`]), 'farm.crop.egg.1', 'farm.crop.egg.n',
      ...f.ANIMALS.map((a) => `farm.say.${a}`), 'farm.new.bed', ...f.ANIMALS.map((a) => `farm.new.${a}`), ...f.FRIENDS.map((x) => `pic.${x}`),
    ];
    assert.deepEqual(need.filter((k) => !text[k]), [], lang);
  }
});
