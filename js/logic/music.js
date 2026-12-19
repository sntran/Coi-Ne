// Data and rules for the musical instruments game (Nhạc cụ). These functions do not use the DOM.

// Four Vietnamese instruments, then four instruments of a band.
export const INSTRUMENTS = ['trung', 'trong', 'sao', 'bau', 'tranh', 'piano', 'drums', 'guitar'];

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
  return take.events[take.events.length - 1].t + (take.events[take.events.length - 1].ms || 0) + 1000;
}
