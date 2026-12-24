// The magic snow globe: it stands in the house of the child, and it is the way to Đảo tuyết (js/games/snow.js).
//
// In the glass there is a small picture of the island, as the child built it. A tap on the globe shakes it, the sky gets
// dark, and the globe comes near (goIn). Then the glass shows the camera picture (js/core/bodystage.js). When the child
// stands well, the globe comes nearer, and white snow covers the screen for a moment (whiteOut). On the way back, the
// island gets small again, and the globe goes to its place in the house (goOut).
//
// The first journey is longer. A tap or a button ends each part at once.

import { el, wait, hideCaption } from './ui.js';
import { speak, stopSpeech } from './speech.js';
import { sfx, instruments, SCALE } from './sound.js';
import { getSnow, getWorld, saveWorld, sleepingGames } from './state.js';
import { snowView } from './snow-view.js';
import { calls, dayOf, snowFile } from '../logic/snow.js';

/** The glass in the picture of the globe (pictures/world/snow-globe-frame.webp): its middle and its width. The same numbers are in css/globe.css. */
const GLASS = { x: 0.5, y: 0.412, wide: 0.77 };
/** The size of the small picture of the island, in pixels, and how many cells it shows from side to side. */
const PICTURE = 640;
const CELLS = 12.5;
/** The parts of the journey, in milliseconds: the globe shakes at least this long, Sỏi speaks at most this long, and the globe comes near. */
const FIRST = { shake: 2000, words: 2400, near: 800 };
const AGAIN = { shake: 420, words: 850, near: 400 };
const DARK_MS = 280;
const WHITE_MS = 340;
const CLEAR_MS = 750;
const BACK_MS = 800;
// If the next screen does not come in this time, the globe goes away.
const LATE_MS = 4000;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A present waits on the island. */
export const presentWaits = () => !sleepingGames().includes('snow') && calls(getSnow(), dayOf(new Date()));

// ---- The globe ----

let last = { snow: null, picture: null, canvas: null };
/** The small picture of the island. The app draws it again only when the island changed. */
function islandPicture() {
  const snow = getSnow();
  if (last.snow === snow) return last.picture;
  const picture = (async () => {
    const canvas = document.createElement('canvas'), view = snowView(canvas, { small: true }), T = PICTURE / CELLS;
    view.size(PICTURE, PICTURE, 1);
    view.set(snow);
    // With a slow connection, some pictures can come late.
    for (let n = 0; n < 200 && !view.ready(); n++) await wait(50);
    await view.prepare(T);
    view.frame({ now: 0, T, to: (q) => ({ x: PICTURE / 2 + q.x * T, y: PICTURE * 0.6 + q.y * T }), snow, drops: [] });
    if (last.snow === snow) last.canvas = canvas;
    return canvas;
  })();
  last = { snow, picture, canvas: null };
  return picture;
}

/** A snow globe with the island of the child in it. first: a picture for the glass until the island is ready. */
export function snowGlobe(className = '', first = null) {
  const land = el('canvas', { class: 'sg-land', attrs: { width: PICTURE, height: PICTURE } });
  const glass = el('span', { class: 'sg-glass' }, [first, land, el('span', { class: 'sg-snow' }), el('span', { class: 'sg-snow is-near' }), el('span', { class: 'sg-shine' })]);
  const show = (picture) => { land.getContext('2d').drawImage(picture, 0, 0); land.classList.add('is-ready'); };
  const picture = islandPicture();
  // With a first picture, the island comes softly over it.
  if (last.canvas && !first) show(last.canvas); else picture.then(show);
  return el('span', { class: `sg ${className}`, attrs: { 'aria-hidden': 'true' } }, [glass, el('img', { class: 'sg-frame', attrs: { src: snowFile('globe-frame'), alt: '', draggable: 'false' } })]);
}

// ---- The journey ----

/** The journey that runs now: { stop, coming }. */
let way = null;
/** The child comes back from the island now. The house then says other words. */
export const comesBack = () => Boolean(way?.back);

