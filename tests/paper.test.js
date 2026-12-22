// Tests for the edges of the cut paper pictures.

import test from 'node:test';
import assert from 'node:assert/strict';
import { noise, pathPoints, roughPath, oval } from '../js/logic/paper.js';

const near = (a, b, far, message) => assert.ok(Math.abs(a - b) <= far, `${message}: ${a} is not near ${b}`);
const ends = (d) => pathPoints(d).map(({ points }) => points[points.length - 1]);

test('the noise is smooth, fixed, and from -1 to 1', () => {
  for (let i = 0; i < 400; i++) {
    const x = i * 0.37 - 60;
    const v = noise(x, x * 0.7, 2);
    assert.ok(v >= -1 && v <= 1);
    assert.equal(v, noise(x, x * 0.7, 2));
    near(v, noise(x + 0.01, x * 0.7, 2), 0.08, 'near points');
  }
  assert.notEqual(noise(3.3, 4.4, 1), noise(3.3, 4.4, 2));
});

test('all the commands of a path go to the correct end', () => {
  const same = (d, x, y) => {
    const [p] = ends(d);
    near(p.x, x, 0.01, d);
    near(p.y, y, 0.01, d);
  };
  same('M10 10 L30 50', 30, 50);
  same('M10 10 l5 5 5 5', 20, 20);
  same('M10 10 20 20 30 10', 30, 10);
  same('m10 10 h20 v-5', 30, 5);
  same('M10 10 H40 V60', 40, 60);
  same('M0 0 C10 0 20 10 20 20 s10 20 20 20', 40, 40);
  same('M0 0 Q10 0 10 10 t10 10', 20, 20);
  same('M0 0 a10 10 0 1 0 20 0', 20, 0);
  same('M1.5.5l-.5-.5', 1, 0);
});

test('the flags of an arc can stand with no space after them', () => {
  assert.deepEqual(pathPoints('M0 0a10 10 0 0110 10'), pathPoints('M0 0 a10 10 0 0 1 10 10'));
});

test('the points of a circle are on the circle', () => {
  const [line] = pathPoints(oval(50, 40, 20));
  assert.ok(line.closed && line.points.length > 12);
  for (const p of line.points) near(Math.hypot(p.x - 50, p.y - 40), 20, 0.01, 'radius');
  const xs = line.points.map((p) => p.x);
  near(Math.min(...xs), 30, 0.5, 'left');
  near(Math.max(...xs), 70, 0.5, 'right');
});

test('a cut edge stays near the smooth edge, and it is always the same', () => {
  const d = 'M10 10 H90 V90 H10 Z';
  const cut = roughPath(d, { size: 1.5, step: 6 });
  assert.equal(cut, roughPath(d, { size: 1.5, step: 6 }));
  assert.notEqual(cut, roughPath(d, { size: 1.5, step: 6, seed: 2 }));
  assert.match(cut, /^M[-\d. L]+Z$/);
  const smooth = pathPoints(d, 6)[0].points;
  const rough = pathPoints(cut, 1000)[0].points;
  assert.equal(rough.length, smooth.length);
  let moved = 0;
  smooth.forEach((p, i) => {
    const far = Math.hypot(p.x - rough[i].x, p.y - rough[i].y);
    assert.ok(far <= 1.5 * Math.SQRT2 + 0.1, `a point moved ${far}`);
    if (far > 0.2) moved++;
  });
  assert.ok(moved > smooth.length / 3, 'the edge is not a straight line');
});

test('a path with more lines keeps all of them, and an open line stays open', () => {
  const cut = roughPath('M0 0 L20 0 M0 10 L20 10 L20 20 Z');
  assert.equal(cut.match(/M/g).length, 2);
  assert.equal(cut.match(/Z/g).length, 1);
});
