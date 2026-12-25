// Plays the village like a child: the walk on the map, the three repairs of the first day, the clouds that go
// away, the games at the places, the snow globe, and the room. Usage: npm run world [-- 390x844,844x390 [day,seasons,calendar]]

import { loadPlaywright, startServer, newContext, pool, shot } from './common.mjs';
import { ORDER, GIFTS, newTree, pull } from '../../js/logic/tet.js';
import { REPAIRS, REPAIR_IDS, emptyWorld, putPiece } from '../../js/logic/world.js';

const SIZES = process.argv[2] ? process.argv[2].split(',') : ['390x844', '360x640', '844x390', '820x1180', '1180x820'];
const { chromium } = await loadPlaywright();
const server = await startServer();

async function run(size) {
  const problems = [], notes = [];
  const bad = (text) => problems.push(`${size}: ${text}`);
  const browser = await chromium.launch();
  const ctx = await newContext(browser, size, { serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => bad(`error: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) bad(`${r.status()} ${r.url()}`); });
  const world = () => page.evaluate(() => JSON.parse(localStorage.getItem('coine.world') || 'null'));
  const hash = (h, timeout = 6000) => page.waitForFunction((x) => location.hash === x, h, { timeout }).then(() => true, () => { bad(`did not open ${h}`); return false; });
  const middle = async (target) => { const r = await (typeof target === 'string' ? page.locator(target).first() : target).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  // A tap at the middle of the element, as a finger does: the thing on top gets it.
  const tap = async (target) => { const [x, y] = await middle(target); await page.touchscreen.tap(x, y); };
  const drag = async (from, to) => {
    const [x, y] = await middle(from), [X, Y] = Array.isArray(to) ? to : await middle(to);
    await page.mouse.move(x, y); await page.mouse.down();
    for (let k = 1; k <= 8; k++) await page.mouse.move(x + ((X - x) * k) / 8, y + ((Y - y) * k) / 8);
    await page.mouse.up();
  };
  /** Each control must be on the screen and must get the tap at its middle. */
  const reachable = async (selector, where) => {
    const out = await page.evaluate((s) => [...document.querySelectorAll(s)].flatMap((n) => {
      const r = n.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, name = `${n.className} ${n.dataset.place || n.dataset.piece || n.getAttribute('aria-label') || ''}`;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return [`${name} is outside`];
      const hit = document.elementFromPoint(x, y);
      if (!n.contains(hit)) return [`${name} is under ${hit?.className?.baseVal ?? hit?.className}`];
      // A finger that is 30 px away from the middle must also get the control.
      const near = [[30, 0], [-30, 0], [0, 30], [0, -30]].filter(([a, b]) => n.contains(document.elementFromPoint(x + a, y + b))).length;
      return near < 3 ? [`${name} is small: ${Math.round(r.width)}x${Math.round(r.height)}, ${near} of 4 points`] : [];
    }), selector);
    for (const o of out) bad(`${where}: ${o}`);
  };
  try {
    await page.goto(server.url);
    await page.locator('.play-btn').tap({ force: true });
    await page.locator('.world-map .w-scene.is-ready').waitFor();
    await page.addStyleTag({ content: '.caption { display: none !important; }' });
    await page.waitForTimeout(500);
    await shot(page, `world-${size}-map-first`);
    if (await page.locator('.w-need.is-repair').count() !== 3) bad('the first map must have 3 repairs');
    if (await page.locator('.w-spot[data-place="school"]').count()) bad('the school is open before the bridge is good');
    await reachable('.w-spot:not(.is-cloud), .w-bar button', 'first map');
    const figures = await page.evaluate(() => [...document.querySelectorAll('.w-figure')].filter((n) => { const r = n.getBoundingClientRect(); return r.left > -r.width / 2 && r.right < innerWidth + r.width / 2 && r.bottom > 0 && r.top < innerHeight; }).length);
    if (figures !== 2) bad(`${figures} of 2 figures are on the screen`);

    // The roof: a wrong piece goes back, and the right pieces stay.
    await tap('.w-spot[data-place="home"]');
    const start = Date.now();
    await hash('#/place/home');
    notes.push(`walk ${Date.now() - start} ms`);
    await page.locator('.w-tray .w-piece').first().waitFor();
    await page.waitForTimeout(400);
    await shot(page, `world-${size}-roof`);
    await reachable('.w-piece', 'roof');
    const labels = await page.evaluate(() => [...document.querySelectorAll('.w-hole')].map((n) => n.getAttribute('aria-label')));
    const hole = (label) => page.locator(`.w-hole[aria-label="${label}"]`);
    await drag('.w-roof-circle', hole(labels[1]));
    await page.waitForTimeout(500);
    if ((await world())?.repairs.roof.length) bad('a circle went in the hole of a square');
    for (const [i, piece] of ['roof-circle', 'roof-square', 'roof-triangle', 'roof-rectangle'].entries()) {
      // Two pieces with a drag, and two pieces with a tap on the piece and a tap on the hole.
      const label = await page.locator(`.w-${piece}`).getAttribute('aria-label');
      if (i < 2) await drag(`.w-${piece}`, hole(label)); else {
        // The tap is not exactly on the hole.
        await tap(`.w-${piece}`);
        const [hx, hy] = await middle(hole(label));
        await page.touchscreen.tap(hx + 32, hy);
      }
      await page.waitForTimeout(250);
      if (!(await world()).repairs.roof.includes(piece)) bad(`${piece} is not in the roof`);
    }
    await page.locator('.star-gift').waitFor({ timeout: 15000 });
    await shot(page, `world-${size}-gift`);
    await page.locator('.w-games .w-game').first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(900);
    await shot(page, `world-${size}-home`);
    if (await page.locator('.w-games .w-game:not(.w-more)').count() !== 4) bad('the home must show the room and 3 games');
    await reachable('.w-games .w-game', 'home');

    // The garden.
    await tap('.home-btn');
    await hash('#/');
    await page.locator('.world-map .w-scene.is-ready').waitFor();
    await tap('.w-spot[data-place="garden"]');
    await hash('#/place/garden');
    await page.locator('.w-weed').first().waitFor();
    await page.waitForTimeout(400);
    await shot(page, `world-${size}-weeds`);
    for (let n = 5; n > 0; n--) { await tap('.w-weed:not(.is-out)'); await page.waitForTimeout(150); }
    await page.locator('.w-tray .w-piece').first().waitFor();
    await page.waitForTimeout(200);
    await shot(page, `world-${size}-plants`);
    await reachable('.w-piece, .w-hole', 'garden');
    for (const [i, piece] of ['plant-carrot', 'plant-tomato', 'plant-melon'].entries()) {
      const label = await page.locator(`.w-${piece}`).getAttribute('aria-label');
      if (i) await drag(`.w-${piece}`, hole(label)); else { await tap(`.w-${piece}`); await tap(hole(label)); }
      await page.waitForTimeout(250);
    }
    if ((await world()).repairs.garden.length !== 8) bad(`the garden has ${(await world()).repairs.garden.length} of 8 parts`);
    await page.locator('.w-games .w-game').first().waitFor({ timeout: 20000 });

    // The bridge: the numbers in order. Then the clouds go away.
    await page.evaluate(() => { location.hash = '#/place/bridge'; });
    await page.locator('.w-tray .w-piece').nth(4).waitFor();
    await page.waitForTimeout(400);
    await shot(page, `world-${size}-planks`);
    await reachable('.w-piece', 'bridge');
    await tap('.w-plank-3');
    await page.waitForTimeout(300);
    if ((await world()).repairs.bridge.length) bad('plank 3 went first');
    const [mx, my] = await page.evaluate(() => { const r = document.querySelector('.w-scene').getBoundingClientRect(); return [r.left + r.width * 0.49, r.top + r.height * 0.42]; });
    for (let n = 1; n <= 5; n++) {
      if (n % 2) await tap(`.w-plank-${n}`); else await drag(`.w-plank-${n}`, [mx, my]);
      await page.waitForTimeout(250);
      if (n === 3) await shot(page, `world-${size}-planks-3`);
    }
    if ((await world()).repairs.bridge.length !== 5) bad(`the bridge has ${(await world()).repairs.bridge.length} of 5 planks`);
    await hash('#/', 25000);
    await page.locator('.w-clouds.is-going').waitFor();
    await page.waitForTimeout(1300);
    await shot(page, `world-${size}-clouds-go`);
    await page.waitForTimeout(4200);
    if (await page.locator('.w-clouds').count()) bad('the clouds are still there');
    await shot(page, `world-${size}-map`);
    if (await page.locator('.w-spot:not(.is-small)').count() !== 12) bad('the map must have 12 places');
    if (await page.locator('.w-need').count() !== 3) bad('the map must have 3 bubbles');
    await reachable('.w-spot, .w-bar button', 'map');

    // A place on the other side, a game, and back to the place.
    await tap('.w-spot[data-place="school"]');
    await hash('#/place/school');
    await page.waitForTimeout(900);
    await shot(page, `world-${size}-school`);
    await tap('.w-game-letters');
    await hash('#/play/letters');
    await page.locator('.home-btn').tap({ force: true });
    await hash('#/place/school');
    // The yard has the game that its picture shows. The button with three points shows all the games of the yard.
    await page.evaluate(() => { location.hash = '#/place/dinh'; });
    await page.locator('.world-place[data-place="dinh"] .w-game-rongran').waitFor();
    await page.waitForTimeout(700);
    await shot(page, `world-${size}-yard`);
    await reachable('.w-games button', 'the yard');
    await tap('.w-more');
    await page.locator('.w-game-bitmat').waitFor();
    await page.waitForTimeout(700);
    await shot(page, `world-${size}-yard-all`);
    if (await page.locator('.w-games .w-game').count() < 9 || await page.locator('.w-more').count()) bad('the yard does not show all its games');
    await reachable('.w-games button', 'all the games of the yard');
    for (const id of ['library', 'dinh', 'banyan', 'market', 'workshop', 'car', 'rong', 'field', 'garden', 'bridge']) {
      await page.evaluate((x) => { location.hash = `#/place/${x}`; }, id);
      await page.locator(`.world-place[data-place="${id}"] .w-scene.is-ready`).waitFor();
      await page.waitForTimeout(700);
      await shot(page, `world-${size}-${id}`);
      await reachable('.w-games .w-game', id);
    }

    // A present waits on the snow island: snow comes out of the house on the map, and the globe has the present.
    await page.evaluate(() => { location.hash = '#/'; });
    await page.locator('.w-spot[data-place="home"] .w-need.is-call .w-snow i').first().waitFor();
    await page.evaluate(() => { location.hash = '#/place/home'; });
    await page.locator('.w-globe.has-present .sg-land.is-ready').waitFor();
    await page.waitForTimeout(900);
    await shot(page, `world-${size}-globe`);
    // The way in, with no camera: the globe comes near, and the card has the button for touch. The way back: the globe is in the house.
    const goes = (fn, what) => page.waitForFunction(fn, null, { polling: 'raf', timeout: 6000 }).then(() => true, () => { bad(what); return false; });
    const journey = async (name, hurry) => {
      const begin = Date.now();
      await tap('.w-globe');
      await goes(() => document.querySelector('.sg-way'), `${name}: no globe on the way`);
      if (hurry) await page.touchscreen.tap(...size.split('x').map((v) => Number(v) / 2));
      await goes(() => location.hash === '#/play/snow' && document.querySelector('.body-stage.has-glass') && !document.querySelector('.sg-way'), `${name}: the globe did not come to the camera screen`);
      const time = Date.now() - begin;
      await page.locator('.body-stage.is-error .body-touch').waitFor();
      const covers = await page.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect(), g = box('.body-stage .sg'), c = box('.body-card'), top = g.top + g.height * 0.03, out = [];
        if (g.left + g.width * 0.1 < 0 || g.right - g.width * 0.1 > innerWidth || g.bottom > innerHeight + 2) out.push('the globe is not complete on the screen');
        if (c.left < g.right - g.width * 0.1 && c.right > g.left + g.width * 0.1 && c.bottom > top + g.height * 0.1) out.push('the card covers the globe');
        return out;
      });
      for (const c of covers) bad(`${name}: ${c}`);
      await shot(page, `world-${size}-glass`);
      await tap('.body-touch');
      await goes(() => document.querySelector('.sn-scene')?.dataset.mode === 'touch' && !document.querySelector('.sg-white'), `${name}: the island did not come`);
      await tap('.home-btn');
      await goes(() => location.hash === '#/place/home' && document.querySelector('.w-globe') && !document.querySelector('.sg-way') && document.querySelector('.w-globe .sg').style.visibility !== 'hidden', `${name}: the globe is not in the house again`);
      await page.waitForTimeout(700);
      await reachable('.w-games .w-game', `home after ${name}`);
      return time;
    };
    const times = [await journey('the first journey'), await journey('the second journey'), await journey('the journey with a tap', true)];
    notes.push(`globe ${times.join(', ')} ms`);
    if (times[1] > times[0]) bad(`the second journey is not shorter: ${times}`);
    if (!(await world()).globe) bad('the village does not remember the globe');

    // With all the places open, the house has all its games, and the globe is still the largest.
    await page.evaluate(() => import('/js/core/state.js').then((m) => m.updateSettings({ allOpen: true })));
    await page.evaluate(() => { location.hash = '#/'; });
    await page.waitForTimeout(300);
    await page.evaluate(() => { location.hash = '#/place/home'; });
    await page.locator('.w-games .w-game').nth(8).waitFor();
    await page.waitForTimeout(1000);
    await shot(page, `world-${size}-home-all`);
    await reachable('.w-games .w-game, .w-bar button', 'home with all the games');
    await page.evaluate(() => import('/js/core/state.js').then((m) => m.updateSettings({ allOpen: false })));

    // The room: the gifts of the three repairs are in the box.
    await page.evaluate(() => { location.hash = '#/room'; });
    await page.locator('.w-box-thing').nth(2).waitFor();
    await page.waitForTimeout(500);
    await reachable('.w-thing', 'room');
    // The village around the room covers the whole screen.
    const around = await page.locator('.w-room-out').boundingBox(), [wide, high] = size.split('x').map(Number);
    if (around.x > 0 || around.y > 0 || around.x + around.width < wide || around.y + around.height < high) bad(`the village around the room does not cover the screen: ${JSON.stringify(around)}`);
    // On a small phone the box scrolls.
    const inBox = (id) => page.evaluate((x) => document.querySelector(`.w-box-thing[data-thing="${x}"]`).scrollIntoView({ inline: 'center', block: 'center' }), id);
    await inBox('lamp');
    await tap('.w-box-thing[data-thing="lamp"]');
    await inBox('frame');
    await drag('.w-box-thing[data-thing="frame"]', await page.evaluate(() => { const r = document.querySelector('.w-room').getBoundingClientRect(); return [r.left + r.width * 0.25, r.top + r.height * 0.3]; }));
    await inBox('plant');
    await drag('.w-box-thing[data-thing="plant"]', await page.evaluate(() => { const r = document.querySelector('.w-room').getBoundingClientRect(); return [r.left + r.width * 0.7, r.top + r.height * 0.62]; }));
    let room = (await world()).room;
    if (room.length !== 5) bad(`the room has ${room.map((t) => t.id)}`);
    if (room.find((t) => t.id === 'frame')?.turn !== 'left') bad('the frame is not on the left wall');
    const lamp = () => page.locator('.w-thing-lamp');
    await page.waitForTimeout(500);
    await tap(lamp());
    room = (await world()).room;
    if (room.find((t) => t.id === 'lamp').turn !== 'b') bad('the lamp did not turn');
    await page.waitForTimeout(500);
    await shot(page, `world-${size}-room`);
    await drag(lamp(), '.w-shelf .w-box');
    if ((await world()).room.some((t) => t.id === 'lamp') && await page.locator('.w-box:not(.is-empty)').count()) bad('the lamp did not go back in the box');

    // The card of a star with a gift.
    await page.evaluate(() => import('/js/core/ui.js').then((m) => { m.starPrompt(false, 'nonla', false, 'drum'); }));
    await page.waitForTimeout(700);
    await shot(page, `world-${size}-star`);
    await reachable('.star-village, .star-more', 'star card');
    await page.evaluate(() => { location.hash = '#/list'; });
    await page.waitForTimeout(400);

    // The bubbles are at other places each day. No bubble covers the middle of a different place.
    for (let day = 1; day <= 11; day++) {
      await page.clock.setFixedTime(new Date(2027, 0, day, 10));
      await page.evaluate(() => { location.hash = '#/'; });
      await page.locator('.w-spot').first().waitFor();
      await page.waitForTimeout(250);
      const under = await page.evaluate(() => [...document.querySelectorAll('.w-spot')].filter((n) => { const r = n.getBoundingClientRect(); return !n.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }).map((n) => n.dataset.place));
      if (under.length) bad(`day ${day}: a bubble covers ${under}`);
      await page.evaluate(() => { location.hash = '#/list'; });
      await page.waitForTimeout(120);
    }
  } catch (e) {
    bad(e.message.split('\n').slice(0, 3).join(' '));
    await shot(page, `world-${size}-stop`);
  }
  await browser.close();
  console.log(`${size}: ${problems.length ? `${problems.length} problems` : 'good'} (${notes.join(', ')})`);
  return problems;
}

