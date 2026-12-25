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
import { toPoints, partSpots, bodySize, neckOf, coverBox, P } from '../../js/logic/body.js';
import { isPart } from '../../js/logic/cau.js';
import { noteHeight, TRUNG, SWAP, KINDS } from '../../js/logic/band.js';
import { newSnow, put, toScreen, pointers } from '../../js/logic/snow.js';
import { ORDER, SPOTS, GIFTS, newTree, pull, toHang, hang } from '../../js/logic/tet.js';
import { keepNight, newNight } from '../../js/logic/giaothua.js';
import { BOATS, cut, freeFor, keepStreet, newStreet, normalizeHoa, put as putThing } from '../../js/logic/hoa.js';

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

/**
 * A page of a move game. camera: 'fake' (test poses), 'none' (no camera), 'blocked' (the browser
 * blocks the camera, with no question), or 'denied' (a person closes the question after a moment).
 */
async function bodyPage(size, { game, level = 1, step = 1, camera = 'fake', android = false, oldBrowser = false, data = {}, day, press }) {
  const ctx = await newContext(browser, size, { day });
  if (android) await ctx.addInitScript(() => { Object.defineProperty(navigator, 'userAgent', { get: () => 'Android' }); });
  if (oldBrowser) await ctx.addInitScript(() => { delete window.HTMLCameraElement; });
  await ctx.addInitScript(([g, L, S, cam, more]) => {
    if (!sessionStorage.getItem('set')) {
      sessionStorage.setItem('set', '1');
      localStorage.setItem('coine.progress', JSON.stringify({ games: { [g]: { level: L, step: S, up: 0 } } }));
      localStorage.setItem('coine.settings', JSON.stringify({ lang: 'vi', rest: 0 }));
      for (const [k, v] of Object.entries(more)) localStorage.setItem(`coine.${k}`, JSON.stringify(v));
    }
    if (cam === 'fake') {
      window.__look = { w: 640, h: 480, poses: [] };
      // A cycle of looks makes the test bodies move: they dance, or they flap the arms.
      window.__cycle = null;
      globalThis.__coineFakeBody = {
        look: (now) => (window.__cycle ? window.__cycle.looks[Math.floor(now / window.__cycle.ms) % window.__cycle.looks.length] : window.__look),
      };
    } else {
      const name = cam === 'none' ? 'NotFoundError' : 'NotAllowedError';
      const permission = Object.assign(new EventTarget(), { state: cam === 'blocked' ? 'denied' : 'prompt', onchange: null });
      const query = navigator.permissions.query.bind(navigator.permissions);
      navigator.permissions.query = (d) => (d.name === 'camera' ? Promise.resolve(permission) : query(d));
      window.__cameraCalls = 0;
      window.__allowCamera = () => {
        permission.state = 'granted';
        permission.onchange?.();
      };
      Object.defineProperty(MediaDevices.prototype, 'getUserMedia', {
        configurable: true,
        value: () => {
          window.__cameraCalls++;
          return new Promise((_, no) => { setTimeout(() => no(new DOMException('test', name)), cam === 'denied' ? 900 : 0); });
        },
      });
    }
  }, [game, level, step, camera, data]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(server.url);
  await page.locator('.play-btn').click({ force: true });
  await page.waitForTimeout(300);
  await page.evaluate((g) => { location.hash = `#/play/${g}`; }, game);
  // A book opens with touch. The camera starts with a button.
  if (press) await page.locator(press).click();
  await page.waitForSelector('.body-stage');
  return { ctx, page, errors };
}

const setLook = (page, look) => page.evaluate((l) => { window.__look = l; window.__cycle = null; }, look);
const setCycle = (page, looks, ms) => page.evaluate(([l, m]) => { window.__cycle = { looks: l, ms: m }; }, [looks, ms]);

/** The look with the body of player i moved to the side: two of them in turn make a dance. */
function shifted(look, i, dx) {
  return { ...look, poses: look.poses.map((p, k) => (k === i ? p.map((pt) => ({ ...pt, x: pt.x + dx })) : p)) };
}

/** The look with one leg of player i up. */
function liftLeg(look, i, side) {
  const pose = toPoints(look.poses[i], look.w, look.h);
  const dy = (bodySize(pose) * 0.7) / look.h;
  const ids = side === 'left' ? [P.leftAnkle, P.leftFoot, 29] : [P.rightAnkle, P.rightFoot, 30];
  return { ...look, poses: look.poses.map((p, k) => (k === i ? p.map((pt, j) => (ids.includes(j) ? { ...pt, y: pt.y - dy } : pt)) : p)) };
}

/** The look with player i in the shape of a statue (see js/logic/freeze.js). */
function shaped(look, i, shape) {
  const pose = toPoints(look.poses[i], look.w, look.h);
  const size = bodySize(pose);
  const nose = pose[P.nose];
  if (shape === 'up' || shape === 'head' || shape === 'knees') return onPart(look, i, shape);
  if (shape === 'hips') return moveHands(look, i, { left: pose[P.leftHip], right: pose[P.rightHip] });
  if (shape === 'oneUp') return moveHands(look, i, { left: { x: nose.x, y: nose.y - size * 1.2 }, right: pose[P.rightHip] });
  if (shape === 'leg') return liftLeg(look, i, 'right');
  // 'out' and any statue: the test person has the arms out.
  return look;
}

/** The two looks of a flap of the players in `who`: the hands over the shoulders, then under them. */
function wings(look, who) {
  const at = (dy) => who.reduce((l, i) => {
    const pose = toPoints(l.poses[i], l.w, l.h);
    const size = bodySize(pose);
    const neck = neckOf(pose);
    return moveHands(l, i, { left: { x: neck.x + size, y: neck.y + dy * size }, right: { x: neck.x - size, y: neck.y + dy * size } });
  }, look);
  return [at(-0.7), at(0.9)];
}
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

/** True when the score of the game changes before the time ends. */
function scoreChange(page, game, before, timeout = 15000) {
  return until(page, ([g, b]) => {
    const x = (JSON.parse(localStorage.getItem('coine.progress') || '{}').games || {})[g] || {};
    return (x.streak || 0) + (x.stars || 0) * 100 + (x.level || 0) * 10000 + (x.step || 0) * 1000 !== b;
  }, [game, before], timeout);
}

/** One round of Bé làm tượng: the players dance, and then stand still in the shape. */
async function statueRound(page, look, who, { moveFirst = 0 } = {}) {
  const before = await score(page, 'freeze');
  const danced = await until(page, () => document.querySelector('.fz-soi.is-dancing'), null, 20000);
  if (!danced) return { ok: false, info: 'no music' };
  await setCycle(page, [look, who.reduce((l, i) => shifted(l, i, 0.05), look)], 120);
  const froze = await until(page, () => document.querySelector('.mv-mark.is-freeze') && !document.querySelector('.fz-soi.is-dancing'), null, 20000);
  if (!froze) return { ok: false, info: 'the music does not stop' };
  const shape = await page.$eval('.fz-cards .bp-card', (c) => c.dataset.shape).catch(() => '');
  let target = look;
  for (const i of who) target = shaped(target, i, shape);
  let waited = true;
  if (moveFirst) {
    // The children move: the round must not end.
    await page.waitForTimeout(moveFirst);
    waited = (await score(page, 'freeze')) === before;
  }
  await setLook(page, target);
  const ended = await scoreChange(page, 'freeze', before);
  await setLook(page, look);
  return { ok: ended && waited, shape: shape || 'any', info: `${ended ? '' : 'the round does not end'}${waited ? '' : ' the round ended while the children moved'}` };
}

/** One round of Con cò bay: flap until each stork is home, then stand on one leg (and the other leg). */
async function storkRound(page, look, who, level) {
  // Wait for the new round: the stork of the last round can stay home for a short time.
  await until(page, (n) => document.querySelectorAll('.sk-stork:not(.is-home)').length >= n, who.length, 20000);
  const before = await score(page, 'stork');
  const clouds = await page.locator('.sk-lane').first().locator('.sk-cloud').count();
  await setCycle(page, wings(look, who), 350);
  const home = await until(page, (n) => document.querySelectorAll('.sk-stork.is-home').length >= n, who.length, 30000);
  if (!home) return { ok: false, info: 'the stork is not home' };
  const lanes = await page.locator('.sk-lane').count();
  if (level >= 2) {
    await setLook(page, who.reduce((l, i) => liftLeg(l, i, 'left'), look));
    await page.waitForTimeout(level >= 3 ? 4200 : 3300);
    if (level >= 4) {
      await setLook(page, who.reduce((l, i) => liftLeg(l, i, 'right'), look));
      await page.waitForTimeout(level >= 4 ? 4800 : 0);
    }
  }
  const ended = await scoreChange(page, 'stork', before);
  await setLook(page, look);
  return { ok: ended, info: `lanes=${lanes} clouds=${clouds}${ended ? '' : ' the round does not end'}` };
}

/** The look with player i moved up (dy > 0) or down (dy < 0), in body sizes: a jump or a squat. */
function bounced(look, i, dy) {
  const pose = toPoints(look.poses[i], look.w, look.h);
  const d = (bodySize(pose) * dy) / look.h;
  return { ...look, poses: look.poses.map((p, k) => (k === i ? p.map((pt) => ({ ...pt, y: pt.y - d })) : p)) };
}

/** The good jumps of each child, from the numbers in the rings. */
const ropeCounts = (page) => page.$$eval('.rp-mark', (marks) => marks.map((m) => Number(m.querySelector('.mv-count').textContent || 0)));

/**
 * One round of Nhảy dây: the players in `who` jump when the rope comes down to the ground, and sit
 * down when a high rope comes. At level 1 the rope waits, and each jump is good.
 */
async function ropeRound(page, look, who, level, { missFirst = false } = {}) {
  await until(page, () => document.querySelector('.rp-rope')?.dataset.on === '1', null, 30000);
  const before = await score(page, 'rope');
  let missed = true;
  if (level === 1) {
    const up = who.reduce((l, i) => bounced(l, i, 0.45), look);
    await setCycle(page, [up, look, look], 300);
  } else {
    if (missFirst) {
      // Two turns with no jump: the children do not get a jump.
      await page.waitForTimeout(Number(await page.$eval('.rp-rope', (s) => s.dataset.next - performance.now())) + 3000);
      missed = (await ropeCounts(page)).every((n) => n === 0);
    }
    for (let turn = 0; turn < 16; turn++) {
      const { wait, kind, on } = await page.$eval('.rp-rope', (s) => ({ wait: s.dataset.next - performance.now(), kind: s.dataset.kind, on: s.dataset.on }));
      if (on !== '1') break;
      const target = who.reduce((l, i) => bounced(l, i, kind === 'high' ? -1 : 0.45), look);
      // In the air (or down) from a short time before the rope comes, to a short time after it.
      await page.evaluate(([t, l, ms, hold]) => {
        setTimeout(() => { window.__cycle = null; window.__look = t; }, Math.max(0, ms - hold));
        setTimeout(() => { window.__look = l; }, ms + 250);
      }, [target, look, wait, kind === 'high' ? 450 : 220]);
      await page.waitForTimeout(wait + 800);
      if ((await score(page, 'rope')) !== before) break;
    }
  }
  const ended = await scoreChange(page, 'rope', before, level === 1 ? 20000 : 6000);
  await setLook(page, look);
  return { ok: ended && missed, info: `${ended ? '' : 'the round does not end'}${missed ? '' : ' a child that does not jump got a jump'}` };
}

/** The looks of a run in place of the players in `who`: one leg up, then the other leg. */
function running(look, who) {
  const left = who.reduce((l, i) => liftLeg(l, i, 'left'), look);
  const right = who.reduce((l, i) => liftLeg(l, i, 'right'), look);
  return [left, look, right, look];
}

const trainState = (page) => page.$eval('.tr-band', (b) => ({
  pos: Number(b.dataset.pos),
  light: b.dataset.light,
  goal: Number(b.querySelector('.tr-station[data-goal]')?.dataset.at),
  ats: [...b.querySelectorAll('.tr-station')].map((st) => Number(st.dataset.at)),
}));
const trainAt = (page, at) => until(page, (a) => Number(document.querySelector('.tr-band').dataset.pos) >= a - 0.9, at, 30000);

/**
 * One round of Tàu lửa: the players in `who` run in place. At level 2 they stand still at each
 * red light. At levels 3 and 4 they stop at the right station (with wrongFirst, first at a wrong one).
 */
async function trainRound(page, look, who, level, { wrongFirst = false } = {}) {
  await until(page, () => document.querySelector('.tr-band')?.dataset.on === '1', null, 30000);
  const before = await score(page, 'train');
  const run = running(look, who);
  let info = '';
  await setCycle(page, run, 220);
  if (level === 2) {
    let reds = 0;
    for (let k = 0; k < 120 && (await score(page, 'train')) === before; k++) {
      if ((await trainState(page)).light === 'red') {
        reds++;
        await setLook(page, look);
        const green = await until(page, () => document.querySelector('.tr-band').dataset.light !== 'red', null, 9000);
        if (!green) info += ' the light stays red';
        await setCycle(page, run, 220);
      }
      await page.waitForTimeout(250);
    }
    info += ` reds=${reds}`;
  } else if (level >= 3) {
    const st = await trainState(page);
    const stops = [st.goal];
    const wrong = st.ats.find((a) => a < st.goal);
    if (wrongFirst && wrong !== undefined) stops.unshift(wrong);
    for (const at of stops) {
      await trainAt(page, at);
      await setLook(page, look);
      if (at !== st.goal) {
        await page.waitForTimeout(2600);
        const goOn = (await score(page, 'train')) === before;
        info += goOn ? ' wrong station: on' : ' the round ended at a wrong station';
        await setCycle(page, run, 220);
      }
    }
  }
  const ended = await scoreChange(page, 'train', before, 25000);
  await setLook(page, look);
  return { ok: ended && !info.includes('ended') && !info.includes('stays'), info: `${ended ? '' : 'the round does not end'}${info}` };
}

/** The look with the hands of the players in `who` down, under the drums. */
function drumRest(look, who) {
  let l = look;
  for (const i of who) {
    const pose = toPoints(look.poses[i], look.w, look.h);
    const size = bodySize(pose);
    const neck = neckOf(pose);
    l = moveHands(l, i, { left: { x: neck.x + size * 0.3, y: neck.y + size * 2.2 }, right: { x: neck.x - size * 0.3, y: neck.y + size * 2.2 } });
  }
  return l;
}

/** The places of the drums of each player in `who`, in the camera picture: the kit nearest to the neck. */
async function drumPlaces(page, look, who) {
  const { kits, W, H } = await page.evaluate(() => {
    const s = document.querySelector('.body-stage').getBoundingClientRect();
    const list = [...document.querySelectorAll('.dr-kit:not(.is-hidden)')].map((k) => Object.fromEntries([...k.querySelectorAll('.dr-drum:not(.is-off)')].map((d) => {
      const b = d.getBoundingClientRect();
      return [d.dataset.drum, { x: b.left + b.width / 2 - s.left, y: b.top + b.height / 2 - s.top }];
    })));
    return { kits: list, W: s.width, H: s.height };
  });
  const box = coverBox(look.w, look.h, W, H);
  const cam = (p) => ({ x: look.w - (p.x - box.ox) / box.s, y: (p.y - box.oy) / box.s });
  return who.map((i) => {
    const neck = neckOf(toPoints(look.poses[i], look.w, look.h));
    let best = null;
    let near = Infinity;
    for (const k of kits) {
      const a = cam(k.left);
      const b = cam(k.right);
      const d = Math.abs((a.x + b.x) / 2 - neck.x);
      if (d < near) { near = d; best = k; }
    }
    return Object.fromEntries(Object.entries(best || {}).map(([pad, at]) => [pad, cam(at)]));
  });
}

/** The players in `who` hit a pad (a hand goes into the drum, and then down again). */
async function drumHit(page, rest, places, who, pad) {
  let l = rest;
  who.forEach((i, n) => { l = moveHands(l, i, { [pad === 'left' ? 'left' : 'right']: places[n][pad] }); });
  await setLook(page, l);
  await page.waitForTimeout(280);
  await setLook(page, rest);
  await page.waitForTimeout(280);
}

/**
 * One round of Trống lân: at level 1 the players hit the drums until the lion dances. At higher
 * levels they play the beat of Sỏi (with wrongFirst, first a wrong drum).
 */
async function drumRound(page, look, who, level, { wrongFirst = false } = {}) {
  const rest = drumRest(look, who);
  await setLook(page, rest);
  const on = await until(page, () => document.querySelector('.dr-scene')?.dataset.on === '1', null, 30000);
  if (!on) return { ok: false, info: 'the drums do not start' };
  const before = await score(page, 'drum');
  await page.waitForTimeout(300);
  const places = await drumPlaces(page, look, who);
  let info = '';
  if (level === 1) {
    let hits = 0;
    for (; hits < 40 && (await score(page, 'drum')) === before; hits++) await drumHit(page, rest, places, who, hits % 2 ? 'right' : 'left');
    info += ` hits=${hits}`;
  } else {
    const beat = (await page.$eval('.dr-scene', (s) => s.dataset.beat)).split(',');
    info += ` beat=${beat.join('-')}`;
    if (wrongFirst) {
      await drumHit(page, rest, places, who, beat[0] === 'left' ? 'right' : 'left');
      const shook = await page.locator('.dr-mark.is-miss').count();
      info += shook ? ' wrong: shake' : ' wrong: no shake';
      await page.waitForTimeout(500);
    }
    for (const pad of beat) await drumHit(page, rest, places, who, pad);
  }
  const ended = await scoreChange(page, 'drum', before, 8000);
  await setLook(page, look);
  return { ok: ended && !info.includes('no shake'), info: `${ended ? '' : 'the round does not end'}${info}` };
}

/** The looks of the players in `who` with the hands on a path: path(t) gives the place of each hand in body sizes from the neck, as on the screen. */
function onPath(look, who, path, seconds) {
  const n = Math.max(2, Math.round(seconds / 0.05));
  return Array.from({ length: n }, (_, j) => who.reduce((l, i) => {
    const pose = toPoints(l.poses[i], l.w, l.h);
    const size = bodySize(pose);
    const neck = neckOf(pose);
    // The picture of the camera is not a mirror.
    const cam = (p) => ({ x: neck.x - p.x * size, y: neck.y + p.y * size });
    const at = path((j / n) * seconds);
    return moveHands(l, i, { left: cam(at.left), right: cam(at.right) });
  }, look));
}

/** How a child plays an instrument in the air: [the path of the hands, the time of one turn]. */
function bandPath(kind, { pace, pitch }) {
  const high = pitch !== 'low';
  const wave = (t, T) => Math.sin((2 * Math.PI * t) / T);
  if (kind === 'violin' || kind === 'co') {
    const [wide, T] = pace === 'slow' ? [0.8, 2.6] : [1.2, 0.8];
    const left = { x: kind === 'co' ? -0.5 : -1.5, y: noteHeight(kind, high ? 5 : 0) };
    return [(t) => ({ left, right: { x: 0.75 + (wide / 2) * wave(t, T), y: kind === 'co' ? 1.3 : 0.8 } }), T];
  }
  // The guitar: down, a rest, up, a rest. The drums and the t'rưng: up, down, and up again.
  const T = pace === 'slow' ? 0.9 : 0.35;
  if (kind === 'guitar') {
    const y = (t) => { const k = Math.min(1, (t % T) / 0.15); return 1.2 + (Math.floor(t / T) % 2 ? 0.4 - 0.8 * k : -0.4 + 0.8 * k); };
    return [(t) => ({ left: { x: -1.5, y: noteHeight(kind, high ? 5 : 0) }, right: { x: 0.2, y: y(t) } }), 2 * T];
  }
  const side = high ? 'right' : 'left';
  const way = high ? 1 : -1;
  const [x, top, low] = kind === 'drums' ? [1.45, -0.3, 0.9] : [TRUNG.wide * 0.4, 0.1, 1.1];
  const rest = { left: { x: -0.7, y: 0.2 }, right: { x: 0.7, y: 0.2 } };
  return [(t) => ({ ...rest, [side]: { x: way * x, y: t < 0.2 ? low : top } }), T];
}

/**
 * One round of Ban nhạc tí hon. The players in `who` take the instrument `kind` with a hand in the ring over the head,
 * and play what Sỏi asks for. With wrongFirst, the first music is not what Sỏi asked for.
 */
async function bandRound(page, look, who, kind, { wrongFirst = false } = {}) {
  const on = await until(page, () => document.querySelector('.bn-scene')?.dataset.on === '1', null, 40000);
  if (!on) return { ok: false, info: 'the band does not start' };
  const kindNow = () => page.$eval('.bn-kit:not(.is-hidden)', (k) => k.dataset.kind);
  let swaps = 0;
  for (; swaps < KINDS.length && (await kindNow()) !== kind; swaps++) {
    const was = await kindNow();
    const rest = { x: 0.6, y: 2.6 };
    await setCycle(page, onPath(look, who, () => ({ left: { x: -0.6, y: 2.6 }, right: { x: SWAP.x, y: SWAP.y } }), 0.1), 50);
    await until(page, (k) => document.querySelector('.bn-kit:not(.is-hidden)').dataset.kind !== k, was, 4000);
    await setCycle(page, onPath(look, who, () => ({ left: { x: -0.6, y: 2.6 }, right: rest }), 0.1), 50);
    await page.waitForTimeout(400);
  }
  const took = (await kindNow()) === kind;
  const before = await score(page, 'band');
  const state = () => page.evaluate(() => { const d = document.querySelector('.bn-scene').dataset; return { on: d.on, task: d.task, got: Number(d.got) }; });
  const list = [];
  let info = '';
  const end = Date.now() + 90000;
  let shown = false;
  while (Date.now() < end && (await score(page, 'band')) === before) {
    const { on: now, task } = await state();
    if (now !== '1') { await page.waitForTimeout(150); continue; }
    const want = { pace: /fast/.test(task) ? 'fast' : /slow/.test(task) ? 'slow' : '', pitch: /high/i.test(task) ? 'high' : /low/i.test(task.replace('slow', '')) ? 'low' : '' };
    if (wrongFirst && !list.length) {
      const other = { pace: want.pace && (want.pace === 'fast' ? 'slow' : 'fast'), pitch: want.pitch && (want.pitch === 'high' ? 'low' : 'high') };
      const [path, T] = bandPath(kind, other);
      await setCycle(page, onPath(look, who, path, T), 50);
      const { got: start } = await state();
      await page.waitForTimeout(2600);
      const got = (await state()).got - start;
      info += ` wrong: ${got}%`;
      if (got > 12) info += ' (counts)';
    }
    const [path, T] = bandPath(kind, want);
    await setCycle(page, onPath(look, who, path, T), 50);
    list.push(task);
    const s0 = Date.now();
    await page.waitForTimeout(900);
    if (!shown) { shown = true; await shot(page, `band-${kind}-${who.length}-${task}-${page.viewportSize().width}x${page.viewportSize().height}`); }
    await until(page, (k) => { const d = document.querySelector('.bn-scene').dataset; return d.on !== '1' || d.task !== k; }, task, 30000);
    info += ` ${task} ${((Date.now() - s0) / 1000).toFixed(1)}s`;
  }
  const ended = (await score(page, 'band')) !== before;
  await setLook(page, look);
  return { ok: ended && took && !info.includes('counts'), info: `${kind}${took ? '' : ' (no change)'} swaps=${swaps}${info}${ended ? '' : ' the round does not end'}` };
}

/**
 * Tap the "Play with touch" button. The button can be in the page before the guide shows it, so
 * the tool waits until the button is visible.
 */
async function playByTouch(page) {
  const button = page.locator('.body-touch').first();
  await button.waitFor({ state: 'visible', timeout: 15000 });
  const b = await button.boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
}

/** How the camera picture is on the stage now: a function from a place on the stage to camera pixels. */
async function stageToCamera(page, look) {
  const { W, H } = await page.$eval('.body-stage', (s) => ({ W: s.clientWidth, H: s.clientHeight }));
  const box = coverBox(look.w, look.h, W, H);
  return { W, H, s: box.s, cam: (p) => ({ x: look.w - (p.x - box.ox) / box.s, y: (p.y - box.oy) / box.s }) };
}

/** The neck and the body size of player i in the camera picture. */
function bodyOf(look, i) {
  const pose = toPoints(look.poses[i], look.w, look.h);
  return { neck: neckOf(pose), size: bodySize(pose) };
}

/**
 * Children that walk to the side. Each call of step() moves player i nearer to a place (a camera x),
 * at the speed of a child that steps (4 body sizes each second). On a slow computer a step is not more
 * than 1.2 body sizes: after a longer jump, the game takes the child for a new child.
 * look() gives the look with all the players at their places.
 */
function walkers(base) {
  const dx = base.poses.map(() => 0);
  const last = base.poses.map(() => 0);
  return {
    step(i, x) {
      const { neck, size } = bodyOf(base, i);
      const d = x - (neck.x + dx[i]);
      const dt = Math.min(0.3, (Date.now() - last[i]) / 1000);
      last[i] = Date.now();
      dx[i] += Math.sign(d) * Math.min(Math.abs(d), size * 4 * dt);
      return Math.abs(x - (neck.x + dx[i]));
    },
    look: () => dx.reduce((l, d, i) => shifted(l, i, d / base.w), base),
  };
}

/**
 * One round of Hứng trái cây: the player nearest to a needed fruit steps under it. When only fruit
 * that is not on the list falls, the players step away. With wrongFirst, they first catch a wrong one.
 */
async function fruitRound(page, look, who, { wrongFirst = false } = {}) {
  const on = await until(page, () => document.querySelector('.fr-scene')?.dataset.on === '1', null, 40000);
  if (!on) return { ok: false, info: 'the fruit does not start' };
  const before = await score(page, 'fruit');
  const { cam, W } = await stageToCamera(page, look);
  const walk = walkers(look);
  let wrong = !wrongFirst;
  let early = false;
  const end = Date.now() + 90000;
  while (Date.now() < end && (await score(page, 'fruit')) === before) {
    const { fruits, out, full } = await page.evaluate(() => ({
      fruits: [...document.querySelectorAll('.fr-fruit[data-state="fall"]')].map((n) => ({ x: Number(n.dataset.x), y: n.getBoundingClientRect().top, needed: n.dataset.needed === '1' })),
      out: document.querySelectorAll('.fr-fruit[data-state="out"]').length,
      full: document.querySelectorAll('.fr-slot.is-full').length,
    }));
    if (!wrong && out) {
      wrong = true;
      early = full > 0;
    }
    const want = fruits.filter((f) => f.needed === wrong).sort((a, b) => b.y - a.y);
    const bad = fruits.filter((f) => f.needed !== wrong).sort((a, b) => b.y - a.y)[0];
    // Before the wrong fruit is in the basket, a needed fruit that is lower must first fall on the ground.
    const avoid = bad && (!want.length || (!wrong && bad.y > want[0].y));
    const places = who.map((i) => ({ i, x: bodyOf(walk.look(), i).neck.x }));
    if (want.length && !avoid) {
      const x = cam({ x: want[0].x, y: 0 }).x;
      places.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
      walk.step(places[0].i, x);
    } else if (avoid) {
      // Step out of the way: to the other side of the stage.
      const x = cam({ x: bad.x > W / 2 ? W * 0.2 : W * 0.8, y: 0 }).x;
      for (const q of places) walk.step(q.i, x);
    }
    await setLook(page, walk.look());
    await page.waitForTimeout(90);
  }
  const ended = (await score(page, 'fruit')) !== before;
  await setLook(page, look);
  return { ok: ended && wrong && !early, info: `${ended ? '' : 'the round does not end'}${wrongFirst ? ` wrong fruit: ${wrong ? (early ? 'after a good one' : 'out') : 'never'}` : ''}` };
}

/** The look with the hands of player i: how far out from the neck, and how high (body sizes). */
function arms(look, i, left, right) {
  const { neck, size } = bodyOf(look, i);
  return moveHands(look, i, { left: { x: neck.x + left[0] * size, y: neck.y - left[1] * size }, right: { x: neck.x - right[0] * size, y: neck.y - right[1] * size } });
}

/**
 * One round of Thả diều: the players in `who` lean as an airplane to steer their kites to the next
 * star. With wrongFirst, the first kite goes to a wrong star and stays there.
 */
async function kiteRound(page, look, who, { wrongFirst = false } = {}) {
  const on = await until(page, () => document.querySelector('.kt-scene')?.dataset.on === '1', null, 40000);
  if (!on) return { ok: false, info: 'the kites do not start' };
  const before = await score(page, 'kite');
  let wrong = !wrongFirst;
  let early = false;
  let full = 0;
  const one = (v) => Math.min(1, Math.max(-1, v));
  const end = Date.now() + 90000;
  while (Date.now() < end && (await score(page, 'kite')) === before) {
    const st = await page.evaluate(() => {
      const at = (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
      const scene = document.querySelector('.kt-scene');
      const next = scene.dataset.next;
      return {
        W: scene.clientWidth,
        H: scene.clientHeight,
        wobble: document.querySelectorAll('.kt-star.is-wobble').length,
        full: document.querySelectorAll('.kt-slot.is-full').length,
        kites: [...document.querySelectorAll('.kt-kite:not(.is-hidden)')].map(at),
        stars: [...document.querySelectorAll('.kt-star:not(.is-got)')].map((n) => ({ ...at(n), next: !next || n.dataset.value === next })),
      };
    });
    // On its way, the kite can fly over the correct star. But a wrong star must not count.
    if (!wrong && st.wobble) {
      wrong = true;
      early = st.full > full;
    }
    full = st.full;
    let l = look;
    who.forEach((i, k) => {
      const kite = st.kites[k];
      const stars = st.stars.filter((x) => x.next === wrong);
      if (!kite || !stars.length) return;
      const to = stars.sort((a, b) => Math.hypot(a.x - kite.x, a.y - kite.y) - Math.hypot(b.x - kite.x, b.y - kite.y))[Math.min(k, stars.length - 1)];
      const x = one((to.x - kite.x) / (st.W * 0.16));
      const y = one((kite.y - to.y) / (st.H * 0.16));
      // To the left: the left hand down, and the right hand up.
      l = arms(l, i, [1.7, y * 1.1 + x * 0.75], [1.7, y * 1.1 - x * 0.75]);
    });
    await setLook(page, l);
    await page.waitForTimeout(90);
  }
  const ended = (await score(page, 'kite')) !== before;
  await setLook(page, look);
  return { ok: ended && wrong && !early, info: `${ended ? '' : 'the round does not end'}${wrongFirst ? ` wrong star: ${wrong && !early ? 'shake' : 'no shake'}` : ''}` };
}

/**
 * One flight of Ông Táo về trời: the arms go up, the arms steer the carps to the lanterns, the arms go up again at the gate, and
 * then the arms steer the dragons to the stars. The players in `who` fly. The end is the laugh of Ngọc Hoàng.
 */
async function flight(page, look, who, size) {
  const phase = () => page.evaluate(() => document.querySelector('.ta-scene').dataset.phase), is = (name, timeout) => until(page, (n) => document.querySelector('.ta-scene').dataset.phase === n, name, timeout);
  const up = () => setLook(page, who.reduce((l, i) => arms(l, i, [0.35, 1.7], [0.35, 1.7]), look)), one = (v) => Math.min(1, Math.max(-1, v)), seen = [];
  if (!(await until(page, () => document.querySelector('.ta-scene.is-on')?.dataset.mode === 'camera', null, 12000))) return { ok: false, info: 'the flight does not start' };
  await page.waitForTimeout(500);
  await shot(page, `tao-river-${size}`);
  await up();
  if (!(await is('sky', 6000))) return { ok: false, info: 'the carps do not jump' };
  const steer = async (from) => {
    const st = await page.evaluate(() => { const n = document.querySelector('.ta-target'); return { W: innerWidth, H: innerHeight, carps: n.carps, fly: n.fly, to: n.classList.contains('is-hidden') ? null : n.at }; });
    seen.push(st.carps.length);
    await setLook(page, who.reduce((l, i, k) => {
      const carp = st.carps[k];
      // Each child goes to an own lantern.
      const to = st.fly[k % Math.max(1, st.fly.length)] || st.to;
      if (!carp || !to) return arms(l, i, [1.7, 0], [1.7, 0]);
      const x = one((to.x - carp.x) / (st.W * 0.14)), y = one((carp.y - to.y) / (st.H * 0.16));
      return arms(l, i, [1.7, y * 1.1 + x * 0.75], [1.7, y * 1.1 - x * 0.75]);
    }, look));
    await page.waitForTimeout(100);
    return (await phase()) === from;
  };
  const fly = async (from, ms, name) => { let on = true; for (const end = Date.now() + ms, half = Date.now() + 4500; on && Date.now() < end;) { on = await steer(from); if (name && Date.now() > half) { await shot(page, name); name = null; } } return !on; };
  if (!(await fly('sky', 60000, `tao-sky-${size}`))) return { ok: false, info: `the lanterns stay in the sky: ${await page.evaluate(() => document.querySelector('.ta-scene').dataset.done)}` };
  await page.waitForTimeout(2500);
  await up();
  if (!(await is('stars', 9000))) return { ok: false, info: 'the carps do not go through the gate' };
  if (!(await fly('stars', 60000, `tao-stars-${size}`))) return { ok: false, info: 'the way of stars does not end' };
  const end = await until(page, () => document.querySelector('.ta-again:not(.is-hidden)'), null, 40000);
  await shot(page, `tao-end-${size}`);
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('coine.tao') || '{}')[2027]);
  return { ok: end && data?.flights === 1 && data.told.length === 5 && Math.max(...seen) === who.length, info: `end=${end} told=${data?.told} carps=${Math.max(...seen)}` };
}
const taoPage = async (size, look, camera = 'fake') => {
  const p = await bodyPage(size, { game: 'tao', camera, day: '2027-01-31' });
  if (camera === 'fake') await setLook(p.page, look);
  return p;
};

