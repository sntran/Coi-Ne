// Tests for the steps inside each level. A higher step must be a little harder, and each round
// at each step must be a correct round.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seeded } from '../js/logic/random.js';
import { STEPS, MAX_LEVELS, stepsIn } from '../js/logic/progress.js';
import { makeQuestion as numberQuestion, RANGES } from '../js/logic/numbers.js';
import { makePattern } from '../js/logic/patterns.js';
import { makeRound as sortRound, boxFor } from '../js/logic/sorting.js';
import { makeQuestion as letterQuestion } from '../js/logic/letters.js';
import { makeQuestion as toneQuestion, distinct } from '../js/logic/tones.js';
import { deal, columns, goodBoard, cardCount } from '../js/logic/memory.js';
import { makeRound as shapeRound } from '../js/logic/shapes.js';
import { makeOrder } from '../js/logic/market.js';
import { makeRound as shareRound } from '../js/logic/share.js';
import { makeRound as ttvRound, applySwaps } from '../js/logic/taptamvong.js';
import { makeRound as chichiRound } from '../js/logic/chichi.js';
import { createRound as ccRound } from '../js/logic/choichuyen.js';
import { makeGame as nunaGame } from '../js/logic/nuna.js';
import { makeRound as locoRound, hopPath, hop, PICK, SQUARES } from '../js/logic/loco.js';
import { makeRound as goatRound } from '../js/logic/bitmat.js';
import { doctorSpeed } from '../js/logic/rongran.js';
import { soiSkill } from '../js/logic/oanquan.js';

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const vi = JSON.parse(readFileSync(new URL('../lang/vi.json', import.meta.url)));

test('steps: each game with steps has a list for each level', () => {
  for (const [game, list] of Object.entries(STEPS)) {
    assert.equal(list.length, MAX_LEVELS[game], game);
    assert.ok(list.every((n) => Number.isInteger(n) && n >= 1), game);
  }
  assert.equal(RANGES[5].length, stepsIn('numbers', 5));
});

test('steps: numbers grow with the step, and every number has a voice', () => {
  for (const level of [1, 2, 3, 4, 5]) {
    for (let step = 1; step <= stepsIn('numbers', level); step++) {
      for (const seed of SEEDS) {
        const q = numberQuestion(level, seeded(seed), step);
        const [min, max] = RANGES[level][step - 1];
        if (q.type === 'compare') {
          const [a, b] = q.groups.map((g) => g.n);
          assert.notEqual(a, b);
          assert.ok(a >= min && a <= max && b >= min && b <= max, `${a} ${b}`);
          if (step === 1) assert.ok(Math.abs(a - b) >= 3);
          if (step === 3) assert.ok(Math.abs(a - b) <= 2);
          continue;
        }
        assert.ok(q.n >= min && q.n <= max, `level ${level} step ${step}: ${q.n}`);
        assert.ok(vi[`num.${q.n}`], `num.${q.n}`);
        if (q.choices) {
          assert.ok(q.choices.includes(q.answer));
          assert.ok(q.choices.every((n) => vi[`num.${n}`]));
        }
        if (q.type === 'add') assert.equal(q.a + q.b, q.n);
      }
    }
  }
  assert.ok(numberQuestion(2, seeded(1), 3).showMs < numberQuestion(2, seeded(1), 1).showMs);
});

test('steps: patterns show one more choice at step 2', () => {
  for (let level = 1; level <= 9; level++) {
    for (const seed of SEEDS) {
      const one = makePattern(level, seeded(seed), 1);
      const two = makePattern(level, seeded(seed), 2);
      assert.ok(two.choices.length >= one.choices.length);
      assert.ok(two.choices.length >= 3);
      assert.equal(two.choices.filter((c) => c[two.attr] === two.answer[two.attr]).length, 1);
    }
  }
});

test('steps: sorting has 3 boxes at level 1 step 2, and more things at level 2 step 2', () => {
  for (const seed of SEEDS) {
    const r = sortRound(1, seeded(seed), 2);
    assert.equal(r.boxes.length, 3);
    assert.ok(r.items.every((item) => boxFor(item, r.boxes) >= 0));
    assert.equal(sortRound(2, seeded(seed), 2).items.length, 12);
    assert.equal(sortRound(1, seeded(seed), 1).boxes.length, 2);
  }
});

test('steps: letters and tones show more choices at a higher step', () => {
  const letters = JSON.parse(readFileSync(new URL('../data/letters.json', import.meta.url))).vi;
  for (const seed of SEEDS) {
    assert.equal(letterQuestion(2, letters, seeded(seed), 2).choices.length, 4);
    const q = letterQuestion(3, letters, seeded(seed), 3);
    assert.equal(q.choices.length, 6);
    assert.equal(new Set(q.choices.map((l) => l.id)).size, 6);
    for (let step = 1; step <= 3; step++) {
      const t = toneQuestion(3, seeded(seed), step);
      assert.equal(t.choices.length, 2 + step);
      for (const a of t.choices) for (const b of t.choices) if (a !== b) assert.ok(distinct(a, b));
    }
  }
});

