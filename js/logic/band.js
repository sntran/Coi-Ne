// The rules of Ban nhạc tí hon (The little band). Each child holds an instrument that is not there, and plays it in the
// air: one hand moves the bow or hits the strings, and the other hand sets the note. The t'rưng and the drums use both
// hands. All the notes are from the five-note scale, so the children sound good together. No DOM.
//
// A place is in body sizes from the neck of the child: x to the right of the screen, y down. So the game is the same
// for a small child and for a tall one, near the camera and far from it.

import { MAX_BOW } from './bow.js';

// Each level has 2 steps (see STEPS in progress.js).
export const BAND_STEPS = Object.freeze([2, 2, 2, 2]);

export const KINDS = Object.freeze(['violin', 'co', 'trung', 'guitar', 'drums']);
/** The instruments with a bow. */
export const BOWED = Object.freeze(['violin', 'co']);
/** The instruments that both hands hit. */
export const HIT = Object.freeze(['trung', 'drums']);

/** The notes from low to high (MIDI): Đô, Rê, Fa, Sol, La, and the high Đô. */
export const BAND_NOTES = Object.freeze([60, 62, 65, 67, 69, 72]);
/** The strings of the guitar for each place of the left hand. They have only notes of the five-note scale. */
export const BAND_CHORDS = Object.freeze([
  [36, 43, 48, 55, 60], [38, 45, 50, 57, 62], [41, 48, 53, 57, 65], [43, 50, 55, 62, 67], [45, 50, 57, 62, 69], [48, 53, 57, 65, 72],
]);
const TOP_NOTE = BAND_NOTES.length - 1;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The movement of a hand -------------------------------------------------------------------------

// The camera sees a hand 15 to 30 times each second, and the place shakes a little. The speed follows in this time.
const SPEED_S = 0.07;
// A hand cannot go farther than this between two looks. The tracker lost it, and it found it again.
const TOO_FAR = 1.4;

/**
 * The speed of a hand.
 * @param {{x, y, vx, vy}|null} s the state after the last look
 * @param {{x: number, y: number}|null} at the place of the hand, or null when the camera does not see it
 * @param {number} dt the time since then, in seconds
 * @returns {{x, y, vx, vy}|null} the speed in body sizes each second
 */
export function handMove(s, at, dt) {
  if (!s) return at ? { x: at.x, y: at.y, vx: 0, vy: 0 } : null;
  const k = 1 - Math.exp(-dt / SPEED_S);
  const far = at && Math.hypot(at.x - s.x, at.y - s.y) > TOO_FAR;
  const seen = at && !far && dt > 0;
  const vx = seen ? (at.x - s.x) / dt : 0;
  const vy = seen ? (at.y - s.y) / dt : 0;
  return { x: at ? at.x : s.x, y: at ? at.y : s.y, vx: s.vx + (vx - s.vx) * k, vy: s.vy + (vy - s.vy) * k };
}

/** How fast a hand moves, in body sizes each second. */
export const fast = (m) => (m ? Math.hypot(m.vx, m.vy) : 0);

// Left hand or right hand ------------------------------------------------------------------------

// The other hand gets the bow when it moves this much more, for some time.
const OTHER = 2.6;
const OTHER_LEAST = 0.9;
const HABIT_S = 1.1;

/**
 * The hand with the bow. It is the right hand at first. When the child bows with the left hand, the instrument turns
 * around, so each child can play with the hand that is easy.
 * @param {{side: string, left: number, right: number}|null} s
 */
export function bowHand(s, left, right, dt) {
  const k = 1 - Math.exp(-dt / HABIT_S);
  const next = s ? { ...s } : { side: 'right', left: 0, right: 0 };
  next.left += (left - next.left) * k;
  next.right += (right - next.right) * k;
  const mine = next[next.side];
  const other = next.side === 'right' ? 'left' : 'right';
  if (next[other] > OTHER_LEAST && next[other] > mine * OTHER) next.side = other;
  return next;
}

// The bow ----------------------------------------------------------------------------------------

