// Tests for the rules of the body games (js/logic/body.js). The poses come from the body tracker,
// on two test photos (tests/data/poses.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  P, PARTS, LEG_PARTS, MAX_PLAYERS, PLAYER_COLORS, toPoints, seen, bodySize, handsOf, partSpots, touchedPart,
  doesPart, handsUp, legsSeen, framing, trackPlayers, isPresent, coverBox, toStage, reachBox, smoothPose, neckOf,
} from '../js/logic/body.js';

const data = JSON.parse(readFileSync(new URL('./data/poses.json', import.meta.url), 'utf8'));
const asLandmarks = (list) => list.map(([x, y, visibility]) => ({ x, y, visibility }));
const ONE = toPoints(asLandmarks(data.one.poses[0]), data.one.w, data.one.h);
const TWO = data.two.poses.map((p) => toPoints(asLandmarks(p), data.two.w, data.two.h));

/** The pose with one hand moved to a place. */
function withHand(pose, side, at) {
  const out = pose.map((p) => ({ ...p }));
  const ids = side === 'left' ? [P.leftWrist, P.leftPinky, P.leftIndex] : [P.rightWrist, P.rightPinky, P.rightIndex];
  for (const i of ids) out[i] = { x: at.x, y: at.y, v: 0.99 };
  return out;
}

/** The pose moved and made bigger or smaller around a point. */
function scaled(pose, k, about = { x: 500, y: 333 }, to = about) {
  return pose.map((p) => ({ x: to.x + (p.x - about.x) * k, y: to.y + (p.y - about.y) * k, v: p.v }));
}

test('each player has a color', () => {
  assert.equal(PLAYER_COLORS.length, MAX_PLAYERS);
  assert.ok(PARTS.includes('up'));
  assert.ok(LEG_PARTS.every((p) => PARTS.includes(p)));
});

test('a point out of the picture is not seen', () => {
  const pts = toPoints([{ x: 0.5, y: 0.5, visibility: 0.9 }, { x: 1.3, y: 0.5, visibility: 0.9 }, { x: 0.2, y: 0.2 }], 200, 100);
  assert.deepEqual(pts[0], { x: 100, y: 50, v: 0.9 });
  assert.equal(seen(pts[1]), false);
  assert.equal(seen(pts[2]), true);
});

test('the body size does not get small when the child turns to the side', () => {
  const shoulders = Math.hypot(ONE[11].x - ONE[12].x, ONE[11].y - ONE[12].y);
  const size = bodySize(ONE);
  // The man in the photo turns his body. The size comes from the length of the body.
  assert.ok(size > shoulders);
  assert.ok(size > 60 && size < 140, String(size));
});

test('the hands are at the ends of the arms', () => {
  const [left, right] = handsOf(ONE);
  // The left of the man is at the right of the photo.
  assert.ok(left.x > ONE[P.leftShoulder].x + 100);
  assert.ok(right.x < ONE[P.rightShoulder].x - 100);
  assert.ok(seen(left) && seen(right));
});

test('arms out do not touch a part of the body', () => {
  for (const h of handsOf(ONE)) assert.equal(touchedPart(ONE, h), null);
  for (const part of PARTS) assert.equal(doesPart(ONE, part), false, part);
});

test('a hand on a part of the body touches that part', () => {
  const spots = partSpots(ONE);
  for (const part of ['head', 'nose', 'shoulders', 'tummy', 'knees', 'toes']) {
    for (const side of ['left', 'right']) {
      const pose = withHand(ONE, side, spots[part][0]);
      assert.equal(doesPart(pose, part), true, `${part} with the ${side} hand`);
      for (const other of PARTS.filter((p) => p !== part)) assert.equal(doesPart(pose, other), false, `${part} is not ${other}`);
    }
  }
  // The ears are near the head. A hand on an ear touches the ear, not the head.
  for (const ear of spots.ears) {
    const pose = withHand(ONE, 'left', ear);
    assert.equal(doesPart(pose, 'ears'), true);
    assert.equal(doesPart(pose, 'head'), false);
  }
});

test('a hand near a part, but not on it, does not touch it', () => {
  const knee = partSpots(ONE).knees[0];
  const near = { x: knee.x + knee.r * 0.7, y: knee.y };
  const far = { x: knee.x + knee.r * 1.3, y: knee.y };
  assert.equal(doesPart(withHand(ONE, 'left', near), 'knees'), true);
  assert.equal(doesPart(withHand(ONE, 'left', far), 'knees'), false);
});

test('both hands up over the head', () => {
  const nose = ONE[P.nose];
  const size = bodySize(ONE);
  const upLeft = withHand(ONE, 'left', { x: nose.x + 30, y: nose.y - size });
  assert.equal(handsUp(upLeft), false, 'one hand is not enough');
  const up = withHand(upLeft, 'right', { x: nose.x - 30, y: nose.y - size });
  assert.equal(handsUp(up), true);
  assert.equal(doesPart(up, 'up'), true);
  // Hands at the height of the eyes are not up.
  const low = withHand(withHand(ONE, 'left', { x: nose.x + 60, y: nose.y }), 'right', { x: nose.x - 60, y: nose.y });
  assert.equal(handsUp(low), false);
  // Hands above the top edge of the picture: the tracker gives a place, but the hands are not seen.
  const out = toPoints([{ x: 0.5, y: -0.2, visibility: 0.3 }], 1000, 667)[0];
  const offTop = withHand(withHand(ONE, 'left', { x: nose.x + 30, y: out.y }), 'right', { x: nose.x - 30, y: out.y })
    .map((p, i) => ([P.leftWrist, P.leftPinky, P.leftIndex, P.rightWrist, P.rightPinky, P.rightIndex].includes(i) ? { ...p, v: out.v } : p));
  assert.equal(handsUp(offTop), true);
});

