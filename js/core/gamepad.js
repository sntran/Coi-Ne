// Game controller (gamepad) support for all the games. See js/logic/pad.js for the buttons.
//
// The controller moves a large finger on the screen. The finger sends the same Pointer Events as a
// real finger: pointerdown, pointermove, pointerup, and a click. So taps, holds, and drags work in
// each game with no change in the game. Pointer capture works too: this file adds it for the finger.
// A real touch hides the finger. Any controller input shows it again.

import {
  TAP_BUTTONS, BACK_BUTTONS, SAY_BUTTONS, DIRECTIONS, anyDown, stickMove, strongerStick, repeatDue,
  pickTarget, nearestTarget,
} from '../logic/pad.js';
import { unlockSound } from './sound.js';
import { unlockSpeech } from './speech.js';

// The pointer id of the finger. Real pointers have other ids.
export const PAD_POINTER = 9917;
// The things that the D-pad can jump to: each control, and each thing with data-pad.
export const PAD_TARGETS = 'button:not(:disabled), a[href], [role="button"], [data-pad], input:not([type="hidden"]), select, summary';

const FINGER = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M20 6c3.3 0 6 2.7 6 6v17l2-.6c2.6-.8 5.3.5 6.3 3l.3.6 1.4-.4c2.6-.7 5.4.6 6.4 3.1l.2.5 1.2-.3c3-.7 6 1.2 6.6 4.2l2 10.4c1.5 7.6-3.5 15-11.2 16.3l-5.6 1c-6 1-12-1.8-15.2-7L10.5 45c-1.6-2.6-.9-6 1.6-7.6 2.3-1.5 5.3-1 7 .9l-5-.1V12c0-3.3 2.6-6 5.9-6Z"
    fill="#fffaf0" stroke="#2b2f48" stroke-width="3.5" stroke-linejoin="round"/>
  <circle cx="20" cy="9.5" r="4" fill="#f4b631"/>
