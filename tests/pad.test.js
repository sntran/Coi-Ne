// Tests for the rules of the game controller (js/logic/pad.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TAP_BUTTONS, BACK_BUTTONS, SAY_BUTTONS, DIRECTIONS, DEAD_ZONE, REPEAT_AFTER, REPEAT_EVERY,
  anyDown, stickMove, strongerStick, repeatDue, pickTarget, nearestTarget,
} from '../js/logic/pad.js';
import { DESIGNS, PAD_RADIUS } from '../js/logic/dots.js';

test('each button has one job', () => {
  const all = [...TAP_BUTTONS, ...BACK_BUTTONS, ...SAY_BUTTONS, ...Object.keys(DIRECTIONS).map(Number)];
  assert.equal(new Set(all).size, all.length);
  // A is button 0 in the standard layout, B is 1, Y is 3. The D-pad is 12 to 15.
  assert.ok(TAP_BUTTONS.includes(0));
  assert.ok(BACK_BUTTONS.includes(1));
  assert.ok(SAY_BUTTONS.includes(3));
  assert.deepEqual(Object.values(DIRECTIONS).sort(), ['down', 'left', 'right', 'up']);
});

test('anyDown is true when one of the buttons is down', () => {
  const buttons = [];
  assert.equal(anyDown(buttons, TAP_BUTTONS), false);
  buttons[2] = true;
  assert.equal(anyDown(buttons, TAP_BUTTONS), true);
  assert.equal(anyDown(buttons, BACK_BUTTONS), false);
});

test('a stick at rest does not move the finger', () => {
  assert.deepEqual(stickMove(0, 0, 16, 600), { dx: 0, dy: 0 });
  assert.deepEqual(stickMove(DEAD_ZONE * 0.9, 0, 16, 600), { dx: 0, dy: 0 });
  assert.deepEqual(stickMove(0.1, -0.15, 16, 600), { dx: 0, dy: 0 });
});

test('a full tilt moves at the full speed, and a small tilt moves slowly', () => {
  const full = stickMove(1, 0, 1000, 600);
  assert.ok(Math.abs(full.dx - 600) < 1e-9);
  assert.equal(full.dy, 0);
  const small = stickMove(0.4, 0, 1000, 600);
  assert.ok(small.dx > 0 && small.dx < 600 * 0.25);
  // The direction of the move is the direction of the stick.
  const up = stickMove(0, -1, 100, 600);
  assert.ok(up.dy < 0 && Math.abs(up.dx) < 1e-9);
  const diagonal = stickMove(0.7, 0.7, 100, 600);
  assert.ok(Math.abs(diagonal.dx - diagonal.dy) < 1e-9);
  // A stick that goes past 1 does not move faster.
  assert.ok(stickMove(1.4, 0, 1000, 600).dx <= 600 + 1e-9);
});

test('the stick with the larger tilt moves the finger', () => {
  assert.deepEqual(strongerStick([0.5, 0, 0, 0.1]), [0.5, 0]);
  assert.deepEqual(strongerStick([0.1, 0, -0.8, 0.2]), [-0.8, 0.2]);
  assert.deepEqual(strongerStick([0.3, 0.2]), [0.3, 0.2]);
  assert.deepEqual(strongerStick([]), [0, 0]);
});

test('a held D-pad button moves once, waits, and then moves again and again', () => {
  const t0 = 1000;
  assert.equal(repeatDue(t0, t0, -1), true);
  assert.equal(repeatDue(t0 + REPEAT_AFTER - 1, t0, t0), false);
  assert.equal(repeatDue(t0 + REPEAT_AFTER, t0, t0), true);
  const last = t0 + REPEAT_AFTER;
  assert.equal(repeatDue(last + REPEAT_EVERY - 1, t0, last), false);
  assert.equal(repeatDue(last + REPEAT_EVERY, t0, last), true);
});

// A grid of 3 x 3 controls, 100 apart, each 80 x 80.
const grid = [];
for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) grid.push({ x: col * 100, y: row * 100, w: 80, h: 80 });
const middle = (i) => ({ x: grid[i].x + 40, y: grid[i].y + 40 });

test('the D-pad goes to the next control in line', () => {
  assert.equal(pickTarget(middle(4), 'right', grid), 5);
  assert.equal(pickTarget(middle(4), 'left', grid), 3);
  assert.equal(pickTarget(middle(4), 'up', grid), 1);
  assert.equal(pickTarget(middle(4), 'down', grid), 7);
  assert.equal(pickTarget(middle(0), 'right', grid), 1);
  assert.equal(pickTarget(middle(0), 'down', grid), 3);
});

test('the D-pad finds no control past the side', () => {
  assert.equal(pickTarget(middle(2), 'right', grid), -1);
  assert.equal(pickTarget(middle(0), 'up', grid), -1);
  assert.equal(pickTarget(middle(6), 'left', grid), -1);
  assert.equal(pickTarget(middle(8), 'down', grid), -1);
  assert.equal(pickTarget({ x: 0, y: 0 }, 'right', []), -1);
});

test('a control in line comes before a nearer control that is not in line', () => {
  const rects = [
    { x: 150, y: 300, w: 80, h: 80 }, // near, but far down
    { x: 400, y: 0, w: 80, h: 80 }, // far, but in line
  ];
  assert.equal(pickTarget({ x: 40, y: 40 }, 'right', rects), 1);
  // With no control in line, the D-pad goes to the nearest control on that side.
  assert.equal(pickTarget({ x: 40, y: 40 }, 'right', [rects[0]]), 0);
});

