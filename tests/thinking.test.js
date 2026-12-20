import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.js';
import { seeded } from '../js/logic/random.js';
import * as go from '../js/logic/go.js';
import * as chess from '../js/logic/chess.js';
import { decodeTerm } from '../tools/go-bank.mjs';
import { MAX_LEVELS, STEPS } from '../js/logic/progress.js';

const bank = readJson('data/go-puzzles.json');
const P = (r, c) => go.point(5, r, c);

test('Go: a tower with no road falls', () => {
  // A red tower in the corner, with one blue tower next to it.
  const board = go.makeBoard(5, [P(0, 1)], [P(0, 0)]);
  assert.deepEqual(go.group(board, P(0, 0)).libs, [P(1, 0)]);
  const r = go.play(board, go.BLUE, P(1, 0));
  assert.equal(r.ok, true);
  assert.deepEqual(r.captured, [P(0, 0)]);
  assert.equal(r.board.s[P(0, 0)], '');
});

test('Go: a move with no road is not allowed, unless it captures', () => {
  const board = go.makeBoard(5, [P(0, 1), P(1, 0)], []);
  assert.equal(go.play(board, go.RED, P(0, 0)).why, 'suicide');
  assert.equal(go.play(board, go.RED, P(0, 1)).why, 'occupied');
  // Red captures blue at (0, 1), so the red move on (0, 0) is allowed.
  const take = go.makeBoard(5, [P(0, 1), P(1, 0)], [P(0, 2), P(1, 1)]);
  const r = go.play(take, go.RED, P(0, 0));
  assert.equal(r.ok, true);
  assert.deepEqual(r.captured, [P(0, 1)]);
});

test('Go: simple ko stops an instant take-back', () => {
  // Blue takes the red tower at (1, 2) from (1, 1). Red cannot take back at once.
  const fixed = go.makeBoard(5, [P(0, 1), P(2, 1), P(1, 0)], [P(0, 2), P(2, 2), P(1, 3), P(1, 1)]);
  const r = go.play(fixed, go.BLUE, P(1, 2));
  assert.equal(r.ok, true);
  assert.deepEqual(r.captured, [P(1, 1)]);
  assert.equal(r.board.ko, P(1, 1));
  assert.equal(go.play(r.board, go.RED, P(1, 1)).why, 'ko');
});

test('Go: level 1 puts one red tower in a corner, on an edge, or in the middle', () => {
  const roads = { corner: 2, edge: 3, middle: 4 };
  const rand = seeded(7);
  for (let i = 0; i < 60; i++) {
    const r = go.surroundRound(5, rand);
    assert.equal(go.group(r.board, r.goal.target).libs.length, roads[r.kind]);
  }
});

test('Go: the bank has the puzzles of levels 2 to 6', () => {
  assert.ok(bank.length >= 80);
  for (const p of bank) {
    assert.ok([5, 7].includes(p.size), p.id);
    assert.ok(['capture', 'escape'].includes(p.goal.type));
    const board = go.puzzleBoard(p);
    assert.equal(board.s[p.goal.target], p.goal.type === 'capture' ? go.RED : go.BLUE, p.id);
    assert.equal(board.s[p.answer], '', p.id);
  }
  for (const level of [2, 3, 4]) {
    const list = go.levelPuzzles(bank, level);
    assert.ok(list.length >= 10, `level ${level}`);
    assert.ok(list.every((p) => p.size === 5 && !p.hideRoads), `level ${level}`);
  }
  const five = go.levelPuzzles(bank, 5);
  const six = go.levelPuzzles(bank, 6);
  assert.ok(five.length >= 15 && five.every((p) => p.size === 7 && p.goal.moves <= 2 && !p.hideRoads));
  assert.ok(six.length >= 10 && six.every((p) => p.size === 7 && p.goal.moves === 3));
  // Only the hardest level hides the roads.
  assert.ok(six.some((p) => p.hideRoads));
  assert.deepEqual(go.levelPuzzles(bank, 1), []);
});

