// Tests for the rules of Ban nhạc tí hon (js/logic/band.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seeded } from '../js/logic/random.js';
import { MAX_LEVELS, STEPS } from '../js/logic/progress.js';
import { FIDDLES, MAX_BOW } from '../js/logic/bow.js';
import { paperArt } from '../js/core/paper-art.js';
import * as band from '../js/logic/band.js';

const words = (lang) => JSON.parse(readFileSync(new URL(`../lang/${lang}.json`, import.meta.url), 'utf8'));
const DT = 1 / 60;

/** Move a hand along a path for a time. see(state, t) looks at each picture. */
function move(path, seconds, see, state = null) {
  for (let t = 0; t < seconds; t += DT) {
    state = band.handMove(state, path(t), DT);
    see?.(state, t);
  }
  return state;
}
/** A hand that goes to the left and to the right: `wide` body sizes, `times` each second. */
const swing = (wide, times) => (t) => ({ x: (wide / 2) * Math.sin(2 * Math.PI * times * t), y: 1 });

test('band: the steps match the progress, and all the texts are there', () => {
  assert.equal(MAX_LEVELS.band, band.BAND_STEPS.length);
  assert.deepEqual(STEPS.band, [...band.BAND_STEPS]);
  const tasks = [{}, ...['fast', 'slow'].map((pace) => ({ pace })), ...['high', 'low'].map((pitch) => ({ pitch })),
    ...['fast', 'slow'].flatMap((pace) => ['high', 'low'].map((pitch) => ({ pace, pitch })))];
  assert.equal(new Set(tasks.map(band.taskName)).size, 9);
  for (const lang of ['vi', 'en']) {
    const w = words(lang);
    for (const task of tasks) assert.ok(w[`band.${band.taskName(task)}`], `${lang} ${band.taskName(task)}`);
    for (const kind of band.KINDS) assert.ok(w[`band.kind.${kind}`] && w[`band.how.${kind}`] && w[`band.touch.${kind}`], `${lang} ${kind}`);
  }
  for (const id of [...band.FRIENDS, ...Object.values(band.TASK_ANIMALS)]) assert.ok(paperArt(id), id);
});

test('band: all the notes are in one five-note scale, and the fiddles can play them', () => {
  const scale = new Set([0, 2, 5, 7, 9]);
  for (const m of [...band.BAND_NOTES, ...band.BAND_CHORDS.flat(), ...band.GROOVE.map(([, low]) => low).filter(Boolean)]) assert.ok(scale.has(m % 12), String(m));
  assert.equal(band.BAND_CHORDS.length, band.BAND_NOTES.length);
  for (const kind of band.BOWED) for (const m of band.BAND_NOTES) assert.ok(FIDDLES[kind].notes.includes(m), `${kind} ${m}`);
});

test('band: a hand that rests is quiet, also when the camera picture shakes', () => {
  const rand = seeded(3);
  let bow = null;
  let strums = 0;
  let strum = null;
  move(() => ({ x: 0.6 + (rand() - 0.5) * 0.06, y: 1 + (rand() - 0.5) * 0.06 }), 20, (s) => {
    bow = band.airBow(bow, s, DT);
    const r = band.strumStep(strum, s, DT);
    strum = r.state;
    if (r.strum) strums++;
    assert.equal(bow.speed, 0);
  });
  assert.equal(strums, 0);
});

test('band: the bow goes with the hand, in each direction', () => {
  const run = (path) => {
    let bow = null;
    let way = 0;
    let turns = 0;
    let on = 0;
    let n = 0;
    let mean = 0;
    move(path, 4, (s, t) => {
      bow = band.airBow(bow, s, DT);
      const next = bow.speed;
      if (t > 1) {
        if (next && Math.sign(next) !== way) { turns++; way = Math.sign(next); }
        mean = band.bowMean(mean, next, DT);
        n++;
        if (next) on++;
      }
    });
    return { turns, on: on / n, mean };
  };
  const slow = run(swing(0.9, 0.4));
  const quick = run(swing(1.2, 1.5));
  assert.ok(slow.turns >= 2 && quick.turns >= 8, `${slow.turns} ${quick.turns}`);
  assert.ok(slow.on > 0.7 && quick.on > 0.9, `${slow.on} ${quick.on}`);
  assert.equal(band.bowPlay(slow.mean, 0, DT).pace, 'slow', String(slow.mean));
  assert.equal(band.bowPlay(quick.mean, 5, DT).pace, 'fast', String(quick.mean));
  // Up and down works too.
  assert.ok(run((t) => ({ x: 0, y: 0.9 + Math.sin(6 * t) })).on > 0.8);
  // A small child can play very softly: 7 centimeters each second.
  assert.ok(run(swing(0.5, 0.25)).on > 0.5);
  let bow = band.airBow(null, { x: 0, y: 0, vx: 0, vy: 0 }, DT);
  for (let i = 0; i < 9; i++) bow = band.airBow(bow, { x: 0.6, y: 0, vx: 40, vy: 0 }, DT);
  assert.equal(bow.speed, MAX_BOW);
});

