// Sỏi, the friend of the child: a puppy, gray as a pebble, with two leaves on the head. The tool in
// tools/world draws the pictures, one for each expression.

import { disc, crayon } from './paper.js';

const FOLDER = 'pictures/world/';
export const EXPRESSIONS = ['happy', 'curious', 'thinking', 'sad', 'angry', 'scared', 'surprised', 'sleepy'];
/** The picture file of an expression. */
export const soiFile = (expression) => `${FOLDER}soi-${EXPRESSIONS.includes(expression) ? expression : 'happy'}.webp`;

const layer = (href, more = '') => `<image href="${href}" width="122" height="112"${more}/>`;
// Some expressions have a small drawing in the air near the head.
const AIR = {
  thinking: `${disc(107, 21, 3.4, 'white')}${disc(114, 9, 5.6, 'white')}`,
  sleepy: `<g class="soi-zzz">${crayon('M95 20 h10 l-10 11 h10 M109 4 h7 l-7 8 h7', 'sea', 3.4)}</g>`,
  happy: layer(`${FOLDER}soi-blink.webp`, ' class="soi-blink"'),
};

export function mascotMarkup(expression = 'happy') {
  return `<svg viewBox="0 0 122 112" class="soi soi-${expression}" aria-hidden="true" focusable="false">${layer(soiFile(expression))}${AIR[expression] || ''}</svg>`;
}

const ready = [];
/** Load all the faces before the app needs them, so a change of the face does not blink. */
export function loadFaces() {
  if (ready.length) return;
  for (const file of [...EXPRESSIONS.map(soiFile), `${FOLDER}soi-blink.webp`]) {
    const img = new Image();
    img.src = file;
    ready.push(img);
  }
}

/** Make an element that shows Sỏi. */
export function mascot(expression = 'happy', className = '') {
  const wrap = document.createElement('div');
  wrap.className = `soi-wrap ${className}`;
  wrap.innerHTML = mascotMarkup(expression);
  return wrap;
}

export function setExpression(wrap, expression) {
  wrap.innerHTML = mascotMarkup(expression);
}