test('Go: each puzzle has one level and one step, and the steps go from easy to hard', () => {
  assert.deepEqual(go.GO_STEPS, STEPS.go);
  assert.equal(go.GO_STEPS.length, MAX_LEVELS.go);
  assert.equal(go.SURROUND_KINDS.length, go.GO_STEPS[0]);
  let count = 0;
  for (let level = 2; level <= MAX_LEVELS.go; level++) {
    for (let step = 1; step <= go.GO_STEPS[level - 1]; step++) {
      const list = go.levelPuzzles(bank, level, step);
      assert.ok(list.length >= 3, `level ${level} step ${step}`);
      count += list.length;
      // Fewer towers first.
      for (let i = 1; i < list.length; i++) assert.ok(list[i].blue.length + list[i].red.length >= list[i - 1].blue.length + list[i - 1].red.length);
    }
    assert.equal(go.levelPuzzles(bank, level).length, go.levelPuzzles(bank, level, null).length);
  }
  assert.equal(count, bank.length);
  // A later step never has fewer moves than the step before it in the same level.
  for (let level = 2; level <= MAX_LEVELS.go; level++) {
    const most = (step) => Math.max(...go.levelPuzzles(bank, level, step).map((p) => p.goal.moves));
    for (let step = 2; step <= go.GO_STEPS[level - 1]; step++) assert.ok(most(step) >= most(step - 1));
  }
  // The roads are hidden only in the last step.
  assert.ok(bank.filter((p) => p.hideRoads).every((p) => go.puzzlePlace(p).join() === '6,2'));
});

test('Go: the next puzzle is a new one, and an old one comes again when all are solved', () => {
  const list = go.levelPuzzles(bank, 3, 3);
  const rand = seeded(5);
  const solved = [];
  let last = null;
  for (let i = 0; i < list.length; i++) {
    const p = go.nextPuzzle(list, solved, rand, last);
    assert.ok(!solved.includes(p.id), 'a new puzzle first');
    // One of the two easiest new puzzles.
    assert.ok(list.filter((x) => !solved.includes(x.id)).slice(0, 2).includes(p));
    solved.push(p.id);
    last = p.id;
  }
  for (let i = 0; i < 20; i++) {
    const p = go.nextPuzzle(list, solved, rand, last);
    assert.ok(list.includes(p));
    assert.notEqual(p.id, last);
    last = p.id;
  }
  assert.equal(go.nextPuzzle([], [], rand), null);
});

test('Go: a turned or mirrored puzzle has the same answer at its new place', () => {
  const n = 5;
  for (let k = 0; k < 8; k++) {
    const seen = new Set();
    for (let p = 0; p < n * n; p++) seen.add(go.turnPoint(n, p, k));
    assert.equal(seen.size, n * n, `turn ${k} moves each point to its own place`);
  }
  assert.equal(go.turnPoint(5, 0, 0), 0);
  assert.equal(go.turnPoint(5, 0, 1), 4);
  assert.equal(go.turnPoint(5, 0, 2), 24);
  // The capture puzzles are fast to check. The escape puzzles need the deep search, so only some.
  const quick = bank.filter((p) => p.goal.type === 'capture');
  for (const p of quick) {
    for (let k = 0; k < 8; k++) {
      const q = go.turnPuzzle(p, k);
      assert.ok(go.isGoodMove(q.goal, go.puzzleBoard(q), q.goal.moves, q.answer), `${p.id} turn ${k}`);
    }
  }
  for (const id of ['escape_capture-01', 'escape_extend-06']) {
    const p = bank.find((x) => x.id === id);
    const q = go.turnPuzzle(p, 5);
    assert.deepEqual(go.goodMoves(q.goal, go.puzzleBoard(q), 1), [q.answer], id);
  }
});

test('Go: level 1 has a step for each kind of place', () => {
  const roads = { corner: 2, edge: 3, middle: 4 };
  go.SURROUND_KINDS.forEach((kind) => {
    const r = go.surroundRound(5, seeded(3), kind);
    assert.equal(r.kind, kind);
    assert.equal(go.group(r.board, r.goal.target).libs.length, roads[kind]);
  });
});

test('Go: the answer of each puzzle is a good move', () => {
  for (const p of bank) {
    assert.ok(go.isGoodMove(p.goal, go.puzzleBoard(p), p.goal.moves, p.answer), p.id);
  }
});

test('Go: in a puzzle of one move, only the answer is good', () => {
  for (const p of bank.filter((x) => x.goal.moves === 1)) {
    assert.deepEqual(go.goodMoves(p.goal, go.puzzleBoard(p), 1), [p.answer], p.id);
  }
});

test('Go: the solver plays whole puzzles of two and three moves to the end', () => {
  const ids = ['capture-07', 'escape_connect-07', 'ladder_swapped-02', 'edge_chase-01', 'ladder-03', 'net-02', 'escape-08'];
  for (const p of bank.filter((x) => ids.includes(x.id))) {
    let board = go.puzzleBoard(p);
    let left = p.goal.moves;
    let move = p.answer;
    for (let turn = 0; turn < 5; turn++) {
      assert.ok(go.isGoodMove(p.goal, board, left, move), `${p.id} turn ${turn}`);
      board = go.play(board, go.BLUE, move).board;
      left = go.afterBlue(p.goal, left);
      if (go.isReached(p.goal, board, left)) break;
      const red = go.redMove(p.goal, board, left);
      if (red !== 'pass') board = go.play(board, go.RED, red).board;
      left = go.afterRed(p.goal, left);
      [move] = go.goodMoves(p.goal, board, left);
    }
    assert.ok(go.isReached(p.goal, board, left), p.id);
  }
});

