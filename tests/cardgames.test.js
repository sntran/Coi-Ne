// Tests for the card games: Bài trái cây (cards) and Câu cá (fish).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../js/logic/random.js';
import { readJson } from './helpers.js';
import * as cards from '../js/logic/cards.js';
import * as fish from '../js/logic/fish.js';

const images = readJson('data/images.json');
const vi = readJson('lang/vi.json');
const en = readJson('lang/en.json');

test('cards: each fruit has a picture and words', () => {
  for (const f of cards.FRUITS) {
    assert.ok(images[f], f);
    for (const n of ['1', 'n']) assert.ok(vi[`cards.fruit.${f}.${n}`] && en[`cards.fruit.${f}.${n}`], f);
  }
});

test('cards: the deal gives each player a hand, and the middle card is not a Sỏi card', () => {
  for (const level of [1, 2, 3]) {
    for (let seed = 1; seed <= 50; seed++) {
      const s = cards.deal(level, seeded(seed));
      const L = cards.LEVELS[level];
      assert.equal(s.hands[0].length, L.hand);
      assert.equal(s.hands[1].length, L.hand);
      assert.ok(!cards.topCard(s).wild);
      assert.equal(s.deck.length + s.pile.length + 2 * L.hand, cards.makeDeck(level).length);
    }
  }
});

test('cards: the rules of each level', () => {
  const s = { level: 1, pile: [{ id: 0, fruit: 'banana', n: 2 }], fruit: 'banana', hands: [[], []], turn: 0, winner: null };
  assert.ok(cards.canPlay(s, { fruit: 'banana', n: 3 }));
  assert.ok(!cards.canPlay(s, { fruit: 'grapes', n: 2 }), 'level 1: the number does not count');
  const s2 = { ...s, level: 2 };
  assert.ok(cards.canPlay(s2, { fruit: 'grapes', n: 2 }), 'level 2: the same number');
  assert.ok(!cards.canPlay(s2, { fruit: 'grapes', n: 1 }));
  const s3 = { ...s, level: 3, pile: [{ id: 9, wild: true }], fruit: 'strawberry' };
  assert.ok(cards.canPlay(s3, { fruit: 'strawberry', n: 4 }));
  assert.ok(!cards.canPlay(s3, { fruit: 'banana', n: 4 }), 'after a Sỏi card, only the new fruit');
  assert.ok(cards.canPlay(s3, { wild: true }));
});

test('cards: a play moves the card, sets the fruit, and gives the turn to the other player', () => {
  const s = { level: 3, deck: [], pile: [{ id: 0, fruit: 'banana', n: 2 }], fruit: 'banana', hands: [[{ id: 1, wild: true }, { id: 2, fruit: 'grapes', n: 1 }], [{ id: 3, fruit: 'banana', n: 5 }]], turn: 0, winner: null };
  const a = cards.play(s, 0, 1, 'grapes');
  assert.equal(a.fruit, 'grapes');
  assert.equal(a.turn, 1);
  assert.equal(a.hands[0].length, 1);
  assert.equal(cards.play(a, 1, 3), a, 'banana does not go on grapes');
  const b = cards.play(cards.pass(a, 1), 0, 2);
  assert.equal(b.winner, 0);
});

test('cards: a draw from an empty pile uses the cards under the middle card', () => {
  const s = { level: 2, deck: [], pile: [{ id: 0, fruit: 'banana', n: 1 }, { id: 1, fruit: 'grapes', n: 2 }], fruit: 'grapes', hands: [[], []], turn: 0, winner: null };
  const r = cards.draw(s, 0, seeded(1));
  assert.equal(r.card.id, 0);
  assert.equal(r.state.pile.length, 1);
  assert.equal(r.state.hands[0].length, 1);
});

test('cards: after two players take a card, a new middle card with another fruit comes', () => {
  const s = {
    level: 1, deck: [{ id: 6, fruit: 'grapes', n: 1 }, { id: 7, fruit: 'grapes', n: 2 }, { id: 5, wild: true }, { id: 8, fruit: 'banana', n: 2 }, { id: 4, fruit: 'watermelon', n: 3 }],
    pile: [{ id: 0, fruit: 'grapes', n: 1 }], fruit: 'grapes', hands: [[], []], turn: 0, winner: null, draws: 0, drawn: null,
  };
  // Each player takes a grape card and puts it down: the two players had no card that matched.
  let a = cards.draw(s, 0).state;
  a = cards.play(a, 0, 6);
  assert.ok(!cards.stuck(a));
  a = cards.draw(a, 1).state;
  a = cards.play(a, 1, 7);
  assert.ok(cards.stuck(a));
  const b = cards.newMiddle(a, seeded(2));
  assert.equal(cards.topCard(b).id, 8, 'another fruit, and not the Sỏi card');
  assert.equal(b.fruit, 'banana');
  assert.ok(!cards.stuck(b));
});