// The width of the shoulders of a child, in meters: with it, the bow is as fast as the hand.
const BODY_M = 0.28;
// A hand that rests also moves a little in the camera picture. So the bow does not start with a speed, but when the hand
// is this far from its place of rest. A finger on the screen does not shake.
const START = { air: 0.09, touch: 0.02 };
// The place of rest goes slowly after the hand, in this time (seconds).
const REST_S = 0.5;
// The bow stops when the hand does not get farther than STAY for STAY_S.
const STAY = { air: 0.05, touch: 0.015 };
const STAY_S = 0.4;
// The place of the hand for these rules follows the hand in this time (seconds). So a shake is much smaller.
const CALM_S = { air: 0.12, touch: 0.01 };
// A hand higher than this goes to the ring over the head. It does not play.
const BOW_TOP = -0.8;

/**
 * The bow in the hand. The hand can go in any direction: the main direction gives the sign.
 * @param {{speed, x, y, px, py, on, stay}|null} s the state until now
 * @param {{x, y, vx, vy}|null} hand see handMove
 * @param {number} dt
 * @param {'air'|'touch'} mode a hand in the air, or a finger on the screen
 * @returns {{speed: number, x, y, px, py, on, stay}} speed: the speed of the bow in meters each second;
 *   x and y: the place of rest; px and py: the calm place of the hand
 */
export function airBow(s, hand, dt, mode = 'air') {
  if (!hand || (mode === 'air' && hand.y < BOW_TOP)) return null;
  if (!s) return { speed: 0, x: hand.x, y: hand.y, px: hand.x, py: hand.y, on: false, stay: 0 };
  const calm = 1 - Math.exp(-dt / CALM_S[mode]);
  const px = s.px + (hand.x - s.px) * calm;
  const py = s.py + (hand.y - s.py) * calm;
  const away = Math.hypot(px - s.x, py - s.y);
  let { x, y, on, stay } = s;
  if (!on) {
    const k = 1 - Math.exp(-dt / REST_S);
    x += (px - x) * k;
    y += (py - y) * k;
    on = away > START[mode];
    stay = 0;
  } else if (away > STAY[mode]) {
    x = px;
    y = py;
    stay = 0;
  } else {
    stay += dt;
    on = stay < STAY_S;
  }
  const way = Math.abs(hand.vx) >= Math.abs(hand.vy) ? Math.sign(hand.vx) : Math.sign(hand.vy);
  return { speed: on ? way * Math.min(MAX_BOW, fast(hand) * BODY_M) : 0, x, y, px, py, on, stay };
}

// The note ---------------------------------------------------------------------------------------

// A hand leaves its note only when it is this far in the next one, so the note does not jump.
const KEEP = 0.22;

/** The number of the zone (0 to n - 1) of a value from 0 to 1. The last zone stays until the value is clearly out of it. */
export function zone(value, n, last = null) {
  const v = clamp(value, 0, 0.9999) * n;
  if (last !== null && v > last - KEEP && v < last + 1 + KEEP) return last;
  return Math.floor(v);
}

// The left hand: the places of the lowest note and of the highest note, from the neck of the child.
// Violin and guitar: the hand goes up for a high note, and the instrument goes up with it. Đàn cò: the hand slides
// down on the neck of the instrument for a high note, as on a real one.
const REACH = { violin: [0.95, -0.85], guitar: [1.1, -0.7], co: [-0.15, 1.15] };
// Under this place, the hand of a đàn cò player hangs down. No finger is on the string: the string sounds open.
const CO_OFF = 1.45;

/**
 * The note for the place of the left hand, as an index into BAND_NOTES.
 * @param {string} kind violin, co, or guitar
 * @param {number} y the height of the hand in body sizes from the neck (down is more)
 * @param {number|null} last the note until now
 */
export function noteAt(kind, y, last = null) {
  if (kind === 'co' && y > CO_OFF) return 0;
  const [low, high] = REACH[kind];
  return zone((y - low) / (high - low), BAND_NOTES.length, last);
}

/** The height of the left hand for a note: the middle of its zone. */
export function noteHeight(kind, note) {
  const [low, high] = REACH[kind];
  return low + ((high - low) * (note + 0.5)) / BAND_NOTES.length;
}

// The picture of the instrument ------------------------------------------------------------------

