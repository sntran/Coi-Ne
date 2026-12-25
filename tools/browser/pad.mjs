// Game controller test: a test controller takes the place of a real one (the browser of the test has none).
// Usage: node tools/browser/pad.mjs [sizes] [parts] [name]
//   sizes a list such as 412x750,740x360 (default: PLAY_SIZES in common.mjs)
//   parts reach, play, or both (default: both)
//   name  only the screens and the plays with this text in the name (default: all)
// reach: on each screen, the D-pad can go from the first control to each control.
// play: the controller starts the app, opens a game, plays some games, holds the settings button,
//   drags, and uses B (back) and Y (say again). The tool ends with exit code 1 when a check fails.

import fs from 'node:fs';
import { loadPlaywright, startServer, newContext, dayFor, pool, quiet, PLAY_SIZES, shot } from './common.mjs';
import { newSnow, put } from '../../js/logic/snow.js';
import { ORDER, SPOTS, newTree, pull } from '../../js/logic/tet.js';
import { MAX_LEVELS } from '../../js/logic/progress.js';
import { MUSIC_SCREENS } from '../../js/logic/music.js';
import { FESTIVALS } from '../../js/logic/festival.js';

const [sizesArg, partsArg = 'reach,play', only = ''] = process.argv.slice(2);
const sizes = sizesArg ? sizesArg.split(',') : PLAY_SIZES;
const parts = partsArg.split(',');

const ROUTES = [
  '#/', '#/list', '#/room', '#/calendar', '#/place/home', '#/place/garden', '#/place/bridge', '#/place/dinh', '#/place/library', ...Object.keys(MAX_LEVELS).map((g) => `#/play/${g}`), '#/play/stickers',
  '#/play/coloring/gallery', '#/play/coloring/pic/fish',
  ...Object.entries(FESTIVALS).flatMap(([f, acts]) => [`#/play/festival/${f}`, ...acts.filter((a) => a !== 'color').map((a) => `#/play/festival/${f}/${a}`)]),
  ...MUSIC_SCREENS.map((i) => `#/play/music/${i}`),
].filter((r) => r.includes(only));

const { chromium } = await loadPlaywright();
const server = await startServer();
const browser = await chromium.launch();

/** A page with a test controller. window.__pad holds its buttons and sticks. */
async function padPage(size, progress = {}, data = {}) {
  const ctx = await newContext(browser, size);
  await ctx.addInitScript(([games, more]) => {
    if (!sessionStorage.getItem('set')) {
      sessionStorage.setItem('set', '1');
      localStorage.setItem('coine.progress', JSON.stringify({ games }));
      localStorage.setItem('coine.settings', JSON.stringify({ lang: 'vi', rest: 0 }));
      for (const [k, v] of Object.entries(more)) localStorage.setItem(`coine.${k}`, JSON.stringify(v));
    }
    window.__pad = { buttons: Array(17).fill(false), axes: [0, 0, 0, 0] };
    // Keep each element that listens for a touch, to find the ones that the D-pad cannot reach.
    window.__listen = new Set();
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function listen(type, ...rest) {
      if (this instanceof Element && /^(pointerdown|click|touchstart|mousedown)$/.test(type)) window.__listen.add(this);
      return add.call(this, type, ...rest);
    };
    const make = () => ({
      id: 'Test pad', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(),
      buttons: window.__pad.buttons.map((p) => ({ pressed: p, touched: p, value: p ? 1 : 0 })),
      axes: window.__pad.axes.slice(),
    });
    Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value: () => { window.__reads = (window.__reads || 0) + 1; return [make(), null, null, null]; } });
  }, [progress, data]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(server.url);
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}

const A = 0;
const B = 1;
const Y = 3;
const DIR = { up: 12, down: 13, left: 14, right: 15 };

function controls(page) {
  const wait = (ms) => page.waitForTimeout(ms);
  const set = (i, v) => page.evaluate(([i, v]) => { window.__pad.buttons[i] = v; }, [i, v]);
  const axis = (i, v) => page.evaluate(([i, v]) => { window.__pad.axes[i] = v; }, [i, v]);
  // On a slow computer, a short press can come and go between two frames. So wait until the app reads the controller.
  const read = async () => {
    const n = await page.evaluate(() => window.__reads || 0);
    await page.waitForFunction((k) => (window.__reads || 0) >= k + 2, n, { timeout: 10000 }).catch(() => {});
  };
  const press = async (i, ms = 90) => { await set(i, true); await wait(ms); await read(); await set(i, false); await wait(140); await read(); };
  const finger = () => page.evaluate(() => {
    const f = document.querySelector('.pad-finger');
    const m = f && /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(f.style.transform);
    return m ? { x: Number(m[1]), y: Number(m[2]) } : null;
  });
  /**
   * The next D-pad button on the shortest way to an element, with the rules of the site.
   * @returns {Promise<string>} a direction, 'on' (the ring is on the element), or '' (no way)
   */
  const way = (selector, nth) => page.evaluate(async ([sel, n]) => {
    const el = document.querySelectorAll(sel)[n];
    if (!el) return '';
    const isIt = (t) => t === el || el.contains(t);
    const ring = document.querySelector('.pad-hover');
    if (ring && isIt(ring)) return 'on';
    const pad = await import(new URL('js/core/gamepad.js', location.href).href);
    const logic = await import(new URL('js/logic/pad.js', location.href).href);
    const f = document.querySelector('.pad-finger');
    const m = f && /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(f.style.transform);
    if (!m) return 'down'; // The first press shows the finger.
    const list = pad.targets();
    const rects = pad.targetRects(list);
    const seen = new Set([list.indexOf(ring)]);
    const queue = [{ at: { x: Number(m[1]), y: Number(m[2]) }, i: list.indexOf(ring), first: '' }];
    for (const { at, i, first } of queue) {
      for (const dir of ['up', 'down', 'left', 'right']) {
        const next = logic.pickTarget(at, dir, rects, i);
        if (next < 0 || seen.has(next)) continue;
        if (isIt(list[next])) return first || dir;
        seen.add(next);
        queue.push({ at: pad.aimAt(list[next]), i: next, first: first || dir });
      }
    }
    return '';
  }, [selector, nth]);
  /** Move the finger with the D-pad until the ring is on the element. */
  const goTo = async (selector, nth = 0) => {
    let none = 0;
    for (let k = 0; k < 40; k++) {
      const dir = await way(selector, nth);
      if (dir === 'on') return true;
      if (!dir) {
        // The screen can still change. Look again some times.
        if (++none > 6) return false;
        await wait(300);
        continue;
      }
      await press(DIR[dir]);
      await wait(60);
    }
    return false;
  };
  return { wait, set, axis, press, finger, way, goTo };
}

