// Offline check: open the site one time online, then go offline and open every screen again.
// Usage: node tools/browser/offline.mjs [address]
//   address the site to check (default: this repository, served on a free port)
// It ends with exit code 1 when a file is not in the cache, a request fails, or a screen is empty.

// The fetches of the service worker go through the routes of Playwright only with this setting.
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';
const { loadPlaywright, startServer, newContext, dayFor } = await import('./common.mjs');
const { MAX_LEVELS } = await import('../../js/logic/progress.js');
const { INSTRUMENTS } = await import('../../js/logic/music.js');
const { PLACES } = await import('../../js/logic/world.js');

const { chromium } = await loadPlaywright();
const server = process.argv[2] ? null : await startServer();
const base = process.argv[2] || server.url;
const browser = await chromium.launch();
const ctx = await newContext(browser, '412x750', { serviceWorkers: 'allow' });
const page = await ctx.newPage();
const failed = [];
const errors = [];
page.on('requestfailed', (r) => failed.push(`${r.url()} ${r.failure()?.errorText}`));
page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.url()} ${r.status()}`); });
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

// All the places of the village are open.
await page.addInitScript(() => { if (!localStorage.getItem('coine.settings')) localStorage.setItem('coine.settings', JSON.stringify({ allOpen: true })); });

// The first visit, online. The service worker keeps the files.
await page.goto(base);
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await page.waitForTimeout(4000);
const cached = await page.evaluate(async () => {
  const name = (await caches.keys()).find((n) => /^coine-[0-9a-f]{12}$/.test(n));
  return name ? (await (await caches.open(name)).keys()).length : 0;
});
console.log(`Files in the cache: ${cached}`);
// The app downloads the voice after its files.
const voice = await page.evaluate(async () => {
  const { onVoiceDownload } = await import('./js/core/voicepack.js');
  return new Promise((resolve) => {
    onVoiceDownload((d) => { if (d.state === 'ready') resolve(`${d.speaker}, ${(d.total / 1e6).toFixed(1)} MB`); });
    setTimeout(resolve, 60000, null);
  });
});
if (!voice) errors.push('The voice did not download.');
console.log(`Voice: ${voice}`);

// Offline: open the site again.
ctx.offline = true;
await ctx.setOffline(true);
failed.length = 0;
await page.reload();
await page.waitForTimeout(1000);
const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
console.log(`The service worker controls the page offline: ${controlled}`);
await page.locator('.play-btn').click({ force: true });
await page.waitForTimeout(800);

// Every picture of the site must come from the cache.
const missing = await page.evaluate(async () => {
  const urls = new Set();
  Object.values(await (await fetch('data/images.json')).json()).forEach((u) => urls.add(u));
  Object.keys(await (await fetch('credits.json')).json()).forEach((u) => urls.add(u));
  const out = [];
  for (const u of urls) {
    try { const r = await fetch(u); if (!r.ok) out.push(`${u} ${r.status}`); } catch (e) { out.push(`${u} ${e.message}`); }
  }
  return out;
});

const routes = ['#/', '#/list', '#/room', '#/calendar', ...PLACES.map((p) => `#/place/${p}`), ...Object.keys(MAX_LEVELS).map((g) => `#/play/${g}`), '#/play/stickers', '#/play/coloring/gallery', '#/play/coloring/pic/xichlo',
  ...INSTRUMENTS.map((i) => `#/play/music/${i}`), '#/play/festival/tet/mam', '#/play/festival/trungthu/lanterns'];
for (const r of routes) {
  await dayFor(page, r);
  await page.evaluate((h) => { location.hash = h; }, r);
  await page.waitForTimeout(900);
  const skip = page.locator('.story-skip');
  if (await skip.count()) { await skip.first().dispatchEvent('pointerdown'); await skip.first().dispatchEvent('pointerup'); await page.waitForTimeout(500); }
  const empty = await page.evaluate(() => { const s = document.querySelector('.stage, .home-screen, .world-screen'); return !s || s.getBoundingClientRect().height < 50 || !s.children.length; });
  if (empty) errors.push(`empty screen: ${r}`);
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')).map((i) => i.getAttribute('src')));
  if (broken.length) errors.push(`pictures that do not show on ${r}: ${[...new Set(broken)].slice(0, 5).join(', ')}`);
}

await browser.close();
server?.close();
const problems = [
  ...(controlled ? [] : ['The service worker does not control the page offline.']),
  ...missing.map((m) => `not in the cache: ${m}`),
  ...[...new Set(failed)].map((f) => `failed request: ${f}`),
  ...[...new Set(errors)].map((e) => `error: ${e}`),
];
console.log(problems.length ? problems.join('\n') : `All ${routes.length} screens work offline.`);
process.exit(problems.length ? 1 : 0);