test('a part that the camera does not see cannot be touched', () => {
  assert.equal(legsSeen(ONE), true);
  const noLegs = ONE.map((p, i) => (i >= 25 ? { ...p, v: 0.1 } : p));
  assert.equal(legsSeen(noLegs), false);
  const spots = partSpots(noLegs);
  assert.equal(spots.knees, undefined);
  assert.equal(spots.toes, undefined);
  // Without the hips, the tummy is under the shoulders.
  const noHips = noLegs.map((p, i) => (i === 23 || i === 24 ? { ...p, v: 0.1 } : p));
  const tummy = partSpots(noHips).tummy[0];
  assert.ok(tummy.y > neckOf(ONE).y);
  assert.equal(doesPart(withHand(noHips, 'right', tummy), 'tummy'), true);
});

test('the frame tells the child to come closer or to step back', () => {
  const { w, h } = data.one;
  assert.equal(framing(ONE, w, h), 'ok');
  assert.equal(framing(scaled(ONE, 0.35), w, h), 'closer');
  assert.equal(framing(scaled(ONE, 4), w, h), 'back');
  const noHead = ONE.map((p, i) => (i === P.nose ? { ...p, v: 0 } : p));
  assert.equal(framing(noHead, w, h), 'back');
  // The head at the top side of the picture.
  assert.equal(framing(scaled(ONE, 1, { x: 500, y: 333 }, { x: 500, y: 60 }), w, h), 'back');
});

test('two children get two colors, and keep them when they move', () => {
  let players = trackPlayers([], TWO, 0);
  assert.deepEqual(players.map((p) => p.id), [0, 1]);
  const firstX = players.map((p) => p.center.x);
  // The next look: the children move a little, and the tracker gives them in the other order.
  const moved = [...TWO].reverse().map((pose) => pose.map((p) => ({ ...p, x: p.x + 6 })));
  players = trackPlayers(players, moved, 70);
  assert.deepEqual(players.map((p) => p.id), [0, 1]);
  players.forEach((p, i) => assert.ok(Math.abs(p.center.x - firstX[i]) < 10));
  assert.ok(players.every((p) => isPresent(p, 70)));
});

test('a child that the camera does not see stays for a short time, then leaves', () => {
  let players = trackPlayers([], TWO, 0);
  players = trackPlayers(players, [TWO[1]], 400);
  assert.equal(players.length, 2);
  assert.equal(players.filter((p) => isPresent(p, 400)).length, 1);
  players = trackPlayers(players, [TWO[1]], 1500);
  assert.equal(players.length, 1);
  // A new child gets the free color.
  players = trackPlayers(players, [TWO[1], TWO[0]], 1600);
  assert.deepEqual(players.map((p) => p.id).sort(), [0, 1]);
});

test('the game follows at most MAX_PLAYERS children', () => {
  const many = [0, 1, 2, 3, 4].map((k) => ONE.map((p) => ({ ...p, x: p.x + k * 400 })));
  const players = trackPlayers([], many, 0);
  assert.equal(players.length, MAX_PLAYERS);
  assert.deepEqual(players.map((p) => p.id), [0, 1, 2]);
});

test('a smooth pose goes a part of the way to the new pose', () => {
  const a = [{ x: 0, y: 0, v: 1 }];
  const b = [{ x: 10, y: 20, v: 0.5 }];
  assert.deepEqual(smoothPose(a, b, 0.5), [{ x: 5, y: 10, v: 0.5 }]);
  assert.equal(smoothPose(null, b), b);
});

test('the camera picture covers the stage as a mirror', () => {
  const box = coverBox(640, 480, 400, 800);
  assert.ok(Math.abs(box.s - 800 / 480) < 1e-9);
  const middle = toStage({ x: 320, y: 240 }, box);
  assert.ok(Math.abs(middle.x - 200) < 1e-9 && Math.abs(middle.y - 400) < 1e-9);
  // The left of the picture is at the right of the stage.
  assert.ok(toStage({ x: 100, y: 240 }, box).x > 200);
  assert.ok(toStage({ x: 100, y: 240 }, box, false).x < 200);
});

test('the bubbles stay where the children can reach them', () => {
  assert.equal(reachBox([], 400, 800), null);
  const box = reachBox([{ center: { x: 200, y: 400 }, size: 50 }], 400, 800);
  assert.deepEqual(box, { x0: 120, x1: 280, y0: 315, y1: 445 });
  // Two children: the box holds both. It stays in the stage.
  const two = reachBox([{ center: { x: 60, y: 400 }, size: 50 }, { center: { x: 380, y: 300 }, size: 50 }], 400, 800);
  assert.ok(two.x0 >= 24 && two.x1 <= 376 && two.y0 === 215 && two.y1 === 445);
});
