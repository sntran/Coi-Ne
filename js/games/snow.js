// Move game: Đảo tuyết (Snow island). The island of the child in a snow globe. It stays from day to day.
//
// In front of the camera, an open hand moves a pointer. A friend under the pointer wakes and dances. The child holds the
// hand on a thing at the top to take it, and holds the hand on the snow to put it down. With the snowballs, one hand
// aims, and the other hand goes up quickly to throw. The thing that the ball hits moves, and it gives the hit to its
// neighbors. With no camera, the child taps and drags. The rules are in js/logic/snow.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments, SCALE } from '../core/sound.js';
import { el, answer, burst, onTap, iconButton, setBackScreen, getBackScreen } from '../core/ui.js';
import { draggable } from '../core/drag.js';
import { bodyStage } from '../core/bodystage.js';
import { gamePicture } from '../core/game-icons.js';
import { getSnow, saveSnow } from '../core/state.js';
import { snowFx } from '../core/snow-fx.js';
import { PLAYER_COLORS } from '../logic/body.js';
import {
  THINGS, FIXED, BLOCKS, CELL_H, HOLD, snowFile, pictureBox, toScreen, centerOf, thingAt, dropAt, topAt, listThings, owned, canPut,
  put, take, turn, turnFor, freeNear, chain, friendsIn, openGift, askQuest, newDay, dayOf, isLine, pointers, pointHand,
  followHand, throwStep, holdOn,
} from '../logic/snow.js';

const HERE = '#/play/snow';
// A thing that wakes moves for this time. The next thing in a chain starts after STEP_MS.
const AWAKE_MS = 950;
const STEP_MS = 190;
// A hand that the camera loses for a moment stays on the screen for this time.
const LOST_MS = 350;
// Sỏi says what to do again when the child does nothing for this time, but not more than HELPS times.
const HELP_MS = 16000;
const HELPS = 2;
const NAME_MS = 1600;

const HAND = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 34V15a4 4 0 0 1 8 0v13-18a4 4 0 0 1 8 0v18-15a4 4 0 0 1 8 0v24c0 12-6 20-16 20-7 0-11-3-15-10l-7-12a4.2 4.2 0 0 1 7-4.5z" class="sn-palm" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M30 28v5M38 28v5" class="sn-line" stroke-width="2.6" stroke-linecap="round"/></svg>`;
const AIM = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke-linecap="round"><g class="sn-aim-back" stroke-width="9"><circle cx="32" cy="32" r="19"/><path d="M32 5v13M32 46v13M5 32h13M46 32h13"/></g><g class="sn-aim" stroke-width="5"><circle cx="32" cy="32" r="19"/><path d="M32 5v13M32 46v13M5 32h13M46 32h13"/></g></g><circle cx="32" cy="32" r="4" class="sn-aim-dot"/></svg>';
const RING = '<svg class="sn-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17.5" pathLength="100"/></svg>';
const BALL = `<img src="${snowFile('ball')}" alt="" draggable="false">`;
const arrow = (turnBy) => `<svg viewBox="0 0 64 64" aria-hidden="true" style="transform:rotate(${turnBy}deg)"><path d="M24 14l18 18-18 18" class="sn-line" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const VIEWS = { left: [-1, 0, 180], right: [1, 0, 0], up: [0, -1, -90], down: [0, 1, 90] };

let saidIntro = false;
let saidMore = false;
/** The screen before the island. The Home button goes there, also after a wish of Sỏi. */
let before = '#/';

const thing = (id) => `snow.thing.${id}`;
const picture = (file, box) => {
  const img = el('img', { attrs: { src: file, alt: '', draggable: 'false' } });
  if (box) for (const [k, v] of Object.entries(box)) img.style[k] = `calc(var(--t) * ${v.toFixed(4)})`;
  return img;
};

