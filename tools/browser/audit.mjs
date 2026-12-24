// Layout audit: open every screen at every level, at many screen sizes, and look for problems.
// Usage: node tools/browser/audit.mjs [sizes] [levels] [route]
//   sizes  a list such as 412x750,740x360 (default: all sizes in common.mjs)
//   levels a list such as 1,2,3 (default: 1 to 5)
//   route  only the screens whose address has this text, for example coloring
// It prints each problem and ends with exit code 1 when it finds one.

import { layoutCheck } from './check.mjs';
import { loadPlaywright, startServer, newContext, dayFor, pool, shot, ALL_SIZES } from './common.mjs';
import { MAX_LEVELS } from '../../js/logic/progress.js';
import { MUSIC_SCREENS } from '../../js/logic/music.js';
import { FESTIVALS } from '../../js/logic/festival.js';
import { PLACES, FAR } from '../../js/logic/world.js';

const [sizesArg, levelsArg = '1,2,3,4,5', only = ''] = process.argv.slice(2);
const sizes = sizesArg ? sizesArg.split(',') : ALL_SIZES;
const levels = levelsArg.split(',').map(Number);

const PICTURES = ['fish', 'sunflower', 'pineapple', 'bus', 'house', 'xichlo', 'aodai', 'mamnguqua', 'caydachucuoi'];
const EXTRA = [
  '#/list', '#/play/coloring/gallery', ...['animals', 'tet', 'vietnam'].map((g) => `#/play/coloring/group/${g}`),
  ...PICTURES.map((p) => `#/play/coloring/pic/${p}`),
  ...Object.entries(FESTIVALS).flatMap(([f, acts]) => [`#/play/festival/${f}`, ...acts.filter((a) => a !== 'color').map((a) => `#/play/festival/${f}/${a}`)]),
  ...MUSIC_SCREENS.map((i) => `#/play/music/${i}`),
];
// Some small things in the room, for level 2.
const ROOM = [['bed', 43, 50, 'a'], ['rug', 52, 66, 'a'], ['plant', 24, 61, 'a'], ['cat', 50, 76, 'a'], ['fishbowl', 76, 60, 'a'], ['clock', 58, 28, 'back'], ['frame', 32, 30, 'left']]
  .map(([id, x, y, turn]) => ({ id, x, y, turn }));
// The village on the first day (level 1), and with all its places and games open (level 2).
const VILLAGE = {
  1: ['#/', '#/room', '#/calendar', ...PLACES.filter((p) => !FAR.includes(p)).map((p) => `#/place/${p}`)],
  2: ['#/', '#/room', '#/calendar', ...PLACES.map((p) => `#/place/${p}`)],
};
// Lists may scroll on purpose.
const MAY_SCROLL = ['#/list', '#/play/letters', '#/play/music', '#/play/stickers', '#/play/coloring', '#/play/coloring/gallery', '#/play/coloring/group/'];
const mayScroll = (route) => MAY_SCROLL.some((m) => route === m || (m.endsWith('/') && route.startsWith(m)));

const { chromium } = await loadPlaywright();
const server = await startServer();
const browser = await chromium.launch();
const jobs = sizes.flatMap((size) => levels.map((level) => ({ size, level })));

const results = await pool(jobs, 4, async ({ size, level }) => {
  const found = [];
  const ctx = await newContext(browser, size);
  await ctx.addInitScript(([L, max, room]) => {
    if (sessionStorage.getItem('audit')) return;
    sessionStorage.setItem('audit', '1');
    const games = {};
    for (const [g, m] of Object.entries(max)) games[g] = { level: Math.min(L, m) };
    localStorage.setItem('coine.progress', JSON.stringify({ games }));
    localStorage.setItem('coine.settings', JSON.stringify({ lang: 'vi', rest: 0, allOpen: L > 1 }));
    if (L === 2) localStorage.setItem('coine.world', JSON.stringify({ room }));
  }, [level, MAX_LEVELS, ROOM]);
  const page = await ctx.newPage();
  let errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(server.url);
  await page.locator('.play-btn').click({ force: true });
  await page.waitForTimeout(600);
  // Level 1 opens every screen. A higher level opens only the games that have that level.
  let routes = [...Object.keys(MAX_LEVELS).filter((g) => MAX_LEVELS[g] >= level), 'stickers'].map((g) => `#/play/${g}`);
  if (level === 1) routes = [...routes, ...EXTRA];
  else routes = routes.filter((r) => r !== '#/play/stickers');
  routes = [...(VILLAGE[level] || []), ...routes];
  if (only) routes = routes.filter((r) => (only === '#/' ? r === only : r.includes(only)));
  for (const route of routes) {
    errors = [];
    await dayFor(page, route);
    await page.evaluate((r) => { location.hash = '#/list'; location.hash = r; }, route);
    await page.waitForTimeout(700);
    // Skip the picture story.
    for (let k = 0; k < 2; k++) {
      const skip = page.locator('.story-skip');
      if (await skip.count()) { await skip.first().dispatchEvent('pointerdown'); await skip.first().dispatchEvent('pointerup'); await page.waitForTimeout(500); }
    }
    await page.waitForTimeout(900);
    const problems = await page.evaluate(layoutCheck, { route, mayScroll: mayScroll(route) });
    if (errors.length) problems.push(`ERRORS ${[...new Set(errors)].slice(0, 3).join(' | ')}`);
    if (problems.length) {
      found.push(`${size} L${level} ${route}: ${problems.join('; ')}`);
      await shot(page, `audit-${size}-L${level}-${route}`);
    }
    // A move game shows its start card, because this browser has no camera. Then look at the game with touch.
    const touch = page.locator('.body-touch').first();
    if (level > 1 || !(await touch.isVisible())) continue;
    await touch.click({ force: true });
    await page.waitForTimeout(2200);
    // The landscape goes past the edge on purpose, and the buttons are over it. So only the controls count here.
    const inGame = (await page.evaluate(layoutCheck, { route, mayScroll: false })).filter((p) => !/^(picture|drawing) /.test(p));
    if (errors.length) inGame.push(`ERRORS ${[...new Set(errors)].slice(0, 3).join(' | ')}`);
    if (inGame.length) {
      found.push(`${size} L${level} ${route} with touch: ${inGame.join('; ')}`);
      await shot(page, `audit-${size}-L${level}-${route}-touch`);
    }
  }
  await ctx.close();
  console.log(`${size} L${level}: ${found.length ? `${found.length} screens with problems` : 'no problems'}`);
  return found;
});

await browser.close();
server.close();
const all = results.flat();
console.log(all.length ? `\n${all.join('\n')}` : '\nNo problems.');
process.exit(all.length ? 1 : 0);
