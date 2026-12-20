// Tests for the music studio: the full keyboard, the tracks, and the beat maker.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  KEY_LOW, KEY_HIGH, WHITE_KEYS, isBlack, whiteIndex, MIDDLE_C, clampStart, keyView, noteIndex, octaveOf, NOTE_COLORS,
  MAX_TRACKS, normalizeTracks, addTrack, toggleMute, removeTrack, songLength, startTake, addToTake,
  BEAT, BEAT_ROWS, BEAT_STEPS, TEMPOS, defaultPattern, normalizePattern, toggleStep, padsAt, MUSIC_SCREENS, INSTRUMENTS, PADS,
} from '../js/logic/music.js';
import { readJson } from './helpers.js';

test('keyboard: 88 keys, 52 white keys, from A0 to C8', () => {
  assert.equal(KEY_HIGH - KEY_LOW + 1, 88);
  assert.equal(WHITE_KEYS.length, 52);
  assert.equal(WHITE_KEYS[0], 21);
  assert.equal(WHITE_KEYS.at(-1), 108);
  assert.ok(isBlack(61) && isBlack(70) && !isBlack(60) && !isBlack(64) && !isBlack(65));
  assert.equal(WHITE_KEYS[MIDDLE_C], 60);
  assert.equal(whiteIndex(61), MIDDLE_C, 'a black key gives the white key under it');
  assert.equal(octaveOf(60), 4);
  assert.equal(octaveOf(21), 0);
});

test('keyboard: a view stays on the keyboard and has the black keys between its white keys', () => {
  assert.equal(clampStart(-5, 8), 0);
  assert.equal(clampStart(60, 8), 52 - 8);
  assert.equal(clampStart(10.4, 8), 10);
  const v = keyView(MIDDLE_C, 8);
  assert.deepEqual(v.whites, [60, 62, 64, 65, 67, 69, 71, 72]);
  assert.deepEqual(v.blacks, [{ midi: 61, after: 0 }, { midi: 63, after: 1 }, { midi: 66, after: 3 }, { midi: 68, after: 4 }, { midi: 70, after: 5 }]);
  // The black key after the last white key of the view is not in the view.
  assert.ok(keyView(MIDDLE_C, 5).blacks.every((b) => b.after < 4));
  // The last view ends with C8, with no black key after it.
  const end = keyView(99, 8);
  assert.equal(end.whites.at(-1), 108);
  assert.ok(end.blacks.every((b) => b.midi < 108));
  for (let s = 0; s <= 52 - 7; s++) {
    const view = keyView(s, 7);
    assert.equal(view.whites.length, 7);
    // Between 7 white keys there are 6 gaps. E-F and B-C have no black key.
    assert.ok([4, 5].includes(view.blacks.length), `view at ${s}`);
    if (view.whites[0] % 12 === 0) assert.equal(view.blacks.length, 5, 'an octave from C has 5 black keys');
  }
});

test('keyboard: note names and colors are the same in each octave', () => {
  const vi = readJson('lang/vi.json');
  const en = readJson('lang/en.json');
  assert.deepEqual([60, 62, 64, 65, 67, 69, 71].map(noteIndex), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(noteIndex(72), 0);
  assert.equal(noteIndex(61), -1);
  assert.equal(NOTE_COLORS.length, 7);
  assert.equal(vi['music.note.0'], 'Đô');
  assert.equal(en['music.note.6'], 'Ti');
  for (let i = 0; i < 7; i++) assert.ok(vi[`music.letter.${i}`] && en[`music.letter.${i}`]);
});

test('studio: a take becomes a track, with the instrument of most of its notes', () => {
  let take = startTake(1000);
  take = addToTake(take, 1100, { inst: 'piano', arg: { m: 60, s: 'piano' }, ms: 300 }).take;
  take = addToTake(take, 1500, { inst: 'piano', arg: { m: 64, s: 'organ' }, ms: 300 }).take;
  take = addToTake(take, 1600, { inst: 'drums', arg: 'kick' }).take;
  let tracks = addTrack([], take);
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].inst, 'piano');
  assert.equal(tracks[0].muted, false);
  assert.equal(addTrack(tracks, startTake(0)), tracks, 'an empty take adds no track');
  for (let i = 1; i < MAX_TRACKS + 2; i++) tracks = addTrack(tracks, take);
  assert.equal(tracks.length, MAX_TRACKS);
  // A muted track does not count in the length of the song.
  // The last note to end is at 500 ms, and it is 300 ms long. Then it can ring for one second.
  assert.equal(songLength(tracks), 500 + 300 + 1000);
  tracks = toggleMute(tracks, 0);
  assert.equal(tracks[0].muted, true);
  assert.equal(toggleMute(tracks, 0)[0].muted, false);
  assert.equal(songLength(tracks.map((tr) => ({ ...tr, muted: true }))), 0);
  tracks = removeTrack(tracks, 0);
  assert.equal(tracks.length, MAX_TRACKS - 1);
});

test('studio: bad data from the browser storage gives no tracks', () => {
  assert.deepEqual(normalizeTracks(null), []);
  assert.deepEqual(normalizeTracks('x'), []);
  const raw = [
    { inst: 'piano', muted: 1, events: [{ t: 0, inst: 'piano', arg: { m: 60, s: 'piano' } }, { t: -1, inst: 'piano' }, { t: 5, inst: 'robot' }, null] },
    { inst: 'robot', events: [{ t: 3, inst: 'drums', arg: 'kick' }] },
    { inst: 'guitar', events: [] },
  ];
  const tracks = normalizeTracks(raw);
  assert.equal(tracks.length, 2);
  assert.equal(tracks[0].events.length, 1);
  assert.equal(tracks[0].muted, true);
  assert.equal(tracks[1].inst, 'piano');
  assert.equal(normalizeTracks(Array(9).fill(raw[0])).length, MAX_TRACKS);
});

test('beat maker: the first pattern is the drum beat of the studio, and a tap turns a step on or off', () => {
  assert.ok(BEAT_ROWS.every((pad) => PADS.includes(pad)));
  const p = defaultPattern();
  assert.equal(p.length, BEAT_ROWS.length);
  for (let s = 0; s < BEAT_STEPS; s++) assert.deepEqual(padsAt(p, s).sort(), BEAT[s].filter((pad) => BEAT_ROWS.includes(pad)).sort());
  const q = toggleStep(p, 0, 3);
  assert.equal(q[0][3], !p[0][3]);
  assert.deepEqual(toggleStep(q, 0, 3), p);
  assert.equal(p[0][3], defaultPattern()[0][3], 'the old pattern does not change');
  assert.deepEqual(padsAt(p, BEAT_STEPS), padsAt(p, 0), 'the steps go around');
  assert.deepEqual(normalizePattern(null), p);
  assert.deepEqual(normalizePattern([[1]]), p);
  const odd = normalizePattern([Array(8).fill(1), 'x', Array(3).fill(true), Array(8).fill(0)]);
  assert.deepEqual(odd[0], Array(8).fill(true));
  assert.deepEqual(odd[1], Array(8).fill(false));
  assert.ok(TEMPOS.slow < TEMPOS.mid && TEMPOS.mid < TEMPOS.fast);
});

test('music: the screens are the instruments, the beat maker, and the studio', () => {
  assert.deepEqual(MUSIC_SCREENS, [...INSTRUMENTS, 'beat', 'studio']);
  const vi = readJson('lang/vi.json');
  for (const id of INSTRUMENTS) assert.ok(vi[`music.how.${id}`], id);
  for (const id of ['beat', 'studio']) assert.ok(vi[`music.how.${id}`], id);
});
