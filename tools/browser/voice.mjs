// Voice check: each voice of the app downloads, speaks, and speaks offline. Usage: node tools/browser/voice.mjs
// SAVE=<folder> keeps the sounds that the app plays, so that you can listen to them.
// It ends with exit code 1 when a text has no sound in the voice.

import fs from 'node:fs';
import path from 'node:path';
import { loadPlaywright, newContext, shot, startServer } from './common.mjs';
import { SPEAKERS } from '../../js/logic/voicepack.js';

// Single clips, joined clips, and one word of a đồng dao.
const ITEMS = [
  { key: 'soi.look' }, { key: 'praise.tryAgain' }, { key: 'num.7' }, { key: 'abc.vi.b.sound' }, { key: 'dongdao.taptamvong' },
  { key: 'market.order1', params: { n: 3, f: { key: 'market.fruit.dua.n' } } },
  { key: 'market.order2', params: { n1: 2, f1: { key: 'market.fruit.xoai.n' }, n2: 5, f2: { key: 'market.fruit.cam.n' } } },
  { key: 'numbers.addResult', params: { a: 3, b: 4, n: 7 } },
  { key: 'where.is', params: { p: { key: 'where.pos.duoi' }, o: { key: 'where.obj.table' } } },
  { key: 'spot.found.changed', params: { a: { key: 'pic.fish' }, b: { key: 'pic.duck' } } },
  { key: 'build.count', params: { n: 6, k: { key: 'build.block.wood.n' } } }, { key: 'build.visit', params: { f: { key: 'pic.cat' } } },
  { key: 'farm.wants', params: { f: { key: 'pic.cat' } } }, { key: 'farm.count', params: { n: 4, c: { key: 'farm.crop.carrot.n' } } },
  { text: 'nống' },
];

const { chromium } = await loadPlaywright();
const server = await startServer();
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const problems = [];
await Promise.all(SPEAKERS.map(async (speaker) => {
  const ctx = await newContext(browser, '412x750', { serviceWorkers: 'allow' });
  await ctx.addInitScript((id) => {
    if (!localStorage.getItem('coine.settings')) localStorage.setItem('coine.settings', JSON.stringify({ speaker: id }));
    // Keep the sounds that the player gets.
    window.played = [];
    const make = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => { window.played.push(blob); return make(blob); };
  }, speaker);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`${speaker}: ${e.message}`));
  await page.goto(server.url);
  await page.locator('.play-btn').click({ force: true });

  const sayAll = (when) => page.evaluate(async (items) => {
    const { speakAll } = await import('./js/core/speech.js');
    const { t } = await import('./js/core/i18n.js');
    const out = [];
    for (const item of items) {
      window.played.length = 0;
      const start = performance.now();
      await speakAll([{ lang: 'vi', ...item }]);
      const blob = window.played.at(-1);
      const bytes = blob ? [...new Uint8Array(await blob.arrayBuffer())] : null;
      out.push({ text: item.text ?? t(item.key, item.params, 'vi'), type: blob?.type, bytes, ms: Math.round(performance.now() - start) });
    }
    return out;
  }, ITEMS).then((list) => {
    for (const [i, x] of list.entries()) {
      if (speaker === 'device') {
        if (x.bytes) problems.push(`device, ${when}: a voice of the app said "${x.text}"`);
        continue;
      }
      if (!x.bytes) problems.push(`${speaker}, ${when}: no sound for "${x.text}"`);
      else if (x.ms < 250) problems.push(`${speaker}, ${when}: only ${x.ms} ms for "${x.text}"`);
      if (x.bytes && process.env.SAVE) {
        fs.mkdirSync(process.env.SAVE, { recursive: true });
        fs.writeFileSync(path.join(process.env.SAVE, `${speaker}-${when}-${String(i).padStart(2, '0')}.${x.type === 'audio/wav' ? 'wav' : 'mp3'}`), Buffer.from(x.bytes));
      }
    }
    console.log(`${speaker}, ${when}: ${list.filter((x) => x.bytes).length} of ${list.length} texts have a sound`);
  });

  await sayAll('online');
  if (speaker !== 'device') {
    const ready = await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      const { onVoiceDownload } = await import('./js/core/voicepack.js');
      return new Promise((resolve) => {
        onVoiceDownload((d) => { if (d.state === 'ready') resolve(true); });
        setTimeout(resolve, 60000, false);
      });
    });
    if (!ready) problems.push(`${speaker}: the voice did not download`);
    ctx.offline = true;
    await ctx.setOffline(true);
    await page.reload();
    await page.locator('.play-btn').click({ force: true });
    await sayAll('offline');
    await ctx.setOffline(false);
  }

  // The parent chooses the next voice in the settings. Then only the files of the new voice stay in the cache.
  const other = SPEAKERS[(SPEAKERS.indexOf(speaker) + 1) % SPEAKERS.length];
  await page.evaluate(async () => (await import('./js/core/settings.js')).openSettings());
  await page.locator('.set-pill', { hasText: { 'my-duyen': 'Mỹ Duyên', 'thuc-doan': 'Thục Đoan', device: 'Giọng của máy' }[other] }).first().click();
  await page.waitForTimeout(3500);
  await shot(page, `voice-${other}`);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('coine.settings')).speaker);
  if (saved !== other) problems.push(`the settings keep "${saved}", not "${other}"`);
  if (other !== 'device') {
    const left = await page.evaluate(async (id) => {
      const { onVoiceDownload } = await import('./js/core/voicepack.js');
      await new Promise((resolve) => { onVoiceDownload((d) => { if (d.speaker === id && d.state === 'ready') resolve(); }); setTimeout(resolve, 60000); });
      await new Promise((resolve) => { setTimeout(resolve, 500); });
      const keys = await (await caches.open('coine-voices')).keys();
      return { all: keys.length, other: keys.filter((r) => !r.url.includes(`/voices/${id}/`)).length };
    }, other);
    if (!left.all || left.other) problems.push(`${other}: ${left.all} files in the cache, ${left.other} of them from the other voice`);
  }
  await ctx.close();
}));
await browser.close();
server.close();
console.log(problems.length ? problems.join('\n') : 'All the voices speak, online and offline.');
process.exit(problems.length ? 1 : 0);
