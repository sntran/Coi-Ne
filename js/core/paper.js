// Drawing with cut paper and crayon. The things are pieces of paper: a small set of colors, uneven
// edges, and a flat shadow under each piece. A child then draws on the paper with crayon: stripes,
// cheeks, waves, grass, and the rays of the sun. There are no lines around the pieces and no shiny
// parts. See CONTRIBUTING.md.

import { roughPath, oval } from '../logic/paper.js';

// All the colors of the cut paper pictures. Do not add a color: use the nearest one.
export const PAPER = Object.freeze({
  ink: '#2b2f48', white: '#fffaf0', cream: '#f8ecd6', straw: '#efcf8e',
  red: '#e4573d', orange: '#ee8434', yellow: '#f4b631', pink: '#f1a598',
  leaf: '#93bf62', green: '#3f8f6b', blue: '#7cc2d0', sea: '#2f86a0',
  purple: '#6b5897', brown: '#8a5538', wood: '#c98a52',
  stone: '#7f8ca6', pale: '#a7b3c7', mist: '#cfe6e4', skin: '#e9b48c', tan: '#d3936a',
});

const color = (name) => PAPER[name] || name;

/**
 * One piece of paper.
 * @param {string} d the path of the piece
 * @param {string} fill a name from PAPER
 * @param {{flat?: boolean, rough?: number, step?: number, seed?: number, high?: number, more?: string}} options
 *   flat: no shadow, for a piece that lies flat on another one; high: how high the piece is over the
 *   piece below (the shadow is longer); more: more attributes
 */
export function cut(d, fill, { flat = false, rough = 0.9, step = 4.5, seed = 1, high = 1, more = '' } = {}) {
  const path = rough ? roughPath(d, { size: rough, step, seed }) : d;
  const shadow = flat ? '' : `<path d="${path}" transform="translate(${0.7 * high} ${1.8 * high})" fill="${PAPER.ink}" opacity="0.2"/>`;
  return `${shadow}<path d="${path}" fill="${color(fill)}" fill-rule="evenodd"${more && ` ${more}`}/>`;
}

/** A round piece of paper. */
export const disc = (x, y, r, fill, options = {}) => cut(oval(x, y, r, options.ry || r), fill, { step: Math.max(2, r / 3), rough: Math.min(0.9, r / 9), ...options });

/** A narrow strip of paper along a path. */
export function strip(d, fill, width = 4, { flat = false, rough = 0.6 } = {}) {
  const path = rough ? roughPath(d, { size: rough, step: 4 }) : d;
  const line = `d="${path}" fill="none" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;
  return `${flat ? '' : `<path ${line} transform="translate(0.6 1.6)" stroke="${PAPER.ink}" opacity="0.2"/>`}<path ${line} stroke="${color(fill)}"/>`;
}

/**
 * A crayon line. The grain of the wax is in js/core/crayon.js.
 * @param {string} d the path of the line
 * @param {string} name a name from PAPER
 * @param {number} width
 * @param {number} rough how much the hand of the child moves
 */
export function crayon(d, name, width = 4, rough = 0.8) {
  const path = rough ? roughPath(d, { size: rough, step: 5, seed: 4 }) : d;
  const paint = PAPER[name] ? `url(#crayon-${name}) ${PAPER[name]}` : name;
  return `<path d="${path}" fill="none" stroke="${paint}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/**
 * An area that a child fills with a crayon: one line that goes from side to side in an ellipse.
 * @param {number} turn the direction of the lines, in degrees
 * @param {number} gap the distance between the lines
 */
export function scribble(x, y, rx, ry, name, { width = 3, gap = 3.4, turn = -35 } = {}) {
  const a = (turn * Math.PI) / 180;
  const points = [];
  let side = 1;
  // Work in a circle of radius 1, then make it an ellipse, so that the line stays in the area.
  const step = gap / Math.max(1, (rx + ry) / 2);
  for (let v = -0.94; v <= 0.94; v += step) {
    const u = Math.sqrt(1 - v * v) * side;
    points.push([u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]);
    side = -side;
  }
  return crayon(`M${points.map(([u, v]) => `${(x + u * rx).toFixed(1)} ${(y + v * ry).toFixed(1)}`).join('L')}`, name, width, 0.6);
}
