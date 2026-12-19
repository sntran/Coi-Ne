import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldReload } from '../js/logic/update.js';
import { RESET_AFTER_MS } from '../js/logic/rest.js';
import { readText } from './helpers.js';

test('no new version: no reload', () => {
  assert.equal(shouldReload({ ready: false, started: false }), false);
  assert.equal(shouldReload({ ready: false, started: true, hiddenMs: RESET_AFTER_MS * 2 }), false);
});

test('a new version on the Play screen: reload at once', () => {
  assert.equal(shouldReload({ ready: true, started: false }), true);
});

test('a new version while a child plays: wait for a long break', () => {
  assert.equal(shouldReload({ ready: true, started: true, hiddenMs: 0 }), false);
  assert.equal(shouldReload({ ready: true, started: true, hiddenMs: RESET_AFTER_MS - 1 }), false);
  assert.equal(shouldReload({ ready: true, started: true, hiddenMs: RESET_AFTER_MS }), true);
});

test('the app asks for a new version when it comes back on the screen', () => {
  const app = readText('js/app.js');
  assert.match(app, /controllerchange/);
  assert.match(app, /\.update\(\)/);
  assert.match(app, /shouldReload/);
});