/**
 * One round of Đá cầu: the player nearest to the place where the shuttlecock comes down steps there
 * and hits it with the part that Sỏi says. With wrongFirst, first with a wrong part. With missFirst,
 * the players first let it fall on the ground.
 */
async function cauRound(page, look, who, { wrongFirst = false, missFirst = false } = {}) {
  const rest = drumRest(look, who);
  await setLook(page, rest);
  const on = await until(page, () => document.querySelector('.cq-scene')?.dataset.on === '1', null, 40000);
  if (!on) return { ok: false, info: 'the shuttlecock does not start' };
  const before = await score(page, 'cau');
  let info = '';
  const { cam, H, W } = await stageToCamera(page, look);
  const walk = walkers(rest);
  if (missFirst) {
    // The shuttlecock comes down near the child, thus the child steps to the other side of the stage.
    const state = () => page.evaluate(() => {
      const s = document.querySelector('.body-stage').getBoundingClientRect();
      const n = document.querySelector('.cq-cau').getBoundingClientRect();
      return { x: n.left + n.width / 2 - s.left, phase: document.querySelector('.cq-scene').dataset.phase };
    });
    let fell = false;
    for (const stop = Date.now() + 20000; !fell && Date.now() < stop;) {
      const c = await state();
      fell = c.phase === 'rest';
      walk.step(who[0], cam({ x: c.x > W / 2 ? W * 0.12 : W * 0.88, y: 0 }).x);
      await setLook(page, walk.look());
      await page.waitForTimeout(70);
    }
    const again = fell && await until(page, () => document.querySelector('.cq-scene').dataset.phase === 'down', null, 5000);
    info += again ? ' on the ground: again' : ` on the ground: STOP (${fell ? 'no new throw' : 'did not fall'})`;
  }
  let wrong = !wrongFirst;
  let counts = false;
  let want = '';
  let done = 0;
  const hitters = new Set();
  const end = Date.now() + 120000;
  while (Date.now() < end && (await score(page, 'cau')) === before) {
    const c = await page.evaluate(() => {
      const s = document.querySelector('.body-stage').getBoundingClientRect();
      const n = document.querySelector('.cq-cau');
      const r = n.getBoundingClientRect();
      const d = document.querySelector('.cq-scene').dataset;
      const part = n.dataset.part || '';
      // The tool sees each hit one time.
      delete n.dataset.part;
      return { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top, phase: d.phase, want: d.want, done: Number(d.done), part };
    });
    if (!wrong && c.part) {
      // The shuttlecock goes up now. Only the part that Sỏi said counts. It can be that the right part
      // touches it first, on the way. Then the wrong part comes at the next hit.
      await page.waitForTimeout(300);
      const now = await page.$eval('.cq-scene', (x) => Number(x.dataset.done));
      const right = isPart(want, c.part);
      wrong = !right;
      counts = counts || now !== done + (right ? 1 : 0);
      if (counts) info += ` (Sỏi said ${want}, hit with ${c.part}: ${done} to ${now})`;
      done = now;
      continue;
    }
    want = c.want;
    done = c.done;
    let part = c.want || (c.done % 2 ? 'head' : 'hand');
    // When Sỏi says the leg, the head does not stop the shuttlecock: thus a hand is the wrong part.
    if (!wrong) part = c.want.endsWith('and') ? 'head' : 'hand';
    const at = cam(c);
    // The children hit in turn. For a hand or a leg, the child stands beside it.
    const near = who[c.done % who.length];
    const { size } = bodyOf(look, near);
    const side = part === 'leftHand' ? 1 : part === 'rightHand' ? -1 : 0;
    const beside = side || (part === 'hand' || part === 'leg' ? (at.x > look.w / 2 ? 1 : -1) : 0);
    // The test person stands with the legs wide apart, thus the knee is also beside the body.
    // For a wrong hand, the child stands farther away, so that the head does not touch first.
    const far = size * (wrong ? 1.2 : 1.6);
    walk.step(near, at.x - beside * far);
    let l = walk.look();
    if (c.phase === 'down') {
      hitters.add(near);
      const { neck } = bodyOf(l, near);
      if (beside && part !== 'leg' && (c.y > H * 0.3 || !wrong) && at.y > neck.y - size * 1.5) l = moveHands(l, near, { [beside > 0 ? 'left' : 'right']: { x: neck.x + beside * far, y: Math.min(at.y, neck.y + size) } });
      if (part === 'leg') l = liftLeg(l, near, beside > 0 ? 'left' : 'right');
    }
    await setLook(page, l);
    await page.waitForTimeout(80);
  }
  const ended = (await score(page, 'cau')) !== before;
  await setLook(page, look);
  if (wrongFirst) info += ` wrong part: ${counts ? 'COUNT' : wrong ? 'no count' : 'never'}`;
  if (who.length > 1) info += ` hitters=${hitters.size}`;
  return { ok: ended && wrong && !counts && !info.includes('STOP'), info: `${ended ? '' : 'the round does not end'}${info}` };
}