// Reach: each control can get the finger --------------------------------------------------------

async function reach(size) {
  const found = [];
  const { ctx, page, errors } = await padPage(size);
  await page.locator('.play-btn').click({ force: true });
  await page.waitForTimeout(500);
  for (const route of ROUTES) {
    await page.evaluate((r) => { location.hash = '#/list'; location.hash = r; }, route);
    await page.waitForTimeout(900);
    for (let k = 0; k < 2; k++) {
      const skip = page.locator('.story-skip');
      if (await skip.count()) { await skip.first().dispatchEvent('pointerdown'); await skip.first().dispatchEvent('pointerup'); await page.waitForTimeout(500); }
    }
    await page.waitForTimeout(700);
    const r = await page.evaluate(async () => {
      const pad = await import(new URL('js/core/gamepad.js', location.href).href);
      const logic = await import(new URL('js/logic/pad.js', location.href).href);
      const list = pad.targets();
      const rects = pad.targetRects(list);
      if (!list.length) return { count: 0, missed: [] };
      const start = logic.nearestTarget({ x: innerWidth / 2, y: innerHeight / 2 }, rects);
      const seen = new Set([start]);
      const queue = [start];
      while (queue.length) {
        const i = queue.shift();
        const c = pad.aimAt(list[i]);
        for (const dir of ['up', 'down', 'left', 'right']) {
          const j = logic.pickTarget(c, dir, rects, i);
          if (j >= 0 && !seen.has(j)) { seen.add(j); queue.push(j); }
        }
      }
      const name = (n) => `${n.tagName.toLowerCase()}.${String(n.className?.baseVal ?? n.className).split(' ').filter((c) => c && c !== 'pad-hover').slice(0, 2).join('.')}`;
      // An element that listens for a touch, with no target in it or around it. The stage listens for lost touches, and an extra
      // place for a finger (alsoTap) does the same as a control near it, so the D-pad does not need them.
      const layers = [...document.querySelectorAll('.overlay.is-open')];
      const root = layers[layers.length - 1] || document.body;
      const alone = [...window.__listen].filter((n) => {
        if (!n.isConnected || !root.contains(n) || n === document.body || n.matches('.stage, [data-own="tap"]')) return false;
        const b = n.getBoundingClientRect();
        if (b.width < 8 || b.height < 8) return false;
        const cx = b.left + b.width / 2;
        const cy = b.top + b.height / 2;
        if (cx < 0 || cy < 0 || cx >= innerWidth || cy >= innerHeight) return false;
        const hit = document.elementFromPoint(cx, cy);
        if (!hit || !(n === hit || n.contains(hit))) return false;
        return !list.some((t) => t === n || t.contains(n) || n.contains(t));
      });
      return { count: list.length, missed: list.filter((_, i) => !seen.has(i)).map(name), alone: alone.map(name) };
    });
    if (r.missed.length) found.push(`${size} ${route}: ${r.missed.length} of ${r.count} controls cannot get the finger: ${[...new Set(r.missed)].slice(0, 6).join(', ')}`);
    if (r.alone.length) found.push(`${size} ${route}: the D-pad cannot jump to: ${[...new Set(r.alone)].slice(0, 6).join(', ')}`);
  }
  if (errors.length) found.push(`${size}: ERRORS ${[...new Set(errors)].slice(0, 3).join(' | ')}`);
  await ctx.close();
  return found;
}

// Play: real presses of the test controller -----------------------------------------------------

const score = (page, g) => page.evaluate((g) => {
  const p = JSON.parse(localStorage.getItem('coine.progress') || '{}');
  const x = (p.games || {})[g] || {};
  return (x.streak || 0) + (x.stars || 0) * 100;
}, g);

