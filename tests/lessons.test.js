// Tests for the piano lessons (Học đàn).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../js/logic/random.js';
import { readJson } from './helpers.js';
import { MAX_LEVELS, STEPS } from '../js/logic/progress.js';
import { WHITE_KEYS } from '../js/logic/music.js';
import {
  SOLFA, PITCH, parse, nameOf, rhythmOf, checkRhythm, SONGS, UNITS, LESSON_COUNTS, UNIT_COUNT, lessonAt,
  PATH_SONGS, keysFor, echoMelody, findView, makeRound, check, timesOf, beatMs, goodRound,
} from '../js/logic/lessons.js';

const lessons = () => UNITS.flatMap((unit, u) => unit.map((lesson, s) => ({ lesson, level: u + 1, step: s + 1 })));

test('lessons: solfa notes and lengths', () => {
  assert.deepEqual(parse("s m:2 d:0.5"), [{ m: 67, len: 1 }, { m: 64, len: 2 }, { m: 60, len: 0.5 }]);
  assert.deepEqual(parse("s, l, d'"), [{ m: 55, len: 1 }, { m: 57, len: 1 }, { m: 72, len: 1 }]);
  assert.throws(() => parse('s x'));
  assert.equal(nameOf(67), 's');
  assert.equal(nameOf(72), 'd');
  assert.equal(nameOf(61), '');
  for (const [name, m] of Object.entries(SOLFA)) assert.equal(m % 12, PITCH[name.replace(/[,']/g, '')], name);
});

test('lessons: rhythm signs and the check of the taps', () => {
  const rh = rhythmOf('ta ti-ti ta-a shh ta');
  assert.deepEqual(rh.onsets, [0, 1, 1.5, 2, 5]);
  assert.equal(rh.total, 6);
  assert.throws(() => rhythmOf('ta toe'));
  const on = rhythmOf('ta ti-ti ta').onsets;
  const at = (beat) => on.map((o) => o * beat);
  // The same rhythm, a little slower or faster, is good.
  assert.ok(checkRhythm(on, at(600)));
  assert.ok(checkRhythm(on, at(900)));
  assert.ok(checkRhythm(on, at(330)));
  // Too fast, too slow, too few taps, or even taps where ti-ti must be fast: not good.
  assert.ok(!checkRhythm(on, at(150)));
  assert.ok(!checkRhythm(on, at(1600)));
  assert.ok(!checkRhythm(on, at(600).slice(0, 3)));
  assert.ok(!checkRhythm(on, [0, 600, 1200, 1800]));
  // A long ta-a that the child plays as a short ta is not good.
  assert.ok(!checkRhythm(rhythmOf('ta-a ta ta').onsets, [0, 600, 1200]));
});

test('lessons: a child with a near beat passes each rhythm of the path', () => {
  const rand = seeded(7);
  for (const { lesson } of lessons().filter((l) => l.lesson.type === 'rhythm')) {
    for (const p of lesson.patterns) {
      const rh = rhythmOf(p);
      assert.equal(rh.total, 4, p);
      for (let i = 0; i < 40; i++) {
        const beat = 600 * (0.8 + rand() * 0.5);
        const taps = rh.onsets.map((o) => o * beat + (rand() - 0.5) * 0.1 * beat);
        assert.ok(checkRhythm(rh.onsets, taps), `${p} at ${Math.round(beat)} ms`);
      }
    }
  }
});

test('lessons: each song has the right number of beats in each part', () => {
  // Each part is one bar or two bars of 4 beats.
  for (const [id, parts] of Object.entries(SONGS)) {
    for (const p of parts) {
      const beats = parse(p).reduce((a, n) => a + n.len, 0);
      assert.ok(beats === 4 || beats === 8, `${id}: "${p}" has ${beats} beats`);
    }
  }
  assert.deepEqual(parse(SONGS.star[0]).map((n) => n.m), [60, 60, 67, 67, 69, 69, 67]);
  assert.deepEqual(parse(SONGS.joy[0]).map((n) => n.m), [64, 64, 65, 67]);
  // Each song is on the path, one time.
  assert.deepEqual([...PATH_SONGS].sort(), Object.keys(SONGS).sort());
});

test('lessons: no lesson needs more than 6 keys', () => {
  const keys = keysFor([parse('s m')]);
  assert.deepEqual(keys, [{ m: 64, used: true }, { m: 65, used: false }, { m: 67, used: true }]);
  for (const [id, parts] of Object.entries(SONGS)) assert.ok(keysFor(parts.map(parse)).length <= 6, id);
  for (const { lesson } of lessons().filter((l) => l.lesson.type === 'echo')) {
    assert.ok(keysFor([parse(lesson.notes)]).length <= 6, lesson.notes);
  }
});

test('lessons: the path has a unit for each level and a lesson for each step', () => {
  assert.equal(UNIT_COUNT, MAX_LEVELS.lessons);
  assert.deepEqual(LESSON_COUNTS, STEPS.lessons);
  for (const n of LESSON_COUNTS) assert.ok(n >= 5 && n <= 6);
  assert.equal(lessonAt(1, 1), UNITS[0][0]);
  assert.equal(lessonAt(0, 0), UNITS[0][0]);
  assert.equal(lessonAt(99, 99), UNITS.at(-1).at(-1));
  assert.equal(lessonAt(99, 99).type, 'review');
  // Each unit has more than one kind of lesson.
  for (const unit of UNITS) assert.ok(new Set(unit.map((l) => l.type)).size >= 2);
});

test('lessons: the notes come in the Kodály order', () => {
  // The notes that each unit can use. A new unit adds new notes.
  const add = [['s', 'm'], ['l'], ['d', 'r'], [], ['f'], ['s,', 'l,'], ['t', "d'"]];
  const allowed = new Set();
  UNITS.forEach((unit, u) => {
    add[u].forEach((n) => allowed.add(SOLFA[n]));
    for (const lesson of unit) {
      let notes = [];
      if (lesson.type === 'echo') notes = parse(lesson.notes);
      if (lesson.type === 'song') notes = SONGS[lesson.song].flatMap(parse);
      if (lesson.type === 'find') notes = lesson.targets.split(' ').map((n) => ({ m: SOLFA[n] }));
      for (const n of notes) assert.ok(allowed.has(n.m), `unit ${u + 1}: ${n.m} (${JSON.stringify(lesson)})`);
    }
  });
});

test('lessons: an echo melody uses the notes of the lesson and changes each time', () => {
  const notes = parse('d r m s l').map((n) => n.m);
  const rand = seeded(3);
  let last = null;
  for (let i = 0; i < 200; i++) {
    const length = 2 + (i % 4);
    const mel = echoMelody(notes, length, rand, last);
    assert.equal(mel.length, length);
    for (const n of mel) assert.ok(notes.includes(n.m));
    assert.ok(!mel.every((n) => n.m === mel[0].m), 'not one note again and again');
    if (last && last.length === mel.length) assert.notDeepEqual(mel, last);
    last = mel;
  }
});

test('lessons: an echo round has four melodies, short to long', () => {
  for (const { lesson, level, step } of lessons().filter((l) => l.lesson.type === 'echo')) {
    const allowed = new Set(parse(lesson.notes).map((n) => n.m));
    for (let seed = 1; seed <= 15; seed++) {
      const r = makeRound(level, step, seeded(seed));
      assert.equal(r.mode, 'echo');
      assert.equal(r.parts.length, 4);
      assert.equal(r.parts[0].length, lesson.len[0]);
      assert.equal(r.parts[3].length, lesson.len[1]);
      for (let i = 0; i < 4; i++) {
        for (const n of r.parts[i]) assert.ok(allowed.has(n.m));
        if (i) assert.ok(r.parts[i].length >= r.parts[i - 1].length);
        if (i) assert.notDeepEqual(r.parts[i], r.parts[i - 1]);
      }
      assert.deepEqual(r.keys.filter((k) => k.used).map((k) => k.m), [...allowed].sort((a, b) => a - b));
    }
  }
});

test('lessons: a song has three plays, and the review plays an old song', () => {
  // Unit 3, lesson 3 is Hot Cross Buns.
  assert.equal(lessonAt(3, 3).song, 'buns');
  assert.deepEqual([0, 1, 2, 3].map((run) => makeRound(3, 3, seeded(1), run).mode), ['learn', 'play', 'read', 'read']);
  const r = makeRound(3, 3, seeded(1));
  assert.equal(r.song, 'buns');
  assert.deepEqual(r.parts, SONGS.buns.map(parse));
  const step = LESSON_COUNTS[UNIT_COUNT - 1];
  for (let seed = 1; seed <= 40; seed++) {
    const a = makeRound(UNIT_COUNT, step, seeded(seed), 0, { last: 'star' });
    assert.equal(a.type, 'review');
    assert.equal(a.mode, 'play');
    assert.ok(PATH_SONGS.includes(a.song));
    assert.notEqual(a.song, 'star');
    assert.equal(makeRound(UNIT_COUNT, step, seeded(seed), 1).mode, 'read');
  }
});

test('lessons: a find round shows the black keys next to the note', () => {
  for (const name of Object.keys(PITCH)) {
    for (let seed = 1; seed <= 20; seed++) {
      const v = findView(name, seeded(seed));
      assert.equal(v.keys.length, 6);
      for (const m of v.keys) assert.ok(WHITE_KEYS.includes(m));
      for (let i = 1; i < 6; i++) assert.ok(v.keys[i] > v.keys[i - 1]);
      assert.ok(v.targets.length >= 1);
      for (const m of v.targets) assert.equal(m % 12, PITCH[name]);
      // Đô Rê Mi are at the group of two black keys: C D E are all in the view.
      // Fa Sol La Si are at the group of three black keys: F G A B are all in the view.
      const group = PITCH[name] <= 4 ? [0, 2, 4] : [5, 7, 9, 11];
      const c = v.targets[0] - PITCH[name];
      for (const p of group) assert.ok(v.keys.includes(c + p), `${name}: ${v.keys}`);
    }
  }
  const r = makeRound(3, 4, seeded(2));
  assert.equal(r.type, 'find');
  assert.deepEqual(r.views.map((v) => v.name), ['r', 'm', 'r', 'm']);
});

test('lessons: a rhythm round has four rhythms of the lesson', () => {
  for (const { lesson, level, step } of lessons().filter((l) => l.lesson.type === 'rhythm')) {
    for (let seed = 1; seed <= 10; seed++) {
      const r = makeRound(level, step, seeded(seed));
      assert.equal(r.rhythms.length, 4);
      assert.equal(r.rhythms[0].signs.join(' '), lesson.patterns[0]);
      const texts = r.rhythms.map((x) => x.signs.join(' '));
      assert.equal(new Set(texts).size, 4);
      for (const x of texts) assert.ok(lesson.patterns.includes(x));
    }
  }
});

test('lessons: check a key, the times of the notes, and a good round', () => {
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
  // Reading the notes gets more room.
  assert.ok(goodRound(4, 4, 'read'));
  assert.ok(!goodRound(5, 4, 'read'));
});

test('lessons: each song, note set, and note to find has words', () => {
  const vi = readJson('lang/vi.json');
  const en = readJson('lang/en.json');
  const keys = Object.keys(SONGS).map((id) => `lessons.song.${id}`);
  for (const { lesson } of lessons()) {
    if (lesson.say) keys.push(`lessons.say.${lesson.say}`);
    if (lesson.targets) for (const n of lesson.targets.split(' ')) keys.push(`lessons.find.${n}`, `lessons.where.${n}`);
  }
  for (const n of Object.keys(PITCH)) keys.push(`lessons.find.${n}`, `lessons.where.${n}`);
  for (const k of keys) assert.ok(vi[k] && en[k], k);
});
