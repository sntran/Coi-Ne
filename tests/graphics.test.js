// Tests for the pictures of the screens: the landscapes, the heads of the children, and the font.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, siteFiles } from '../tools/site.js';
import { sceneOf, sceneMarkup, homeLand, PAPER_SCENES } from '../js/core/scenery.js';
import { icons } from '../js/core/icons.js';
import { PAPER } from '../js/core/paper.js';
import * as art from '../js/core/paper-art.js';
import { KIDS, PEOPLE, LOOKS, SPOT_NAMES, childFigure, childHead } from '../js/core/puppet.js';
import { POSES } from '../js/logic/puppet.js';
import { FRUITS as CATCH_FRUITS } from '../js/logic/fruit.js';
import { FRUITS as MARKET_FRUITS } from '../js/logic/market.js';
import { FRIENDS } from '../js/logic/train.js';
import { kidHead, kidBust, TI, NA } from '../js/core/kids.js';
import { mascotMarkup, EXPRESSIONS } from '../js/core/mascot.js';
import { gameIcon, ALL_GAMES, EXPLORE_APPS } from '../js/core/game-icons.js';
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
  assert.deepEqual([...names].sort(), ['explore', 'folk', 'learn', 'market', 'move', 'night', 'think']);
  assert.equal(sceneOf(''), 'home');
  assert.equal(sceneOf('stickers'), 'home');
  const css = readText('css/app.css');
  for (const name of [...names, 'home']) {
    checkSvg(sceneMarkup(name), name);
    if (!PAPER_SCENES.includes(name)) assert.ok(css.includes(`.scene-${name} `), `css/app.css has no sky for ${name}`);
  }
});

test('the drawings of the heads, the faces, and the stories are good SVG', () => {
  checkSvg(kidBust(TI), 'Tí');
  checkSvg(kidBust({ ...NA, mood: 'wait' }), 'Na');
  for (const hair of ['short', 'bob', 'buns', 'none']) {
    for (const mood of ['smile', 'calm', 'happy', 'wait', 'sad', 'blind']) checkSvg(kidHead({ x: 3, y: 4, r: 21, hair, mood }), `${hair} ${mood}`);
  }
  // With the eyes behind a scarf, there are no eyes.
  assert.ok(!kidHead({ mood: 'blind' }).includes('kid-eye'));
  for (const e of EXPRESSIONS) checkSvg(mascotMarkup(e), e);
  for (const [name, draw] of Object.entries({ ...scenes, ...backdrops })) checkSvg(draw(), name);
  for (const id of [...ALL_GAMES, ...EXPLORE_APPS]) {
    checkSvg(gameIcon(id), id);
  }
});

test('the clothes of a person go together: a scarf and a long dress are only for a person with long trousers', () => {
  for (const [name, look] of Object.entries(LOOKS)) if (look.scarf || look.dress) assert.ok(look.long, name);
  for (const kid of KIDS) assert.ok(!LOOKS[kid].scarf && !LOOKS[kid].long, `${kid} runs and jumps in the sun`);
});

test('the sun and the moon do not shine at the same time', () => {
  assert.equal(sceneOf('drum'), 'night', 'the lion dance is on the evening of Trung Thu');
  for (const name of new Set([...ALL_GAMES.map(sceneOf), 'home'])) {
    const markup = sceneMarkup(name);
    const night = ['night', 'think'].includes(name);
    assert.equal(markup.includes('sc-moon'), night, name);
    assert.equal(markup.includes('class="sc-sun"'), !night, name);
  }
});

test('each game story uses scenes that exist, and each scene is in a story or in the sticker book', () => {
  const used = new Set();
  for (const file of readdirSync(join(ROOT, 'js/games'))) {
    for (const [, name] of readText(`js/games/${file}`).matchAll(/scene: '(\w+)'/g)) {
      assert.ok(scenes[name], `${file}: no scene ${name}`);
      used.add(name);
    }
  }
  for (const name of Object.keys(scenes)) assert.ok(used.has(name), `no story uses ${name}`);
});

test('Sỏi is a pebble: no text gives Sỏi a hand', () => {
  assert.doesNotMatch(readText('lang/vi.json'), /tay (của )?Sỏi|Sỏi (nắm|cầm|giấu)/);
  assert.doesNotMatch(readText('lang/en.json'), /Sỏi's hand|hands? of Sỏi|Sỏi hides (a|the) |Sỏi (and .{1,20} )?holds? /);
});

/** Each color of a cut paper picture is a color of PAPER, a crayon, or a color of the child or the game. */
function checkPaper(markup, name) {
  checkSvg(markup, name);
  const colors = new Set(Object.values(PAPER));
  for (const [, value] of markup.matchAll(/(?:fill|stroke)="([^"]*)"/g)) {
    const crayon = value.match(/^url\(#crayon-(\w+)\) (#\w+)$/);
    const good = crayon ? PAPER[crayon[1]] === crayon[2] : colors.has(value) || value === 'none' || value === 'url(#paper-grain) none' || /^var\(--\w+(, #\w+)?\)$/.test(value);
    assert.ok(good, `${name}: the color ${value} is not a color of the paper pictures`);
  }
}

test('the cut paper pictures use only the colors of the paper and the crayons', () => {
  for (const id of [...ALL_GAMES, ...EXPLORE_APPS]) checkPaper(gameIcon(id), `picture of ${id}`);
  for (const e of EXPRESSIONS) checkPaper(mascotMarkup(e), `Sỏi ${e}`);
  for (const [name, icon] of Object.entries(icons)) checkPaper(icon, `icon ${name}`);
  checkPaper(homeLand(), 'land of the home screen');
  for (const name of ['home', 'move', 'night']) checkPaper(sceneMarkup(name), `landscape ${name}`);
  for (const [name, draw] of Object.entries({ ...scenes, ...backdrops })) checkPaper(draw(), `story ${name}`);
  for (const [name, value] of Object.entries(art)) if (typeof value === 'string') checkPaper(value, name);
  for (const look of PEOPLE) {
    for (const pose of Object.keys(POSES)) checkPaper(childFigure(pose, look), `${look} ${pose}`);
    for (const mood of ['smile', 'calm', 'open', 'sad']) checkPaper(childHead({ look, mood }), `${look} ${mood}`);
  }
  assert.ok(SPOT_NAMES.length > 0);
});

test('each fruit and each friend of a paper game has a cut paper picture', () => {
  for (const id of [...CATCH_FRUITS, ...Object.values(MARKET_FRUITS), ...FRIENDS]) {
    assert.ok(art.PAPER_PICTURES.includes(id), `no picture for ${id}`);
    checkPaper(art.paperArt(id), id);
  }
  for (const fruit of Object.values(MARKET_FRUITS)) checkPaper(art.boat(fruit, { hat: false, flip: true }), `boat ${fruit}`);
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
