// Touch check: open every game at every level, and touch the pictures as a child does. A child touches what looks nice, and does not
// know which pictures the game listens to. A picture that does nothing looks broken.
// Usage: node tools/browser/touch.mjs [size] [levels] [route] [part/parts]
//   size   one screen size (default: 412x750)
//   levels a list such as 1,2,3 (default: 1 to 5)
//   route  only the screens whose address has this text, for example numbers
//   part   1/2 does the first half of the screens
//   early  "early" as the fifth word: touch while Sỏi still speaks, and do not wait for the end of the words
// It prints the texts that Sỏi says at the start, and three lists. "nothing" is an error: a touch with no answer at all. "waits" is a
// touch on a control that moved under the finger, but the game did not use the touch, for example in the turn of Sỏi. "small" is a
// touch that no part of the game takes: the picture only moves (js/core/lost.js). That is right for a picture that is only for the
// eyes, and wrong for a thing that the instruction names. With SHOTS, it makes a picture of each screen: green for a touch that the
// game takes, yellow for a small answer, and red for no answer.

import { loadPlaywright, startServer, newContext, dayFor, pool, shot } from './common.mjs';
import { MAX_LEVELS } from '../../js/logic/progress.js';
import { MUSIC_SCREENS } from '../../js/logic/music.js';
import { FESTIVALS } from '../../js/logic/festival.js';
import { PLACES } from '../../js/logic/world.js';

const [size = '412x750', levelsArg = '1,2,3,4,5', only = '', part = '1/1', when = ''] = process.argv.slice(2);
const early = when === 'early';
/** At most so many touches on one screen, and on pictures of one kind. */
const TOUCHES = 14, ONE_KIND = 4;
const EXTRA = ['#/', '#/room', '#/calendar', ...PLACES.map((p) => `#/place/${p}`), '#/play/stickers', '#/play/coloring/pic/fish',
  ...Object.entries(FESTIVALS).flatMap(([f, acts]) => [`#/play/festival/${f}`, ...acts.filter((a) => a !== 'color').map((a) => `#/play/festival/${f}/${a}`)]),
  ...MUSIC_SCREENS.map((i) => `#/play/music/${i}`)];

const { chromium } = await loadPlaywright();
const server = await startServer();
const browser = await chromium.launch();
const levels = levelsArg.split(',').map(Number), [nth, parts] = part.split('/').map(Number);
const jobs = levels.flatMap((level) => [...Object.keys(MAX_LEVELS).filter((g) => MAX_LEVELS[g] >= level).map((g) => `#/play/${g}`), ...(level === 1 ? EXTRA : [])].map((route) => ({ level, route })))
  .filter((j) => (only === '#/' ? j.route === only : j.route.includes(only))).filter((_, i) => i % parts === nth - 1);

/** In the page: remember what changes, so that a change after a touch is different from the movement that is always there. */
function listen() {
  window.touchCheck = { changes: new Set(), sounds: 0, texts: [], lost: 0, press: 0, ring: 0 };
  document.addEventListener('coine:lost', () => { window.touchCheck.lost++; });
  // A control moves under the finger. A part of a game with its own code for touches does not, so there the game must answer.
  document.addEventListener('coine:press', (e) => { if (e.detail?.moves) window.touchCheck.press++; });
  document.addEventListener('coine:ring', () => { window.touchCheck.ring++; });
  for (const C of [window.AudioBufferSourceNode, window.OscillatorNode]) {
    const start = C.prototype.start;
    C.prototype.start = function (...a) { window.touchCheck.sounds++; return start.apply(this, a); };
  }
  const name = (n) => (n.nodeType === 1 ? `${n.tagName}.${[...n.classList].filter((c) => !/^is-/.test(c)).join('.')}${n.id ? `#${n.id}` : ''}` : 'text');
  const seen = (list) => {
    for (const m of list) {
      const t = m.target;
      if (t === document.documentElement || (t.nodeType === 1 && t.closest('.touch-mark, .pad-finger, .tap-ring'))) continue;
      if (m.type === 'attributes') {
        if (m.attributeName === 'class') {
          const a = new Set((m.oldValue || '').split(/\s+/)), b = new Set((t.getAttribute('class') || '').split(/\s+/)), diff = [...a, ...b].filter((c) => a.has(c) !== b.has(c) && c && c !== 'is-pressed');
          if (diff.length) window.touchCheck.changes.add(`${name(t)}|${[...new Set(diff)].join()}`);
        } else window.touchCheck.changes.add(`${name(t)}|${m.attributeName}`);
      } else window.touchCheck.changes.add(`${name(t)}|${m.type}|${[...m.addedNodes].map(name).slice(0, 2)}`);
    }
    const cap = document.querySelector('#caption, .bk-line')?.textContent.trim();
    if (cap && window.touchCheck.texts.at(-1) !== cap) window.touchCheck.texts.push(cap);
  };
  document.addEventListener('DOMContentLoaded', () => { setInterval(() => seen([]), 200); new MutationObserver(seen).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true }); });
}

