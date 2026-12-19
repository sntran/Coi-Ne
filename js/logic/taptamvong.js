// Rules of Tập tầm vông. These functions do not use the DOM.
// Level 1: Sỏi hides a small thing in one of 2 hands.
// Level 2: Sỏi shows the hand with the thing, then moves the hands.
// Level 3: Sỏi puts the thing under one of 3 cups, then moves the cups.
// A higher step has more moves, and faster moves. Step 4 of level 3 has 4 cups.

// For each step of levels 2 and 3: the number of moves (smallest, largest), and the time of one move in ms.
export const MOVES = {
  2: [{ swaps: [1, 1], ms: 900 }, { swaps: [1, 2], ms: 750 }, { swaps: [2, 3], ms: 600 }],
  3: [
    { swaps: [2, 3], ms: 750 },
    { swaps: [3, 4], ms: 650 },
    { swaps: [4, 5], ms: 550 },
    { swaps: [4, 6], ms: 550, cups: 4 },
  ],
};

import { randInt } from './random.js';

/** Swap the things in two places. Return the new place of the thing that was at start. */
export function applySwaps(start, swaps) {
  let pos = start;
  for (const [a, b] of swaps) {
    if (pos === a) pos = b;
    else if (pos === b) pos = a;
  }
  return pos;
}

export function makeRound(level, rand = Math.random, step = 1) {
  const list = MOVES[Math.min(3, level)];
  const rule = list ? list[Math.min(list.length, Math.max(1, step)) - 1] : null;
  const count = rule?.cups || (level >= 3 ? 3 : 2);
  const start = randInt(rand, 0, count - 1);
  const swaps = [];
  if (level >= 2) {
    const n = randInt(rand, rule.swaps[0], rule.swaps[1]);
    for (let i = 0; i < n; i++) {
      const a = randInt(rand, 0, count - 1);
      let b = randInt(rand, 0, count - 2);
      if (b >= a) b += 1;
      swaps.push([a, b]);
    }
  }
  return {
    level,
    count,
    moveMs: rule ? rule.ms : 750,
    cups: level >= 3,
    showStart: level >= 2,
    start,
    swaps,
    answer: applySwaps(start, swaps),
  };
}

export function isCorrect(round, choice) {
  return choice === round.answer;
}