// A page with a problem of a book: with one place, A sends a thing there. With more places, A takes the thing, and A puts it down.
// Two pages of one book are not next to each other in a list, because the address must change.
const bookPages = (list) => async (page, c) => {
  for (const [book, at] of list) {
    await page.evaluate(async ([b, n]) => { const { saveShelf } = await import(new URL('js/core/state.js', location.href).href); saveShelf({ [b]: { page: n - 1, read: 0 } }); }, [book, at]);
    await start(page, c, `#/play/${book}`);
    await page.waitForFunction((n) => { const b = document.querySelector('.bk'); return b?.dataset.page === String(n) && !b.classList.contains('is-turning'); }, at, { timeout: 15000 }).catch(() => { throw new Error(`${book}: page ${at} does not open`); });
    const open = page.locator('.bk-next:not(.is-off)');
    for (let k = 0; k < 40 && !(await open.count()); k++) {
      const thing = '.bk-tray [data-next]:not(:disabled)', spot = '.bk-spot[data-next]';
      if (await page.locator(thing).count()) {
        if (!(await c.goTo(thing))) return `${book}: the finger cannot go to the thing`;
        await c.press(A);
        if (await page.locator('.bk-spot.is-open[data-next]').count()) {
          if (!(await c.goTo(spot))) return `${book}: the finger cannot go to the place`;
          await c.press(A);
        }
      } else if (await page.locator(spot).count()) {
        if (!(await c.goTo(spot))) return `${book}: the finger cannot go to the place of the tap`;
        await c.press(A);
      }
      await c.wait(700);
    }
    if (!(await open.count())) return `${book}: the problem of page ${at} is not solved`;
    await quiet(page);
    if (!(await c.goTo('.bk-next'))) return `${book}: the finger cannot go to the arrow`;
    await c.press(A);
    if (!(await page.waitForFunction((n) => document.querySelector('.bk')?.dataset.page === String(n), at + 1, { timeout: 8000 }).then(() => true, () => false))) return `${book}: the next page does not open`;
  }
};