test('Go: after a wrong move, red shows why', () => {
  // Catch in 1: red runs away when blue does not close its last road.
  const c = bank.find((x) => x.id === 'capture-01');
  const wrong = go.play(go.puzzleBoard(c), go.BLUE, P(0, 0)).board;
  const [reply] = go.punishLine(c.goal, wrong, 0);
  assert.equal(reply.move, c.answer);
  // Save in 1: red closes the last road of the blue fort.
  const e = bank.find((x) => x.id === 'escape_extend-02');
  let board = go.play(go.puzzleBoard(e), go.BLUE, P(4, 4)).board;
  for (const step of go.punishLine(e.goal, board, 1)) board = go.play(board, step.color, step.move).board;
  assert.ok(go.isCaptured(board, e.goal.target, go.BLUE));
});

test('Go: the bank tool reads the Erlang term format', () => {
  // A map with one atom key and one small integer: #{a => 1}.
  const buf = Buffer.from([131, 116, 0, 0, 0, 1, 119, 1, 97, 97, 1]);
  assert.deepEqual([...decodeTerm(buf)], [[':a', 1]]);
});

test('Chess: each piece moves in its own way', () => {
  const C = (r, c) => r * 5 + c;
  assert.equal(chess.moves('rook', C(0, 0)).length, 8);
  assert.equal(chess.moves('bishop', C(2, 2)).length, 8);
  assert.equal(chess.moves('queen', C(2, 2)).length, 16);
  assert.equal(chess.moves('king', C(0, 0)).length, 3);
  assert.equal(chess.moves('king', C(2, 2)).length, 8);
  assert.deepEqual(chess.moves('knight', C(0, 0)), [C(1, 2), C(2, 1)]);
  // A rock stops the rook. The knight jumps over it.
  const blocked = new Set([C(0, 1), C(1, 0)]);
  assert.deepEqual(chess.moves('rook', C(0, 0), { blocked }), []);
  assert.equal(chess.moves('knight', C(0, 0), { blocked }).length, 2);
  // A sliding piece stops on the square that it can take.
  assert.deepEqual(chess.moves('rook', C(0, 0), { stops: new Set([C(0, 2)]) }).filter((s) => s < 5), [C(0, 1), C(0, 2)]);
});

test('Chess: the fewest moves to pick up all the stars', () => {
  assert.equal(chess.fewestMoves('rook', 0, [24]), 2);
  assert.equal(chess.fewestMoves('king', 0, [24]), 4);
  assert.equal(chess.fewestMoves('bishop', 0, [1]), null);
  assert.equal(chess.fewestMoves('knight', 0, [7, 14]), 2);
});

test('Chess: in levels 1 and 2, each star is one move from the last one', () => {
  const rand = seeded(3);
  for (const level of [1, 2]) {
    for (let step = 1; step <= 3; step++) {
      for (let i = 0; i < 30; i++) {
        const r = chess.makeRound(level, step, rand);
        assert.equal(r.mode, 'stars');
        assert.equal(r.stars.length, level === 1 ? step : step + 1);
        let at = r.start;
        for (const s of r.stars) {
          assert.ok(chess.canMove(r.piece, at, s), `${r.piece} ${at} -> ${s}`);
          at = s;
        }
        if (level === 1) assert.notEqual(r.piece, 'knight');
        if (level === 2 && step !== 2) assert.equal(r.piece, 'knight');
      }
    }
  }
});

test('Chess: in level 3, the limit is the fewest moves, and rocks block the way', () => {
  const rand = seeded(5);
  const want = [[2, 2, 3, 3], [3, 2, 3, 4], [3, 3, 4, 5]];
  for (let step = 1; step <= 3; step++) {
    const [rocks, stars, low, high] = want[step - 1];
    for (let i = 0; i < 30; i++) {
      const r = chess.makeRound(3, step, rand);
      assert.equal(r.rocks.length, rocks);
      assert.equal(r.stars.length, stars);
      assert.ok(r.limit >= low && r.limit <= high);
      assert.equal(chess.fewestMoves(r.piece, r.start, r.stars, { blocked: new Set(r.rocks) }), r.limit);
      assert.ok(!r.rocks.includes(r.start) && r.stars.every((s) => !r.rocks.includes(s)));
    }
  }
});