test('cards: when all the cards of the other fruits are in the hands, only the fruit changes', () => {
  // Two Sỏi cards in the pile and no card with a fruit: the players could give the Sỏi cards to each other forever.
  const s = {
    level: 2, deck: [], pile: [{ id: 18, wild: true }, { id: 19, wild: true }], fruit: 'banana', turn: 1, winner: null, draws: 2, drawn: null,
    hands: [[{ id: 1, fruit: 'banana', n: 1 }], [{ id: 2, fruit: 'grapes', n: 1 }, { id: 3, fruit: 'grapes', n: 2 }, { id: 4, fruit: 'watermelon', n: 1 }]],
  };
  const b = cards.newMiddle(s, seeded(1));
  assert.equal(b.pile.length, 2, 'the middle card stays');
  assert.equal(b.fruit, 'grapes', 'the fruit that the next player has most');
  assert.equal(b.draws, 0);
  assert.ok(cards.playable(b, 1).length > 0);
});

test('cards: Sỏi does not miss a card when its hand is much larger', () => {
  const card = (id, fruit) => ({ id, fruit, n: 1 });
  const s = {
    level: 1, deck: [], pile: [card(0, 'banana')], fruit: 'banana', turn: 1, winner: null, draws: 0, drawn: null,
    hands: [[card(1, 'banana')], [card(2, 'banana'), card(3, 'watermelon'), card(4, 'watermelon'), card(5, 'watermelon')]],
  };
  // A random number of 0.99 is a miss when the hands are near in size.
  assert.equal(cards.soiMove({ ...s, hands: [[card(1, 'banana'), card(6, 'banana')], s.hands[1].slice(0, 3)] }, () => 0.99).type, 'draw');
  assert.equal(cards.soiMove(s, () => 0.99).type, 'play');
});

test('cards: games are short enough for a young child', () => {
  for (const level of [1, 2, 3]) {
    const lengths = [];
    for (let seed = 1; seed <= 300; seed++) {
      const rand = seeded(seed * 7 + level);
      let s = cards.deal(level, rand);
      let moves = 0;
      while (s.winner === null && moves < 1000) {
        const who = s.turn;
        const options = cards.playable(s, who);
        const best = (card) => cards.bestFruit(s.hands[who].filter((c) => c.id !== card.id), level);
        const move = who === 1 ? cards.soiMove(s, rand) : options.length ? { type: 'play', card: options[0], fruit: best(options[0]) } : { type: 'draw' };
        if (move.type === 'play') s = cards.play(s, who, move.card.id, move.fruit);
        else {
          const r = cards.draw(s, who, rand);
          s = r.state;
          if (r.card && s.turn === who && cards.canPlay(s, r.card)) s = cards.play(s, who, r.card.id, best(r.card));
          else s = cards.pass(s, who);
        }
        if (cards.stuck(s)) s = cards.newMiddle(s, rand);
        moves += 1;
      }
      assert.notEqual(s.winner, null, `level ${level} seed ${seed}`);
      lengths.push(moves);
    }
    lengths.sort((a, b) => a - b);
    // Nine games of ten take fewer than 30 moves (15 turns of the child).
    assert.ok(lengths[Math.floor(lengths.length * 0.9)] < 30, `level ${level}: ${lengths[270]}`);
  }
});

test('cards: whole games come to an end', () => {
  for (const level of [1, 2, 3]) {
    for (let seed = 1; seed <= 60; seed++) {
      const rand = seeded(seed);
      let s = cards.deal(level, rand);
      let moves = 0;
      while (s.winner === null && moves < 500) {
        const who = s.turn;
        const options = cards.playable(s, who);
        const best = (card) => cards.bestFruit(s.hands[who].filter((c) => c.id !== card.id), level);
        const move = who === 1 ? cards.soiMove(s, rand) : options.length ? { type: 'play', card: options[0], fruit: best(options[0]) } : { type: 'draw' };
        if (move.type === 'play') s = cards.play(s, who, move.card.id, move.fruit);
        else {
          const r = cards.draw(s, who, rand);
          s = r.state;
          if (r.card && s.turn === who && cards.canPlay(s, r.card)) s = cards.play(s, who, r.card.id, best(r.card));
          else s = cards.pass(s, who);
        }
        if (cards.stuck(s)) s = cards.newMiddle(s, rand);
        moves += 1;
      }
      assert.notEqual(s.winner, null, `level ${level} seed ${seed}`);
      const total = s.deck.length + s.pile.length + s.hands[0].length + s.hands[1].length;
      assert.equal(total, cards.makeDeck(level).length, 'no card is lost');
    }
  }
});

