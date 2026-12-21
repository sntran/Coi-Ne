// Move games test: test poses take the place of the camera (the browser of the test has no camera).
// The poses come from the body tracker on photos of real people (tests/data/poses.json). The test
// moves the hands of these poses onto the body parts and onto the bubbles.
// Usage: node tools/browser/body.mjs [sizes] [checks]
//   sizes a list such as 412x750,740x360 (default: PLAY_SIZES in common.mjs)
//   checks a list of check names (default: all), for example setup,parts,bubbles
// The tool ends with exit code 1 when a check fails.

import fs from 'node:fs';
import path from 'node:path';
import { loadPlaywright, startServer, newContext, pool, shot, ROOT, PLAY_SIZES } from './common.mjs';
import { toPoints, partSpots, bodySize, coverBox, P } from '../../js/logic/body.js';

// The test data keeps each point as [x, y, visibility]. The tracker gives {x, y, visibility}.
const asLook = (d) => ({ w: d.w, h: d.h, poses: d.poses.map((p) => p.map(([x, y, v]) => ({ x, y, visibility: v }))) });
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/data/poses.json'), 'utf8'));
const POSES = { one: asLook(DATA.one), two: asLook(DATA.two) };
const VI = JSON.parse(fs.readFileSync(path.join(ROOT, 'lang/vi.json'), 'utf8'));
const [sizesArg, checksArg] = process.argv.slice(2);
const sizes = sizesArg ? sizesArg.split(',') : PLAY_SIZES;

const { chromium } = await loadPlaywright();
const server = await startServer();
const browser = await chromium.launch();

const HANDS = { left: [P.leftWrist, P.leftPinky, P.leftIndex], right: [P.rightWrist, P.rightPinky, P.rightIndex] };

/** A copy of the look, with the hands of player i at the given places (camera pixels). */
function moveHands(look, i, places) {
  const poses = look.poses.map((p) => p.map((pt) => ({ ...pt })));
  for (const [side, at] of Object.entries(places)) {
    if (!at) continue;
    for (const k of HANDS[side]) poses[i][k] = { x: at.x / look.w, y: at.y / look.h, visibility: 0.99 };
  }
  return { ...look, poses };
}

/** The look with both hands of player i on the part. */
function onPart(look, i, part) {
  const pose = toPoints(look.poses[i], look.w, look.h);
  if (part === 'up') {
    const size = bodySize(pose);
    const nose = pose[P.nose];
    return moveHands(look, i, { left: { x: nose.x - size * 0.4, y: nose.y - size * 1.2 }, right: { x: nose.x + size * 0.4, y: nose.y - size * 1.2 } });
  }
  const spots = partSpots(pose)[part];
  if (!spots) throw new Error(`the pose has no place for ${part}`);
  return moveHands(look, i, { left: spots[0], right: spots[1] || spots[0] });
}

/** A page of a move game. camera: 'fake' (test poses), 'none' (no camera), or 'denied'. */
async function bodyPage(size, { game, level = 1, step = 1, camera = 'fake' }) {
  const ctx = await newContext(browser, size);
  await ctx.addInitScript(([g, L, S, cam]) => {
    if (!sessionStorage.getItem('set')) {
      sessionStorage.setItem('set', '1');
      localStorage.setItem('coine.progress', JSON.stringify({ games: { [g]: { level: L, step: S, up: 0 } } }));
      localStorage.setItem('coine.settings', JSON.stringify({ lang: 'vi', rest: 0 }));
    }
    if (cam === 'fake') {
      window.__look = { w: 640, h: 480, poses: [] };
      globalThis.__coineFakeBody = { look: () => window.__look };
    } else {
      const name = cam === 'denied' ? 'NotAllowedError' : 'NotFoundError';
      Object.defineProperty(MediaDevices.prototype, 'getUserMedia', {
        configurable: true,
        value: () => Promise.reject(new DOMException('test', name)),
      });
    }
  }, [game, level, step, camera]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(server.url);
  await page.locator('.play-btn').click({ force: true });
  await page.waitForTimeout(300);
  await page.evaluate((g) => { location.hash = `#/play/${g}`; }, game);
  await page.waitForSelector('.body-stage');
  return { ctx, page, errors };
}

const setLook = (page, look) => page.evaluate((l) => { window.__look = l; }, look);
const score = (page, g) => page.evaluate((g) => {
  const x = (JSON.parse(localStorage.getItem('coine.progress') || '{}').games || {})[g] || {};
  return (x.streak || 0) + (x.stars || 0) * 100 + (x.level || 0) * 10000 + (x.step || 0) * 1000;
}, g);
const message = (page) => page.locator('.body-message').textContent();
const until = (page, fn, arg, timeout = 8000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }).then(() => true, () => false);

