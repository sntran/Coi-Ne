// Rules of Cờ vây (Go) for the castle puzzles. These functions do not use the DOM.
// The rules and the solver come from Tower Go (github.com/sntran/Go).
//
// A stone is a tower. Towers that touch up, down, left or right make one fort.
// The empty points next to a fort are its roads (liberties). A fort with no road falls (capture).
// Rules: a move with no road is not allowed (suicide), unless it captures. Simple ko: a player
// cannot take back one tower at once on the point where it fell.
//
// A board is { n, s, ko }: n is the size, s is an array of n * n points ('' empty, 'b' blue,
// 'r' red), and ko is the point where a take-back is not allowed now (or -1).
// A point is a number: row * n + column. Row 0 is at the top.

export const BLUE = 'b';
export const RED = 'r';

export function other(color) {
  return color === BLUE ? RED : BLUE;
}

export function makeBoard(n, blue = [], red = []) {
  const s = new Array(n * n).fill('');
  for (const p of blue) s[p] = BLUE;
  for (const p of red) s[p] = RED;
  return { n, s, ko: -1 };
}

export function point(n, row, col) {
  return row * n + col;
}

export function neighbors(n, p) {
  const r = Math.floor(p / n);
  const c = p % n;
  const out = [];
  if (r > 0) out.push(p - n);
  if (r < n - 1) out.push(p + n);
  if (c > 0) out.push(p - 1);
  if (c < n - 1) out.push(p + 1);
  return out;
}

/** The fort at a point: its color, its towers, and its roads. Null for an empty point. */
export function group(board, p) {
  const color = board.s[p];
  if (!color) return null;
  const stones = [p];
  const seen = new Set(stones);
  const libs = new Set();
  for (let i = 0; i < stones.length; i++) {
    for (const q of neighbors(board.n, stones[i])) {
      if (seen.has(q)) continue;
      if (board.s[q] === color) {
        seen.add(q);
        stones.push(q);
      } else if (!board.s[q]) libs.add(q);
    }
  }
  return { color, stones: stones.sort((a, b) => a - b), libs: [...libs].sort((a, b) => a - b) };
}

export function libertyCount(board, p) {
  const g = group(board, p);
  return g ? g.libs.length : 0;
}

/** All the forts of one color. */
export function groups(board, color) {
  const seen = new Set();
  const out = [];
  board.s.forEach((c, p) => {
    if (c !== color || seen.has(p)) return;
    const g = group(board, p);
    g.stones.forEach((q) => seen.add(q));
    out.push(g);
  });
  return out;
}

/**
 * Put a tower of a color on a point.
 * @returns {{ok: true, board: object, captured: number[]} | {ok: false, why: string}}
 *   why is 'occupied', 'ko' or 'suicide'.
 */
export function play(board, color, p) {
  if (p === 'pass') return { ok: true, board: { ...board, ko: -1 }, captured: [] };
  if (p < 0 || p >= board.s.length) return { ok: false, why: 'off' };
  if (board.s[p]) return { ok: false, why: 'occupied' };
  if (p === board.ko) return { ok: false, why: 'ko' };
  const s = board.s.slice();
  s[p] = color;
  const next = { n: board.n, s, ko: -1 };
  const captured = [];
  for (const q of neighbors(board.n, p)) {
    if (s[q] !== other(color)) continue;
    const g = group(next, q);
    if (g.libs.length === 0) {
      for (const x of g.stones) {
        s[x] = '';
        captured.push(x);
      }
    }
  }
  const mine = group(next, p);
  if (mine.libs.length === 0) return { ok: false, why: 'suicide' };
  // Simple ko: one tower took one tower, and the new tower has one road. Then the other
  // player cannot take back at once.
  if (captured.length === 1 && mine.stones.length === 1 && mine.libs.length === 1) next.ko = captured[0];
  return { ok: true, board: next, captured: captured.sort((a, b) => a - b) };
}

