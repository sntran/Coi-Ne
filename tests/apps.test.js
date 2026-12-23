import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readJson, readText } from './helpers.js';
import { APPS, appFiles, cachedFiles } from '../tools/site.js';
import { APP_LINKS, EXPLORE_APPS, ALL_GAMES, gamePicture } from '../js/core/game-icons.js';

test('each app has its page and its own service worker', () => {
  for (const app of APPS) {
    assert.ok(existsSync(join(ROOT, app, 'index.html')), `${app}/index.html`);
    assert.ok(existsSync(join(ROOT, app, 'sw.js')), `${app}/sw.js`);
  }
});

test('the service worker of Coi Nè does not keep the apps and does not answer for them', () => {
  const cached = cachedFiles();
  for (const app of APPS) assert.ok(cached.every((f) => !f.startsWith(`${app}/`)), app);
  const sw = readText('sw.js');
  const list = JSON.parse(sw.match(/const APPS = (\[[^\]]*\]);/)[1].replace(/'/g, '"'));
  assert.deepEqual(list, APPS);
});

test('the deploy copies the files of the apps', () => {
  const files = appFiles();
  for (const app of APPS) assert.ok(files.includes(`${app}/index.html`), app);
  assert.match(readText('tools/copy-site.js'), /appFiles\(\)/);
});

test('the service worker of an app deletes only its own caches', () => {
  // The caches of Coi Nè have names that start with "coine-".
  const sw = readText('flock-ahead/sw.js');
  assert.match(sw, /k\.startsWith\("flock-ahead-"\)/);
  // Smashterpiece also runs alone on the same site. Its caches have the name of the folder.
  const smash = readText('smashterpiece/sw.js');
  assert.match(smash, /const PREFIX = `smashterpiece:\$\{FOLDER\}:`;/);
  assert.match(smash, /k\.startsWith\(PREFIX\)/);
});

test('the copy of Smashterpiece has a version, not the version for a local server', () => {
  const sw = readText('smashterpiece/sw.js');
  assert.match(sw, /^const VERSION = '[0-9a-f]{12}';$/m);
});

test('the home screen gives the language of Coi Nè to an app', () => {
  assert.match(readText('js/core/home.js'), /\?home=\.\.%2F&lang=\$\{getLang\(\)\}/);
});

test('each app link on the home screen has a picture, a name, and a folder', () => {
  const vi = readJson('lang/vi.json');
  const en = readJson('lang/en.json');
  for (const id of EXPLORE_APPS) {
    assert.ok(existsSync(join(ROOT, gamePicture(id))), `the picture of ${id}`);
    assert.ok(vi[`game.${id}.name`] && en[`game.${id}.name`], `the name of ${id}`);
    assert.ok(APPS.includes(APP_LINKS[id].replace(/\/$/, '')), `the folder of ${id}`);
    assert.ok(!ALL_GAMES.includes(id), `${id} is not a game inside Coi Nè`);
  }
});
