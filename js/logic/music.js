// Data and rules for the musical instruments game (Nhạc cụ). These functions do not use the DOM.

import { PAPER } from './paper-colors.js';

// The Vietnamese instruments, then the instruments of a band.
export const INSTRUMENTS = ['trung', 'trong', 'sao', 'bau', 'co', 'tranh', 'piano', 'drums', 'guitar', 'violin'];

// The notes of each instrument, as indexes into SCALE in js/core/sound.js.
export const NOTES = {
  trung: [0, 1, 2, 3, 4, 5],
  sao: [5, 6, 7, 8, 9, 10],
};

export const BAU_BASE = 196;
export const BAU_MAX_BEND = 7;

/** The pitch ratio of the đàn bầu for a lever position from 0 (rest) to 1 (full bend). */
export function bendRatio(position) {
  const p = Math.min(1, Math.max(0, position));
  return 2 ** ((p * BAU_MAX_BEND) / 12);
}

/** The frequency of a MIDI note number. 69 is A4, 440 Hz. */
export function midiToFreq(m) {
  return 440 * 2 ** ((m - 69) / 12);
}

/** The Vietnamese five-note scale (hò, xự, xang, xê, cống: C, D, F, G, A), from a start note. */
export function fiveNotes(start, count) {
  const steps = [0, 2, 5, 7, 9];
  return Array.from({ length: count }, (_, i) => start + 12 * Math.floor(i / 5) + steps[i % 5]);
}

// Đàn tranh: 16 strings in the five-note scale, from C3. All notes sound good together.
export const TRANH = fiveNotes(48, 16);

// The keyboard: C4 to C5, the white keys.
export const PIANO = [60, 62, 64, 65, 67, 69, 71, 72];

// The guitar: four chords. Each chord has a note for each string, from the low string to the high string.
// null is a string that the chord does not use.
export const CHORDS = {
  C: [null, 48, 52, 55, 60, 64],
  G: [43, 47, 50, 55, 59, 67],
  Am: [null, 45, 52, 57, 60, 64],
  F: [41, 48, 53, 57, 60, 65],
};
export const CHORD_ORDER = ['C', 'G', 'Am', 'F'];

// The drum set: the pads, in order.
export const PADS = ['kick', 'snare', 'hihat', 'crash', 'tomHigh', 'tomLow'];

// The drum beat: one bar of eight steps. Each step has the pads that sound on it.
export const BEAT_TEMPO = 96;
export const BEAT = [['kick', 'hihat'], ['hihat'], ['snare', 'hihat'], ['hihat'], ['kick', 'hihat'], ['kick', 'hihat'], ['snare', 'hihat'], ['hihat']];

/** The time of one step of the beat, in milliseconds. A step is half of a beat. */
export function stepMs(tempo = BEAT_TEMPO) {
  return 60000 / tempo / 2;
}

// A recording ("take") keeps what the child plays: the time, the instrument, and the note.
export const MAX_TAKE_MS = 20000;
export const MAX_TAKE_EVENTS = 400;

export function startTake(now) {
  return { start: now, events: [] };
}

/**
 * Add one sound to the recording.
 * @returns {{take: object, full: boolean}} full is true when the recording is at its end.
 */
export function addToTake(take, now, sound) {
  const t = Math.max(0, Math.round(now - take.start));
  if (t > MAX_TAKE_MS || take.events.length >= MAX_TAKE_EVENTS) return { take, full: true };
  const next = { ...take, events: [...take.events, { t, ...sound }] };
  return { take: next, full: t >= MAX_TAKE_MS || next.events.length >= MAX_TAKE_EVENTS };
}

/** The time that the recording takes to play, in milliseconds. A last note can ring for one second. */
export function takeLength(take) {
  if (!take || !take.events.length) return 0;
  // A held note goes into the recording when it ends, so the events are not always in time order.
  return Math.max(...take.events.map((e) => e.t + (e.ms || 0))) + 1000;
}

// The screens of the game: the instruments, the beat maker, and the studio.
export const MUSIC_SCREENS = [...INSTRUMENTS, 'beat', 'studio'];

// The full keyboard: 88 keys, from A0 (MIDI 21) to C8 (MIDI 108). 52 keys are white.
export const KEY_LOW = 21;
export const KEY_HIGH = 108;
const BLACK = new Set([1, 3, 6, 8, 10]);
// The note of each white key in an octave: C D E F G A B.
const WHITE_STEPS = [0, 2, 4, 5, 7, 9, 11];

export function isBlack(m) {
  return BLACK.has(((m % 12) + 12) % 12);
}

export const WHITE_KEYS = Array.from({ length: KEY_HIGH - KEY_LOW + 1 }, (_, i) => KEY_LOW + i).filter((m) => !isBlack(m));

