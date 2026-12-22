// Tests for the reasons why the camera does not open (js/logic/camera.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cameraReason, cameraSteps, NO_QUESTION_MS } from '../js/logic/camera.js';

test('camera: the reason why the camera does not open', () => {
  assert.equal(cameraReason({ supported: false }), 'unsupported');
  assert.equal(cameraReason({ name: 'NotSupportedError', took: 80 }), 'unsupported');
  assert.equal(cameraReason({ name: 'NotFoundError', took: 80 }), 'none');
  assert.equal(cameraReason({ name: 'NotReadableError' }), 'busy');
  assert.equal(cameraReason({ name: 'AbortError' }), 'busy');
});

test('camera: a block is different from a "no"', () => {
  const no = { name: 'NotAllowedError' };
  assert.equal(cameraReason({ ...no, permission: 'denied', took: 5000 }), 'blocked', 'the parent chose "never allow"');
  assert.equal(cameraReason({ ...no, permission: 'prompt', took: 5000 }), 'denied', 'the question was closed: ask again');
  assert.equal(cameraReason({ ...no, permission: 'unknown', took: 5000 }), 'denied');
  // No question was on the screen.
  assert.equal(cameraReason({ ...no, permission: 'unknown', took: NO_QUESTION_MS - 1 }), 'blocked');
  assert.equal(cameraReason({ ...no, permission: 'granted', took: 60 }), 'blocked', 'the device blocks the browser');
});

test('camera: the steps for a parent are in both languages', () => {
  const phone = 'Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36';
  const ipad = 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)';
  assert.notDeepEqual(cameraSteps(phone), cameraSteps(ipad));
  assert.notDeepEqual(cameraSteps(phone, true), cameraSteps(phone), 'the installed app has no menu of the browser');
  assert.deepEqual(cameraSteps(ipad, true), cameraSteps(ipad));
  for (const lang of ['vi', 'en']) {
    const texts = JSON.parse(readFileSync(new URL(`../lang/${lang}.json`, import.meta.url), 'utf8'));
    for (const key of [...cameraSteps(phone), ...cameraSteps(phone, true), ...cameraSteps('')]) assert.ok(texts[key], `${lang} ${key}`);
    for (const r of ['unsupported', 'blocked', 'denied', 'busy', 'none']) assert.ok(texts[`body.err.${r}`], `${lang} ${r}`);
  }
});