test('Chess: a star round ends when all the stars are picked up, or when no move is left', () => {
  let s = chess.startState({ mode: 'stars', n: 5, piece: 'rook', start: 0, stars: [4, 24], rocks: [], limit: 2 });
  let r = chess.stepTo(s, 6);
  assert.equal(r.ok, false);
  r = chess.stepTo(s, 4);
  assert.equal(r.got, true);
  assert.equal(r.done, false);
  r = chess.stepTo(r.state, 24);
  assert.equal(r.done, true);
  s = chess.startState({ mode: 'stars', n: 5, piece: 'rook', start: 0, stars: [4, 24], rocks: [], limit: 2 });
  r = chess.stepTo(chess.stepTo(s, 1).state, 2);
  assert.equal(r.out, true);
});

test('Chess: in level 4, exactly one white piece can take the black pawn', () => {
  const rand = seeded(11);
  for (let step = 1; step <= 3; step++) {
    for (let i = 0; i < 40; i++) {
      const r = chess.makeRound(4, step, rand);
      assert.equal(r.whites.length, step + 1);
      const takers = r.whites.filter((w) => chess.canTake(w, r.pawn, r.whites));
      assert.equal(takers.length, 1);
      assert.equal(r.whites.indexOf(takers[0]), r.taker);
      assert.equal(new Set([r.pawn, ...r.whites.map((w) => w.at)]).size, r.whites.length + 1);
    }
  }
});

test('Chess: a pawn stops a sliding piece, and a taken pawn goes away', () => {
  // A rook at 0 and pawns at 2 and 4 in the top row: it must take 2 first, then 4.
  assert.equal(chess.fewestMoves('rook', 0, [2, 4], { takes: true }), 2);
  assert.equal(chess.fewestMoves('rook', 0, [4, 2], { takes: true }), 2);
  let s = chess.startState({ mode: 'pawns', n: 5, piece: 'rook', start: 0, stars: [2, 4], rocks: [], limit: 2 });
  assert.equal(chess.stepTo(s, 4).ok, false, 'the pawn at 2 is in the way');
  const r = chess.stepTo(s, 2);
  assert.ok(r.ok && r.got);
  s = r.state;
  assert.ok(chess.stepTo(s, 4).done);
  // A rock between the pawns: the rook goes around it.
  assert.equal(chess.fewestMoves('rook', 0, [2, 4], { takes: true, blocked: new Set([3]) }), 4);
});

test('Chess: in level 5, the limit is the fewest moves to take all the pawns', () => {
  const rand = seeded(13);
  const want = [[2, 0, 2, 3], [3, 0, 3, 4], [3, 2, 4, 5]];
  for (let step = 1; step <= 3; step++) {
    const [pawns, rocks, low, high] = want[step - 1];
    for (let i = 0; i < 30; i++) {
      const r = chess.makeRound(5, step, rand);
      assert.equal(r.mode, 'pawns');
      assert.equal(r.stars.length, pawns);
      assert.equal(r.rocks.length, rocks);
      assert.ok(r.limit >= low && r.limit <= high);
      assert.equal(chess.fewestMoves(r.piece, r.start, r.stars, { blocked: new Set(r.rocks), takes: true }), r.limit);
      assert.equal(new Set([r.start, ...r.stars, ...r.rocks]).size, 1 + pawns + rocks);
    }
  }
});

test('Chess: the squares that black pieces can take', () => {
  const C = (r, c) => r * 5 + c;
  const map = chess.attackMap([{ piece: 'rook', at: C(0, 0) }, { piece: 'bishop', at: C(0, 2) }]);
  // The rook stops at the bishop (it guards it), and the bishop goes down both diagonals.
  assert.ok(map.has(C(0, 1)) && map.has(C(0, 2)) && !map.has(C(0, 3)));
  assert.ok(map.has(C(4, 0)) && map.has(C(1, 1)) && map.has(C(2, 4)));
  assert.ok(!map.has(C(2, 2)));
  // A rock stops the rook.
  assert.ok(!chess.attackMap([{ piece: 'rook', at: 0 }], 5, new Set([5])).has(10));
});

