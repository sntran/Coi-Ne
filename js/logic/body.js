// Rules for the body games (Trò chơi vận động). These functions do not use the DOM.
//
// The camera sees the children, and the body tracker finds 33 points on each body
// (js/core/body.js). Here a point is {x, y, v}: x and y are pixels of the camera picture, and v
// is from 0 to 1: how sure the tracker is that the point is in the picture and not hidden.
// "Left" and "right" are the left and the right of the child, as in the tracker. The screen
// shows the camera picture as a mirror, so the left of the child is at the left of the screen.

// The games follow up to 3 children at the same time. Each child has a color.
export const MAX_PLAYERS = 3;
export const PLAYER_COLORS = Object.freeze(['#ff7a3d', '#3d8bfd', '#2fb36b']);

// The numbers of the points of the body tracker (MediaPipe Pose).
export const P = Object.freeze({
  nose: 0,
  leftEye: 2,
  rightEye: 5,
  leftEar: 7,
  rightEar: 8,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftPinky: 17,
  rightPinky: 18,
  leftIndex: 19,
  rightIndex: 20,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
  leftFoot: 31,
  rightFoot: 32,
});

// A point with less than this visibility is not seen.
export const SEEN = 0.5;

// The parts of the body that the child can touch, and 'up': both hands up over the head.
export const PARTS = Object.freeze(['head', 'ears', 'nose', 'shoulders', 'tummy', 'knees', 'toes', 'up']);
// The parts that need the legs in the picture.
export const LEG_PARTS = Object.freeze(['knees', 'toes']);

/**
 * The points of one body, from the tracker.
 * @param {{x: number, y: number, visibility?: number}[]} landmarks x and y from 0 to 1 of the picture
 * @param {number} w the width of the camera picture
 * @param {number} h the height of the camera picture
 */
export function toPoints(landmarks, w, h) {
  return landmarks.map((l) => {
    // A point out of the picture is a guess of the tracker. It is not seen.
    const inside = l.x > -0.02 && l.x < 1.02 && l.y > -0.02 && l.y < 1.02;
    return { x: l.x * w, y: l.y * h, v: inside ? (l.visibility ?? 1) : 0 };
  });
}

export function seen(pt, min = SEEN) {
  return Boolean(pt) && pt.v >= min;
}

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function mid(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) };
}

/** The point between the shoulders. */
export function neckOf(pose) {
  return mid(pose[P.leftShoulder], pose[P.rightShoulder]);
}

/**
 * The size of the body, in pixels: the width of the shoulders. A child that turns to the side has
 * narrow shoulders in the picture, so the size is never less than a part of the head and the body.
 */
export function bodySize(pose) {
  const neck = neckOf(pose);
  let size = Math.max(dist(pose[P.leftShoulder], pose[P.rightShoulder]), dist(pose[P.nose], neck) * 1.3);
  if (seen(pose[P.leftHip]) && seen(pose[P.rightHip])) {
    size = Math.max(size, dist(neck, mid(pose[P.leftHip], pose[P.rightHip])) * 0.6);
  }
  return size;
}

/**
 * The direction up the body, as a vector of length 1: from the hips to the neck. The nose is not
 * good for this, because a head that turns to the side moves the nose. Without the hips, it is up.
 */
export function upOf(pose) {
  const hips = [pose[P.leftHip], pose[P.rightHip]];
  if (!hips.every((h) => seen(h))) return { x: 0, y: -1 };
  const neck = neckOf(pose);
  const hip = mid(hips[0], hips[1]);
  const d = Math.hypot(neck.x - hip.x, neck.y - hip.y);
  return d > 1e-6 ? { x: (neck.x - hip.x) / d, y: (neck.y - hip.y) / d } : { x: 0, y: -1 };
}