/** Play Ban nhạc tí hon with a finger until the round ends. */
async function bandByTouch(page, kind, ended, size) {
  const kindNow = () => page.$eval('.bn-kit', (k) => k.dataset.kind);
  for (let i = 0; i < KINDS.length && (await kindNow()) !== kind; i++) { await tapOn(page, '.bn-swap-btn'); await page.waitForTimeout(250); }
  const took = await kindNow();
  const s = await page.locator('.bn-scene').boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const end = Date.now() + 90000;
  let n = 0;
  while (Date.now() < end && !(await ended())) {
    const start = Date.now();
    const { on, task } = await page.$eval('.bn-scene', (d) => ({ on: d.dataset.on, task: d.dataset.task }));
    if (on !== '1') { await page.waitForTimeout(150); continue; }
    const slow = /slow/.test(task);
    const high = /high/i.test(task);
    n++;
    if (kind === 'drums' || kind === 'trung') {
      const b = await page.locator(kind === 'drums' ? (high ? '.bn-right' : '.bn-left') : `.bn-tube[data-tube="${high ? 4 : 1}"]`).boundingBox();
      await touch('touchStart', b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForTimeout(60);
      if (n === 3) await shot(page, `band-touch-${kind}-${size}`);
      await touch('touchEnd');
      // The time of one beat, also when the computer is slow.
      await page.waitForTimeout(Math.max(20, (slow ? 880 : 260) - (Date.now() - start)));
      continue;
    }
    // Guitar: up and down at the left (low) or at the right (high). The bows: from side to side, high or low on the screen.
    const flat = kind !== 'guitar';
    const place = kind === 'co' ? !high : high;
    const at = (k) => (flat ? [s.x + s.width * (0.5 + 0.3 * k), s.y + s.height * (place ? 0.2 : 0.8)] : [s.x + s.width * (high ? 0.85 : 0.2), s.y + s.height * (0.5 + 0.2 * k)]);
    const T = slow ? 4.5 : 1;
    await touch('touchStart', ...at(0));
    const t0 = Date.now();
    while (Date.now() - t0 < 2500) {
      await touch('touchMove', ...at(Math.sin((2 * Math.PI * (Date.now() - t0)) / 1000 / T)));
      await page.waitForTimeout(16);
      if (n === 1 && Date.now() - t0 > 1200) { n++; await shot(page, `band-touch-${kind}-${size}`); }
    }
    await touch('touchEnd');
  }
  return `${took} turns=${n}`;
}

/**
 * The camera button of the browser: 'none', 'ok', or the problem. The browser ignores the taps when
 * something covers the button, also a shadow. This uses the same test as the browser.
 */
function askButton(page) {
  return page.evaluate(() => new Promise((ok) => {
    const node = document.querySelector('.camera-btn');
    if (!node) {
      ok('none');
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      io.disconnect();
      const { width, height } = e.boundingClientRect;
      const low = innerHeight < 560 ? 76 : 80;
      ok(!e.isVisible ? 'covered' : height < low || width < 80 ? `small ${Math.round(width)}x${Math.round(height)}` : 'ok');
    }, { trackVisibility: true, delay: 100 });
    io.observe(node);
  }));
}

/** Tap the middle of an element. */
async function tapOn(page, selector) {
  const r = await page.locator(selector).first().boundingBox();
  if (r) await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
}

/** One round of a game with one child in front of the camera. */
async function oneRound(size, game, level, step, play) {
  const { ctx, page, errors } = await bodyPage(size, { game, level, step });
  await setLook(page, POSES.one);
  const started = await pastSetup(page);
  const r = started ? await play(page) : { ok: false, info: 'no start' };
  await shot(page, `${game}-L${level}.${step}-${size}`);
  await ctx.close();
  return { ok: r.ok && !errors.length, info: `L${level}.${step} ${r.info} ${errors.join(' | ')}` };
}

/** One round of a game with two children. `things` finds one thing of the game for each child. */
async function pairRound(size, game, level, things, play) {
  const { ctx, page, errors } = await bodyPage(size, { game, level });
  await setLook(page, POSES.two);
  const started = await pastSetup(page);
  const r = started ? await play(page) : { ok: false, info: 'no start' };
  // At the end of a round, the test bodies jump back to their first places. No child can do that, and for up to one
  // second the app shows the old places and the new places. So there must be two children for longer than that.
  await page.evaluate(() => { window.__twoSince = 0; });
  const stay = await until(page, (sel) => {
    const now = performance.now();
    if (document.querySelectorAll(sel).length !== 2) window.__twoSince = 0;
    else window.__twoSince ||= now;
    return window.__twoSince && now - window.__twoSince > 1500;
  }, things, 8000);
  const count = await page.locator(things).count();
  await shot(page, `${game}-two-${size}`);
  await ctx.close();
  return { ok: r.ok && stay && count === 2 && !errors.length, info: `children=${count} ${r.info} ${errors.join(' | ')}` };
}

/** One round of a game with touch. play(page, ended) plays until ended() is true. */
async function touchRound(size, game, level, scene, play) {
  const { ctx, page, errors } = await bodyPage(size, { game, camera: 'none', level });
  await playByTouch(page);
  const on = await until(page, (s) => document.querySelector(s)?.dataset.on === '1', scene, 40000);
  const before = await score(page, game);
  const info = on ? await play(page, async () => (await score(page, game)) !== before) : 'no start';
  const up = await scoreChange(page, game, before, 8000);
  await ctx.close();
  return { ok: on && up && !errors.length, info: `touch: ${info} up=${up} ${errors.join(' | ')}` };
}

// ---- Đảo tuyết ----

/** An island for the test: three rabbits in a row between the tree and Sỏi. A chain has the tree and 4 friends. */
const rabbits = (...cells) => cells.reduce((s, [x, y]) => put(s, 'rabbit', x, y), { ...newSnow(), waiting: 0, got: ['penguin', 'lantern', 'rabbit'], cells: {} });
const ISLAND = rabbits([8, 11], [8, 12], [9, 12]);
/** Two rabbits in the middle of the screen, for two children. */
const PAIR = { wide: [[9, 12], [12, 9]], high: [[11, 13], [13, 11]] };
/** Two free cells that are in the view of each screen. */
const FREE = [9, 12];
const OTHER = [12, 9];

const snowState = (page) => page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('coine.snow') || 'null'), scene = document.querySelector('.sn-scene');
  return { ...s, things: Object.values(s?.cells || {}).flat().map((t) => t.id).sort().join(' '), tool: scene?.dataset.tool, carry: scene?.dataset.carry, thrown: Number(scene?.dataset.thrown || 0), chain: Number(scene?.dataset.chain || 0) };
});

/** The place on the screen of a point of the island (see toScreen in js/logic/snow.js). */
const islandAt = (page, q) => page.evaluate((p) => {
  const w = document.querySelector('.sn-world').getBoundingClientRect(), t = parseFloat(document.querySelector('.sn-scene').style.getPropertyValue('--t'));
  return { x: w.left + p.x * t, y: w.top + p.y * t };
}, q);
const middle = async (page, selector) => {
  // The thing can go away while the hand comes, for example when the eraser is quick.
  const r = await page.locator(selector).first().boundingBox({ timeout: 1500 }).catch(() => null);
  return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};

/** The hands of the players in `who`. goTo() moves the pointer of a player to a place on the screen, as a child does: look at the pointer, then move the hand. */
function snowHands(page, look, who) {
  const at = who.map((i) => {
    const pose = toPoints(look.poses[i], look.w, look.h), size = bodySize(pose), neck = neckOf(pose);
    // The right hand is up. The left hand is down.
    return { size, neck, right: { x: neck.x - size * 0.9, y: neck.y }, left: { x: neck.x + size * 0.7, y: neck.y + size * 1.9 } };
  });
  const show = () => setLook(page, at.reduce((l, h, k) => moveHands(l, who[k], { left: h.left, right: h.right }), look));
  const pointer = (k) => page.evaluate((n) => {
    const h = document.querySelectorAll('.sn-hand')[n];
    if (!h || h.classList.contains('is-hidden')) return null;
    const r = h.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, W: innerWidth, H: innerHeight };
  }, k);
  /** Wait until the pointer stops. On a slow computer it needs more time to follow the hand. */
  const still = async (k) => {
    await page.waitForTimeout(300);
    for (let i = 0, was = await pointer(k); was && i < 10; i++) {
      await page.waitForTimeout(110);
      const now = await pointer(k);
      if (!now || Math.hypot(now.x - was.x, now.y - was.y) < 3) return;
      was = now;
    }
  };
  return {
    at, show, pointer,
    async goTo(k, target, near = 14) {
      await show();
      await until(page, (n) => document.querySelectorAll('.sn-hand')[n]?.classList.contains('is-hidden') === false, k, 6000);
      for (let i = 0; i < 9; i++) {
        const p = await pointer(k), to = typeof target === 'function' ? await target() : target;
        if (!p || !to) return false;
        if (Math.hypot(to.x - p.x, to.y - p.y) < near) return true;
        at[k].right.x -= ((to.x - p.x) / p.W) * 2 * at[k].size * 0.8;
        at[k].right.y += ((to.y - p.y) / p.H) * at[k].size * 1.3;
        await show();
        await still(k);
      }
      return false;
    },
    /** The left hand goes up quickly, then down again. */
    async toss(k) {
      const down = { ...at[k].left };
      at[k].left = { x: down.x, y: at[k].neck.y + at[k].size * 1.1 };
      await show();
      await page.waitForTimeout(300);
      at[k].left = { x: down.x, y: at[k].neck.y - at[k].size * 0.2 };
      await show();
      await page.waitForTimeout(350);
      at[k].left = down;
      await show();
    },
  };
}
const snowPage = async (size, data, camera = 'fake') => {
  const p = await bodyPage(size, { game: 'snow', camera, data: { snow: data } });
  if (camera === 'fake') await setLook(p.page, POSES.one);
  return p;
};
/** Wait until the number of the things on the island is not `was`. */
const dropped = (page, was) => until(page, (n) => Object.values(JSON.parse(localStorage.getItem('coine.snow')).cells).flat().length !== n, was, 6000);
const emptyHand = (page) => until(page, () => !document.querySelector('.sn-scene').dataset.carry, null, 6000);
/** Where the view of the island is, in pixels. */
const viewAt = (page) => page.evaluate(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('.sn-world')).transform); return { x: m.e, y: m.f }; });


