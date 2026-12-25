// The answer to a touch that no part of a game takes (see js/logic/lost.js): the picture under the finger moves, and a paper ring
// shows the place. After some lost touches, the things that the child can use move, and Sỏi says the instruction again.
//
// A thing that takes a touch has data-pad (onTap and draggable set it) or is a button. A part of a game with its own code for
// touches has data-own: there the game knows if a touch did something, and it calls screen.miss(e) when not.

import { isTap, lose, newCount, pictureAt } from '../logic/lost.js';
import { sfx } from './sound.js';
import { el } from './ui.js';

const TAKES = '[data-pad], [data-own], .can-tap, button, a, input, select, label, [role="button"]';
/** The good next things, when the game shows them. */
const NEXT = '[data-next], .is-next, .is-hint, .is-road, .is-dot, .is-target';
/** With more things than this, a call to all of them does not help. */
const MOST = 12;

const now = () => performance.now();
const isSeen = (n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && n.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false; };
const speaks = () => document.documentElement.hasAttribute('data-speaking');

/** A small move of a picture: it feels the touch, but nothing more. The scale and rotate properties leave the transform alone. */
export function wobble(node) {
  node.animate([{ rotate: '0deg', scale: 1 }, { rotate: '-5deg', scale: 1.05 }, { rotate: '4deg', scale: 1.03 }, { rotate: '-2deg', scale: 1.01 }, { rotate: '0deg', scale: 1 }], { duration: 460, easing: 'ease-out' });
}

/** A thing calls the child: two soft jumps. A part of a drawing has its own origin, so its light changes and not its size. */
export function callTo(node, delay = 0) {
  const steps = node instanceof HTMLElement ? [{ scale: 1 }, { scale: 1.1 }, { scale: 1 }] : [{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }];
  node.animate(steps, { duration: 420, delay, iterations: 2, easing: 'ease-in-out' });
}

/** A paper ring and a soft sound at the place of the finger: the game feels the touch. */
export function ringAt(e) {
  const ring = el('span', { class: 'tap-ring', attrs: { 'aria-hidden': 'true' } });
  ring.style.left = `${e.clientX}px`;
  ring.style.top = `${e.clientY}px`;
  document.body.append(ring);
  setTimeout(() => ring.remove(), 500);
  sfx.tap();
  document.dispatchEvent(new CustomEvent('coine:ring'));
}

/** The things of the stage that the child can use now: the good next ones, if the game shows them. */
function usable(stage) {
  const next = [...stage.querySelectorAll(NEXT)].filter(isSeen);
  if (next.length) return next.slice(0, MOST);
  const all = [...stage.querySelectorAll('[data-pad]:not(.lang-badge):not([disabled])')].filter(isSeen);
  return all.length <= MOST ? all : [];
}

/**
 * Watch the touches in the stage of a game.
 * @param {HTMLElement} stage
 * @param {() => void} again Sỏi says the instruction again
 * @returns {(e: PointerEvent) => void} the answer to a lost touch, for a game with its own code for touches
 */
export function watchStage(stage, again) {
  let count = newCount(), press = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const thing = e.target.closest(TAKES), taken = thing && stage.contains(thing);
    press = taken ? null : { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (!taken) return;
    count = newCount();
    // Each thing feels the finger, also when the game waits and does not use the touch.
    const moves = thing instanceof HTMLElement && thing.dataset.own !== '';
    document.dispatchEvent(new CustomEvent('coine:press', { detail: { moves } }));
    if (!moves) return;
    const small = 1 - Math.min(0.08, 9 / Math.max(1, thing.offsetWidth));
    thing.animate([{ scale: 1 }, { scale: small }, { scale: 1 }], { duration: 220, easing: 'ease-out' });
  }, true);
  stage.addEventListener('pointercancel', () => { press = null; }, true);
  function miss(e) {
    const p = { x: e.clientX, y: e.clientY };
    ringAt(e);
    const pictures = [...stage.querySelectorAll('svg, img')].filter((n) => !n.parentElement.closest('svg') && isSeen(n));
    const i = pictureAt(pictures.map((n) => n.getBoundingClientRect()), p, { W: innerWidth, H: innerHeight });
    if (i >= 0) wobble(pictures[i]);
    // A touch on Sỏi is a question: "What do I do?"
    const soi = i >= 0 && pictures[i].classList.contains('soi');
    const r = lose(count, now());
    count = r.count;
    if (r.call || soi) usable(stage).forEach((n, k) => callTo(n, 120 + k * 60));
    if ((r.say || soi) && !speaks()) again();
    // The touch check counts these touches, and the touches on controls (tools/browser/touch.mjs).
    document.dispatchEvent(new CustomEvent('coine:lost'));
  }
  stage.addEventListener('pointerup', (e) => {
    const from = press;
    press = null;
    if (from && from.id === e.pointerId && isTap(from, { x: e.clientX, y: e.clientY })) miss(e);
  }, true);
  return miss;
}