/** The place of a white key in WHITE_KEYS. A black key gives the place of the white key under it. */
export function whiteIndex(m) {
  const w = isBlack(m) ? m - 1 : m;
  return WHITE_KEYS.indexOf(w);
}

/** The place of C4 (middle C) in WHITE_KEYS. */
export const MIDDLE_C = whiteIndex(60);

/** The first white key of a view, so that the view stays on the keyboard. */
export function clampStart(start, count) {
  return Math.min(WHITE_KEYS.length - count, Math.max(0, Math.round(start)));
}

/**
 * The keys in a view of `count` white keys, from the white key at `start`.
 * @returns {{whites: number[], blacks: {midi: number, after: number}[]}} after is the place in the view
 *   of the white key at the left of the black key (in a vertical view, the white key under it).
 */
export function keyView(start, count) {
  const s = clampStart(start, count);
  const whites = WHITE_KEYS.slice(s, s + count);
  const blacks = [];
  whites.forEach((m, i) => {
    if (i < whites.length - 1 && isBlack(m + 1) && m + 1 <= KEY_HIGH) blacks.push({ midi: m + 1, after: i });
  });
  return { whites, blacks };
}

/** The name of a white key, 0 to 6 for C to B (Đô to Si). A black key gives -1. */
export function noteIndex(m) {
  return WHITE_STEPS.indexOf(((m % 12) + 12) % 12);
}

/** The octave number of a key: C4 is middle C. */
export function octaveOf(m) {
  return Math.floor(m / 12) - 1;
}

// A color for each note name, the same in all octaves: Đô red, Rê orange, Mi yellow, Fa green,
// Sol teal, La blue, Si purple. Many first music books for children use colors like these.
export const NOTE_COLORS = ['red', 'orange', 'yellow', 'green', 'sea', 'deep', 'purple'].map((name) => PAPER[name]);

// The studio: up to 4 tracks. Each track is a recording of one instrument. While the child records
// a new track, the other tracks play, so the parts fit together.
export const MAX_TRACKS = 4;

const okEvent = (e) => e && typeof e.t === 'number' && e.t >= 0 && typeof e.inst === 'string' && INSTRUMENTS.includes(e.inst);

/** Check the tracks from the storage. Bad data gives no tracks. */
export function normalizeTracks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_TRACKS).map((tr) => ({
    inst: INSTRUMENTS.includes(tr?.inst) ? tr.inst : 'piano',
    muted: Boolean(tr?.muted),
    events: Array.isArray(tr?.events) ? tr.events.filter(okEvent).slice(0, MAX_TAKE_EVENTS) : [],
  })).filter((tr) => tr.events.length);
}

/** Add a recording as a new track. Returns the same list when the studio is full or the take is empty. */
export function addTrack(tracks, take) {
  if (!take || !take.events.length || tracks.length >= MAX_TRACKS) return tracks;
  // The instrument of a track is the instrument of most of its notes.
  const count = {};
  for (const e of take.events) count[e.inst] = (count[e.inst] || 0) + 1;
  const inst = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  return [...tracks, { inst, muted: false, events: take.events }];
}

export function toggleMute(tracks, i) {
  return tracks.map((tr, k) => (k === i ? { ...tr, muted: !tr.muted } : tr));
}

export function removeTrack(tracks, i) {
  return tracks.filter((_, k) => k !== i);
}

/** The time that the tracks take to play, in milliseconds. Muted tracks do not count. */
export function songLength(tracks) {
  return Math.max(0, ...tracks.filter((tr) => !tr.muted).map((tr) => takeLength(tr)));
}

// The beat maker: 4 rows of drums and 8 steps. A step is half of a beat.
export const BEAT_ROWS = ['crash', 'hihat', 'snare', 'kick'];
export const BEAT_STEPS = 8;
export const TEMPOS = { slow: 76, mid: 96, fast: 120 };

/** The first pattern: the drum beat of the studio. */
export function defaultPattern() {
  return BEAT_ROWS.map((pad) => BEAT.map((pads) => pads.includes(pad)));
}

export function normalizePattern(raw) {
  if (!Array.isArray(raw) || raw.length !== BEAT_ROWS.length) return defaultPattern();
  return raw.map((row) => (Array.isArray(row) && row.length === BEAT_STEPS ? row.map(Boolean) : Array(BEAT_STEPS).fill(false)));
}

export function toggleStep(pattern, row, step) {
  return pattern.map((r, i) => (i === row ? r.map((on, k) => (k === step ? !on : on)) : r));
}

/** The pads that sound at a step of the pattern. */
export function padsAt(pattern, step) {
  return BEAT_ROWS.filter((_, i) => pattern[i][step % BEAT_STEPS]);
}