// Where the instrument is on the body, when the bow is in the right hand: the end of the violin under the chin, the
// round hole of the guitar, and the foot of the đàn cò (body sizes from the neck). play: the place that the bow or the
// hand plays, from there. up and down: how far the instrument turns with the left hand, in degrees. lower: the end of the
// violin hangs this much lower than the hand, so that the bow goes across it and not along it.
const HOLD = {
  violin: { x: -0.1, y: 0.1, play: 0.6, up: 26, down: 32, lower: 14 },
  guitar: { x: 0.2, y: 1.2, play: 0, up: 50, down: 4, lower: 0 },
  co: { x: -0.42, y: 1.95, play: 0.62 },
};
const RAD = Math.PI / 180;

/**
 * The place of a violin, a guitar, or a đàn cò on a child, on the stage.
 * @param {string} kind
 * @param {{x, y}} neck
 * @param {number} size the body size
 * @param {'left'|'right'} side the hand with the bow
 * @param {{x, y}} hand the other hand
 * @param {number} floor the end of the stage: the foot of the đàn cò stays over it
 * @returns {{x, y, angle: number, flip: boolean, play: {x, y}}} the angle in degrees, clockwise from the direction to
 *   the right (đàn cò: 0). flip: the instrument is the mirror picture. play: the place of the bow
 */
export function holdAt(kind, neck, size, side, hand, floor = Infinity) {
  const h = HOLD[kind];
  const way = side === 'right' ? 1 : -1;
  const x = neck.x + h.x * way * size;
  const y = neck.y + h.y * size;
  if (kind === 'co') {
    const foot = Math.min(y, floor - size * 0.06);
    return { x, y: foot, angle: 0, flip: way < 0, play: { x, y: foot - h.play * size } };
  }
  const out = Math.max(size * 0.5, (x - hand.x) * way);
  const up = clamp(Math.atan2(y - hand.y, out) / RAD - h.lower, -h.down, h.up);
  const angle = way > 0 ? 180 + up : -up;
  return { x, y, angle, flip: way > 0, play: { x: x + Math.cos(angle * RAD) * h.play * size, y: y + Math.sin(angle * RAD) * h.play * size } };
}

/** The length of the bow, in body sizes. */
export const BOW_LONG = 1.9;

/**
 * The place of the bow: from the hand over the string. It always lies on the string, also when the hand is far away.
 * @param {{x, y}} hand
 * @param {{x, y}} play the place on the string
 * @param {number|null} last the angle until now. A hand that is almost on the string keeps it.
 * @returns {{x, y, angle: number}} the end of the bow in the hand, and the direction to the other end
 */
export function bowLine(hand, play, size, last = null) {
  const d = Math.hypot(play.x - hand.x, play.y - hand.y);
  if (d < size * 0.18 && last !== null) return { x: hand.x, y: hand.y, angle: last };
  const angle = Math.atan2(play.y - hand.y, play.x - hand.x) / RAD;
  const far = Math.min(d, size * BOW_LONG * 0.94);
  return { x: play.x - Math.cos(angle * RAD) * far, y: play.y - Math.sin(angle * RAD) * far, angle };
}

// The guitar -------------------------------------------------------------------------------------

// A hand that is faster than this hits the strings. It hits again when it turns back, or after it becomes slow.
const STRUM = 1.2;
const STRUM_END = 0.55;
// The guitar waits this time to see how strong the hit is, and until the hand is this far. So a shake is not a hit.
const STRUM_WAIT_S = 0.05;
const STRUM_FAR = 0.18;

/**
 * One look at the hand that hits the strings.
 * @param {{x, y, best, t, rung, from}|null} s the hit that goes on
 * @returns {{state: object|null, strum: {down: boolean, force: number}|null}}
 */
export function strumStep(s, hand, dt) {
  const m = fast(hand);
  if (s) {
    const back = hand ? hand.vx * s.x + hand.vy * s.y < -0.3 * m : true;
    if (m < STRUM_END || (back && m > STRUM)) s = null;
  }
  if (!s) {
    if (m < STRUM) return { state: null, strum: null };
    return { state: { x: hand.vx / m, y: hand.vy / m, best: m, t: 0, rung: false, from: { x: hand.x, y: hand.y } }, strum: null };
  }
  const state = { ...s, best: Math.max(s.best, m), t: s.t + dt };
  const far = Math.hypot(hand.x - s.from.x, hand.y - s.from.y);
  if (s.rung || state.t < STRUM_WAIT_S || far < STRUM_FAR) return { state, strum: null };
  state.rung = true;
  const down = Math.abs(s.y) > 0.35 ? s.y > 0 : s.x > 0;
  return { state, strum: { down, force: forceOf(state.best) } };
}

