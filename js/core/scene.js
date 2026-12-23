// The pictures of the village on the screen. tools/world draws the pictures, and data/world.json tells where
// each thing is, in percent of the picture. A picture covers the screen, and its middle is always visible.

import { el, onTap, iconButton } from './ui.js';
import { speakAll, stopSpeech } from './speech.js';
import { t } from './i18n.js';

const FOLDER = 'pictures/world/';
export const worldFile = (name) => `${FOLDER}${name}.webp`;

let data = null;
export async function loadWorldData() {
  data ||= await (await fetch('data/world.json')).json();
  return data;
}
export const worldData = () => data;

/** A tall picture for a tall screen, and a wide picture for a wide screen. */
export const layoutNow = () => (innerHeight > innerWidth ? 'tall' : 'wide');

/** Call fn when the screen changes between tall and wide. Returns a function that stops this. */
export function onLayout(fn) {
  let now = layoutNow();
  const check = () => {
    if (layoutNow() === now) return;
    now = layoutNow();
    fn();
  };
  addEventListener('resize', check);
  return () => removeEventListener('resize', check);
}

const box = ([x, y, w, h]) => ({ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });

/** A picture at its place in the scene. */
export function part(name, area = [0, 0, 100, 100], className = '') {
  const img = el('img', { class: `w-part ${className}`, attrs: { src: worldFile(name), alt: '', draggable: 'false' } });
  Object.assign(img.style, box(area));
  return img;
}

/** The scene that covers the screen. It shows only when all its first pictures are ready. */
export function sceneBox(size, parts, className = '') {
  const scene = el('div', { class: `w-scene ${className}`, style: { '--ratio': String(size[0] / size[1]) } }, parts);
  const ready = Promise.all(parts.filter(Boolean).map((img) => img.decode?.().catch(() => {})));
  ready.then(() => scene.classList.add('is-ready'));
  return { scene, ready };
}

/** Load pictures before the screen that needs them. */
const early = new Map();
export function loadEarly(...names) {
  for (const name of names) {
    if (early.has(name)) continue;
    const img = new Image();
    img.src = worldFile(name);
    early.set(name, img);
  }
}

/** A point in the scene, as a place for a button. */
export const pointStyle = (x, y) => ({ left: `${x}%`, top: `${y}%` });

/**
 * A screen of the village: a bar over a scene.
 * @param {{name: string, label: string, back?: string}} options back is the screen of the Home button
 */
export function worldScreen(container, { name, label, back = null }) {
  let instruction = [];
  const speaker = iconButton('speaker', 'ui.repeat', () => { if (instruction.length) speakAll(instruction); }, 'speaker-btn');
  const home = back && iconButton('home', 'world.back', () => { stopSpeech(); location.hash = back; }, 'home-btn');
  const tools = el('div', { class: 'bar-tools' });
  const bar = el('div', { class: 'game-bar w-bar' }, [home, tools, speaker]);
  const root = el('main', { class: `screen world-screen world-${name}`, attrs: { 'aria-label': t(label) } }, [bar]);
  container.replaceChildren(root);
  return {
    root,
    bar,
    tools,
    say(items) {
      instruction = Array.isArray(items) ? items : [items];
      return speakAll(instruction);
    },
  };
}

/** A round bubble of clay with a picture in it. */
export function bubble(inside, label, fn, className = '') {
  const b = el('button', { class: `w-bubble ${className}`, attrs: { type: 'button', 'aria-label': label } }, [inside]);
  if (fn) onTap(b, () => fn(b));
  return b;
}