/** In the page: the pictures that a child sees now: [{ kind, x, y, w, h }]. */
function pictures() {
  const W = innerWidth, H = innerHeight, out = [];
  const shown = (n) => { for (let k = n; k && k.nodeType === 1; k = k.parentElement) { const s = getComputedStyle(k); if (s.visibility === 'hidden' || Number(s.opacity) < 0.35) return false; } return true; };
  const name = (n) => (n ? [...n.classList].filter((c) => !/^(is-|cut|wiggle|pop)/.test(c)).slice(0, 2).join('.') || n.tagName.toLowerCase() : '');
  for (const n of document.querySelectorAll('#app svg, #app img, #app button, #app [role=button], #app canvas')) {
    if (n.parentElement.closest('svg, button, [role=button]') || n.closest('.game-bar, .caption, .burst, .soi-pop, .touch-mark, .pad-finger, .tap-ring')) continue;
    const r = n.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (r.width < 22 || r.height < 18 || x < 0 || y < 0 || x > W || y > H || r.width * r.height > 0.5 * W * H || !shown(n)) continue;
    if (n.closest('.paper-scene, .scene, .bg, .landscape')) continue;
    out.push({ kind: `${name(n)} in ${name(n.parentElement)}`, x, y, w: r.width, h: r.height });
  }
  return out;
}

async function one(page, { level, route }) {
  await dayFor(page, route);
  await page.evaluate((r) => { window.touchCheck.texts = []; location.hash = '#/list'; location.hash = r; }, route);
  await page.waitForTimeout(900);
  for (let k = 0; k < 2; k++) {
    const skip = page.locator('.story-skip');
    if (await skip.count()) { await skip.first().dispatchEvent('pointerdown'); await skip.first().dispatchEvent('pointerup'); await page.waitForTimeout(500); }
  }
  // A move game with no camera: the child plays it with touch.
  const byTouch = page.locator('.body-touch');
  if (await byTouch.waitFor({ timeout: route.startsWith('#/play/') && !(await page.locator('.stage > *').count()) ? 2500 : 300 }).then(() => true, () => false)) { await byTouch.first().click({ force: true }); await page.waitForTimeout(1200); }
  // Sỏi speaks first. With no voice on this computer, each text shows as a caption for some time.
  await page.waitForTimeout(early ? 300 : 900);
  if (!early) await page.waitForFunction(() => !document.documentElement.hasAttribute('data-speaking'), null, { timeout: 16000 }).catch(() => {});
  await page.waitForTimeout(early ? 0 : 700);
  const texts = () => page.evaluate(() => window.touchCheck.texts.slice());
  const start = await texts(), tried = new Map(), marks = [], done = [];
  for (let i = 0; i < TOUCHES; i++) {
    const star = page.locator('.star-layer, .answer-yes');
    if (await star.count()) { await star.first().click({ force: true, timeout: 800 }).catch(() => {}); await page.waitForTimeout(700); }
    const all = await page.evaluate(pictures), kinds = Map.groupBy(all, (q) => q.kind);
    // The next picture: a kind with the fewest touches, and in this kind the picture that is the farthest from the others.
    const open = [...kinds].filter(([k, list]) => (tried.get(k)?.length || 0) < Math.min(ONE_KIND, list.length)).sort((a, b) => (tried.get(a[0])?.length || 0) - (tried.get(b[0])?.length || 0))[0];
    if (!open) break;
    const [kind, list] = open, old = tried.get(kind) || [], far = (q) => Math.min(1e4, ...old.map((o) => Math.hypot(o.x - q.x, o.y - q.y)));
    const q = [...list].sort((a, b) => far(b) - far(a))[0];
    tried.set(kind, [...old, q]);
    let ok = false, small = false, waits = false;
    for (let k = 0; k < 2 && !ok; k++) {
      await page.evaluate(() => { window.touchCheck.changes.clear(); });
      await page.waitForTimeout(k ? 900 : 260);
      const before = await page.evaluate(() => { const c = window.touchCheck, base = [...c.changes]; c.changes.clear(); c.sounds = 0; c.lost = 0; c.press = 0; c.ring = 0; return base; });
      await page.touchscreen.tap(q.x, q.y);
      // A sign of the village opens its game after a short movement.
      await page.waitForTimeout(route.startsWith('#/play/') ? 330 : 1100);
      const after = await page.evaluate(() => ({ list: [...window.touchCheck.changes], sounds: window.touchCheck.sounds, lost: window.touchCheck.lost, press: window.touchCheck.press, ring: window.touchCheck.ring, hash: location.hash }));
      ok = after.sounds > 0 || after.ring > 0 || after.hash !== route || after.list.some((c) => !before.includes(c));
      small = after.lost > 0;
      waits = !ok && after.press > 0;
      if (after.hash !== route) { await page.evaluate((r) => { location.hash = r; }, route); await page.waitForTimeout(1500); }
    }
    marks.push({ ...q, ok, small, waits });
    if (ok && (await page.locator('.burst').count())) await page.waitForTimeout(1900);
    else done.push(kind);
  }
  await page.evaluate((list) => {
    for (const m of list) { const d = document.createElement('div'); d.className = 'touch-mark'; d.style.cssText = `position:fixed;z-index:9999;pointer-events:none;box-sizing:border-box;left:${m.x - 13}px;top:${m.y - 13}px;width:26px;height:26px;border-radius:50%;border:4px solid ${m.small || m.waits ? '#ec0' : m.ok ? '#0b3' : '#e11'};background:${m.small || m.waits ? '#ec04' : m.ok ? '#0b34' : '#e116'}`; document.body.append(d); }
  }, marks);
  await shot(page, `touch-${level}-${route.replace(/^#\/(play\/)?/, '') || 'map'}`);
  await page.evaluate(() => document.querySelectorAll('.touch-mark').forEach((d) => d.remove()));
  const kinds = [...Map.groupBy(marks, (m) => m.kind)], count = (test) => kinds.map(([kind, l]) => ({ kind, n: l.filter(test).length, of: l.length })).filter((d) => d.n);
  return { level, route, start, touches: marks.length, dead: count((m) => !m.ok && !m.waits), waits: count((m) => m.waits), small: count((m) => m.ok && m.small) };
}

