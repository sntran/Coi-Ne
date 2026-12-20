// Rules of the Cờ vua (chess) puzzles. These functions do not use the DOM.
// The child learns chess one idea at a time, on a small board of 5 x 5 squares.
// A square is a number: row * n + column. Row 0 is at the top.
//
// Each level is one idea, and each level has 3 steps from easy to hard (CHESS_STEPS):
// Level 1: a rook, a bishop, a king or a queen picks up stars. Each star is one move away.
//   Step 1: 1 star. Step 2: 2 stars. Step 3: 3 stars.
// Level 2: the knight. Step 1: a knight, 2 stars. Step 2: any piece, 3 stars. Step 3: a knight, 4 stars.
// Level 3: rocks block the way, and the stars must be picked up in the fewest moves.
//   Step 1: 2 rocks, 3 moves. Step 2: 3 rocks, 3 or 4 moves. Step 3: 3 rocks, 3 stars, 4 or 5 moves.
// Level 4: which piece can take the black pawn? Only one piece can. Step 1: 2 pieces. Step 2: 3. Step 3: 4.
// Level 5: one piece takes all the black pawns in the fewest moves. A pawn stops a sliding piece.
//   Step 1: 2 pawns. Step 2: 3 pawns. Step 3: 3 pawns and 2 rocks.
// Level 6: the king walks to the star, and it does not go to a square that a black piece can take.
//   Step 1: 1 black piece. Step 2: 2 black pieces. Step 3: 3 black pieces and 2 stars.
// Level 7: check. Move a white piece so that it can take the black king on the next move.
//   Step 1: 1 white piece. Step 2: 2 white pieces. Step 3: 3 white pieces and rocks, few good moves.
// Level 8: checkmate in one move. The black king is in check and has no square to go to.
//   Step 1: king and queen. Step 2: king and rook. Step 3: king and two pieces, one good move.

export const SIZE = 5;
export const PIECES = ['rook', 'bishop', 'king', 'queen', 'knight'];
export const CHESS_STEPS = [3, 3, 3, 3, 3, 3, 3, 3];

