// Shared parts of the browser checks: a small static server, Playwright, and the screen sizes.
// The checks need Playwright. They are not part of the site, and the site has no dependencies.
// Install it one time: npm install --no-save playwright && npx playwright install chromium

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// Small phones, large phones, and tablets, in portrait and in landscape.
export const ALL_SIZES = ['360x640', '412x750', '375x667', '390x844', '768x1024', '820x1180', '1024x768', '1180x820', '640x360', '740x360', '844x390'];
export const PLAY_SIZES = ['412x750', '740x360', '820x1180'];

const TAILWIND_URL = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.3/dist/index.global.js';
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4',
  '.wasm': 'application/wasm', '.jpg': 'image/jpeg', '.webp': 'image/webp',
};

/** Load Playwright, or stop with the steps to install it. */
export async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    console.error('These checks need Playwright. Install it one time:\n  npm install --no-save playwright\n  npx playwright install chromium');
    process.exit(2);
  }
}

/** Serve the site from the repository on a free port. */
export function startServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let file = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ url: `http://localhost:${server.address().port}/`, close: () => server.close() }));
  });
}

/** Wait until the app does not speak and shows no caption. Many games do not take a tap during a sentence. */
export async function quiet(page, timeout = 20000) {
  await page.waitForTimeout(150);
  await page.waitForFunction(() => !document.querySelector('.caption.is-open, [data-speaking]'), null, { timeout }).catch(() => {});
}

/**
 * A browser context like a phone or a tablet.
 * When the network cannot reach the CDN, set TAILWIND_FILE to a local copy of the Tailwind script.
 * Some games are open only in their season (js/logic/season.js). So the app always starts on the same day, WINTER_DAY, and its
 * clock goes on from there. `day` gives a different day.
 */
export const WINTER_DAY = '2026-12-10';
export async function newContext(browser, size, { day = WINTER_DAY, ...options } = {}) {
  const [width, height] = size.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: width < 900, deviceScaleFactor: 1, ...options });
  await ctx.addInitScript((start) => {
    const Real = Date, begin = Real.now();
    globalThis.Date = class extends Real {
      constructor(...args) { if (args.length) super(...args); else super(Date.now()); }
      static now() { return new Real(start).getTime() + Real.now() - begin; }
    };
  }, `${day}T09:00:00`);
  if (process.env.TAILWIND_FILE) {
    const body = fs.readFileSync(process.env.TAILWIND_FILE);
    await ctx.route(TAILWIND_URL, (r) => (ctx.offline ? r.abort('internetdisconnected') : r.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body })));
  }
  return ctx;
}

/** A day when a game of a season is open, for the games that are closed on WINTER_DAY. */
const GAME_DAYS = { tet: '2027-01-22', tao: '2027-01-30', hoa: '2027-01-23', giaothua: '2027-02-05', lan: '2027-02-06' };
/** Go with the calendar of the app (js/core/clock.js) to a day when the game of this screen is open. */
export const dayFor = (page, route) => page.evaluate((day) => import('./js/core/clock.js').then((m) => m.travelTo(day)), GAME_DAYS[route.match(/^#\/play\/(\w+)/)?.[1]] || WINTER_DAY);

/** Run the tasks with at most `limit` of them at the same time. */
export async function pool(items, limit, fn) {
  const out = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }));
  return out;
}

/** Save a picture of the screen when SHOTS names a folder. */
export async function shot(page, name) {
  if (!process.env.SHOTS) return;
  fs.mkdirSync(process.env.SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(process.env.SHOTS, `${name.replace(/[^\w.-]+/g, '_')}.png`) });
}