// ---- Cây mai Tết ----

/** A tree with only `left` leaves. */
const treeWith = (left) => ORDER.slice(0, SPOTS - left).reduce(pull, newTree());
/** The tree of Tết day: all the things are on it, and `left` flowers must open. */
function treeAtTet(left) {
  const tree = { ...treeWith(0), grown: 0, water: '2027-02-05', gifts: [...GIFTS], open: ORDER.slice(left) };
  return toHang(tree).reduce((t, id, i) => hang(t, id, ORDER[i * 5], ORDER), tree);
}
const tetState = (page) => page.evaluate(() => {
  const tree = JSON.parse(localStorage.getItem('coine.tet') || '{}')[2027];
  return { ...document.querySelector('.tt-scene').dataset, grown: tree?.grown, water: tree?.water, gifts: tree?.gifts || [], hung: Object.keys(tree?.hung || {}) };
});
const phaseIs = (page, name, timeout = 9000) => until(page, (n) => document.querySelector('.tt-scene').dataset.phase === n, name, timeout);
const tetPage = async (size, tree, { day = '2027-01-22', camera = 'fake', look = POSES.one } = {}) => {
  const p = await bodyPage(size, { game: 'tet', camera, day, data: { tet: { 2027: tree } } });
  if (camera === 'fake') await setLook(p.page, look);
  return p;
};
/** The setup is over, and the hands work. */
const tetReady = async (page) => (await pastSetup(page)) && until(page, () => document.querySelector('.tt-scene.is-on')?.dataset.mode === 'camera', null, 12000);
/** The hands of the players over the tree. goTo() finds the place of the hand in the picture of the camera with the rules of the game. */
function tetHands(page, look) {
  const at = look.poses.map((_, i) => { const pose = toPoints(look.poses[i], look.w, look.h), size = bodySize(pose), neck = neckOf(pose); return { left: { x: neck.x + size * 0.7, y: neck.y + size * 1.9 }, right: { x: neck.x - size * 0.7, y: neck.y + size * 1.9 } }; });
  const now = () => at.reduce((l, h, i) => moveHands(l, i, h), look);
  return {
    async goTo(i, side, to, ms = 750) {
      if (!to) return false;
      const { W, H } = await page.evaluate(() => ({ W: innerWidth, H: innerHeight })), size = bodySize(toPoints(look.poses[i], look.w, look.h));
      for (let k = 0; k < 12; k++) {
        const h = pointers(toPoints(now().poses[i], look.w, look.h)).find((x) => x.side === side);
        at[i][side].x -= (to.x / W - h.u) * size * 0.8;
        at[i][side].y += (to.y / H - h.v) * size * 0.8;
      }
      await setLook(page, now());
      await page.waitForTimeout(ms);
      return true;
    },
    /** Both hands at a place of the body: right and down from the neck, in body sizes. */
    async both(i, left, right, ms = 750) {
      const pose = toPoints(look.poses[i], look.w, look.h), size = bodySize(pose), neck = neckOf(pose), to = ([x, y]) => ({ x: neck.x + x * size, y: neck.y + y * size });
      at[i] = { left: to(left), right: to(right) };
      await setLook(page, now());
      await page.waitForTimeout(ms);
    },
    async rest(i, side) { at[i][side] = { ...at[i][side], y: neckOf(toPoints(look.poses[i], look.w, look.h)).y + bodySize(toPoints(look.poses[i], look.w, look.h)) * 1.9 }; await setLook(page, now()); await page.waitForTimeout(500); },
  };
}
const leafAt = (page, nth = 0) => middle(page, `.tt-place[data-key^="spot-"] >> nth=${nth}`);

const lanPage = async (size, { day = '2027-02-06', camera = 'fake', look = POSES.one, days = [] } = {}) => {
  const p = await bodyPage(size, { game: 'lan', camera, day, data: { lan: { 2027: { days, danced: 0 } } } });
  if (camera === 'fake') await setLook(p.page, look); else await p.page.locator('.body-touch').first().click({ force: true });
  return p;
};
const lanReady = async (page) => (await pastSetup(page)) && until(page, () => document.querySelector('.la-scene.is-on')?.dataset.mode === 'camera', null, 12000);
const lanState = (page) => page.evaluate(() => ({ ...document.querySelector('.la-scene').dataset }));
const lanIs = (page, key, value, timeout = 9000) => until(page, ([k, v]) => document.querySelector('.la-scene').dataset[k] === String(v), [key, value], timeout);

/** The street of a child who already put this number of things. */
const streetWith = (n, open = false) => { const s = BOATS.flat().slice(0, n).reduce((q, id) => putThing(q, id, freeFor(q, id)[0]), newStreet()); return open ? cut(s) : s; };
const hoaPage = async (size, street, { day = '2027-01-24', camera = 'fake', look = POSES.one } = {}) => {
  const p = await bodyPage(size, { game: 'hoa', camera, day, data: { hoa: keepStreet(normalizeHoa(null), day, street, false) } });
  if (camera === 'fake') await setLook(p.page, look); else await p.page.locator('.body-touch').first().click({ force: true });
  return p;
};
const hoaReady = async (page) => (await pastSetup(page)) && until(page, () => document.querySelector('.ho-scene.is-on')?.dataset.mode === 'camera', null, 12000);
const hoaState = (page) => page.evaluate(() => ({ ...document.querySelector('.ho-scene').dataset, placed: JSON.parse(localStorage.getItem('coine.hoa') || '{}')[2027]?.placed || {} }));
const hoaNode = (page, key, nth = 0) => middle(page, `.ho-place[data-key^="${key}"] >> nth=${nth}`);
const thingsAre = (page, n, timeout = 6000) => until(page, (k) => Number(document.querySelector('.ho-scene').dataset.things) === k, n, timeout);
/** The boat is at the landing, with its things. */
const boatHere = (page) => until(page, () => document.querySelector('.ho-place[data-key^="cargo-"]'), null, 14000);

const NIGHT = '2027-02-05';
const nightPage = async (size, night, { camera = 'fake', look = POSES.one } = {}) => {
  const p = await bodyPage(size, { game: 'giaothua', camera, day: NIGHT, data: { nights: keepNight({}, NIGHT, night) } });
  if (camera === 'fake') await setLook(p.page, look); else await p.page.locator('.body-touch').first().click({ force: true });
  return p;
};
const nightReady = async (page) => (await pastSetup(page)) && until(page, () => document.querySelector('.gt-scene.is-on')?.dataset.mode === 'camera', null, 12000);
const nightState = (page) => page.evaluate(() => ({ ...document.querySelector('.gt-scene').dataset }));
const nightNode = (page, key) => middle(page, `.gt-place[data-key="${key}"]`);
const nightIs = (page, key, n, timeout = 8000) => until(page, ([k, v]) => document.querySelector('.gt-scene').dataset[k] === String(v), [key, n], timeout);
/** The family counts, and then the sky waits for the child. */
const skyOpen = async (page) => (await nightIs(page, 'phase', 'sky', 40000)) && nightIs(page, 'story', false, 12000);

/** A book at a page, in front of the camera. */
const bookPage = async (size, book, n, { camera = 'fake', look = POSES.one } = {}) => {
  const p = await bodyPage(size, { game: book, camera, press: '.bk-camera', data: { shelf: { [book]: { page: n - 1, read: 0 } } } });
  if (camera === 'fake') await setLook(p.page, look);
  return p;
};
const bookReady = async (page) => (await pastSetup(page)) && until(page, () => document.querySelector('.bk.is-camera') && !document.querySelector('.bk.is-turning'), null, 12000);
const bookOpen = (page) => page.locator('.bk-next:not(.is-off)').count();
const bookAt = (page, n, timeout = 6000) => until(page, (k) => document.querySelector('.bk')?.dataset.page === String(k) && !document.querySelector('.bk').classList.contains('is-turning'), n, timeout);
/** A hand takes the good thing and puts it at the good place, until the page is solved. */
async function bookByHand(page, hand, most = 30) {
  let moves = 0;
  for (; moves < most && !(await bookOpen(page)); moves++) {
    const thing = page.locator('.bk-tray [data-next]:not(:disabled)').first();
    if (await thing.count()) {
      await hand.goTo(0, 'right', await middle(page, '.bk-tray [data-next]'), 200);
      await until(page, () => document.querySelector('.bk-carry'), null, 5000);
      if (await page.locator('.bk-spot[data-next]').count()) await hand.goTo(0, 'right', await middle(page, '.bk-spot[data-next]'), 200);
      await until(page, () => !document.querySelector('.bk-carry'), null, 5000);
    } else if (await page.locator('.bk-spot[data-next]').count()) await hand.goTo(0, 'right', await middle(page, '.bk-spot[data-next]'), 1300);
    await page.waitForTimeout(500);
  }
  return moves;
}

