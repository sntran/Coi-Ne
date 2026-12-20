import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.js';
import { seeded } from '../js/logic/random.js';
import * as go from '../js/logic/go.js';
import * as chess from '../js/logic/chess.js';
import { decodeTerm } from '../tools/go-bank.mjs';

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
    for (let i = 0; i < 40; i++) {
      const r = chess.starRound(level, rand);
      assert.equal(r.stars.length, level === 1 ? 2 : 3);
      let at = r.start;
      for (const s of r.stars) {
        assert.ok(chess.canMove(r.piece, at, s), `${r.piece} ${at} -> ${s}`);
        at = s;
      }
      if (level === 1) assert.notEqual(r.piece, 'knight');
    }
  }
});

test('Chess: in level 3, the limit is the fewest moves, and rocks block the way', () => {
  const rand = seeded(5);
  for (let i = 0; i < 40; i++) {
    const r = chess.starRound(3, rand);
    assert.equal(r.rocks.length, 3);
    assert.ok(r.limit >= 3 && r.limit <= 4);
    assert.equal(chess.fewestMoves(r.piece, r.start, r.stars, { blocked: new Set(r.rocks) }), r.limit);
    assert.ok(!r.rocks.includes(r.start) && r.stars.every((s) => !r.rocks.includes(s)));
  }
});

test('Chess: a star round ends when all the stars are picked up, or when no move is left', () => {
  let s = chess.startState({ n: 5, piece: 'rook', start: 0, stars: [4, 24], rocks: [], limit: 2 });
  let r = chess.stepTo(s, 6);
  assert.equal(r.ok, false);
  r = chess.stepTo(s, 4);
  assert.equal(r.got, true);
  assert.equal(r.done, false);
  r = chess.stepTo(r.state, 24);
  assert.equal(r.done, true);
  s = chess.startState({ n: 5, piece: 'rook', start: 0, stars: [4, 24], rocks: [], limit: 2 });
  r = chess.stepTo(chess.stepTo(s, 1).state, 2);
  assert.equal(r.out, true);
});

test('Chess: in level 4, exactly one white piece can take the black pawn', () => {
  const rand = seeded(11);
  for (let i = 0; i < 60; i++) {
    const r = chess.takeRound(rand);
    const takers = r.whites.filter((w) => chess.canTake(w, r.pawn, r.whites));
    assert.equal(takers.length, 1);
    assert.equal(r.whites.indexOf(takers[0]), r.taker);
    assert.equal(new Set([r.pawn, ...r.whites.map((w) => w.at)]).size, r.whites.length + 1);
  }
});
