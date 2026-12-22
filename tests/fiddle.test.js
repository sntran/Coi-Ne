// Tests for the violin and the đàn cò: the computed strings, bow, and body (js/logic/bow.js) and their screens.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Fiddle, FIDDLES, MAX_BOW, stringOf, fingerAt, bowSpeed, resonances } from '../js/logic/bow.js';
import { PIANO, INSTRUMENTS, fiveNotes, startTake, addToTake, addTrack, normalizeTracks } from '../js/logic/music.js';
import { readText, readJson } from './helpers.js';

const frequency = (m) => 440 * 2 ** ((m - 69) / 12);

/** Play for some seconds. each(t) moves the bow and the fingers. */
function play(fiddle, seconds, each = () => {}) {
  const blocks = Math.ceil((seconds * fiddle.rate) / 128);
  const left = new Float32Array(blocks * 128);
  const right = new Float32Array(blocks * 128);
  for (let i = 0; i < blocks; i++) {
    each((i * 128) / fiddle.rate);
    fiddle.process(left.subarray(i * 128, i * 128 + 128), right.subarray(i * 128, i * 128 + 128));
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

const NAMES = Object.keys(FIDDLES);

test('fiddles: the notes, and the finger is on the correct string and place', () => {
  assert.deepEqual(FIDDLES.violin.notes, PIANO);
  assert.deepEqual(FIDDLES.co.notes, fiveNotes(60, 6), 'the five-note scale');
  assert.deepEqual([55, 62, 69, 76].map((m) => stringOf(m)), [0, 1, 2, 3]);
  assert.equal(stringOf(60), 0, 'Đô is on the string Sol');
  assert.equal(stringOf(64), 1, 'Mi is on the string Rê');
  assert.equal(stringOf(72), 2, 'the high Đô is on the string La');
  assert.deepEqual(FIDDLES.co.notes.map((m) => stringOf(m, 'co')), [0, 0, 0, 1, 1, 1]);
  assert.equal(fingerAt(62), 0, 'Rê needs no finger');
  // Two half tones up: the string is 11 % shorter. Five half tones up: 25 %.
  assert.ok(Math.abs(fingerAt(64) - 0.109) < 0.001);
  assert.ok(Math.abs(fingerAt(60) - 0.251) < 0.001);
  assert.ok(Math.abs(fingerAt(72, 'co') - 0.251) < 0.001);
});

test('fiddles: one set of resonances for the strings and the body', () => {
  for (const name of NAMES) {
    const kind = FIDDLES[name];
    const list = resonances(kind);
    const hertz = list.map((m) => m.w / 2 / Math.PI);
    for (let i = 1; i < list.length; i++) assert.ok(hertz[i] > hertz[i - 1]);
    // Each open string has its own low resonance near its note. The body moves it only a little.
    kind.strings.forEach((s, i) => {
      const near = list.filter((m, k) => Math.abs(1200 * Math.log2(hertz[k] / frequency(s.midi))) < 25);
      assert.ok(near.some((m) => Math.abs(m.sizes[i]) === Math.max(...m.sizes.map(Math.abs))), `${name}, string ${i}`);
    });
    assert.ok(list.every((m) => m.loss > 0 && m.loss < m.w), 'each resonance becomes quiet');
  }
});

/** The number of slips in each period of the note, and the distance from the note in cents. */
function measure(name, rate, speed, note, light = false) {
  const f = new Fiddle(name, rate);
  if (light) f.lighter();
  f.finger(note);
  f.bow(speed);
  const s = f.strings[stringOf(note, name)];
  let slips = 0;
  const { left } = play(f, 0.6, (t) => {
    f.noteAge = 0; // no vibrato
    if (t < 0.3) slips = s.slipCount;
  });
  return { slips: (s.slipCount - slips) / 0.3 / frequency(note), cents: centsFrom(left, Math.round(rate * 0.45), note, rate) };
}

test('fiddles: each note is clean and in tune with a slow, a medium, and a fast bow', () => {
  for (const name of NAMES) {
    for (const [rate, light] of [[44100, false], [48000, false], [48000, true]]) {
      for (const speed of [0.06, 0.2, 0.5]) {
        for (const note of FIDDLES[name].notes) {
          const m = measure(name, rate, speed, note, light);
          const text = `${name} ${note}, bow ${speed}, rate ${rate}${light ? ', slow device' : ''}`;
          // The string of a clean note slips one time in each period.
          assert.ok(Math.abs(m.slips - 1) < 0.06, `${text}: the string scratches (${m.slips.toFixed(2)})`);
          assert.ok(Math.abs(m.cents) < (light ? 25 : 12), `${text}: not in tune (${m.cents.toFixed(1)})`);
        }
      }
    }
  }
});

test('fiddles: a fast bow is louder, both directions sound, and each note starts soon', () => {
  for (const name of NAMES) {
    const make = (speed) => { const f = new Fiddle(name); f.bow(speed); return f; };
    const loud = (speed) => loudness(play(make(speed), 0.6).left, 14400);
    assert.ok(loud(0.4) > loud(0.2) && loud(0.2) > loud(0.08) && loud(0.08) > 0.01, name);
    assert.ok(Math.abs(loud(-0.3) / loud(0.3) - 1) < 0.25, name);
    const { left } = play(make(0.3), 0.5);
    assert.ok(loudness(left, 2400, 4800) > 0.4 * loudness(left, 14400), `${name}: the note is there after 50 to 100 ms`);
  }
});

test('fiddles: a string that nobody plays rings with the others, and then the instrument is quiet', () => {
  const v = new Fiddle('violin');
  assert.equal(v.quiet, true);
  v.finger(62);
  v.bow(0.3);
  play(v, 0.6);
  const [sol, re, la] = v.levels();
  assert.ok(re > 4 * sol && re > 4 * la, 'the string with the bow moves the most');
  assert.ok(sol > 1e-4 && la > 1e-4, 'the other strings move a little');
  for (const name of NAMES) {
    const f = new Fiddle(name);
    f.bow(0.3);
    play(f, 0.4);
    f.bow(0);
    play(f, 6);
    assert.equal(f.quiet, true, name);
    assert.ok(f.levels().every((l) => l === 0));
    // A pluck wakes it up.
    f.pluck(67);
    const { left } = play(f, 0.6);
    assert.ok(loudness(left, 0, 4800) > 0.02 && loudness(left, 19200) < loudness(left, 0, 4800) / 2, name);
  }
});

test('đàn cò: the finger slides to the next note on the same string', () => {
  const f = new Fiddle('co');
  f.finger(62);
  f.bow(0.2);
  play(f, 0.3);
  f.finger(65);
  play(f, 0.02);
  assert.ok(f.at > fingerAt(62, 'co') + 0.01 && f.at < fingerAt(65, 'co') - 0.01, 'the finger is on its way');
  play(f, 0.3);
  assert.ok(Math.abs(f.at - fingerAt(65, 'co')) < 0.001);
  // A note between two keys is possible too.
  f.finger(65.5);
  play(f, 0.3);
  f.noteAge = 0;
  assert.ok(Math.abs(centsFrom(play(f, 0.3, () => { f.noteAge = 0; }).left, 9000, 65.5, 48000)) < 14);
});

test('fiddles: wild play stays a sound: no break, and never too loud', () => {
  for (const name of NAMES) {
    const v = new Fiddle(name, 44100);
    const { notes } = FIDDLES[name];
    let k = 0;
    const { left, right } = play(v, 6, (t) => {
      v.bow(3 * Math.sin(t * t * 4));
      if (++k % 50 === 0) v.finger(notes[(k / 50) % notes.length]);
      if (k % 170 === 0) v.pluck(48 + (k % 40));
    });
    for (const x of [left, right]) assert.ok(x.every((q) => Number.isFinite(q) && Math.abs(q) < 1), name);
    assert.ok(Math.abs(v.speed) <= MAX_BOW);
  }
});
test('fiddles: the finger on the screen moves the bow, and a finger that stops takes it away', () => {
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

test('fiddles: they are in the studio, their texts are there, and they work offline', () => {
  for (const name of NAMES) {
    assert.ok(INSTRUMENTS.includes(name));
    const take = addToTake(startTake(0), 100, { inst: name, arg: { m: 60, v: 0.3 }, ms: 500 }).take;
    assert.equal(normalizeTracks(JSON.parse(JSON.stringify(addTrack([], take))))[0].inst, name);
    for (const lang of ['vi', 'en']) for (const key of [`music.${name}`, `music.how.${name}`, 'music.bow']) assert.ok(readJson(`lang/${lang}.json`)[key], `${lang} ${key}`);
    assert.match(readText('css/app.css'), new RegExp(`\\.dot-${name} `), 'a color in the studio');
  }
  const files = readText('sw.js');
  for (const f of ['js/logic/bow.js', 'js/core/fiddle.js', 'js/core/fiddle-worklet.js']) assert.ok(files.includes(f), f);
});
