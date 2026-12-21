// The rules of Nhảy dây (Jump the rope). Sỏi and a coconut tree hold a long rope. The rope turns,
// and when it comes down to the ground, the children jump over it. At level 4 the rope also comes
// high, at the height of the head: then the children sit down, and the rope goes over them. These
// functions do not use the DOM.

// Each level has 2 steps (see STEPS in progress.js).
export const ROPE_STEPS = Object.freeze([2, 2, 2, 2]);

// The slowest rope, as a part of the time of a turn of the round.
const SLOWEST = 1.5;

/**
 * Make a round.
 * @param {number} level 1 to 4
 * @param {number} step 1 or 2
 * @returns {{jumps: number, turnMs: number, window: number[], kinds: string, count: boolean}}
 *   jumps: the good jumps that each child makes; turnMs: the time of one turn of the rope (0: the
 *   rope stays on the ground, and each jump is good); window: the time before and after the rope
 *   touches the ground, in which a jump is good; kinds: 'low' (only a low rope), 'turns' (low and
 *   high in turn), or 'mixed' (low or high at random); count: Sỏi counts each good jump
 */
export function makeRound(level, step) {
  const two = step >= 2;
  if (level <= 1) return { jumps: two ? 6 : 4, turnMs: 0, window: [0, 0], kinds: 'low', count: false };
  if (level === 2) return { jumps: two ? 5 : 4, turnMs: two ? 2500 : 2900, window: [650, 400], kinds: 'low', count: false };
  if (level === 3) return { jumps: two ? 6 : 5, turnMs: two ? 2000 : 2300, window: [520, 350], kinds: 'low', count: true };
  return { jumps: two ? 6 : 4, turnMs: two ? 2300 : 2700, window: [600, 400], kinds: two ? 'mixed' : 'turns', count: false };
}

/**
 * The kind of the next turn of the rope: 'low' (jump) or 'high' (sit down).
 * @param {string} kinds see makeRound
 * @param {string[]} past the kinds of the turns before, the last at the end
 * @param {() => number} rand
 */
export function ropeKind(kinds, past, rand) {
  if (kinds === 'low') return 'low';
  const last = past[past.length - 1];
  if (kinds === 'turns') return last === 'low' ? 'high' : 'low';
  // Not the same kind three times in a row.
  if (past.length >= 2 && past[past.length - 2] === last) return last === 'low' ? 'high' : 'low';
  return rand() < 0.5 ? 'low' : 'high';
}

/**
 * Did a child get over (or under) the rope? The rope touches the ground at lowAt. The game looks
 * at the child at lowAt + window[1].
 * @param {'low'|'high'} kind
 * @param {number} lowAt the time when the rope is at the ground (or at the head for 'high')
 * @param {number} lastUp the last time when the child was in the air (-Infinity: never)
 * @param {number} lastDown the last time when the child sat down (-Infinity: never)
 * @param {number[]} window [before, after] in milliseconds
 */
export function cleared(kind, lowAt, lastUp, lastDown, window) {
  const from = lowAt - window[0];
  if (kind === 'low') return lastUp >= from;
  // Under a high rope: down at the time, and no jump into the rope.
  return lastDown >= from && lastUp < from;
}

/**
 * The time of the next turn. When nobody gets over the rope, it turns more slowly. When the
 * children get over it, it goes back to the time of the round.
 * @param {number} turnMs the time of the last turn
 * @param {number} baseMs the time of a turn in the round
 * @param {boolean} anyGood one child or more got over the rope
 */
export function nextTurnMs(turnMs, baseMs, anyGood) {
  if (anyGood) return Math.max(baseMs, turnMs * 0.94);
  return Math.min(baseMs * SLOWEST, turnMs * 1.12);
}

/** The most turns of a round. Then the round ends, also when a child has not made all the jumps. */
export function maxTurns(round) {
  return round.jumps * 3 + 4;
}

/**
 * The place of the rope in a turn: 0 at the top (behind the children), 0.5 at the ground (in front).
 * @returns {{height: number, front: boolean}} height from -1 (the ground) to 1 (the top)
 */
export function ropeAt(phase) {
  return { height: Math.cos(phase * 2 * Math.PI), front: phase > 0.25 && phase < 0.75 };
}