test('a long control that the finger is in line with is the next control', () => {
  // A wide button under a row of small buttons.
  const rects = [{ x: 0, y: 0, w: 60, h: 60 }, { x: 100, y: 0, w: 60, h: 60 }, { x: 0, y: 120, w: 400, h: 60 }];
  assert.equal(pickTarget({ x: 130, y: 30 }, 'down', rects), 2);
  assert.equal(pickTarget({ x: 200, y: 150 }, 'up', rects), 1);
});

test('the D-pad can go from one control to each control on a grid', () => {
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length) {
    const i = queue.shift();
    for (const dir of ['up', 'down', 'left', 'right']) {
      const j = pickTarget(middle(i), dir, grid);
      if (j >= 0 && !seen.has(j)) {
        seen.add(j);
        queue.push(j);
      }
    }
  }
  assert.equal(seen.size, grid.length);
});

test('the finger starts on the control nearest to the middle', () => {
  assert.equal(nearestTarget({ x: 140, y: 140 }, grid), 4);
  assert.equal(nearestTarget({ x: 0, y: 0 }, grid), 0);
  assert.equal(nearestTarget({ x: 0, y: 0 }, []), -1);
});

test('up or down goes first to a small control on the control under the finger', () => {
  // Two pictures in a row, and two rows. Each picture has a small EN button on its top right corner.
  const rects = [];
  for (const y of [0, 220]) {
    for (const x of [0, 220]) {
      rects.push({ x, y, w: 200, h: 200, on: -1 });
      rects.push({ x: x + 160, y: y - 10, w: 50, h: 50, on: rects.length - 1 });
    }
  }
  const at = (i) => ({ x: rects[i].x + rects[i].w / 2, y: rects[i].y + rects[i].h / 2 });
  // From the picture at the bottom left, up goes to its EN button, and not to the picture above.
  assert.equal(pickTarget(at(4), 'up', rects, 4), 5);
  // Left and right go past the EN button, to the next picture.
  assert.equal(pickTarget(at(4), 'right', rects, 4), 6);
  assert.equal(pickTarget(at(0), 'right', rects, 0), 2);
  // From the EN button, the D-pad goes on as usual.
  assert.equal(pickTarget(at(5), 'up', rects, 5), 0);
  assert.equal(pickTarget(at(5), 'down', rects, 5), 4);
  // With no control under the finger, the small control has no first place.
  assert.equal(pickTarget(at(4), 'up', rects), 0);
});

test('the D-pad does not pick the control under the finger', () => {
  // The finger is at the bottom of a tall control. Its middle is up, but up goes to the next control.
  const rects = [{ x: 0, y: 0, w: 80, h: 80 }, { x: 0, y: 200, w: 80, h: 200 }];
  assert.equal(pickTarget({ x: 40, y: 380 }, 'up', rects, 1), 0);
  assert.equal(pickTarget({ x: 40, y: 380 }, 'up', rects), 1);
});

test('the D-pad uses the point that the finger goes to, when it is given', () => {
  // A dot with its number under it: the finger goes to the dot, at the top of the box.
  const rects = [{ x: 0, y: 100, w: 40, h: 60, ax: 20, ay: 110 }, { x: 0, y: 0, w: 40, h: 40 }];
  assert.equal(pickTarget({ x: 20, y: 150 }, 'up', rects), 0);
  assert.equal(pickTarget({ x: 20, y: 105 }, 'up', rects), 1);
});

test('a control in the cone of the direction comes before a near control at the side', () => {
  // Dots on a curve, and one dot high above the middle dot.
  const rects = [
    { x: 340, y: 680, w: 40, h: 40 }, // the middle dot, at the bottom
    { x: 200, y: 660, w: 40, h: 40 }, // a little higher, far to the left
    { x: 340, y: 240, w: 40, h: 40 }, // high above the middle dot
  ];
  assert.equal(pickTarget({ x: 360, y: 700 }, 'up', rects, 0), 2);
  // With no control in the cone, the D-pad still goes to a control on that side.
  assert.equal(pickTarget({ x: 360, y: 700 }, 'up', rects.slice(0, 2), 0), 1);
});

test('the D-pad can go from each dot to each dot, in all the dot pictures', () => {
  const r = PAD_RADIUS;
  for (const design of Object.values(DESIGNS).flat()) {
    const rects = design.points.map(([x, y]) => ({ x: x - r, y: y - r, w: 2 * r, h: 2 * r }));
    design.points.forEach(([x, y], first) => {
      const near = design.points.some(([a, b], i) => i !== first && Math.hypot(a - x, b - y) < r);
      assert.ok(!near, `${design.id}: the circle of dot ${first + 1} covers a dot`);
      const seen = new Set([first]);
      for (const i of seen) {
        const from = { x: design.points[i][0], y: design.points[i][1] };
        for (const dir of ['up', 'down', 'left', 'right']) {
          const next = pickTarget(from, dir, rects, i);
          if (next >= 0) seen.add(next);
        }
      }
      assert.equal(seen.size, design.points.length, `${design.id}: from dot ${first + 1}, the D-pad goes to ${seen.size} dots`);
    });
  }
});
