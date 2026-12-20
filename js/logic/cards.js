// Rules of the Fruit cards game (Bài trái cây). These functions do not use the DOM.
//
// A card has 1 to 5 pictures of one fruit. The child and Sỏi play in turns. A player puts a card on
// the middle card when it has the same fruit (level 1), or the same fruit or the same number (levels
// 2 and 3). A Sỏi card goes on any card, and then the player chooses the next fruit.
// A player with no card that matches takes one card from the pile. If that card matches, the player
// can put it down. When the two players take a card, one after the other, a new middle card with
// another fruit comes from the pile, so that a game cannot go on forever. The first player with no
// cards wins. This is a game of the Crazy Eights family.

import { shuffle } from './random.js';

export const FRUITS = ['banana', 'watermelon', 'grapes', 'strawberry'];
export const KID = 0;
export const SOI = 1;

// Each level: the fruits, the largest number, the cards in a hand, the rule, the Sỏi cards,
// and how often Sỏi puts down a card that matches (from 0 to 1).
export const LEVELS = {
  1: { fruits: 2, max: 3, hand: 4, rule: 'fruit', wild: 2, skill: 0.6 },
  2: { fruits: 3, max: 3, hand: 4, rule: 'both', wild: 2, skill: 0.7 },
  3: { fruits: 4, max: 5, hand: 5, rule: 'both', wild: 2, skill: 0.85 },
};

export function levelOf(level) {
  return Math.min(3, Math.max(1, Math.floor(Number(level) || 1)));
}

/** All the cards of a level. Levels 1 and 2 have each card two times. */
export function makeDeck(level) {
  const L = LEVELS[levelOf(level)];
  const cards = [];
  const copies = L.max <= 3 ? 2 : 1;
  for (let c = 0; c < copies; c++) {
    for (const fruit of FRUITS.slice(0, L.fruits)) {
      for (let n = 1; n <= L.max; n++) cards.push({ fruit, n });
    }
  }
  for (let w = 0; w < L.wild; w++) cards.push({ wild: true });
  return cards.map((card, id) => ({ id, ...card }));
}

/** Deal the cards. The middle card is never a Sỏi card. */
export function deal(level, rand = Math.random) {
  const lv = levelOf(level);
  const L = LEVELS[lv];
  let deck = shuffle(rand, makeDeck(lv));
  const hands = [deck.slice(0, L.hand), deck.slice(L.hand, L.hand * 2)];
  deck = deck.slice(L.hand * 2);
  const first = deck.findIndex((c) => !c.wild);
  const top = deck[first];
  deck = [...deck.slice(0, first), ...deck.slice(first + 1)];
  return { level: lv, deck, pile: [top], hands, turn: KID, fruit: top.fruit, winner: null, draws: 0, drawn: null };
}

export function topCard(state) {
  return state.pile[state.pile.length - 1];
}

/** True when the card can go on the middle card. state.fruit is the fruit to match now. */
export function canPlay(state, card) {
  if (!card) return false;
  if (card.wild) return true;
  const top = topCard(state);
  if (card.fruit === state.fruit) return true;
  if (top.wild) return false;
  return LEVELS[state.level].rule === 'both' && card.n === top.n;
}

/** The cards of a player that can go on the middle card. */
export function playable(state, who) {
  return state.hands[who].filter((c) => canPlay(state, c));
}

/**
 * Put a card down. fruit is the new fruit after a Sỏi card.
 * @returns the new state. The turn goes to the other player, unless the game is at its end.
 */
export function play(state, who, cardId, fruit = null) {
  const card = state.hands[who].find((c) => c.id === cardId);
  if (!card || state.turn !== who || state.winner !== null || !canPlay(state, card)) return state;
  const hands = state.hands.map((h, i) => (i === who ? h.filter((c) => c.id !== cardId) : h));
  const next = {
    ...state,
    hands,
    pile: [...state.pile, card],
    // A card from the hand ends the time with no matching cards. A card just taken from the pile does not.
    draws: card.id === state.drawn ? state.draws : 0,
    drawn: null,
    fruit: card.wild ? (FRUITS.includes(fruit) ? fruit : FRUITS[0]) : card.fruit,
  };
  if (!hands[who].length) return { ...next, winner: who };
  return { ...next, turn: 1 - who };
}