test('band: a hand that the tracker loses and finds again does not make a loud sound', () => {
  let bow = null;
  let s = move(() => ({ x: 0, y: 1 }), 0.5, (m) => { bow = band.airBow(bow, m, DT); });
  for (let i = 0; i < 10; i++) { s = band.handMove(s, null, DT); bow = band.airBow(bow, s, DT); }
  for (let i = 0; i < 40; i++) {
    s = band.handMove(s, { x: 2.5, y: 0 }, DT);
    bow = band.airBow(bow, s, DT);
    assert.ok(Math.abs(bow.speed) < 0.001);
  }
  assert.equal(band.handMove(null, null, DT), null);
  assert.equal(band.airBow(bow, null, DT), null);
});

test('band: a child who bows with the left hand gets the bow in the left hand', () => {
  let s = null;
  for (let i = 0; i < 180; i++) s = band.bowHand(s, 0.2, 2, DT);
  assert.equal(s.side, 'right');
  for (let i = 0; i < 180; i++) s = band.bowHand(s, 2, 0.2, DT);
  assert.equal(s.side, 'left');
  // Both hands move: the bow stays in its hand.
  for (let i = 0; i < 600; i++) s = band.bowHand(s, 1.5, 2.2, DT);
  assert.equal(s.side, 'left');
});

test('band: the left hand sets the note', () => {
  for (const kind of ['violin', 'guitar', 'co']) {
    band.BAND_NOTES.forEach((_, i) => assert.equal(band.noteAt(kind, band.noteHeight(kind, i)), i, `${kind} ${i}`));
  }
  assert.ok(band.noteHeight('violin', 5) < band.noteHeight('violin', 0), 'up is high');
  assert.ok(band.noteHeight('co', 5) > band.noteHeight('co', 0), 'on the đàn cò, down is high');
  assert.equal(band.noteAt('co', 1.8), 0, 'a hand that hangs down: the open string');
  assert.equal(band.noteAt('violin', 1.8), 0);
  // At the line between two notes, a small shake does not change the note.
  const line = (band.noteHeight('violin', 2) + band.noteHeight('violin', 3)) / 2;
  let note = 2;
  for (let i = 0; i < 40; i++) { note = band.noteAt('violin', line + (i % 2 ? 0.05 : -0.05), note); assert.equal(note, 2); }
});

test('band: a hand on its way to the ring over the head does not bow', () => {
  let bow = null;
  let s = null;
  let high = 0;
  // From the violin to the ring in half a second, then a hold that shakes a little.
  move((t) => ({ x: 0.75 - 1.5 * Math.min(t, 0.5), y: 0.8 - 5.5 * Math.min(t, 0.5) + 0.05 * Math.sin(t * 9) }), 2, (m) => {
    s = m;
    bow = band.airBow(bow, s, DT);
    if (s.y < -0.8) { high++; assert.equal(bow, null); }
  });
  assert.ok(high > 60);
  // The same place is good for a finger on the screen.
  assert.ok(band.airBow(null, s, DT, 'touch'));
});

test('band: the instrument goes with the left hand, and the bow lies on the string', () => {
  const neck = { x: 200, y: 200 };
  const on = (deg) => ({ x: Math.cos((deg * Math.PI) / 180), y: Math.sin((deg * Math.PI) / 180) });
  for (const side of ['right', 'left']) {
    const way = side === 'right' ? -1 : 1;
    const up = band.holdAt('violin', neck, 100, side, { x: 200 + way * 150, y: 130 });
    const down = band.holdAt('violin', neck, 100, side, { x: 200 + way * 150, y: 390 });
    assert.ok(on(up.angle).x * way > 0.6 && on(up.angle).y < 0, 'the hand is up: the violin points up');
    assert.ok(on(down.angle).x * way > 0.8 && on(down.angle).y > 0 && on(down.angle).y < 0.6, 'a hand that hangs down does not turn the violin to the ground');
    for (const kind of ['violin', 'co']) {
      for (const hand of [{ x: 300, y: 260 }, { x: 80, y: 320 }, { x: 260, y: 600 }, { x: 210, y: 20 }]) {
        const { play } = band.holdAt(kind, neck, 100, side, { x: 200 + way * 150, y: 200 });
        const bow = band.bowLine(hand, play, 100);
        const d = Math.hypot(play.x - bow.x, play.y - bow.y);
        assert.ok(d < band.BOW_LONG * 100, 'the bow is long enough');
        assert.ok(Math.hypot(bow.x + on(bow.angle).x * d - play.x, bow.y + on(bow.angle).y * d - play.y) < 0.01, 'the bow goes over the string');
      }
    }
  }
  assert.ok(band.holdAt('co', neck, 100, 'right', neck, 300).y < 300, 'the đàn cò stays on the stage');
});

