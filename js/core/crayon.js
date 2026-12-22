// The wax of the crayons. A crayon does not fill the small holes of the paper, so its line has a
// grain. This file makes one small tile of the grain for each color of PAPER, and puts the tiles in
// SVG patterns: url(#crayon-red), url(#crayon-ink), and so on. The function crayon() of paper.js
// uses them. There is no filter, so the pictures stay fast.

import { PAPER } from './paper.js';

const SIZE = 128; // the pixels of a tile
const UNITS = 58; // its size in a picture

/** Even random numbers that are the same each time. */
function randoms(seed, count) {
  let s = seed;
  return Float32Array.from({ length: count }, () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  });
}

/** Make the grain soft. The left side continues at the right side, and the top at the bottom. */
function soften(list, rx, ry) {
  const out = new Float32Array(list.length);
  const count = (2 * rx + 1) * (2 * ry + 1);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let sum = 0;
      for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) sum += list[((y + j + SIZE) % SIZE) * SIZE + ((x + i + SIZE) % SIZE)];
      out[y * SIZE + x] = sum / count;
    }
  }
  return out;
}

/** How much wax is at each pixel: 0 to 255. */
function wax() {
  const fine = soften(randoms(11, SIZE * SIZE), 1, 1);
  const wide = soften(soften(randoms(29, SIZE * SIZE), 4, 4), 4, 4);
  return Uint8ClampedArray.from(fine, (v, i) => 255 * Math.min(1, Math.max(0, (v + (wide[i] - 0.5) * 2.2 - 0.325) * 7.5)));
}

/** Put the patterns in the page. Call this one time, before the first picture. */
export function setupCrayons() {
  if (document.getElementById('crayons')) return;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext('2d');
  const grain = wax();
  const image = g.createImageData(SIZE, SIZE);
  const patterns = Object.entries(PAPER).map(([name, hex]) => {
    const [r, gr, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    for (let i = 0; i < grain.length; i++) image.data.set([r, gr, b, grain[i]], i * 4);
    g.putImageData(image, 0, 0);
    return `<pattern id="crayon-${name}" width="${UNITS}" height="${UNITS}" patternUnits="userSpaceOnUse"><image href="${canvas.toDataURL()}" width="${UNITS}" height="${UNITS}"/></pattern>`;
  });
  const holder = document.createElement('div');
  // The SVG has no size. It must not have display: none, because then the patterns do not work.
  holder.innerHTML = `<svg id="crayons" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${patterns.join('')}
    <pattern id="paper-grain" width="110" height="110" patternUnits="userSpaceOnUse"><image href="pictures/paper/grain.png" width="110" height="110"/></pattern></defs></svg>`;
  document.body.append(holder.firstElementChild);
}
