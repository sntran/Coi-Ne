// The desk of a book page: the things that the child can take, the places for them, and the help. The rules of each problem are in
// js/logic/devices.js, and the pictures are on the pop-up stage (js/core/popup.js).
//
// Touch: drag a thing to its place. A tap also puts it there. With more than one place, a tap takes the thing, and the next tap on
//        a place puts it. A tap on a place with an empty hand takes the last thing back.
//        No tap is without an answer. A tap beside the places goes to the nearest place when the child holds a thing. If not, the
//        things of the tray jump, and after some such taps Sỏi helps.
//        Places that are near each other (near, in js/logic/devices-older.js) share the page: a tap goes to the nearest one.
// Controller: the same taps.
// Camera: hold a hand on a thing to take it, and on a place to put it. For the magic, the two hands come together or go apart.
//
// The help comes in steps (helpLevel in js/logic/books.js). The first try always belongs to the child.

import { el, onTap, wait } from './ui.js';
import { sfx, instruments, SCALE } from './sound.js';
import { t } from './i18n.js';
import { draggable } from './drag.js';
import { bookFile, pictureSize } from './popup.js';
import { DEVICES } from '../logic/devices.js';
import { HELP_MS, HELP_MISSES, helpLevel, noteKey } from '../logic/books.js';

/** The times to hold a hand in front of the camera, in seconds. */
const HOLD = { take: 0.8, put: 0.45, tap: 1.0 };
/** How long a moment shows that does not stay: a piece that is too long, or the ninth tusk. */
const FLASH_MS = 1300;
/** A drop is good also when it is not far from the place. */
const NEAR_PX = 44;
/** After this number of taps that do nothing, Sỏi helps. */
const LOST_TAPS = 3;

/**
 * @param {object} o
 * @param {[string, string, object]} o.device the device, the skin, and the options of the page
 * @param {number} o.step the step of the game, 1 to 3
 * @param {object} o.pop the pop-up stage
 * @param {HTMLElement} o.root the book: the layer for the places and the hand
 * @param {HTMLElement} o.tray the place for the things
 * @param {HTMLElement} o.area the free part of the screen for the page
 * @param {() => void} o.changed the list of the pictures changed
 * @param {(notes: object[]) => Promise} o.say show and speak texts: [{ key, params }]
 * @param {(result: {asked: number, misses: number, note: object}) => void} o.solved
 * @param {() => boolean} o.byHand the child plays in front of the camera
 */
