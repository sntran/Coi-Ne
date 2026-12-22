// Tests for the violin: the computed string and bow (js/logic/bow.js) and its screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Violin, VIOLIN_NOTES, OPEN_STRINGS, MAX_BOW, stringOf, fingerAt, bowSpeed } from '../js/logic/bow.js';
import { PIANO, INSTRUMENTS, startTake, addToTake, addTrack, normalizeTracks } from '../js/logic/music.js';
import { readText, readJson } from './helpers.js';

const frequency = (m) => 440 * 2 ** ((m - 69) / 12);

/** Play for some seconds. each(t) moves the bow and the fingers. */
function play(violin, seconds, each = () => {}) {
  const blocks = Math.ceil((seconds * violin.rate) / 128);
  const left = new Float32Array(blocks * 128);
  const right = new Float32Array(blocks * 128);
  for (let i = 0; i < blocks; i++) {
    each((i * 128) / violin.rate);
    violin.process(left.subarray(i * 128, i * 128 + 128), right.subarray(i * 128, i * 128 + 128));
  }
  return { left, right };
}

const loudness = (x, from = 0, to = x.length) => Math.sqrt(x.subarray(from, to).reduce((sum, v) => sum + v * v, 0) / (to - from));

/** How far the sound is from a note, in cents (a half tone has 100). It compares the sound with itself some periods later. */
function centsFrom(x, from, note, rate) {
  const period = rate / frequency(note);
  const times = Math.max(1, Math.round(700 / period));
  const same = (lag) => {
    let a = 0; let b = 0; let c = 0;
    for (let i = from; i < from + 4800; i++) { a += x[i] * x[i - lag]; b += x[i] ** 2; c += x[i - lag] ** 2; }
    return a / Math.sqrt(b * c);
  };
  let best = 0;
  let top = -1;
  for (let lag = Math.floor(period * times * 0.97); lag <= period * times * 1.03; lag++) {
    const v = same(lag);
    if (v > top) { top = v; best = lag; }
  }
  const [l, m, r] = [same(best - 1), top, same(best + 1)];
  return 1200 * Math.log2((rate * times) / (best + (0.5 * (l - r)) / (l - 2 * m + r)) / frequency(note));
}

test('violin: the notes are the first eight white keys, and the finger is on the correct string and place', () => {
  assert.deepEqual([...VIOLIN_NOTES], PIANO);
  assert.deepEqual(OPEN_STRINGS.map(stringOf), [0, 1, 2, 3]);
  assert.equal(stringOf(60), 0, 'Đô is on the string Sol');
  assert.equal(stringOf(64), 1, 'Mi is on the string Rê');
  assert.equal(stringOf(72), 2, 'the high Đô is on the string La');
  assert.equal(fingerAt(62), 0, 'Rê needs no finger');
  // Two half tones up: the string is 11 % shorter. Five half tones up: 25 %.
  assert.ok(Math.abs(fingerAt(64) - 0.109) < 0.001);
  assert.ok(Math.abs(fingerAt(60) - 0.251) < 0.001);
});

test('violin: each note is clean and in tune with a slow, a medium, and a fast bow', () => {
  for (const rate of [44100, 48000]) {
    for (const speed of [0.06, 0.2, 0.5]) {
      for (const note of VIOLIN_NOTES) {
        const v = new Violin(rate);
        v.finger(note);
        const s = v.strings[stringOf(note)];
        let slips = 0;
        const { left } = play(v, 0.6, (t) => {
          v.bow(speed);
          v.noteAge = 0; // no vibrato
          if (t < 0.3) slips = s.slipCount;
        });
        const name = `note ${note}, bow ${speed}, rate ${rate}`;
        // The string of a clean note slips one time in each period.
        assert.ok(Math.abs((s.slipCount - slips) / 0.3 / frequency(note) - 1) < 0.06, `${name}: the string scratches`);
        assert.ok(Math.abs(centsFrom(left, Math.round(rate * 0.45), note, rate)) < 12, `${name}: not in tune`);
      }
    }
  }
});