/** Wait for the end of the setup. */
async function pastSetup(page) {
  return until(page, () => !document.querySelector('.body-stage').classList.contains('is-setup'), null, 12000);
}

/** The parts of the round now, from the cards. */
async function roundParts(page) {
  await until(page, () => document.querySelectorAll('.bp-cards .bp-card').length > 0);
  return page.$$eval('.bp-cards .bp-card', (cards) => cards.map((c) => c.dataset.part));
}

/** Play one round of the body game: each player in `who` touches the parts in order. */
async function playPartsRound(page, look, who) {
  const parts = await roundParts(page);
  const first = await page.$('.bp-cards .bp-card');
  const before = await score(page, 'body');
  for (let k = 0; k < parts.length; k++) {
    let next = look;
    for (const i of who) next = onPart(next, i, parts[k]);
    await setLook(page, next);
    const done = await until(page, (k) => document.querySelectorAll('.bp-cards .bp-card')[k]?.classList.contains('is-done') || !document.querySelector('.bp-cards .bp-card')?.isConnected, k, 15000);
    if (!done) return { ok: false, parts, info: `part ${parts[k]} is not done` };
    await setLook(page, look);
    await page.waitForTimeout(350);
  }
  const ended = await until(page, (b) => {
    const x = (JSON.parse(localStorage.getItem('coine.progress') || '{}').games || {}).body || {};
    return (x.streak || 0) + (x.stars || 0) * 100 + (x.level || 0) * 10000 + (x.step || 0) * 1000 !== b;
  }, before, 15000);
  if (ended && first) await page.waitForFunction((n) => !n.isConnected, first, { timeout: 15000 }).catch(() => {});
  return { ok: ended, parts, info: ended ? '' : 'the round does not end' };
}

/** The place of a bubble in the camera picture, for a hand. */
async function bubbleInCamera(page, node, look) {
  const at = await page.evaluate((n) => {
    const s = document.querySelector('.body-stage').getBoundingClientRect();
    const b = n.getBoundingClientRect();
    return b.width ? { x: b.left + b.width / 2 - s.left, y: b.top + b.height / 2 - s.top, W: s.width, H: s.height } : null;
  }, node);
  if (!at) return null;
  const box = coverBox(look.w, look.h, at.W, at.H);
  return { x: look.w - (at.x - box.ox) / box.s, y: (at.y - box.oy) / box.s };
}

const jarCount = (page) => page.locator('.jar-slot.is-full').count();

/** Catch bubbles with a hand of player i until the jar has `want` bubbles, or the time ends. */
async function catchBubbles(page, look, i, want, pick = () => true, ms = 30000) {
  const end = Date.now() + ms;
  let caught = 0;
  while (Date.now() < end) {
    caught = await jarCount(page);
    if (caught >= want) return caught;
    const nodes = await page.$$('.bubble:not(.is-pop)');
    let target = null;
    for (const n of nodes) {
      const value = await n.getAttribute('data-value');
      if (pick(value)) { target = n; break; }
    }
    if (!target) { await page.waitForTimeout(200); continue; }
    for (let k = 0; k < 6; k++) {
      const at = await bubbleInCamera(page, target, look).catch(() => null);
      if (!at) break;
      await setLook(page, moveHands(look, i, { right: at }));
      await page.waitForTimeout(90);
    }
    await setLook(page, look);
    await page.waitForTimeout(150);
  }
  return caught;
}

/** The value of the color that the caption asks for, from the Vietnamese texts. */
function askedColor(text) {
  return Object.keys(VI).filter((k) => k.startsWith('color.')).map((k) => k.slice(6)).find((c) => text.includes(VI[`color.${c}`]));
}

