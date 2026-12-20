// Rules of Nhảy lò cò (hopscotch). These functions do not use the DOM.
// The child throws the pebble onto a square. Then the child hops on the squares 1 to 8 in order,
// and jumps over the square with the pebble.
// Level 1: hop up to 8. Level 2: hop up to 8, then back down to 1.
// Step 1 of level 1 shows the next square. Step 2 shows it only after a mistake.
// Step 2 of level 2 is the real rule: on the way back, the child picks up the pebble
// from the square before it, and then hops on the square of the pebble.

/** The place in the path where the child picks up the pebble. */
export const PICK = 'pick';

import { randInt } from './random.js';

export const SQUARES = 8;
// The rows of the board, from the bottom to the top.
export const ROWS = [[1], [2], [3], [4, 5], [6], [7, 8]];

export function makeRound(level, rand = Math.random, step = 1) {
  return {
    level,
    pebble: randInt(rand, 1, SQUARES),
    hint: level < 2 && step < 2,
    pick: level >= 2 && step >= 2,
  };
}

/** The squares to hop on, in order. PICK is the place where the child picks up the pebble. */
export function hopPath(round) {
  const up = [];
  for (let n = 1; n <= SQUARES; n++) if (n !== round.pebble) up.push(n);
  if (round.level < 2) return up;
  if (!round.pick) return [...up, ...up.slice(0, -1).reverse()];
  const top = up[up.length - 1];
  const back = round.pebble > top ? [PICK] : [];
  for (let n = top - 1; n >= 1; n--) {
    if (n === round.pebble) back.push(PICK);
    back.push(n);
  }
  return [...up, ...back];
}

/**
 * The child taps a square.
 * @returns {{step: number, event: 'hop'|'done'|'pebble'|'pick'|'wrong'}}
 *   pick: the child picked up the pebble. pebble: the child must jump over the pebble.
 */
export function hop(round, step, square) {
  const path = hopPath(round);
  if (path[step] === PICK) {
    if (square === round.pebble) return { step: step + 1, event: 'pick' };
    return { step, event: 'wrong' };
  }
  const picked = path.slice(0, step).includes(PICK);
  if (square === round.pebble && !picked) return { step, event: 'pebble' };
  if (square !== path[step]) return { step, event: 'wrong' };
  return { step: step + 1, event: step + 1 === path.length ? 'done' : 'hop' };
}
