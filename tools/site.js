// The list of the files of the site. The deploy workflow, the service worker, and the tests use it.

import { readdirSync, statSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** The address of the site. Only the og: tags in index.html need it, because Facebook does not take a relative path. */
export const SITE_URL = 'https://sntran.github.io/Coi-Ne/';

/** The picture of a link to the site (tools/browser/card.mjs makes it). The app does not use it, so the service worker does not keep it. */
export const CARD = { file: 'card.jpg', width: 1200, height: 630 };

// Files and folders that go to GitHub Pages. Tests, tools, and workflow files do not go.
export const SITE_ITEMS = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'credits.json',
  'card.jpg',
  'css',
  'js',
  'lang',
  'data',
  'pictures',
  'icons',
  'fonts',
  'audio',
];

// Apps in their own folder, with their own service worker. They go to GitHub Pages, but the
// service worker of Coi Nè does not keep them and does not answer for them. The source of
// flock-ahead is the folder workers/flock-ahead/public in mkfifo/games. The source of smashterpiece is
// sntran/Smashterpiece.
export const APPS = ['flock-ahead', 'smashterpiece'];

// Big files that go to GitHub Pages, but that the service worker keeps only after their first use,
// in a cache of their own: the body tracker of the body games (about 20 MB). So the first visit
// and each new version of Coi Nè do not download them.
export const LAZY_ITEMS = ['vendor'];

// The voices of the app: sound files that go to GitHub Pages. The app downloads the voice that the parent
// chose, and keeps it in a cache of its own (js/core/voicepack.js). The service worker does not touch them.
export const VOICE_ITEMS = ['voices'];

// The Tailwind script is the only file from another site. The service worker keeps it in the cache.
export const TAILWIND_URL = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.3/dist/index.global.js';

function walk(dir, out) {
  for (const name of readdirSync(dir).sort()) {
    if (name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
}

/** All the files of the site, as paths relative to the root, with "/" between the parts. */
export function siteFiles(root = ROOT) {
  const out = [];
  for (const item of SITE_ITEMS) {
    const full = join(root, item);
    let isDir;
    try {
      isDir = statSync(full).isDirectory();
    } catch {
      continue;
    }
    if (isDir) walk(full, out);
    else out.push(full);
  }
  return out.map((f) => relative(root, f).split(sep).join('/'));
}

/** The files of the apps in their own folders (APPS), as paths relative to the root. */
export function appFiles(root = ROOT) {
  const out = [];
  for (const app of APPS) walk(join(root, app), out);
  return out.map((f) => relative(root, f).split(sep).join('/'));
}

/** The files of LAZY_ITEMS, as paths relative to the root. */
export function lazyFiles(root = ROOT) {
  const out = [];
  for (const item of LAZY_ITEMS) walk(join(root, item), out);
  return out.map((f) => relative(root, f).split(sep).join('/'));
}

/** The files of VOICE_ITEMS, as paths relative to the root. */
export function voiceFiles(root = ROOT) {
  const out = [];
  for (const item of VOICE_ITEMS) walk(join(root, item), out);
  return out.map((f) => relative(root, f).split(sep).join('/'));
}

/** A short hash of the content of the LAZY_ITEMS files. Their cache changes when a file changes. */
export function lazyVersion(root = ROOT) {
  const hash = createHash('sha256');
  for (const f of lazyFiles(root)) {
    hash.update(f);
    hash.update(readFileSync(join(root, f)));
  }
  return hash.digest('hex').slice(0, 12);
}

/** The files that the service worker keeps. sw.js itself and the picture of the link are not in the list. */
export function cachedFiles(root = ROOT) {
  return siteFiles(root).filter((f) => f !== 'sw.js' && f !== CARD.file);
}

/** A short hash of the content of all the cached files. It changes when a file changes. */
export function contentVersion(root = ROOT) {
  const hash = createHash('sha256');
  for (const f of cachedFiles(root)) {
    hash.update(f);
    hash.update(readFileSync(join(root, f)));
  }
  return hash.digest('hex').slice(0, 12);
}