test('steps: memory has 12, 16, then 20 cards at level 4, and a grid for each', () => {
  assert.deepEqual([1, 2, 3].map((s) => cardCount(4, s)), [12, 16, 20]);
  for (const step of [1, 2, 3]) {
    const d = deal(4, seeded(step), undefined, step);
    assert.equal(d.cards.length, cardCount(4, step));
    assert.ok(columns(d.cards.length, true) >= 4);
  }
  const d = deal(1, seeded(1));
  assert.equal(goodBoard({ ...d, moves: 2 }), true);
  assert.equal(goodBoard({ ...d, moves: 9 }), false);
});

test('steps: shapes turn more pieces at a higher step', () => {
  const turned = (step) => SEEDS.reduce((n, seed) => {
    const r = shapeRound(3, seeded(seed), step);
    return n + r.pieces.filter((p) => p.rot !== r.design.slots[p.id].rot).length;
  }, 0);
  assert.ok(turned(1) < turned(2) && turned(2) < turned(3));
});

test('steps: the market and fair share ask for more things at a higher step', () => {
  for (const seed of SEEDS) {
    const bags = makeOrder(4, seeded(seed), 3).items[0];
    assert.ok(bags.bags >= 3 && bags.bags <= 4 && bags.n <= 16);
    assert.ok(vi[`num.${bags.n}`]);
    const two = makeOrder(3, seeded(seed), 3);
    assert.equal(two.items.length, 2);
    assert.ok(two.items.every((i) => i.n >= 2 && i.n <= 6));
    const field = shareRound(3, seeded(seed), 3);
    assert.ok(field.total >= 12 && field.total <= 20);
    assert.ok(field.choices.includes(field.total));
    const fair = shareRound(1, seeded(seed), 2);
    assert.ok(fair.total >= 6 && fair.total <= 12);
    const groups = shareRound(2, seeded(seed), 2);
    assert.ok(groups.friends >= 3 && groups.total <= 12);
  }
});

test('steps: the folk games are faster, or have more things, at a higher step', () => {
  for (const seed of SEEDS) {
    const cups = ttvRound(3, seeded(seed), 4);
    assert.equal(cups.count, 4);
    assert.ok(cups.swaps.length >= 4);
    assert.equal(cups.answer, applySwaps(cups.start, cups.swaps));
    assert.ok(cups.swaps.every(([a, b]) => a !== b && a < 4 && b < 4));
    assert.ok(ttvRound(2, seeded(seed), 3).moveMs < ttvRound(2, seeded(seed), 1).moveMs);
    assert.equal(goatRound(2, seeded(seed), 3).goats.length, 3);
    assert.ok(goatRound(1, seeded(seed), 2).radius < goatRound(1, seeded(seed), 1).radius);
  }
  assert.ok(chichiRound(2, seeded(1), 4).closeMs < chichiRound(2, seeded(1), 1).closeMs);
  assert.deepEqual([1, 2, 3].map((s) => ccRound(3, s).perThrow), [3, 4, 5]);
  assert.equal(ccRound(1, 3).perThrow, 1);
  assert.equal(nunaGame(2, 2).kids, 4);
  assert.equal(nunaGame(2, 2).songs, 2);
  assert.ok(doctorSpeed(2, 3) > doctorSpeed(2, 1));
  assert.ok(soiSkill(3, 3) > soiSkill(3, 1));
  assert.ok(soiSkill(2, 1) < soiSkill(3, 1));
});

test('steps: hopscotch shows the next square only at step 1 of level 1', () => {
  assert.equal(locoRound(1, seeded(1), 1).hint, true);
  assert.equal(locoRound(1, seeded(1), 2).hint, false);
  assert.equal(locoRound(2, seeded(1), 1).hint, false);
});

test('steps: hopscotch step 2 of level 2: pick up the pebble, then hop on its square', () => {
  for (let pebble = 1; pebble <= SQUARES; pebble++) {
    const round = { level: 2, pebble, pick: true };
    const path = hopPath(round);
    assert.equal(path.filter((x) => x === PICK).length, 1);
    // Play the path. The pebble square is a mistake before the pick, and a hop after it.
    let step = 0;
    let picked = false;
    for (const target of path) {
      if (target === PICK) {
        assert.equal(hop(round, step, 3 === pebble ? 2 : 3).event, 'wrong');
        const r = hop(round, step, pebble);
        assert.equal(r.event, 'pick');
        step = r.step;
        picked = true;
        continue;
      }
      if (!picked && target !== pebble) assert.equal(hop(round, step, pebble).event, 'pebble');
      const r = hop(round, step, target);
      assert.ok(r.event === 'hop' || r.event === 'done');
      step = r.step;
    }
    assert.equal(step, path.length);
    if (pebble < SQUARES) assert.ok(path.slice(path.indexOf(PICK)).includes(pebble));
  }
});