/** A globe over all the screens. It can stand at the place of another globe or of a picture. */
function traveler(first = null) {
  way?.end();
  const node = snowGlobe('is-far', first), sky = el('span', { class: 'sg-sky' }), root = el('div', { class: 'sg-way', attrs: { 'aria-hidden': 'true' } }, [sky, node]);
  const width = Math.round(Math.min(innerWidth, innerHeight) * 0.96);
  node.style.width = `${width}px`;
  document.body.append(root);
  let quick = calm(), moves = [], wake = () => {};
  const skip = new Promise((r) => { wake = r; });
  /** A tap or a button: the part of the journey that runs now ends at once, and the next parts are very short. */
  const hurry = (e) => {
    if (e.type === 'keydown' && e.repeat) return;
    quick = true;
    wake();
    for (const m of moves) m.finish();
  };
  root.addEventListener('pointerdown', hurry);
  addEventListener('keydown', hurry);
  const me = {
    node, sky, root,
    place: ({ left, top, width: w }) => `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) scale(${(w / width).toFixed(4)})`,
    /** Move a part of the journey. The promise ends when the move ends. */
    move(part, frames, duration, options = {}) {
      const m = part.animate(frames, { duration: quick ? 60 : duration, fill: 'forwards', easing: 'ease-in-out', ...options });
      moves.push(m);
      return m.finished.catch(() => {});
    },
    pause: (ms) => (quick ? Promise.resolve() : Promise.race([wait(ms), skip])),
    quick: () => quick,
    end() {
      moves = [];
      removeEventListener('keydown', hurry);
      root.remove();
      if (way === me) way = null;
    },
  };
  way = me;
  return me;
}
/** Wait until a function gives something, but not longer than the time. */
async function until(find, ms) {
  for (const end = performance.now() + ms; performance.now() < end;) {
    const it = find();
    if (it) return it;
    await new Promise((r) => { requestAnimationFrame(r); });
  }
  return null;
}
const middleOf = (share) => { const w = Math.min(innerWidth, innerHeight) * share; return { left: (innerWidth - w) / 2, top: (innerHeight - w) / 2, width: w }; };

/**
 * Go into the globe. The promise ends when the globe is at its place on the screen of the camera.
 * @param {HTMLElement} from the globe or the picture that the child chose
 * @param {() => void} open opens the game
 */
export async function goIn(from, open) {
  const known = Boolean(getWorld().globe), time = known ? AGAIN : FIRST;
  if (!known) saveWorld({ ...getWorld(), globe: true });
  const source = from.querySelector('.sg') || from.querySelector('img') || from, r = source.getBoundingClientRect(), me = traveler();
  const start = me.place(r);
  me.node.style.transform = start;
  source.style.visibility = 'hidden';
  // The game loads while the globe shakes.
  import('../games/snow.js').catch(() => {});
  me.node.classList.add('is-wild');
  const notes = known ? 3 : 7;
  for (let n = 0; n < notes; n++) wait((time.shake / notes) * n).then(() => { if (way === me) { instruments.key('musicbox', SCALE[2 + n]); instruments.kit('hihat', 0.3); } });
  const tilt = (by, grow) => `${start} translateY(${grow * -3}%) rotate(${by}deg) scale(${1 + grow * 0.06})`;
  const shakes = known ? 2 : 7, frames = [start, ...Array.from({ length: shakes * 2 }, (_, n) => tilt(n % 2 ? 9 : -9, 1)), start];
  hideCaption();
  const words = Promise.race([speak(known ? 'game.snow.name' : 'globe.go'), wait(time.words)]);
  await me.move(me.node, frames.map((transform) => ({ transform })), time.shake, { easing: 'linear' });
  if (!known) await Promise.race([words, me.pause(time.words)]);
  if (way !== me) return;
  // The child went to another screen while the globe shook.
  if (!from.isConnected) { me.end(); return; }
  // The evening comes, and the screen of the game opens behind it.
  const near = me.place(middleOf(known ? 0.5 : 0.6));
  sfx.up();
  me.move(me.node, [{ transform: start }, { transform: near }], DARK_MS + 140, { easing: 'ease-in' });
  await Promise.all([me.move(me.sky, [{ opacity: 0 }, { opacity: 1 }], DARK_MS), Promise.race([words, me.pause(time.words)])]);
  if (way !== me) return;
  stopSpeech();
  open();
  // The Back button of the browser also ends the journey.
  const here = location.hash, goal = await until(() => document.querySelector('.body-stage .sg') || location.hash !== here, LATE_MS);
  if (way !== me) return;
  if (goal?.isConnected) {
    // Its place can still change in the first frame.
    await new Promise((done) => { requestAnimationFrame(done); });
    await me.move(me.node, [{ transform: near }, { transform: me.place(goal.getBoundingClientRect()) }], time.near);
  }
  await me.move(me.root, [{ opacity: 1 }, { opacity: 0 }], 150);
  me.end();
}

