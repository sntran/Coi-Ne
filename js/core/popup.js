// The pop-up stage of the books (Thư viện). It shows a list of things on an open book, and each thing stands up from the paper.
//
// The caller gives the full list each time: show([{ id, pic, x, y, z, ... }]). A thing with a known id moves to its new place, a new
// thing comes in, and a thing that is not in the list goes away. So the rules (js/logic/devices.js) tell only what is there now.
//
// A thing:
//   id, pic        the picture is pictures/world/book-<pic>.webp. Its size and its foot point are in data/world.json (book).
//   kind, w, h     in place of pic: a simple thing that CSS draws (css/book.css), for example water. Its size is w x h.
//   x, y, z        the place of the foot, in units of the book: to the right, up, and to the child
//   s, sx          the size, and the width alone
//   turn, flip     degrees, and true for a mirror picture
//   alpha, ghost   how clear it is. ghost: only a dark shape, for a place that is still empty
//   order          the order of things with the same z
//   text, tone     for the kinds with a text, for example number, sum, and rule
//   from           a point [x, y] on the stage, in pixels: a new thing starts there
//   tap            true when a tap on it does something
//   talk           true while this one speaks
//   call           a number: the thing moves a little to call the child, each one a moment after the one before

import { el } from './ui.js';
import { worldData, worldFile } from './scene.js';
import { BOOK_UP } from '../logic/devices.js';

const SIN = Math.sin(BOOK_UP), COS = Math.cos(BOOK_UP);
/** The part of the page that must be visible: its width, how far it goes up from the middle of the paper, and how far down. */
const VIEW = { w: 9.9, up: 6.2, down: 1.5 };
const FOLD_MS = 300;
export const bookFile = (pic) => worldFile(`book-${pic}`);
/** The size of a picture in units of the book: [width, height, foot x, foot y]. The foot is a part of the picture, 0 to 1. */
export const pictureSize = (pic) => worldData().book[pic] || [1, 1, 0.5, 1];

/** Load the pictures before the page opens. */
const ready = new Map();
export function loadPictures(pics) {
  return Promise.all([...pics].map((pic) => {
    if (!ready.has(pic)) {
      const img = new Image();
      img.src = bookFile(pic);
      ready.set(pic, img.decode().catch(() => {}));
    }
    return ready.get(pic);
  }));
}