/** The two hands: the middle of the wrist, the little finger, and the first finger. */
export function handsOf(pose) {
  return [['left', P.leftWrist, P.leftPinky, P.leftIndex], ['right', P.rightWrist, P.rightPinky, P.rightIndex]].map(([side, w, p, i]) => {
    const pts = [pose[w], pose[p], pose[i]];
    return {
      side,
      x: (pts[0].x + pts[1].x + pts[2].x) / 3,
      y: (pts[0].y + pts[1].y + pts[2].y) / 3,
      v: Math.min(pts[0].v, pts[2].v),
    };
  });
}

/** The width of the head: the distance between the ears, or a part of the body size. */
function headWidth(pose) {
  const l = pose[P.leftEar];
  const r = pose[P.rightEar];
  const size = bodySize(pose);
  if (seen(l, 0.3) && seen(r, 0.3)) return Math.min(size * 0.8, Math.max(size * 0.35, dist(l, r)));
  return size * 0.5;
}

/**
 * The places that a hand touches for each part of the body. Each place is a circle {x, y, r}.
 * A part that the camera does not see has no places.
 */
export function partSpots(pose) {
  const size = bodySize(pose);
  const head = headWidth(pose);
  const up = upOf(pose);
  const nose = pose[P.nose];
  const lEar = pose[P.leftEar];
  const rEar = pose[P.rightEar];
  const ears = seen(lEar, 0.3) && seen(rEar, 0.3) ? mid(lEar, rEar) : nose;
  const spots = {};
  if (seen(nose)) {
    // The top of the head is over the ears.
    spots.head = [{ x: ears.x + up.x * head * 0.8, y: ears.y + up.y * head * 0.8, r: head * 0.85 }];
    spots.nose = [{ x: nose.x, y: nose.y, r: head * 0.45 }];
    spots.ears = [lEar, rEar].filter((e) => seen(e, 0.3)).map((e) => ({
      x: e.x + (e.x - ears.x) * 0.25,
      y: e.y + (e.y - ears.y) * 0.25,
      r: head * 0.42,
    }));
  }
  const shoulders = [pose[P.leftShoulder], pose[P.rightShoulder]];
  if (shoulders.every((s) => seen(s))) {
    spots.shoulders = shoulders.map((s) => ({ x: s.x, y: s.y, r: size * 0.32 }));
    const neck = neckOf(pose);
    const hips = [pose[P.leftHip], pose[P.rightHip]];
    const hip = hips.every((h) => seen(h)) ? mid(hips[0], hips[1]) : { x: neck.x - up.x * size * 1.5, y: neck.y - up.y * size * 1.5 };
    spots.tummy = [{ x: neck.x + (hip.x - neck.x) * 0.62, y: neck.y + (hip.y - neck.y) * 0.62, r: size * 0.38 }];
  }
  const knees = [pose[P.leftKnee], pose[P.rightKnee]].filter((k) => seen(k));
  if (knees.length) spots.knees = knees.map((k) => ({ x: k.x, y: k.y, r: size * 0.42 }));
  const feet = [[P.leftFoot, P.leftAnkle], [P.rightFoot, P.rightAnkle]]
    .map(([f, a]) => (seen(pose[f]) ? pose[f] : seen(pose[a]) ? pose[a] : null))
    .filter(Boolean);
  if (feet.length) spots.toes = feet.map((f) => ({ x: f.x, y: f.y, r: size * 0.5 }));
  return spots;
}

/**
 * The part of the body that a hand touches, or null. When a hand is near two parts (the ears are
 * near the head), the nearer part wins, as a part of the size of its place.
 */
export function touchedPart(pose, hand, spots = partSpots(pose)) {
  if (!seen(hand)) return null;
  let best = null;
  let bestK = 1;
  for (const [part, list] of Object.entries(spots)) {
    for (const s of list) {
      const k = Math.hypot(hand.x - s.x, hand.y - s.y) / s.r;
      if (k < bestK) {
        bestK = k;
        best = part;
      }
    }
  }
  return best;
}

/**
 * True when both hands are up over the head. A hand above the top edge of the picture is not seen,
 * but the tracker still gives its place: then it is up too.
 */
