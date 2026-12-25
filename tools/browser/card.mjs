// Draw card.jpg: the picture that Facebook and other apps show for a link to the site (see the og: tags in index.html).
// It is the last evening of the year, with fireworks and a title.
//
// Usage: node tools/browser/card.mjs [file]

import path from 'node:path';
import { ROOT, CARD } from '../site.js';
import { loadPlaywright, startServer, newContext } from './common.mjs';

const file = process.argv[2] || path.join(ROOT, CARD.file);
const { chromium } = await loadPlaywright();
const server = await startServer();
const browser = await chromium.launch();
const ctx = await newContext(browser, `${CARD.width}x${CARD.height}`, { day: '2027-02-05' });
const page = await ctx.newPage();
page.on('pageerror', (e) => { console.log(`ERROR ${e.message}`); process.exitCode = 1; });
await ctx.addInitScript(() => {
  localStorage.setItem('coine.settings', JSON.stringify({ lang: 'vi', rest: 0, voice: false, allOpen: true }));
  // The wood is in the fire, and the cakes hang on the bamboo. So the evening starts with the count.
  localStorage.setItem('coine.nights', JSON.stringify({ 2027: { logs: 3, cakes: 4, fires: 0 } }));
});
await page.goto(server.url);
await page.locator('.play-btn').click({ force: true });
await page.evaluate(() => { location.hash = '#/play/giaothua'; });
await page.locator('.body-touch').first().click();
await page.locator('.gt-place[data-key="sky-0"]').waitFor({ timeout: 25000 });
// The three fireworks of the family go away first.
await page.waitForTimeout(6500);
await page.addStyleTag({ content: `
  .caption, .icon-btn, .cal-small, .star-prompt { display: none !important; }
  .card { position: fixed; inset: 0; z-index: 9999; pointer-events: none; font: 800 60px/1 'Baloo 2', sans-serif; text-align: center; color: #fff; }
  .card b { display: block; margin-top: 26px; font-size: 172px; color: #ffd34d; text-shadow: 0 6px 0 #b3261c, 0 10px 34px rgb(0 0 40 / 0.75); }
  .card span { display: block; margin-top: -6px; text-shadow: 0 3px 14px rgb(0 0 40 / 0.95), 0 0 4px rgb(0 0 40 / 0.9); }
` });
await page.evaluate(() => {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = '<b>Coi nè!</b><span>Trò chơi tiếng Việt cho bé</span>';
  document.body.append(card);
});
// The third firework is a heart, and the fourth one is a round one. The picture shows these two.
const scene = await page.locator('.gt-scene').boundingBox();
const fire = (x, y) => page.mouse.click(scene.x + scene.width * x, scene.y + scene.height * y);
for (const n of [0, 1]) {
  await fire(0.13, 0.4);
  await page.waitForTimeout(260);
  await fire(0.87, 0.38);
  if (!n) await page.waitForTimeout(3200);
}
await page.waitForTimeout(900);
await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
await browser.close();
server.close();
console.log(`${file}: ${CARD.width}x${CARD.height}`);