export function isLegal(board, color, p) {
  return play(board, color, p).ok;
}

// The enemy forts next to the target with this many roads or fewer are part of the fight.
const COUNTER_LIBS = 3;

/**
 * The moves near a fight, in the order that the search tries them: the roads of the target,
 * the roads of weak enemy forts next to it, the roads of these roads, and the roads of weak
 * friend forts that touch a road of the target.
 */
export function candidates(board, target) {
  const g = typeof target === 'number' ? group(board, target) : target;
  if (!g) return [];
  const n = board.n;
  const enemy = other(g.color);
  const second = [];
  for (const l of g.libs) for (const q of neighbors(n, l)) if (!board.s[q]) second.push(q);
  const weak = (color, from, skip) => {
    const seen = new Set();
    const out = [];
    for (const p of from) {
      for (const q of neighbors(n, p)) {
        if (board.s[q] !== color || seen.has(q) || skip.has(q)) continue;
        const h = group(board, q);
        h.stones.forEach((x) => seen.add(x));
        if (h.libs.length <= COUNTER_LIBS) out.push(h);
      }
    }
    return out;
  };
  const enemies = weak(enemy, g.stones, new Set()).sort((a, b) => a.libs.length - b.libs.length);
  const friends = weak(g.color, g.libs, new Set(g.stones));
  const list = [...g.libs, ...enemies.flatMap((h) => h.libs), ...second.sort((a, b) => a - b), ...friends.flatMap((h) => h.libs)];
  return [...new Set(list)];
}

function ordered(board, color, moves, target, up) {
  const out = [];
  for (const m of moves) {
    const r = play(board, color, m);
    if (r.ok) out.push({ move: m, board: r.board, libs: libertyCount(r.board, target) });
  }
  return out.sort((a, b) => (up ? a.libs - b.libs : b.libs - a.libs));
}

function boardKey(board, toMove, n) {
  return `${board.s.map((c) => c || '.').join('')}|${board.ko}|${toMove}|${n}`;
}

/**
 * True when the attacker can capture the fort at `target` in `n` attacker moves, with the best
 * defense. `toMove` is the color that plays next.
 * Options: passesOnly (the defender only passes), settled (a fort with this many roads has escaped).
 */
export function attackerWins(board, target, attacker, toMove, n, opts = {}, cache = new Map()) {
  const fight = { target, attacker, defender: other(attacker), passesOnly: Boolean(opts.passesOnly), settled: opts.settled ?? null };
  return search(board, fight, toMove, n, cache);
}

function search(board, fight, toMove, n, cache) {
  const key = boardKey(board, toMove, n);
  if (cache.has(key)) return cache.get(key);
  const result = compute(board, fight, toMove, n, cache);
  cache.set(key, result);
  return result;
}

function compute(board, fight, toMove, n, cache) {
  const g = group(board, fight.target);
  if (!g || g.color !== fight.defender) return true;
  const libs = g.libs.length;
  if (n === 0 || libs > n) return false;
  if (fight.settled !== null && libs >= fight.settled) return false;
  if (toMove === fight.attacker) {
    for (const m of ordered(board, fight.attacker, candidates(board, g), fight.target, true)) {
      if (isCaptured(m.board, fight.target, fight.defender)) return true;
      if (n > 1 && search(m.board, fight, fight.defender, n - 1, cache)) return true;
    }
    return false;
  }
  const moves = fight.passesOnly ? [] : ordered(board, fight.defender, candidates(board, g), fight.target, false);
  moves.push({ move: 'pass', board: { ...board, ko: -1 } });
  for (const m of moves) {
    if (!search(m.board, fight, fight.attacker, n, cache)) return false;
  }
  return true;
}

/** The smallest number of attacker moves (1 to max) that captures the fort, or null. */
export function movesToCapture(board, target, attacker, toMove, max, opts = {}) {
  const cache = new Map();
  for (let n = 1; n <= max; n++) {
    if (attackerWins(board, target, attacker, toMove, n, opts, cache)) return n;
  }
  return null;
}

