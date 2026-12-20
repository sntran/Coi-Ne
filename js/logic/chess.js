// Rules of the Cờ vua (chess) puzzles. These functions do not use the DOM.
// The child learns how each chess piece moves. The board is small: 5 x 5 squares.
// A square is a number: row * n + column. Row 0 is at the top.
//
// Level 1: a rook, a bishop, a king or a queen picks up stars. Each star is one move away.
// Level 2: the knight comes too, with more stars.
// Level 3: rocks block the way, and the stars must be picked up in the fewest moves.
// Level 4: which piece can take the black pawn? Only one piece can.

export const SIZE = 5;
export const PIECES = ['rook', 'bishop', 'king', 'queen', 'knight'];

const LINES = {
  rook: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  bishop: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
};
LINES.queen = [...LINES.rook, ...LINES.bishop];
const STEPS = {
  king: [...LINES.queen],
  knight: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]],
};

/**
 * The squares that a piece can go to. `blocked` has the squares that stop the piece (rocks and
 * friends). A sliding piece also stops on a square in `stops` (an enemy that it can take).
 */
export function moves(piece, from, { n = SIZE, blocked = new Set(), stops = new Set() } = {}) {
  const r0 = Math.floor(from / n);
  const c0 = from % n;
  const out = [];
  const inside = (r, c) => r >= 0 && r < n && c >= 0 && c < n;
  if (LINES[piece]) {
    for (const [dr, dc] of LINES[piece]) {
      let r = r0 + dr;
      let c = c0 + dc;
      while (inside(r, c)) {
        const sq = r * n + c;
        if (blocked.has(sq)) break;
        out.push(sq);
        if (stops.has(sq)) break;
        r += dr;
        c += dc;
      }
    }
  } else {
    for (const [dr, dc] of STEPS[piece]) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (inside(r, c) && !blocked.has(r * n + c)) out.push(r * n + c);
    }
  }
  return out.sort((a, b) => a - b);
}

export function canMove(piece, from, to, opts) {
  return moves(piece, from, opts).includes(to);
}

const pick = (list, rand) => list[Math.floor(rand() * list.length)];

/**
 * The fewest moves to pick up all the stars, in any order. Null if a star cannot be reached.
 * A star is picked up when the piece stops on it.
 */
export function fewestMoves(piece, from, stars, { n = SIZE, blocked = new Set() } = {}) {
  const all = (1 << stars.length) - 1;
  const index = new Map(stars.map((s, i) => [s, i]));
  const key = (sq, mask) => sq * 64 + mask;
  const seen = new Set([key(from, 0)]);
  let layer = [[from, 0]];
  for (let depth = 0; layer.length; depth++) {
    const next = [];
    for (const [sq, mask] of layer) {
      if (mask === all) return depth;
      for (const to of moves(piece, sq, { n, blocked })) {
        const m = index.has(to) ? mask | (1 << index.get(to)) : mask;
        if (seen.has(key(to, m))) continue;
        seen.add(key(to, m));
        next.push([to, m]);
      }
    }
    layer = next;
  }
  return null;
}

/** A round with stars. See the levels at the top of this file. */
export function starRound(level, rand = Math.random) {
  const n = SIZE;
  const pieces = level <= 1 ? ['rook', 'bishop', 'king', 'queen'] : level === 2 ? ['knight', 'knight', 'rook', 'bishop', 'king', 'queen'] : PIECES;
  for (;;) {
    const piece = pick(pieces, rand);
    const start = Math.floor(rand() * n * n);
    if (level <= 2) {
      // Each star is one move from the last star, so the child can always see the next step.
      const count = level <= 1 ? 2 : 3;
      const stars = [];
      let at = start;
      for (let k = 0; k < count; k++) {
        const options = moves(piece, at).filter((s) => s !== start && !stars.includes(s));
        if (!options.length) break;
        at = pick(options, rand);
        stars.push(at);
      }
      if (stars.length === count) return { level, n, piece, start, stars, rocks: [], limit: null };
      continue;
    }
    const free = () => Math.floor(rand() * n * n);
    const rocks = new Set();
    while (rocks.size < 3) {
      const s = free();
      if (s !== start) rocks.add(s);
    }
    const stars = [];
    while (stars.length < 2) {
      const s = free();
      if (s !== start && !rocks.has(s) && !stars.includes(s)) stars.push(s);
    }
    const limit = fewestMoves(piece, start, stars, { n, blocked: rocks });
    // The fewest moves is 3 or 4: one star at least needs more than one move.
    if (limit === null || limit < 3 || limit > 4) continue;
    return { level, n, piece, start, stars, rocks: [...rocks].sort((a, b) => a - b), limit };
  }
}

/**
 * A round of level 4: two or three white pieces and one black pawn. Exactly one white piece can
 * take the pawn in one move.
 */
export function takeRound(rand = Math.random) {
  const n = SIZE;
  for (;;) {
    const count = rand() < 0.5 ? 2 : 3;
    const kinds = [];
    while (kinds.length < count) {
      const k = pick(PIECES, rand);
      if (!kinds.includes(k)) kinds.push(k);
    }
    const used = new Set();
    const place = () => {
      for (;;) {
        const s = Math.floor(rand() * n * n);
        if (!used.has(s)) { used.add(s); return s; }
      }
    };
    const pawn = place();
    const whites = kinds.map((piece) => ({ piece, at: place() }));
    const takers = whites.filter((w) => canTake(w, pawn, whites, n));
    if (takers.length === 1) return { level: 4, n, whites, pawn, taker: whites.indexOf(takers[0]) };
  }
}

/** True when a white piece can take the pawn. The other white pieces block the way. */
export function canTake(white, pawn, whites, n = SIZE) {
  const blocked = new Set(whites.filter((w) => w !== white).map((w) => w.at));
  return canMove(white.piece, white.at, pawn, { n, blocked, stops: new Set([pawn]) });
}

/** Move a piece in a star round. It picks up a star on its new square. */
export function stepTo(state, to) {
  const blocked = new Set(state.rocks);
  if (!canMove(state.piece, state.at, to, { n: state.n, blocked })) return { ok: false, state };
  const got = state.stars.includes(to) && !state.picked.includes(to);
  const next = { ...state, at: to, used: state.used + 1, picked: got ? [...state.picked, to] : state.picked };
  const done = next.picked.length === next.stars.length;
  const out = next.limit !== null && !done && next.used >= next.limit;
  return { ok: true, state: next, got, done, out };
}

export function startState(round) {
  return { ...round, at: round.start, used: 0, picked: [] };
}