export function handsUp(pose) {
  const nose = pose[P.nose];
  if (!seen(nose)) return false;
  const up = upOf(pose);
  const size = bodySize(pose);
  return handsOf(pose).every((h) => (seen(h) && (h.x - nose.x) * up.x + (h.y - nose.y) * up.y > size * 0.5) || h.y < -size * 0.1);
}

/** True when the child does the part: touches it with a hand, or has both hands up for 'up'. */
export function doesPart(pose, part) {
  if (part === 'up') return handsUp(pose);
  const spots = partSpots(pose);
  if (!spots[part]?.length) return false;
  return handsOf(pose).some((h) => touchedPart(pose, h, spots) === part);
}

/** True when the camera sees the knees and the feet, so that the game can ask for them. */
export function legsSeen(pose) {
  return seen(pose[P.leftKnee]) && seen(pose[P.rightKnee]) && (seen(pose[P.leftAnkle]) || seen(pose[P.rightAnkle]));
}

/**
 * Is the child at a good place in the picture?
 * @returns {'ok'|'closer'|'back'} 'closer' when the child is far and small, 'back' when the child
 *   is too near (the head or the shoulders are not in the picture, or the body is too big)
 */
export function framing(pose, w, h) {
  const side = Math.min(w, h);
  const parts = [P.nose, P.leftShoulder, P.rightShoulder];
  if (!parts.every((i) => seen(pose[i]))) return 'back';
  const size = bodySize(pose);
  if (size > side * 0.45) return 'back';
  const top = partSpots(pose).head[0];
  if (top.y - top.r * 0.5 < 0) return 'back';
  for (const i of [P.leftShoulder, P.rightShoulder]) {
    if (pose[i].x < w * 0.02 || pose[i].x > w * 0.98) return 'back';
  }
  if (size < side * 0.07) return 'closer';
  return 'ok';
}

/**
 * The leg that the child lifts, or null when both feet are on the ground. The lifted foot is higher
 * than the other foot (or the lifted knee higher than the other knee) by a part of the body size.
 * @returns {'left'|'right'|null}
 */
export function oneLegOf(pose) {
  const up = upOf(pose);
  const size = bodySize(pose);
  const height = (pt) => pt.x * up.x + pt.y * up.y;
  const pairs = [[P.leftAnkle, P.rightAnkle, 0.3], [P.leftKnee, P.rightKnee, 0.25]];
  for (const [l, r, k] of pairs) {
    const a = pose[l];
    const b = pose[r];
    if (!seen(a) || !seen(b)) continue;
    const d = height(a) - height(b);
    if (Math.abs(d) < size * k) return null;
    return d > 0 ? 'left' : 'right';
  }
  return null;
}

// The points that show how much a child moves.
const MOTION_POINTS = [P.nose, P.leftShoulder, P.rightShoulder, P.leftElbow, P.rightElbow, P.leftWrist, P.rightWrist,
  P.leftHip, P.rightHip, P.leftKnee, P.rightKnee];

/**
 * How fast a child moves: the mean speed of the points that the camera sees in both poses, in body
 * sizes for each second. A child that stands still has a speed near 0. A child that dances has 1 or more.
 */
export function motionOf(prev, next, seconds) {
  if (!prev || !next || seconds <= 0) return 0;
  const size = bodySize(next);
  let sum = 0;
  let n = 0;
  for (const i of MOTION_POINTS) {
    if (!seen(prev[i]) || !seen(next[i])) continue;
    sum += dist(prev[i], next[i]);
    n++;
  }
  return n ? sum / n / size / seconds : 0;
}

/**
 * A hold, as for a statue or one leg: the time grows while the child does it, and goes down slowly
 * when the child stops. So a small wobble does not start the hold again.
 * @param {number} held the seconds of the hold now
 * @param {boolean} doing the child does it now
 * @param {number} seconds the time since the last look
 * @param {number} need the seconds that the hold needs
 * @returns {{held: number, done: boolean}}
 */