test('fish: each animal has a picture, and no animal of the sea is in the pond', () => {
  for (const a of ['whale', 'octopus', 'penguin', 'dolphin', 'shark']) assert.ok(!fish.ANIMALS.includes(a), a);
  for (const a of fish.ANIMALS) assert.ok(images[a] && vi[`pic.${a}`] && en[`pic.${a}`], a);
  assert.ok(fish.ANIMALS.length >= fish.LEVELS[3].kinds);
});

test('fish: the deal puts the pairs down, and no card is lost', () => {
  for (const level of [1, 2, 3]) {
    for (let seed = 1; seed <= 50; seed++) {
      const s = fish.deal(level, seeded(seed));
      for (const h of s.hands) assert.equal(new Set(h.map((c) => c.kind)).size, h.length, 'no pair stays in a hand');
      const total = s.pond.length + s.hands[0].length + s.hands[1].length + 2 * (s.pairs[0].length + s.pairs[1].length);
      assert.equal(total, 2 * fish.LEVELS[level].kinds);
    }
  }
});

test('fish: ask and go fishing', () => {
  const s = {
    level: 3, kinds: ['cat', 'dog', 'duck'], turn: 0, asked: [], pairs: [[], []],
    pond: [{ id: 'duck-1', kind: 'duck' }, { id: 'dog-1', kind: 'dog' }],
    hands: [[{ id: 'cat-0', kind: 'cat' }, { id: 'duck-0', kind: 'duck' }], [{ id: 'cat-1', kind: 'cat' }, { id: 'dog-0', kind: 'dog' }]],
  };
  const a = fish.ask(s, 0, 'cat');
  assert.ok(a.got);
  assert.deepEqual(a.state.pairs[0], ['cat']);
  assert.equal(a.state.hands[1].length, 1);
  const b = fish.ask(a.state, 0, 'duck');
  assert.ok(!b.got);
  assert.deepEqual(b.state.asked, ['duck'], 'Sỏi remembers that the child has a duck');
  const c = fish.goFish(b.state, 0, 'duck');
  assert.ok(c.lucky);
  assert.equal(c.state.turn, 0, 'a lucky card: the child asks again');
  assert.deepEqual(c.state.pairs[0], ['cat', 'duck']);
  const d = fish.goFish(c.state, 0, 'cat');
  assert.ok(!d.lucky);
  assert.equal(d.state.turn, 1);
});

test('fish: at level 3, Sỏi asks for an animal that the child asked for', () => {
  const s = { level: 3, asked: ['dog'], hands: [[{ kind: 'dog' }], [{ kind: 'cat' }, { kind: 'dog' }]] };
  for (let seed = 1; seed < 10; seed++) assert.equal(fish.soiAsks(s, seeded(seed)), 'dog');
});

test('fish: whole games come to an end with all the cards in pairs', () => {
  for (const level of [1, 2, 3]) {
    for (let seed = 1; seed <= 60; seed++) {
      const rand = seeded(seed);
      let s = fish.deal(level, rand);
      let turn = 0;
      for (let k = 0; k < 400 && !fish.isDone(s); k++) {
        if (!s.hands[turn].length) {
          if (!s.pond.length) { turn = 1 - turn; continue; }
          s = fish.goFish(s, turn, null).state;
          turn = s.turn;
          continue;
        }
        const kind = turn === 1 ? fish.soiAsks(s, rand) : s.hands[0][0].kind;
        const r = fish.ask(s, turn, kind);
        s = r.state;
        if (r.got) continue;
        const f = fish.goFish({ ...s, turn }, turn, kind);
        s = f.state;
        turn = s.turn;
      }
      assert.ok(fish.isDone(s), `level ${level} seed ${seed}`);
      assert.equal(s.pond.length, 0);
    }
  }
});
