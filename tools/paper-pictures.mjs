// Make the picture files of the games in cut paper: pictures/cut/<id>.svg. Usage: node tools/paper-pictures.mjs
//
// A picture comes from one of three places:
//   1. js/core/paper-art.js: the fruit and the animals of the move games and the market;
//   2. tools/pictures/things.js: the pictures of Vietnam and of the festivals;
//   3. tools/pictures/sources.js: a picture of Twemoji (CC BY 4.0). The tool cuts it from paper again:
//      uneven edges, a hard shadow, crayon lines, and only the colors of PAPER. The Coloring game uses some of
//      these files too, so they are in pictures/twemoji/. The others are in tools/pictures/twemoji/.

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './site.js';
import { PAPER } from '../js/core/paper.js';
import { noise } from '../js/logic/paper.js';
import { paperArt } from '../js/core/paper-art.js';
import { cutPicture } from './pictures/cut.js';
import { THINGS } from './pictures/things.js';
import { SOURCES } from './pictures/sources.js';

const OUT = join(ROOT, 'pictures/cut');

// The grain of the crayons, for a picture in its own file: small holes in the color. In the page,
// js/core/crayon.js makes a finer grain, but a picture in an <img> cannot use it.
const TILE = 29;
const holes = Array.from({ length: 64 }, (_, i) => {
  const [x, y] = [2.4 + ((noise(i, 3, 5) + 1) / 2) * (TILE - 5), 2.4 + ((noise(3, i, 9) + 1) / 2) * (TILE - 5)];
  const r = 0.35 + 0.5 * Math.abs(noise(i, i, 2));
  return `M${(x - r).toFixed(1)} ${y.toFixed(1)}l${r.toFixed(1)} ${(-r * 0.8).toFixed(1)} ${(r * 1.1).toFixed(1)} ${(r * 0.6).toFixed(1)} ${(-r * 0.7).toFixed(1)} ${r.toFixed(1)}Z`;
}).join('');
const wax = (name) => `<pattern id="crayon-${name}" width="${TILE}" height="${TILE}" patternUnits="userSpaceOnUse"><path fill="${PAPER[name]}" fill-rule="evenodd" d="M0 0H${TILE}V${TILE}H0Z${holes}"/></pattern>`;

/** The text of a picture file. */
export function pictureFile(body) {
  const names = [...new Set([...body.matchAll(/url\(#crayon-(\w+)\)/g)].map((m) => m[1]))];
  let clean = body.replace(/ class="[^"]*"/g, '').replace(/>\s+</g, '><');
  // A piece and its shadow have the same path. The file has it one time.
  const count = new Map();
  for (const [, d] of clean.matchAll(/<path d="([^"]+)"/g)) count.set(d, (count.get(d) || 0) + 1);
  const twice = [...count].filter(([d, n]) => n > 1 && d.length > 40).map(([d]) => d);
  clean = clean.replace(/<path d="([^"]+)"/g, (all, d) => (twice.includes(d) ? `<use href="#p${twice.indexOf(d)}"` : all));
  const defs = `${names.map(wax).join('')}${twice.map((d, i) => `<path id="p${i}" d="${d}"/>`).join('')}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 68 68">${defs && `<defs>${defs}</defs>`}${clean}</svg>\n`;
}

/** The drawing of a picture. */
export function drawPicture(id) {
  if (!SOURCES[id]) return THINGS[id] || paperArt(id);
  const [file, options = {}] = SOURCES[id];
  const path = [`tools/pictures/twemoji/${file}.svg`, `pictures/twemoji/${file}.svg`].map((p) => join(ROOT, p)).find(existsSync);
  const { change, more = '', ...rest } = options;
  return `${cutPicture(readFileSync(path, 'utf8'), change, rest)}${more}`;
}

if (process.argv[1]?.endsWith('paper-pictures.mjs')) {
  mkdirSync(OUT, { recursive: true });
  const files = JSON.parse(readFileSync(join(ROOT, 'data/images.json'), 'utf8'));
  const names = new Set(Object.values(files).map((f) => f.split('/').pop()));
  for (const old of readdirSync(OUT)) if (!names.has(old)) rmSync(join(OUT, old));
  let size = 0;
  for (const name of names) {
    const text = pictureFile(drawPicture(name.replace('.svg', '')));
    size += text.length;
    writeFileSync(join(OUT, name), text);
  }
  console.log(`${names.size} pictures, ${Math.round(size / 1024)} KB`);
}