export function mount(screen) {
  if (getBackScreen() === HERE) setBackScreen(before);
  const stage = bodyStage(screen);
  let snow = askQuest(newDay(getSnow(), dayOf(new Date())));
  saveSnow(snow);

  const world = el('div', { class: 'sn-world' }, [picture(snowFile('ground'), pictureBox('ground'))]);
  const spot = el('div', { class: 'sn-drop is-hidden' });
  const canvas = el('canvas', { class: 'sn-fx', attrs: { 'aria-hidden': 'true' } });
  const cards = el('div', { class: 'sn-cards' });
  const next = iconButton(arrow(0), 'snow.next', () => turnPage(), 'sn-next');
  const library = el('div', { class: 'sn-library', attrs: { 'aria-label': t('snow.library') } }, [cards, next]);
  const modeButton = iconButton(BALL, 'snow.throw', () => setTool(tool === 'hand' ? 'throw' : 'hand'), 'sn-mode');
  const arrows = Object.entries(VIEWS).map(([id, [x, y, by]]) => {
    const b = iconButton(arrow(by), `snow.view.${id}`, () => look(x * 1.6, y * 1.6), `sn-arrow is-${id}`);
    b.dataset.view = id;
    return b;
  });
  const top = el('div', { class: 'sn-top' }, [library, modeButton]);
  const over = el('div', { class: 'sn-hands', attrs: { 'aria-hidden': 'true' } });
  const scene = el('div', { class: 'sn-scene' }, [world, canvas, ...arrows, top, over]);
  world.append(spot);
  stage.layer.append(scene);
  const fx = snowFx(canvas);

  let alive = true;
  let mode = 'setup';
  let tool = 'hand';
  let size = null;
  let view = { x: 0, y: -0.2 };
  let aim = { ...view };
  let talking = 0;
  let namedAt = 0;
  let lastAt = 0;
  let helps = 0;
  let opening = false;
  let rects = null;
  let rectsAt = 0;
  const kids = new Map();
  const carries = new Set();
  const nodes = new Map();

  // ---- Words ----

  async function say(items) {
    talking++;
    await speakAll(items);
    talking--;
  }
  const byHand = () => mode === 'camera';
  function howTo() {
    if (tool === 'throw') return [byHand() ? 'snow.throwHand' : 'snow.throwTouch'];
    if (snow.waiting) return ['snow.gift', byHand() ? 'snow.giftHand' : 'snow.giftTouch'];
    return [byHand() ? 'snow.wakeHand' : 'snow.wakeTouch', byHand() ? 'snow.takeHand' : 'snow.takeTouch'];
  }
  const wish = () => (snow.quest ? ['snow.quest', `game.${snow.quest}.name`] : []);
  const instruct = () => screen.setInstruction([...howTo(), ...(tool === 'hand' ? wish() : [])]);
  /** Say the name of a thing, but not when Sỏi speaks and not too often. */
  function name(id) {
    const now = performance.now();
    if (talking || now - namedAt < NAME_MS) return;
    namedAt = now;
    speak(`snow.thing.${id}`);
  }
  const busy = () => { lastAt = performance.now(); };

  // ---- The island ----

  /** Save the island. A thing in a hand is still on the island for the save, so nothing gets lost. */
  function keep() {
    let out = snow;
    for (const c of carries) if (c.from) out = backTo(out, c);
    saveSnow(out);
  }
  const backTo = (island, { id, look: way, from }) => {
    const at = canPut(island, from.x, from.y) ? from : freeNear(island, from.x, from.y);
    return at ? put(island, id, at.x, at.y, way) : island;
  };
  function change(nextSnow) {
    snow = nextSnow;
    keep();
    draw();
  }

  function thingNode({ id, turn: way }) {
    const node = el('div', { class: `sn-thing is-${THINGS[id]?.kind || 'fixed'}`, dataset: { id }, attrs: { role: 'button', tabindex: '0', 'aria-label': t(`snow.thing.${id}`) } }, [
      picture(snowFile(id, way), pictureBox(id)),
      BLOCKS.includes(id) ? null : picture(snowFile(id, way, 'b'), pictureBox(id)),
      el('span', { class: 'sn-touch', dataset: { pad: '' } }),
    ]);
    if (!BLOCKS.includes(id)) node.children[1].className = 'sn-b';
    const { tall } = THINGS[id] || FIXED[id];
    node.style.setProperty('--tall', String(tall));
    return node;
  }

  function draw() {
    const list = [...Object.keys(FIXED).map((id) => ({ id, x: FIXED[id].x, y: FIXED[id].y, h: 0 })).filter((f) => f.id !== 'gift' || snow.waiting), ...listThings(snow)];
    const now = new Set();
    for (const it of list) {
      const key = `${it.x},${it.y},${it.h}`, look = `${it.id}-${it.turn || ''}`;
      now.add(key);
      let node = nodes.get(key);
      if (node?.dataset.look !== look) {
        node?.remove();
        node = thingNode(it);
        node.dataset.look = look;
        node.dataset.at = key;
        const p = toScreen(it.x, it.y, it.h);
        node.style.setProperty('--x', p.x.toFixed(4));
        node.style.setProperty('--y', p.y.toFixed(4));
        node.style.zIndex = String((it.x + it.y) * 10 + it.h + 1);
        nodes.set(key, node);
        world.append(node);
      }
    }
    // Only the thing on the top of a stack takes a touch.
    for (const [key, node] of nodes) {
      if (!now.has(key)) { node.remove(); nodes.delete(key); continue; }
      const [x, y, h] = key.split(',').map(Number);
      node.classList.toggle('is-under', now.has(`${x},${y},${h + 1}`));
    }
    drawWish();
  }
  const nodeOf = (it) => nodes.get(`${it.x},${it.y},${it.h}`);

  /** Over Sỏi: the picture of the game that brings the next present. */
  let wishNode = null;
  function drawWish() {
    if (wishNode?.dataset.game === (snow.quest || '')) return;
    wishNode?.remove();
    wishNode = null;
    if (!snow.quest) return;
    const p = toScreen(FIXED.soi.x, FIXED.soi.y);
    wishNode = el('button', { class: 'sn-wish', dataset: { game: snow.quest }, attrs: { type: 'button', 'aria-label': t(`game.${snow.quest}.name`) } }, [
      el('img', { attrs: { src: gamePicture(snow.quest), alt: '' } }), el('img', { class: 'sn-wish-gift', attrs: { src: snowFile('gift'), alt: '' } }),
    ]);
    wishNode.style.setProperty('--x', p.x.toFixed(4));
    wishNode.style.setProperty('--y', p.y.toFixed(4));
    onTap(wishNode, goPlay);
    wishNode.addEventListener('pointerdown', (e) => e.stopPropagation());
    world.append(wishNode);
  }
  function goPlay() {
    if (!snow.quest) return;
    sfx.happy();
    before = getBackScreen();
    setBackScreen(HERE);
    location.hash = `#/play/${snow.quest}`;
  }

  /** A thing wakes: it moves for a moment, and it makes its sound. */
  function wake(it, step = 0) {
    const node = nodeOf(it);
    if (!node) return;
    node.classList.remove('is-awake');
    void node.offsetWidth;
    node.classList.add('is-awake');
    clearTimeout(node.timer);
    node.timer = setTimeout(() => node.classList.remove('is-awake'), AWAKE_MS);
    const kind = THINGS[it.id]?.kind || (it.id === 'soi' ? 'friend' : 'deco');
    const note = SCALE[(2 + step) % SCALE.length];
    if (it.id === 'snow') sfx.pebble();
    else if (it.id === 'bell') instruments.key('musicbox', SCALE[9]);
    else if (kind === 'friend') instruments.key('musicbox', note);
    else instruments.trung(note, 0.8);
    if (size && it.id !== 'snow') { const c = toStage(centerOf(it)); fx.sparkle(c.x, c.y, 5, size.T * 0.22, it.id === 'ice' ? 'white' : 'gold'); }
  }

  function throwAt(p, from) {
    if (!size) return;
    busy();
    sfx.up();
    scene.dataset.thrown = String(Number(scene.dataset.thrown || 0) + 1);
    // The ball goes to the middle of a thing that is near.
    const at = toIsland(p), hit = thingAt(snow, at.x, at.y), end = hit ? toStage(centerOf(hit)) : p;
    fx.throwBall(from || { x: size.x0 + (size.W - size.x0) / 2, y: size.H + 30 }, end, size.T * 0.17, () => land(hit, end));
  }
  function land(hit, p) {
    if (!alive) return;
    fx.splat(p.x, p.y, size.T * 0.2);
    instruments.kit('tomLow', 0.35);
    instruments.kit('hihat', 0.5);
    const list = hit ? chain(snow, hit.x, hit.y) : [];
    scene.dataset.chain = String(list.length);
    for (const it of list) setTimeout(() => { if (alive) wake(it, it.step); }, it.step * STEP_MS);
    if (!list.length) return;
    const friends = friendsIn(list), end = list.at(-1).step * STEP_MS + 700;
    setTimeout(() => {
      if (!alive || talking) return;
      if (friends >= 3) {
        const last = nodeOf(list.at(-1));
        if (last && friends >= 5) burst(last);
        if (friends <= 20) say([{ key: 'snow.chain', params: { n: friends } }]);
      } else if (!saidMore && friends) {
        saidMore = true;
        say(['snow.more']);
      }
    }, end);
  }

  async function open() {
    if (opening || !snow.waiting) return;
    opening = true;
    busy();
    const node = nodeOf({ ...FIXED.gift, h: 0 }), r = openGift(snow);
    node?.classList.add('is-open');
    sfx.star();
    const show = el('div', { class: 'sn-got' }, [picture(snowFile(r.id, 'x', 'b'))]);
    scene.append(show);
    snow = askQuest(r.snow);
    keep();
    talking++;
    await answer('snow', true, node, ['snow.got', thing(r.id)]);
    talking--;
    if (!alive) return;
    show.remove();
    opening = false;
    draw();
    drawCards(r.id);
    node?.classList.remove('is-open');
    instruct();
    // In front of the camera, the new thing goes into the hand of the child that is there.
    const kid = byHand() && [...kids.values()].find((k) => k.at && !k.carry);
    if (kid && tool === 'hand') kid.carry = carry(r.id);
    say(kid ? ['snow.putHand'] : howTo().slice(-1));
  }

  // ---- To take a thing and to put it down ----

  /** A thing in a hand or under a finger. from: its cell on the island, or null for a new thing. */
  function carry(id, way = 'x', from = null) {
    const ghost = el('div', { class: 'sn-ghost' }, [picture(snowFile(id, way), pictureBox(id))]);
    scene.append(ghost);
    const c = { id, look: way, from, to: null };
    carries.add(c);
    scene.classList.add('is-carrying');
    const end = () => {
      ghost.remove();
      carries.delete(c);
      scene.classList.toggle('is-carrying', carries.size > 0);
      if (!carries.size) spot.classList.add('is-hidden');
    };
    c.move = (p) => {
      const at = toIsland(p);
      c.to = dropAt(snow, at.x, at.y);
      ghost.style.transform = `translate(${p.x}px, ${p.y}px)`;
      spot.classList.toggle('is-hidden', !c.to);
      if (c.to) {
        const s = toScreen(c.to.x, c.to.y, c.to.h);
        spot.style.setProperty('--x', s.x.toFixed(4));
        spot.style.setProperty('--y', s.y.toFixed(4));
        spot.style.zIndex = String((c.to.x + c.to.y) * 10 + c.to.h);
      }
    };
    c.drop = () => {
      const { to } = c;
      end();
      if (!to || !canPut(snow, to.x, to.y)) { c.back(); return false; }
      // A thing that goes back to its own cell turns.
      const same = from && from.x === to.x && from.y === to.y;
      let out = put(snow, id, to.x, to.y, same ? way : turnFor(snow, to.x, to.y));
      if (same) out = turn(out, to.x, to.y);
      change(out);
      placed(to, id);
      return true;
    };
    /** Put it back where it was. A new thing goes back to the library. */
    c.back = () => {
      end();
      change(from ? backTo(snow, c) : snow);
      sfx.down();
    };
    c.away = () => {
      end();
      change(snow);
      sfx.down();
    };
    return c;
  }
  function placed(at, id) {
    busy();
    sfx.snap();
    const node = nodeOf(topAt(snow, at.x, at.y));
    node?.classList.add('is-new');
    setTimeout(() => node?.classList.remove('is-new'), 500);
    const p = toStage(toScreen(at.x, at.y, at.h || 0));
    fx.splat(p.x, p.y, size.T * 0.09);
    name(id);
  }
  function pick(it) {
    const r = take(snow, it.x, it.y);
    if (!r.thing) return null;
    snow = r.snow;
    const c = carry(it.id, it.turn || 'x', { x: it.x, y: it.y });
    draw();
    busy();
    sfx.pebble();
    return c;
  }
  /** A tap on a card: the thing goes to the free cell in the middle of the view. */
  function quickPut(id) {
    const m = toIsland(size.center), cell = freeNear(snow, Math.round(m.y / CELL_H + m.x + 4), Math.round(m.y / CELL_H - m.x + 4));
    if (!cell) { say(['snow.full']); return; }
    change(put(snow, id, cell.x, cell.y));
    placed({ ...cell, h: topAt(snow, cell.x, cell.y).h }, id);
  }

  // ---- The library ----

  function card(id, fresh) {
    const node = el('button', { class: `sn-card ${fresh ? 'is-fresh' : ''}`, dataset: { thing: id }, attrs: { type: 'button', 'aria-label': t(`snow.thing.${id}`) } }, [picture(snowFile(id))]);
    let c = null;
    draggable(node, {
      onTap: () => quickPut(id),
      onStart: () => { sfx.pebble(); c = carry(id); },
      onMove: (x, y) => c.move(inStage(x, y)),
      onEnd: (x, y, e, cancelled) => {
        if (cancelled || overLibrary(x, y)) c.away();
        else { c.move(inStage(x, y)); c.drop(); }
        c = null;
      },
    });
    node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); quickPut(id); } });
    return node;
  }
  function drawCards(fresh = null) {
    cards.replaceChildren(...owned(snow).map((id) => card(id, id === fresh)));
    cards.scrollLeft = 0;
    rects = null;
  }
  /** The next cards. After the last cards, the first ones come again. */
  function turnPage() {
    sfx.flip();
    const card = (cards.firstChild?.offsetWidth || 86) + 6, step = Math.max(card, Math.floor((cards.clientWidth + 6) / card) * card);
    const end = cards.scrollLeft + cards.clientWidth >= cards.scrollWidth - 8;
    cards.scrollTo({ left: end ? 0 : cards.scrollLeft + step, behavior: 'smooth' });
  }
  /** With the button for more cards, only complete cards show. A finger scrolls, and a part of a card shows that there is more. */
  function fitCards() {
    cards.style.maxWidth = '';
    if (!next.offsetWidth) return;
    const card = (cards.firstChild?.offsetWidth || 86) + 6;
    cards.style.maxWidth = `${Math.max(1, Math.floor((cards.clientWidth + 6) / card)) * card - 6}px`;
  }
  const overLibrary = (x, y) => { const r = library.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };

  function setTool(to) {
    if (tool === to) return;
    tool = to;
    busy();
    sfx.flip();
    for (const k of kids.values()) { k.carry?.back(); k.carry = null; k.throwing = null; k.hold = null; }
    scene.dataset.tool = tool;
    modeButton.innerHTML = tool === 'hand' ? BALL : HAND;
    modeButton.setAttribute('aria-label', t(tool === 'hand' ? 'snow.throw' : 'snow.build'));
    instruct();
    say(howTo());
  }

  // ---- The place of the island on the screen ----

  let measuredAt = 0;
  function measure(f, now) {
    // The page measures the screen when it changes, and two times each second. That is less work than in each frame.
    if (size?.W === f.W && size.H === f.H && now - measuredAt < 500) return;
    measuredAt = now;
    const box = top.getBoundingClientRect(), s = scene.getBoundingClientRect();
    const x0 = f.safe.x0, y0 = Math.max(f.safe.y0, box.bottom - s.top);
    const T = Math.min(210, Math.max(96, Math.min((f.W - x0) / 7.4, (f.H - y0) / 4.7)));
    const was = size;
    size = { W: f.W, H: f.H, T, x0, y0: f.safe.y0, center: { x: (x0 + f.W) / 2, y: (y0 + f.H) / 2 + T * 0.15 } };
    size.far = { x: Math.max(0, 5.2 - (f.W - x0) / 2 / T), up: Math.max(0, 3.5 - (size.center.y - y0) / T), down: Math.max(0, 3.2 - (f.H - size.center.y) / T) };
    if (!was || was.W !== f.W || was.H !== f.H) fitCards();
    if (!was || was.T !== T) { scene.style.setProperty('--t', `${T}px`); rects = null; }
    if (!was || was.W !== f.W || was.H !== f.H) { look(0, 0); fx.size(f.W, f.H); }
  }
  const toStage = (q) => ({ x: size.center.x + (q.x - view.x) * size.T, y: size.center.y + (q.y - view.y) * size.T });
  const toIsland = (p) => ({ x: (p.x - size.center.x) / size.T + view.x, y: (p.y - size.center.y) / size.T + view.y });
  const inStage = (x, y) => { const s = scene.getBoundingClientRect(); return { x: x - s.left, y: y - s.top }; };
  /** Move the view, in widths of a cell. */
  function look(dx, dy) {
    aim = { x: Math.min(size.far.x, Math.max(-size.far.x, aim.x + dx)), y: Math.min(size.far.down, Math.max(-size.far.up, aim.y + dy)) };
    for (const b of arrows) {
      const [x, y] = VIEWS[b.dataset.view], left = x ? size.far.x - aim.x * x : y > 0 ? size.far.down - aim.y : size.far.up + aim.y;
      b.classList.toggle('is-hidden', left < 0.05);
    }
  }

  // ---- Touch, and the finger of a game controller ----

  let press = null;
  scene.addEventListener('pointerdown', (e) => {
    if (press || e.button > 0 || !size || mode === 'setup' || e.target.closest('.sn-top, .sn-arrow, .sn-wish')) return;
    e.preventDefault();
    const p = inStage(e.clientX, e.clientY), at = toIsland(p);
    press = { id: e.pointerId, p, last: p, it: tool === 'hand' ? thingAt(snow, at.x, at.y) : null, moved: false, carry: null };
    scene.setPointerCapture?.(e.pointerId);
  });
  scene.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    const p = inStage(e.clientX, e.clientY);
    if (!press.moved && Math.hypot(p.x - press.p.x, p.y - press.p.y) > 12) {
      press.moved = true;
      if (press.it && THINGS[press.it.id]) press.carry = pick(press.it);
    }
    if (!press.moved) return;
    if (press.carry) {
      press.carry.move(p);
      library.classList.toggle('is-over', overLibrary(e.clientX, e.clientY));
    } else {
      look((press.last.x - p.x) / size.T, (press.last.y - p.y) / size.T);
      view = { ...aim };
    }
    press.last = p;
  });
  const lift = (e, cancelled) => {
    if (!press || e.pointerId !== press.id) return;
    const { it, moved, carry: c } = press, p = inStage(e.clientX, e.clientY);
    press = null;
    library.classList.remove('is-over');
    if (c) {
      if (cancelled) c.back();
      else if (overLibrary(e.clientX, e.clientY)) c.away();
      else { c.move(p); c.drop(); }
    } else if (!moved && !cancelled) {
      if (tool === 'throw') throwAt(p);
      else tapThing(it, p);
    }
  };
  scene.addEventListener('pointerup', (e) => lift(e, false));
  scene.addEventListener('pointercancel', (e) => lift(e, true));
  function tapThing(it, p) {
    busy();
    if (!it) { fx.splat(p.x, p.y, size.T * 0.08); sfx.pebble(); return; }
    if (it.id === 'gift') { open(); return; }
    if (isLine(it.id)) change(turn(snow, it.x, it.y));
    wake(topAt(snow, it.x, it.y));
    if (it.id === 'soi' && snow.quest) say(wish());
    else name(it.id);
  }
  world.addEventListener('keydown', (e) => {
    const node = e.target.closest?.('.sn-thing');
    if (!node || !size || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    const [x, y] = node.dataset.at.split(',').map(Number), it = topAt(snow, x, y);
    if (tool === 'throw') throwAt(toStage(centerOf(it)));
    else tapThing(it, toStage(centerOf(it)));
  });

  // ---- The hands in front of the camera ----

  function kidOf(id) {
    if (!kids.has(id)) {
      const node = el('div', { class: 'sn-hand is-hidden' }, [el('div', { class: 'sn-hand-in', html: HAND + AIM }), el('div', { html: RING })]);
      node.style.setProperty('--color', PLAYER_COLORS[id]);
      over.append(node);
      kids.set(id, { id, node, side: null, at: null, seenAt: 0, pose: null, carry: null, throwing: null, hold: null, trail: 0 });
    }
    return kids.get(id);
  }

  /** The buttons that a hand can choose, with their places. */
  function buttons(now) {
    if (rects && now - rectsAt < 200) return rects;
    rectsAt = now;
    const s = scene.getBoundingClientRect(), lib = library.getBoundingClientRect();
    const box = (node) => { const r = node.getBoundingClientRect(); return { x0: r.left - s.left, x1: r.right - s.left, y0: r.top - s.top, y1: r.bottom - s.top }; };
    rects = [{ key: 'mode', box: box(modeButton), choose: () => setTool(tool === 'hand' ? 'throw' : 'hand') }];
    for (const b of arrows) if (!b.classList.contains('is-hidden')) rects.push({ key: `view-${b.dataset.view}`, box: box(b), view: VIEWS[b.dataset.view] });
    if (wishNode && tool === 'hand') rects.push({ key: 'wish', box: box(wishNode), choose: goPlay, need: HOLD.leave });
    if (tool !== 'hand') return rects;
    rects.push({ key: 'next', box: box(next), choose: turnPage });
    for (const node of cards.children) {
      const r = node.getBoundingClientRect(), mid = (r.left + r.right) / 2;
      if (mid > lib.left && mid < next.getBoundingClientRect().left) rects.push({ key: `card-${node.dataset.thing}`, box: box(node), id: node.dataset.thing });
    }
    rects.push({ key: 'library', box: box(library), library: true });
    return rects;
  }

  /** What is under the hand: { key, need, choose, wake, view }. */
  function under(k, now) {
    if (opening) return null;
    const { x, y } = k.at, hit = buttons(now).filter(({ box: b }) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
    // The library is the box for a thing in the hand. A new thing from the library must first leave it.
    if (k.carry) {
      const box = hit.some((b) => b.library || b.id || b.key === 'next');
      if (!box) k.carry.out = true;
      if (box) return k.carry.out ? { key: 'away', need: HOLD.button, choose: () => { k.carry.away(); k.carry = null; } } : null;
    }
    const b = hit.find((q) => !q.library);
    if (b?.view) return { key: b.key, view: b.view };
    if (b?.id) return { key: b.key, need: HOLD.button, choose: () => { sfx.pebble(); busy(); k.carry = carry(b.id); if (!talking) say(snow.opened < 3 ? ['snow.putHand'] : [thing(b.id)]); } };
    if (b) return { key: b.key, need: b.need || HOLD.button, choose: b.choose };
    if (hit.length) return null;
    // A hand that stays where it took the thing does not put it down again.
    if (k.carry && !k.carry.moved && Math.hypot(x - k.carry.start.x, y - k.carry.start.y) < size.T * 0.6) return null;
    if (k.carry) k.carry.moved = true;
    if (k.carry) return k.carry.to ? { key: `cell-${k.carry.to.x},${k.carry.to.y}`, need: HOLD.put, choose: () => { k.carry.drop(); k.carry = null; k.hold = { on: `thing-${lastPut}`, held: 0, done: true }; } } : null;
    const at = toIsland(k.at), it = thingAt(snow, at.x, at.y);
    if (!it) return null;
    const key = `thing-${it.x},${it.y}`;
    if (tool === 'throw') return { key, it, need: HOLD.aim, choose: () => toss(k), quiet: true };
    if (it.id === 'gift') return { key, it, wake: true, need: HOLD.button, choose: open };
    return { key, it, wake: true, need: HOLD.pick, choose: THINGS[it.id] ? () => { k.carry = pick(it); } : null };
  }
  let lastPut = '';
  const toss = (k) => throwAt({ ...k.at }, { x: k.at.x + (k.side === 'right' ? -1 : 1) * size.T * 0.9, y: size.H + 30 });

  function hands(k, p, f, now) {
    const list = p.ahead ? pointers(p.ahead) : [];
    const side = pointHand(k.side, list), same = !k.side || side === k.side;
    // The camera can lose a hand for a moment, for example when the other hand throws. The pointer waits.
    if (side && (same || now - k.seenAt > LOST_MS)) {
      const h = list.find((q) => q.side === side), m = 14;
      const to = { x: (size.x0 + m + h.u * (size.W - size.x0 - 2 * m)) / size.W, y: (size.y0 + m + h.v * (size.H - size.y0 - 2 * m)) / size.W };
      if (!same) k.at = null;
      k.side = side;
      k.seenAt = now;
      const q = followHand(k.at && { x: k.at.x / size.W, y: k.at.y / size.W }, to, f.dt);
      k.at = { x: q.x * size.W, y: q.y * size.W };
    } else if (now - k.seenAt > LOST_MS) {
      k.at = null;
      k.side = null;
      k.throwing = null;
      k.carry?.back();
      k.carry = null;
    }
    if (tool === 'throw' && k.at && p.pose !== k.pose) {
      const other = pointers(p.pose).find((h) => h.side !== k.side), r = throwStep(k.throwing, other?.seen ? other.high : null, now / 1000);
      k.throwing = r.state;
      if (r.thrown) toss(k);
    }
    k.pose = p.pose;
    k.node.classList.toggle('is-hidden', !k.at);
    if (!k.at) { k.hold = null; return; }

    if (k.carry) {
      k.carry.start ??= { ...k.at };
      k.carry.move(k.at);
    }
    const on = under(k, now), need = on?.need || Infinity;
    k.hold = holdOn(k.hold, on?.key || null, f.dt, on?.choose ? need : Infinity);
    // An arrow waits a moment, because a hand often goes over it on its way.
    if (on?.view && k.hold.held > 0.35) { look(on.view[0] * f.dt * 3.2, on.view[1] * f.dt * 3.2); busy(); }
    // A friend wakes when the hand comes over it.
    if (on?.wake && !k.hold.woke && k.hold.held > 0.12) { k.hold.woke = true; busy(); wake(on.it); name(on.it.id); }
    if (k.hold.chosen) { lastPut = on.key.replace('cell-', ''); on.choose(); }
    const part = on?.choose && !on.quiet && k.hold && !k.hold.done ? Math.max(0, (k.hold.held / need - 0.15) / 0.85) : 0;
    k.node.style.setProperty('--p', String(Math.round(part * 100)));
    k.node.style.transform = `translate(${k.at.x}px, ${k.at.y}px)`;
    k.node.classList.toggle('is-left', k.side === 'left');
    k.node.classList.toggle('is-on', Boolean(on));
    k.trail += f.dt;
    if (tool === 'hand' && k.trail > 0.05) { k.trail = 0; fx.sparkle(k.at.x, k.at.y + size.T * 0.22, 1, size.T * 0.16); }
  }

  stage.onFrame((f) => {
    if (!alive) return;
    const now = performance.now();
    measure(f, now);
    const ease = 1 - Math.exp(-f.dt * 9);
    view = { x: view.x + (aim.x - view.x) * ease, y: view.y + (aim.y - view.y) * ease };
    world.style.transform = `translate(${(size.center.x - view.x * size.T).toFixed(1)}px, ${(size.center.y - view.y * size.T).toFixed(1)}px)`;
    // The island is at its place when the setup ends. The hands play a moment later.
    scene.classList.add('is-on');
    if (mode === 'setup') return;
    if (byHand()) {
      const here = f.paused ? [] : f.players.filter((p) => p.present);
      for (const p of here) hands(kidOf(p.id), p, f, now);
      for (const k of kids.values()) if (!here.some((p) => p.id === k.id)) hands(k, {}, f, now);
    }
    fx.frame(f.dt);
    scene.dataset.carry = [...carries].map((c) => c.id).join(' ');
    if (talking || carries.size) busy();
    else if (now - lastAt > HELP_MS && helps < HELPS && !f.paused) { helps++; busy(); say([...howTo(), ...wish()]); }
  });

  draw();
  drawCards();
  stage.ready.then(async (m) => {
    if (!alive) return;
    mode = m;
    scene.dataset.tool = tool;
    scene.dataset.mode = mode;
    stage.root.classList.toggle('is-small-camera', byHand());
    fitCards();
    instruct();
    busy();
    const intro = saidIntro ? [] : ['snow.intro', { pause: 200 }];
    saidIntro = true;
    say([...intro, ...howTo(), ...(snow.waiting ? [] : wish())]);
  });

  return () => {
    keep();
    alive = false;
    stage.stop();
  };
}