test('violin: a fast bow is louder, both directions sound, and each note starts soon', () => {
  const loud = (speed) => { const v = new Violin(48000); return loudness(play(v, 0.6, () => v.bow(speed)).left, 14400); };
  assert.ok(loud(0.4) > loud(0.2) && loud(0.2) > loud(0.08) && loud(0.08) > 0.01);
  assert.ok(Math.abs(loud(-0.3) / loud(0.3) - 1) < 0.25);
  const v = new Violin(48000);
  const { left } = play(v, 0.5, () => v.bow(0.3));
  assert.ok(loudness(left, 2400, 4800) > 0.5 * loudness(left, 14400), 'the note is there after 50 to 100 ms');
});

test('violin: a string that nobody plays rings with the others, and then the violin is quiet', () => {
  const v = new Violin(48000);
  assert.equal(v.quiet, true);
  v.finger(62);
  play(v, 0.6, () => v.bow(0.3));
  const [sol, re, la] = v.levels();
  assert.ok(re > 10 * sol && re > 10 * la, 'the string with the bow moves the most');
  assert.ok(sol > 1e-4 && la > 1e-4, 'the other strings move a little');
  v.bow(0);
  play(v, 6);
  assert.equal(v.quiet, true);
  assert.deepEqual(v.levels(), [0, 0, 0, 0]);
  // A pluck wakes it up.
  v.pluck(67);
  const { left } = play(v, 0.4);
  assert.ok(loudness(left, 0, 4800) > 0.02 && loudness(left, 14400) < loudness(left, 0, 4800) / 3);
});

test('violin: wild play stays a sound: no break, and never too loud', () => {
  const v = new Violin(44100);
  let k = 0;
  const { left, right } = play(v, 8, (t) => {
    v.bow(3 * Math.sin(t * t * 4));
    if (++k % 50 === 0) v.finger(VIOLIN_NOTES[(k / 50) % 8]);
    if (k % 170 === 0) v.pluck(48 + (k % 40));
  });
  for (const x of [left, right]) assert.ok(x.every((q) => Number.isFinite(q) && Math.abs(q) < 1));
  assert.ok(Math.abs(v.speed) <= MAX_BOW);
});

test('violin: the finger on the screen moves the bow, and a finger that stops takes it away', () => {
  let speed = 0;
  // One width of the violin each second, 60 pictures each second.
  for (let i = 0; i < 30; i++) speed = bowSpeed(speed, 1 / 60, 1 / 60);
  assert.ok(speed > 0.25 && speed < 0.4);
  for (let i = 0; i < 30; i++) speed = bowSpeed(speed, -1 / 60, 1 / 60);
  assert.ok(speed < -0.25);
  for (let i = 0; i < 30; i++) speed = bowSpeed(speed, 0, 1 / 60);
  assert.equal(speed, 0);
  assert.equal(bowSpeed(0, 5, 1 / 60), MAX_BOW);
});

test('violin: it is in the studio, its texts are there, and it works offline', () => {
  assert.ok(INSTRUMENTS.includes('violin'));
  const take = addToTake(startTake(0), 100, { inst: 'violin', arg: { m: 60, v: 0.3 }, ms: 500 }).take;
  assert.equal(normalizeTracks(JSON.parse(JSON.stringify(addTrack([], take))))[0].inst, 'violin');
  for (const lang of ['vi', 'en']) for (const key of ['music.violin', 'music.how.violin', 'music.bow']) assert.ok(readJson(`lang/${lang}.json`)[key], `${lang} ${key}`);
  const files = readText('sw.js');
  for (const f of ['js/logic/bow.js', 'js/core/violin.js', 'js/core/violin-worklet.js']) assert.ok(files.includes(f), f);
});