test('Chess: in level 6, the king walks to the star by safe squares', () => {
  const rand = seeded(17);
  for (let step = 1; step <= 3; step++) {
    for (let i = 0; i < 30; i++) {
      const r = chess.makeRound(6, step, rand);
      assert.equal(r.mode, 'safe');
      assert.equal(r.piece, 'king');
      assert.equal(r.guards.length, step);
      const danger = chess.dangerOf(r);
      assert.ok(!danger.has(r.start) && r.stars.every((s) => !danger.has(s)));
      const blocked = new Set(r.guards.map((g) => g.at));
      assert.equal(chess.fewestMoves('king', r.start, r.stars, { blocked, avoid: new Set(danger.keys()) }), r.limit);
      assert.ok(chess.fewestMoves('king', r.start, r.stars, { blocked }) < r.limit, 'the danger makes the way longer');
      // A step to a square in danger is not allowed, and it names the black piece.
      const s = chess.startState(r);
      for (const to of chess.moves('king', r.start, { blocked })) {
        const m = chess.stepTo(s, to);
        assert.equal(m.ok, !danger.has(to));
        if (!m.ok) assert.equal(m.guard, danger.get(to));
      }
    }
  }
});

test('Chess: check, escape, checkmate, and stalemate', () => {
  const C = (r, c) => r * 5 + c;
  // The black king in the corner. The white king and a queen.
  const round = { mode: 'mate', n: 5, king: C(0, 0), rocks: [], whites: [{ piece: 'king', at: C(2, 2) }, { piece: 'queen', at: C(4, 1) }] };
  assert.ok(!chess.inCheck(round.whites, round.king));
  // Queen to b4 (1, 1): the white king guards it. Checkmate.
  const mate = chess.judgeMove(round, 1, C(1, 1));
  assert.ok(mate.check && mate.mate);
  // Queen to (0, 1): check, but no guard. The king takes the queen.
  const take = chess.judgeMove(round, 1, C(0, 1));
  assert.ok(take.check && !take.mate);
  assert.equal(take.escape, C(0, 1));
  // Queen to (2, 1): no check, and the king has no square. Stalemate.
  const draw = chess.judgeMove(round, 1, C(2, 1));
  assert.ok(!draw.check && draw.stalemate);
  // The white king cannot go next to the black king.
  assert.ok(!chess.legalMoves(round, 0).includes(C(1, 1)));
  // A piece cannot take the black king.
  const r2 = { ...round, whites: [{ piece: 'king', at: C(4, 4) }, { piece: 'rook', at: C(0, 3) }] };
  assert.ok(!chess.legalMoves(r2, 1).includes(C(0, 0)));
});

test('Chess: in level 7, the white pieces do not give check, and a move can', () => {
  const rand = seeded(19);
  for (let step = 1; step <= 3; step++) {
    for (let i = 0; i < 30; i++) {
      const r = chess.makeRound(7, step, rand);
      assert.equal(r.mode, 'check');
      assert.equal(r.whites.length, step);
      assert.ok(!chess.inCheck(r.whites, r.king, 5, r.rocks));
      const good = chess.goodWhiteMoves(r);
      assert.ok(good.length >= 1);
      if (step === 3) assert.ok(good.length <= 2);
      for (const { i: k, to } of good) assert.ok(chess.inCheck(chess.moveWhite(r, k, to), r.king, 5, r.rocks));
    }
  }
});

test('Chess: in level 8, one move gives checkmate', () => {
  const rand = seeded(23);
  for (let step = 1; step <= 3; step++) {
    for (let i = 0; i < 25; i++) {
      const r = chess.makeRound(8, step, rand);
      assert.equal(r.mode, 'mate');
      assert.equal(r.whites[0].piece, 'king');
      assert.equal(r.whites.length, step === 3 ? 3 : 2);
      if (step === 1) assert.equal(r.whites[1].piece, 'queen');
      if (step === 2) assert.equal(r.whites[1].piece, 'rook');
      const n = 5;
      const near = (a, b) => Math.max(Math.abs(Math.floor(a / n) - Math.floor(b / n)), Math.abs((a % n) - (b % n))) <= 1;
      assert.ok(!near(r.whites[0].at, r.king));
      assert.ok(!chess.inCheck(r.whites, r.king));
      assert.ok(chess.escapes(r.whites, r.king).length >= 1, 'the black king can move now');
      const good = chess.goodWhiteMoves(r);
      assert.ok(good.length >= 1 && good.length <= (step === 3 ? 1 : 2));
      for (const { i: k, to } of good) assert.ok(chess.judgeMove(r, k, to).mate);
    }
  }
});

test('Chess: each level has 3 steps', () => {
  assert.deepEqual(chess.CHESS_STEPS, STEPS.chess);
  assert.equal(chess.CHESS_STEPS.length, MAX_LEVELS.chess);
});