export function isCaptured(board, target, defender) {
  return board.s[target] !== defender;
}

// Goals. Blue always plays first.
//   capture: Blue must capture the red fort at target in `moves` blue moves.
//   escape: Red can capture the blue fort at target in `moves` red moves. Blue must save it.
// An escape move must be good also after the move limit: Red must not capture the fort in
// DEEP more moves. In these deep checks, a fort with SETTLED roads has escaped.
export const DEEP = 6;
export const SETTLED = 5;
// The extra red moves of the line that shows why a blue move was wrong.
export const PUNISH_DEEP = 3;

/** True when a blue move keeps the goal reachable. `left` is the count before the move. */
export function isGoodMove(goal, board, left, p) {
  const r = play(board, BLUE, p);
  if (!r.ok) return false;
  const next = r.board;
  if (goal.type === 'capture') {
    return isCaptured(next, goal.target, RED) || (left > 1 && attackerWins(next, goal.target, BLUE, RED, left - 1));
  }
  return !isCaptured(next, goal.target, BLUE)
    && !attackerWins(next, goal.target, RED, RED, left)
    && !attackerWins(next, goal.target, RED, RED, left + DEEP, { settled: SETTLED });
}

/** The good blue moves on the board. */
export function goodMoves(goal, board, left) {
  const out = [];
  board.s.forEach((c, p) => {
    if (!c && isGoodMove(goal, board, left, p)) out.push(p);
  });
  return out;
}

/** The count of moves left after a blue move, and after a red move. */
export function afterBlue(goal, left) {
  return goal.type === 'capture' ? left - 1 : left;
}

export function afterRed(goal, left) {
  return goal.type === 'capture' ? left : Math.max(left - 1, 0);
}

/** True when the goal is reached after a good blue move. `left` is the count after the move. */
export function isReached(goal, board, left) {
  if (goal.type === 'capture') return isCaptured(board, goal.target, RED);
  return !isCaptured(board, goal.target, BLUE)
    && (left === 0 || !attackerWins(board, goal.target, RED, RED, left, { passesOnly: true }));
}

function best(scored) {
  let top = null;
  for (const x of scored) {
    if (!top || compare(x.score, top.score) > 0) top = x;
  }
  return top ? top.move : 'pass';
}

