// Write the list of files and the version into sw.js.
// Run this after you add or change a file: node tools/build-sw.js

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, cachedFiles, contentVersion, LAZY_ITEMS, lazyVersion, VOICE_ITEMS } from './site.js';

const file = join(ROOT, 'sw.js');
const text = readFileSync(file, 'utf8');
const list = cachedFiles().map((f) => `  './${f}',`).join('\n');
// A new version gets the date of today; the same files keep their date.
const version = contentVersion();
const old = text.match(/const VERSION = '([^']*)';/);
const built = old && old[1] === version ? text.match(/const BUILT = '([^']*)';/)[1] : new Date().toISOString().slice(0, 10);
const next = text
  .replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`)
  .replace(/const BUILT = '[^']*';/, `const BUILT = '${built}';`)
  .replace(/const LAZY = \[[^\]]*\];/, `const LAZY = [${LAZY_ITEMS.map((i) => `'${i}'`).join(', ')}];`)
  .replace(/const VOICES = \[[^\]]*\];/, `const VOICES = [${VOICE_ITEMS.map((i) => `'${i}'`).join(', ')}];`)
  .replace(/const LAZY_VERSION = '[^']*';/, `const LAZY_VERSION = '${lazyVersion()}';`)
  .replace(/const FILES = \[[\s\S]*?\n\];/, `const FILES = [\n  './',\n${list}\n];`);
writeFileSync(file, next);
console.log(`sw.js: ${cachedFiles().length} files, version ${version}, built ${built}`);