const CHECKS = {
  // The books of the library with the camera: the magic of the two hands, a hand that takes and puts, and a computer with no camera.
  book: [
    // "Khắc nhập, khắc nhập!": the hands go apart and come together. Hands that stay together do nothing.
    async (size) => {
      const { ctx, page, errors } = await bookPage(size, 'tretram', 4), started = await bookReady(page), hand = tetHands(page, POSES.one);
      const count = () => page.evaluate(() => document.querySelectorAll('.pu-item').length);
      await hand.both(0, [0.15, 0.9], [-0.15, 0.9], 1500);
      const still = !(await bookOpen(page));
      let claps = 0;
      for (; claps < 14 && !(await bookOpen(page)); claps++) {
        await hand.both(0, [1.1, 0.8], [-1.1, 0.8], 500);
        await hand.both(0, [0.12, 0.9], [-0.12, 0.9], 1000);
        if (claps === 3) await shot(page, `book-magic-${size}`);
      }
      const solved = Boolean(await bookOpen(page)), items = await count();
      await ctx.close();
      return { ok: started && still && solved && claps >= 10 && claps < 13 && !errors.length, info: `still=${still} claps=${claps} solved=${solved} pictures=${items} ${errors.join(' | ')}` };
    },
    // A hand holds on a stone to take it, and on the jar to put it in. Then it holds on the arrow, and the next page opens.
    async (size) => {
      const { ctx, page, errors } = await bookPage(size, 'quakhat', 4), started = await bookReady(page), hand = tetHands(page, POSES.one);
      const moves = await bookByHand(page, hand), solved = Boolean(await bookOpen(page));
      await page.waitForTimeout(3000);
      await hand.goTo(0, 'right', await middle(page, '.bk-next'), 300);
      const next = await bookAt(page, 5);
      await shot(page, `book-hand-${size}`);
      await ctx.close();
      return { ok: started && solved && next && !errors.length, info: `moves=${moves} solved=${solved} next=${next} ${errors.join(' | ')}` };
    },
    // A book for older children: no things to take, and the places are near each other. The hand chooses the hour on the clock.
    async (size) => {
      const { ctx, page, errors } = await bookPage(size, 'langlieu', 3), started = await bookReady(page), hand = tetHands(page, POSES.one);
      const moves = await bookByHand(page, hand), solved = Boolean(await bookOpen(page));
      await shot(page, `book-clock-${size}`);
      await ctx.close();
      return { ok: started && solved && !errors.length, info: `moves=${moves} solved=${solved} ${errors.join(' | ')}` };
    },
    // Two places: a hand puts gold on the two sides of the pole.
    async (size) => {
      const { ctx, page, errors } = await bookPage(size, 'caykhe', 6), started = await bookReady(page), hand = tetHands(page, POSES.one);
      const moves = await bookByHand(page, hand), solved = Boolean(await bookOpen(page));
      await shot(page, `book-two-${size}`);
      // The camera button again: the book goes back to touch, at the same page.
      await page.locator('.bk-camera').click();
      const back = await until(page, () => document.querySelector('.bk') && !document.querySelector('.body-stage') && !document.querySelector('.bk.is-camera') && document.querySelector('.bk').dataset.page === '6', null, 5000);
      await ctx.close();
      return { ok: started && solved && back && !errors.length, info: `moves=${moves} solved=${solved} back=${back} ${errors.join(' | ')}` };
    },
    // No camera: the book tells it, and the child goes on with touch.
    async (size) => {
      const { ctx, page, errors } = await bookPage(size, 'quakhat', 4, { camera: 'none' });
      await page.locator('.body-touch').first().click({ force: true });
      const back = await until(page, () => document.querySelector('.bk') && !document.querySelector('.body-stage') && document.querySelector('.bk-tray [data-next]'), null, 6000);
      await page.locator('.bk-tray [data-next]').first().click();
      await page.waitForTimeout(900);
      await shot(page, `book-none-${size}`);
      await ctx.close();
      return { ok: back && !errors.length, info: `back=${back} ${errors.join(' | ')}` };
    },
  ],
  // Đêm giao thừa: a hand brings the wood to the fire and the cakes to the rack. The family counts, and the hand throws a firework.
  giaothua: [
    async (size) => {
      const { ctx, page, errors } = await nightPage(size, newNight()), started = await nightReady(page), hand = tetHands(page, POSES.one);
      for (const n of [1, 2, 3]) {
        await until(page, () => document.querySelector('.gt-place[data-key="logs"]'));
        await hand.goTo(0, 'right', await nightNode(page, 'logs'), 900);
        await hand.goTo(0, 'right', await nightNode(page, 'fire'), 900);
        if (!(await nightIs(page, 'logs', n, 3000))) break;
      }
      const boils = await until(page, () => document.querySelector('.gt-place[data-key="cake"]'), null, 15000);
      for (const n of [1, 2, 3, 4]) {
        await until(page, () => document.querySelector('.gt-place[data-key="cake"]'));
        await hand.goTo(0, 'right', await nightNode(page, 'cake'), 900);
        await hand.goTo(0, 'right', await nightNode(page, 'hook'), 1000);
        if (n === 2) await shot(page, `giaothua-cakes-${size}`);
        if (!(await nightIs(page, 'cakes', n, 3000))) break;
      }
      await hand.rest(0, 'right');
      const sky = await skyOpen(page), size0 = page.viewportSize();
      await hand.goTo(0, 'right', { x: size0.width * 0.6, y: size0.height * 0.25 }, 1200);
      await shot(page, `giaothua-throw-${size}`);
      const s = await nightState(page);
      await ctx.close();
      return { ok: started && boils && s.cakes === '4' && sky && Number(s.fires) > 0 && !errors.length, info: `logs=${s.logs} cakes=${s.cakes} sky=${sky} fires=${s.fires} ${errors.join(' | ')}` };
    },
    // No camera: tap the wood, the cakes, and the sky. After twelve fireworks the finale comes, and then a new pot.
    async (size) => {
      const { ctx, page, errors } = await nightPage(size, newNight(), { camera: 'none' });
      const tapOn = async (key) => { await until(page, (k) => document.querySelector(`.gt-place[data-key="${k}"]`), key, 15000); const p = await nightNode(page, key); if (p) await page.touchscreen.tap(p.x, p.y); };
      for (const n of [1, 2, 3]) { await tapOn('logs'); await nightIs(page, 'logs', n, 3000); }
      for (const n of [1, 2, 3, 4]) { await tapOn('cake'); await nightIs(page, 'cakes', n, 3000); }
      const sky = await skyOpen(page), { width, height } = page.viewportSize();
      for (let n = 0; n < 12; n++) { await page.touchscreen.tap(width * (0.25 + 0.25 * (n % 3)), height * (0.2 + 0.1 * (n % 2))); await page.waitForTimeout(350); }
      const fires = (await nightState(page)).fires, again = await until(page, () => document.querySelector('.gt-again:not(.is-hidden)'), null, 30000), stars = await score(page, 'giaothua');
      await page.locator('.gt-again').click({ force: true });
      const fresh = await nightIs(page, 'phase', 'fire', 6000), kept = await page.evaluate(() => JSON.parse(localStorage.getItem('coine.nights'))[2027]);
      await ctx.close();
      return { ok: sky && fires === '12' && again && stars > 0 && fresh && kept.fires === 12 && kept.logs === 0 && !errors.length, info: `sky=${sky} fires=${fires} again=${again} score=${stars} fresh=${fresh} ${errors.join(' | ')}` };
    },
  ],
  // Two children throw fireworks at the same time. The pot is ready, so the family counts at once.
  async giaothuas(size) {
    const { ctx, page, errors } = await nightPage(size, { logs: 3, cakes: 4, fires: 0 }, { look: POSES.two }), started = await nightReady(page), hand = tetHands(page, POSES.two);
    const sky = await skyOpen(page), { width, height } = page.viewportSize();
    await Promise.all([0, 1].map((i) => hand.rest(i, 'right')));
    await page.waitForTimeout(600);
    const before = Number((await nightState(page)).fires);
    for (let n = 0; n < 2; n++) {
      await Promise.all([0, 1].map((i) => hand.goTo(i, 'right', { x: width * (0.3 + 0.4 * i), y: height * 0.22 }, 1000)));
      if (n === 1) await shot(page, `giaothua-two-${size}`);
      await Promise.all([0, 1].map((i) => hand.rest(i, 'right')));
      await page.waitForTimeout(900);
    }
    const fires = Number((await nightState(page)).fires) - before;
    await ctx.close();
    return { ok: started && sky && fires >= 4 && !errors.length, info: `sky=${sky} fires=${fires} ${errors.join(' | ')}` };
  },
  // Múa lân: the arms in front of the chest are a wish for the grandparents. The hand leads the lion, and two hands up take the luck.
  lan: [
    async (size) => {
      const { ctx, page, errors } = await lanPage(size), started = await lanReady(page), hand = tetHands(page, POSES.one);
      await hand.both(0, [-0.25, 0.5], [0.25, 0.5], 900);
      const card = await lanIs(page, 'card', 'open', 14000);
      await hand.both(0, [0.6, 1.6], [-0.6, 1.6], 600);
      await shot(page, `lan-card-${size}`);
      const dance = await lanIs(page, 'phase', 'dance', 14000), { width, height } = page.viewportSize(), took = [], frames = [];
      for (const n of [1, 2, 3]) {
        await lanIs(page, 'story', 'false', 20000);
        await hand.rest(0, 'left');
        await hand.goTo(0, 'right', { x: width * 0.5, y: height * 0.72 });
        const at = (await lanState(page)).lion;
        // The lion stops at the gate. It does not go on while the hand is at the near end.
        await page.waitForTimeout(2600);
        frames.push(`${at}>${(await lanState(page)).lion}`);
        await hand.both(0, [0.4, -1.05], [-0.4, -1.05], 300);
        took.push(await until(page, (k) => { const d = document.querySelector('.la-scene').dataset; return Number(d.taken) >= k || d.card === 'scroll'; }, n, 7000));
        if (n === 1) await shot(page, `lan-luck-${size}`);
      }
      const scroll = await lanIs(page, 'card', 'scroll', 6000);
      await page.waitForTimeout(1500);
      await shot(page, `lan-scroll-${size}`);
      const again = await lanIs(page, 'danced', 1, 20000), stars = await score(page, 'lan'), saved = await page.evaluate(() => JSON.parse(localStorage.getItem('coine.lan'))[2027]);
      await ctx.close();
      return { ok: started && card && dance && took.every(Boolean) && scroll && again && stars >= 2 && saved.danced === 1 && saved.days.length === 1 && !errors.length, info: `card=${card} dance=${dance} lion=${frames} took=${took} scroll=${scroll} danced=${again} score=${stars} ${errors.join(' | ')}` };
    },
    async (size) => {
      const { ctx, page, errors } = await lanPage(size, { camera: 'none' });
      await until(page, () => document.querySelector('.la-scene.is-on')?.dataset.mode === 'touch', null, 12000);
      const tap = async (key) => { const p = await middle(page, `.ho-place[data-key="${key}"]`); if (p) await page.mouse.click(p.x, p.y); return Boolean(p); };
      await tap('elders');
      const dance = await lanIs(page, 'phase', 'dance', 22000), { width, height } = page.viewportSize(), took = [];
      // A finger pulls the lion to the first gate.
      await page.mouse.move(width * 0.5, height * 0.4);
      await page.mouse.down();
      await page.mouse.move(width * 0.5, height * 0.68, { steps: 14 });
      await page.waitForTimeout(2600);
      const { lion } = await lanState(page);
      await page.mouse.up();
      for (const n of [1, 2, 3]) {
        await lanIs(page, 'story', 'false', 20000);
        await tap('luck');
        took.push(await until(page, (k) => { const d = document.querySelector('.la-scene').dataset; return Number(d.taken) >= k || d.card === 'scroll'; }, n, 12000));
      }
      const again = await lanIs(page, 'danced', 1, 24000);
      // On the same day there is no second envelope: the lion waits.
      await page.evaluate(() => { location.hash = '#/'; });
      await page.waitForTimeout(600);
      await page.evaluate(() => { location.hash = '#/play/lan'; });
      await page.locator('.body-touch').first().click({ timeout: 15000 });
      const back = await until(page, () => document.querySelector('.la-scene.is-on')?.dataset.phase === 'dance', null, 12000);
      await ctx.close();
      return { ok: dance && Number(lion) > 0.4 && Number(lion) < 0.55 && took.every(Boolean) && again && back && !errors.length, info: `touch: dance=${dance} lion=${lion} took=${took} danced=${again} back=${back} ${errors.join(' | ')}` };
    },
  ],
  // Two children: the first one leads the lion, and the second one leads Ông Địa.
  async lans(size) {
    const { ctx, page, errors } = await lanPage(size, { look: POSES.two, days: ['2027-02-06'] }), started = await lanReady(page), hand = tetHands(page, POSES.two), { width, height } = page.viewportSize();
    await lanIs(page, 'story', 'false', 9000);
    await Promise.all([0, 1].map((i) => hand.goTo(i, 'right', { x: width * 0.5, y: height * (i ? 0.72 : 0.36) })));
    const apart = await until(page, () => { const { lion, dia } = document.querySelector('.la-scene').dataset; return Number(dia) > Number(lion) + 0.3; }, null, 14000), one = await lanState(page);
    await shot(page, `lan-two-${size}`);
    await Promise.all([0, 1].map((i) => hand.goTo(i, 'right', { x: width * 0.5, y: height * (i ? 0.36 : 0.72) })));
    const change = await until(page, () => { const { lion, dia } = document.querySelector('.la-scene').dataset; return Number(lion) > Number(dia) + 0.1; }, null, 14000), two = await lanState(page);
    await ctx.close();
    return { ok: started && one.phase === 'dance' && apart && change && !errors.length, info: `lion=${one.lion},${two.lion} dia=${one.dia},${two.dia} ${errors.join(' | ')}` };
  },
  // Đường hoa Tết: a hand takes the two things of a boat and puts them at a place. The evening comes with the lights.
  hoa: [
    async (size) => {
      const { ctx, page, errors } = await hoaPage(size, newStreet(), { day: '2027-01-23' }), started = await hoaReady(page), hand = tetHands(page, POSES.one);
      const took = [];
      for (const n of [1, 2]) {
        await boatHere(page);
        await hand.goTo(0, 'right', await hoaNode(page, 'cargo-'), 900);
        const { carry } = await hoaState(page);
        took.push(carry);
        await hand.goTo(0, 'right', await hoaNode(page, 'free-', n - 1), 1100);
        if (n === 1) await shot(page, `hoa-put-${size}`);
        await thingsAre(page, n, 4000);
      }
      const night = await until(page, () => document.querySelector('.ho-scene.is-night'), null, 12000);
      await page.waitForTimeout(1500);
      await shot(page, `hoa-night-${size}`);
      const s = await hoaState(page), stars = await score(page, 'hoa');
      await ctx.close();
      return { ok: started && s.boats === '1' && s.things === '2' && s.phase === 'rest' && night && !errors.length, info: `took=${took} placed=${Object.values(s.placed)} phase=${s.phase} night=${night} score=${stars} ${errors.join(' | ')}` };
    },
    // The street is full: a hand cuts the ribbon. Then it moves a pot to the place of a different pot.
    async (size) => {
      const { ctx, page, errors } = await hoaPage(size, streetWith(18), { day: '2027-02-02' }), started = await hoaReady(page), hand = tetHands(page, POSES.one);
      const first = (await hoaState(page)).phase;
      await hand.goTo(0, 'right', await hoaNode(page, 'ribbon'), 1200);
      const open = await until(page, () => document.querySelector('.ho-scene').dataset.phase === 'open', null, 4000);
      await shot(page, `hoa-open-${size}`);
      await hand.rest(0, 'right');
      await until(page, () => document.querySelector('.ho-scene.is-night'), null, 14000);
      await page.waitForTimeout(2500);
      const was = (await hoaState(page)).placed;
      let now = was, carry = '';
      for (let k = 0; k < 3 && !carry; k++) { await hand.goTo(0, 'right', await hoaNode(page, `thing-${k % 2 ? 'cuc' : 'vantho'}`), 2300); carry = (await hoaState(page)).carry; }
      await hand.goTo(0, 'right', await hoaNode(page, `thing-${carry === 'cuc' ? 'vantho' : 'cuc'}`), 1500);
      await page.waitForTimeout(400);
      now = (await hoaState(page)).placed;
      await ctx.close();
      const changed = Object.keys(was).filter((id) => was[id] !== now[id]);
      return { ok: started && first === 'ribbon' && open && changed.length === 2 && !errors.length, info: `first=${first} open=${open} carry=${carry} moved=${changed} ${errors.join(' | ')}` };
    },
    // No camera: pull one thing, tap the other one. The next boat comes. The street is the same after the way home.
    async (size) => {
      const { ctx, page, errors } = await hoaPage(size, newStreet(), { camera: 'none' });
      await boatHere(page);
      const p = await hoaNode(page, 'cargo-');
      await page.mouse.move(p.x, p.y);
      await page.mouse.down();
      await page.mouse.move(p.x, p.y - 60, { steps: 6 });
      const q = await hoaNode(page, 'free-', 1);
      await page.mouse.move(q.x, q.y, { steps: 10 });
      await page.mouse.up();
      const pulled = await thingsAre(page, 1);
      await page.waitForTimeout(500);
      const r = await hoaNode(page, 'cargo-');
      await page.touchscreen.tap(r.x, r.y);
      const tapped = await thingsAre(page, 2), next = await until(page, () => document.querySelectorAll('.ho-place[data-key^="cargo-"]').length === 2, null, 15000);
      await shot(page, `hoa-touch-${size}`);
      const s = await hoaState(page);
      await page.evaluate(() => { location.hash = '#/'; });
      await page.waitForTimeout(500);
      await page.evaluate(() => { location.hash = '#/play/hoa'; });
      await page.locator('.body-touch').first().click({ force: true });
      const same = await until(page, () => document.querySelector('.ho-scene.is-on')?.dataset.things === '2', null, 6000);
      await ctx.close();
      return { ok: pulled && tapped && next && same && s.boats === '1' && !errors.length, info: `touch: pulled=${pulled} tapped=${tapped} next boat=${next} same street=${same} ${errors.join(' | ')}` };
    },
  ],
  // Two children: each of them takes one thing of the boat.
  async hoas(size) {
    const { ctx, page, errors } = await hoaPage(size, newStreet(), { look: POSES.two, day: '2027-01-23' }), started = await hoaReady(page), hand = tetHands(page, POSES.two);
    await boatHere(page);
    // One child takes a thing, and the other child takes the thing that is still there. Then both of them put their things down.
    const goes = [];
    for (const i of [0, 1]) {
      await hand.goTo(i, 'right', await hoaNode(page, 'cargo-'), 1000);
      goes.push((await hoaState(page)).carry.split(' ').find((id) => !goes.includes(id)) || '');
    }
    const { carry } = await hoaState(page);
    await shot(page, `hoa-two-${size}`);
    const to = await Promise.all(goes.map((id) => hoaNode(page, id === 'cong' ? 'free-over' : 'free-small')));
    await Promise.all([0, 1].map((i) => hand.goTo(i, 'right', to[i], 1300)));
    const two = await thingsAre(page, 2, 5000);
    await ctx.close();
    return { ok: started && two && carry.includes(' ') && !errors.length, info: `carry=${carry} two=${two} ${errors.join(' | ')}` };
  },
  // Ông Táo về trời: a flight from the river to the hall.
  tao: [
    async (size) => {
      const { ctx, page, errors } = await taoPage(size, POSES.one), started = await pastSetup(page), r = await flight(page, POSES.one, [0], size), stars = await score(page, 'tao');
      await ctx.close();
      return { ok: started && r.ok && !errors.length, info: `${r.info} score=${stars} ${errors.join(' | ')}` };
    },
    // No camera: a tap on the carp, on each lantern, and on the gate.
    async (size) => {
      const { ctx, page, errors } = await taoPage(size, null, 'none');
      await page.locator('.body-touch').first().click({ force: true });
      await until(page, () => document.querySelector('.ta-scene.is-on')?.dataset.phase === 'river');
      const at = () => page.evaluate(() => { const n = document.querySelector('.ta-target:not(.is-hidden)'); return n && { ...n.at, phase: document.querySelector('.ta-scene').dataset.phase }; });
      for (const end = Date.now() + 70000; Date.now() < end;) { const p = await at(); if (p?.phase === 'stars') break; if (p) await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(400); }
      const dragon = await until(page, () => document.querySelector('.ta-scene').dataset.phase === 'stars', null, 6000), hall = await until(page, () => document.querySelector('.ta-scene').dataset.phase === 'palace', null, 45000);
      const again = await until(page, () => document.querySelector('.ta-again:not(.is-hidden)'), null, 40000);
      await page.waitForTimeout(500);
      await page.locator('.ta-again').click({ force: true });
      const river = await until(page, () => document.querySelector('.ta-scene').dataset.phase === 'river', null, 4000);
      await ctx.close();
      return { ok: dragon && hall && again && river && !errors.length, info: `touch: dragon=${dragon} hall=${hall} again=${again} river=${river} ${errors.join(' | ')}` };
    },
  ],
  // Two children: two carps, and then two dragons.
  async taos(size) {
    const { ctx, page, errors } = await taoPage(size, POSES.two), started = await pastSetup(page), r = await flight(page, POSES.two, [0, 1], `two-${size}`);
    await ctx.close();
    return { ok: started && r.ok && !errors.length, info: `${r.info} ${errors.join(' | ')}` };
  },
  // Cây mai Tết: pull the last leaves with a hand, water the tree, and hang the gift. A child who starts one day late gets two gifts.
  tet: [
    async (size) => {
      const { ctx, page, errors } = await tetPage(size, treeWith(2), { day: '2027-01-23' });
      const started = await tetReady(page), hand = tetHands(page, POSES.one), [w, h] = size.split('x').map(Number);
      for (let k = 0; k < 6 && (await tetState(page)).left !== '0'; k++) {
        const p = await leafAt(page);
        await hand.goTo(0, 'right', p);
        if (!k) await shot(page, `tet-leaf-${size}`);
        if (p) await hand.goTo(0, 'right', { x: p.x + (p.x > w / 2 ? -1 : 1) * Math.min(w, h) * 0.3, y: p.y + h * 0.12 });
      }
      const bare = await phaseIs(page, 'water');
      for (let k = 0; k < 3; k++) {
        await hand.goTo(0, 'right', await middle(page, '.tt-place[data-key="jar"]'), 900);
        await hand.goTo(0, 'right', { x: w / 2, y: h * 0.45 }, 900);
        if (!k) await shot(page, `tet-water-${size}`);
        await page.waitForTimeout(700);
      }
      const drank = await phaseIs(page, 'hang'), s1 = await tetState(page);
      await until(page, () => document.querySelector('.tt-thing'), null, 9000);
      await page.waitForTimeout(600);
      await hand.goTo(0, 'right', await middle(page, '.tt-thing'), 900);
      await hand.goTo(0, 'right', { x: w * 0.5, y: h * 0.35 }, 1600);
      const hung = await until(page, () => Object.keys(JSON.parse(localStorage.getItem('coine.tet'))[2027].hung).length === 1, null, 5000);
      await shot(page, `tet-hang-${size}`);
      const rest = await phaseIs(page, 'rest', 6000), s2 = await tetState(page);
      await ctx.close();
      return { ok: started && bare && drank && hung && rest && s1.gifts.length === 2 && s1.water === '2027-01-23' && !errors.length, info: `bare=${bare} water=${drank} gifts=${s1.gifts} hung=${s2.hung} phase=${s2.phase} ${errors.join(' | ')}` };
    },
    // Tết day: a hand opens the last flowers, and the feast comes.
    async (size) => {
      const { ctx, page, errors } = await tetPage(size, treeAtTet(3), { day: '2027-02-06' });
      const started = await tetReady(page), hand = tetHands(page, POSES.one);
      const first = await phaseIs(page, 'open');
      for (let k = 0; k < 8 && (await tetState(page)).phase === 'open'; k++) {
        const at = await page.evaluate(() => { const open = JSON.parse(localStorage.getItem('coine.tet'))[2027].open, n = [...document.querySelectorAll('.tt-place[data-key^="spot-"]')].find((x) => !open.includes(Number(x.dataset.key.slice(5)))); if (!n) return null; const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
        await hand.goTo(0, 'left', at);
      }
      const full = await phaseIs(page, 'full', 4000);
      await page.waitForTimeout(1200);
      await shot(page, `tet-feast-${size}`);
      const stars = await score(page, 'tet');
      await ctx.close();
      return { ok: started && first && full && !errors.length, info: `open=${first} full=${full} score=${stars} ${errors.join(' | ')}` };
    },
    // No camera: a finger goes over the tree and takes many leaves. A tap takes one leaf. The next day, a tap on the jar gives water.
    async (size) => {
      const { ctx, page, errors } = await tetPage(size, newTree(), { camera: 'none' }), [w, h] = size.split('x').map(Number);
      await page.locator('.body-touch').first().click({ force: true });
      await until(page, () => document.querySelector('.tt-scene.is-on')?.dataset.mode === 'touch');
      const box = await page.evaluate(() => { const r = [...document.querySelectorAll('.tt-place[data-key^="spot-"]')].map((n) => n.getBoundingClientRect()); return { x0: Math.min(...r.map((q) => q.left)), x1: Math.max(...r.map((q) => q.right)), y0: Math.min(...r.map((q) => q.top)), y1: Math.max(...r.map((q) => q.bottom)) }; });
      await page.mouse.move(Math.max(4, box.x0 - 20), (box.y0 + box.y1) / 2);
      await page.mouse.down();
      await page.mouse.move(Math.min(w - 4, box.x1 + 20), (box.y0 + box.y1) / 2, { steps: 20 });
      await page.mouse.up();
      const swept = SPOTS - Number((await tetState(page)).left);
      const [x, y] = await leafAt(page).then((p) => [p.x, p.y]);
      await page.touchscreen.tap(x, y);
      const tapped = await until(page, (n) => Number(document.querySelector('.tt-scene').dataset.left) < n, SPOTS - swept, 3000);
      await shot(page, `tet-touch-${size}`);
      // The tree is there again after the way home, with the same leaves.
      const left = (await tetState(page)).left;
      await page.evaluate(() => { location.hash = '#/'; });
      await page.waitForTimeout(500);
      await page.evaluate(() => { location.hash = '#/play/tet'; });
      await page.locator('.body-touch').first().click({ force: true });
      const same = await until(page, (n) => document.querySelector('.tt-scene.is-on')?.dataset.left === n, left, 6000);
      await ctx.close();
      return { ok: swept >= 3 && tapped && same && h > 0 && !errors.length, info: `touch: swept=${swept} tapped=${tapped} same tree=${same} ${errors.join(' | ')}` };
    },
  ],
  // Two children take the leaves at the same time.
  async tets(size) {
    const { ctx, page, errors } = await tetPage(size, treeWith(30), { look: POSES.two });
    const started = await tetReady(page), hand = tetHands(page, POSES.two), [w, h] = size.split('x').map(Number);
    for (const k of [0, 1]) {
      await Promise.all([0, 1].map((i) => leafAt(page, i ? 12 + k : k).then((p) => hand.goTo(i, 'right', p, 700))));
      if (!k) await shot(page, `tet-two-${size}`);
      await Promise.all([0, 1].map((i) => hand.goTo(i, 'right', { x: w * (i ? 0.85 : 0.15), y: h * 0.7 }, 700)));
    }
    const left = Number((await tetState(page)).left);
    await ctx.close();
    return { ok: started && left <= 26 && !errors.length, info: `leaves 30 -> ${left} ${errors.join(' | ')}` };
  },
  // Đảo tuyết with one hand: open the present, put the new thing on the snow, make the hand free, wake a friend, take it,
  // and put it into the box.
  snow: [
    async (size) => {
      const { ctx, page, errors } = await snowPage(size, null);
      const started = await pastSetup(page), hand = snowHands(page, POSES.one, [0]);
      const onGift = await hand.goTo(0, () => middle(page, '.sn-thing[data-id="gift"] .sn-touch'));
      const opened = await until(page, () => JSON.parse(localStorage.getItem('coine.snow')).got.length === 1, null, 6000);
      const got = await until(page, () => !document.querySelector('.sn-days') && document.querySelector('.sn-scene').dataset.carry, null, 15000);
      const s1 = await snowState(page), count = s1.things.split(' ').length;
      await shot(page, `snow-carry-${size}`);
      await hand.goTo(0, () => islandAt(page, toScreen(...FREE)));
      const placed = await dropped(page, count);
      const s2 = await snowState(page);
      // The next one is in the hand. The mitten button makes the hand free.
      await hand.goTo(0, () => middle(page, '.sn-erase'), 24);
      const free = (await emptyHand(page)) && (await snowState(page)).tool === 'hand';
      // A friend wakes under the hand.
      await hand.goTo(0, () => middle(page, '.sn-thing[data-id="soi"] .sn-touch'), 20);
      const woke = await until(page, () => document.querySelector('.sn-thing.is-awake[data-id="soi"]'), null, 3000);
      // Take the snowman, and put it into the box.
      await hand.goTo(0, () => middle(page, '.sn-thing[data-id="snowman"] .sn-touch'), 20);
      const taken = await until(page, () => document.querySelector('.sn-scene').dataset.carry === 'snowman', null, 6000);
      await hand.goTo(0, () => middle(page, '.sn-cards'), 40);
      const away = await emptyHand(page);
      const s3 = await snowState(page);
      await shot(page, `snow-hand-${size}`);
      await ctx.close();
      const ok = started && onGift && opened && got && placed && s2.carry === s1.carry && free && woke && taken && away && s2.things.split(' ').length === count + 1 && !s3.things.includes('snowman') && Boolean(s3.quest) && !errors.length;
      return { ok, info: `gift=${onGift}/${opened} got=${s1.carry} placed=${placed} (${s2.things}) stays=${s2.carry} free=${free} taken=${taken} away=${away} (${s3.things}) quest=${s3.quest} ${errors.join(' | ')}` };
    },
    // The blocks and the eraser.
    async (size) => {
      const { ctx, page, errors } = await snowPage(size, rabbits());
      const started = await pastSetup(page), hand = snowHands(page, POSES.one, [0]);
      // A block stays in the hand after it is on the snow. A button of a remote in the other hand puts it down at once.
      const blocks = () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('coine.snow')).cells).flat().filter((t) => t.id === 'snow').length);
      const b0 = await blocks();
      // The blocks are on the other page of the library.
      await hand.goTo(0, () => middle(page, '.sn-page'), 20);
      const other = await until(page, () => document.querySelector('.sn-card[data-thing="snow"]'), null, 6000);
      await hand.goTo(0, () => middle(page, '.sn-card[data-thing="snow"]'), 20);
      const brush = await until(page, () => document.querySelector('.sn-scene').dataset.carry === 'snow', null, 6000);
      await hand.goTo(0, () => islandAt(page, toScreen(...FREE)));
      await until(page, (n) => Object.values(JSON.parse(localStorage.getItem('coine.snow')).cells).flat().filter((t) => t.id === 'snow').length > n, b0, 5000);
      const b1 = await blocks();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(60);
      const b2 = await blocks(), stays = (await snowState(page)).carry === 'snow';
      await shot(page, `snow-build-${size}`);
      // The eraser takes a block away.
      // The first time, the button makes the hand free. The hand goes away and comes back for the eraser.
      await hand.goTo(0, () => middle(page, '.sn-erase'), 24);
      const free = await emptyHand(page);
      await hand.goTo(0, () => islandAt(page, toScreen(...OTHER)), 30);
      await hand.goTo(0, () => middle(page, '.sn-erase'), 24);
      const eraser = await until(page, () => document.querySelector('.sn-scene').dataset.tool === 'erase', null, 6000);
      await hand.goTo(0, () => middle(page, `.sn-thing[data-id="snow"][data-at^="${FREE}"] .sn-touch`), 20);
      const less = await until(page, (n) => Object.values(JSON.parse(localStorage.getItem('coine.snow')).cells).flat().filter((t) => t.id === 'snow').length < n, b2, 5000);
      await ctx.close();
      return { ok: started && other && brush && b1 > b0 && b2 > b1 && stays && free && eraser && less && !errors.length, info: `build: page=${other} brush=${brush} ${b0}>${b1}>${b2} stays=${stays} free=${free} eraser=${eraser}/${less} ${errors.join(' | ')}` };
    },
    // The hand moves the view at the edges. Then the place of the presents: its button, an arrow, a present that waits, and back.
    async (size) => {
      const { ctx, page, errors } = await snowPage(size, { ...newSnow(), waiting: 0, got: ['penguin', 'lantern', 'rabbit'] });
      const started = await pastSetup(page), hand = snowHands(page, POSES.one, [0]), [w, h] = size.split('x').map(Number);
      await hand.goTo(0, () => islandAt(page, toScreen(...FREE)), 30);
      const v0 = await viewAt(page);
      await hand.goTo(0, { x: w - 14, y: h * 0.52 }, 12);
      const right = await until(page, (x) => new DOMMatrix(getComputedStyle(document.querySelector('.sn-world')).transform).e < x - 60, v0.x, 6000);
      await shot(page, `snow-edge-${size}`);
      await hand.goTo(0, { x: w / 2, y: h * 0.55 }, 40);
      await page.waitForTimeout(500);
      const v1 = await viewAt(page);
      await page.waitForTimeout(700);
      const v2 = await viewAt(page), stops = Math.abs(v2.x - v1.x) < 30;
      await hand.goTo(0, () => middle(page, '.sn-days-btn'), 20);
      const days = await until(page, () => document.querySelector('.sn-day.is-locked[data-n="4"]'), null, 6000);
      await shot(page, `snow-days-${size}`);
      await hand.goTo(0, () => middle(page, '.sn-day-arrow.is-left'), 20);
      const turned = await until(page, () => document.querySelector('.sn-day.is-got[data-n="2"]'), null, 6000);
      await hand.goTo(0, () => middle(page, '.sn-day-close'), 20);
      const back = await until(page, () => !document.querySelector('.sn-days'), null, 6000), s = await snowState(page);
      await ctx.close();
      return { ok: started && right && stops && days && turned && back && s.got.length === 3 && !errors.length, info: `view: right=${right} (${Math.round(v0.x)}>${Math.round(v1.x)}) stops=${stops} days=${days}/${turned} back=${back} ${errors.join(' | ')}` };
    },
    // The snowballs: one hand aims, the other hand throws. Then a child with one hand: hold the aim.
    async (size) => {
      const { ctx, page, errors } = await snowPage(size, ISLAND);
      const started = await pastSetup(page), hand = snowHands(page, POSES.one, [0]);
      await hand.goTo(0, () => middle(page, '.sn-mode'), 30);
      const mode = await until(page, () => document.querySelector('.sn-scene').dataset.tool === 'throw', null, 6000);
      const aimed = await hand.goTo(0, () => middle(page, '.sn-thing[data-at="9,12,0"] .sn-touch'), 20);
      await hand.toss(0);
      const hit = await until(page, () => document.querySelector('.sn-scene').dataset.chain, null, 4000);
      await page.waitForTimeout(350);
      await shot(page, `snow-throw-${size}`);
      const s1 = await snowState(page);
      // The hand goes away from the thing and comes back.
      await hand.goTo(0, () => islandAt(page, toScreen(...OTHER)), 30);
      const n = (await snowState(page)).thrown;
      await hand.goTo(0, () => middle(page, '.sn-thing[data-at="9,12,0"] .sn-touch'), 20);
      const held = await until(page, (k) => Number(document.querySelector('.sn-scene').dataset.thrown) > k, n, 6000);
      await ctx.close();
      return { ok: started && mode && aimed && hit && s1.thrown >= 1 && s1.chain === 5 && held && !errors.length, info: `throw: mode=${mode} aimed=${aimed} thrown=${s1.thrown} chain=${s1.chain} held=${held} ${errors.join(' | ')}` };
    },
    // With touch: open the present, add a thing, move it, put it away, throw, then the wish of Sỏi and back.
    async (size) => {
      const { ctx, page, errors } = await snowPage(size, null, 'none');
      await playByTouch(page);
      await until(page, () => document.querySelectorAll('.sn-thing').length > 2);
      await page.waitForTimeout(700);
      const tap = async (p) => page.touchscreen.tap(p.x, p.y);
      await tap(await middle(page, '.sn-thing[data-id="gift"] .sn-touch'));
      const opened = await until(page, () => JSON.parse(localStorage.getItem('coine.snow')).got.length === 1, null, 4000);
      await until(page, () => document.querySelector('.sn-card[data-thing="penguin"]') && !document.querySelector('.sn-days'), null, 15000);
      const s1 = await snowState(page), count = s1.things.split(' ').length;
      await tap(await middle(page, '.sn-card[data-thing="penguin"]'));
      const added = await until(page, () => JSON.stringify(localStorage.getItem('coine.snow')).includes('penguin'), null, 3000);
      await page.waitForTimeout(700);
      const drag = async (from, to) => {
        await page.mouse.move(from.x, from.y);
        await page.mouse.down();
        for (let k = 1; k <= 8; k++) await page.mouse.move(from.x + ((to.x - from.x) * k) / 8, from.y + ((to.y - from.y) * k) / 8);
        await page.mouse.up();
        await page.waitForTimeout(400);
      };
      const cell = () => page.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('coine.snow')).cells).find(([, l]) => l.some((t) => t.id === 'penguin'))?.[0]);
      const was = await cell();
      await drag(await middle(page, '.sn-thing[data-id="penguin"] .sn-touch'), await islandAt(page, toScreen(...FREE)));
      const now = await cell();
      await shot(page, `snow-touch-${size}`);
      await drag(await middle(page, '.sn-thing[data-id="penguin"] .sn-touch'), await middle(page, '.sn-cards'));
      const gone = !(await cell());
      await tap(await middle(page, '.sn-mode'));
      await page.waitForTimeout(400);
      await tap(await middle(page, '.sn-thing[data-id="soi"] .sn-touch'));
      await until(page, () => document.querySelector('.sn-scene').dataset.chain, null, 3000);
      const s2 = await snowState(page);
      await tap(await middle(page, '.sn-mode'));
      await page.waitForTimeout(400);
      await tap(await middle(page, '.sn-wish'));
      const went = await until(page, (g) => location.hash === `#/play/${g}`, s2.quest, 4000);
      await page.waitForTimeout(600);
      // One good round of the game that Sỏi asked for: a present waits, and the Home button shows it.
      await page.evaluate(async (g) => { (await import('/js/core/ui.js')).answer(g, true); }, s2.quest);
      const shown = await until(page, () => document.querySelector('.home-btn.has-present') && JSON.parse(localStorage.getItem('coine.snow')).waiting === 1, null, 3000);
      await page.waitForTimeout(500);
      await shot(page, `snow-wish-${size}`);
      await page.locator('.home-btn').first().dispatchEvent('pointerdown').catch(() => {});
      await page.locator('.home-btn').first().click({ force: true }).catch(() => {});
      const home = await until(page, () => location.hash === '#/play/snow' && document.querySelector('.sn-scene'), null, 4000);
      await ctx.close();
      const ok = opened && added && was && now && now !== was && gone && s2.thrown === 1 && s2.chain >= 1 && went && shown && home && !errors.length;
      return { ok, info: `touch: opened=${opened} added=${added} ${was}->${now} (${count}) away=${gone} thrown=${s2.thrown} chain=${s2.chain} quest=${s2.quest} went=${went} present=${shown} home=${home} ${errors.join(' | ')}` };
    },
  ],
  // Đảo tuyết with two children: each child has a hand, and each child takes a thing.
  async snows(size) {
    const [w, h] = size.split('x').map(Number), pair = PAIR[h > w ? 'high' : 'wide'];
    const { ctx, page, errors } = await snowPage(size, rabbits(...pair));
    await setLook(page, POSES.two);
    const started = await pastSetup(page), hand = snowHands(page, POSES.two, [0, 1]);
    await hand.goTo(0, () => middle(page, `.sn-thing[data-at="${pair[0]},0"] .sn-touch`), 20);
    await hand.goTo(1, () => middle(page, `.sn-thing[data-at="${pair[1]},0"] .sn-touch`), 20);
    const both = await until(page, () => document.querySelector('.sn-scene').dataset.carry === 'rabbit rabbit', null, 6000);
    await shot(page, `snow-two-${size}`);
    // One child goes away. The rabbit in the hand goes back to the island.
    await setLook(page, { ...POSES.two, poses: [] });
    const back = await until(page, () => !document.querySelector('.sn-scene').dataset.carry, null, 8000);
    const s = await snowState(page);
    await ctx.close();
    return { ok: started && both && back && s.things === 'rabbit rabbit' && !errors.length, info: `both=${both} back=${back} (${s.things}) ${errors.join(' | ')}` };
  },

  // The snow globe: from the house into the glass, the child stands in the glass, white snow, the island, and back to the house.
  // Then the same way on a device that asks for less movement.
  async globe(size) {
    const { ctx, page, errors } = await snowPage(size, rabbits(), 'fake'), out = [];
    await page.evaluate(() => import('/js/core/state.js').then((m) => m.updateSettings({ allOpen: true })));
    const toIsland = async (less) => {
      await page.emulateMedia({ reducedMotion: less ? 'reduce' : 'no-preference' });
      await setLook(page, { ...POSES.one, poses: [] });
      await page.evaluate(() => { location.hash = '#/place/home'; });
      await page.waitForSelector('.w-globe .sg-land.is-ready');
      await page.waitForTimeout(900);
      const t0 = Date.now();
      await page.locator('.w-globe').tap({ force: true });
      const came = await until(page, () => location.hash === '#/play/snow' && document.querySelector('.body-stage.has-glass') && !document.querySelector('.sg-way'), null, 6000), ms = Date.now() - t0;
      await page.waitForTimeout(400);
      // The outline of the child is in the glass.
      const inside = await page.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect(), a = box('.body-outline'), b = box('.body-stage .sg-glass');
        return a.width > 0 && a.left >= b.left - 2 && a.right <= b.right + 2 && a.top >= b.top - 2 && a.bottom <= b.bottom + 2;
      });
      if (!less) await shot(page, `globe-setup-${size}`);
      await setLook(page, POSES.one);
      const started = await pastSetup(page), clear = await until(page, () => document.querySelector('.sn-scene').dataset.mode === 'camera' && !document.querySelector('.sg-white'), null, 5000);
      // The glass is away, and the hand works.
      const hand = await until(page, () => document.querySelector('.sn-hand:not(.is-hidden)'), null, 4000), away = await page.evaluate(() => !document.querySelector('.body-stage .sg').offsetWidth);
      await page.locator('.home-btn').tap({ force: true });
      const back = await until(page, () => location.hash === '#/place/home' && document.querySelector('.w-globe') && !document.querySelector('.sg-way'), null, 5000);
      out.push(`${less ? 'less movement: ' : ''}came=${came} (${ms} ms) inside=${inside} started=${started} clear=${clear} hand=${hand} away=${away} back=${back}`);
      return came && inside && started && clear && hand && away && back && (!less || ms < 2600);
    };
    const ok = (await toIsland(false)) && (await toIsland(true));
    await ctx.close();
    return { ok: ok && !errors.length, info: `${out.join('; ')} ${errors.join(' | ')}` };
  },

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

  // Bé làm tượng: one child dances and stands still, at each level. A child that moves is not a statue.
  async statue(size) {
    const out = [];
    for (const [level, step] of [[1, 1], [2, 1], [3, 2], [4, 1]]) {
      const { ctx, page, errors } = await bodyPage(size, { game: 'freeze', level, step });
      await setLook(page, POSES.one);
      const started = await pastSetup(page);
      const rounds = [];
      for (let r = 0; r < 2 && started; r++) rounds.push(await statueRound(page, POSES.one, [0], { moveFirst: level === 1 && r === 0 ? 3000 : 0 }));
      if (level === 2) await shot(page, `freeze-L2-${size}`);
      await ctx.close();
      out.push({ ok: started && rounds.every((r) => r.ok) && !errors.length, info: `L${level}.${step} ${rounds.map((r) => r.shape + (r.ok ? '' : ` (${r.info})`)).join(', ')} ${errors.join(' | ')}` });
    }
    return { ok: out.every((o) => o.ok), info: out.map((o) => o.info).join('; ') };
  },

  // Bé làm tượng with two children: the round waits while one child moves.
  async statues(size) {
    const { ctx, page, errors } = await bodyPage(size, { game: 'freeze', level: 2, step: 1 });
    await setLook(page, POSES.two);
    const started = await pastSetup(page);
    const r = await statueRound(page, POSES.two, [0, 1], { moveFirst: 2500 });
    const marks = await page.locator('.mv-mark:not(.is-hidden)').count();
    await ctx.close();
    return { ok: started && r.ok && marks === 2 && !errors.length, info: `started=${started} shape=${r.shape} marks=${marks} ${r.info} ${errors.join(' | ')}` };
  },

  // Con cò bay: one child flaps and stands on one leg, at each level.
  async stork(size) {
    const out = [];
    for (const [level, step] of [[1, 1], [2, 1], [3, 1], [4, 1]]) {
      const { ctx, page, errors } = await bodyPage(size, { game: 'stork', level, step });
      await setLook(page, POSES.one);
      const started = await pastSetup(page);
      const rounds = [];
      for (let r = 0; r < 2 && started; r++) {
        rounds.push(await storkRound(page, POSES.one, [0], level));
        if (r === 0) await shot(page, `stork-L${level}-${size}`);
        await page.waitForTimeout(500);
      }
      await ctx.close();
      out.push({ ok: started && rounds.every((r) => r.ok) && !errors.length, info: `L${level}.${step} ${rounds.map((r) => r.info).join(', ')} ${errors.join(' | ')}` });
    }
    return { ok: out.every((o) => o.ok), info: out.map((o) => o.info).join('; ') };
  },

  // Con cò bay with two children: each child has a stork.
  async storks(size) {
    const { ctx, page, errors } = await bodyPage(size, { game: 'stork', level: 2, step: 1 });
    await setLook(page, POSES.two);
    const started = await pastSetup(page);
    const r = await storkRound(page, POSES.two, [0, 1], 2);
    await shot(page, `stork-two-${size}`);
    await ctx.close();
    return { ok: started && r.ok && r.info.startsWith('lanes=2') && !errors.length, info: `started=${started} ${r.info} ${errors.join(' | ')}` };
  },

  // Nhảy dây: one child at each level. At level 2, a child that does not jump gets no jump.
  async rope(size) {
    const out = [];
    for (const [level, step] of [[1, 1], [2, 1], [3, 1], [4, 1], [4, 2]]) {
      const { ctx, page, errors } = await bodyPage(size, { game: 'rope', level, step });
      await setLook(page, POSES.one);
      const started = await pastSetup(page);
      const r = started ? await ropeRound(page, POSES.one, [0], level, { missFirst: level === 2 }) : { ok: false, info: 'no start' };
      await shot(page, `rope-L${level}.${step}-${size}`);
      await ctx.close();
      out.push({ ok: r.ok && !errors.length, info: `L${level}.${step} ${r.info} ${errors.join(' | ')}` });
    }
    return { ok: out.every((o) => o.ok), info: out.map((o) => o.info).join('; ') };
  },

  // Nhảy dây with two children: both jump the same rope.
  async ropes(size) {
    const { ctx, page, errors } = await bodyPage(size, { game: 'rope', level: 2, step: 1 });
    await setLook(page, POSES.two);
    const started = await pastSetup(page);
    const r = await ropeRound(page, POSES.two, [0, 1], 2);
    const marks = await page.locator('.rp-mark').count();
    await shot(page, `rope-two-${size}`);
    await ctx.close();
    return { ok: started && r.ok && marks === 2 && !errors.length, info: `started=${started} marks=${marks} ${r.info} ${errors.join(' | ')}` };
  },

  // Tàu lửa: one child at each level. At level 3, first a stop at a wrong station.
  async train(size) {
    const out = [];
    for (const [level, step] of [[1, 1], [2, 2], [3, 1], [4, 2]]) {
      const { ctx, page, errors } = await bodyPage(size, { game: 'train', level, step });
      await setLook(page, POSES.one);
      const started = await pastSetup(page);
      const r = started ? await trainRound(page, POSES.one, [0], level, { wrongFirst: level === 3 }) : { ok: false, info: 'no start' };
      await shot(page, `train-L${level}.${step}-${size}`);
      await ctx.close();
      out.push({ ok: r.ok && !errors.length, info: `L${level}.${step}${r.info} ${errors.join(' | ')}` });
    }
    return { ok: out.every((o) => o.ok), info: out.map((o) => o.info).join('; ') };
  },

  // Tàu lửa with two children: the steps of both move the train, and both stop at the station.
  async trains(size) {
    const { ctx, page, errors } = await bodyPage(size, { game: 'train', level: 3, step: 1 });
    await setLook(page, POSES.two);
    const started = await pastSetup(page);
    const r = await trainRound(page, POSES.two, [0, 1], 3);
    await shot(page, `train-two-${size}`);
    await ctx.close();
    return { ok: started && r.ok && !errors.length, info: `started=${started}${r.info} ${errors.join(' | ')}` };
  },

  // Trống lân: one child at each level. At level 2, first a wrong drum. Then a round with touch.
  async drum(size) {
    const out = [];
    for (const [level, step] of [[1, 1], [2, 1], [3, 2], [4, 1]]) {
      const { ctx, page, errors } = await bodyPage(size, { game: 'drum', level, step });
      await setLook(page, POSES.one);
      const started = await pastSetup(page);
      const r = started ? await drumRound(page, POSES.one, [0], level, { wrongFirst: level === 2 }) : { ok: false, info: 'no start' };
      await shot(page, `drum-L${level}.${step}-${size}`);
      await ctx.close();
      out.push({ ok: r.ok && !errors.length, info: `L${level}.${step}${r.info} ${errors.join(' | ')}` });
    }
    // With touch, level 4: tap the drums and the gong in the order of the beat.
    {
      const { ctx, page, errors } = await bodyPage(size, { game: 'drum', camera: 'none', level: 4 });
      await playByTouch(page);
      await until(page, () => document.querySelector('.dr-scene')?.dataset.on === '1', null, 30000);
      const before = await score(page, 'drum');
      const pads = await page.locator('.dr-pad').count();
      const beat = (await page.$eval('.dr-scene', (s) => s.dataset.beat)).split(',');
      for (const [n, pad] of beat.entries()) {
        const r = await page.locator(`.dr-pad.dr-${pad}`).boundingBox();
        await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
        if (n === 1) await shot(page, `drum-touch-${size}`);
        await page.waitForTimeout(350);
      }
      const up = await scoreChange(page, 'drum', before, 8000);
      await ctx.close();
      out.push({ ok: up && pads === 3 && !errors.length, info: `touch: pads=${pads} beat=${beat.join('-')} up=${up} ${errors.join(' | ')}` });
    }
    return { ok: out.every((o) => o.ok), info: out.map((o) => o.info).join('; ') };
  },

  // Trống lân with two children: both play the beat, each on the own drums.
  async drums(size) {
    const { ctx, page, errors } = await bodyPage(size, { game: 'drum', level: 2, step: 1 });
    await setLook(page, POSES.two);
    const started = await pastSetup(page);
    const r = started ? await drumRound(page, POSES.two, [0, 1], 2) : { ok: false, info: 'no start' };
    const kits = await page.locator('.dr-kit').count();
    await shot(page, `drum-two-${size}`);
    await ctx.close();
    return { ok: started && r.ok && kits === 2 && !errors.length, info: `started=${started} kits=${kits}${r.info} ${errors.join(' | ')}` };
  },

  // Hứng trái cây: one child at each level. At level 2, first a fruit that Sỏi did not ask for. Then with touch.
  fruit: [
    ...[[1, 1], [2, 1], [3, 1], [4, 2]].map(([level, step]) => (size) => oneRound(size, 'fruit', level, step,
      (page) => fruitRound(page, POSES.one, [0], { wrongFirst: level === 2 }))),
    (size) => touchRound(size, 'fruit', 4, '.fr-scene', async (page, ended) => {
      let presses = 0;
      const end = Date.now() + 90000;
      while (Date.now() < end && !(await ended())) {
        const { to, lane } = await page.evaluate(() => {
          const s = document.querySelector('.fr-scene');
          const b = document.querySelector('.fr-basket').getBoundingClientRect();
          const f = [...document.querySelectorAll('.fr-fruit[data-state="fall"]')].filter((n) => n.dataset.needed === '1')
            .sort((p, q) => q.getBoundingClientRect().top - p.getBoundingClientRect().top)[0];
          return { to: f ? Number(f.dataset.x) - (b.left + b.width / 2 - s.getBoundingClientRect().left) : 0, lane: s.dataset.lane };
        });
        if (Math.abs(to) > 20) {
          await tapOn(page, to < 0 ? '.fr-left' : '.fr-right');
          presses++;
        }
        if (presses === 3) await shot(page, `fruit-touch-${size}`);
        await page.waitForTimeout(260);
        if (lane === undefined) break;
      }
      return `presses=${presses}`;
    }),
  ],

  // Hứng trái cây with two children: two baskets, one list.
  async fruits(size) {
    return pairRound(size, 'fruit', 3, '.fr-basket:not(.is-hidden)', (page) => fruitRound(page, POSES.two, [0, 1]));
  },

  // Thả diều: one child at each level. At level 3, first a wrong star. Then with touch.
  kite: [
    ...[[1, 1], [2, 1], [2, 2], [3, 1], [4, 2]].map(([level, step]) => (size) => oneRound(size, 'kite', level, step,
      (page) => kiteRound(page, POSES.one, [0], { wrongFirst: level === 3 }))),
    (size) => touchRound(size, 'kite', 3, '.kt-scene', async (page, ended) => {
      let taps = 0;
      for (; taps < 8 && !(await ended()); taps++) {
        const next = await page.$eval('.kt-scene', (s) => s.dataset.next);
        if (!next) break;
        await tapOn(page, `.kt-star[data-value="${next}"]:not(.is-got)`);
        if (taps === 1) await shot(page, `kite-touch-${size}`);
        await until(page, (n) => document.querySelector('.kt-scene').dataset.next !== n, next, 8000);
        await page.waitForTimeout(250);
      }
      return `taps=${taps}`;
    }),
  ],

  // Ban nhạc tí hon: each instrument, and each level. The hand in the ring changes the instrument.
  band: [
    ...[[1, 1, 'violin'], [2, 1, 'co'], [2, 2, 'drums'], [3, 1, 'violin'], [3, 2, 'trung'], [4, 1, 'guitar'], [4, 2, 'co']].map(([level, step, kind]) => (size) => oneRound(size, 'band', level, step,
      (page) => bandRound(page, POSES.one, [0], kind, { wrongFirst: level === 3 }))),
    // With touch: a finger bows the violin at level 3, then the button changes the instrument, and taps play the drums at level 2.
    ...[['violin', 3], ['co', 2], ['trung', 4], ['guitar', 1], ['drums', 2]].map(([kind, level]) => (size) => touchRound(size, 'band', level, '.bn-scene', (page, ended) => bandByTouch(page, kind, ended, size))),
  ],
  // Ban nhạc tí hon with two children: two instruments.
  async bands(size) {
    return pairRound(size, 'band', 1, '.bn-kit:not(.is-hidden)', async (page) => {
      const r = await bandRound(page, POSES.two, [0, 1], 'violin');
      const kinds = await page.$$eval('.bn-kit', (l) => l.map((k) => k.dataset.kind));
      return { ok: r.ok && new Set(kinds).size === 2, info: `${kinds.join('+')} ${r.info}` };
    });
  },

  // Thả diều with two children: two kites get the stars.
  async kites(size) {
    return pairRound(size, 'kite', 1, '.kt-kite:not(.is-hidden)', (page) => kiteRound(page, POSES.two, [0, 1]));
  },

  // Đá cầu: one child at each level. At level 1, the shuttlecock first falls on the ground. At
  // level 3, first a wrong part of the body. Then with touch.
  cau: [
    ...[[1, 1], [2, 1], [3, 1], [3, 2], [4, 1]].map(([level, step]) => (size) => oneRound(size, 'cau', level, step,
      (page) => cauRound(page, POSES.one, [0], { missFirst: level === 1, wrongFirst: level === 3 && step === 1 }))),
    (size) => touchRound(size, 'cau', 3, '.cq-scene', async (page, ended) => {
      let taps = 0;
      const buttons = await page.locator('.cq-btn').count();
      for (; taps < 12 && !(await ended()); taps++) {
        if (!(await until(page, () => document.querySelector('.cq-scene').dataset.ready === '1', null, 9000))) break;
        const want = await page.$eval('.cq-scene', (s) => s.dataset.want);
        if (!want) break;
        if (taps === 1) await shot(page, `cau-touch-${size}`);
        await tapOn(page, `.cq-btn-${want}`);
        await page.waitForTimeout(300);
      }
      return `buttons=${buttons} taps=${taps}`;
    }),
  ],

  // Đá cầu with two children: the shuttlecock goes from one child to the other.
  async caus(size) {
    const r = await pairRound(size, 'cau', 2, '.body-tag:not(.is-hidden)', (page) => cauRound(page, POSES.two, [0, 1]));
    return { ...r, ok: r.ok && r.info.includes('hitters=2') };
  },

  // The permission for the camera. 'old': the browser blocks the camera and has no camera button, thus
  // the steps for the parent come. 'blocked': the camera button of the browser comes, and the steps
  // come when the button did not help. 'denied': a person closed the question. Then the settings.
  permission: [
    ...['old', 'blocked', 'denied'].map((kind) => async (size) => {
      const { ctx, page, errors } = await bodyPage(size, { game: 'fruit', camera: kind === 'old' ? 'blocked' : kind, android: true, oldBrowser: kind === 'old' });
      const err = await until(page, () => document.querySelector('.body-stage').classList.contains('is-error'), null, 6000);
      const status = await page.$eval('.body-stage', (s) => s.dataset.status);
      const steps = () => page.locator('.body-steps li').count();
      const fits = () => page.$eval('.body-card', (c) => {
        const r = c.getBoundingClientRect();
        const s = c.closest('.body-stage').getBoundingClientRect();
        return r.top >= s.top && r.bottom <= s.bottom && r.left >= s.left && r.right <= s.right;
      });
      await page.waitForTimeout(500);
      await shot(page, `camera-${kind}-${size}`);
      const buttons = await page.locator('.body-buttons > *').count();
      const button = await askButton(page);
      let ok = err && status === (kind === 'old' ? 'blocked' : kind) && buttons === 2 && await fits();
      ok = ok && await steps() === (kind === 'old' ? 3 : 0) && button === (kind === 'old' ? 'none' : 'ok');
      let info = `${kind}: status=${status} buttons=${buttons} button=${button}`;
      if (kind === 'blocked') {
        await page.$eval('.camera-btn', (b) => b.dispatchEvent(new Event('cancel')));
        await page.waitForTimeout(700);
        await shot(page, `camera-steps-${size}`);
        const after = `${await steps()} ${await askButton(page)} ${await fits()}`;
        ok = ok && after === '3 ok true';
        info += ` after a "no": ${after}`;
      }
      if (kind === 'denied') {
        // A press with a game controller: the page asks again by itself.
        await page.$eval('.camera-btn', (b) => b.dispatchEvent(new MouseEvent('click', { bubbles: true })));
        const asked = await until(page, () => window.__cameraCalls === 2, null, 4000);
        ok = ok && asked;
        info += ` controller: asked again=${asked}`;
      }
      if (kind === 'old') {
        await page.evaluate(() => window.__allowCamera());
        const again = await until(page, () => window.__cameraCalls === 2, null, 4000);
        ok = ok && again;
        info += ` allowed: again=${again}`;
      }
      await ctx.close();
      return { ok: ok && !errors.length, info: `${info} ${errors.join(' | ')}` };
    }),
    async (size) => {
      const { ctx, page, errors } = await bodyPage(size, { game: 'fruit', camera: 'blocked' });
      await page.evaluate(() => { location.hash = '#/'; });
      const gear = page.locator('.settings-btn').first();
      await gear.waitFor();
      await page.waitForTimeout(500);
      const r = await gear.boundingBox();
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
      await page.mouse.down();
      await page.waitForSelector('.set-camera', { timeout: 6000 });
      await page.mouse.up();
      await page.locator('.camera-again .camera-btn').waitFor();
      await page.locator('.camera-again').scrollIntoViewIfNeeded();
      await page.waitForTimeout(600);
      const button = await askButton(page);
      await shot(page, `camera-settings-${size}`);
      await ctx.close();
      return { ok: button === 'ok' && !errors.length, info: `settings: button=${button} ${errors.join(' | ')}` };
    },
  ],

  // The real camera code and the real body tracker, with the test camera of the browser. The other
  // checks give test bodies in place of the camera. With no permission, the camera button comes, and
  // a tap on it opens the camera (this browser has no window, thus the test gives the permission).
  camera: [{ allow: true }, { allow: false }, { allow: true, worker: false }].map(({ allow, worker = true }) => async (size) => {
    const real = await chromium.launch({ channel: 'chromium', args: ['--use-fake-device-for-media-stream'] });
    try {
      const { origin } = new URL(server.url);
      const ctx = await newContext(real, size);
      if (allow) await ctx.grantPermissions(['camera'], { origin });
      // A browser that cannot run the tracker in a worker: the page does the work.
      if (!worker) await ctx.addInitScript(() => { delete window.OffscreenCanvas; });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(server.url);
      await page.locator('.play-btn').click({ force: true });
      await page.waitForTimeout(300);
      await page.evaluate(() => { location.hash = '#/play/kite'; });
      const status = (want) => until(page, (w) => document.querySelector('.body-stage')?.dataset.status === w, want, 30000);
      let info = '';
      let ok = true;
      if (!allow) {
        const blocked = await status('blocked');
        await page.waitForTimeout(800);
        const button = await askButton(page);
        await page.evaluate(() => {
          window.__kinds = '';
          document.querySelector('.camera-btn').addEventListener('track', (e) => { window.__kinds += e.target.track.kind; });
        });
        await ctx.grantPermissions(['camera'], { origin });
        await page.locator('.camera-btn').click();
        info = `blocked=${blocked} button=${button} `;
        ok = blocked && button === 'ok';
      }
      const on = await status('on');
      await page.waitForTimeout(500);
      const { video, live, kinds } = await page.$eval('.body-video', (v) => ({ video: v.videoWidth, live: v.srcObject?.getTracks().map((x) => `${x.kind} ${x.readyState}`).join(), kinds: window.__kinds }));
      // The tracker gets the pictures. The speed comes after 2 seconds, or later on a slow computer.
      await page.waitForTimeout(3500);
      const readSpeed = () => page.evaluate(async () => ({ ...(await import('/js/core/body.js')).trackerSpeed }));
      let speed = await readSpeed();
      for (const stop = Date.now() + 20000; speed.perSecond <= 1 && Date.now() < stop; speed = await readSpeed()) await page.waitForTimeout(500);
      ok = ok && on && video > 0 && live === 'video live' && (allow || kinds === 'video') && speed.perSecond > 1 && speed.worker === worker && !errors.length;
      return { ok, info: `${info}on=${on} video=${video} tracks=${live} from the button=${kinds ?? 'no'} worker=${speed.worker} looks=${speed.perSecond.toFixed(0)}/s ${speed.ms.toFixed(0)} ms ${errors.join(' | ')}` };
    } finally {
      await real.close();
    }
  }),

  // With no camera, the child plays with touch.
  async touch(size) {
    const out = [];
    for (const camera of ['none', 'blocked']) {
      const { ctx, page, errors } = await bodyPage(size, { game: 'body', camera });
      const err = await until(page, () => document.querySelector('.body-stage').classList.contains('is-error'), null, 6000);
      const text = await message(page);
      const buttons = await page.locator('.body-buttons > *').count();
      await shot(page, `body-${camera}-${size}`);
      await playByTouch(page);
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
    await playByTouch(page);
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
    // Bé làm tượng with touch: after the music, tap the two wrong pictures, then the right one.
    // The card at the top stays hidden. After two wrong taps, the right picture calls the child.
    {
      const { ctx, page, errors } = await bodyPage(size, { game: 'freeze', camera: 'none', level: 2 });
      await playByTouch(page);
      await until(page, () => document.querySelector('.fz-choices.is-dancing'), null, 15000);
      const still = await until(page, () => document.querySelector('.fz-choice') && !document.querySelector('.fz-choices.is-dancing'), null, 15000);
      const shape = await page.$eval('.fz-cards .bp-card', (c) => c.dataset.shape);
      const count = await page.locator('.fz-choice').count();
      await shot(page, `freeze-touch-${size}`);
      const hidden = await page.$eval('.fz-cards', (c) => c.classList.contains('is-hidden'));
      let r;
      for (let k = 0; k < 2; k++) {
        r = await page.locator(`.fz-choice:not([data-shape="${shape}"])`).nth(k).boundingBox();
        await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
        await page.waitForTimeout(1800);
      }
      const help = await page.locator(`.fz-choice.is-help[data-shape="${shape}"]`).count();
      const afterWrong = await score(page, 'freeze');
      r = await page.locator(`.fz-choice[data-shape="${shape}"]`).boundingBox();
      await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
      const up = await scoreChange(page, 'freeze', afterWrong, 8000);
      await ctx.close();
      out.push({ ok: still && count === 3 && hidden && help === 1 && up && !errors.length, info: `statue by touch: still=${still} choices=${count} card hidden=${hidden} help=${help} up=${up} ${errors.join(' | ')}` });
    }
    // Con cò bay with touch: each tap on the stork is a flap.
    {
      const { ctx, page, errors } = await bodyPage(size, { game: 'stork', camera: 'none', level: 3 });
      await playByTouch(page);
      await until(page, () => document.querySelector('.sk-stork'));
      const before = await score(page, 'stork');
      const clouds = await page.locator('.sk-cloud').count();
      // Sỏi says the verse and the instruction first. The stork does not fly before the end of the talk.
      const said = VI['stork.flyTouch'];
      await until(page, (x) => document.getElementById('caption')?.textContent.includes(x), said, 30000);
      await page.waitForTimeout(Math.min(4000, 700 + said.length * 45) + 400);
      let taps = 0;
      for (let k = 0; k < 14 && !(await page.locator('.sk-stork.is-home').count()); k++) {
        const r = await page.locator('.sk-stork').boundingBox();
        await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
        taps++;
        await page.waitForTimeout(450);
      }
      await shot(page, `stork-touch-${size}`);
      const up = await scoreChange(page, 'stork', before, 10000);
      await ctx.close();
      out.push({ ok: up && taps === clouds && !errors.length, info: `stork by touch: clouds=${clouds} taps=${taps} up=${up} ${errors.join(' | ')}` });
    }
    // Nhảy dây with touch, level 4: tap Jump for a low rope, and Sit for a high rope.
    {
      const { ctx, page, errors } = await bodyPage(size, { game: 'rope', camera: 'none', level: 4, step: 1 });
      await playByTouch(page);
      await until(page, () => document.querySelector('.rp-rope')?.dataset.on === '1', null, 30000);
      const before = await score(page, 'rope');
      const buttons = await page.locator('.rp-btn').count();
      let taps = 0;
      for (let turn = 0; turn < 12; turn++) {
        const { wait, kind, on } = await page.$eval('.rp-rope', (s) => ({ wait: s.dataset.next - performance.now(), kind: s.dataset.kind, on: s.dataset.on }));
        if (on !== '1') break;
        await page.waitForTimeout(Math.max(0, wait - (kind === 'high' ? 300 : 150)));
        // When the round ended in this time, the buttons can be different.
        const r = await page.locator(kind === 'high' ? '.rp-duck' : '.rp-jump').boundingBox();
        if (!r) break;
        await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
        taps++;
        if (turn === 1) await shot(page, `rope-touch-${size}`);
        // The game decides a turn some time after the rope comes down (round.window). Then the
        // kind of the next rope is known.
        await page.waitForTimeout(900);
        if ((await score(page, 'rope')) !== before) break;
      }
      const up = await scoreChange(page, 'rope', before, 6000);
      await ctx.close();
      out.push({ ok: up && buttons === 2 && !errors.length, info: `rope by touch: buttons=${buttons} taps=${taps} up=${up} ${errors.join(' | ')}` });
    }
    // Tàu lửa with touch, level 3: tap the feet, then stop at the right station.
    {
      const { ctx, page, errors } = await bodyPage(size, { game: 'train', camera: 'none', level: 3 });
      await playByTouch(page);
      await until(page, () => document.querySelector('.tr-band')?.dataset.on === '1', null, 30000);
      const before = await score(page, 'train');
      const feet = await page.locator('.tr-foot').count();
      const { goal } = await trainState(page);
      let taps = 0;
      for (let k = 0; k < 80 && (await trainState(page)).pos < goal - 0.9; k++) {
        const r = await page.locator(k % 2 ? '.tr-foot-right' : '.tr-foot-left').boundingBox();
        await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
        taps++;
        if (k === 6) await shot(page, `train-touch-${size}`);
        await page.waitForTimeout(260);
      }
      const up = await scoreChange(page, 'train', before, 8000);
      await ctx.close();
      out.push({ ok: up && feet === 2 && !errors.length, info: `train by touch: feet=${feet} taps=${taps} up=${up} ${errors.join(' | ')}` });
    }
    return { ok: out.every((o) => o.ok), info: out.map((o) => o.info).join('; ') };
  },
};

