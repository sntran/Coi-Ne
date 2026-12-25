import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { isTap, isFlick, isTextHigh, newCount, lose, pictureAt, SLIP, SAY_AT, FORGET_MS } from '../js/logic/lost.js';

const box = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h });

test('a finger that slides on the same thing is still a tap', () => {
  const big = box(0, 0, 200, 120);
  assert.equal(isTap({ x: 20, y: 20 }, { x: 20 + SLIP - 1, y: 20 }), true);
  assert.equal(isTap({ x: 20, y: 20 }, { x: 160, y: 90 }, big), true);
  assert.equal(isTap({ x: 20, y: 20 }, { x: 260, y: 90 }, big), false);
  assert.equal(isTap({ x: 20, y: 20 }, { x: 160, y: 90 }), false);
});

test('a quick, small drag was a tap, and a long or slow one was a drag', () => {
  assert.equal(isFlick({ x: 0, y: 0 }, { x: 20, y: 10 }, 120), true);
  assert.equal(isFlick({ x: 0, y: 0 }, { x: 80, y: 0 }, 120), false);
  assert.equal(isFlick({ x: 0, y: 0 }, { x: 20, y: 10 }, 900), false);
});

test('after some lost touches the good things call, and then the instruction comes again', () => {
  let r = lose(newCount(), 1000);
  assert.deepEqual([r.call, r.say], [false, false]);
  r = lose(r.count, 2000);
  assert.deepEqual([r.call, r.say], [true, false]);
  r = lose(r.count, 3000);
  assert.deepEqual([r.call, r.say], [true, true]);
  // Then the count starts again: Sỏi does not say it at each touch.
  r = lose(r.count, 3500);
  assert.equal(r.say, false);
});

test('lost touches with a long time between them do not count together', () => {
  let count = newCount();
  for (let i = 1; i <= SAY_AT + 2; i++) {
    const r = lose(count, i * (FORGET_MS + 1));
    count = r.count;
    assert.equal(r.call || r.say, false);
  }
});

test('the picture that the child means is the smallest one under the finger, and not the background', () => {
  const view = { W: 400, H: 800 }, boxes = [box(0, 0, 400, 800), box(50, 50, 200, 200), box(100, 100, 40, 40)];
  assert.equal(pictureAt(boxes, { x: 110, y: 110 }, view), 2);
  assert.equal(pictureAt(boxes, { x: 60, y: 60 }, view), 1);
  assert.equal(pictureAt(boxes, { x: 390, y: 700 }, view), -1);
});

test('the text on a device with no voice does not cover the buttons that it talks about', () => {
  const low = box(20, 640, 360, 90), high = box(20, 88, 360, 90), feet = [box(10, 630, 100, 100), box(300, 630, 100, 100)];
  assert.equal(isTextHigh(low, high, feet), true);
  assert.equal(isTextHigh(low, high, []), false);
  // With things at both places, the text goes to the place with fewer of them.
  assert.equal(isTextHigh(low, high, [...feet, box(20, 90, 80, 80), box(110, 90, 80, 80), box(200, 90, 80, 80)]), false);
  // A board that fills the screen does not count.
  assert.equal(isTextHigh(low, high, [box(0, 80, 400, 660)]), false);
});

// A part of a game with its own code for touches must say so (data-own, or data-pad for a control). Else the app also gives the
// answer to a lost touch, and the child gets two answers.
test('each game with its own code for touches marks this part', () => {
  const dir = new URL('../js/games/', import.meta.url);
  for (const file of readdirSync(dir)) {
    const code = readFileSync(new URL(file, dir), 'utf8');
    for (const [, name] of code.matchAll(/\b(scene|svg|yard|field|board|hand|area)\.addEventListener\('pointerdown'/g)) {
      const marked = new RegExp(`\\b${name}\\.dataset\\.(own|pad) = ''|const ${name} = el\\('div'[^\\n]*'data-pad'`).test(code) || new RegExp(`${name} = el\\('button'`).test(code);
      assert.ok(marked, `${file}: ${name} takes touches, but it has no data-own`);
    }
  }
});

// A child that plays a move game with touch does not dance, run, or jump: the text tells what the finger does.
test('the instructions for touch do not ask for a movement of the body', () => {
  const vi = JSON.parse(readFileSync(new URL('../lang/vi.json', import.meta.url), 'utf8'));
  const en = JSON.parse(readFileSync(new URL('../lang/en.json', import.meta.url), 'utf8'));
  const keys = Object.keys(vi).filter((k) => /Touch$/.test(k));
  assert.ok(keys.length > 30);
  for (const k of keys) {
    assert.doesNotMatch(vi[k], /\bcon (nhảy|chạy|ngồi xuống|dang|giơ|vỗ|đứng yên|bước|nhấc)/i, k);
    assert.doesNotMatch(en[k], /\b(your (arms|legs|foot|feet)|stand still|run in place|you jump)\b/i, k);
  }
});
