// Play-through test: play one round of each game like a child, at several screen sizes.
// Usage: node tools/browser/play.mjs [sizes] [runs]
//   sizes a list such as 412x750,740x360 (default: PLAY_SIZES in common.mjs)
//   runs  a list such as numbers:3,share:2,music (default: all runs below)
//         game:level.step.up starts at a step of the level, after some good rounds (lessons:5.3.1).
// Each run taps the place of each control, as a finger does, so a covered control does not work.
// A run passes when the game records a correct answer, or, for free play, when the action shows.
// The layout check also runs during play. The tool ends with exit code 1 when a run fails.

import { layoutCheck } from './check.mjs';
import { BOOKS } from '../../js/logic/books.js';
import { loadPlaywright, startServer, newContext, pool, quiet, shot, PLAY_SIZES } from './common.mjs';

const [sizesArg, runsArg] = process.argv.slice(2);
const sizes = sizesArg ? sizesArg.split(',') : PLAY_SIZES;
const RUNS = [
  'build:1', 'build:3', 'build:4.2', 'farm:1', 'farm:2.2', 'farm:3.2', 'farm:4.2', 'coloring', 'numbers:1', 'numbers:2', 'numbers:3', 'numbers:4', 'numbers:5', 'share:1', 'share:2', 'share:3',
  'patterns:1', 'patterns:7', 'shapes:1', 'shapes:3', 'sorting:1', 'sorting:2', 'letters:2', 'letters:3', 'tones:2', 'tones:3', 'trace:1', 'trace:2',
  'dots:1', 'memory:1', 'memory:4', 'where:1', 'where:2', 'where:3', 'feelings:2', 'feelings:3',
  'oanquan:1', 'oanquan:2', 'taptamvong:1', 'taptamvong:3', 'oantuti', 'choichuyen:1', 'chichi:1', 'nuna:1', 'loco:1', 'loco:2', 'bitmat:1', 'rongran:1',
  'go:1', 'go:1.3', 'go:2', 'go:3.3', 'go:4.3', 'go:5', 'go:6', 'go:6.2',
  'chess:1', 'chess:2.3', 'chess:3.3', 'chess:4.3', 'chess:5', 'chess:5.3', 'chess:6', 'chess:6.3', 'chess:7', 'chess:7.3', 'chess:8', 'chess:8.3', 'spot:1', 'spot:3', 'seek:1', 'seek:3', 'seek:4', 'cards:1', 'cards:3', 'fish:1', 'fish:3',
  'lessons:1', 'lessons:1.2', 'lessons:2.3', 'lessons:3.1', 'lessons:5.3.1', 'lessons:6.2.2', 'lessons:7.5',
  'market:1', 'market:3', 'market:4', 'market:4.3', 'music', 'festival-mam', 'festival-lixi', 'festival-lanterns', 'stickers',
  'tretram', 'sontinh', 'quakhat', 'caykhe', 'tretram:1.3', 'quakhat:1.3',
  'trangluong', 'langlieu', 'gacho', 'cuoi', 'trangluong:1.3', 'langlieu:1.3', 'gacho:1.3', 'cuoi:1.3',
];
const runs = runsArg ? runsArg.split(',') : RUNS;

const { chromium } = await loadPlaywright();
const server = await startServer();
const browser = await chromium.launch();

