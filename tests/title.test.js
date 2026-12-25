import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ACTS, HELLOS, nextAct, statusOf } from '../js/logic/title.js';
import { newsOf } from '../js/logic/update.js';
import { seeded } from '../js/logic/random.js';
import { readText } from './helpers.js';

test('the same thing does not come two times one after the other, and everything comes', () => {
  const rand = seeded(3), seen = new Set();
  let last = null;
  for (let i = 0; i < 300; i++) { const now = nextAct(rand, last); assert.notEqual(now, last); assert.ok(now in ACTS); seen.add(now); last = now; }
  assert.equal(seen.size, Object.keys(ACTS).length);
  assert.ok(nextAct(() => 0.9999999) in ACTS);
});

test('the status card: a reload comes first, then the files, then the voice, then good news', () => {
  const voice = { state: 'loading', done: 5, total: 20 }, loading = { done: 50, total: 200, first: false, news: null };
  assert.deepEqual(statusOf({ update: loading, voice, ready: true }), { kind: 'ready', percent: 100 });
  assert.deepEqual(statusOf({ update: loading, voice }), { kind: 'loading', percent: 25 });
  assert.deepEqual(statusOf({ update: { ...loading, first: true }, voice }), { kind: 'saving', percent: 25 });
  assert.deepEqual(statusOf({ update: { done: 0, total: 0, news: 'kept' }, voice }), { kind: 'voice', percent: 25 });
  assert.deepEqual(statusOf({ update: { done: 0, total: 0, news: 'kept' }, voice: { state: 'ready', done: 20, total: 20 } }), { kind: 'kept', percent: null });
  assert.equal(statusOf({ update: { done: 0, total: 0, news: null }, voice: null }), null);
});

test('the news of a new version comes after a visit with an older version only', () => {
  assert.equal(newsOf(null, 'b'), null);
  assert.equal(newsOf('a', 'a'), null);
  assert.equal(newsOf('a', 'b'), 'updated');
});

test('each text of the title screen is in the two languages', () => {
  const need = [...HELLOS.map((q) => q.say).filter(Boolean), ...['saving', 'loading', 'voice', 'ready', 'kept', 'updated'].map((k) => `start.${k}`)];
  for (const lang of ['vi', 'en']) { const texts = JSON.parse(readText(`lang/${lang}.json`)); for (const key of need) assert.ok(texts[key], `${lang}: ${key}`); }
});

test('the first picture does not wait for the styles, for Tailwind, or for the app', () => {
  const html = readText('index.html'), head = html.slice(0, html.indexOf('</head>')), body = html.slice(html.indexOf('<body'));
  assert.doesNotMatch(head, /<link rel="stylesheet"/);
  assert.match(head, /<script defer src="https:\/\/cdn/);
  assert.ok(body.indexOf('id="first"') < body.indexOf('rel="stylesheet"'), 'the styles come after the first picture');
  assert.match(head, /#first \{/);
  for (const [, file] of body.matchAll(/<img[^>]* src="([^"]+)"/g)) assert.ok(fs.statSync(new URL(`../${file}`, import.meta.url)).size < 20000, `${file} is small`);
  // The word and Sỏi are at the same places as on the title screen, so the change does not show.
  const css = `${readText('css/title.css')}${readText('css/world.css')}`;
  for (const size of ['min(88vw, 60vh, 640px)', 'min(56vw, 76vh, 640px)', 'min(46vw, 34vh, 300px)', 'min(30vw, 46vh, 300px)']) { assert.ok(head.includes(size), size); assert.ok(css.includes(size), size); }
});
