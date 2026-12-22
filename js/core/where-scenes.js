// Original SVG pictures for the game "Sỏi trốn đâu?". Each thing has a back part and a front part,
// so that Sỏi can be between them (in or behind the thing). The picture is 220 x 160.

import { mascotMarkup } from './mascot.js';
import { cut, disc, strip, crayon } from './paper.js';

const box = (x, y, w, h) => `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
const leaves = (x, y, r) => disc(x, y, r, 'green');

const PARTS = {
  box: {
    back: cut('M64 69 L136 69 L141 81 L59 81 Z', 'brown'),
    front: `${cut('M43 63 L61 80 L61 92 Z M157 63 L139 80 L139 92 Z', 'tan')}${cut(box(60, 80, 80, 60), 'wood')}
      ${crayon('M70 128 H122 M72 116 H104', 'straw', 3)}${cut('M92 80 L108 80 L107 96 L100 93 L93 96 Z', 'straw', { flat: true })}`,
  },
  table: {
    back: '',
    front: `${cut(`${box(48, 78, 10, 62)} ${box(142, 78, 10, 62)}`, 'brown')}${cut(box(34, 66, 132, 14), 'wood')}${crayon('M44 73 H96 M108 73 H154', 'straw', 2.4)}`,
  },
  basket: {
    back: `${strip('M70 92 Q100 26 130 92', 'brown', 8)}${disc(100, 92, 37, 'brown', { ry: 8, flat: true })}`,
    front: `${cut('M62 91 L138 91 L127 140 L73 140 Z', 'straw')}
      ${crayon('M66 101 H134 M69 112 H131 M72 123 H128 M75 133 H125 M80 93 L84 138 M93 93 L95 138 M107 93 L105 138 M120 93 L116 138', 'wood', 2.6, 0.5)}`,
  },
  tree: {
    back: `${cut('M90 78 L110 78 L113 140 L87 140 Z', 'brown')}${crayon('M96 100 V132 M104 94 V126', 'wood', 2.4)}`,
    front: `${leaves(72, 72, 22)}${leaves(128, 72, 22)}${disc(100, 56, 42, 'leaf')}
      ${crayon('M78 44 Q86 34 98 32 M72 60 Q76 52 84 50 M104 74 Q116 74 124 64 M94 88 Q104 90 112 86', 'green', 3)}`,
  },
};

// Where Sỏi is: center x, bottom y, size, and if Sỏi is between the back and the front.
const POSES = {
  box: { tren: [100, 82, 1, 'top'], trong: [100, 106, 1, 'mid'], sau: [138, 86, 0.9, 'under'], truoc: [74, 158, 0.95, 'top'], canh: [184, 140, 0.9, 'top'] },
  table: { tren: [100, 70, 0.9, 'top'], duoi: [100, 140, 0.85, 'top'], canh: [190, 140, 0.85, 'top'] },
  basket: { trong: [100, 122, 0.95, 'mid'], sau: [128, 98, 0.9, 'under'], canh: [184, 140, 0.9, 'top'] },
  tree: { tren: [104, 50, 0.7, 'top'], sau: [100, 140, 0.85, 'under'], canh: [184, 140, 0.9, 'top'] },
};

function soi(x, bottom, size, expression) {
  const w = 60 * size;
  const h = 55 * size;
  // Use the content of the picture of Sỏi in a group, not a second <svg> element.
  const markup = mascotMarkup(expression);
  const inner = markup.slice(markup.indexOf('>') + 1, markup.lastIndexOf('</svg>'));
  return `<g class="where-soi" transform="translate(${x - w / 2} ${bottom - h}) scale(${w / 122})">${inner}</g>`;
}

/**
 * The SVG content of a scene: a thing and, if pos is given, Sỏi at the position.
 * The thing stands on grass.
 */
export function sceneMarkup(object, pos = null, expression = 'happy') {
  const p = PARTS[object];
  const pose = pos ? POSES[object][pos] : null;
  const s = pose ? soi(pose[0], pose[1], pose[2], expression) : '';
  const ground = `${disc(110, 143, 104, 'leaf', { ry: 9, flat: true, step: 8 })}${crayon('M26 146 l-2 -6 M32 146 l1 -6 M182 148 l-1 -6 M188 147 l2 -6', 'green', 2.4, 0.3)}`;
  if (!pose) return ground + p.back + p.front;
  if (pose[3] === 'under') return ground + s + p.back + p.front;
  if (pose[3] === 'mid') return ground + p.back + s + p.front;
  return ground + p.back + p.front + s;
}

export function hasPose(object, pos) {
  return Boolean(POSES[object]?.[pos]);
}