export function holdStep(held, doing, seconds, need) {
  const next = doing ? held + seconds : Math.max(0, held - seconds * 1.5);
  return { held: Math.min(need, next), done: next >= need };
}

// A jump: the neck goes up this much over the place where the child stands (in body sizes).
// A squat: the neck goes down this much.
export const JUMP_UP = 0.22;
export const SQUAT_DOWN = 0.5;
// A child that stays away from the standing place for this time (seconds) stands at a new place.
const NEW_PLACE_S = 4;

/**
 * One look at a child for jumps and squats. The standing place follows the child slowly while the
 * child stands, so a child that walks a little in the picture still jumps from the right place.
 * @param {{base: number, size: number, air: boolean, low: boolean, away: number}|null} s the state
 *   after the last look (null at the start)
 * @param {object} pose
 * @param {number} seconds the time since the last look
 * @returns {{state: object, jump: boolean, squat: boolean, rise: number}} jump and squat are true
 *   at the start of a jump or a squat; rise is the height over the standing place, in body sizes
 */
export function bounceStep(s, pose, seconds) {
  const y = neckOf(pose).y;
  const size = bodySize(pose);
  if (!s) return { state: { base: y, size, air: false, low: false, away: 0 }, jump: false, squat: false, rise: 0 };
  const rise = (s.base - y) / s.size;
  // The space between the start and the end of a jump stops a small shake from counting twice.
  const air = s.air ? rise > JUMP_UP * 0.5 : rise > JUMP_UP;
  const low = s.low ? rise < -SQUAT_DOWN * 0.5 : rise < -SQUAT_DOWN;
  let { base, size: baseSize, away } = s;
  if (Math.abs(rise) < JUMP_UP * 0.6) {
    const k = Math.min(1, seconds * 2);
    base += (y - base) * k;
    baseSize += (size - baseSize) * k;
    away = 0;
  } else {
    away += seconds;
    if (away > NEW_PLACE_S) return { state: { base: y, size, air: false, low: false, away: 0 }, jump: false, squat: false, rise: 0 };
  }
  return { state: { base, size: baseSize, air, low, away }, jump: air && !s.air, squat: low && !s.low, rise };
}

// When the camera does not see the legs, a run is a swing of the arms: one hand is this much
// higher than the other hand (in body sizes).
export const ARM_SWING = 0.35;

/**
 * The side of the body that is up in a run in place: the leg that is up, or (when the camera does
 * not see the legs) the hand that is higher.
 * @returns {'left'|'right'|null}
 */
export function runSide(pose) {
  if (legsSeen(pose)) {
    const leg = oneLegOf(pose);
    if (leg) return leg;
  }
  const hands = handsOf(pose);
  if (!hands.every((h) => seen(h, 0.3))) return null;
  const up = upOf(pose);
  const size = bodySize(pose);
  const d = ((hands[0].x - hands[1].x) * up.x + (hands[0].y - hands[1].y) * up.y) / size;
  if (d > ARM_SWING) return 'left';
  if (d < -ARM_SWING) return 'right';
  return null;
}

/**
 * A step of a run: the up side changes to the other side. The same side again is not a step.
 * @param {string|null} last the side of the last step
 * @param {string|null} side the up side now (see runSide)
 * @returns {{last: string|null, step: boolean}}
 */
export function runStep(last, side) {
  if (!side || side === last) return { last, step: false };
  return { last: side, step: true };
}

/** A pose that moves to the new pose a part of the way. This makes the points calm. */
export function smoothPose(prev, next, k = 0.6) {
  if (!prev) return next;
  return next.map((p, i) => {
    const q = prev[i];
    if (!q) return p;
    return { x: q.x + (p.x - q.x) * k, y: q.y + (p.y - q.y) * k, v: p.v };
  });
}