/** White snow covers the screen. The promise ends when the screen is white. Then the snow goes away by itself. */
export async function whiteOut() {
  const node = el('div', { class: 'sg-white', attrs: { 'aria-hidden': 'true' } }, [el('span', { class: 'sg-snow' }), el('span', { class: 'sg-snow is-near' })]);
  document.body.append(node);
  instruments.kit('crash', 0.25);
  await node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: WHITE_MS, fill: 'forwards', easing: 'ease-in' }).finished;
  // One more frame, so that the island is there when the snow goes away.
  wait(140).then(() => node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm() ? 200 : CLEAR_MS, fill: 'forwards', easing: 'ease-out' }).finished).then(() => node.remove());
}

/** The part of a screen that shows, or null. */
function visible(node) {
  const r = node?.getBoundingClientRect();
  return r?.width && r.left > -r.width / 2 && r.right < innerWidth + r.width / 2 && r.top > -r.height / 2 && r.bottom < innerHeight + r.height / 2 ? r : null;
}
/**
 * The way back: the island gets small in its globe. The game calls this when it ends, before the next screen comes.
 * @param {HTMLCanvasElement} shown the island as it is on the screen now
 */
export async function goOut(shown) {
  // From one game to another game there is no journey.
  if (location.hash.startsWith('#/play/') || !shown.width) return;
  const around = Math.hypot(innerWidth, innerHeight) * 1.04, scale = PICTURE / around, first = el('canvas', { class: 'sg-first', attrs: { width: PICTURE, height: PICTURE } });
  // The screen does not fill the round glass. The small picture of the island is at its sides.
  if (last.canvas) first.getContext('2d').drawImage(last.canvas, 0, 0);
  first.getContext('2d').drawImage(shown, PICTURE / 2 - (innerWidth * scale) / 2, PICTURE / 2 - (innerHeight * scale) / 2, innerWidth * scale, innerHeight * scale);
  const me = traveler(first), w = around / GLASS.wide, big = me.place({ left: innerWidth / 2 - w * GLASS.x, top: innerHeight / 2 - w * GLASS.y, width: w });
  me.back = true;
  me.node.style.transform = big;
  const white = el('span', { class: 'sg-flash' });
  me.root.append(white);
  me.move(white, [{ opacity: 1 }, { opacity: 0 }], 450, { easing: 'ease-out' });
  sfx.down();
  // The next screen comes now. The globe goes to its place in the house, to its picture in the list, or to the house on the map.
  const find = () => document.querySelector('.w-globe .sg, .game-btn-snow img, .world-map .w-spot[data-place="home"]');
  await until(() => { const scene = document.querySelector('.w-scene'); return find() && (!scene || scene.classList.contains('is-ready')); }, 900);
  if (way !== me) return;
  const goal = find(), at = visible(goal), globe = Boolean(at && goal.matches('.sg'));
  if (globe) goal.style.visibility = 'hidden';
  if (at) {
    const small = at.width > at.height * 1.05 ? { left: at.left + (at.width - at.height) / 2, top: at.top, width: at.height } : at;
    await me.move(me.node, [{ transform: big }, { transform: me.place(small) }], BACK_MS, { easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
  }
  if (globe) {
    goal.style.visibility = '';
    goal.classList.add('is-here');
    instruments.key('musicbox', SCALE[4]);
  } else await me.move(me.root, [{ opacity: 1 }, { opacity: 0 }], 220);
  me.end();
}