/**
 * Take one card from the pile. When the pile is empty, the cards under the middle card become the pile.
 * @returns {{state: object, card: object|null}}
 */
export function draw(state, who, rand = Math.random) {
  let deck = state.deck;
  let pile = state.pile;
  if (!deck.length && pile.length > 1) {
    deck = shuffle(rand, pile.slice(0, -1));
    pile = pile.slice(-1);
  }
  const draws = (state.draws || 0) + 1;
  if (!deck.length) return { state: { ...state, turn: 1 - who, draws, drawn: null }, card: null };
  const card = deck[0];
  const hands = state.hands.map((h, i) => (i === who ? [...h, card] : h));
  return { state: { ...state, deck: deck.slice(1), pile, hands, draws, drawn: card.id }, card };
}

/** The turn goes to the other player, for example after a card that does not match. */
export function pass(state, who) {
  return state.turn === who ? { ...state, turn: 1 - who, drawn: null } : state;
}

/** True when the two players took a card from the pile, one after the other. */
export function stuck(state) {
  return (state.draws || 0) >= 2;
}

/** Put a new middle card from the pile, with another fruit if possible. A Sỏi card stays in the pile. */
export function newMiddle(state, rand = Math.random) {
  let deck = state.deck;
  let pile = state.pile;
  const other = (c) => !c.wild && c.fruit !== state.fruit;
  if (!deck.some(other) && pile.length > 1) {
    deck = shuffle(rand, [...deck, ...pile.slice(0, -1)]);
    pile = pile.slice(-1);
  }
  const i = deck.findIndex(other);
  if (i < 0) {
    // All the cards with another fruit are in the hands. The fruit changes, as after a Sỏi card, to a fruit
    // that the next player has. Without this, two players can give the Sỏi cards to each other forever.
    const hand = state.hands[state.turn].filter((c) => !c.wild && c.fruit !== state.fruit);
    const fruits = FRUITS.slice(0, LEVELS[state.level].fruits).filter((f) => f !== state.fruit);
    const fruit = hand.length ? bestFruit(hand, state.level) : fruits[Math.floor(rand() * fruits.length)];
    return { ...state, fruit, draws: 0, drawn: null };
  }
  const card = deck[i];
  return { ...state, deck: [...deck.slice(0, i), ...deck.slice(i + 1)], pile: [...pile, card], fruit: card.fruit, draws: 0, drawn: null };
}

/** The fruit that a player has most, for the choice after a Sỏi card. */
export function bestFruit(hand, level) {
  const fruits = FRUITS.slice(0, LEVELS[levelOf(level)].fruits);
  let best = fruits[0];
  let most = -1;
  for (const f of fruits) {
    const n = hand.filter((c) => c.fruit === f).length;
    if (n > most) {
      best = f;
      most = n;
    }
  }
  return best;
}

/**
 * The move of Sỏi: put down a card, or take a card. Sỏi does not always see a card that matches,
 * so that a young child can win too.
 * @returns {{type: 'play', card: object, fruit: string|null} | {type: 'draw'}}
 */
export function soiMove(state, rand = Math.random) {
  const options = playable(state, SOI);
  // Sỏi does not miss a card when its hand is much larger than the hand of the child. Then the game stays short.
  const behind = state.hands[SOI].length > state.hands[KID].length + 2;
  if (!options.length || (!behind && rand() > LEVELS[state.level].skill)) return { type: 'draw' };
  // A card with a fruit first. A Sỏi card stays for later.
  const plain = options.filter((c) => !c.wild);
  const card = plain.length ? plain[Math.floor(rand() * plain.length)] : options[0];
  const rest = state.hands[SOI].filter((c) => c.id !== card.id);
  return { type: 'play', card, fruit: card.wild ? bestFruit(rest, state.level) : null };
}

/** A game was good when the child made few cards that do not match. */
export function goodGame(wrong) {
  return wrong <= 2;
}