/** How strong a hit is, from 0.35 to 1, from the speed of the hand. */
export function forceOf(speed) {
  return clamp(0.35 + (speed - 1) * 0.16, 0.35, 1);
}

// The t'rưng -------------------------------------------------------------------------------------

/** The width of the t'rưng, in body sizes, and the heights where the tubes start and end. */
export const TRUNG = Object.freeze({ wide: 3.5, top: 0.62, end: 2.3 });

/** The tube under a place, or -1. The long tubes with the low notes are at the left. */
export function tubeAt({ x, y }) {
  const i = Math.floor((x / TRUNG.wide + 0.5) * BAND_NOTES.length);
  return y >= TRUNG.top && y <= TRUNG.end && i >= 0 && i <= TOP_NOTE ? i : -1;
}

/**
 * One look at a hand over the t'rưng. A hand that comes down hits a tube, and a hand that slides to the side hits each
 * tube on its way. A hand that comes up from below does not hit.
 * @param {{x, y, tube}|null} s the place after the last look
 * @param {{x, y}|null} at the place now
 * @returns {{state: object|null, tubes: number[]}}
 */
export function trungStep(s, at) {
  if (!at) return { state: null, tubes: [] };
  const tube = tubeAt(at);
  const state = { x: at.x, y: at.y, tube };
  if (!s || tube < 0) return { state, tubes: [] };
  if (s.tube < 0) return { state, tubes: s.y < TRUNG.top ? [tube] : [] };
  const way = Math.sign(tube - s.tube);
  return { state, tubes: Array.from({ length: Math.abs(tube - s.tube) }, (_, i) => s.tube + way * (i + 1)) };
}

// Another instrument -----------------------------------------------------------------------------

/** The time to hold a hand in the ring over the head to get the next instrument, in seconds. */
export const SWAP_S = 0.8;

/** The place of this ring. */
export const SWAP = Object.freeze({ x: 0, y: -1.95, r: 0.5 });

export const nextKind = (kind) => KINDS[(KINDS.indexOf(kind) + 1) % KINDS.length];

/** The first instruments of the children: each child gets a different one. */
export const firstKind = (id) => ['violin', 'co', 'trung'][id % 3];

// What Sỏi asks for ------------------------------------------------------------------------------

// The seconds of music for a round of level 1, and for one thing that Sỏi asks for.
const FREE_NEED = [14, 20];
const TASK_NEED = 3.2;
/** The animals that come to listen at level 1. */
export const FREE_FRIENDS = 5;

/** The animals of the listeners. The animals of the tasks are the rabbit, the turtle, the chick, and the water buffalo. */
export const FRIENDS = Object.freeze(['cat', 'dog', 'duck', 'pig', 'monkey', 'bear', 'frog', 'elephant']);
export const TASK_ANIMALS = Object.freeze({ fast: 'rabbit', slow: 'turtle', high: 'chick', low: 'contrau' });

/** Mix a list, and keep only its first n things. */
function some(list, n, rand) {
  const from = [...list];
  return Array.from({ length: n }, () => from.splice(Math.floor(rand() * from.length), 1)[0]);
}

/**
 * Make a round.
 * Level 1: the children play as they like. 2: fast or slow. 3: high or low. 4: two things at the same time; at step 2,
 * Sỏi does not say them, and the child listens and plays the same.
 * @returns {{tasks: {pace?: string, pitch?: string, listen?: boolean, need: number}[], friends: string[]}}
 */
