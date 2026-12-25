// The reader of a book in the library (Thư viện). Sỏi reads each page aloud, and the page stands up from the paper as a small world.
// On some pages the story stops at a problem. The child solves it with the hands (js/core/book-desk.js), and then the story goes on.
//
// All the books use this file. A game of a book is one line: export const mount = readBook('tretram');

import { t } from './i18n.js';
import { speakAll, stopSpeech } from './speech.js';
import { sfx } from './sound.js';
import { el, answer, iconButton, getBackScreen, wait } from './ui.js';
import { icons } from './icons.js';
import { gameStep, getShelf, saveShelf } from './state.js';
import { bodyStage } from './bodystage.js';
import { popupStage, loadPictures } from './popup.js';
import { bookDesk } from './book-desk.js';
import { BOOKS, clapStep, goodRound, linesOf, nameOf, placeIn, readTo, timesRead } from '../logic/books.js';
import { pointers, pointHand, followHand, holdOn } from '../logic/snow.js';

/** The time to hold a hand on an arrow in front of the camera, in seconds. */
const HOLD_NAV = 1.1;
/** With no voice, a sentence stays for this time. */
const readMs = (text) => 700 + text.length * 32;
const RING = '<svg class="bk-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17.5" pathLength="100"/></svg>';

/** A number in a text is a word. */
const inWords = ({ key, params = {} }) => ({ key, params: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === 'number' ? { key: `num.${v}` } : v])) });

let saidIntro = false;

