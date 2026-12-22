// Tests for the pictures of the screens: the landscapes, the heads of the children, and the font.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, siteFiles } from '../tools/site.js';
import { sceneOf, sceneMarkup, homeLand, SCENES, NIGHTS, SKY } from '../js/core/scenery.js';
import { icons } from '../js/core/icons.js';
import { PAPER } from '../js/core/paper.js';
import * as art from '../js/core/paper-art.js';
import { KIDS, PEOPLE, LOOKS, SPOT_NAMES, childFigure, childHead, kidFace, kidSmall, kidHand } from '../js/core/puppet.js';
import { POSES } from '../js/logic/puppet.js';
import { FRUITS as CATCH_FRUITS } from '../js/logic/fruit.js';
import { FRUITS as MARKET_FRUITS } from '../js/logic/market.js';
import { FRIENDS } from '../js/logic/train.js';
import * as musicArt from '../js/core/music-art.js';
import { shapeSvg, shapePath } from '../js/core/shapes.js';
import { sceneMarkup as placeMarkup, hasPose } from '../js/core/where-scenes.js';
import { PALETTE, WHITE } from '../js/logic/colors.js';
import { DESIGNS } from '../js/logic/dots-data.js';
import { drawPicture, pictureFile } from '../tools/paper-pictures.mjs';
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
  assert.deepEqual([...names].sort(), ['explore', 'folk', 'home', 'learn', 'market', 'move', 'night', 'think']);
  assert.equal(sceneOf(''), 'home');
  assert.equal(sceneOf('stickers'), 'home');
  for (const name of [...names, 'home']) {
    checkSvg(sceneMarkup(name), name);
    // The color of the sky is also the color of the status bar of the phone.
    assert.ok(Object.values(PAPER).includes(SKY[name]), `no sky for ${name}`);
  }
});

test('the drawings of the heads, the faces, and the stories are good SVG', () => {
  for (const look of PEOPLE) for (const mood of ['smile', 'calm', 'open', 'sad']) checkSvg(kidFace(look, mood) + kidSmall(look, mood), `${look} ${mood}`);
  checkSvg(kidHand(true) + kidHand(false), 'hand');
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
    const night = NIGHTS.includes(name);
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
  for (const name of SCENES) checkPaper(sceneMarkup(name), `landscape ${name}`);
  for (const [name, draw] of Object.entries({ ...scenes, ...backdrops })) checkPaper(draw(), `story ${name}`);
  for (const [name, value] of Object.entries(art)) if (typeof value === 'string') checkPaper(value, name);
  for (const look of PEOPLE) {
    for (const pose of Object.keys(POSES)) checkPaper(childFigure(pose, look), `${look} ${pose}`);
    for (const mood of ['smile', 'calm', 'open', 'sad']) checkPaper(childHead({ look, mood }), `${look} ${mood}`);
  }
  assert.ok(SPOT_NAMES.length > 0);
});

/** The drawings of a module: texts, and lists of texts. */
const drawings = (module) => Object.entries(module).flatMap(([name, value]) => (typeof value === 'string' ? [[name, value]]
  : typeof value === 'object' ? Object.entries(value).map(([key, text]) => [`${name}.${key}`, text]) : []));

test('the pictures of the games use only the colors of the paper and the crayons', () => {
  for (const [name, markup] of drawings(musicArt)) {
    checkSvg(markup, name);
    checkPaper(markup, name);
  }
  for (const look of PEOPLE) checkPaper(kidFace(look) + kidSmall(look), look);
  checkPaper(kidHand(true) + kidHand(false), 'hand');
  for (const shape of ['circle', 'square', 'triangle', 'rectangle', 'star', 'heart', 'blob']) {
    assert.match(shapePath(shape), /^M/);
    for (const { id } of PALETTE.filter((c) => c.hex !== WHITE)) checkPaper(shapeSvg({ shape, color: id, size: 'small' }), `${shape} ${id}`);
  }
  for (const thing of ['box', 'table', 'basket', 'tree']) {
    for (const pos of [null, 'tren', 'trong', 'sau', 'canh'].filter((x) => !x || hasPose(thing, x))) checkPaper(placeMarkup(thing, pos), `${thing} ${pos}`);
  }
  for (const design of Object.values(DESIGNS).flat()) assert.ok(PAPER[design.color], `${design.id}: ${design.color}`);
  // The colors that the child learns are the colors of the crayons, and white paper.
  for (const c of PALETTE) assert.equal(c.hex, c.hex === WHITE ? WHITE : PAPER[c.paper], c.id);
});

test('each picture of the picture list is a paper picture that tools/paper-pictures.mjs makes', () => {
  const files = Object.entries(JSON.parse(readText('data/images.json')));
  assert.ok(files.length > 130);
  for (const [id, file] of files) {
    assert.match(file, /^pictures\/cut\/[\w-]+\.svg$/, id);
    const text = readText(file);
    checkPaper(text, file);
    assert.ok(text === pictureFile(drawPicture(file.split('/').pop().replace('.svg', ''))), `${file} is old: run node tools/paper-pictures.mjs`);
  }
});

test('one art style: the games and the styles have no other colors, no soft light, and no dark line', () => {
  // A shape of an SVG file with no color is black (js/games/outline.js).
  const allowed = new Set([...Object.values(PAPER), WHITE, '#000000']);
  const colorsIn = (text) => [...text.matchAll(/#[0-9a-f]{3}(?:[0-9a-f]{3})?\b/gi)].map(([c]) => c.toLowerCase());
  for (const file of siteFiles().filter((f) => /^js\/(core|games|logic)\//.test(f))) {
    for (const c of colorsIn(readText(file))) assert.ok(allowed.has(c), `${file} has the color ${c}`);
    assert.doesNotMatch(readText(file), /<(linear|radial)Gradient/, `${file} has a soft light`);
  }
  // The colors of the styles are the variables at the top of css/paper.css.
  assert.deepEqual(colorsIn(readText('css/app.css').replaceAll(/url\("data:[^"]*"\)/g, '')), []);
  const [top, rest] = readText('css/paper.css').split('/* The landscape */');
  assert.deepEqual(colorsIn(rest), []);
  for (const [name, hex] of Object.entries(PAPER)) assert.ok(top.includes(`--p-${name}: ${hex};`), `css/paper.css has no --p-${name}`);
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
