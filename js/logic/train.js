// The rules of Tàu lửa (The train). The children run in place, and each step moves the train. The
// steps of all the children move the same train. At higher levels the train stops at a red light,
// and the children stop the train at the right station. These functions do not use the DOM.

// Each level has 2 steps (see STEPS in progress.js).
export const TRAIN_STEPS = Object.freeze([2, 2, 2, 2]);

// The friends that wait at the stations (pictures in data/images.json, names in pic.<id>).
export const FRIENDS = Object.freeze(['cat', 'dog', 'duck', 'pig', 'rabbit', 'monkey', 'elephant', 'bear', 'frog', 'chick', 'contrau', 'turtle']);

// A child that makes no step for this time (milliseconds) stands still.
export const STOP_MS = 1100;
// The children stand still at a red light for this time. Then the light turns green.
export const RED_MS = 1500;
// The train is at a station when it is this near (in steps).
export const STATION_ZONE = 1.8;
// The fastest train, in steps for each second. The train follows the steps at this speed.
export const TRAIN_SPEED = 4;

/** The places of the stations on the track, as parts of the length. */
function stationPlaces(n) {
  return n === 4 ? [0.24, 0.47, 0.7, 0.93] : [0.3, 0.6, 0.9];
}

/**
 * Make a round.
 * @param {number} level 1 to 4
 * @param {number} step 1 or 2
 * @param {() => number} rand
 * @param {{players?: number, last?: string}} options players: the number of children (more
 *   children make more steps, so the track is longer); last: the friend of the last round
 * @returns {{kind: string, length: number, lights: number[], stations: object[], target: number, friend: string}}
 *   kind: 'ride' (run to the station), 'lights' (stop at the red lights), 'pick' (stop at the
 *   station of a friend), or 'number' (stop at the station with a number); length: the steps to the
 *   end of the track; lights: the places of the red lights (in steps); stations: {at, friend, n}
 *   for 'pick' and 'number'; target: the number of the right station; friend: the friend that
 *   gets on the train at the end
 */
export function makeRound(level, step, rand, { players = 1, last = '' } = {}) {
  const two = step >= 2;
  const more = 1 + 0.5 * (Math.max(1, Math.min(3, players)) - 1);
  const friends = FRIENDS.filter((f) => f !== last);
  const shuffled = [...friends];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const base = { lights: [], stations: [], target: -1, friend: shuffled[0] };
  if (level <= 1) return { ...base, kind: 'ride', length: Math.round((two ? 22 : 16) * more) };
  if (level === 2) {
    const length = Math.round((two ? 26 : 20) * more);
    return { ...base, kind: 'lights', length, lights: (two ? [0.35, 0.7] : [0.5]).map((f) => Math.round(f * length)) };
  }
  const n = two ? 4 : 3;
  const length = Math.round((two ? 32 : 26) * more);
  const target = Math.floor(rand() * n);
  const places = stationPlaces(n);
  if (level === 3) {
    const stations = places.map((f, i) => ({ at: Math.round(f * length), friend: shuffled[i], n: 0 }));
    return { ...base, kind: 'pick', length, stations, target, friend: stations[target].friend };
  }
  const pool = Array.from({ length: two ? 9 : 5 }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const stations = places.map((f, i) => ({ at: Math.round(f * length), friend: shuffled[i], n: pool[i] }));
  return { ...base, kind: 'number', length, stations, target, friend: stations[target].friend };
}

// The steps are not more than this in front of the train. So the train stops soon after the
// children stop, also when many children run fast.
export const MAX_AHEAD = 1.5;

/**
 * A step: the place where the train goes is one step farther.
 * @param {number} pos the place of the train
 * @param {number} goal the place where the train goes now
 * @param {number} [cap] the train does not go past this place (a red light)
 */
export function addStep(pos, goal, cap = Infinity) {
  return Math.min(cap, goal + 1, pos + MAX_AHEAD);
}

/** The train moves to the place of the steps, not faster than TRAIN_SPEED. */
export function moveToward(pos, target, seconds, speed = TRAIN_SPEED) {
  if (target <= pos) return pos;
  return Math.min(target, pos + speed * seconds);
}

/**
 * The station where the train is, or -1.
 * @param {number} pos the place of the train, in steps
 * @param {{at: number}[]} stations
 */
export function stationAt(pos, stations) {
  let best = -1;
  let bestD = STATION_ZONE;
  stations.forEach((s, i) => {
    const d = Math.abs(pos - s.at);
    if (d <= bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

/**
 * The red light in front of the train, or -1. A light is in front when the train is less than
 * 3 steps from it, and the children did not stop for it yet.
 * @param {number} pos
 * @param {number[]} lights the places of the lights
 * @param {Set<number>} passed the numbers of the lights that are green now
 */
export function redAhead(pos, lights, passed) {
  return lights.findIndex((at, i) => !passed.has(i) && pos >= at - 3 && pos < at);
}

/** True when nobody made a step for STOP_MS. lastSteps: the time of the last step of each child. */
export function allStopped(lastSteps, now) {
  return lastSteps.every((t) => now - t >= STOP_MS);
}
