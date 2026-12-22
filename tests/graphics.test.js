// Tests for the pictures of the screens: the landscapes, the heads of the children, and the font.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, siteFiles } from '../tools/site.js';
import { sceneOf, sceneMarkup } from '../js/core/scenery.js';
import { kidHead } from '../js/core/kids.js';
import { smileFace } from '../js/core/cute.js';
import { mascotMarkup, EXPRESSIONS } from '../js/core/mascot.js';
import { gameIcons, ALL_GAMES, EXPLORE_APPS } from '../js/core/game-icons.js';
import { scenes, backdrops } from '../js/core/story.js';
import { readText } from './helpers.js';

/** An SVG text is good when it has no failed value and each tag that opens also closes. */
function checkSvg(markup, name) {
  assert.doesNotMatch(markup, /undefined|NaN|\[object/, `${name} has a failed value`);
  const open = [];
  for (const [, close, tag, self] of markup.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
    if (close) assert.equal(open.pop(), tag, `${name}: a tag closes that did not open`);
    else if (!self) open.push(tag);
  }
  assert.deepEqual(open, [], `${name}: a tag does not close`);
}

test('each group of games has its own landscape, and the home screen too', () => {
  const names = new Set(ALL_GAMES.map(sceneOf));
  assert.deepEqual([...names].sort(), ['explore', 'folk', 'learn', 'move', 'think']);
  assert.equal(sceneOf(''), 'home');
  assert.equal(sceneOf('stickers'), 'home');
  const css = readText('css/app.css');
  for (const name of [...names, 'home']) {
    checkSvg(sceneMarkup(name), name);
    if (name !== 'home') assert.ok(css.includes(`.scene-${name} `), `css/app.css has no sky for ${name}`);
  }
});

test('the drawings of the heads, the faces, and the stories are good SVG', () => {
  for (const hair of ['short', 'bob', 'buns', 'none']) {
    for (const mood of ['smile', 'calm', 'happy', 'wait', 'sad', 'blind']) checkSvg(kidHead({ x: 3, y: 4, r: 21, hair, mood }), `${hair} ${mood}`);
  }
  // With the eyes behind a scarf, there are no eyes.
  assert.ok(!kidHead({ mood: 'blind' }).includes('kid-eye'));
  checkSvg(smileFace(10, 20, 1.2), 'smile');
  checkSvg(smileFace(10, 20, 1.2, false), 'closed smile');
  for (const e of EXPRESSIONS) checkSvg(mascotMarkup(e), e);
  for (const [name, draw] of Object.entries({ ...scenes, ...backdrops })) checkSvg(draw(), name);
  for (const id of [...ALL_GAMES, ...EXPLORE_APPS]) {
    assert.ok(gameIcons[id], `no picture for ${id}`);
    checkSvg(gameIcons[id], id);
  }
});

test('the font files are on the site, with their license', () => {
  const files = siteFiles().filter((f) => f.startsWith('fonts/'));
  assert.ok(files.includes('fonts/OFL.txt'));
  const css = readText('css/app.css');
  for (const f of readdirSync(join(ROOT, 'fonts')).filter((x) => x.endsWith('.woff2'))) {
    assert.ok(css.includes(`url("../fonts/${f}")`), `css/app.css does not use ${f}`);
    assert.ok(readText('index.html').includes(`href="fonts/${f}"`), `index.html does not load ${f} early`);
  }
  for (const [, f] of css.matchAll(/url\("\.\.\/(fonts\/[^"]+)"\)/g)) assert.ok(existsSync(join(ROOT, f)), f);
});
