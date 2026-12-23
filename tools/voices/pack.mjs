// Put the clips of a voice into the files of the app. Usage: node tools/voices/pack.mjs <voice id> <out folder>
//
// <out folder> is the folder of tools/voices/make.py. This tool changes each clip to MP3 (ffmpeg), puts the clips
// of one group into voices/<voice id>/<group>.mp3, and writes data/voices/<voice id>.json:
//   files: { <group>: [hash, bytes] }, clips: { <clip name>: [number of the file, start, length] }
// The clips that are in the app now stay, if the app still uses their text.

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { ROOT } from '../site.js';
import { VOICE_TEXTS } from './texts.mjs';

const run = promisify(execFile);
const [voice, from] = process.argv.slice(2);
if (!voice || !from) {
  console.error('Usage: node tools/voices/pack.mjs <voice id> <out folder>');
  process.exit(1);
}
const made = join(from, voice);
const folder = join(ROOT, 'voices', voice);
const indexFile = join(ROOT, 'data/voices', `${voice}.json`);

// Each clip is a complete MP3 of its own: no tag, no Xing frame, and no bits from the clip before it.
const mp3 = async (file) => (await run('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame',
  '-b:a', '40k', '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], { encoding: 'buffer', maxBuffer: 1e8 })).stdout;

const sounds = new Map();
if (existsSync(indexFile)) {
  const old = JSON.parse(readFileSync(indexFile, 'utf8'));
  const packs = Object.keys(old.files).map((name) => readFileSync(join(folder, `${name}.mp3`)));
  for (const [name, [file, at, length]] of Object.entries(old.clips)) sounds.set(name, packs[file].subarray(at, at + length));
}
const clips = readdirSync(made).filter((f) => f.endsWith('.jsonl')).sort().flatMap((f) => readFileSync(join(made, f), 'utf8').trim().split('\n').filter(Boolean).map((line) => JSON.parse(line)));
let next = 0;
await Promise.all(cpus().map(async () => {
  while (next < clips.length) {
    const clip = clips[next++];
    sounds.set(clip.name, await mp3(join(made, clip.file)));
  }
}));

const index = { files: {}, clips: {} };
rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });
mkdirSync(join(ROOT, 'data/voices'), { recursive: true });
let file = 0;
for (const group of [...new Set(VOICE_TEXTS.map((x) => x.group))].sort()) {
  const parts = [];
  let at = 0;
  for (const { name } of VOICE_TEXTS.filter((x) => x.group === group && sounds.has(x.name))) {
    const bytes = sounds.get(name);
    index.clips[name] = [file, at, bytes.length];
    parts.push(bytes);
    at += bytes.length;
  }
  if (!parts.length) continue;
  const bytes = Buffer.concat(parts);
  index.files[group] = [createHash('sha256').update(bytes).digest('hex').slice(0, 8), bytes.length];
  writeFileSync(join(folder, `${group}.mp3`), bytes);
  file += 1;
}
writeFileSync(indexFile, `${JSON.stringify(index).replace(/\],"/g, '],\n"')}\n`);
const total = Object.values(index.files).reduce((n, [, size]) => n + size, 0);
console.log(`${voice}: ${Object.keys(index.clips).length} of ${VOICE_TEXTS.length} clips, ${file} files, ${(total / 1e6).toFixed(1)} MB`);