</svg>`;

let finger = null;
let shown = false;
let x = 0;
let y = 0;
let pressed = false;
let downOn = null;
let capture = null;
let hoverEl = null;
let ring = null;
let glide = null;
let lookedAt = 0;
/** The last time that a person used the finger. After FINGER_REST milliseconds, a move game can take the button. */
let usedAt = 0;
const FINGER_REST = 3000;
/** True while a move game has the button. */
let taken = false;
// A new control can come under a finger that rests. The finger looks again after this time, in milliseconds.
const LOOK_EVERY = 200;
let looping = false;
let lastTime = 0;
let unlocked = false;
const was = { tap: false, back: false, say: false };
// The point of each control that the finger goes to: the middle, or a different point when a
// different thing covers the middle (for example, a part of a picture in a ring shape).
let aims = new WeakMap();
const dirs = new Map();

/** Start the controller support. It does nothing in a browser with no Gamepad API. */
export function initGamepad() {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
  addCapture();
  window.addEventListener('gamepadconnected', startLoop);
  // A real touch or a real mouse click hides the finger.
  window.addEventListener('pointerdown', (e) => { if (e.isTrusted) hide(); }, true);
  window.addEventListener('hashchange', () => { if (shown) requestAnimationFrame(() => updateHover()); });
  if (pads().length) startLoop();
}

function pads() {
  return [...(navigator.getGamepads?.() || [])].filter((p) => p && p.connected !== false);
}

// Pointer capture for the finger. A game asks for the capture with the pointer id of the event,
// and the browser does not know the id of the finger. So the finger keeps its own capture.
function addCapture() {
  const proto = Element.prototype;
  if (proto.setPointerCapture?.padReady) return;
  const set = proto.setPointerCapture;
  const release = proto.releasePointerCapture;
  const has = proto.hasPointerCapture;
  proto.setPointerCapture = function setCapture(id) {
    if (id === PAD_POINTER) { capture = this; return undefined; }
    return set?.call(this, id);
  };
  proto.setPointerCapture.padReady = true;
  proto.releasePointerCapture = function releaseCapture(id) {
    if (id === PAD_POINTER) { if (capture === this) capture = null; return undefined; }
    return release?.call(this, id);
  };
  proto.hasPointerCapture = function hasCapture(id) {
    if (id === PAD_POINTER) return capture === this;
    return has ? has.call(this, id) : false;
  };
}

function startLoop() {
  if (looping) return;
  looping = true;
  lastTime = performance.now();
  requestAnimationFrame(frame);
}

function frame(now) {
  const list = pads();
  if (!list.length) {
    looping = false;
    if (pressed) release();
    return;
  }
  const ms = Math.min(50, now - lastTime);
  lastTime = now;
  // All the controllers work together: a button is down when it is down on one of them.
  const buttons = [];
  let axes = [0, 0, 0, 0];
  let tilt = 0;
  for (const p of list) {
    p.buttons.forEach((b, i) => { buttons[i] = buttons[i] || b.pressed || b.value > 0.5; });
    const s = strongerStick(p.axes);
    if (Math.hypot(...s) > tilt) {
      tilt = Math.hypot(...s);
      axes = s;
    }
  }
  input(now, buttons, axes, ms);
  requestAnimationFrame(frame);
}

function input(now, buttons, [ax, ay], ms) {
  const tap = anyDown(buttons, TAP_BUTTONS);
  const back = anyDown(buttons, BACK_BUTTONS);
  const say = anyDown(buttons, SAY_BUTTONS);
  const move = stickMove(ax, ay, ms, Math.max(320, Math.min(innerWidth, innerHeight) * 1.1));
  // In a move game a child can hold the controller in one hand, and the other hand is in the air. Then the game takes the
  // button, but not when a person moves the finger of the controller now.
  if (tap && !was.tap && !pressed && (!shown || now - usedAt > FINGER_REST) && !window.dispatchEvent(new CustomEvent('padtap', { cancelable: true }))) {
    hide();
    taken = true;
  }
  if (taken) {
    was.tap = tap;
    taken = tap;
    return;
  }
  const active = tap || back || say || move.dx || move.dy || Object.keys(DIRECTIONS).some((i) => buttons[i]);
  if (active) usedAt = now;
  if (active && !shown) {
    show();
    // The first input only shows the finger, so that the child sees it before it does something.
    was.tap = tap;
    was.back = back;
    was.say = say;
    for (const i of Object.keys(DIRECTIONS)) if (buttons[i]) dirs.set(i, { since: now, last: now });
    return;
  }
  if (glide) stepGlide(now);
  if (shown && !pressed && now - lookedAt > LOOK_EVERY) {
    lookedAt = now;
    updateHover();
  }
  if (tap && !was.tap) press();
  if (!tap && was.tap) release();
  if (back && !was.back) goBack();
  if (say && !was.say) sayAgain();
  was.tap = tap;
  was.back = back;
  was.say = say;
  for (const [i, dir] of Object.entries(DIRECTIONS)) {
    if (!buttons[i]) { dirs.delete(i); continue; }
    const d = dirs.get(i) || { since: now, last: -1 };
    if (repeatDue(now, d.since, d.last)) {
      d.last = now;
      jump(dir);
    }
    dirs.set(i, d);
  }
  if (move.dx || move.dy) {
    glide = null;
    moveBy(move.dx, move.dy);
  }
}

// The finger -------------------------------------------------------------------------------------

function show() {
  if (!finger) {
    finger = document.createElement('div');
    finger.className = 'pad-finger';
    finger.setAttribute('aria-hidden', 'true');
    finger.innerHTML = FINGER;
  }
  if (!finger.isConnected) document.body.append(finger);
  shown = true;
  document.documentElement.classList.add('is-pad');
  // Start on the main control, or on the control nearest to the middle of the screen.
  const main = document.querySelector('.play-btn');
  const list = targets();
  let to = main && list.includes(main) ? main : null;
  if (!to) {
    const i = nearestTarget({ x: innerWidth / 2, y: innerHeight / 2 }, list.map(rectOf));
    to = list[i] || null;
  }
  if (to) {
    ({ x, y } = aimAt(to));
  } else {
    x = innerWidth / 2;
    y = innerHeight / 2;
  }
  place();
  updateHover();
}

function hide() {
  if (!shown) return;
  if (pressed) release();
  shown = false;
  glide = null;
  finger?.remove();
  ring?.classList.remove('pad-hover');
  ring = null;
  document.documentElement.classList.remove('is-pad');
}

function place() {
  if (finger) finger.style.transform = `translate(${x}px, ${y}px)`;
}

/** The element under the finger. The finger itself does not take pointer events. */
function elementAt() {
  return document.elementFromPoint(x, y);
}

function moveTo(nx, ny) {
  x = Math.min(innerWidth - 1, Math.max(0, nx));
  y = Math.min(innerHeight - 1, Math.max(0, ny));
  place();
  if (pressed) send('pointermove', capture || elementAt());
  updateHover();
}

function moveBy(dx, dy) {
  // At the side of the screen, the stick scrolls the page or the list under the finger.
  const nx = x + dx;
  const ny = y + dy;
  const over = { x: nx < 0 ? nx : nx > innerWidth - 1 ? nx - innerWidth + 1 : 0, y: ny < 0 ? ny : ny > innerHeight - 1 ? ny - innerHeight + 1 : 0 };
  if (over.x || over.y) scrollerAt(elementAt())?.scrollBy({ left: over.x * 2, top: over.y * 2, behavior: 'instant' });
  moveTo(nx, ny);
}

/** The finger goes to a place in a short time, so that a drag with the D-pad works too. */
function glideTo(nx, ny) {
  glide = { fx: x, fy: y, tx: nx, ty: ny, t0: performance.now(), ms: pressed ? 240 : 110 };
  stepGlide(glide.t0 + 16);
}

function stepGlide(now) {
  const g = glide;
  const k = Math.min(1, (now - g.t0) / g.ms);
  const e = 1 - (1 - k) ** 3;
  moveTo(g.fx + (g.tx - g.fx) * e, g.fy + (g.ty - g.fy) * e);
  if (k >= 1) glide = null;
}

// The ring shows the control under the finger.
function updateHover() {
  const hit = elementAt();
  if (hit !== hoverEl) {
    if (!pressed) enterLeave(hoverEl, hit);
    hoverEl = hit;
  }
  const target = shown ? hit?.closest?.(PAD_TARGETS) || null : null;
  if (target !== ring) {
    ring?.classList.remove('pad-hover');
    target?.classList.add('pad-hover');
    ring = target;
  }
}

// The controls -----------------------------------------------------------------------------------

function rectOf(node) {
  const r = node.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}

/** The boxes of the controls for pickTarget, with the control that each small control is on. */
export function targetRects(list) {
  const index = new Map(list.map((n, i) => [n, i]));
  return list.map((n) => {
    const host = n.parentElement?.closest(PAD_TARGETS);
    const at = aimAt(n);
    return { ...rectOf(n), on: host && index.has(host) ? index.get(host) : -1, ax: at.x, ay: at.y };
  });
}

/** The controls that the D-pad can jump to now. In a dialog, only the controls of the dialog. */
export function targets() {
  const layers = [...document.querySelectorAll('.overlay.is-open')];
  const root = layers[layers.length - 1] || document;
  const out = [];
  aims = new WeakMap();
  for (const node of root.querySelectorAll(PAD_TARGETS)) {
    if (node === finger || finger?.contains(node)) continue;
    const r = node.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    const style = getComputedStyle(node);
    if (style.visibility === 'hidden' || style.pointerEvents === 'none' || Number(style.opacity) === 0) continue;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    // A control under another thing cannot get a tap. A control out of the view can (after a scroll).
    if (cx >= 0 && cy >= 0 && cx < innerWidth && cy < innerHeight) {
      const at = openPoint(node, r);
      if (!at) continue;
      aims.set(node, at);
    } else if (!scrollerAt(node)) continue;
    out.push(node);
  }
  return out;
}

/** True when a tap at the point goes to the node. */
function hits(node, px, py) {
  const hit = document.elementFromPoint(px, py);
  return Boolean(hit && (node === hit || node.contains(hit)));
}

/** A point of the node that a tap gets to: the middle, or the open point nearest to the middle. */
function openPoint(node, r) {
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  if (hits(node, cx, cy)) return { x: cx, y: cy };
  const points = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const px = r.left + ((i + 0.5) / n) * r.width;
      const py = r.top + ((j + 0.5) / n) * r.height;
      if (px >= 0 && py >= 0 && px < innerWidth && py < innerHeight) points.push({ x: px, y: py });
    }
  }
  points.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
  return points.find((p) => hits(node, p.x, p.y)) || null;
}

/** The point of a control that the finger goes to. */
export function aimAt(node) {
  const r = node.getBoundingClientRect();
  return aims.get(node) || openPoint(node, r) || { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function scrollerAt(node) {
  for (let n = node; n && n !== document.documentElement; n = n.parentElement) {
    const s = getComputedStyle(n);
    if ((/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) || (/(auto|scroll)/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 1)) return n;
  }
  const doc = document.scrollingElement;
  return doc && (doc.scrollHeight > innerHeight + 1 || doc.scrollWidth > innerWidth + 1) ? doc : null;
}

function jump(dir) {
  if (glide) {
    moveTo(glide.tx, glide.ty);
    glide = null;
  }
  const look = () => {
    const list = targets();
    const under = elementAt()?.closest?.(PAD_TARGETS);
    return { list, i: pickTarget({ x, y }, dir, targetRects(list), list.indexOf(under)) };
  };
  let { list, i } = look();
  if (i < 0) {
    // Nothing more in this direction: scroll the list under the finger, and look again.
    const s = scrollerAt(elementAt());
    if (s) {
      const by = { up: [0, -0.6], down: [0, 0.6], left: [-0.6, 0], right: [0.6, 0] }[dir];
      s.scrollBy({ left: by[0] * innerWidth, top: by[1] * innerHeight, behavior: 'instant' });
      ({ list, i } = look());
    }
  }
  if (i < 0) {
    bump();
    return;
  }
  const node = list[i];
  const r = rectOf(node);
  if (r.x < 0 || r.y < 0 || r.x + r.w > innerWidth || r.y + r.h > innerHeight) {
    node.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    aims.delete(node);
  }
  const to = aimAt(node);
  glideTo(to.x, to.y);
}

function bump() {
  if (!finger) return;
  finger.classList.remove('is-bump');
  void finger.offsetWidth;
  finger.classList.add('is-bump');
}

// Pointer events ---------------------------------------------------------------------------------

function send(type, target, id = PAD_POINTER, at = { x, y }) {
  if (!target) return;
  const bubbles = type !== 'pointerenter' && type !== 'pointerleave';
  target.dispatchEvent(new PointerEvent(type, {
    bubbles,
    cancelable: true,
    composed: true,
    clientX: at.x,
    clientY: at.y,
    screenX: at.x,
    screenY: at.y,
    pointerId: id,
    pointerType: 'touch',
    isPrimary: true,
    width: 24,
    height: 24,
    pressure: type === 'pointerup' ? 0 : 0.5,
    button: type === 'pointermove' ? -1 : 0,
    buttons: type === 'pointerup' ? 0 : 1,
  }));
}

/** Pointer enter and leave events, when the finger goes from one element to another. */
function enterLeave(from, to) {
  const chain = (n) => {
    const out = [];
    for (let e = n; e; e = e.parentElement) out.push(e);
    return out;
  };
  const a = from?.isConnected ? chain(from) : [];
  const b = to ? chain(to) : [];
  if (from?.isConnected) send('pointerout', from);
  a.filter((e) => !b.includes(e)).forEach((e) => send('pointerleave', e));
  if (to) send('pointerover', to);
  b.filter((e) => !a.includes(e)).reverse().forEach((e) => send('pointerenter', e));
}

function press() {
  if (!unlocked) {
    // Some browsers play sound only after a touch. Try with the controller too.
    unlocked = true;
    unlockSound();
    unlockSpeech();
  }
  glide = null;
  const target = elementAt();
  if (!target) return;
  pressed = true;
  downOn = target;
  capture = null;
  finger?.classList.add('is-down');
  send('pointerdown', target);
}

function release() {
  if (!pressed) return;
  pressed = false;
  finger?.classList.remove('is-down');
  const held = capture;
  const under = elementAt();
  send('pointerup', held || under);
  // A click, as after a real tap: the finger went down and up on the same control.
  const same = under && downOn && (under === downOn || downOn.contains(under) || under.contains(downOn));
  if (same) under.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0 }));
  if (held) {
    capture = null;
    send('lostpointercapture', held);
  }
  downOn = null;
  updateHover();
}

/** A tap on a control at its middle, with no move of the finger (for the B and Y buttons). */
function quickTap(node) {
  const r = rectOf(node);
  const at = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  const id = PAD_POINTER + 1;
  send('pointerdown', node, id, at);
  send('pointerup', node, id, at);
  node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, clientX: at.x, clientY: at.y, button: 0 }));
}

function visible(selector) {
  return targets().find((n) => n.matches(selector)) || null;
}

function goBack() {
  // In a question, B is "No". Else it closes the settings, or goes to the home screen.
  const node = visible('.answer-no') || visible('.set-close') || visible('.home-btn');
  if (node) quickTap(node);
  else bump();
}

function sayAgain() {
  const node = visible('.speaker-btn');
  if (node) quickTap(node);
  else bump();
}