const PLAYS = {
  // A shows the finger, A again taps the play button. The D-pad goes to the banyan tree on the map and then to a game,
  // and A opens it. B goes back to the tree, and B again goes back to the map.
  async home(page, c) {
    await c.press(A);
    if (!(await page.locator('.pad-finger').count())) return 'no finger after the first press';
    await c.press(A);
    await c.wait(1200);
    const opens = async (text) => {
      // The child on the map walks to the place, and the app says the name first.
      await page.waitForFunction((x) => location.hash.endsWith(x), text, { timeout: 12000 }).catch(() => {});
      return (await page.evaluate(() => location.hash)).endsWith(text);
    };
    if (!(await page.locator('.w-spot').count())) return 'the play button did not start the app';
    if (!(await c.goTo('.w-spot[data-place="banyan"]'))) return 'the finger cannot go to the banyan tree';
    await c.press(A);
    if (!(await opens('/place/banyan'))) return 'A did not open the place';
    await c.wait(900);
    if (!(await c.goTo('.w-game-go'))) return 'the finger cannot go to the Go game';
    await c.press(A);
    if (!(await opens('/play/go'))) return 'A did not open the game';
    await c.wait(1000);
    await quiet(page);
    await c.press(Y);
    await c.wait(400);
    if (!(await page.locator('.caption.is-open, [data-speaking]').count())) return 'Y did not say the instruction again';
    await c.press(B);
    await c.wait(800);
    if (!(await opens('/place/banyan'))) return 'B did not go back to the place';
    await c.wait(600);
    await c.press(B);
    if (!(await opens('#/'))) return 'B did not go back to the map';
    return null;
  },
  // The snow globe in the house: A opens the snow island, A again makes the journey short, and B goes back to the house.
  async globe(page, c) {
    // On the first day the roof is broken, and the house shows no games.
    await page.evaluate(() => import('/js/core/state.js').then((m) => m.updateSettings({ allOpen: true })));
    await start(page, c, '#/place/home');
    if (!(await c.goTo('.w-globe'))) return 'the finger cannot go to the globe';
    await c.press(A);
    if (!(await page.locator('.sg-way').waitFor({ timeout: 3000 }).then(() => true, () => false))) return 'A did not start the journey';
    await c.press(A);
    if (!(await page.waitForFunction(() => location.hash === '#/play/snow' && document.querySelector('.body-stage.has-glass') && !document.querySelector('.sg-way'), null, { timeout: 5000 }).then(() => true, () => false))) return 'the globe did not come to the camera screen';
    await page.locator('.body-stage.is-error .body-touch').waitFor({ timeout: 6000 });
    if (!(await c.goTo('.body-touch'))) return 'the finger cannot go to the button for touch';
    await c.press(A);
    await page.waitForFunction(() => document.querySelector('.sn-scene')?.dataset.mode === 'touch' && !document.querySelector('.sg-white'), null, { timeout: 6000 });
    await c.press(B);
    return (await page.waitForFunction(() => location.hash === '#/place/home' && document.querySelector('.w-globe') && !document.querySelector('.sg-way'), null, { timeout: 5000 }).then(() => true, () => false)) ? null : 'B did not go back to the house';
  },
  // Phòng của con: A turns a thing of the room. Holding A and the D-pad moves it.
  async room(page, c) {
    await start(page, c, '#/room');
    const bed = () => page.evaluate(() => JSON.parse(localStorage.getItem('coine.world') || '{}').room?.find((n) => n.id === 'bed') || null);
    if (!(await c.goTo('.w-thing-bed .w-thing-touch'))) return 'the finger cannot go to the bed';
    const first = await page.locator('.w-thing-bed img').getAttribute('data-turn');
    await c.press(A);
    await c.wait(500);
    const turned = await bed();
    if (!turned || turned.turn === first) return 'A did not turn the bed';
    await c.set(A, true);
    await c.wait(150);
    for (let k = 0; k < 3; k++) await c.press(DIR.right);
    await c.set(A, false);
    await c.wait(500);
    const moved = await bed();
    return moved.x !== turned.x || moved.y !== turned.y ? null : 'holding A and the D-pad did not move the bed';
  },
  // Hold A on the gear for 3 seconds: the settings open. B closes them.
  async settings(page, c) {
    await c.press(A);
    await c.press(A);
    await c.wait(1000);
    if (!(await c.goTo('.settings-btn'))) return 'the finger cannot go to the gear';
    await c.set(A, true);
    await c.wait(3400);
    await c.set(A, false);
    await c.wait(800);
    if (!(await page.locator('.set-close').count())) return 'holding A did not open the settings';
    await c.press(B);
    await c.wait(800);
    if (await page.locator('.set-close').count()) return 'B did not close the settings';
    return null;
  },
  // Chess, level 1: go to the squares of the shortest way, and press A.
  async chess(page, c) {
    const rules = await import('../../js/logic/chess.js');
    await start(page, c, '#/play/chess');
    const before = await score(page, 'chess');
    for (let k = 0; k < 6; k++) {
      await quiet(page);
      const st = await page.evaluate(() => {
        const b = document.querySelector('.chess-board');
        return { round: JSON.parse(b.dataset.round), at: Number(b.dataset.at), picked: b.dataset.picked ? b.dataset.picked.split(',').map(Number) : [] };
      });
      const r = st.round;
      const left = r.stars.filter((s) => !st.picked.includes(s));
      const need = rules.fewestMoves(r.piece, st.at, left, {});
      const next = rules.moves(r.piece, st.at).find((to) => rules.fewestMoves(r.piece, to, left.filter((s) => s !== to), {}) === need - 1);
      if (!(await c.goTo('.chess-sq', next))) return `the finger cannot go to square ${next}`;
      await c.press(A);
      await c.wait(1000);
      await quiet(page);
      await c.wait(400);
      if ((await score(page, 'chess')) > before) return null;
    }
    return 'no star round was done';
  },
  // Học đàn, unit 1: play back each note with A.
  async lessons(page, c) {
    await start(page, c, '#/play/lessons');
    const before = await score(page, 'lessons');
    const end = Date.now() + 120000;
    while (Date.now() < end) {
      if ((await score(page, 'lessons')) > before) return null;
      const st = await page.evaluate(() => { const k = document.querySelector('.lessons-main .lessons-keys'); return k ? { phase: k.dataset.phase, expect: k.dataset.expect } : {}; });
      if (st.phase !== 'play' || !st.expect) { await c.wait(200); continue; }
      const m = st.expect.split(',')[0];
      const n = await page.evaluate((m) => [...document.querySelectorAll('.lessons-main .lessons-key')].findIndex((k) => k.dataset.midi === m), m);
      if (!(await c.goTo('.lessons-main .lessons-key', n))) return 'the finger cannot go to the key';
      await c.press(A);
      await c.wait(250);
    }
    return 'the round did not end';
  },
  // Phân loại: hold A on a thing, go to a box with the D-pad, and let go. The thing must move.
  async sorting(page, c) {
    await start(page, c, '#/play/sorting');
    await quiet(page);
    if (!(await c.goTo('.sort-item'))) return 'the finger cannot go to a thing';
    await c.set(A, true);
    await c.wait(150);
    await c.press(DIR.up);
    const dragging = await page.locator('.sort-item.is-dragging').count();
    await c.press(DIR.up);
    await c.set(A, false);
    await c.wait(800);
    return dragging ? null : 'holding A and the D-pad did not drag the thing';
  },
  // Nối điểm: hold A on the first dot, and go to the next dots with the D-pad.
  async dots(page, c) {
    await start(page, c, '#/play/dots');
    await quiet(page);
    const done = () => page.locator('.dot.is-done').count();
    if (!(await c.goTo('.dot.is-next'))) return 'the finger cannot go to the first dot';
    await c.set(A, true);
    await c.wait(200);
    for (let k = 0; k < 24 && (await done()) < 4; k++) {
      const dir = await c.way('.dot.is-next', 0);
      if (!dir) return 'the finger cannot go to the next dot';
      if (dir !== 'on') await c.press(DIR[dir], 90);
      await c.wait(300);
    }
    await c.set(A, false);
    await c.wait(500);
    const n = await done();
    return n >= 4 ? null : `only ${n} dots are joined`;
  },
  // Tô màu: choose a color with A, then press A on a part of the picture.
  async coloring(page, c) {
    await start(page, c, '#/play/coloring/pic/fish');
    await c.wait(1500);
    if (!(await c.goTo('.swatch', 2))) return 'the finger cannot go to a color';
    await c.press(A);
    // The largest part of the picture that the D-pad can jump to.
    const part = await page.evaluate(async () => {
      const pad = await import(new URL('js/core/gamepad.js', location.href).href);
      const list = pad.targets();
      const areas = [...document.querySelectorAll('.outline-area')];
      const size = (a) => { const r = a.getBoundingClientRect(); return r.width * r.height; };
      const open = areas.filter((a) => list.includes(a)).sort((a, b) => size(b) - size(a));
      return open.length ? areas.indexOf(open[0]) : -1;
    });
    if (part < 0) return 'the D-pad cannot jump to a part of the picture';
    if (!(await c.goTo('.outline-area', part))) return 'the finger cannot go to a part of the picture';
    await c.press(A);
    await c.wait(400);
    const fill = await page.evaluate((i) => document.querySelectorAll('.outline-area')[i].getAttribute('fill'), part);
    return fill && fill.toLowerCase() !== '#ffffff' ? null : 'A did not fill the part';
  },
  // Nhạc cụ: hold A on a piano key. The key stays lit while A is down.
  async music(page, c) {
    await start(page, c, '#/play/music/piano');
    await c.wait(800);
    const key = '.kb-white';
    if (!(await page.locator(key).count())) return 'no piano keys';
    if (!(await c.goTo(key, 3))) return 'the finger cannot go to a key';
    await c.set(A, true);
    await c.wait(300);
    const on = await page.locator(`${key}.is-on`).count();
    await c.set(A, false);
    await c.wait(300);
    const off = await page.locator(`${key}.is-on`).count();
    if (!on || off) return `the key did not light while held (on ${on}, off ${off})`;
    // The violin: hold A on the violin, and go to the left and to the right. The bow goes with the finger.
    await start(page, c, '#/play/music/violin');
    await quiet(page);
    if (!(await c.goTo('.vio-board'))) return 'the finger cannot go to the violin';
    const place = () => page.$eval('.vio-slide', (n) => n.style.transform);
    await c.set(A, true);
    await c.wait(150);
    await c.axis(0, 1);
    await c.wait(250);
    const right = await place();
    await c.axis(0, -1);
    await c.wait(400);
    const left = await place();
    await c.axis(0, 0);
    await c.set(A, false);
    return right && left && right !== left ? null : `the bow did not move (${right}, ${left})`;
  },
  // The finger rests, and a new control comes under it: the ring shows it, with no move of the finger.
  async rest(page, c) {
    await start(page, c, '#/play/dots');
    await quiet(page);
    const f = await c.finger();
    await page.evaluate(({ x, y }) => {
      const b = document.createElement('button');
      b.className = 'test-button';
      b.style.cssText = `position:fixed;left:${x - 50}px;top:${y - 50}px;width:100px;height:100px;z-index:999`;
      document.body.append(b);
    }, f);
    await c.wait(500);
    return (await page.locator('.test-button.pad-hover').count()) ? null : 'the ring does not show the new control';
  },
  // Ban nhạc tí hon with no camera: push the button for touch, hold A on the violin, and move the bow with the stick.
  // Then play each of the other instruments.
  async band(page, c) {
    await start(page, c, '#/play/band');
    await page.locator('.body-touch').first().waitFor({ state: 'visible', timeout: 15000 });
    if (!(await c.goTo('.body-touch'))) return 'the finger cannot go to the touch button';
    await c.press(A);
    await page.waitForFunction(() => document.querySelector('.bn-scene')?.dataset.on === '1', null, { timeout: 40000 });
    await quiet(page);
    if (!(await c.goTo('.bn-body'))) return 'the finger cannot go to the violin';
    await c.set(A, true);
    let rings = 0;
    for (let i = 0; i < 6; i++) {
      await c.axis(0, i % 2 ? -1 : 1);
      await c.wait(300);
      rings += await page.locator('.bn-kit.is-violin.is-ringing').count();
    }
    await c.axis(0, 0);
    await c.set(A, false);
    if (rings < 4) return `the violin sounds ${rings} times of 6`;
    // The button brings the next instrument. A plucks a string, or hits a tube or a drum.
    for (const [kind, part, nth] of [['co', '.bn-body', 0], ['trung', '.bn-tube', 3], ['guitar', '.bn-body', 0], ['drums', '.bn-drum', 1]]) {
      if (!(await c.goTo('.bn-swap-btn'))) return `the finger cannot go to the button for the ${kind}`;
      await c.press(A);
      await c.wait(400);
      const now = await page.$eval('.bn-kit', (k) => k.dataset.kind);
      if (now !== kind) return `the next instrument is ${now}, not ${kind}`;
      if (!(await c.goTo(part, nth))) return `the finger cannot go to the ${kind}`;
      await c.press(A);
      if (!(await page.locator('.bn-kit .is-hit').count())) return `the ${kind} does not sound`;
    }
    return null;
  },
  // Đảo tuyết with no camera: open the present, put a thing on the snow, drag it with A and the stick, build with a block,
  // take the block away with the eraser, look at the presents, and throw a snowball.
  async snow(page, c) {
    await start(page, c, '#/play/snow');
    await page.locator('.body-touch').first().waitFor({ state: 'visible', timeout: 15000 });
    if (!(await c.goTo('.body-touch'))) return 'the finger cannot go to the touch button';
    await c.press(A);
    await page.waitForFunction(() => document.querySelectorAll('.sn-thing').length > 2, null, { timeout: 20000 });
    await quiet(page);
    if (!(await c.goTo('.sn-thing[data-id="gift"] .sn-touch'))) return 'the finger cannot go to the present';
    await c.press(A);
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('coine.snow')).got.length === 1, null, { timeout: 5000 });
    await page.waitForFunction(() => document.querySelector('.sn-card[data-thing="penguin"]') && !document.querySelector('.sn-days'), null, { timeout: 15000 });
    if (!(await c.goTo('.sn-card[data-thing="penguin"]'))) return 'the finger cannot go to the penguin card';
    await c.press(A);
    const cell = () => page.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('coine.snow')).cells).find(([, l]) => l.some((x) => x.id === 'penguin'))?.[0]);
    const was = await cell();
    if (!was) return 'the penguin is not on the island';
    await c.wait(600);
    if (!(await c.goTo('.sn-thing[data-id="penguin"] .sn-touch'))) return 'the finger cannot go to the penguin';
    await c.set(A, true);
    await c.axis(0, 0.9);
    await c.wait(330);
    await c.axis(0, 0);
    await c.set(A, false);
    await c.wait(500);
    const now = await cell();
    if (!now || now === was) return `the penguin did not move (${was}, ${now})`;
    const blocks = () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('coine.snow')).cells).flat().filter((x) => x.id === 'snow').length);
    const before = await blocks();
    // The blocks are on the other page of the library.
    if (!(await c.goTo('.sn-page'))) return 'the finger cannot go to the button for the blocks';
    await c.press(A);
    await c.wait(300);
    if (!(await c.goTo('.sn-card[data-thing="snow"]'))) return 'the finger cannot go to the snow block';
    await c.press(A);
    await c.wait(300);
    if (!(await c.goTo('.sn-thing[data-id="snow"][data-at^="9,12,"] .sn-touch'))) return 'the finger cannot go to a block';
    await c.press(A);
    await c.wait(300);
    if ((await blocks()) !== before + 1) return 'the block is not on the island';
    if (!(await c.goTo('.sn-erase'))) return 'the finger cannot go to the eraser';
    await c.press(A);
    await c.wait(300);
    if (!(await c.goTo('.sn-thing[data-id="snow"][data-at^="9,12,"] .sn-touch'))) return 'the finger cannot go to the new block';
    await c.press(A);
    await c.wait(300);
    if ((await blocks()) !== before) return 'the eraser does not take the block away';
    if (!(await c.goTo('.sn-days-btn'))) return 'the finger cannot go to the button for the presents';
    await c.press(A);
    await c.wait(500);
    if (!(await c.goTo('.sn-day-arrow.is-left'))) return 'the finger cannot go to the arrow of the presents';
    await c.press(A);
    await c.wait(300);
    if (!(await page.locator('.sn-day.is-got[data-n="1"]').count())) return 'the open present does not show';
    if (!(await c.goTo('.sn-day-close'))) return 'the finger cannot go back to the island';
    await c.press(A);
    await c.wait(400);
    if (await page.locator('.sn-days').count()) return 'the place of the presents stays';
    if (!(await c.goTo('.sn-mode'))) return 'the finger cannot go to the snowball button';
    await c.press(A);
    await c.wait(500);
    if (!(await c.goTo('.sn-thing[data-id="soi"] .sn-touch'))) return 'the finger cannot go to Sỏi';
    await c.press(A);
    return (await page.waitForFunction(() => Number(document.querySelector('.sn-scene').dataset.chain) > 0, null, { timeout: 4000 }).then(() => true, () => false)) ? null : 'the snowball did not hit';
  },
  // Đêm giao thừa with no camera: A sends the wood to the fire and the cakes to the rack, and then the fireworks to the sky.
  async lan(page, c) {
    await start(page, c, '#/play/lan');
    await page.locator('.body-touch').first().waitFor({ state: 'visible', timeout: 15000 });
    if (!(await c.goTo('.body-touch'))) return 'the finger cannot go to the touch button';
    await c.press(A);
    const is = (key, value, timeout = 9000) => page.waitForFunction(([k, v]) => document.querySelector('.la-scene').dataset[k] === String(v), [key, value], { timeout }).then(() => true, () => false);
    await page.locator('.ho-place[data-key="elders"]').waitFor({ timeout: 15000 });
    if (!(await c.goTo('.ho-place[data-key="elders"]'))) return 'the finger cannot go to the grandparents';
    await c.press(A);
    if (!(await is('card', 'open', 15000))) return 'the envelope does not open';
    if (!(await is('phase', 'dance', 15000))) return 'the lion does not come';
    for (const n of [1, 2, 3]) {
      if (!(await is('story', 'false', 20000))) return `the story ${n} does not end`;
      if (!(await c.goTo('.ho-place[data-key="luck"]'))) return `the finger cannot go to the luck ${n}`;
      await c.press(A);
      if (!(await page.waitForFunction((k) => { const d = document.querySelector('.la-scene').dataset; return Number(d.taken) >= k || d.card === 'scroll'; }, n, { timeout: 14000 }).then(() => true, () => false))) return `the lion does not take the luck ${n}`;
    }
    if (!(await is('danced', 1, 24000))) return 'the dance does not end';
  },
  async giaothua(page, c) {
    await start(page, c, '#/play/giaothua');
    await page.locator('.body-touch').first().waitFor({ state: 'visible', timeout: 15000 });
    if (!(await c.goTo('.body-touch'))) return 'the finger cannot go to the touch button';
    await c.press(A);
    const is = (key, n, timeout = 8000) => page.waitForFunction(([k, v]) => document.querySelector('.gt-scene').dataset[k] === String(v), [key, n], { timeout }).then(() => true, () => false);
    for (const [key, data, most] of [['logs', 'logs', 3], ['cake', 'cakes', 4]]) {
      for (let n = 1; n <= most; n++) {
        await page.locator(`.gt-place[data-key="${key}"]`).waitFor({ timeout: 20000 });
        if (!(await c.goTo(`.gt-place[data-key="${key}"]`))) return `the finger cannot go to ${key} ${n}`;
        await c.press(A);
        if (!(await is(data, n))) return `${key} ${n} does not come to its place`;
      }
    }
    if (!(await is('phase', 'sky', 30000))) return 'the new year does not come';
    await page.locator('.gt-place[data-key="sky-0"]').waitFor({ timeout: 15000 });
    await quiet(page);
    for (const n of [1, 2]) {
      if (!(await c.goTo(`.gt-place[data-key="sky-${n + 1}"]`))) return 'the finger cannot go to the sky';
      await c.press(A);
      if (!(await is('fires', n))) return `firework ${n} does not fly`;
    }
  },
  book: bookPages([['quakhat', 4], ['sontinh', 8], ['tretram', 4]]),
  // The books for older children: hours, strings, coops, animals, and the Earth. Many places are near each other.
  older1: bookPages([['langlieu', 3], ['gacho', 2], ['langlieu', 7]]),
  older2: bookPages([['gacho', 6], ['cuoi', 5], ['trangluong', 4]]),
  // Đường hoa Tết with no camera: A sends each thing of the boat to the street. Then a thing dances, and the evening comes and goes.
  async hoa(page, c) {
    await start(page, c, '#/play/hoa');
    await page.locator('.body-touch').first().waitFor({ state: 'visible', timeout: 15000 });
    if (!(await c.goTo('.body-touch'))) return 'the finger cannot go to the touch button';
    await c.press(A);
    const things = (n) => page.waitForFunction((k) => Number(document.querySelector('.ho-scene').dataset.things) === k, n, { timeout: 8000 }).then(() => true, () => false);
    for (const n of [1, 2]) {
      await page.locator('.ho-place[data-key^="cargo-"]').first().waitFor({ timeout: 15000 });
      if (!(await c.goTo('.ho-place[data-key^="cargo-"]'))) return `the finger cannot go to thing ${n} on the boat`;
      await c.press(A);
      if (!(await things(n))) return `thing ${n} is not in the street`;
    }
    // This is a trip with the calendar, so the next boat comes at once.
    if (!(await page.waitForFunction(() => document.querySelectorAll('.ho-place[data-key^="cargo-"]').length === 2, null, { timeout: 15000 }).then(() => true, () => false))) return 'the next boat does not come';
    await quiet(page);
    if (!(await c.goTo('.ho-place[data-key^="thing-"]'))) return 'the finger cannot go to a thing of the street';
    await c.press(A);
    for (const night of [1, 0]) {
      if (!(await c.goTo('.ho-light'))) return 'the finger cannot go to the button for the light';
      await c.press(A);
      await c.wait(400);
      if ((await page.locator('.ho-scene.is-night').count()) !== night) return night ? 'the evening does not come' : 'it stays night';
    }
  },
  // The flight of the kitchen gods with no camera.
  async tao(page, c) {
    await start(page, c, '#/play/tao');
    await page.locator('.body-touch').first().waitFor({ state: 'visible', timeout: 15000 });
    if (!(await c.goTo('.body-touch'))) return 'the finger cannot go to the touch button';
    await c.press(A);
    await page.waitForFunction(() => document.querySelector('.ta-scene.is-on')?.dataset.phase === 'river', null, { timeout: 20000 });
    await quiet(page);
    const phase = () => page.evaluate(() => document.querySelector('.ta-scene').dataset.phase);
    if (!(await c.goTo('.ta-target'))) return 'the finger cannot go to the carp';
    // The finger goes to the carp, to each lantern, and to the gate, and A is the tap.
    for (const end = Date.now() + 60000; Date.now() < end && (await phase()) !== 'stars';) {
      if (await page.locator('.ta-target:not(.is-hidden)').count()) { await c.goTo('.ta-target'); await c.press(A); }
      await c.wait(300);
    }
    if ((await phase()) !== 'stars') return `the flight stays at: ${await phase()}`;
    const end = await page.waitForFunction(() => document.querySelector('.ta-again:not(.is-hidden)'), null, { timeout: 60000 }).then(() => true, () => false);
    if (!end) return 'the flight does not end in the hall';
    await quiet(page);
    if (!(await c.goTo('.ta-again'))) return 'the finger cannot go to the button for a new flight';
    await c.press(A);
    await c.wait(500);
    return (await phase()) === 'river' ? undefined : 'no new flight starts';
  },
  // Cây mai Tết with no camera: pull the last two leaves, water the tree, and hang the gift, each with A.
  async tet(page, c) {
    await start(page, c, '#/play/tet');
    await page.locator('.body-touch').first().waitFor({ state: 'visible', timeout: 15000 });
    if (!(await c.goTo('.body-touch'))) return 'the finger cannot go to the touch button';
    await c.press(A);
    await page.waitForFunction(() => document.querySelector('.tt-scene.is-on')?.dataset.mode === 'touch', null, { timeout: 20000 });
    const phase = (name, timeout = 20000) => page.waitForFunction((n) => document.querySelector('.tt-scene').dataset.phase === n, name, { timeout }).then(() => true, () => false);
    for (const left of [1, 0]) {
      if (!(await c.goTo('.tt-place[data-key^="spot-"]'))) return 'the finger cannot go to a leaf';
      await c.press(A);
      if (!(await page.waitForFunction((n) => Number(document.querySelector('.tt-scene').dataset.left) === n, left, { timeout: 4000 }).then(() => true, () => false))) return `the leaf did not go off (${left})`;
    }
    if (!(await phase('water'))) return 'the tree does not ask for water';
    await quiet(page);
    for (let k = 1; k <= 3; k++) {
      if (!(await c.goTo('.tt-place[data-key="jar"]'))) return 'the finger cannot go to the jar';
      await c.press(A);
      await c.wait(2300);
    }
    if (!(await phase('rest'))) return 'the tree does not rest after the water';
    await quiet(page);
    // The calendar turns a page with A. The water of the next day brings the first gift.
    if (!(await c.goTo('.tt-calendar'))) return 'the finger cannot go to the calendar';
    await c.press(A);
    if (!(await phase('water'))) return 'the page of the calendar did not turn';
    await quiet(page);
    for (let k = 1; k <= 3; k++) {
      if (!(await c.goTo('.tt-place[data-key="jar"]'))) return 'the finger cannot go to the jar on the next day';
      await c.press(A);
      await c.wait(2300);
    }
    if (!(await phase('hang'))) return 'no gift came after the water';
    await page.locator('.tt-thing').first().waitFor({ timeout: 20000 });
    await quiet(page);
    if (!(await c.goTo('.tt-thing'))) return 'the finger cannot go to the gift';
    await c.press(A);
    return (await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('coine.tet')).trip.hung).length === 1, null, { timeout: 5000 }).then(() => true, () => false)) ? null : 'the gift is not on the tree';
  },
  // Đảo tuyết with the camera: one hand is in the air, and the controller is in the other hand. A chooses under the hand.
  async remote(page, c) {
    await page.evaluate((one) => {
      const poses = one.poses.map((q) => q.map(([x, y, visibility]) => ({ x, y, visibility })));
      globalThis.__coineFakeBody = { look: () => ({ w: one.w, h: one.h, poses }) };
    }, JSON.parse(fs.readFileSync(new URL('../../tests/data/poses.json', import.meta.url), 'utf8')).one);
    await start(page, c, '#/play/snow');
    await page.waitForFunction(() => document.querySelector('.sn-scene')?.dataset.mode === 'camera' && document.querySelector('.sn-hand:not(.is-hidden)'), null, { timeout: 20000 });
    if (!(await page.locator('.pad-finger').count())) return 'the finger is not on the screen at the start';
    await c.wait(3200);
    await c.press(A);
    if (await page.locator('.pad-finger').count()) return 'the game does not take the button';
    if (!(await page.locator('.sn-hand:not(.is-hidden)').count())) return 'the hand is away';
    // The D-pad brings the finger back.
    await c.press(DIR.right);
    return (await page.locator('.pad-finger').count()) ? null : 'the finger does not come back';
  },
  // Cờ vây, level 2: go to the good move with the D-pad, and press A.
  async go(page, c) {
    const rules = await import('../../js/logic/go.js');
    await start(page, c, '#/play/go', { go: { level: 2 } });
    const before = await score(page, 'go');
    await quiet(page);
    const st = await page.evaluate(() => {
      const b = document.querySelector('.go-board');
      return { goal: b.dataset.goal, left: Number(b.dataset.left), s: [...document.querySelectorAll('.go-spot')].map((x) => x.dataset.color || '') };
    });
    const [type, target] = st.goal.split(':');
    const n = Math.round(Math.sqrt(st.s.length));
    const move = rules.goodMoves({ type, target: Number(target) }, { n, s: st.s, ko: -1 }, st.left)[0];
    if (!(await c.goTo('.go-spot', move))) return 'the finger cannot go to the good place';
    await c.press(A);
    await c.wait(1500);
    await quiet(page);
    await c.wait(400);
    return (await score(page, 'go')) > before ? null : 'the puzzle was not solved';
  },
};