const LINES = {
  rook: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  bishop: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
};
LINES.queen = [...LINES.rook, ...LINES.bishop];
const JUMPS = {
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
    for (const [dr, dc] of JUMPS[piece]) {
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

/** Some different kinds of pieces. */
function kinds(list, count, rand) {
  const out = [];
  while (out.length < count) {
    const k = pick(list, rand);
    if (!out.includes(k)) out.push(k);
  }
  return out;
}

/** A free square, not in `used`. It adds the square to `used`. */
function place(used, n, rand, ok = () => true) {
  for (let tries = 0; tries < 200; tries++) {
    const s = Math.floor(rand() * n * n);
    if (!used.has(s) && ok(s)) {
      used.add(s);
      return s;
    }
  }
  return -1;
}

/**
 * The fewest moves to pick up all the stars, in any order. Null if a star cannot be reached.
 * A star is picked up when the piece stops on it.
 * Options: blocked (rocks and black pieces), avoid (squares that the piece must not go to), and
 * takes (the stars are black pawns: a sliding piece stops on a pawn, and a taken pawn goes away).
 */
export function fewestMoves(piece, from, stars, { n = SIZE, blocked = new Set(), avoid = new Set(), takes = false } = {}) {
  const all = (1 << stars.length) - 1;
  const index = new Map(stars.map((s, i) => [s, i]));
  const key = (sq, mask) => sq * 1024 + mask;
  const seen = new Set([key(from, 0)]);
  let layer = [[from, 0]];
  for (let depth = 0; layer.length; depth++) {
    const next = [];
    for (const [sq, mask] of layer) {
      if (mask === all) return depth;
      const stops = takes ? new Set(stars.filter((_, i) => !(mask & (1 << i)))) : new Set();
      for (const to of moves(piece, sq, { n, blocked, stops })) {
        if (avoid.has(to)) continue;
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

/**
 * The squares that some pieces can take, and the first piece that can take each one.
 * A piece stops on the first square that has something on it (it can take or guard it).
 * @param {{piece: string, at: number}[]} list
 * @param {Set<number>} [others] more squares that stop a sliding piece (rocks).
 * @returns {Map<number, number>} square to the index of the piece in the list.
 */
export function attackMap(list, n = SIZE, others = new Set()) {
  const out = new Map();
  list.forEach((p, i) => {
    const stops = new Set([...others, ...list.filter((q) => q !== p).map((q) => q.at)]);
    for (const sq of moves(p.piece, p.at, { n, stops })) if (!out.has(sq)) out.set(sq, i);
  });
  return out;
}

// Star rounds: levels 1 to 3 (stars), 5 (pawns), and 6 (safe king walk) -------------------------

/** A round with stars: levels 1 to 3. See the levels at the top of this file. */
export function starRound(level, rand = Math.random, step = 1) {
  const n = SIZE;
  let pieces = ['rook', 'bishop', 'king', 'queen'];
  if (level === 2) pieces = step === 2 ? ['knight', 'knight', 'rook', 'bishop', 'king', 'queen'] : ['knight'];
  if (level >= 3) pieces = PIECES;
  for (;;) {
    const piece = pick(pieces, rand);
    const start = Math.floor(rand() * n * n);
    if (level <= 2) {
      // Each star is one move from the last star, so the child can always see the next step.
      const count = level <= 1 ? step : step + 1;
      const stars = [];
      let at = start;
      for (let k = 0; k < count; k++) {
        const options = moves(piece, at).filter((s) => s !== start && !stars.includes(s));
        if (!options.length) break;
        at = pick(options, rand);
        stars.push(at);
      }
      if (stars.length === count) return { mode: 'stars', level, step, n, piece, start, stars, rocks: [], guards: [], limit: null };
      continue;
    }
    const [rockCount, starCount, low, high] = [[2, 2, 3, 3], [3, 2, 3, 4], [3, 3, 4, 5]][step - 1];
    const used = new Set([start]);
    const rocks = Array.from({ length: rockCount }, () => place(used, n, rand));
    const stars = Array.from({ length: starCount }, () => place(used, n, rand));
    const limit = fewestMoves(piece, start, stars, { n, blocked: new Set(rocks) });
    // One star at least needs more than one move.
    if (limit === null || limit < low || limit > high) continue;
    return { mode: 'stars', level, step, n, piece, start, stars, rocks: rocks.sort((a, b) => a - b), guards: [], limit };
  }
}

/** Level 5: one white piece takes all the black pawns in the fewest moves. */
export function pawnRound(step = 1, rand = Math.random) {
  const n = SIZE;
  const [count, rockCount, low, high] = [[2, 0, 2, 3], [3, 0, 3, 4], [3, 2, 4, 5]][step - 1];
  for (;;) {
    const piece = pick(['rook', 'bishop', 'queen', 'knight', 'rook', 'queen'], rand);
    const used = new Set();
    const start = place(used, n, rand);
    const rocks = Array.from({ length: rockCount }, () => place(used, n, rand));
    const stars = Array.from({ length: count }, () => place(used, n, rand));
    const limit = fewestMoves(piece, start, stars, { n, blocked: new Set(rocks), takes: true });
    if (limit === null || limit < low || limit > high) continue;
    return { mode: 'pawns', level: 5, step, n, piece, start, stars, rocks: rocks.sort((a, b) => a - b), guards: [], limit };
  }
}

/** The squares that the black pieces of a safe round can take. */
export function dangerOf(round) {
  return attackMap(round.guards, round.n, new Set(round.rocks));
}

/**
 * Level 6: the white king walks to the star. It must not go to a square that a black piece can
 * take, and it cannot go to the square of a black piece. The black pieces do not move.
 */
export function safeRound(step = 1, rand = Math.random) {
  const n = SIZE;
  const [count, starCount, low, high] = [[1, 1, 2, 4], [2, 1, 3, 5], [3, 2, 4, 6]][step - 1];
  const kindsOf = step === 1 ? ['rook', 'bishop'] : ['rook', 'bishop', 'knight'];
  for (;;) {
    const used = new Set();
    const guards = Array.from({ length: count }, () => ({ piece: pick(kindsOf, rand), at: place(used, n, rand) }));
    const danger = attackMap(guards, n);
    const safe = (s) => !danger.has(s);
    const start = place(used, n, rand, safe);
    const stars = Array.from({ length: starCount }, () => place(used, n, rand, safe));
    if (start < 0 || stars.includes(-1)) continue;
    const blocked = new Set(guards.map((g) => g.at));
    const plain = fewestMoves('king', start, stars, { n, blocked });
    const limit = fewestMoves('king', start, stars, { n, blocked, avoid: new Set(danger.keys()) });
    // The danger must matter: the safe way is longer than the plain way.
    if (limit === null || plain === null || limit <= plain || limit < low || limit > high) continue;
    return { mode: 'safe', level: 6, step, n, piece: 'king', start, stars, rocks: [], guards, limit };
  }
}

export function startState(round) {
  return { guards: [], ...round, at: round.start, used: 0, picked: [] };
}

/** The squares that the piece of a star round can go to now. */
export function stateMoves(state) {
  const blocked = new Set([...state.rocks, ...state.guards.map((g) => g.at)]);
  const stops = state.mode === 'pawns' ? new Set(state.stars.filter((s) => !state.picked.includes(s))) : new Set();
  return moves(state.piece, state.at, { n: state.n, blocked, stops });
}

/**
 * Move the piece of a star round. It picks up a star (or takes a pawn) on its new square.
 * In a safe round, a square in danger is not allowed: guard is the black piece that can take it.
 */
export function stepTo(state, to) {
  if (!stateMoves(state).includes(to)) return { ok: false, state };
  if (state.mode === 'safe') {
    const danger = dangerOf(state);
    if (danger.has(to)) return { ok: false, state, guard: danger.get(to) };
  }
  const got = state.stars.includes(to) && !state.picked.includes(to);
  const next = { ...state, at: to, used: state.used + 1, picked: got ? [...state.picked, to] : state.picked };
  const done = next.picked.length === next.stars.length;
  const out = next.limit !== null && !done && next.used >= next.limit;
  return { ok: true, state: next, got, done, out };
}

// Level 4: which piece can take the pawn? ------------------------------------------------------

/**
 * A round of level 4: some white pieces and one black pawn. Exactly one white piece can take the
 * pawn in one move. The count of white pieces is the step plus 1.
 */
export function takeRound(rand = Math.random, step = 2) {
  const n = SIZE;
  const count = Math.min(PIECES.length, step + 1);
  for (;;) {
    const used = new Set();
    const pawn = place(used, n, rand);
    const whites = kinds(PIECES, count, rand).map((piece) => ({ piece, at: place(used, n, rand) }));
    const takers = whites.filter((w) => canTake(w, pawn, whites, n));
    if (takers.length === 1) return { mode: 'take', level: 4, step, n, whites, pawn, taker: whites.indexOf(takers[0]) };
  }
}

/** True when a white piece can take the pawn. The other white pieces block the way. */
export function canTake(white, pawn, whites, n = SIZE) {
  const blocked = new Set(whites.filter((w) => w !== white).map((w) => w.at));
  return canMove(white.piece, white.at, pawn, { n, blocked, stops: new Set([pawn]) });
}

// Levels 7 and 8: check and checkmate ----------------------------------------------------------

const near = (n, a, b) => Math.max(Math.abs(Math.floor(a / n) - Math.floor(b / n)), Math.abs((a % n) - (b % n))) <= 1;

/**
 * The squares that a white piece can go to in a check or mate round. It cannot go through or on
 * another piece, and it cannot take the black king. The white king cannot go next to the black king.
 */
export function legalMoves(round, i) {
  const w = round.whites[i];
  const n = round.n;
  const blocked = new Set([...round.rocks, ...round.whites.filter((x) => x !== w).map((x) => x.at), round.king]);
  return moves(w.piece, w.at, { n, blocked }).filter((sq) => !(w.piece === 'king' && near(n, sq, round.king)));
}

/** The white pieces after a move. */
export function moveWhite(round, i, to) {
  return round.whites.map((w, k) => (k === i ? { ...w, at: to } : w));
}

/** True when a white piece can take the black king. */
export function inCheck(whites, king, n = SIZE, rocks = []) {
  return attackMap(whites, n, new Set([...rocks, king])).has(king);
}

/**
 * The squares where the black king is safe after one step. It can take a white piece that no
 * other white piece guards.
 */
export function escapes(whites, king, n = SIZE, rocks = []) {
  const out = [];
  for (const sq of moves('king', king, { n, blocked: new Set(rocks) })) {
    const rest = whites.filter((w) => w.at !== sq);
    if (!attackMap(rest, n, new Set(rocks)).has(sq)) out.push(sq);
  }
  return out;
}

/**
 * What a white move does. check: the black king is in check. mate: in check, and no safe square.
 * stalemate: not in check, and no safe square (a draw). escape: a safe square for the black king.
 */
export function judgeMove(round, i, to) {
  const whites = moveWhite(round, i, to);
  const check = inCheck(whites, round.king, round.n, round.rocks);
  const safe = escapes(whites, round.king, round.n, round.rocks);
  return { whites, check, mate: check && !safe.length, stalemate: !check && !safe.length, escape: safe[0] ?? null };
}

/** All the white moves that reach the goal of the round (check or mate). */
export function goodWhiteMoves(round) {
  const out = [];
  round.whites.forEach((_, i) => {
    for (const to of legalMoves(round, i)) {
      const r = judgeMove(round, i, to);
      if (round.mode === 'check' ? r.check : r.mate) out.push({ i, to });
    }
  });
  return out;
}

/** Level 7: give check. The white pieces do not give check now. */
export function checkRound(step = 1, rand = Math.random) {
  const n = SIZE;
  const [count, rockCount, most] = [[1, 0, 99], [2, 0, 4], [3, 2, 2]][step - 1];
  for (;;) {
    const used = new Set();
    const king = place(used, n, rand);
    const rocks = Array.from({ length: rockCount }, () => place(used, n, rand));
    const whites = kinds(['rook', 'bishop', 'queen', 'knight'], count, rand).map((piece) => ({ piece, at: place(used, n, rand) }));
    const round = { mode: 'check', level: 7, step, n, whites, king, rocks: rocks.sort((a, b) => a - b) };
    if (inCheck(whites, king, n, round.rocks)) continue;
    const good = goodWhiteMoves(round);
    if (good.length >= 1 && good.length <= most) return round;
  }
}

/** Level 8: checkmate in one move. The black king is not in check now, and it can move now. */
export function mateRound(step = 1, rand = Math.random) {
  const n = SIZE;
  const sets = [[['queen']], [['rook']], [['rook', 'rook'], ['rook', 'bishop'], ['queen', 'knight'], ['rook', 'knight'], ['queen', 'bishop']]][step - 1];
  const most = step === 3 ? 1 : 2;
  const edge = [];
  for (let sq = 0; sq < n * n; sq++) {
    const r = Math.floor(sq / n);
    const c = sq % n;
    if (r === 0 || c === 0 || r === n - 1 || c === n - 1) edge.push(sq);
  }
  for (;;) {
    const used = new Set();
    // The black king is mostly on an edge. There a mate is easy to see.
    const king = rand() < 0.85 ? pick(edge, rand) : Math.floor(rand() * n * n);
    used.add(king);
    const wk = place(used, n, rand, (s) => !near(n, s, king));
    if (wk < 0) continue;
    const whites = [{ piece: 'king', at: wk }, ...pick(sets, rand).map((piece) => ({ piece, at: place(used, n, rand) }))];
    const round = { mode: 'mate', level: 8, step, n, whites, king, rocks: [] };
    if (inCheck(whites, king, n) || !escapes(whites, king, n).length) continue;
    const good = goodWhiteMoves(round);
    if (good.length >= 1 && good.length <= most) return round;
  }
}

/** A round of a level and a step. */
export function makeRound(level, step = 1, rand = Math.random) {
  const s = Math.min(3, Math.max(1, Math.floor(step) || 1));
  if (level <= 3) return starRound(level, rand, s);
  if (level === 4) return takeRound(rand, s);
  if (level === 5) return pawnRound(s, rand);
  if (level === 6) return safeRound(s, rand);
  if (level === 7) return checkRound(s, rand);
  return mateRound(s, rand);
}