export const readBook = (id) => (screen) => {
  const pages = BOOKS[id];
  const pop = popupStage({ onTap: tapFigure });
  const area = el('div', { class: 'bk-area' }), tray = el('div', { class: 'bk-tray' });
  const line = el('p', { class: 'bk-line', attrs: { 'aria-live': 'polite' } });
  const back = iconButton('left', 'bookLabel.back', () => go(at - 1), 'bk-arrow bk-back'), next = iconButton('right', 'bookLabel.next', () => go(at + 1), 'bk-arrow bk-next');
  const dots = el('div', { class: 'bk-pages', attrs: { 'aria-hidden': 'true' } }, pages.map((p) => el('i', { class: p.device ? 'is-problem' : '' })));
  const row = el('div', { class: 'bk-row' }, [back, line, dots, next]);
  const cursor = el('div', { class: 'bk-cursor', html: RING }, [el('img', { attrs: { src: 'pictures/world/book-palm.webp', alt: '' } })]);
  const root = el('div', { class: 'bk', dataset: { book: id } }, [el('div', { class: 'bk-room' }), pop.root, area, tray, row, cursor]);
  screen.root.classList.add('is-book');
  screen.stage.replaceChildren(root);

  let alive = true, at = placeIn(getShelf(), id), visit = 0, desk = null, things = [], talking = null;
  /** The pages after this one stay closed until the child solves the problem. A child who read the book can open all pages. */
  const open = new Set(pages.map((p, i) => i).filter((i) => i < at));
  const free = () => timesRead(getShelf(), id) > 0;
  const isOpen = (i) => !pages[i].device || open.has(i) || free();

  // ---- The page ----

  /** The list of the people and the things for the stage. */
  function build(list, z, name) {
    return list.map((q, i) => { const [pic, x, a, b] = q, more = z === null ? b : a; return { id: more?.id || `${name}${i}`, pic, x, z: z === null ? a : z, ...more, name: nameOf([pic, x, 0, more]) }; }).map((q) => ({ ...q, tap: Boolean(q.name) }));
  }
  const pageThings = (page) => [...build(page.back, -2.15, 'back'), ...build(page.things, null, 'who')].map((q) => (q.id.startsWith('who') ? { ...q, id: q.pic } : q));
  const drawAll = (o) => pop.show([...things, ...(desk ? desk.look() : [])].map((q) => ({ ...q, talk: q.id === talking })), o);

  function fit() {
    const a = area.getBoundingClientRect(), b = root.getBoundingClientRect();
    if (a.width < 40 || a.height < 40) return;
    pop.layout({ x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height });
    root.style.setProperty('--u', `${pop.unit()}px`);
    root.style.setProperty('--mx', `${pop.middle().x}px`);
    root.style.setProperty('--my', `${pop.middle().y}px`);
    desk?.draw();
  }

  async function openPage(n, way = 0) {
    const my = ++visit, page = pages[n];
    at = n;
    saveShelf(readTo(getShelf(), id, n));
    stopSpeech();
    desk?.stop();
    desk = null;
    talking = null;
    root.dataset.page = String(n + 1);
    root.classList.add('is-turning');
    line.textContent = '';
    next.classList.remove('is-calling');
    things = pageThings(page);
    if (page.device) desk = bookDesk({ device: page.device, step: gameStep(id), pop, root, tray, area, changed: () => drawAll(), say: tell, solved: (r) => solved(n, r), byHand: () => mode === 'camera' });
    const pics = new Set([...things.map((q) => q.pic), ...(page.end || []).map((q) => q[0]), ...(desk ? desk.pics() : []), 'open', `ground-${page.ground}`]);
    if (way) { sfx.flip(); await pop.turnPage(way); } else pop.show([]);
    await loadPictures(pics);
    if (!alive || my !== visit) return;
    pop.ground(page.ground);
    // The tray changes the free part of the screen. The stage gets its size before the page stands up.
    if (desk) { const all = things; things = []; desk.draw(); things = all; pop.show([]); }
    fitQuiet();
    drawAll({ fold: true });
    desk?.draw();
    root.classList.remove('is-turning');
    drawRow();
    read(n, my);
    const soon = pages[n + 1];
    if (soon) loadPictures(new Set([...soon.back, ...soon.things].map((q) => q[0])));
  }
  function fitQuiet() { const all = things, d = desk; things = []; desk = null; fit(); things = all; desk = d; pop.show([]); }

  function drawRow() {
    back.classList.toggle('is-off', at === 0);
    const locked = !isOpen(at) && !desk?.done();
    next.classList.toggle('is-off', locked);
    const end = at === pages.length - 1;
    next.innerHTML = icons[end ? 'check' : 'right'];
    next.classList.toggle('is-end', end);
    [...dots.children].forEach((dot, i) => { dot.classList.toggle('is-here', i === at); dot.classList.toggle('is-past', i < at); });
    next.setAttribute('aria-label', t(end ? 'bookLabel.close' : 'bookLabel.next'));
  }

  function go(n) {
    if (n < 0 || root.classList.contains('is-turning')) return;
    if (n > at && !isOpen(at) && !desk?.done()) return;
    if (n >= pages.length) { close(); return; }
    openPage(n, n > at ? 1 : -1);
  }

  /** The end of the book: Sỏi puts it back on the shelf. */
  async function close() {
    visit++;
    saveShelf(readTo(getShelf(), id, pages.length));
    root.classList.add('is-turning');
    sfx.happy();
    show(t('book.end'));
    await speakAll(['book.end']);
    if (alive) location.hash = getBackScreen();
  }

  // ---- The voice and the text ----

  function show(text) {
    // A sentence can start with a number word: "ba nhân bốn bằng mười hai".
    line.textContent = text.charAt(0).toUpperCase() + text.slice(1);
    line.classList.toggle('is-long', text.length > 70);
  }
  function talk(pic) {
    talking = pic || null;
    pop.talk(talking);
  }

  async function read(n, my) {
    const page = pages[n], keys = linesOf(id, n);
    screen.setInstruction(keys);
    const first = [];
    if (n === 0 && !free()) first.push(`game.${id}.name`);
    if (!saidIntro) first.push('book.intro');
    else if (n === placeIn(getShelf(), id) && n > 0 && my === 1) first.push('book.more');
    saidIntro = true;
    for (const [i, key] of [...first, ...keys].entries()) {
      const text = t(key);
      show(text);
      const who = page.on?.[i - first.length], had = things.find((q) => q.pic === who);
      talk(i >= first.length && had ? had.id : null);
      const [ok] = await Promise.all([speakAll([key]), wait(readMs(text) * 0.6)]);
      if (!alive || my !== visit) return;
      talk(null);
      if (!ok || desk?.done()) return;
    }
    if (!page.device || isOpen(n)) next.classList.add('is-calling');
    // After the story, the speaker button says the problem with its numbers.
    screen.setInstruction(() => { const q = desk?.ask(); return q ? [inWords({ key: desk.tip() }), inWords(q)] : keys; });
    desk?.invite();
  }

  /** What the world shows, in words. */
  async function tell(notes) {
    const list = notes.map(inWords);
    talk(null);
    show(list.map((q) => t(q.key, q.params)).join(' '));
    return speakAll(list);
  }

  function tapFigure(q) {
    const it = things.find((k) => k.id === q.id);
    // A fast child still taps when the problem is solved. The words of the end stay.
    if (!it?.name || root.classList.contains('is-solved')) return;
    pop.act(q.id, 'hop');
    sfx.pop();
    if (desk && !desk.done()) desk.awake();
    show(t(it.name));
    speakAll([it.name]);
  }

  // ---- The problem is solved ----

  async function solved(n, { asked, misses, note }) {
    const my = visit, page = pages[n];
    open.add(n);
    if (page.end) {
      for (const q of build(page.end, null, 'end')) {
        const old = things.findIndex((k) => k.id === q.id || k.id === q.pic);
        const item = { ...q, id: old >= 0 ? things[old].id : q.pic };
        things = old >= 0 ? things.map((k, i) => (i === old ? item : k)) : [...things, item];
      }
      drawAll();
    }
    root.classList.add('is-solved');
    const item = inWords(note);
    show(t(item.key, item.params));
    await answer(id, true, area, [item], goodRound(asked, misses));
    if (!alive || my !== visit) return;
    root.classList.remove('is-solved');
    drawRow();
    next.classList.add('is-calling');
  }

  // ---- The camera ----

  let mode = 'touch', stage = null, hand = { side: null, at: null, hold: null }, clap = false;
  const camera = iconButton('camera', 'bookLabel.camera', () => (stage ? leaveCamera() : useCamera()), 'bk-camera');
  screen.tools.append(camera);

  function useCamera() {
    stopSpeech();
    stage = bodyStage(screen);
    stage.layer.append(root);
    const mine = stage;
    stage.ready.then((how) => {
      if (!alive || stage !== mine) return;
      if (how === 'touch') { leaveCamera(); return; }
      mode = how;
      root.classList.add('is-camera');
      screen.root.classList.add('is-hand');
      camera.classList.add('is-on');
      fit();
      desk?.awake();
      tell([{ key: desk?.way() ? desk.tip() : 'book.hand' }]);
    });
    stage.onFrame(frame);
  }
  function leaveCamera() {
    const old = stage;
    stage = null;
    mode = 'touch';
    hand = { side: null, at: null, hold: null };
    desk?.letGo();
    old?.stop();
    screen.root.classList.remove('is-body', 'is-hand');
    root.classList.remove('is-camera');
    camera.classList.remove('is-on');
    screen.stage.replaceChildren(root);
    fit();
  }

  function frame(f) {
    if (!alive || mode !== 'camera') return;
    const p = f.paused ? null : f.players.find((q) => q.present);
    const list = p ? pointers(p.ahead) : [], side = pointHand(hand.side, list), h = list.find((q) => q.side === side);
    cursor.classList.toggle('is-on', Boolean(h));
    if (!h) { hand = { side: null, at: null, hold: null }; desk?.letGo(); }
    else {
      const W = root.clientWidth, H = root.clientHeight, m = 12;
      const q = followHand(hand.side === side && hand.at ? { x: hand.at.x / W, y: hand.at.y / W } : null, { x: (m + h.u * (W - 2 * m)) / W, y: (m + h.v * (H - 2 * m)) / W }, f.dt);
      const pos = { x: q.x * W, y: q.y * W };
      const arrows = desk?.holds() ? [] : [back, next].filter((b) => !b.classList.contains('is-off')).map((b) => { const a = b.getBoundingClientRect(), c = root.getBoundingClientRect(); return { key: b.className, rect: { x: a.left - c.left, y: a.top - c.top, w: a.width, h: a.height }, need: HOLD_NAV, node: b, go: () => go(at + (b === next ? 1 : -1)) }; });
      const hit = [...arrows, ...(desk?.targets() || [])].find(({ rect: r, on }) => pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h && (!on || on(pos)));
      const hold = holdOn(hand.hold, hit?.key || null, f.dt, hit?.need || Infinity);
      hand = { side, at: pos, hold };
      cursor.style.transform = `translate(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px)`;
      cursor.style.setProperty('--p', String(hit && !hold.done ? Math.round((hold.held / hit.need) * 100) : 0));
      cursor.classList.toggle('is-full', Boolean(desk?.holds()));
      desk?.carryTo(pos);
      if (hold.chosen) hit.go(pos);
    }
    // The magic: the two hands come together, or they go apart.
    const way = desk?.way() || 0, [a, b] = p?.hands || [];
    if (way) {
      const gap = a?.seen && b?.seen ? Math.hypot(a.x - b.x, a.y - b.y) / (p.size || 1) : null, r = clapStep(clap, gap, way);
      clap = r.ready;
      if (r.hit) desk.clap();
    }
  }

  // ---- Start ----

  const watch = new ResizeObserver(() => { if (alive && !root.classList.contains('is-turning')) fit(); });
  watch.observe(area);
  openPage(at);
  return () => {
    alive = false;
    visit++;
    watch.disconnect();
    desk?.stop();
    stage?.stop();
    stopSpeech();
  };
};