function compare(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

/**
 * The best red move. `left` is the count before the move.
 * In a capture puzzle, Red defends: it escapes if it can, and else it makes the capture as long
 * as possible. In an escape puzzle, Red attacks: it captures as fast as it can, and else it takes
 * away the most roads. `horizon` is the most red moves after this one that the capture can take.
 */
export function redMove(goal, board, left, horizon = Math.max(left - 1, 0)) {
  const scored = [];
  if (goal.type === 'capture') {
    for (const move of [...candidates(board, goal.target), 'pass']) {
      const r = play(board, RED, move);
      if (!r.ok) continue;
      const need = left > 0 ? movesToCapture(r.board, goal.target, BLUE, BLUE, left) : null;
      scored.push({ move, score: [need ?? 100, libertyCount(r.board, goal.target), r.captured.length, move === 'pass' ? 0 : 1] });
    }
    return best(scored);
  }
  for (const move of candidates(board, goal.target)) {
    const r = play(board, RED, move);
    if (!r.ok) continue;
    const need = isCaptured(r.board, goal.target, BLUE)
      ? 0
      : movesToCapture(r.board, goal.target, RED, BLUE, horizon, { settled: SETTLED });
    const safe = libertyCount(r.board, move);
    scored.push({ move, score: [-(need ?? 100), -libertyCount(r.board, goal.target), Math.min(safe, 3)] });
  }
  return best(scored);
}

/** In a lost escape puzzle, the blue move that resists for the longest time. */
export function blueResist(goal, board, left) {
  const scored = [];
  for (const move of candidates(board, goal.target)) {
    const r = play(board, BLUE, move);
    if (!r.ok || isCaptured(r.board, goal.target, BLUE)) continue;
    const need = movesToCapture(r.board, goal.target, RED, RED, left, { settled: SETTLED }) ?? 100;
    scored.push({ move, score: [need, libertyCount(r.board, goal.target)] });
  }
  return best(scored);
}

/**
 * The moves that show why a blue move was wrong. `board` is the board after the wrong move, and
 * `left` is the count after it. In a capture puzzle, Red escapes with one move. In an escape
 * puzzle, Red attacks until the fort falls, and Blue resists.
 * @returns {Array<{color: string, move: number|'pass'}>}
 */
export function punishLine(goal, board, left) {
  if (goal.type === 'capture') return [{ color: RED, move: redMove(goal, board, left) }];
  const line = [];
  let b = board;
  // A short look ahead is enough to show the fall, and it is fast on a phone.
  let h = left + PUNISH_DEEP;
  for (let budget = 12; budget > 0 && h > 0; budget--) {
    const red = redMove(goal, b, h, h - 1);
    if (red === 'pass') break;
    b = play(b, RED, red).board;
    line.push({ color: RED, move: red });
    h -= 1;
    if (isCaptured(b, goal.target, BLUE) || h === 0) break;
    const blue = blueResist(goal, b, h);
    if (blue === 'pass') break;
    b = play(b, BLUE, blue).board;
    line.push({ color: BLUE, move: blue });
  }
  return line;
}

/** The forts with one road left. They shake to warn the child. */
export function inDanger(board) {
  const out = [];
  for (const color of [BLUE, RED]) {
    for (const g of groups(board, color)) if (g.libs.length === 1) out.push(...g.stones);
  }
  return out.sort((a, b) => a - b);
}

// Level 1: one red tower stands alone. Red does not move. The child builds on all of its roads.
export function surroundRound(n = 5, rand = Math.random, kind = null) {
  const kinds = ['corner', 'edge', 'middle'];
  const k = kind || kinds[Math.floor(rand() * kinds.length)];
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const last = n - 1;
  let row;
  let col;
  if (k === 'corner') {
    [row, col] = pick([[0, 0], [0, last], [last, 0], [last, last]]);
  } else if (k === 'edge') {
    const i = 1 + Math.floor(rand() * (n - 2));
    [row, col] = pick([[0, i], [last, i], [i, 0], [i, last]]);
  } else {
    row = 1 + Math.floor(rand() * (n - 2));
    col = 1 + Math.floor(rand() * (n - 2));
  }
  const target = point(n, row, col);
  return { kind: k, board: makeBoard(n, [], [target]), goal: { type: 'surround', target } };
}

/**
 * The puzzles of one level. Level 1 has no puzzle list (see surroundRound).
 * Levels 2 to 4 have a board of 5 x 5. Level 2: catch a red tower in 1 move. Level 3: save the
 * blue fort in 1 move. Level 4: catch or save in 2 or 3 moves.
 * Levels 5 and 6 have a board of 7 x 7. Level 5: catch or save in 1 or 2 moves.
 * Level 6: catch or save in 3 moves, with ladders and nets. Some nets do not show the roads.
 */
export function levelPuzzles(bank, level) {
  if (level <= 1) return [];
  const small = bank.filter((p) => p.size === 5);
  const large = bank.filter((p) => p.size === 7);
  if (level === 2) return small.filter((p) => p.goal.type === 'capture' && p.goal.moves === 1);
  if (level === 3) return small.filter((p) => p.goal.type === 'escape' && p.goal.moves === 1);
  if (level === 4) return small.filter((p) => p.goal.moves >= 2);
  if (level === 5) return large.filter((p) => p.goal.moves <= 2);
  return large.filter((p) => p.goal.moves >= 3);
}

/** The start board of a puzzle from the bank. */
export function puzzleBoard(p) {
  return makeBoard(p.size, p.blue, p.red);
}