test('band: each hit on the strings sounds one time, down and up', () => {
  const run = (path, seconds) => {
    const out = [];
    let strum = null;
    move(path, seconds, (s) => {
      const r = band.strumStep(strum, s, DT);
      strum = r.state;
      if (r.strum) out.push(r.strum);
    });
    return out;
  };
  // Three times down and up each 0.6 seconds.
  const hits = run((t) => ({ x: 0, y: 1 - 0.4 * Math.cos((2 * Math.PI * t) / 0.6) }), 1.8);
  assert.equal(hits.length, 6, String(hits.length));
  assert.deepEqual(hits.map((h) => h.down), [true, false, true, false, true, false]);
  const soft = run((t) => ({ x: 0, y: Math.min(0.5, t * 1.6) }), 1);
  const hard = run((t) => ({ x: 0, y: Math.min(0.8, t * 7) }), 1);
  assert.equal(soft.length + hard.length, 2);
  assert.ok(hard[0].force > soft[0].force + 0.2);
});

test("band: the t'rưng", () => {
  const at = (i, y) => ({ x: ((i + 0.5) / 6 - 0.5) * band.TRUNG.wide, y });
  for (let i = 0; i < 6; i++) assert.equal(band.tubeAt(at(i, 1)), i);
  assert.equal(band.tubeAt(at(6, 1)), -1);
  let r = band.trungStep(null, at(0, 0.2));
  r = band.trungStep(r.state, at(0, 1));
  assert.deepEqual(r.tubes, [0], 'the hand comes down');
  r = band.trungStep(r.state, at(0, 1.2));
  assert.deepEqual(r.tubes, []);
  r = band.trungStep(r.state, at(3, 1.2));
  assert.deepEqual(r.tubes, [1, 2, 3], 'the hand slides over the tubes');
  r = band.trungStep(r.state, at(3, 2.6));
  r = band.trungStep(r.state, at(3, 1.5));
  assert.deepEqual(r.tubes, [], 'the hand comes from below');
  assert.deepEqual(band.trungStep(r.state, null), { state: null, tubes: [] });
});

test('band: the instruments change one after the other', () => {
  let kind = 'violin';
  const all = band.KINDS.map(() => (kind = band.nextKind(kind)));
  assert.equal(new Set(all).size, band.KINDS.length);
  assert.equal(kind, 'violin');
  assert.equal(new Set([0, 1, 2].map(band.firstKind)).size, 3);
});

test('band: rounds at each level', () => {
  const rand = seeded(11);
  const names = new Set();
  for (let i = 0; i < 200; i++) {
    for (const level of [1, 2, 3, 4]) {
      for (const step of [1, 2]) {
        const r = band.makeRound(level, step, rand);
        assert.equal(r.tasks.length, level === 1 ? 1 : level < 4 && step === 2 ? 3 : 2);
        assert.equal(r.friends.length, level === 1 ? band.FREE_FRIENDS : r.tasks.length);
        assert.equal(new Set(r.friends).size, r.friends.length);
        for (const [k, task] of r.tasks.entries()) {
          names.add(band.taskName(task));
          assert.equal(Boolean(task.pace), level === 2 || level === 4);
          assert.equal(Boolean(task.pitch), level >= 3);
          assert.equal(Boolean(task.listen), level === 4 && step === 2);
          if (k) assert.notEqual(band.taskName(task), band.taskName(r.tasks[k - 1]), 'the next task is a different one');
        }
      }
    }
  }
  assert.equal(names.size, 9);
});

test('band: only the correct music helps, and no music takes something away', () => {
  const free = { need: 10 };
  assert.deepEqual(band.earn(free, band.hitPlay(Infinity, 0)), { good: 0.4, wrong: 0 });
  const fast = { pace: 'fast', need: 3 };
  assert.ok(band.earn(fast, band.hitPlay(0.3, 0)).good > 0);
  assert.deepEqual(band.earn(fast, band.hitPlay(0.9, 0)), { good: 0, wrong: 0.9 });
  assert.deepEqual(band.earn(fast, band.hitPlay(0.5, 0)), { good: 0, wrong: 0 }, 'between slow and fast');
  const both = { pace: 'slow', pitch: 'high', need: 3 };
  assert.ok(band.earn(both, band.bowPlay(0.12, 5, 0.1)).good > 0);
  assert.equal(band.earn(both, band.bowPlay(0.12, 1, 0.1)).good, 0);
  assert.equal(band.earn(both, band.bowPlay(0.4, 5, 0.1)).good, 0);
  assert.ok(band.shareOf(1) === 1 && band.shareOf(3) * 3 > 1, 'three children are quicker than one');
});

test('band: Sỏi shows a task with the correct music', () => {
  for (const pace of [undefined, 'fast', 'slow']) {
    for (const pitch of [undefined, 'high', 'low']) {
      const task = { pace, pitch };
      const notes = band.demoOf(task);
      assert.ok(notes.reduce((a, [, s]) => a + s, 0) < 3, 'a short example');
      for (const [note, s] of notes) {
        assert.ok(note >= 0 && note < band.BAND_NOTES.length);
        assert.ok(band.earn(task, band.hitPlay(s, note)).good > 0, `${pace} ${pitch} ${note} ${s}`);
      }
    }
  }
});