async function playOne(size, run) {
  const [game, lv = '1'] = run.split(':');
  const [level, step = 1, up = 0] = lv.split('.').map(Number);
  const ctx = await newContext(browser, size);
  await ctx.addInitScript(([g, L, S, U]) => {
    if (sessionStorage.getItem('set')) return;
    sessionStorage.setItem('set', '1');
    localStorage.setItem('coine.progress', JSON.stringify({ games: { [g]: { level: L, step: S, up: U } } }));
    localStorage.setItem('coine.settings', JSON.stringify({ lang: 'vi', rest: 0 }));
  }, [game.split('-')[0], level, step, up]);
  const pg = await ctx.newPage();
  const errors = [];
  pg.on('pageerror', (e) => errors.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const layout = new Set();
  const t0 = Date.now();

  // Helpers.
  const wait = (ms) => pg.waitForTimeout(ms);
  const score = (g) => pg.evaluate((g) => { const p = JSON.parse(localStorage.getItem('coine.progress') || '{}'); const x = (p.games || {})[g] || {}; return (x.streak || 0) + (x.stars || 0) * 100; }, g);
  // A new round can remove the elements between two steps here. Do not wait long for an element that is gone.
  const visible = async (sel) => {
    const all = await pg.locator(sel).all();
    const out = [];
    for (const l of all) { const bb = await l.boundingBox({ timeout: 1500 }).catch(() => null); if (bb && bb.width > 2 && bb.height > 2) out.push(l); }
    return out;
  };
  // A tap at the middle of the element, as a finger does. A covered element does not get it.
  const tapAt = async (loc) => {
    const bb = await loc.boundingBox({ timeout: 5000 }).catch(() => null);
    if (!bb) return false;
    await pg.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
    return true;
  };
  const tapXY = (x, y) => pg.touchscreen.tap(x, y);
  const drag = async (from, to, steps = 12) => {
    await pg.mouse.move(from.x, from.y);
    await pg.mouse.down();
    await pg.mouse.move(from.x + 15, from.y + 15, { steps: 3 });
    await pg.mouse.move(to.x, to.y, { steps });
    await pg.mouse.up();
  };
  const center = async (loc) => { const bb = await loc.boundingBox(); return bb && { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }; };
  const check = async (step, mayScroll = false) => {
    const found = await pg.evaluate(layoutCheck, { route: game, mayScroll });
    for (const f of found) layout.add(`${step}: ${f}`);
  };
  const dismissStar = async () => {
    const no = pg.locator('.answer-no');
    if (await no.count()) { await no.first().dispatchEvent('pointerdown'); await no.first().dispatchEvent('pointerup'); }
  };
  const scored = async (g, before, ms = 20000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if ((await score(g)) > before) { await dismissStar(); return true; }
      await wait(300);
    }
    return false;
  };
  // Try each choice until the game records a correct answer.
  const tryChoices = async (g, sel, ms = 2600) => {
    const before = await score(g);
    for (let attempt = 0; attempt < 8; attempt++) {
      const choices = await visible(sel);
      for (const c of choices) {
        if (!(await tapAt(c))) continue;
        await wait(ms);
        if ((await score(g)) > before) { await dismissStar(); return true; }
      }
      await wait(800);
    }
    return false;
  };
  const go = async (hash) => {
    await pg.evaluate((h) => { location.hash = h; }, hash);
    await wait(900);
    for (let k = 0; k < 2; k++) {
      const s = pg.locator('.story-skip');
      if (await s.count()) { await s.first().dispatchEvent('pointerdown'); await s.first().dispatchEvent('pointerup'); await wait(500); }
    }
    await wait(700);
  };

  let ok = false;
  let note = '';
  try {
    await pg.goto(server.url);
    await pg.locator('.play-btn').click({ force: true });
    await wait(500);
    const g = game.split('-')[0];
    const before = await score(g);

    if (game === 'coloring') {
      await go('#/play/coloring/pic/fish');
      await check('start');
      const sw = await visible('.swatch');
      await tapAt(sw[3]);
      const areas = await pg.$$eval('.outline-area', (as) => as.map((a) => { const r = a.getBoundingClientRect(); return r.width * r.height; }));
      const biggest = areas.indexOf(Math.max(...areas));
      const target = await pg.evaluate((i) => {
        const a = document.querySelectorAll('.outline-area')[i];
        const svg = a.ownerSVGElement; const m = svg.getScreenCTM(); const bb = a.getBBox();
        for (let k = 0; k < 200; k++) {
          const x = bb.x + bb.width * (0.2 + 0.6 * Math.random()); const y = bb.y + bb.height * (0.2 + 0.6 * Math.random());
          const p = new DOMPoint(x, y).matrixTransform(m);
          if (document.elementFromPoint(p.x, p.y) === a) return { x: p.x, y: p.y };
        }
        return null;
      }, biggest);
      if (!target) throw new Error('no free point in the picture');
      await tapXY(target.x, target.y);
      await wait(400);
      const filled = await pg.evaluate((i) => document.querySelectorAll('.outline-area')[i].getAttribute('fill'), biggest);
      const gallery0 = await pg.evaluate(() => (JSON.parse(localStorage.getItem('coine.gallery') || '[]')).length);
      const save = pg.locator('[aria-label="Lưu tranh"]').first();
      await tapAt(save);
      await wait(1500);
      const gallery1 = await pg.evaluate(() => (JSON.parse(localStorage.getItem('coine.gallery') || '[]')).length);
      ok = filled && filled !== '#fff' && filled !== '#ffffff' && gallery1 > gallery0;
      note = `fill ${filled}, gallery ${gallery0}->${gallery1}`;
    } else if (game === 'numbers') {
      await go('#/play/numbers');
      await check('start');
      if (level === 3) {
        for (const t of await visible('.count-thing')) await tapAt(t);
        ok = await scored(g, before);
      } else {
        if (level === 2) await wait(4000);
        ok = await tryChoices(g, '.group-card, .digit-choice');
      }
    } else if (game === 'share') {
      await go('#/play/share');
      await check('start');
      if (level === 1) {
        const cards = await visible('.share-card');
        for (let i = 0; i < 12 && !(await pg.locator('.share-pool.is-empty').count()); i++) { await tapAt(cards[i % cards.length]); await wait(250); }
        ok = await scored(g, before);
      } else if (level === 2) {
        const cards = await visible('.share-card');
        for (const c of cards) for (let k = 0; k < 6; k++) { await tapAt(c); await wait(150); }
        await wait(1200);
        await check('ask');
        ok = await tryChoices(g, '.share-ask .digit-choice', 6000);
      } else {
        for (const h of await visible('.share-hole')) { await tapAt(h); await wait(120); }
        await wait(1500);
        await check('ask');
        ok = await tryChoices(g, '.share-ask .digit-choice', 9000);
      }
    } else if (game === 'patterns') {
      await go('#/play/patterns');
      await check('start');
      ok = await tryChoices(g, '.pattern-choice');
    } else if (game === 'shapes') {
      await go('#/play/shapes');
      await check('start');
      // For each piece, read each slot (center and turn) from the outline. Turn the piece to the
      // slot's turn, and drag it to the slot's center.
      const slots = await pg.$$eval('.sb-outline > g', (ns) => ns.map((n) => {
        const t = n.getAttribute('transform');
        const [x, y] = t.match(/translate\(([-\d.]+) ([-\d.]+)\)/).slice(1).map(Number);
        const rot = Number(t.match(/rotate\(([-\d.]+)\)/)[1]);
        const q = new DOMPoint(x, y).matrixTransform(n.ownerSVGElement.getScreenCTM());
        return { x: q.x, y: q.y, rot: ((rot % 360) + 360) % 360 };
      }));
      const norm = (r) => ((Math.round(r) % 360) + 360) % 360;
      for (let guard = 0; guard < 12; guard++) {
        const p = await pg.$('.sb-piece:not(.is-placed)');
        if (!p) break;
        let placed = false;
        for (const sl of slots) {
          for (let k = 0; k < 4 && norm(parseFloat(await p.evaluate((n) => n.style.getPropertyValue('--rot')))) !== sl.rot; k++) { await tapAt(p); await wait(400); }
          // Wait until the piece is back in the tray: it slides there after a wrong drop.
          await wait(900);
          await drag(await center(p), { x: sl.x, y: sl.y });
          await wait(400);
                if ((await p.getAttribute('class')).includes('is-placed')) { placed = true; break; }
        }
        if (!placed) { note = 'a piece did not fit'; break; }
      }
      ok = await scored(g, before, 5000);
    } else if (game === 'sorting') {
      await go('#/play/sorting');
      await check('start');
      for (let guard = 0; guard < 20; guard++) {
        const it = await pg.$('.sort-item:not(.is-sorted)');
        if (!it) break;
        for (const box of await visible('.sort-box')) {
          await drag(await center(it), await center(box));
          await wait(500);
          if ((await it.getAttribute('class')).includes('is-sorted')) break;
        }
      }
      ok = await scored(g, before);
    } else if (game === 'letters') {
      await go('#/play/letters');
      await check('start');
      ok = await tryChoices(g, '.letter-choice');
    } else if (game === 'tones') {
      await go('#/play/tones');
      await check('start');
      ok = await tryChoices(g, level === 2 ? '.tone-pic-choice' : '.tone-card');
    } else if (game === 'trace') {
      await go('#/play/trace');
      await check('start');
      for (let s = 0; s < 6 && (await score(g)) <= before; s++) {
        const pts = await pg.evaluate(() => {
          const guides = [...document.querySelectorAll('.trace-guide')];
          const svg = document.querySelector('.trace-svg'); const m = svg.getScreenCTM();
          // The stroke to draw is the first one that is not done.
          const out = [];
          for (const gd of guides) {
            const len = gd.getTotalLength(); const pts = [];
            for (let d = 0; d <= len; d += Math.max(1, len / 40)) { const p = gd.getPointAtLength(d); const q = new DOMPoint(p.x, p.y).matrixTransform(m); pts.push({ x: q.x, y: q.y }); }
            out.push(pts);
          }
          return out;
        });
        const stroke = pts[s];
        if (!stroke) break;
        await pg.mouse.move(stroke[0].x, stroke[0].y);
        await pg.mouse.down();
        for (const p of stroke) await pg.mouse.move(p.x, p.y, { steps: 2 });
        await pg.mouse.up();
        await wait(700);
      }
      ok = await scored(g, before, 8000);
    } else if (game === 'dots') {
      await go('#/play/dots');
      await check('start');
      for (let i = 0; i < 30 && (await score(g)) <= before; i++) {
        const p = await pg.evaluate(() => { const d = document.querySelector('.dot.is-next circle'); if (!d) return null; const r = d.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        if (!p) break;
        await tapXY(p.x, p.y);
        await wait(350);
      }
      ok = await scored(g, before, 8000);
    } else if (game === 'memory') {
      await go('#/play/memory');
      await check('start');
      const srcs = await pg.$$eval('.memory-card', (cs) => cs.map((c) => c.querySelector('.card-front img')?.getAttribute('src') || c.querySelector('.card-front')?.innerHTML.slice(0, 120)));
      const cards = await pg.locator('.memory-card').all();
      const done = new Set();
      for (let i = 0; i < srcs.length; i++) {
        if (done.has(i)) continue;
        const j = srcs.findIndex((s, k) => k !== i && !done.has(k) && s === srcs[i]);
        if (j < 0) continue;
        await tapAt(cards[i]); await wait(400); await tapAt(cards[j]); await wait(1400);
        done.add(i); done.add(j);
      }
      ok = await scored(g, before, 8000);
    } else if (game === 'where') {
      await go('#/play/where');
      await check('start');
      if (level === 3) {
        const piece = pg.locator('.where-piece').first();
        const board = await pg.locator('.where-board, .where-drag-scene').first().boundingBox();
        for (let k = 0; k < 40 && (await score(g)) <= before; k++) {
          const x = board.x + board.width * (0.1 + 0.8 * ((k % 8) / 7)); const y = board.y + board.height * (0.15 + 0.7 * (Math.floor(k / 8) / 4));
          const c = await center(piece);
          if (!c) break;
          await drag(c, { x, y });
          await wait(1500);
        }
        ok = await scored(g, before, 3000);
      } else {
        ok = await tryChoices(g, '.where-place, .where-board .is-hiding, .where-spot');
      }
    } else if (game === 'feelings') {
      await go('#/play/feelings');
      await check('start');
      if (level === 3) {
        for (let k = 0; k < 6 && (await score(g)) <= before; k++) { const bl = pg.locator('.feel-balloon'); if (await bl.count()) await tapAt(bl.first()); await wait(4000); }
        ok = await scored(g, before, 20000);
      } else ok = await tryChoices(g, '.feel-face');
    } else if (game === 'oanquan') {
      await go('#/play/oanquan');
      await check('start');
      const cell = pg.locator('.oaq-cell[data-pos="9"]');
      await tapAt(cell);
      await wait(600);
      await check('arrows');
      const arrows = await visible('.oaq-arrow');
      await tapAt(arrows[0]);
      ok = await scored(g, before, level === 1 ? 20000 : 1000);
      if (level > 1) {
        // A real game does not score after one move. The move and Sỏi's answer must work.
        await pg.waitForSelector('.oaq-hand.is-soi.is-on', { timeout: 60000 });
        ok = true; note = 'Sỏi moved';
      }
    } else if (game === 'taptamvong') {
      await go('#/play/taptamvong');
      for (let k = 0; k < 6 && !ok; k++) {
        await pg.waitForFunction(() => document.querySelector('.ttv-table') && !document.querySelector('.ttv-table.is-singing') && !document.querySelector('.ttv-table.is-hidden'), null, { timeout: 60000 });
        await wait(600);
        await check('guess');
        // Choose the item with the candy, as a child who watched well.
        const before2 = await score(g);
        await tapAt(pg.locator('.ttv-item[data-has-candy="true"]').first());
        await wait(3500);
        ok = (await score(g)) > before2;
        await dismissStar();
      }
    } else if (game === 'oantuti') {
      await go('#/play/oantuti');
      await check('start');
      // Oẳn tù tì is a game of chance, so it does not record answers. A round must show both hands.
      for (let k = 0; k < 3; k++) {
        // The hands shake while the children say the words. Then the child can choose.
        await pg.waitForSelector('.ott-arena.is-shaking', { timeout: 30000 });
        await pg.waitForSelector('.ott-arena:not(.is-shaking)', { timeout: 30000 });
        await wait(400);
        const ch = await visible('.ott-choice');
        await tapAt(ch[k % ch.length]);
        await wait(600);
        ok = (await pg.locator('.ott-arena.is-shown').count()) > 0;
        if (!ok) break;
      }
      note = 'three rounds';
    } else if (game === 'choichuyen') {
      await go('#/play/choichuyen');
      await check('start');
      for (let k = 0; k < 30 && (await score(g)) <= before; k++) {
        await pg.waitForFunction(() => !document.querySelector('.cc-ball.is-up'), null, { timeout: 15000 }).catch(() => {});
        await wait(600);
        await tapAt(pg.locator('.cc-ball'));
        await pg.waitForSelector('.cc-ball.is-up', { timeout: 8000 }).catch(() => {});
        await wait(1500);
        const sticks = await visible('.cc-stick:not(.is-picked)');
        if (!sticks.length) break;
        await tapAt(sticks[0]);
        await wait(2200);
      }
      ok = await scored(g, before, 8000);
    } else if (game === 'chichi') {
      await go('#/play/chichi');
      await check('start');
      const r = await pg.locator('.chichi-hand').boundingBox();
      await pg.mouse.move(r.x + r.width / 2, r.y + r.height * 0.65);
      await pg.mouse.down();
      await pg.waitForSelector('.chichi-hand.is-closing', { timeout: 40000 });
      await wait(200);
      await pg.mouse.up();
      ok = await scored(g, before);
    } else if (game === 'nuna') {
      await go('#/play/nuna');
      await check('start');
      for (let i = 0; i < 40; i++) { await tapAt(pg.locator('.nuna-leg.is-next').first()); await wait(60); }
      ok = await scored(g, before, 30000);
    } else if (game === 'loco') {
      await go('#/play/loco');
      await check('start');
      await tapAt(pg.locator('.loco-pebble'));
      await wait(3500);
      await check('hop');
      for (let i = 0; i < 16 && (await score(g)) <= before; i++) {
        let next = pg.locator('.loco-square.is-next');
        if (!(await next.count())) {
          // Level 2 shows the next square only after a mistake: tap the pebble square to get the hint.
          await tapAt(pg.locator('.loco-square.has-pebble'));
          await wait(600);
          next = pg.locator('.loco-square.is-next');
        }
        if (!(await next.count())) break;
        await tapAt(next.first());
        await wait(level === 2 ? 1800 : 500);
      }
      ok = await scored(g, before, 15000);
    } else if (game === 'bitmat') {
      await go('#/play/bitmat');
      await pg.waitForSelector('.bitmat-goat:not(.bitmat-demo)', { timeout: 30000 });
      await check('start');
      const f = await pg.locator('.bitmat-field').boundingBox();
      const goats = await pg.$$eval('.bitmat-goat:not(.bitmat-demo)', (ns) => ns.map((n) => [parseFloat(n.style.left), parseFloat(n.style.top)]));
      for (const [x, y] of goats) {
        await pg.mouse.move(f.x + 20, f.y + 20);
        await pg.mouse.down();
        await pg.mouse.move(f.x + (f.width * x) / 100, f.y + (f.height * y) / 100, { steps: 8 });
        await wait(1500);
        await pg.mouse.up();
        await wait(2500);
      }
      ok = await scored(g, before);
    } else if (game === 'rongran') {
      await go('#/play/rongran');
      await check('start');
      for (let i = 0; i < 4; i++) { await tapAt(pg.locator('.rr-friend:not(.is-joined)').first()); await wait(300); await quiet(pg); await wait(300); }
      for (let n = 1; n <= 10; n++) {
        await pg.waitForSelector('.rr-number.is-next', { timeout: 40000 });
        if (n === 1) await check('numbers');
        await tapAt(pg.locator('.rr-number.is-next'));
      }
      await pg.waitForSelector('.rr-yard.is-chase', { timeout: 90000 });
      // Keep the head between the doctor and the tail: run in a circle.
      const y = await pg.locator('.rr-yard').boundingBox();
      await pg.mouse.move(y.x + y.width * 0.5, y.y + y.height * 0.5);
      await pg.mouse.down();
      // After a catch, the child plays the chase again, and the doctor is slower. Then the finger stays still: the
      // doctor does not come to the tail in time. That round gives no star, and then the song starts again.
      const joined = () => pg.locator('.rr-friend.is-joined').count();
      const end = Date.now() + 140000;
      let caught = false;
      for (let k = 0; Date.now() < end && (await score(g)) <= before && (await joined()); k++) {
        caught ||= !(await pg.locator('.rr-time.is-on').count());
        const a = k / 7;
        if (!caught) await pg.mouse.move(y.x + y.width * (0.5 + 0.35 * Math.cos(a)), y.y + y.height * (0.5 + 0.35 * Math.sin(a)));
        await wait(120);
      }
      await pg.mouse.up();
      if (!(await joined())) { ok = true; note = caught ? 'safe after a catch' : 'safe'; }
      ok = ok || await scored(g, before, 20000);
    } else if (game === 'market') {
      await go('#/play/market');
      await wait(level === 1 ? 7000 : 2000);
      await check('start');
      const need = await pg.$$eval('.market-need-pic .pic', (is) => is.map((i) => i.dataset.pic));
      const boats = await pg.locator('.market-boat').all();
      for (const pic of need) {
        for (const boat of boats) {
          if ((await boat.getAttribute('data-pic')) !== pic) continue;
          await tapAt(boat);
          await wait(800);
          await check('tray');
          for (let k = 0; k < 20; k++) {
            let fr = await visible('.market-fruit:not(.is-taken)');
            // The boat gives more fruit after the tray is empty.
            if (!fr.length) { await wait(900); fr = await visible('.market-fruit:not(.is-taken)'); }
            if (!fr.length) break;
            await tapAt(fr[0]);
            await wait(500);
          }
          break;
        }
      }
      ok = await scored(g, before, 20000);
    } else if (game === 'build') {
      await go('#/play/build');
      await check('choose');
      await tapAt((await visible('.bd-plan'))[0]);
      await pg.locator('.bd-block').first().waitFor({ timeout: 6000 });
      await wait(700);
      await check('board');
      const group = level >= 3 ? 3 : 2;
      for (let k = 0; k < 30 && !(await pg.locator('.vl-view').count()); k++) {
        // Find a group of blocks that the house needs, from the places on the screen.
        const spot = await pg.evaluate((group) => {
          const need = new Set([...document.querySelectorAll('.bd-need:not(.is-full)')].map((n) => n.dataset.kind));
          const all = [...document.querySelectorAll('.bd-block:not(.is-gone)')].map((n) => ({ kind: n.dataset.kind, c: +n.style.getPropertyValue('--c'), r: +n.style.getPropertyValue('--r'), box: n.getBoundingClientRect() }));
          for (const b of all) {
            if (!need.has(b.kind)) continue;
            const seen = [b];
            for (const x of seen) for (const y of all) if (y.kind === b.kind && !seen.includes(y) && Math.abs(x.c - y.c) + Math.abs(x.r - y.r) === 1) seen.push(y);
            if (seen.length >= group) return { x: b.box.x + b.box.width / 2, y: b.box.y + b.box.height / 2 };
          }
          return null;
        }, group);
        if (spot) await tapXY(spot.x, spot.y);
        await wait(900);
        // The new blocks fall past the house. On a slow computer that takes more time.
        if (k === 1) {
          await pg.waitForFunction(() => !document.querySelector('.bd-block.is-gone') && !document.getAnimations().some((a) => a instanceof CSSTransition && a.effect.target.matches('.bd-block')), null, { timeout: 5000 });
          await check('play');
        }
      }
      ok = await scored(g, before, 20000);
      await pg.locator('.vl-view').waitFor({ timeout: 15000 });
      await wait(1800);
      await check('village');
      if (!(await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('coine.village')).built).length))) throw new Error('the house is not in the village');
      await tapAt(pg.locator('.vl-next'));
      await pg.locator('.bd-plan').first().waitFor({ timeout: 5000 });
    } else if (game === 'farm') {
      await go('#/play/farm');
      await check('start');
      for (let k = 0; k < 60 && (await score(g)) <= before; k++) {
        const crop = await pg.evaluate(() => {
          const have = (crop) => [...document.querySelectorAll(`.fm-bed[data-crop="${crop}"]`)].length;
          return [...document.querySelectorAll('.fm-need')].map((n) => ({ crop: n.dataset.crop, left: n.querySelectorAll('.fm-slot:not(.is-full)').length })).find((n) => n.left > have(n.crop))?.crop;
        });
        const next = await visible('.fm-order.is-next, .fm-sky.is-next, .fm-bed.is-next, .vl-animal.is-next');
        if (next.length) await tapAt(next[0]);
        else if (crop) await tapAt(pg.locator(`.fm-seed[data-crop="${crop}"]`));
        await wait(next.length ? 1100 : 500);
        if (k === 2 || k === 6) await check(`play ${k}`);
      }
      ok = (await score(g)) > before;
      await pg.locator('.fm-gift').waitFor({ timeout: 15000 });
      await pg.locator('.vl-animal.is-hen').waitFor({ timeout: 15000 });
      await wait(600);
      await check('hen');
    } else if (game === 'music') {
      // Play each instrument. On the last one, record two notes and play them back.
      const { INSTRUMENTS } = await import('../../js/logic/music.js');
      for (const inst of INSTRUMENTS) {
        await go(`#/play/music/${inst}`);
        await check(inst);
        const target = await visible('.trung-tube, .drum-skin, .flute-hole, .bau-string, .tranh-board, .kb-white, .drum-pad, .guitar-chord, .vio-note');
        if (!target.length) throw new Error(`no part to play in ${inst}`);
        const notes0 = await pg.locator('.music-note').count();
        await tapAt(target[0]);
        await wait(200);
        if ((await pg.locator('.music-note').count()) <= notes0) throw new Error(`no note in ${inst}`);
      }
      // The first picture of the menu opens the move game where the child plays in the air.
      await go('#/play/music');
      await check('menu', true);
      await tapAt(pg.locator('.music-air'));
      await pg.waitForFunction(() => location.hash === '#/play/band', null, { timeout: 8000 });
      await go(`#/play/music/${INSTRUMENTS.at(-1)}`);
      const studio = async (sel) => { const bb = await pg.locator(sel).boundingBox(); await tapXY(bb.x + bb.width / 2, bb.y + bb.height / 2); await wait(300); };
      await studio('.studio-record');
      for (const k of (await visible('.drum-pad, .guitar-chord, .kb-white, .vio-note')).slice(0, 2)) { await tapAt(k); await wait(250); }
      await studio('.studio-record');
      await studio('.studio-play');
      const playing = await pg.locator('.studio-play.is-on').count();
      if (!playing) throw new Error('the recording does not play');
      // The studio shows the new track and plays it.
      await go('#/play/music/studio');
      await check('studio');
      if ((await pg.locator('.studio-lane:not(.is-empty)').count()) < 1) throw new Error('no track in the studio');
      await studio('.studio-play');
      if (!(await pg.locator('.studio-play.is-on').count())) throw new Error('the studio does not play');
      // The beat maker: turn a square on, and play the beat.
      await go('#/play/music/beat');
      await check('beat');
      const cell = pg.locator('.beat-cell').nth(1);
      const was = await cell.evaluate((c) => c.classList.contains('is-on'));
      await tapAt(cell);
      await wait(200);
      if ((await cell.evaluate((c) => c.classList.contains('is-on'))) === was) throw new Error('the beat square does not change');
      await studio('.studio-play');
      await wait(600);
      if (!(await pg.locator('.beat-cell.is-now').count())) throw new Error('the beat does not play');
      ok = true; note = `played ${INSTRUMENTS.length} instruments, recorded, played the studio and the beat maker`;
    } else if (game === 'go') {
      // Read the board and the goal, and play the good move from the rules of the game.
      const rules = await import('../../js/logic/go.js');
      let puzzleId = '';
      await go('#/play/go');
      await check('start');
      for (let k = 0; k < 8 && !ok; k++) {
        await quiet(pg, 15000);
        const st = await pg.evaluate(() => {
          const b = document.querySelector('.go-board');
          return { goal: b.dataset.goal, left: Number(b.dataset.left), s: [...document.querySelectorAll('.go-spot')].map((x) => x.dataset.color || '') };
        });
        const [type, target] = st.goal.split(':');
        const n = Math.round(Math.sqrt(st.s.length));
        const board = { n, s: st.s, ko: -1 };
        let move;
        if (type === 'surround') move = rules.group(board, Number(target)).libs[0];
        else move = rules.goodMoves({ type, target: Number(target) }, board, st.left)[0];
        if (move === undefined) throw new Error(`no good move for ${st.goal}`);
        puzzleId = await pg.getAttribute('.go-board', 'data-puzzle');
        await tapAt(pg.locator('.go-spot').nth(move));
        await wait(1800);
        if ((await score(g)) > before) { ok = true; await dismissStar(); }
        else await check(`move ${k}`);
      }
      ok = ok || await scored(g, before, 6000);
      // A puzzle with no wrong move is kept as solved on the device.
      if (ok && puzzleId) {
        const kept = await pg.evaluate(() => JSON.parse(localStorage.getItem('coine.go-solved') || '[]'));
        if (!kept.includes(puzzleId)) { ok = false; note = `${puzzleId} is not kept`; } else note = `${puzzleId} kept`;
      }
    } else if (game === 'chess') {
      // Read the round from the board, and play the moves of the shortest way from the rules of the
      // game. In the move rounds, play one wrong move first. In the safe rounds, try one square in danger.
      const rules = await import('../../js/logic/chess.js');
      await go('#/play/chess');
      await check('start');
      let wrongDone = false;
      let mode = '';
      const tapSq = (sq) => tapAt(pg.locator('.chess-sq').nth(sq));
      for (let k = 0; k < 16 && !ok; k++) {
        await quiet(pg, 15000);
        const st = await pg.evaluate(() => {
          const b = document.querySelector('.chess-board');
          return { round: JSON.parse(b.dataset.round), at: Number(b.dataset.at), picked: b.dataset.picked ? b.dataset.picked.split(',').map(Number) : [] };
        });
        const r = st.round;
        mode = r.mode;
        if (r.mode === 'take') {
          await tapSq(r.whites[r.taker].at);
          await wait(400);
          await check('chosen');
          await tapSq(r.pawn);
        } else if (r.mode === 'check' || r.mode === 'mate') {
          const good = rules.goodWhiteMoves(r);
          let move = good[0];
          if (!wrongDone) {
            wrongDone = true;
            for (let i = 0; i < r.whites.length && move === good[0]; i++) {
              const to = rules.legalMoves(r, i).find((sq) => !good.some((g) => g.i === i && g.to === sq));
              if (to !== undefined) move = { i, to };
            }
          }
          await tapSq(r.whites[move.i].at);
          await wait(400);
          await check('chosen');
          await tapSq(move.to);
          if (move !== good[0]) { await wait(3500); continue; }
        } else {
          const state = { ...rules.startState(r), at: st.at, picked: st.picked };
          const left = r.stars.filter((sq) => !st.picked.includes(sq));
          const danger = r.mode === 'safe' ? rules.dangerOf(r) : new Map();
          const opts = { blocked: new Set([...r.rocks, ...r.guards.map((x) => x.at)]), avoid: new Set(danger.keys()), takes: r.mode === 'pawns' };
          const options = rules.moves(r.piece, st.at, { blocked: opts.blocked });
          const bad = options.find((sq) => danger.has(sq));
          if (r.mode === 'safe' && !wrongDone && bad !== undefined) {
            wrongDone = true;
            await tapSq(bad);
            await wait(3000);
            await check('danger');
            continue;
          }
          const need = rules.fewestMoves(r.piece, st.at, left, opts);
          const next = rules.stateMoves(state).filter((sq) => !danger.has(sq))
            .find((to) => rules.fewestMoves(r.piece, to, left.filter((sq) => sq !== to), opts) === need - 1);
          await tapSq(next);
        }
        await wait(1500);
        if ((await score(g)) > before) { ok = true; await dismissStar(); }
        else await check(`move ${k}`);
      }
      ok = ok || await scored(g, before, 6000);
      note = mode;
    } else if (game === 'spot') {
      // Tap one place with no difference, then each difference on the right picture.
      await go('#/play/spot');
      await check('start');
      await quiet(pg, 15000);
      const panel = pg.locator('.spot-right');
      const diffs = JSON.parse(await panel.getAttribute('data-diffs'));
      const bb = await panel.boundingBox();
      const empty = [[50, 2], [2, 2], [98, 2], [2, 73], [98, 73]].find(([x, y]) => diffs.every(([dx, dy]) => Math.hypot(dx - x, dy - y) > 20));
      if (empty) { await tapXY(bb.x + (empty[0] / 100) * bb.width, bb.y + (empty[1] / 75) * bb.height); await wait(600); }
      for (const [x, y] of diffs) {
        await tapXY(bb.x + (x / 100) * bb.width, bb.y + (y / 75) * bb.height);
        await wait(900);
      }
      await check('found');
      ok = await scored(g, before, 15000);
      note = `${diffs.length} differences`;
    } else if (game === 'lessons') {
      // Keys: play one wrong key, then the key that each part asks for. Find: the first key that
      // has the note. Drum: one tap that is not the rhythm, then the taps of the rhythm on time.
      await go('#/play/lessons');
      await check('start');
      let taps = 0;
      let wrongKey = false;
      let wrongDrum = false;
      let kind = '';
      const end = Date.now() + 240000;
      while (Date.now() < end && !ok) {
        if ((await score(g)) > before) { ok = await scored(g, before, 2000); break; }
        const st = await pg.evaluate(() => {
          const k = document.querySelector('.lessons-main .lessons-keys');
          const d = document.querySelector('.lessons-main .lessons-drum');
          if (k) return { kind: k.classList.contains('is-plain') ? 'find' : 'keys', phase: k.dataset.phase, expect: k.dataset.expect };
          if (d) return { kind: 'drum', phase: d.dataset.phase, rhythm: d.dataset.rhythm, beat: d.dataset.beat };
          return {};
        });
        kind = st.kind || kind;
        if (st.phase !== 'play') { await wait(200); continue; }
        if (st.kind === 'drum') {
          const drum = pg.locator('.lessons-main .lessons-drum');
          if (!wrongDrum) {
            wrongDrum = true;
            await tapAt(drum);
            await wait(2800);
            continue;
          }
          await check('drum');
          // The taps of the rhythm, at the beat of Sỏi, in the page so that the times are exact.
          await drum.evaluate((d, [on, beat]) => new Promise((resolve) => {
            const t0 = performance.now();
            on.forEach((o, i) => setTimeout(() => {
              d.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }));
              if (i === on.length - 1) resolve();
            }, Math.max(0, t0 + o * beat - performance.now())));
          }), [JSON.parse(st.rhythm), Number(st.beat)]);
          taps += JSON.parse(st.rhythm).length;
          await wait(700);
          continue;
        }
        if (!st.expect) { await wait(200); continue; }
        const want = st.expect.split(',');
        let m = want[0];
        if (!wrongKey) {
          const other = await pg.locator('.lessons-key').evaluateAll((ks, w) => ks.map((k) => k.dataset.midi).find((x) => !w.includes(x)), want);
          if (other) m = other;
          wrongKey = true;
          await check(st.kind);
        }
        await tapAt(pg.locator(`.lessons-main .lessons-key[data-midi="${m}"]`));
        taps += 1;
        await wait(300);
      }
      ok = ok || await scored(g, before, 20000);
      note = `${kind}, ${taps} taps`;
    } else if (game === 'seek') {
      // Tap a corner, then each thing of the list in the pile.
      await go('#/play/seek');
      await check('start');
      await quiet(pg, 20000);
      const scene = pg.locator('.seek-scene');
      const targets = JSON.parse(await scene.getAttribute('data-targets'));
      const bb = await scene.boundingBox();
      await tapXY(bb.x + 4, bb.y + 4);
      await wait(500);
      for (const [fx, fy] of targets) {
        await tapXY(bb.x + fx * bb.width, bb.y + fy * bb.height);
        await wait(1200);
      }
      await check('found');
      ok = await scored(g, before, 15000);
      note = `${targets.length} found`;
    } else if (game === 'cards') {
      // Play like a child who knows the rule: a card that matches, else a card from the pile.
      await go('#/play/cards');
      await check('start');
      // Sỏi can win too. That game gives no star, and the next game starts. Then the check is also complete.
      let turns = 0;
      let lost = false;
      const end = Date.now() + 300000;
      while (!ok && Date.now() < end) {
        await wait(500);
        if (await pg.locator('.cards-pick-btn').count()) { await tapAt(pg.locator('.cards-pick-btn').first()); continue; }
        const st = await pg.evaluate(() => {
          const p = document.querySelector('.cards-pile');
          return { fruit: p?.dataset.fruit, n: p?.dataset.n, turn: p?.dataset.turn, hand: [...document.querySelectorAll('.cards-card')].map((b) => b.dataset.card), soi: document.querySelectorAll('.cards-back-small').length };
        });
        if (!st.soi) lost = true;
        else if (lost) { ok = true; break; }
        if (st.turn !== '0') continue;
        const i = st.hand.findIndex((c) => c === 'wild' || c.split(':')[0] === st.fruit || (level > 1 && st.n && c.split(':')[1] === st.n));
        if (i >= 0) await tapAt(pg.locator('.cards-card').nth(i));
        else await tapAt(pg.locator('.cards-deck'));
        turns += 1;
        await wait(1200);
        if (turns === 2) await check('play');
        if ((await score(g)) > before) { ok = true; await dismissStar(); }
      }
      note = `${turns} taps${lost ? ', Sỏi wins' : ''}`;
    } else if (game === 'fish') {
      // Ask with the first card, fish when Sỏi says no, and answer Sỏi with the truth.
      await go('#/play/fish');
      await check('start');
      let acts = 0;
      const end = Date.now() + 300000;
      while (!ok && Date.now() < end) {
        await wait(600);
        const st = await pg.evaluate(() => {
          const h = document.querySelector('.fish-hand');
          return { phase: h?.dataset.phase, asking: h?.dataset.asking, kinds: [...document.querySelectorAll('.fish-card')].map((b) => b.dataset.kind) };
        });
        if (st.phase === 'ask') await tapAt(pg.locator('.fish-card').first());
        else if (st.phase === 'fish') await tapAt(pg.locator('.fish-pond'));
        else if (st.phase === 'answer') {
          const i = st.kinds.indexOf(st.asking);
          await tapAt(i >= 0 ? pg.locator('.fish-card').nth(i) : pg.locator('.fish-no'));
        } else continue;
        acts += 1;
        if (acts === 2 || acts === 6) await check(`act ${acts}`);
        await wait(900);
        if ((await score(g)) > before) { ok = true; await dismissStar(); }
      }
      note = `${acts} actions`;
    } else if (game === 'festival-mam') {
      await go('#/play/festival/tet/mam');
      await check('start');
      const fruits = await visible('.fest-fruit');
      for (const f of fruits) { await tapAt(f); await wait(1600); if ((await score('festival')) > before) break; }
      ok = await scored('festival', before, 10000);
    } else if (game === 'festival-lixi') {
      await go('#/play/festival/tet/lixi');
      await check('start');
      for (const e of await visible('.fest-envelope')) { await tapAt(e); await wait(900); if ((await score('festival')) > before) break; }
      ok = await scored('festival', before, 10000);
    } else if (game === 'festival-lanterns') {
      await go('#/play/festival/trungthu/lanterns');
      await check('start');
      for (const l of await visible('.fest-lantern')) { await tapAt(l); await wait(600); }
      ok = await scored('festival', before, 30000);
    } else if (BOOKS[game]) {
      // A whole book, from the first page to the last. The child drags one thing and taps the next one, in turn.
      await go(`#/play/${game}`);
      const last = BOOKS[game].length, page = () => pg.evaluate(() => Number(document.querySelector('.bk')?.dataset.page || 0));
      const here = (n) => pg.waitForFunction((k) => { const b = document.querySelector('.bk'); return b?.dataset.page === String(k) && !b.classList.contains('is-turning'); }, n, { timeout: 10000 });
      // A child touches what is on the page, not the place that the rules know. Each touch must do something that the child can see.
      const seen = () => pg.evaluate(() => {
        const book = document.querySelector('.bk');
        if (!window.bookMoves) {
          window.bookMoves = 0;
          new MutationObserver((list) => { window.bookMoves += list.filter((m) => /is-(hint|hop|shake)/.test(m.target.className) && !/is-(hint|hop|shake)/.test(m.oldValue || '')).length; }).observe(book, { subtree: true, attributeFilter: ['class'], attributeOldValue: true });
        }
        return `${window.bookMoves} ${[...book.querySelectorAll('.pu-item:not(.is-going)')].map((i) => i.dataset.id + i.style.transform + (i.querySelector('.pu-turn')?.style.transform || '')).join()}`;
      });
      const touchAll = async (n) => {
        const box = await pg.evaluate(() => { const a = document.querySelector('.bk-area').getBoundingClientRect(), b = document.querySelector('.bk-row').getBoundingClientRect(); return { x: a.left, y: a.top, r: a.right, b: Math.min(a.bottom, b.top) }; });
        const things = await pg.evaluate(() => [...document.querySelectorAll('.pu-item[data-id^="d-"]')].map((i) => { const r = i.querySelector('.pu-pic').getBoundingClientRect(); return { id: i.dataset.id, x: r.left + r.width / 2, y: r.top + r.height / 2, call: Boolean(i.querySelector('.is-calling')) }; }));
        const calls = things.filter((q) => q.call).slice(-3).reverse(), others = things.filter((q) => !q.call), some = [0, 0.5, 0.99].map((k) => others[Math.floor(k * others.length)]);
        const points = [...calls, ...some, { id: 'the free paper', x: box.x + (box.r - box.x) * 0.5, y: box.y + 6 }].filter((q) => q && q.x > box.x && q.x < box.r && q.y > box.y && q.y < box.b);
        for (const q of points) {
          if (await pg.locator('.bk-next:not(.is-off)').count()) return;
          await pg.waitForFunction(() => !document.querySelector('.bk.is-busy'), null, { timeout: 8000 });
          const before = await seen();
          await tapXY(q.x, q.y);
          await wait(420);
          const after = await seen();
          if (after === before) throw new Error(`page ${n}: a touch on ${q.id} does nothing`);
          // The thing that calls the child is the thing that goes.
          if (q.call) { const at = (text) => text.split(q.id + 'translate')[1]?.split(')')[0]; if (at(before) === at(after)) throw new Error(`page ${n}: ${q.id} does not move when the child touches it`); }
        }
      };
      let moves = 0, solved = 0;
      for (let n = 1; n <= last; n++) {
        await here(n);
        await wait(700);
        await check(`page ${n}`);
        const arrow = pg.locator('.bk-next:not(.is-off)');
        if (BOOKS[game][n - 1].device) {
          if (await arrow.count()) throw new Error(`page ${n} is open before the problem is solved`);
          await touchAll(n);
          for (let k = 0; k < 60 && !(await arrow.count()); k++) {
            const thing = pg.locator('.bk-tray [data-next]:not(:disabled)').first(), spot = pg.locator('.bk-spot[data-next]').first();
            if (await thing.count()) {
              if (k % 2) {
                await tapAt(thing);
                await wait(150);
                if (await pg.locator('.bk-spot.is-open[data-next]').count()) await tapAt(spot);
              } else await drag(await center(thing), await center(spot));
              moves++;
            } else if (await spot.count()) { await tapAt(spot); moves++; }
            await wait(700);
          }
          if (!(await arrow.count())) throw new Error(`page ${n}: the problem is not solved`);
          solved++;
        }
        // The window of the star can come before the child taps the arrow. A tap closes it.
        for (let k = 0; k < 12 && (n < last ? (await page()) === n : (await pg.evaluate(() => location.hash)).includes('/play/')); k++) {
          const star = pg.locator('.star-layer');
          await tapAt((await star.count()) ? star.first() : arrow.first());
          await wait(n < last ? 700 : 1500);
        }
      }
      ok = await pg.waitForFunction(() => !location.hash.includes('/play/'), null, { timeout: 15000 }).then(() => true, () => false);
      ok = ok && (await pg.evaluate((g) => { const p = JSON.parse(localStorage.getItem('coine.progress')).games[g], b = JSON.parse(localStorage.getItem('coine.shelf'))[g]; return p.stars > 0 && b.read === 1 && b.page === 0; }, game));
      note = `${last} pages, ${solved} problems, ${moves} moves, page now ${await page()}`;
    } else if (game === 'stickers') {
      await go('#/play/stickers');
      await check('start');
      const n0 = await pg.locator('.sticker-placed').count();
      const item = (await visible('.sticker-item:not(.sticker-locked)'))[0];
      const board = await center(pg.locator('.sticker-board'));
      await drag(await center(item), board);
      await wait(800);
      const n1 = await pg.locator('.sticker-placed').count();
      ok = n1 > n0; note = `stickers ${n0}->${n1}`;
    }
    await check('end');
  } catch (e) {
    note = `${note} EXCEPTION ${e.message.split('\n')[0]}`;
  }
  const secs = Math.round((Date.now() - t0) / 1000);
  const result = (`${ok && !errors.length ? 'PASS' : 'FAIL'} ${size} ${run} (${secs}s) ${note}${errors.length ? ' ERRORS ' + [...new Set(errors)].slice(0, 2).join(' | ') : ''}${layout.size ? '\n    LAYOUT ' + [...layout].join('\n    LAYOUT ') : ''}`);
  console.log(result);
  if (!ok || layout.size) await shot(pg, `play-${size}-${run}`);
  await ctx.close();
  return result;

}

// Three runs at the same time. More can make the timing of the games too slow.
const jobs = sizes.flatMap((size) => runs.map((run) => ({ size, run })));
const results = await pool(jobs, 3, ({ size, run }) => playOne(size, run));
await browser.close();
server.close();
const failed = results.filter((r) => !r.startsWith('PASS') || r.includes('LAYOUT'));
console.log(`\n${results.length - failed.length} of ${results.length} runs passed.`);
if (failed.length) console.log(failed.join('\n'));
process.exit(failed.length ? 1 : 0);