/** Start the app with the controller, and open a screen. */
async function start(page, c, route) {
  // The start screen shows only the first time.
  await page.locator('.play-btn, .home-btn, .game-btn').first().waitFor({ state: 'attached' });
  await c.press(A);
  await c.press(A);
  await c.wait(800);
  await dayFor(page, route);
  await page.evaluate((r) => { location.hash = r; }, route);
  await c.wait(1500);
}

async function play(size, name) {
  const progress = name === 'go' ? { go: { level: 2 } } : {};
  // On the snow island, one block stands where each screen shows it. The mai tree has only two leaves.
  const data = { snow: { snow: put(newSnow(), 'snow', 9, 12) }, tet: { tet: { trip: { ...ORDER.slice(0, SPOTS - 2).reduce(pull, newTree()), day: '2027-01-22' } } } };
  const { ctx, page, errors } = await padPage(size, progress, data[name]);
  const c = controls(page);
  let why;
  try {
    why = await PLAYS[name](page, c);
  } catch (e) {
    why = `error: ${e.message}`;
  }
  if (!why && errors.length) why = `ERRORS ${[...new Set(errors)].slice(0, 3).join(' | ')}`;
  // With SHOTS=<folder>, there is a picture of the screen where a play failed.
  if (why) await shot(page, `pad-${name}-${size}`).catch(() => {});
  await ctx.close();
  return why;
}

let failed = 0;
if (parts.includes('reach')) {
  const results = await pool(sizes, 3, reach);
  for (const list of results) for (const f of list) { failed += 1; console.log(f); }
  console.log(`reach: ${results.flat().length ? 'problems above' : 'each control can get the finger'} (${ROUTES.length} screens x ${sizes.length} sizes)`);
}
if (parts.includes('play')) {
  const jobs = sizes.flatMap((size) => Object.keys(PLAYS).filter((name) => name.includes(only)).map((name) => ({ size, name })));
  const results = await pool(jobs, 4, async ({ size, name }) => {
    const why = await play(size, name);
    console.log(`${why ? 'FAIL' : 'PASS'} ${size} ${name}${why ? `: ${why}` : ''}`);
    return why;
  });
  const bad = results.filter(Boolean).length;
  failed += bad;
  console.log(`play: ${jobs.length - bad} of ${jobs.length} runs passed.`);
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
