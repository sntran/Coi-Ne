import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readJson, readText } from './helpers.js';
import { siteFiles, cachedFiles, contentVersion, TAILWIND_URL, SITE_URL, CARD } from '../tools/site.js';

test('the service worker keeps all the files of the site', () => {
  const sw = readText('sw.js');
  const list = [...sw.matchAll(/^ {2}'\.\/(.*)',$/gm)].map((m) => m[1]).filter(Boolean);
  assert.deepEqual(list, cachedFiles(), 'run: node tools/build-sw.js');
});

test('the version of the service worker matches the files', () => {
  const sw = readText('sw.js');
  const version = sw.match(/const VERSION = '([^']*)';/)[1];
  assert.equal(version, contentVersion(), 'run: node tools/build-sw.js');
});

test('the tests, the tools, and the workflow are not part of the site', () => {
  const files = siteFiles();
  assert.ok(files.includes('index.html'));
  assert.ok(files.every((f) => !f.startsWith('tests/') && !f.startsWith('tools/') && !f.startsWith('.github/')));
  assert.ok(files.every((f) => !f.endsWith('.test.js')));
});

test('the Tailwind script has a fixed version, and it is the same everywhere', () => {
  assert.match(TAILWIND_URL, /@tailwindcss\/browser@\d+\.\d+\.\d+\//);
  assert.ok(readText('index.html').includes(`src="${TAILWIND_URL}"`));
  assert.ok(readText('sw.js').includes(`'${TAILWIND_URL}'`));
});

test('the site uses only relative paths', () => {
  for (const f of siteFiles().filter((x) => /\.(html|css|js|webmanifest)$/.test(x))) {
    const src = readText(f);
    assert.doesNotMatch(src, /(src|href)="\/(?!\/)/, `${f} has an absolute path`);
    assert.doesNotMatch(src, /(fetch|import)\(['"`]\//, `${f} has an absolute path`);
    assert.doesNotMatch(src, /url\(["']?\//, `${f} has an absolute path`);
  }
});

test('the site sends no requests to other sites, except the Tailwind script', () => {
  for (const f of siteFiles().filter((x) => /\.(html|css|js|webmanifest)$/.test(x))) {
    // The og: tags have the address of this site. The browser does not open it.
    const urls = readText(f).replace(/<meta property="og:[^>]*>/g, '').match(/https?:\/\/[^\s'"`)]+/g) || [];
    const other = urls.filter((u) => u !== TAILWIND_URL && !u.startsWith('http://www.w3.org/'));
    assert.deepEqual(other, [], f);
  }
});

test('a link to the site has a card with a title, a text, and a picture', () => {
  const tags = Object.fromEntries([...readText('index.html').matchAll(/<meta property="(og:[^"]+)" content="([^"]*)">/g)].map((m) => [m[1], m[2]]));
  assert.equal(tags['og:url'], SITE_URL);
  assert.ok(tags['og:title'].startsWith(readJson('lang/vi.json')['app.name']));
  assert.ok(tags['og:description'].length > 40 && tags['og:description'].length < 160);
  assert.equal(tags['og:image'], SITE_URL + CARD.file);
  assert.equal(tags['og:image:width'], String(CARD.width));
  assert.equal(tags['og:image:height'], String(CARD.height));
  // The size in the JPEG file: the marker C0 or C2, then the height and the width.
  const jpeg = readFileSync(join(ROOT, CARD.file));
  let at = 2;
  while (![0xc0, 0xc2].includes(jpeg[at + 1])) at += 2 + jpeg.readUInt16BE(at + 2);
  assert.deepEqual([jpeg.readUInt16BE(at + 7), jpeg.readUInt16BE(at + 5)], [CARD.width, CARD.height]);
  assert.ok(jpeg.length < 300 * 1024, 'the card has 300 KB or less, so that chat apps take it');
  // The card goes to the site, but the app does not keep it.
  assert.ok(siteFiles().includes(CARD.file));
  assert.ok(!cachedFiles().includes(CARD.file));
});

test('the web app manifest and its icons exist', () => {
  const m = readJson('manifest.webmanifest');
  assert.equal(m.start_url, './');
  assert.equal(m.scope, './');
  assert.equal(m.display, 'standalone');
  for (const icon of m.icons) assert.ok(existsSync(join(ROOT, icon.src)), icon.src);
  assert.ok(m.icons.some((i) => i.sizes === '512x512' && i.type === 'image/png'));
  assert.ok(m.icons.some((i) => i.sizes === '192x192'));
});

test('the workflow runs the tests before the deploy', () => {
  const wf = readText('.github/workflows/pages.yml');
  assert.match(wf, /npm test/);
  assert.match(wf, /needs: test/);
  assert.match(wf, /actions\/upload-pages-artifact@/);
  assert.match(wf, /actions\/deploy-pages@/);
  assert.match(wf, /node tools\/copy-site\.js _site/);
});

test('the list of recorded audio files is valid', () => {
  for (const lang of ['vi', 'en']) {
    const list = readJson(`audio/${lang}/index.json`);
    assert.ok(Array.isArray(list));
    for (const file of list) assert.ok(existsSync(join(ROOT, 'audio', lang, file)), `audio/${lang}/${file}`);
  }
});

test('package.json has only the module type and the test script', () => {
  const pkg = readJson('package.json');
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.scripts.test, 'node --test');
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});