// The seasons: near Tết, the house on the map calls, and the mai tree of the child stands at the house. In the summer, both
// games are closed, and the globe sleeps.
const TREE = { ...ORDER.reduce(pull, newTree()), grown: 0, water: '2027-02-06', gifts: [...GIFTS], open: ORDER.slice(0, 20) };
const REPAIRED = REPAIR_IDS.reduce((w, id) => [...(REPAIRS[id].first || []), ...REPAIRS[id].pieces].reduce((v, p) => putPiece(v, id, p), w), emptyWorld());
async function season(size, day) {
  const problems = [], bad = (text) => problems.push(`${size} ${day}: ${text}`), tet = day < '2027-03';
  const browser = await chromium.launch(), ctx = await newContext(browser, size, { serviceWorkers: 'block', day });
  await ctx.addInitScript(([tree, world]) => {
    if (sessionStorage.getItem('set')) return;
    sessionStorage.setItem('set', '1');
    localStorage.setItem('coine.settings', JSON.stringify({ lang: 'vi', rest: 0, voice: false, allOpen: true }));
    localStorage.setItem('coine.tet', JSON.stringify({ 2027: tree }));
    // The repairs are done, so the house can call.
    localStorage.setItem('coine.world', JSON.stringify(world));
  }, [TREE, REPAIRED]);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => bad(`error: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) bad(`${r.status()} ${r.url()}`); });
  const go = async (hash, selector) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.locator(selector).first().waitFor(); await page.waitForTimeout(900); };
  const count = (selector) => page.locator(selector).count();
  try {
    await page.goto(server.url);
    await page.locator('.play-btn').tap({ force: true });
    await page.locator('.world-map .w-scene.is-ready').waitFor();
    await go('#/place/home', '.world-place .w-scene.is-ready');
    await page.addStyleTag({ content: '.caption { display: none !important; }' });
    if (await count('.w-asleep') !== 1) bad('the globe does not sleep at the house');
    if (await count('.w-maitree canvas') !== (tet ? 1 : 0)) bad('the mai tree is not as it must be in this season');
    await shot(page, `world-${size}-${tet ? 'tet' : 'summer'}`);
    const small = await page.evaluate(() => [...document.querySelectorAll('.w-games .w-game')].filter((n) => { const r = n.getBoundingClientRect(); return r.width < 80 || r.height < 80 || r.left < 0 || r.right > innerWidth || !n.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }).map((n) => n.className));
    if (small.length) bad(`these games are small or covered: ${small}`);
    // A tap on the globe that sleeps does not open the island.
    await page.locator('.w-asleep').tap({ force: true });
    await page.waitForTimeout(900);
    if (await page.evaluate(() => location.hash) !== '#/place/home' || await count('.sg-way')) bad('the globe that sleeps opened');
    await go('#/', '.world-map .w-scene.is-ready');
    if (await count('.w-need.is-tet .w-snow i') > 0 !== tet) bad('the house on the map is not as it must be in this season');
    await go('#/list', '.game-btn');
    if (await count('.game-btn-snow')) bad('the snow island is in the list');
    // A link to a game that is closed opens the village.
    await page.evaluate(() => { location.hash = '#/play/snow'; });
    await page.waitForFunction(() => location.hash === '#/' || document.querySelector('.world-map'), null, { timeout: 4000 }).catch(() => bad('the way to a closed game does not go to the village'));
    if (await count('.sn-scene')) bad('the closed snow island is open');
    if (tet) {
      await go('#/place/home', '.w-maitree canvas');
      await page.locator('.w-maitree').tap({ force: true });
      await page.waitForFunction(() => location.hash === '#/play/tet').catch(() => bad('the mai tree does not open the game'));
    }
    // The calendar goes to a day in the winter. The globe is awake there, and the tree of the child does not change.
    await page.evaluate(() => import('/js/core/clock.js').then((m) => m.travelTo('2026-12-10')));
    await go('#/place/home', '.w-globe .sg-land.is-ready');
    if (await count('.w-asleep') || await count('.w-game-tet')) bad('the calendar does not open the island');
  } catch (e) {
    bad(e.message.split('\n').slice(0, 3).join(' '));
    await shot(page, `world-${size}-${day}-stop`);
  }
  await browser.close();
  console.log(`${size} ${day}: ${problems.length ? `${problems.length} problems` : 'good'}`);
  return problems;
}

/** The calendar in the room: the child finds it, turns its pages, goes to the special days, plays there, and comes back. */
async function calendar(size) {
  const problems = [], bad = (text) => problems.push(`${size} calendar: ${text}`);
  const browser = await chromium.launch(), ctx = await newContext(browser, size, { serviceWorkers: 'block' });
  await ctx.addInitScript((world) => {
    if (sessionStorage.getItem('set')) return;
    sessionStorage.setItem('set', '1');
    localStorage.setItem('coine.settings', JSON.stringify({ lang: 'vi', rest: 0, voice: false, allOpen: true }));
    localStorage.setItem('coine.world', JSON.stringify(world));
  }, REPAIRED);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => bad(`error: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) bad(`${r.status()} ${r.url()}`); });
  const tap = async (selector) => { const r = await page.locator(selector).first().boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
  const day = async (want, what) => { await page.waitForFunction((d) => document.querySelector('.world-calendar')?.dataset.day === d && !document.querySelector('.cal-block.is-running'), want, { timeout: 9000 }).catch(async () => bad(`${what}: the day is ${await page.locator('.world-calendar').getAttribute('data-day')}, not ${want}`)); await page.waitForTimeout(700); };
  const hash = (h) => page.waitForFunction((x) => location.hash === x, h).catch(() => bad(`did not open ${h}`));
  const trees = () => page.evaluate(() => { const d = JSON.parse(localStorage.getItem('coine.tet') || '{}'); return Object.keys(d).join(); });
  try {
    await page.goto(server.url);
    await page.locator('.play-btn').tap({ force: true });
    await page.locator('.world-map .w-scene.is-ready').waitFor();
    await page.addStyleTag({ content: '.caption { display: none !important; }' });
    if (await page.locator('.cal-trip').count()) bad('the map shows a calendar on the real day');
    await page.evaluate(() => { location.hash = '#/room'; });
    await page.locator('.cal-post').waitFor();
    await page.waitForTimeout(500);
    await tap('.cal-post');
    await hash('#/calendar');
    await day('2026-12-10', 'at the start');
    // A finger turns the page, and turns it back.
    const box = await page.locator('.cal-pages').boundingBox(), x = box.x + box.width * 0.62, y = box.y + box.height * 0.6;
    const swipe = async (dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 6 }); await page.mouse.up(); };
    await swipe(-90, 8); await day('2026-12-11', 'a swipe to the left');
    await page.touchscreen.tap(x, y); await day('2026-12-12', 'a tap on the right side');
    await page.touchscreen.tap(box.x + box.width * 0.12, y); await day('2026-12-11', 'a tap on the left side');
    await swipe(90, 0); await day('2026-12-10', 'a swipe to the right');
    await swipe(-20, 0); await day('2026-12-10', 'a swipe that is too short');
    if (await page.locator('.cal-today:not(.is-hidden)').count()) bad('the button for today shows on the real day');
    const small = await page.evaluate(() => [...document.querySelectorAll('.cal-jump:not(.is-hidden), .cal-tree, .cal-globe:not(.is-hidden)')].filter((n) => { const r = n.getBoundingClientRect(); return r.width < 80 || r.height < 80 || r.left < -2 || r.right > innerWidth + 2 || !n.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }).map((n) => n.className));
    if (small.length) bad(`these are small or covered: ${small}`);
    // The next special days.
    await tap('.cal-jump.is-after'); await day('2027-01-22', 'the day of the leaves');
    await shot(page, `world-${size}-calendar-mai`);
    if (await page.locator('.cal-globe:not(.is-hidden)').count()) bad('the snow globe is there near Tết');
    await tap('.cal-tree'); await hash('#/play/tet');
    await page.waitForTimeout(500);
    await page.evaluate(() => { location.hash = '#/calendar'; });
    await day('2027-01-22', 'after the game');
    // The button goes from one special day to the next one. Between the leaves and Tết there are more of them.
    const shown = () => page.locator('.world-calendar').getAttribute('data-day'), still = () => page.waitForFunction(() => !document.querySelector('.cal-block.is-running'));
    for (let n = 0; n < 8 && (await shown()) < '2027-02-06'; n++) { const from = await shown(); await tap('.cal-jump.is-after'); await page.waitForFunction((d) => document.querySelector('.world-calendar')?.dataset.day !== d, from); await still(); }
    await day('2027-02-06', 'the first day of Tết');
    await shot(page, `world-${size}-calendar-tet`);
    // The map shows the day, and the calendar comes back from there.
    await page.evaluate(() => { location.hash = '#/'; });
    await page.locator('.cal-trip').waitFor();
    await page.waitForTimeout(500);
    if (!await page.locator('.w-need.is-tet').count()) bad('the house does not call for the mai tree');
    await tap('.cal-trip'); await hash('#/calendar');
    await day('2027-02-06', 'from the map');
    await tap('.cal-today'); await day('2026-12-10', 'back to today');
    if ((await trees()).includes('2027')) bad('the trip changed the tree of the year');
    // A page of the last day does not turn, and the calendar still works.
    await page.evaluate(() => import('/js/core/clock.js').then((m) => { m.travelTo('2027-12-11'); location.hash = '#/room'; }));
    await page.locator('.cal-post').waitFor();
    await page.evaluate(() => { location.hash = '#/calendar'; });
    await day('2027-12-11', 'the last page');
    await swipe(-90, 0); await day('2027-12-11', 'after the last page');
    await swipe(90, 0); await day('2027-12-10', 'back from the last page');
  } catch (e) {
    bad(e.message.split('\n').slice(0, 3).join(' '));
    await shot(page, `world-${size}-calendar-stop`);
  }
  await browser.close();
  console.log(`${size} calendar: ${problems.length ? `${problems.length} problems` : 'good'}`);
  return problems;
}

const PARTS = (process.argv[3] || 'day,seasons,calendar').split(',');
const jobs = [...(PARTS.includes('day') ? SIZES : []).map((size) => () => run(size)), ...(PARTS.includes('seasons') ? SIZES : []).flatMap((size) => ['2027-02-07', '2027-07-01'].map((day) => () => season(size, day))), ...(PARTS.includes('calendar') ? SIZES : []).map((size) => () => calendar(size))];
const problems = (await pool(jobs, 3, (job) => job())).flat();
server.close();
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log('The village works at all the sizes.');
