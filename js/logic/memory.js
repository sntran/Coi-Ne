// Rules of the Memory pairs game. These functions do not use the DOM.

import { sample, shuffle } from './random.js';

export const CARD_COUNTS = { 1: 4, 2: 6, 3: 8, 4: 12 };
// Level 4 has steps: 12, then 16, then 20 cards.
export const LEVEL4_CARDS = [12, 16, 20];

/** The number of cards for a level and a step. */
export function cardCount(level, step = 1) {
  if (level >= 4) return LEVEL4_CARDS[Math.min(LEVEL4_CARDS.length, Math.max(1, step)) - 1];
  return CARD_COUNTS[level] || 4;
}

/** A board was good when the child needed few moves: two moves for each pair, and one more. */
export function goodBoard(state) {
  return state.moves <= state.cards.length + 1;
}

export const PICTURES = [
  'cat', 'dog', 'duck', 'pig', 'rabbit', 'frog', 'goldfish', 'bear', 'lion', 'chick', 'cow2', 'elephant',
  'monkey', 'butterfly', 'ladybug', 'crab', 'octopus', 'apple', 'banana', 'watermelon', 'cherries',
  'strawberry', 'grapes', 'orange', 'lotus', 'lantern',
];

export function deal(level, rand = Math.random, pool = PICTURES, step = 1) {
  const count = cardCount(level, step);
  const pics = sample(rand, pool, count / 2);
  const cards = shuffle(rand, [...pics, ...pics]).map((pic, i) => ({ id: i, pic, matched: false }));
  return { cards, open: [], moves: 0 };
}

/**
 * Turn over one card.
 * @returns {{state: object, event: 'first'|'match'|'mismatch'|'ignored', done: boolean}}
 */
export function flip(state, index) {
  const card = state.cards[index];
  if (!card || card.matched || state.open.includes(index) || state.open.length >= 2) {
    return { state, event: 'ignored', done: isDone(state) };
  }
  const open = [...state.open, index];
  if (open.length === 1) return { state: { ...state, open }, event: 'first', done: false };
  const [a, b] = open;
  const moves = state.moves + 1;
  if (state.cards[a].pic === state.cards[b].pic) {
    const cards = state.cards.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
    const next = { cards, open: [], moves };
    return { state: next, event: 'match', done: isDone(next) };
  }
  return { state: { ...state, open, moves }, event: 'mismatch', done: false };
}

/** Turn the two open cards back after a mismatch. */
export function closeOpen(state) {
  return { ...state, open: [] };
}

export function isDone(state) {
  return state.cards.every((c) => c.matched);
}

/** Columns for a grid of cards. */
export function columns(count, landscape = false) {
  if (count <= 4) return 2;
  if (count === 6) return landscape ? 3 : 2;
  if (count === 8) return landscape ? 4 : 2;
  if (count === 16) return landscape ? 6 : 4;
  if (count === 20) return landscape ? 7 : 4;
  return landscape ? 4 : 3;
}