const CHECKS = {
  // The guide asks the child to stand in front of the camera, then the game starts. Hands get rings.
  async setup(size) {
    const { ctx, page, errors } = await bodyPage(size, { game: 'body' });
    await page.waitForTimeout(500);
    const find = await message(page);
    await shot(page, `body-setup-${size}`);
    await setLook(page, POSES.one);
    const started = await pastSetup(page);
    await page.waitForTimeout(400);
    const rings = await page.locator('.body-hand:not(.is-hidden)').count();
    const tags = await page.locator('.body-tag:not(.is-hidden)').count();
    const guide = await page.locator('.body-guide').isVisible();
    await shot(page, `body-game-${size}`);
    // Nobody in the picture: the game waits, and the guide asks where the child is.
    await setLook(page, { ...POSES.one, poses: [] });
    const waits = await until(page, () => document.querySelector('.body-stage').classList.contains('is-waiting'), null, 6000);
    const where = await message(page);
    await setLook(page, POSES.one);
    const back = await until(page, () => !document.querySelector('.body-stage').classList.contains('is-waiting'), null, 4000);
    await ctx.close();
    const ok = find === VI['body.setup.find'] && started && rings === 2 && tags === 1 && !guide && waits && where === VI['body.setup.where'] && back && !errors.length;
    return { ok, info: `find=${find === VI['body.setup.find']} started=${started} rings=${rings} tags=${tags} guide=${guide} waits=${waits} back=${back} ${errors.join(' | ')}` };
  },

  // The guide tells a child that is too near to step back, and one that is too far to come closer.
  async framing(size) {
    const { ctx, page, errors } = await bodyPage(size, { game: 'body' });
    const zoom = (k, cy) => ({ ...POSES.one, poses: POSES.one.poses.map((p) => p.map(({ x, y, visibility }) => ({ x: 0.5 + (x - 0.5) * k, y: cy + (y - cy) * k, visibility }))) });
    const near = zoom(4, 0.4);
    await setLook(page, near);
    const backSaid = await until(page, (t) => document.querySelector('.body-message').textContent === t, VI['body.setup.back'], 6000);
    const far = zoom(0.25, 0.5);
    await setLook(page, far);
    const closerSaid = await until(page, (t) => document.querySelector('.body-message').textContent === t, VI['body.setup.closer'], 12000);
    const still = await page.locator('.body-stage.is-setup').count();
    await ctx.close();
    return { ok: backSaid && closerSaid && still === 1 && !errors.length, info: `back=${backSaid} closer=${closerSaid} setup=${still} ${errors.join(' | ')}` };
  },

  // One child touches the parts: each round ends, and the progress goes up.
  async parts(size) {
    const out = [];
    for (const [level, step] of [[1, 1], [2, 2], [3, 2], [4, 1]]) {
      const { ctx, page, errors } = await bodyPage(size, { game: 'body', level, step });
      await setLook(page, POSES.one);
      const started = await pastSetup(page);
      const rounds = [];
      for (let r = 0; r < 2 && started; r++) rounds.push(await playPartsRound(page, POSES.one, [0]));
      if (level === 3) await shot(page, `body-cards-${size}`);
      await ctx.close();
      out.push({ ok: started && rounds.every((r) => r.ok) && !errors.length, info: `L${level}.${step} ${rounds.map((r) => r.parts.join('+') + (r.ok ? '' : ` (${r.info})`)).join(', ')} ${errors.join(' | ')}` });
    }
    return { ok: out.every((o) => o.ok), info: out.map((o) => o.info).join('; ') };
  },

  // Two children: the round waits for the second child, then ends.
  async together(size) {
    const { ctx, page, errors } = await bodyPage(size, { game: 'body', level: 1, step: 1 });
    await setLook(page, POSES.two);
    const started = await pastSetup(page);
    const rings = await page.locator('.body-hand:not(.is-hidden)').count();
    const tags = await page.locator('.body-tag:not(.is-hidden)').count();
    await shot(page, `body-two-${size}`);
    const parts = await roundParts(page);
    const before = await score(page, 'body');
    // Only the first child does the parts.
    let look = POSES.two;
    for (const part of parts) {
      await setLook(page, onPart(POSES.two, 0, part));
      await page.waitForTimeout(900);
      await setLook(page, look);
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(2000);
    const waited = (await score(page, 'body')) === before;
    // Now the second child does them.
    const second = await playPartsRound(page, POSES.two, [1]);
    await ctx.close();
    return {
      ok: started && rings === 4 && tags === 2 && waited && second.ok && !errors.length,
      info: `started=${started} rings=${rings} tags=${tags} waited=${waited} second=${second.ok} ${second.info} ${errors.join(' | ')}`,
    };
  },

  // One child catches bubbles with a hand. At level 2, only the bubbles of the color in the caption.
  async bubbles(size) {
    const out = [];
    for (const [level, step] of [[1, 1], [2, 1], [3, 1]]) {
      const { ctx, page, errors } = await bodyPage(size, { game: 'bubbles', level, step });
      await setLook(page, POSES.one);
      const started = await pastSetup(page);
      await until(page, () => document.querySelectorAll('.bubble').length > 0);
      await page.waitForTimeout(level === 1 ? 300 : 2500);
      await shot(page, `bubbles-L${level}-${size}`);
      const slots = await page.locator('.jar-slot').count();
      let pick = () => true;
      if (level === 2) {
        const caption = await page.evaluate(() => document.getElementById('caption')?.textContent || '');
        const color = askedColor(caption);
        pick = color ? (v) => v === color : () => true;
      }
      if (level === 3) {
        // The bubbles with the asked number: the jar has no numbers here, so try each value.
        pick = () => true;
      }
      const before = await score(page, 'bubbles');
      const caught = await catchBubbles(page, POSES.one, 0, level === 3 ? 1 : Math.min(3, slots), pick, 40000);
      await page.waitForTimeout(300);
      const progress = (await score(page, 'bubbles')) !== before || caught > 0;
      await ctx.close();
      out.push({ ok: started && slots > 0 && caught > 0 && progress && !errors.length, info: `L${level} slots=${slots} caught=${caught} ${errors.join(' | ')}` });
    }
    return { ok: out.every((o) => o.ok), info: out.map((o) => o.info).join('; ') };
  },

  // Two children catch bubbles together: the second child fills the same jar.
  async share(size) {
    const { ctx, page, errors } = await bodyPage(size, { game: 'bubbles', level: 1, step: 1 });
    await setLook(page, POSES.two);
    const started = await pastSetup(page);
    await until(page, () => document.querySelectorAll('.bubble').length > 0);
    const caught = await catchBubbles(page, POSES.two, 1, 2);
    await shot(page, `bubbles-two-${size}`);
    await ctx.close();
    return { ok: started && caught >= 2 && !errors.length, info: `started=${started} caught=${caught} ${errors.join(' | ')}` };
  },

  // With no camera, the child plays with touch.
  async touch(size) {
    const out = [];
    for (const camera of ['none', 'denied']) {
      const { ctx, page, errors } = await bodyPage(size, { game: 'body', camera });
      const err = await until(page, () => document.querySelector('.body-stage').classList.contains('is-error'), null, 6000);
      const text = await message(page);
      const buttons = await page.locator('.body-buttons .icon-btn').count();
      await shot(page, `body-${camera}-${size}`);
      const touch = page.locator('.body-touch');
      const bb = await touch.boundingBox();
      await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
      await until(page, () => document.querySelector('.bp-big .bp-hit'));
      await page.waitForTimeout(2500);
      const before = await score(page, 'body');
      let taps = 0;
      for (let k = 0; k < 6; k++) {
        const part = await page.$eval('.bp-big .bp-card', (c) => c.dataset.part).catch(() => null);
        if (!part) break;
        const hit = page.locator(`.bp-big .bp-hit[data-part="${part}"]`).first();
        const r = await hit.boundingBox();
        await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
        taps++;
        if ((await score(page, 'body')) !== before) break;
        await page.waitForTimeout(400);
        if (await until(page, (b) => {
          const x = (JSON.parse(localStorage.getItem('coine.progress') || '{}').games || {}).body || {};
          return (x.streak || 0) + (x.stars || 0) * 100 + (x.level || 0) * 10000 + (x.step || 0) * 1000 !== b;
        }, before, 600)) break;
      }
      const after = await score(page, 'body');
      await shot(page, `body-touch-${camera}-${size}`);
      await ctx.close();
      const wantText = VI[`body.err.${camera}`];
      const wantButtons = camera === 'none' ? 1 : 2;
      out.push({ ok: err && text === wantText && buttons === wantButtons && after !== before && !errors.length, info: `${camera}: err=${err} text=${text === wantText} buttons=${buttons} taps=${taps} up=${after !== before} ${errors.join(' | ')}` });
    }
    // Catch the bubbles with touch.
    const { ctx, page, errors } = await bodyPage(size, { game: 'bubbles', camera: 'none' });
    await until(page, () => document.querySelector('.body-touch'));
    const touch = await page.locator('.body-touch').boundingBox();
    await page.touchscreen.tap(touch.x + touch.width / 2, touch.y + touch.height / 2);
    await until(page, () => document.querySelectorAll('.bubble').length > 0);
    let caught = 0;
    for (let k = 0; k < 20 && caught < 3; k++) {
      const n = page.locator('.bubble:not(.is-pop)').first();
      const r = await n.boundingBox().catch(() => null);
      if (r) await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
      await page.waitForTimeout(300);
      caught = await jarCount(page);
    }
    await ctx.close();
    out.push({ ok: caught >= 3 && !errors.length, info: `bubbles by touch: caught=${caught} ${errors.join(' | ')}` });
    return { ok: out.every((o) => o.ok), info: out.map((o) => o.info).join('; ') };
  },
};

const names = checksArg ? checksArg.split(',') : Object.keys(CHECKS);
const jobs = sizes.flatMap((size) => names.map((name) => ({ size, name })));
const results = await pool(jobs, 3, async ({ size, name }) => {
  const t0 = Date.now();
  try {
    const r = await CHECKS[name](size);
    return { size, name, ...r, s: ((Date.now() - t0) / 1000).toFixed(1) };
  } catch (e) {
    return { size, name, ok: false, info: e.message.split('\n')[0], s: ((Date.now() - t0) / 1000).toFixed(1) };
  }
});
let bad = 0;
for (const r of results) {
  if (!r.ok) bad++;
  console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.size} ${r.name} (${r.s} s) ${r.info}`);
}
console.log(`${results.length - bad}/${results.length} checks OK`);
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