const results = await pool(Array.from({ length: Math.min(4, jobs.length) }, (_, i) => i), 4, async (lane) => {
  const out = [], mine = jobs.filter((_, i) => i % 4 === lane);
  for (const level of new Set(mine.map((j) => j.level))) {
    const ctx = await newContext(browser, size);
    await ctx.addInitScript(listen);
    await ctx.addInitScript(([L, max]) => {
      if (sessionStorage.getItem('check')) return;
      sessionStorage.setItem('check', '1');
      localStorage.setItem('coine.progress', JSON.stringify({ games: Object.fromEntries(Object.entries(max).map(([g, m]) => [g, { level: Math.min(L, m) }])) }));
      localStorage.setItem('coine.settings', JSON.stringify({ lang: 'vi', rest: 0, allOpen: true, speaker: 'device' }));
    }, [level, MAX_LEVELS]);
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // Some signs of the village go to other pages of the owner. The check stays in the app.
    await page.route('**/*', (r) => (r.request().isNavigationRequest() && new URL(r.request().url()).pathname !== '/' ? r.fulfill({ status: 204 }) : r.fallback()));
    await page.goto(server.url);
    await page.locator('.play-btn').click({ force: true });
    await page.waitForTimeout(600);
    for (const job of mine.filter((j) => j.level === level)) {
      const r = await one(page, job).catch((e) => ({ ...job, start: [], touches: 0, dead: [], waits: [], small: [], error: e.message.split('\n')[0] }));
      const list = (name, l) => (l.length ? `, ${name}: ${l.map((d) => `${d.kind} (${d.n} of ${d.of})`).join('; ')}` : '');
      console.log(`${job.route} L${job.level}: ${r.touches} touches${list('nothing', r.dead)}${list('waits', r.waits)}${list('small', r.small)}${r.error ? ` ERROR ${r.error}` : ''}${errors.length ? ` ERRORS ${errors.splice(0).join(' | ')}` : ''}\n    says: ${r.start.join(' / ')}`);
      out.push(r);
    }
    await ctx.close();
  }
  return out;
});
const all = results.flat();
console.log(`\n${all.length} screens, ${all.reduce((a, r) => a + r.touches, 0)} touches, ${all.filter((r) => r.dead.length).length} screens with a picture that does nothing.`);
await browser.close();
server.close();
if (all.some((r) => r.dead.length)) process.exitCode = 1;
