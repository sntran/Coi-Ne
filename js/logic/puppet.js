// The paper puppet of the move games: a child with joints at the shoulders, elbows, hips, and knees.
// A pose gives the places of the hands and the feet, and solve() finds the angles of the joints.
// Springs move the joints from pose to pose: each part starts and stops at its own time, so the
// child moves softly. No DOM. The drawing is in js/core/puppet.js.
//
// The box of the picture is 0 0 120 206. "Left" is the left side of the picture. Angles are in
// degrees, clockwise, and 0 is a part that hangs down.

export const RIG = Object.freeze({
  hipY: 140.4, hipGap: 8.5, torso: 52, shoulderGap: 16.5, neck: 57, head: 29,
  upper: 27, lower: 27, thigh: 26, shin: 25,
});

const rad = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** The end of a part that starts at (x, y), with a length and an angle. */
export const endOf = (x, y, length, angle) => ({ x: x - length * Math.sin(angle * rad), y: y + length * Math.cos(angle * rad) });

/**
 * The angles of an arm or a leg that goes from its joint to a target.
 * The elbow or the knee goes out to the side of the body, not in.
 * @param {number} side -1: the left side of the picture, 1: the right side
 * @returns {[number, number]} the angle of the upper part and of the lower part
 */
export function reach(from, to, l1, l2, side) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.1);
  let line = Math.atan2(-dx, dy) / rad;
  // A left arm turns out on the left side, up to over the head. A right arm is its mirror.
  if (side < 0 && line < -90) line += 360;
  if (side > 0 && line > 90) line -= 360;
  const inner = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) / rad;
  const outer = Math.acos(clamp((l2 * l2 + d * d - l1 * l1) / (2 * l2 * d), -1, 1)) / rad;
  // Of the two ways to bend, use the one with the elbow more to the side (and lower, when it is equal).
  const out = (s) => {
    const elbow = endOf(0, 0, l1, line + s * inner);
    return elbow.x * side + elbow.y * 0.3;
  };
  const s = out(1) >= out(-1) ? 1 : -1;
  return [line + s * inner, line - s * outer];
}

const FEET = [[50, 191], [70, 191]];

// hip: how far the hips move; fold: how much the body bends to the front (0 to 1); lean: the turn of
// the body; head: the turn of the head; nod: how far the head goes down; hands and feet: the places
// of the wrists and the ankles; palms: how far the hands turn in at the wrists; mood: the face.
export const POSES = Object.freeze({
  down: { hands: [[31, 141], [89, 141]] },
  up: { hands: [[21, 39], [99, 39]], feet: [[46, 191], [74, 191]], mood: 'open' },
  out: { hands: [[-9, 86], [129, 86]], feet: [[45, 191], [75, 191]] },
  head: { nod: 2, hands: [[37, 49], [83, 49]], palms: [105, 105] },
  hips: { hands: [[43, 133], [77, 133]], feet: [[45, 191], [75, 191]], palms: [40, 40] },
  oneUp: { lean: 3, head: 4, hands: [[23, 36], [90, 140]], mood: 'open' },
  otherUp: { lean: -3, head: -4, hands: [[30, 140], [97, 36]], mood: 'open' },
  knees: { hip: [0, 11], fold: 0.62, nod: 5, hands: [[35, 163], [85, 163]], feet: [[43, 191], [77, 191]] },
  leg: { hip: [-4, 0], lean: -3, head: 5, hands: [[-9, 78], [125, 80]], feet: [[53, 191], [69, 170]], mood: 'calm' },
  // The child sits on the ground. The knees go out to the sides.
  sit: { hip: [0, 27], hands: [[37, 164], [83, 164]], feet: [[52, 190], [68, 190]] },
  sitPlay: { hip: [0, 27], lean: 2, head: 5, hands: [[30, 158], [104, 152]], feet: [[52, 190], [68, 190]] },
  sitThrow: { hip: [0, 27], head: -3, hands: [[36, 164], [101, 78]], feet: [[52, 190], [68, 190]], mood: 'open' },
  // The hands lie on the legs, for a child that sits with the legs to the front.
  lap: { hands: [[43, 160], [77, 160]], palms: [-14, -14] },
  // The child holds or gives a thing in front of the body.
  fists: { hands: [[36, 107], [84, 107]], palms: [0, 0] },
  give: { lean: 1, hands: [[31, 141], [125, 104]], palms: [0, 0] },
  sitGive: { hip: [0, 27], lean: 3, head: 4, hands: [[36, 164], [118, 144]], feet: [[52, 190], [68, 190]] },
  // The child touches a part of the body.
  ears: { nod: 1, head: 3, hands: [[26, 74], [94, 74]], palms: [28, 28] },
  nose: { head: -3, hands: [[31, 141], [72, 67]], palms: [0, 30] },
  shoulders: { hands: [[27, 92], [93, 92]], palms: [64, 64] },
  tummy: { nod: 3, hands: [[47, 122], [73, 122]], palms: [22, 22] },
  toes: { hip: [0, 13], fold: 1, nod: 13, hands: [[41, 178], [79, 178]], feet: [[45, 191], [75, 191]] },
  // For the rope, the shuttlecock, and the dance.
  ready: { hip: [0, 13], fold: 0.3, nod: 2, hands: [[24, 146], [96, 146]], feet: [[48, 191], [72, 191]], mood: 'calm' },
  jump: { hip: [0, -40], hands: [[17, 2], [103, 2]], feet: [[40, 142], [80, 142]], mood: 'open' },
  duck: { hip: [0, 31], fold: 0.75, nod: 7, hands: [[37, 92], [83, 92]], feet: [[45, 191], [75, 191]], palms: [105, 105], mood: 'calm' },
  kick: { hip: [-5, -2], lean: -7, head: 7, hands: [[4, 100], [117, 70]], feet: [[52, 191], [93, 164]], mood: 'open' },
  bump: { hip: [0, -9], nod: -5, hands: [[14, 118], [106, 118]], feet: [[49, 187], [71, 187]], mood: 'open' },
  cheer: { hip: [0, -6], lean: 4, head: -6, hands: [[17, 34], [103, 40]], feet: [[45, 189], [75, 189]], mood: 'open' },
  danceA: { hip: [-6, 3], lean: 6, head: -7, hands: [[8, 54], [102, 128]], feet: [[45, 191], [77, 189]], mood: 'open' },
  danceB: { hip: [6, 3], lean: -6, head: 7, hands: [[18, 128], [112, 54]], feet: [[43, 189], [75, 191]], mood: 'open' },
});

