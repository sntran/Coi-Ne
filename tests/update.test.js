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
  const src = readText('js/core/update.js');
  assert.match(src, /controllerchange/);
  assert.match(src, /\.update\(\)/);
  assert.match(src, /shouldReload/);
  assert.match(readText('js/app.js'), /watchUpdates\(\(\) => started\)/);
  assert.match(readText('js/app.js'), /\nboot\(\);\s*$/, 'the app starts');
});

test('the service worker tells the version, its date, and the progress of a download', () => {
  const sw = readText('sw.js');
  assert.match(sw, /const BUILT = '\d{4}-\d{2}-\d{2}';/);
  assert.match(sw, /type: 'coine-version', version: VERSION, built: BUILT/);
  assert.match(sw, /type: 'coine-progress', version: VERSION, done, total/);
  assert.match(sw, /cache: 'no-cache'/);
});

test('the app shows Install only when the browser can install it', () => {
  const src = readText('js/core/install.js');
  assert.match(src, /beforeinstallprompt/);
  assert.match(src, /preventDefault\(\)/);
  assert.match(src, /appinstalled/);
  assert.match(readText('js/core/title.js'), /attrs: \{ type: 'button', hidden: '' \}/);
});
