// Tests for the piano lessons (Học đàn).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../js/logic/random.js';
import { readJson } from './helpers.js';
import {
  SOLFA, parse, nameOf, SONGS, LEVELS, levelOf, keysFor, makeRound, check, timesOf, beatMs, goodRound, NOTE_INDEX,
} from '../js/logic/lessons.js';

test('lessons: solfa notes and lengths', () => {
  assert.deepEqual(parse('s m:2 d:0.5'), [{ m: 67, len: 1 }, { m: 64, len: 2 }, { m: 60, len: 0.5 }]);
  assert.throws(() => parse('s x'));
  assert.equal(nameOf(67), 's');
  assert.equal(nameOf(61), '');
  assert.equal(Object.keys(NOTE_INDEX).join(''), Object.keys(SOLFA).join(''));
});

test('lessons: each song has the right number of beats in each bar', () => {
  // Each song is in 4/4 time. Each part is one bar or two bars long.
  for (const [id, parts] of Object.entries(SONGS)) {
    for (const p of parts) {
      const beats = parse(p).reduce((a, n) => a + n.len, 0);
      assert.ok(beats === 4 || beats === 8, `${id}: "${p}" has ${beats} beats`);
    }
  }
  assert.deepEqual(parse(SONGS.star[0]).map((n) => n.m), [60, 60, 67, 67, 69, 69, 67]);
  assert.deepEqual(parse(SONGS.joy[0]).map((n) => n.m), [64, 64, 65, 67]);
});

test('lessons: the keys go from the lowest note to the highest note', () => {
  const keys = keysFor([parse('s m')]);
  assert.deepEqual(keys, [{ m: 64, used: true }, { m: 65, used: false }, { m: 67, used: true }]);
  // No song needs more than 6 keys, so that the keys are large on a phone.
  for (const parts of Object.values(SONGS)) assert.ok(keysFor(parts.map(parse)).length <= 6);
});

test('lessons: the echo levels follow the Kodály order', () => {
  for (const level of [1, 2, 3]) {
    const allowed = new Set(parse(LEVELS[level].notes).map((n) => n.m));
    for (let seed = 1; seed <= 30; seed++) {
      const r = makeRound(level, seeded(seed));
      assert.equal(r.type, 'echo');
      assert.equal(r.parts.length, LEVELS[level].count);
      for (const part of r.parts) for (const n of part) assert.ok(allowed.has(n.m), `level ${level}`);
      for (let i = 1; i < r.parts.length; i++) {
        assert.ok(r.parts[i].length >= r.parts[i - 1].length - 1, 'the patterns become longer');
        assert.notDeepEqual(r.parts[i], r.parts[i - 1]);
      }
    }
  }
  // Level 1 uses only Sol and Mi.
  assert.deepEqual(keysFor([parse(LEVELS[1].notes)]).filter((k) => k.used).map((k) => k.m), [SOLFA.m, SOLFA.s]);
});

test('lessons: a song round has a song of the level, not the last song', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const r = makeRound(4, seeded(seed), 'buns');
    assert.equal(r.song, 'lamb');
    const s = makeRound(5, seeded(seed));
    assert.ok(LEVELS[5].songs.includes(s.song));
    assert.equal(s.parts.length, SONGS[s.song].length);
  }
  assert.equal(levelOf(9), 5);
  assert.equal(levelOf('x'), 1);
});

test('lessons: check a key, and the times of the notes', () => {
  const part = parse('s m s');
  assert.equal(check(part, 0, 67), 'right');
  assert.equal(check(part, 1, 67), 'wrong');
  assert.equal(check(part, 2, 67), 'done');
  assert.equal(check(part, 3, 67), 'wrong');
  const { times, total } = timesOf(parse('d:0.5 r m:2'), 400);
  assert.deepEqual(times, [0, 200, 600]);
  assert.equal(total, 1400);
  assert.ok(beatMs('echo') > beatMs('song'));
  assert.ok(goodRound(2, 4));
  assert.ok(!goodRound(3, 4));
  assert.ok(goodRound(4, 8));
});

test('lessons: each song has a name, and each level has words', () => {
  const vi = readJson('lang/vi.json');
  const en = readJson('lang/en.json');
  for (const id of Object.keys(SONGS)) assert.ok(vi[`lessons.song.${id}`] && en[`lessons.song.${id}`], id);
});