export function bookDesk({ device, step, pop, root, tray, area, changed, say, solved, byHand }) {
  const [name, skin, opts] = device, D = DEVICES[name], task = D.task(step, Math.random, { skin, ...opts });
  const spotLayer = el('div', { class: 'bk-spots' }), ghost = el('div', { class: 'bk-ghost', attrs: { 'aria-hidden': 'true' } });
  root.append(spotLayer, ghost);
  root.dataset.device = name;
  let state = D.start(task), flash = null, busy = false, over = false, taken = null, carry = null;
  let lastAt = performance.now(), asked = 0, misses = 0, lost = 0, dropAt = null;
  const things = new Map(), spots = new Map();
  const key = (note) => noteKey(device, note);
  /** The problem with its numbers, or null. Sỏi says it after the story, and the speaker button says it again. */
  const ask = () => { const q = over || D.done(task, state) ? null : D.ask?.(task, state); return q ? { key: key(q.key), params: q.params } : null; };
  /** The sign for a division is not the same in each language. */
  const sign = (q) => (typeof q.text === 'string' && q.text.includes('÷') ? { ...q, text: q.text.replaceAll('÷', t('bookLabel.divide')) } : q);
  /** The idea in other words. In front of the camera, the magic needs the two hands. */
  const tip = () => key(byHand() && name === 'magic' ? 'tip.body' : 'tip');

  // ---- The pictures ----

  /** The place where a new picture starts: the hand of the child, or the thing in the tray. */
  function startOf(id) {
    if (dropAt) return dropAt;
    const node = things.get(id)?.node;
    if (!node) return undefined;
    const a = node.getBoundingClientRect(), b = root.getBoundingClientRect();
    return [a.left - b.left + a.width / 2, a.top - b.top + a.height * 0.7];
  }
  const look = () => D.look(task, flash || state).map((q) => ({ ...sign(q), id: `d-${q.id}`, from: q.from && startOf(q.from) }));

  function draw() {
    changed();
    drawTray();
    drawSpots();
    dropAt = null;
  }

  // ---- The tray ----

  /** The pictures of a thing. A thing that is three tusks shows three tusks. */
  function pictures(q, u) {
    const [w, h] = pictureSize(q.pic), side = h >= w * 0.8;
    return el('span', { class: `bk-pics ${side ? '' : 'is-column'}` }, Array.from({ length: q.count || 1 }, () => el('img', { attrs: { src: bookFile(q.pic), alt: '', draggable: 'false' }, style: { width: `${w * u}px`, height: `${h * u}px` } })));
  }
  function sizeOf(q) {
    const [w, h] = pictureSize(q.pic), n = q.count || 1, side = h >= w * 0.8;
    return side ? [w * n, h] : [w, h * n * 0.8];
  }
  /** The things have the same scale, so that the child sees which one is longer. In a chain, each thing fills its button. */
  function scales(list) {
    const sizes = list.map(sizeOf), wide = innerWidth > innerHeight, room = wide ? 98 : (tray.clientWidth || innerWidth) - 16, high = wide ? 78 : 80;
    if (name === 'chain') return sizes.map(([w, h]) => Math.min(74 / w, 66 / h));
    // The elephant and a basket of stones cannot have the same scale here. A thing with own fills its button alone.
    if (list.some((q) => q.own)) { const rest = scales(list.filter((q) => !q.own)); return list.map((q, i) => (q.own ? Math.min(84 / sizes[i][0], 72 / sizes[i][1]) : rest.shift())); }
    let u = Math.min(name === 'join' ? 60 : 78, high / Math.max(...sizes.map((q) => q[1])), (wide ? 98 : 190) / Math.max(...sizes.map((q) => q[0])));
    if (!wide) while (u > 12 && sizes.reduce((sum, [w]) => sum + Math.max(80, w * u + 18) + 8, 0) > room && sizes.some(([w]) => w * u + 18 > 80)) u *= 0.95;
    return sizes.map(() => u);
  }
  function drawTray() {
    const list = D.tray(task, state), sign = list.map((q) => q.pic + (q.count || '')).join();
    if (tray.dataset.sign !== sign || !things.size) {
      tray.dataset.sign = sign;
      things.clear();
      const u = scales(list);
      tray.replaceChildren(...list.map((q, i) => {
        const dots = el('span', { class: 'bk-dots' });
        const node = el('button', { class: 'bk-thing', dataset: { thing: q.id }, attrs: { type: 'button', 'aria-label': t(`bookLabel.${q.pic}`) } }, [pictures(q, u[i]), q.num != null && el('b', { class: 'bk-num', text: String(q.num) }), dots]);
        things.set(q.id, { node, dots, q, u: u[i] });
        grab(node, q.id);
        return node;
      }));
    }
    for (const q of list) {
      const it = things.get(q.id);
      it.q = q;
      it.node.disabled = q.left < 1 || over;
      it.node.classList.toggle('is-taken', taken === q.id);
      it.dots.replaceChildren(...(q.dots && q.left <= 9 ? Array.from({ length: q.left }, () => el('i')) : []));
    }
    tray.classList.toggle('is-off', over);
  }

  // ---- The places ----

  const placesFor = () => D.spots(task, state).filter((s) => s.only !== 'tap');
  function rectOf([x, y, w, h], near = false) {
    const u = pop.unit(), at = pop.toStage(x, y), W = Math.max(84, w * u), H = Math.max(84, h * u);
    if (near) { const mid = pop.toStage(x, y + h / 2); return { x: mid.x - W / 2, y: mid.y - H / 2, w: W, h: H }; }
    return { x: at.x - W / 2, y: at.y - H, w: W, h: H };
  }
  /** The part of the screen for the page: all of it above the text, and beside the tray. */
  function pageRect() {
    const a = area.getBoundingClientRect(), b = root.getBoundingClientRect();
    return { x: 0, y: 0, w: a.right - b.left, h: a.bottom - b.top };
  }
  /** On a wide spot, the thing goes at once when the finger comes down. So it also goes when the child tries to pull it. */
  function touchAll(node, id) {
    node.classList.add('is-wide');
    node.dataset.pad = '';
    node.addEventListener('pointerdown', (e) => { if (!(e.button > 0)) tapSpot(id, nearestItem(inRoot(e.clientX, e.clientY))); });
    node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapSpot(id); } });
  }
  const itemAt = (q) => pop.toStage(q.x || 0, q.y || 0, q.z || 0);
  function nearestItem(p) {
    const away = (q) => { const at = itemAt(q); return Math.hypot(at.x - p.x, at.y - p.y); };
    return D.look(task, state).filter((q) => q.touch).sort((a, b) => away(a) - away(b))[0]?.id;
  }
  /** Of the places that share the page, the one whose middle is the nearest to a point. */
  function nearestSpot(p) {
    const away = ({ rect: r }) => Math.hypot(r.x + r.w / 2 - p.x, r.y + r.h / 2 - p.y);
    return [...spots.values()].filter((it) => it.s.near).sort((a, b) => away(a) - away(b))[0]?.s.id ?? null;
  }
  function drawSpots() {
    const end = over || D.done(task, state), list = end ? [] : D.spots(task, state), good = end ? null : D.next(task, state);
    for (const s of list) {
      let it = spots.get(s.id);
      if (!it) {
        const node = el('button', { class: 'bk-spot', dataset: { spot: s.id }, attrs: { type: 'button', 'aria-label': t('bookLabel.spot') } });
        if (s.wide) touchAll(node, s.id);
        else onTap(node, (e) => tapSpot(s.near && e.clientX != null ? nearestSpot(inRoot(e.clientX, e.clientY)) : s.id));
        spotLayer.append(node);
        spots.set(s.id, it = { node });
      }
      it.s = s;
      it.rect = rectOf(s.box, s.near);
      it.node.classList.toggle('is-near', Boolean(s.near));
      const r = s.wide ? pageRect() : it.rect;
      Object.assign(it.node.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
      const live = s.only === 'tap' || s.tap || taken !== null;
      it.node.classList.toggle('is-open', taken !== null && s.only !== 'tap');
      it.node.classList.toggle('is-tap', s.only === 'tap');
      it.node.classList.toggle('is-live', live);
      it.node.toggleAttribute('data-pad', live);
      it.node.tabIndex = live ? 0 : -1;
      it.node.toggleAttribute('data-next', good?.tap === s.id || good?.spot === s.id);
    }
    for (const [id, it] of spots) if (!list.some((s) => s.id === id)) { it.node.remove(); spots.delete(id); }
    for (const [id, it] of things) it.node.toggleAttribute('data-next', good?.thing === id);
  }

  // ---- The moves ----

  function tapSpot(id, item) {
    if (busy || over) return;
    if (taken !== null) { const thing = taken; taken = null; put(thing, id); return; }
    const r = D.tap(task, state, id, item);
    if (r) after(r, id);
  }
  function put(thing, spot) {
    if (busy || over) return;
    after(D.put(task, state, thing, spot), spot);
  }

  // A touch while the page shows a result makes it go faster: the child does not wait, and each touch has an answer.
  let quick = false, wake = null;
  /** Wait, or stop sooner when the child touches. A result stays for some time (least), so that the child sees it. */
  async function show(ms, least = 0) {
    const from = performance.now();
    if (!quick) await Promise.race([wait(ms), new Promise((ok) => { wake = ok; })]);
    wake = null;
    if (quick) await wait(Math.max(0, Math.min(ms, least) - (performance.now() - from)));
  }
  function hurry() { quick = true; wake?.(); }

  async function after(r, spot) {
    busy = true;
    root.classList.add('is-busy');
    quick = false;
    lost = 0;
    awake();
    const { note } = r, old = state;
    if (note?.miss) { misses++; sfx.pebble(); } else if (name === 'magic' || name === 'lift') instruments.trung?.(SCALE[Math.min(SCALE.length - 1, note?.params?.n ? Math.round((state.n ?? 0) * (name === 'magic' ? 10 / (task.times || 10) : 1)) : 0)]);
    else if (note?.key === 'back') sfx.flip();
    else sfx.snap();
    const done = D.done(task, r.state);
    // Some moves show their way: jump after jump, or hour after hour. Then the words come.
    for (const now of r.steps || []) {
      flash = now;
      draw();
      if (now !== r.steps[0]) sfx.tap();
      await show(r.ms, 70);
      if (over) return;
    }
    const words = note && [note, note.then].filter(Boolean).map((q) => ({ key: key(q.key), params: q.params }));
    if (words && !done) say(words);
    if (r.flash) {
      flash = r.flash;
      draw();
      quick = false;
      await show(FLASH_MS, 650);
      if (over) return;
    }
    flash = null;
    state = r.state;
    draw();
    if (note?.miss) pop.act(`d-${{ jar: 'jar-front' }[name] || spot}`, 'shake');
    busy = false;
    root.classList.remove('is-busy');
    if (done) {
      over = true;
      taken = null;
      drawTray();
      drawSpots();
      hideGhost();
      solved({ asked, misses, note: { key: key(note.key), params: note.params } });
    } else if (note?.miss && old && misses % HELP_MISSES === 0) help();
  }

  // ---- Touch ----

  const inRoot = (x, y) => { const b = root.getBoundingClientRect(); return { x: x - b.left, y: y - b.top }; };
  /** The place under a point. When there is one place only, all the page is good. */
  function spotAt(p, far = NEAR_PX) {
    const list = placesFor().map((s) => ({ id: s.id, r: rectOf(s.box, s.near) }));
    const away = ({ r }) => Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h));
    const best = list.sort((a, b) => away(a) - away(b))[0];
    if (!best) return null;
    if (list.length === 1 && far > 0) { const b = tray.getBoundingClientRect(), q = root.getBoundingClientRect(); return innerWidth > innerHeight ? (p.x < b.left - q.left ? best.id : null) : (p.y < b.top - q.top ? best.id : null); }
    return away(best) <= far ? best.id : null;
  }
  function lift(id) {
    const it = things.get(id);
    carry?.remove();
    carry = el('div', { class: 'bk-carry' }, [pictures(it.q, name === 'chain' ? it.u : pop.unit())]);
    root.append(carry);
    for (const s of spots.values()) s.node.classList.toggle('is-open', s.s.only !== 'tap');
  }
  function drop() {
    carry?.remove();
    carry = null;
    drawSpots();
  }
  const move = (p) => { if (carry) carry.style.transform = `translate(${p.x}px, ${p.y}px)`; };
  function grab(node, id) {
    draggable(node, {
      enabled: () => !busy && !over && !node.disabled,
      onTap: () => {
        awake();
        const list = placesFor();
        if (list.length === 1) { taken = null; put(id, list[0].id); return; }
        taken = taken === id ? null : id;
        sfx.tap();
        drawTray();
        drawSpots();
      },
      onStart: (x, y) => { taken = null; awake(); sfx.tap(); lift(id); move(inRoot(x, y)); node.classList.add('is-out'); },
      onMove: (x, y) => { awake(); move(inRoot(x, y)); },
      onEnd: (x, y, e, cancelled) => {
        node.classList.remove('is-out');
        drop();
        const p = inRoot(x, y), spot = cancelled ? null : spotAt(p);
        if (!spot) return;
        dropAt = [p.x, p.y];
        put(id, spot);
      },
    });
  }

  // A tap on the page that no place and no figure takes. The desk gives the answer (see js/core/lost.js for the other games).
  root.dataset.own = '';
  const ears = new AbortController();
  let down = null;
  root.addEventListener('pointerdown', (e) => { down = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (busy) hurry(); }, { capture: true, signal: ears.signal });
  root.addEventListener('pointerup', (e) => {
    const s = down;
    down = null;
    if (!s || s.id !== e.pointerId || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 30) return;
    if (busy || over || root.classList.contains('is-turning') || e.target.closest('button, .bk-row, .bk-tray')) return;
    if (taken !== null) {
      e.stopPropagation();
      const p = inRoot(e.clientX, e.clientY), thing = taken;
      taken = null;
      put(thing, spotAt(p, Infinity));
    } else if (e.target.closest('.can-tap')) return;
    else { const p = inRoot(e.clientX, e.clientY), page = pageRect(), id = p.x < page.w && p.y < page.h ? nearestSpot(p) : null; if (id) tapSpot(id); else nudge(); }
  }, { capture: true, signal: ears.signal });
  function nudge() {
    sfx.tap();
    hopTray();
    // The story goes on when a child taps while Sỏi reads.
    if (document.documentElement.hasAttribute('data-speaking')) return;
    if (++lost >= LOST_TAPS) { lost = 0; help(); }
  }
  /** The things of the tray jump one after the other: these are the things to take. With no tray, the places shine. */
  function hopTray() {
    const list = things.size ? [...things.values()].filter((it) => !it.node.disabled) : [...spots.values()];
    list.forEach((it, i) => {
      it.node.classList.remove('is-hint');
      void it.node.offsetWidth;
      it.node.style.setProperty('--wait', `${i * 0.14}s`);
      it.node.classList.add('is-hint');
    });
  }

  // ---- The camera: what a hand can choose now. js/core/book.js moves the hand. ----

  let held = null;
  function targets() {
    if (busy || over) return [];
    const box = (node) => { const a = node.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };
    if (held !== null) return placesFor().map((s) => ({ key: `put ${s.id}`, rect: rectOf(s.box), need: HOLD.put, node: spots.get(s.id)?.node, go: (p) => { const thing = held; held = null; drop(); dropAt = [p.x, p.y]; put(thing, s.id); } }));
    const list = [...things].filter(([, it]) => !it.node.disabled).map(([id, it]) => ({ key: `take ${id}`, rect: box(it.node), need: HOLD.take, node: it.node, go: () => { held = id; sfx.tap(); awake(); lift(id); } }));
    // For the magic, the two hands do it (clap). A hand that rests must not do it too.
    if (name !== 'magic') for (const it of [...spots.values()].reverse()) if (it.s.tap) list.push({ key: `tap ${it.s.id}`, rect: it.rect, need: HOLD.tap, node: it.node, go: () => tapSpot(it.s.id), on: it.s.near ? (p) => nearestSpot(p) === it.s.id : null });
    return list;
  }
  /** The hand is away: the thing goes back to the tray. */
  function letGo() { if (held !== null) { held = null; drop(); } }

  // ---- Help ----

  const awake = () => { lastAt = performance.now(); hideGhost(); };
  let ghostRun = null;
  function hideGhost() { ghostRun?.cancel(); ghostRun = null; ghost.replaceChildren(); }
  function showNext() {
    const good = D.next(task, state), mid = (r) => [r.x + r.w / 2, r.y + r.h / 2], hand = () => el('img', { class: 'bk-ghost-hand', attrs: { src: bookFile('palm'), alt: '' } });
    const spot = spots.get(good.tap || good.spot);
    if (!spot) return;
    const item = good.item && D.look(task, state).find((q) => q.id === good.item), on = item && itemAt(item);
    const to = on ? [on.x, on.y] : mid(spot.rect), at = ([x, y], more = '') => `translate(${x}px, ${y}px) ${more}`;
    if (good.tap) {
      ghost.replaceChildren(hand());
      ghostRun = ghost.animate([{ transform: at(to, 'scale(1.15)'), opacity: 0 }, { transform: at(to, 'scale(1.15)'), opacity: 1, offset: 0.25 }, { transform: at(to, 'scale(0.86)'), opacity: 1, offset: 0.5 }, { transform: at(to, 'scale(1.15)'), opacity: 1, offset: 0.75 }, { transform: at(to, 'scale(1.15)'), opacity: 0 }], { duration: 1500, iterations: 3 });
    } else {
      const it = things.get(good.thing), from = startOf(good.thing);
      ghost.replaceChildren(pictures(it.q, name === 'chain' ? it.u : Math.max(it.u, pop.unit() * 0.8)), hand());
      ghostRun = ghost.animate([{ transform: at(from), opacity: 0 }, { transform: at(from), opacity: 1, offset: 0.2 }, { transform: at(to), opacity: 1, offset: 0.8 }, { transform: at(to), opacity: 0 }], { duration: 2100, iterations: 3, easing: 'ease-in-out' });
    }
    ghostRun.onfinish = hideGhost;
  }
  async function help() {
    if (over) return;
    asked++;
    lastAt = performance.now();
    if (D.how === true || helpLevel(asked) > 1) showNext();
    await say([{ key: tip() }, ask()].filter(Boolean));
    lastAt = performance.now();
  }
  /** After the story: the child sees at once what to touch. This is not the help, and it does not show the answer. */
  function invite() {
    if (busy || over) return;
    awake();
    if (D.how === true) { showNext(); say([{ key: tip() }]); return; }
    hopTray();
    const words = [D.how && { key: tip() }, ask()].filter(Boolean);
    if (words.length) say(words);
  }
  const clock = setInterval(() => {
    // Sỏi does not help while a text plays, or while the child holds a thing.
    if (busy || over || carry || document.documentElement.hasAttribute('data-speaking')) { lastAt = Math.max(lastAt, performance.now() - HELP_MS / 2); return; }
    if (performance.now() - lastAt > (D.how === true ? HELP_MS / 2 : HELP_MS)) help();
  }, 500);

  return {
    look,
    draw,
    targets,
    letGo,
    holds: () => held !== null,
    carryTo: move,
    /** The two hands of the child, for the magic: 1 together, -1 apart, 0 when this page has no magic. */
    way: () => (name === 'magic' && !over && !busy ? task.way : 0),
    tip,
    clap: () => tapSpot('hands'),
    awake,
    invite,
    ask,
    done: () => over,
    /** The pictures that this page needs. */
    pics: () => [...D.look(task, state).map((q) => q.pic), ...D.tray(task, state).map((q) => q.pic), 'palm'].filter(Boolean),
    stop() {
      root.classList.remove('is-busy');
      over = true;
      clearInterval(clock);
      ears.abort();
      delete root.dataset.own;
      hideGhost();
      carry?.remove();
      spotLayer.remove();
      ghost.remove();
      tray.replaceChildren();
      delete tray.dataset.sign;
      delete root.dataset.device;
    },
  };
}