export function popupStage({ onTap = () => {} } = {}) {
  const base = el('div', { class: 'pu-base' }), leaf = el('div', { class: 'pu-leaf' });
  const root = el('div', { class: 'pu', attrs: { 'aria-hidden': 'true' } }, [base, leaf]);
  const nodes = new Map();
  let U = 40, mid = { x: 200, y: 300 }, last = [], paper = [];

  /** A place in the book as a point on the stage, in pixels. */
  const toStage = (x, y, z = 0) => ({ x: mid.x + x * U, y: mid.y - (y * COS - z * SIN) * U });

  function picture(node, pic) {
    if (node.pic === pic) return;
    node.pic = pic;
    node.body.src = bookFile(pic);
  }

  function make(q) {
    const body = q.pic ? el('img', { class: 'pu-pic', attrs: { alt: '', draggable: 'false' } }) : el('div', { class: `pu-pic pu-${q.kind}` });
    const turn = el('div', { class: 'pu-turn' }, [body]), fold = el('div', { class: 'pu-fold' }, [turn]);
    const box = el('div', { class: 'pu-item', dataset: { id: q.id } }, [fold]);
    const node = { box, fold, turn, body, pic: '' };
    body.addEventListener('pointerup', () => { if (node.tap) onTap(node.item, body); });
    root.append(box);
    nodes.set(q.id, node);
    return node;
  }

  /** The size of the body of a thing, and where its foot is. */
  function shape(node, q) {
    const s = node.body.style;
    if (q.pic) {
      const [w, h, ax, ay] = pictureSize(q.pic);
      s.width = `${w * U}px`; s.height = `${h * U}px`; s.left = `${-ax * w * U}px`; s.top = `${-ay * h * U}px`;
      return;
    }
    const w = q.w * U, up = q.h * COS * U, flat = q.w * SIN * U;
    const put = (left, top, width, height) => { s.left = `${left}px`; s.top = `${top}px`; s.width = `${width}px`; s.height = `${height}px`; };
    if (q.kind === 'water') { put(-w / 2, -up - flat / 2, w, up + flat); s.setProperty('--flat', `${flat}px`); }
    else if (q.kind === 'goal') put(-w / 2, -flat / 2, w, flat);
    // The top of the flood goes over the full page, from z -2.3 to 2.3. The z of these two things is only for the order.
    else if (q.kind === 'flood-back') put(-w / 2, -up - (2.3 + q.z) * SIN * U, w, 2.3 * SIN * U);
    else if (q.kind === 'flood') put(-w / 2, -up - q.z * SIN * U, w, up + 2.3 * SIN * U);
    // A string and the middle of a circle: the point is the middle of the thing, and not its foot.
    else if (q.kind === 'string') put(-w / 2, -(q.h * U) / 2, w, q.h * U);
    else put(-w / 2, -up, w, up);
    s.fontSize = `${Math.min(q.h * 0.74, (q.w * 1.45) / (q.text?.length || 1)) * U}px`;
    s.setProperty('--u', `${U}px`);
  }

  function place(node, q) {
    const at = toStage(q.x || 0, q.y || 0, q.z || 0), s = q.s ?? 1;
    node.box.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
    node.box.style.zIndex = String(Math.round(((q.z || 0) + 5) * 1000) + (q.order || 0));
    node.turn.style.transform = `rotate(${q.turn || 0}deg) scale(${((q.flip ? -1 : 1) * s * (q.sx ?? 1)).toFixed(3)}, ${s.toFixed(3)})`;
    node.box.style.opacity = String(q.alpha ?? 1);
    node.body.classList.toggle('is-ghost', Boolean(q.ghost));
    node.body.classList.toggle('is-talking', Boolean(q.talk));
    node.body.classList.toggle('is-calling', q.call != null);
    if (q.call != null) node.body.style.setProperty('--call', `${q.call * 0.16}s`);
    node.tap = Boolean(q.tap);
    node.body.classList.toggle('can-tap', node.tap);
    if (q.text != null && node.text !== q.text) {
      const had = node.text != null;
      node.text = q.text;
      node.body.textContent = q.text;
      if (had) { node.body.classList.remove('is-new'); void node.body.offsetWidth; node.body.classList.add('is-new'); }
    }
    if (q.tone != null) node.body.dataset.tone = q.tone;
    node.item = q;
  }

  /** Show this list. fold: the new things stand up from the paper, as in a pop-up book. */
  function show(list, { fold = false } = {}) {
    last = list;
    const seen = new Set();
    for (const q of list) {
      seen.add(q.id);
      let node = nodes.get(q.id);
      const fresh = !node;
      node ||= make(q);
      if (q.pic) picture(node, q.pic);
      if (fresh) node.box.classList.add('is-still');
      shape(node, q);
      if (fresh && q.from) {
        // The thing comes from the hand of the child.
        place(node, q);
        const end = node.box.style.transform;
        node.box.style.transform = `translate(${q.from[0]}px, ${q.from[1]}px)`;
        void node.box.offsetWidth;
        node.box.classList.remove('is-still');
        node.box.style.transform = end;
      } else {
        place(node, q);
        if (fresh) {
          if (fold) { node.fold.style.setProperty('--wait', `${Math.round(((q.z || 0) + 2.4) * 95)}ms`); node.fold.classList.add('is-up'); }
          else node.box.classList.add('is-coming');
          requestAnimationFrame(() => node.box.classList.remove('is-still'));
        }
      }
    }
    for (const [id, node] of nodes) if (!seen.has(id)) remove(id, node);
  }

  function remove(id, node) {
    nodes.delete(id);
    node.box.classList.add('is-going');
    setTimeout(() => node.box.remove(), 320);
  }

  /** The ground of the page, and the book under it. */
  function ground(kind) {
    paper = ['open', `ground-${kind}`];
    base.replaceChildren(...paper.map((pic) => el('img', { class: `pu-paper pu-paper-${pic}`, attrs: { src: bookFile(pic), alt: '', draggable: 'false' } })));
    lay();
  }
  function lay() {
    [...base.children].forEach((img, i) => {
      const [w, h, ax, ay] = pictureSize(paper[i]), at = toStage(0, 0, 0);
      Object.assign(img.style, { width: `${w * U}px`, height: `${h * U}px`, left: `${at.x - ax * w * U}px`, top: `${at.y - ay * h * U}px` });
    });
    const at = toStage(0, 0, -2.6);
    Object.assign(leaf.style, { left: `${at.x}px`, top: `${at.y}px`, width: `${6 * U}px`, height: `${5.2 * SIN * U}px` });
  }

  /** All the things lie down on the paper, and one sheet of paper turns. way: 1 goes on, -1 goes back. */
  async function turnPage(way) {
    for (const [id, node] of [...nodes]) { nodes.delete(id); node.fold.classList.remove('is-up'); node.box.classList.add('is-down'); setTimeout(() => node.box.remove(), FOLD_MS); }
    await new Promise((r) => setTimeout(r, FOLD_MS - 40));
    leaf.className = 'pu-leaf';
    void leaf.offsetWidth;
    leaf.classList.add(way > 0 ? 'is-next' : 'is-back');
    await new Promise((r) => setTimeout(r, 260));
  }

  return {
    root,
    show,
    ground,
    turnPage,
    toStage,
    unit: () => U,
    middle: () => mid,
    /** The free part of the screen for the page: { x, y, w, h } in pixels. */
    layout({ x, y, w, h }) {
      U = Math.max(16, Math.min(w / VIEW.w, h / (VIEW.up + VIEW.down)));
      mid = { x: x + w / 2, y: y + (h - (VIEW.up + VIEW.down) * U) * 0.6 + VIEW.up * U };
      root.classList.add('is-still');
      lay();
      show(last.map((q) => ({ ...q, from: undefined })));
      requestAnimationFrame(() => root.classList.remove('is-still'));
    },
    /** Move one thing for a moment: 'hop', 'shake', or 'glow'. */
    act(id, name) {
      const node = nodes.get(id);
      if (!node) return null;
      node.body.classList.remove('is-hop', 'is-shake', 'is-glow');
      void node.body.offsetWidth;
      node.body.classList.add(`is-${name}`);
      return node.body;
    },
    talk(id) { for (const [k, node] of nodes) node.body.classList.toggle('is-talking', k === id); },
    body: (id) => nodes.get(id)?.body || null,
  };
}
