// Rules of the Go fish game (Câu cá). These functions do not use the DOM.
//
// Each animal has two cards. Two cards of the same animal make a pair, and the pair goes down.
// In a turn, a player asks the other player for an animal of a card in the hand.
// - The other player has it: the other player gives the card, and the player asks again.
// - The other player does not have it: "Đi câu!" The player takes a card from the pond.
//   If the card is the animal that the player asked for, the player asks again.
//   If not, the turn goes to the other player.
// A player with no cards takes a card from the pond. The game ends when all the cards are in pairs.

import { shuffle, sample } from './random.js';

export const KID = 0;
export const SOI = 1;

// Animals that live in a pond or at a pond. An animal of the sea is not in this list.
export const ANIMALS = ['fish', 'crab', 'shrimp', 'turtle', 'duck', 'frog', 'snail', 'swan', 'otter'];

// Each level: the number of animals, and the cards in a hand. At level 3, Sỏi remembers the
// animals that the child asked for.
export const LEVELS = {
  1: { kinds: 4, hand: 3, memory: false },
  2: { kinds: 6, hand: 4, memory: false },
  3: { kinds: 8, hand: 5, memory: true },
};

export function levelOf(level) {
  return Math.min(3, Math.max(1, Math.floor(Number(level) || 1)));
}

/** Take the pairs out of a hand. */
function layPairs(hand, pairs) {
  const out = [];
  const newPairs = [...pairs];
  for (const card of hand) {
    const i = out.findIndex((c) => c.kind === card.kind);
    if (i >= 0) {
      out.splice(i, 1);
      newPairs.push(card.kind);
    } else out.push(card);
  }
  return { hand: out, pairs: newPairs };
}

function withPairs(state, who) {
  const r = layPairs(state.hands[who], state.pairs[who]);
  return {
    ...state,
    hands: state.hands.map((h, i) => (i === who ? r.hand : h)),
    pairs: state.pairs.map((p, i) => (i === who ? r.pairs : p)),
  };
}

export function deal(level, rand = Math.random) {
  const lv = levelOf(level);
  const L = LEVELS[lv];
  const kinds = sample(rand, ANIMALS, L.kinds);
  let pond = shuffle(rand, kinds.flatMap((kind) => [0, 1].map((k) => ({ id: `${kind}-${k}`, kind }))));
  const hands = [pond.slice(0, L.hand), pond.slice(L.hand, L.hand * 2)];
  pond = pond.slice(L.hand * 2);
  let state = { level: lv, kinds, pond, hands, pairs: [[], []], turn: KID, asked: [] };
  state = withPairs(withPairs(state, KID), SOI);
  return state;
}

export function has(state, who, kind) {
  return state.hands[who].some((c) => c.kind === kind);
}

/**
 * The player asks the other player for an animal.
 * @returns {{state: object, got: boolean}} got is true when the other player gave a card.
 *   Then the pair goes down, and the player asks again.
 */
export function ask(state, who, kind) {
  const other = 1 - who;
  let asked = state.asked;
  // Sỏi remembers that the child has this animal.
  if (who === KID && !asked.includes(kind)) asked = [...asked, kind];
  const i = state.hands[other].findIndex((c) => c.kind === kind);
  if (i < 0) return { state: { ...state, asked }, got: false };
  const card = state.hands[other][i];
  const hands = state.hands.map((h, k) => {
    if (k === other) return h.filter((_, j) => j !== i);
    if (k === who) return [...h, card];
    return h;
  });
  // The child gave this animal away, so the child does not have it now.
  if (who === SOI) asked = asked.filter((a) => a !== kind);
  if (who === KID) asked = asked.filter((a) => a !== kind);
  return { state: withPairs({ ...state, hands, asked }, who), got: true };
}

/**
 * The player takes a card from the pond.
 * @returns {{state: object, card: object|null, lucky: boolean}} lucky is true when the card is the
 *   animal that the player asked for. Then the player asks again. If not, the turn goes to the
 *   other player.
 */
export function goFish(state, who, wanted = null) {
  if (!state.pond.length) return { state: { ...state, turn: 1 - who }, card: null, lucky: false };
  const card = state.pond[0];
  const hands = state.hands.map((h, k) => (k === who ? [...h, card] : h));
  const lucky = wanted !== null && card.kind === wanted;
  const next = withPairs({ ...state, pond: state.pond.slice(1), hands }, who);
  return { state: lucky ? next : { ...next, turn: 1 - who }, card, lucky };
}

/** True when all the cards are in pairs. */
export function isDone(state) {
  return state.pairs[KID].length + state.pairs[SOI].length === state.kinds.length;
}

/** A player with no cards takes a card from the pond, if there is one. */
export function mustFish(state, who) {
  return !state.hands[who].length && state.pond.length > 0;
}

/**
 * The animal that Sỏi asks for. At level 3, Sỏi asks first for an animal that the child asked for
 * before, because the child has it.
 */
export function soiAsks(state, rand = Math.random) {
  const hand = state.hands[SOI];
  if (!hand.length) return null;
  if (LEVELS[state.level].memory) {
    const known = hand.find((c) => state.asked.includes(c.kind));
    if (known) return known.kind;
  }
  return hand[Math.floor(rand() * hand.length)].kind;
}

/** A game was good when the child made few mistakes. */
export function goodGame(mistakes) {
  return mistakes <= 2;
}