/**
 * Follow the children from one look of the camera to the next, so that each child keeps a color.
 * @param {object[]} players the players of the last look: {id, pose, size, center, seen, since}
 * @param {object[][]} poses the poses of this look (lists of points)
 * @param {number} now the time, in milliseconds
 * @param {number} [lostMs] a player that the camera does not see for this time leaves the game
 * @returns {object[]} the players now; id is the number of the color (0 to MAX_PLAYERS - 1)
 */
export function trackPlayers(players, poses, now, lostMs = 900) {
  const items = poses
    .filter((pose) => seen(pose[P.leftShoulder], 0.3) && seen(pose[P.rightShoulder], 0.3))
    .map((pose) => ({ pose, center: neckOf(pose), size: bodySize(pose) }));
  const pairs = [];
  players.forEach((pl, i) => {
    items.forEach((it, j) => {
      const d = dist(pl.center, it.center);
      if (d < Math.max(pl.size, it.size) * 1.5) pairs.push({ i, j, d });
    });
  });
  pairs.sort((a, b) => a.d - b.d);
  const usedPlayer = new Set();
  const usedItem = new Set();
  const out = [];
  for (const { i, j } of pairs) {
    if (usedPlayer.has(i) || usedItem.has(j)) continue;
    usedPlayer.add(i);
    usedItem.add(j);
    const pl = players[i];
    const pose = smoothPose(pl.pose, items[j].pose);
    out.push({ ...pl, pose, center: neckOf(pose), size: bodySize(pose), seen: now });
  }
  players.forEach((pl, i) => {
    if (!usedPlayer.has(i) && now - pl.seen < lostMs) out.push(pl);
  });
  // A new child gets the first free color. The biggest (nearest) new child comes first.
  const fresh = items.filter((_, j) => !usedItem.has(j)).sort((a, b) => b.size - a.size);
  for (const it of fresh) {
    const taken = new Set(out.map((p) => p.id));
    const id = [...Array(MAX_PLAYERS).keys()].find((k) => !taken.has(k));
    if (id === undefined) break;
    out.push({ id, pose: it.pose, center: it.center, size: it.size, seen: now, since: now });
  }
  return out.sort((a, b) => a.id - b.id);
}

/** True when the camera sees the player in this look (not a player that the game keeps for a short time). */
export function isPresent(player, now) {
  return now - player.seen < 250;
}

/**
 * How the camera picture fills the stage: it covers all the stage, and the sides that do not fit
 * are cut, as with object-fit: cover.
 */
export function coverBox(vw, vh, W, H) {
  const s = Math.max(W / vw, H / vh);
  return { s, ox: (W - vw * s) / 2, oy: (H - vh * s) / 2, vw, vh };
}

/** The place on the stage of a point of the camera picture. The stage shows the picture as a mirror. */
export function toStage(pt, box, mirror = true) {
  return { x: box.ox + (mirror ? box.vw - pt.x : pt.x) * box.s, y: box.oy + pt.y * box.s };
}

/**
 * The part of the stage that the children can reach with their hands, without a step.
 * @param {{center: {x, y}, size: number}[]} bodies the necks and the sizes of the players, on the stage
 * @returns {{x0, y0, x1, y1}} a box in the stage, or null when there is no player
 */
export function reachBox(bodies, W, H) {
  if (!bodies.length) return null;
  let box = null;
  for (const b of bodies) {
    const one = { x0: b.center.x - b.size * 1.6, x1: b.center.x + b.size * 1.6, y0: b.center.y - b.size * 1.7, y1: b.center.y + b.size * 0.9 };
    box = box ? { x0: Math.min(box.x0, one.x0), x1: Math.max(box.x1, one.x1), y0: Math.min(box.y0, one.y0), y1: Math.max(box.y1, one.y1) } : one;
  }
  const m = Math.min(W, H) * 0.06;
  return {
    x0: Math.max(m, box.x0),
    x1: Math.min(W - m, box.x1),
    y0: Math.max(m, box.y0),
    y1: Math.min(H - m, box.y1),
  };
}