/** The angles of the joints for a pose: the numbers that the springs move. */
export function solve(name) {
  const pose = typeof name === 'string' ? POSES[name] || POSES.down : name;
  const [hx, hy] = pose.hip || [0, 0];
  const s = { x: hx, y: hy, fold: pose.fold || 0, lean: pose.lean || 0, head: pose.head || 0, nod: pose.nod || 0, palmL: pose.palms?.[0] || 0, palmR: pose.palms?.[1] || 0 };
  const j = body(s);
  const feet = pose.feet || FEET;
  const to = ([x, y]) => ({ x, y });
  [s.armL, s.foreL] = reach(j.shoulderL, to(pose.hands[0]), RIG.upper, RIG.lower, -1);
  [s.armR, s.foreR] = reach(j.shoulderR, to(pose.hands[1]), RIG.upper, RIG.lower, 1);
  [s.thighL, s.shinL] = reach(j.hipL, to(feet[0]), RIG.thigh, RIG.shin, -1);
  [s.thighR, s.shinR] = reach(j.hipR, to(feet[1]), RIG.thigh, RIG.shin, 1);
  return s;
}

/** The joints of the body: the hips, the shoulders, and the neck. */
function body(s) {
  const hip = { x: 60 + s.x, y: RIG.hipY + s.y };
  const cos = Math.cos(s.lean * rad);
  const sin = Math.sin(s.lean * rad);
  // A body that bends to the front looks shorter.
  const k = 1 - 0.42 * s.fold;
  const at = (x, y) => ({ x: hip.x + x * cos - y * sin, y: hip.y + x * sin + y * cos });
  return {
    hip, k,
    hipL: at(-RIG.hipGap, 1), hipR: at(RIG.hipGap, 1),
    shoulderL: at(-RIG.shoulderGap, -RIG.torso * k + 4), shoulderR: at(RIG.shoulderGap, -RIG.torso * k + 4),
    neck: at(0, -RIG.neck * k + 4),
  };
}

/** All the joints of the puppet, with the hands and the feet, from the angles. */
export function joints(s) {
  const j = body(s);
  j.elbowL = endOf(j.shoulderL.x, j.shoulderL.y, RIG.upper, s.armL);
  j.elbowR = endOf(j.shoulderR.x, j.shoulderR.y, RIG.upper, s.armR);
  j.handL = endOf(j.elbowL.x, j.elbowL.y, RIG.lower, s.foreL);
  j.handR = endOf(j.elbowR.x, j.elbowR.y, RIG.lower, s.foreR);
  j.kneeL = endOf(j.hipL.x, j.hipL.y, RIG.thigh, s.thighL);
  j.kneeR = endOf(j.hipR.x, j.hipR.y, RIG.thigh, s.thighR);
  j.footL = endOf(j.kneeL.x, j.kneeL.y, RIG.shin, s.shinL);
  j.footR = endOf(j.kneeR.x, j.kneeR.y, RIG.shin, s.shinR);
  const turn = s.lean + s.head;
  j.head = { x: j.neck.x + RIG.head * Math.sin(turn * rad), y: j.neck.y - RIG.head * Math.cos(turn * rad) + s.nod };
  return j;
}