export function makeRound(level, step, rand) {
  const two = step >= 2;
  if (level <= 1) return { tasks: [{ need: FREE_NEED[two ? 1 : 0] }], friends: some(FRIENDS, FREE_FRIENDS, rand) };
  const n = level < 4 && two ? 3 : 2;
  const friends = some(FRIENDS, n, rand);
  const start = rand() < 0.5 ? 0 : 1;
  const pace = (i) => ['fast', 'slow'][(start + i) % 2];
  const pitch = (i) => ['high', 'low'][(start + i) % 2];
  const tasks = Array.from({ length: n }, (_, i) => {
    if (level === 2) return { pace: pace(i), need: TASK_NEED };
    if (level === 3) return { pitch: pitch(i), need: TASK_NEED };
    return { pace: pace(i), pitch: pitch(i), need: TASK_NEED };
  });
  if (level >= 4) {
    // The two tasks are different in one thing or in both.
    const same = Math.floor(rand() * 3);
    if (same === 1) tasks[1].pace = tasks[0].pace;
    if (same === 2) tasks[1].pitch = tasks[0].pitch;
    if (two) for (const task of tasks) task.listen = true;
  }
  return { tasks, friends };
}

/** The end of the text key for a task: free, fast, slowHigh, ... */
export function taskName({ pace = '', pitch = '' }) {
  if (!pace && !pitch) return 'free';
  return pace ? pace + (pitch && pitch[0].toUpperCase() + pitch.slice(1)) : pitch;
}

// How the children play --------------------------------------------------------------------------

/** The low notes and the high notes: each is one half of the notes. */
export const pitchOf = (note) => (note * 2 < BAND_NOTES.length ? 'low' : 'high');

// The bow: the mean speed of the hand, in meters each second. Between the two it is not slow and not fast.
const BOW_SLOW = 0.25;
const BOW_FAST = 0.32;
const PACE_S = 0.6;
// The hits: the time between two hits of a child, in seconds.
const HIT_FAST = 0.45;
const HIT_SLOW = 0.6;
const HIT_LONG = 1.1;
const HIT_REST = 3;

/** The mean speed of the bow. The bow stops for a moment when it turns, and a fast bow stays fast there. */
export function bowMean(mean, speed, dt) {
  const s = Math.abs(speed);
  return mean ? mean + (s - mean) * (1 - Math.exp(-dt / PACE_S)) : s;
}

/** The music of a bow for a moment dt. */
export function bowPlay(mean, note, dt) {
  return { seconds: dt, pace: mean < BOW_SLOW ? 'slow' : mean > BOW_FAST ? 'fast' : null, pitch: pitchOf(note) };
}

/** The music of one hit or one strum. gap is the time since the hit before it (Infinity for the first one). */
export function hitPlay(gap, note) {
  const first = gap > HIT_REST;
  return {
    seconds: first ? 0.4 : Math.min(gap, HIT_LONG),
    pace: first ? null : gap < HIT_FAST ? 'fast' : gap > HIT_SLOW ? 'slow' : null,
    pitch: pitchOf(note),
  };
}

/**
 * The part of the music that is good for the task.
 * @returns {{good: number, wrong: number}} in seconds. Music that is not slow and not fast is not good and not wrong.
 */
export function earn(task, play) {
  let good = play.seconds;
  let wrong = 0;
  for (const key of ['pace', 'pitch']) {
    if (!task[key] || task[key] === play[key]) continue;
    good = 0;
    if (play[key]) wrong = play.seconds;
  }
  return { good, wrong };
}

/** More children make more music. This part keeps the round long enough for all of them. */
export const shareOf = (children) => 1 / Math.max(1, children * 0.7);

/** The notes that Sỏi plays to show a task: [note, seconds]. */
export function demoOf(task) {
  const [n, seconds] = { fast: [7, 0.2], slow: [3, 0.85] }[task.pace] || [4, 0.42];
  const from = task.pitch === 'high' ? 3 : task.pitch === 'low' ? 0 : 1;
  const wide = task.pitch ? 3 : 4;
  return Array.from({ length: n }, (_, i) => {
    const k = i % (2 * wide - 2);
    return [from + (k < wide ? k : 2 * wide - 2 - k), seconds];
  });
}

/** The soft beat of level 1: the pads of the drum set and a low note for each half beat. */
export const GROOVE_MS = 330;
export const GROOVE = Object.freeze([
  [['kick'], 41], [['hihat'], null], [['snare'], null], [['hihat'], null], [['kick'], 41], [['hihat'], 41], [['snare'], null], [['hihat'], null],
  [['kick'], 38], [['hihat'], null], [['snare'], null], [['hihat'], null], [['kick'], 36], [['hihat'], 36], [['snare'], null], [['hihat'], null],
]);