const names = checksArg ? checksArg.split(',') : Object.keys(CHECKS);
// A check is one function, or a list of functions that run at the same time.
// snow:2 is only the second function of the list.
const jobs = sizes.flatMap((size) => names.flatMap((arg) => {
  const [name, nth] = arg.split(':'), list = [CHECKS[name]].flat();
  return (nth ? [list[nth - 1]] : list).map((check) => ({ size, name: arg, check }));
}));
const run = async ({ size, name, check }) => {
  const t0 = Date.now();
  try {
    const r = await check.call(CHECKS, size);
    return { size, name, ...r, s: ((Date.now() - t0) / 1000).toFixed(1) };
  } catch (e) {
    // The line of this tool where the error came, so that a failure is easy to find.
    const line = (e.stack || '').split('\n').find((l) => l.includes('body.mjs'))?.match(/:(\d+):\d+\)?$/)?.[1];
    return { size, name, ok: false, info: `${e.message.split('\n')[0]}${line ? ` (line ${line})` : ''}`, s: ((Date.now() - t0) / 1000).toFixed(1) };
  }
};
// Print each result at once, because all the checks together take a long time.
const results = await pool(jobs, 3, async (job) => {
  const r = await run(job);
  console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.size} ${r.name} (${r.s} s) ${r.info}`);
  return r;
});
const bad = results.filter((r) => !r.ok).length;
console.log(`${results.length - bad}/${results.length} checks OK`);
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