// The spring of each number: k is the force, and z is how fast it becomes quiet (1: no overshoot).
// The lower arms and the head are softer than the body, so they follow it a little later.
const FAST = { k: 210, z: 0.72 };
const SPRINGS = {
  x: FAST, y: { k: 260, z: 0.62 }, fold: { k: 240, z: 0.7 }, lean: { k: 150, z: 0.55 },
  head: { k: 95, z: 0.42 }, nod: { k: 150, z: 0.55 },
  armL: { k: 170, z: 0.7 }, armR: { k: 170, z: 0.7 }, foreL: { k: 125, z: 0.6 }, foreR: { k: 125, z: 0.6 },
  palmL: { k: 150, z: 0.6 }, palmR: { k: 150, z: 0.6 }, thighL: FAST, thighR: FAST, shinL: FAST, shinR: FAST, tail: { k: 70, z: 0.28 },
};
const STEP = 1 / 120;

/** A new puppet state in a pose, with no movement. */
export function startState(name = 'down') {
  const now = { ...solve(name), tail: 0 };
  return { now, speed: Object.fromEntries(Object.keys(now).map((k) => [k, 0])), rest: 0 };
}

/**
 * Move the puppet to a target for a time.
 * @param {{now: object, speed: object, rest: number}} state changes in place
 * @param {object} target the numbers from solve(), and more small moves (see idle)
 * @param {number} seconds the time since the last picture
 */
export function springStep(state, target, seconds) {
  const { now, speed } = state;
  state.rest = Math.min(0.1, state.rest + seconds);
  while (state.rest >= STEP) {
    state.rest -= STEP;
    // The loose hair stays behind when the body moves.
    const tail = clamp(-speed.x * 0.5 - speed.lean * 0.25 + speed.y * 0.16, -48, 48);
    for (const key of Object.keys(now)) {
      const { k, z } = SPRINGS[key];
      const goal = key === 'tail' ? tail : target[key];
      speed[key] += (k * (goal - now[key]) - 2 * z * Math.sqrt(k) * speed[key]) * STEP;
      now[key] += speed[key] * STEP;
    }
  }
  return state;
}

/** The target with small moves of a child that stands: breath, weight from foot to foot, and arms. */
export function idle(target, time, amount = 1) {
  const slow = Math.sin(time * 1.1) * amount;
  const breath = Math.sin(time * 2.3) * amount;
  return {
    ...target,
    x: target.x + slow * 0.9,
    lean: target.lean + slow * 1.1,
    fold: target.fold + breath * 0.016,
    head: target.head - slow * 1.8 + Math.sin(time * 0.7 + 1) * 2.4 * amount,
    armL: target.armL + breath * 1.5, armR: target.armR - breath * 1.5,
    foreL: target.foreL + Math.sin(time * 2.3 - 0.7) * 3 * amount, foreR: target.foreR - Math.sin(time * 2.3 - 0.9) * 3 * amount,
  };
}

/** Keep the feet on the ground: the angles of the legs when the hips move and the feet stay. */
export function plant(target, name) {
  const pose = POSES[name] || POSES.down;
  const feet = pose.feet || FEET;
  const j = body(target);
  const [thighL, shinL] = reach(j.hipL, { x: feet[0][0], y: feet[0][1] }, RIG.thigh, RIG.shin, -1);
  const [thighR, shinR] = reach(j.hipR, { x: feet[1][0], y: feet[1][1] }, RIG.thigh, RIG.shin, 1);
  return { ...target, thighL, shinL, thighR, shinR };
}

// The parts of a movement: [pose, seconds]. The last pose stays.
export const MOVES = Object.freeze({
  jump: [['ready', 0.07], ['jump', 0.34], ['ready', 0.13], ['down', 0]],
  duck: [['duck', 0.86], ['down', 0]],
  kick: [['ready', 0.05], ['kick', 0.32], ['down', 0]],
  bump: [['ready', 0.06], ['bump', 0.3], ['down', 0]],
  hitLeft: [['oneUp', 0.4], ['down', 0]],
  hitRight: [['otherUp', 0.4], ['down', 0]],
  cheer: [['ready', 0.1], ['cheer', 0.7], ['down', 0]],
});

/**
 * The pose of a movement at a time (seconds from its start), and true when the movement ends.
 * The name of a pose is also a movement: go to the pose, stay a short time, and come back.
 */
export function poseAt(move, time) {
  let t = time;
  for (const [pose, length] of MOVES[move] || [[move, 0.9], ['down', 0]]) {
    if (!length || t < length) return { pose, done: !length };
    t -= length;
  }
  return { pose: 'down', done: true };
}
