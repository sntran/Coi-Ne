// Small parts for the pictures of things with a face: a kite, a basket, a train, and other things
// that smile. The eyes have a shine, and the cheeks are pink.

const INK = '#43303a';

/**
 * A smiling face, as SVG content.
 * @param {number} x the middle of the face
 * @param {number} y the line of the eyes
 * @param {number} k the size: at 1, the face is about 34 wide and 18 high
 * @param {boolean} open an open mouth
 */
export function smileFace(x, y, k = 1, open = true) {
  const eye = (cx) => `<ellipse cx="${cx}" cy="0" rx="3.4" ry="4.2" fill="${INK}"/><circle cx="${cx - 1.1}" cy="-1.5" r="1.4" fill="#fff"/>`;
  const mouth = open
    ? '<path d="M-5 5.5 Q0 7 5 5.5 Q4.4 12.5 0 12.5 Q-4.4 12.5 -5 5.5 Z" fill="#a83a48"/><path d="M-2.8 11 Q0 8.5 2.8 11 Q1.6 12.5 0 12.5 Q-1.6 12.5 -2.8 11 Z" fill="#ff9aa8"/>'
    : `<path d="M-4.5 6 Q0 10.5 4.5 6" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
  return `<g transform="translate(${x} ${y}) scale(${k})">${eye(-9)}${eye(9)}${mouth}
    <ellipse cx="-15" cy="6" rx="3.8" ry="2.4" fill="#ff8f9f" opacity="0.7"/><ellipse cx="15" cy="6" rx="3.8" ry="2.4" fill="#ff8f9f" opacity="0.7"/></g>`;
}

/** The paw of a cat, for the hands of the children in the move games. The color is --color. */
export const PAW = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <g fill="var(--color)" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke">
    <ellipse cx="18" cy="45" rx="11" ry="14" transform="rotate(-24 18 45)"/><ellipse cx="38" cy="25" rx="11.5" ry="15.5" transform="rotate(-8 38 25)"/>
    <ellipse cx="62" cy="25" rx="11.5" ry="15.5" transform="rotate(8 62 25)"/><ellipse cx="82" cy="45" rx="11" ry="14" transform="rotate(24 82 45)"/>
    <path d="M50 44 C66 44 80 62 77 77 C74 90 60 85 50 85 C40 85 26 90 23 77 C20 62 34 44 50 44 Z"/></g>
  <g fill="#fff" opacity="0.55"><ellipse cx="15" cy="41" rx="3.5" ry="5" transform="rotate(-24 15 41)"/><ellipse cx="35" cy="20" rx="3.8" ry="5.5"/><ellipse cx="59" cy="20" rx="3.8" ry="5.5"/><ellipse cx="80" cy="40" rx="3.5" ry="5" transform="rotate(24 80 40)"/>
    <path d="M34 62 Q39 52 49 51" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>
</svg>`;
