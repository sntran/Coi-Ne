// Move game: Đảo tuyết (Snow island). The island of the child: a world of cubes in the snow. It stays from day to day.
//
// In front of the camera, a hand moves a mitten. A friend under the mitten wakes and dances. The child holds the hand on
// a thing at the top to take it, and holds the hand on the snow to put it down. A block stays in the hand, so that the
// child builds a wall in one go. The eraser takes things away. With the snowballs, one hand aims, and the other hand goes
// up quickly to throw. The thing that the ball hits moves, and it gives the hit to its neighbors.
//
// The other hand can also hold a small remote or a controller: its button chooses at once. With no camera, the child taps
// and drags. The rules are in js/logic/snow.js, and the picture is in js/core/snow-view.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments, SCALE } from '../core/sound.js';
import { el, answer, burst, onTap, iconButton, setBackScreen, getBackScreen } from '../core/ui.js';
import { draggable } from '../core/drag.js';
import { bodyStage } from '../core/bodystage.js';
import { gamePicture } from '../core/game-icons.js';
import { getSnow, saveSnow } from '../core/state.js';
import { snowFx } from '../core/snow-fx.js';
import { snowView } from '../core/snow-view.js';
import { PLAYER_COLORS } from '../logic/body.js';
import {
  THINGS, FIXED, RIM, AROUND, GIFTS, SIZE, CELL_H, UP, HOLD, DANCE_S, REACH, snowFile, pictureBox, toScreen, centerOf, thingAt, dropAt,
  topAt, allThings, owned, canPut, heightFor, put, take, turn, turnFor, freeNear, chain, friendsIn, openGift, askQuest, newDay, dayOf, isLine,
  pointers, pointHand, followHand, throwStep, holdOn,
} from '../logic/snow.js';

const HERE = '#/play/snow';
// A thing that wakes moves for this time. The next thing in a chain starts after STEP_MS.
const AWAKE_MS = DANCE_S * 1000;
const STEP_MS = 190;
// The snowball of an elephant leaves its trunk after this time.
const TRUNK_MS = 260;
// From time to time a friend makes a small move alone.
const ALONE_MS = [1600, 3600];
/** The buttons of a small remote in the other hand. */
const REMOTE = ['Enter', ' ', 'PageDown', 'PageUp'];
// A hand that the camera loses for a moment stays on the screen for this time.
const LOST_MS = 350;
// Sỏi says what to do again when the child does nothing for this time, but not more than HELPS times.
const HELP_MS = 16000;
const HELPS = 2;
const NAME_MS = 1600;

const mitten = (n) => `<img src="pictures/world/snow-mitten-${n}.webp" alt="" draggable="false">`;
const ERASER = '<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-38 32 32)"><rect x="8" y="20" width="48" height="25" rx="7" class="sn-eraser"/><path d="M27 20h22a7 7 0 0 1 7 7v11a7 7 0 0 1-7 7H27z" class="sn-eraser-top"/><rect x="8" y="20" width="48" height="25" rx="7" class="sn-line" stroke-width="3.5"/></g></svg>';
const AIM = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke-linecap="round"><g class="sn-aim-back" stroke-width="9"><circle cx="32" cy="32" r="19"/><path d="M32 5v13M32 46v13M5 32h13M46 32h13"/></g><g class="sn-aim" stroke-width="5"><circle cx="32" cy="32" r="19"/><path d="M32 5v13M32 46v13M5 32h13M46 32h13"/></g></g><circle cx="32" cy="32" r="4" class="sn-aim-dot"/></svg>';
const RING = '<svg class="sn-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17.5" pathLength="100"/></svg>';
const BALL = `<img src="${snowFile('ball')}" alt="" draggable="false">`;
const arrow = (turnBy) => `<svg viewBox="0 0 64 64" aria-hidden="true" style="transform:rotate(${turnBy}deg)"><path d="M24 14l18 18-18 18" class="sn-line" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const VIEWS = { left: [-1, 0, 180], right: [1, 0, 0], up: [0, -1, -90], down: [0, 1, 90] };

let saidIntro = false;
let saidMore = false;
let saidBuild = false;
/** The screen before the island. The Home button goes there, also after a wish of Sỏi. */
let before = '#/';

/** On a high screen, the arrow at the bottom starts this far from the lower edge (pixels), with some space. */
const ARROW_TOP = 130;

const isBlock = (id) => THINGS[id]?.kind === 'block';
const middle = (SIZE - 1) / 2;
const thing = (id) => `snow.thing.${id === 'spruce' ? 'pine' : id}`;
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

  const world = el('div', { class: 'sn-world' });
  const plate = el('canvas', { class: 'sn-land', attrs: { 'aria-hidden': 'true' } });
  const canvas = el('canvas', { class: 'sn-fx', attrs: { 'aria-hidden': 'true' } });
  const cards = el('div', { class: 'sn-cards' });
  const next = iconButton(arrow(0), 'snow.next', () => turnPage(), 'sn-next');
  const library = el('div', { class: 'sn-library', attrs: { 'aria-label': t('snow.library') } }, [cards, next]);
  const modeButton = iconButton(BALL, 'snow.throw', () => setTool(tool === 'throw' ? 'hand' : 'throw'), 'sn-mode');
  const eraser = iconButton(ERASER, 'snow.erase', () => setTool(tool === 'erase' ? 'hand' : 'erase'), 'sn-erase');
  const arrows = Object.entries(VIEWS).map(([id, [x, y, by]]) => {
    const b = iconButton(arrow(by), `snow.view.${id}`, () => look(x * 1.6, y * 1.6), `sn-arrow is-${id}`);
    b.dataset.view = id;
    return b;
  });
  const top = el('div', { class: 'sn-top' }, [library, el('div', { class: 'sn-tools' }, [modeButton, eraser])]);
  const over = el('div', { class: 'sn-hands', attrs: { 'aria-hidden': 'true' } });
  const scene = el('div', { class: 'sn-scene' }, [plate, world, canvas, ...arrows, top, over]);
  stage.layer.append(scene);
  const fx = snowFx(canvas), island = snowView(plate);

  let alive = true;
  let mode = 'setup';
  let tool = 'hand';
  /** The block that a tap puts on the snow, when the child plays with touch. */
  let brush = null;
  let size = null;
  let view = { x: 0, y: 0 };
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
    if (tool === 'erase') return [byHand() ? 'snow.eraseHand' : 'snow.eraseTouch'];
    if (brush) return ['snow.brush'];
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
    speak(thing(id));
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

  /** The canvas shows the things. For each thing on the top of a stack, there is a part that takes the touch and the controller. */
  function thingNode({ id }) {
    const node = el('div', { class: `sn-thing is-${THINGS[id]?.kind || 'fixed'}`, dataset: { id }, attrs: { role: 'button', tabindex: '0', 'aria-label': t(thing(id)) } }, [el('span', { class: 'sn-touch', dataset: { pad: '' } })]);
    node.style.setProperty('--tall', String((THINGS[id] || FIXED[id]).tall));
    return node;
  }

  function draw() {
    island.set(snow);
    const now = new Set();
    for (const it of allThings(snow)) {
      const top = topAt(snow, it.x, it.y);
      if (top.h !== it.h) continue;
      const key = `${it.x},${it.y},${it.h}`;
      now.add(key);
      let node = nodes.get(key);
      if (node?.dataset.id !== it.id) {
        node?.remove();
        node = thingNode(it);
        node.dataset.at = key;
        const p = toScreen(it.x, it.y, it.h);
        node.style.setProperty('--x', p.x.toFixed(4));
        node.style.setProperty('--y', p.y.toFixed(4));
        node.style.zIndex = String((it.x + it.y) * 10 + it.h + 1);
        nodes.set(key, node);
        world.append(node);
      }
    }
    for (const [key, node] of nodes) if (!now.has(key)) { node.remove(); nodes.delete(key); }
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

  /** A thing wakes: it dances for a moment, and it makes its sound. */
  function wake(it, step = 0) {
    island.wake(it);
    const node = nodeOf(it);
    if (node) {
      node.classList.add('is-awake');
      clearTimeout(node.timer);
      node.timer = setTimeout(() => node.classList.remove('is-awake'), AWAKE_MS);
    }
    const kind = THINGS[it.id]?.kind || (it.id === 'soi' ? 'friend' : 'deco'), note = SCALE[(2 + step) % SCALE.length];
    if (it.rim) instruments.kit('hihat', 0.4);
    else if (kind === 'block' && it.id !== 'ice' && it.id !== 'glow') sfx.pebble();
    else if (it.id === 'bell') instruments.key('musicbox', SCALE[9]);
    else if (kind === 'friend') instruments.key('musicbox', note);
    else instruments.trung(note, 0.8);
    if (size) special(it);
  }
  /** What only this thing does: smoke, fire flowers, or snow that falls. */
  function special(it) {
    const { T } = size, c = toStage(centerOf(it)), foot = toStage(toScreen(it.x, it.y, it.h)), high = foot.y - (it.rim ? RIM[it.id].tall * it.size : (THINGS[it.id] || FIXED[it.id]).tall) * UP * T;
    if (it.id === 'firework') {
      for (const n of [0, 1, 2]) later(n * 260, () => { sfx.up(); fx.rocket(c.x + (n - 1) * T * 0.16, high, Math.min(foot.y * 0.75, T * (2.4 + n * 0.5)), T * 0.55, () => { instruments.kit('crash', 0.35); instruments.kit('tomLow', 0.4); }); });
    } else if (['pine', 'spruce', 'bush', 'tree', 'fir'].includes(it.id)) fx.shed(c.x, c.y, T * (it.id === 'tree' ? 0.9 : 0.4), T * 0.2);
    else if (it.id === 'cup' || it.id === 'train') for (const n of [0, 1, 2, 3]) later(n * 220, () => fx.smoke(foot.x, high, T * 0.12));
    if (it.id !== 'snow' && !it.rim) fx.sparkle(c.x, c.y, it.id === 'dragon' || it.id === 'campfire' ? 14 : 6, T * 0.22, it.id === 'ice' ? 'white' : it.id === 'dragon' ? 'fire1' : 'gold');
  }
  const later = (ms, fn) => setTimeout(() => { if (alive && size) fn(); }, ms);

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
    const list = !hit ? [] : hit.rim ? [{ ...hit, step: 0 }] : chain(snow, hit.x, hit.y);
    scene.dataset.chain = String(list.length);
    if (list.length) dance(list);
  }
  /** The things of a chain dance one after the other. An elephant throws the hit to a thing that is far away. */
  function dance(list) {
    for (const it of list) {
      later(it.step * STEP_MS, () => wake(it, it.step));
      const { shot } = it;
      if (shot) later(it.step * STEP_MS + TRUNK_MS, () => {
        const from = toScreen(it.x, it.y, it.h), to = toStage(toScreen(shot.x, shot.y, shot.h));
        sfx.pop();
        fx.throwBall(toStage({ x: from.x + (it.turn === 'y' ? -0.24 : 0.24), y: from.y - 0.42 }), { x: to.x, y: to.y - size.T * 0.3 }, size.T * 0.16, () => { fx.splat(to.x, to.y - size.T * 0.3, size.T * 0.16); instruments.kit('hihat', 0.4); }, false);
      });
    }
    const friends = friendsIn(list), end = list.at(-1).step * STEP_MS + 700;
    later(end, () => {
      if (talking) return;
      if (friends >= 3) {
        const last = nodeOf(list.at(-1));
        if (last && friends >= 5) burst(last);
        if (friends <= 20) say([{ key: 'snow.chain', params: { n: friends } }]);
      } else if (!saidMore && friends) {
        saidMore = true;
        say(['snow.more']);
      }
    });
  }

  /** Open a present: the new friend dances on a round stage. */
  async function open(gift = topAt(snow, FIXED.gift.x, FIXED.gift.y)) {
    if (opening || !snow.waiting) return;
    opening = true;
    busy();
    const node = nodeOf(gift), r = openGift(snow);
    island.open(gift, true);
    sfx.star();
    const show = el('div', { class: 'sn-got' }, [
      el('div', { class: 'sn-got-stage' }, [
        el('img', { class: 'sn-got-podium', attrs: { src: snowFile('podium'), alt: '' } }),
        el('div', { class: 'sn-got-friend' }, ['b', 'c'].map((s) => el('img', { attrs: { src: snowFile(r.id, 'y', s), alt: '' } }))),
      ]),
      el('p', { class: 'sn-got-name', text: t(thing(r.id)) }),
      el('p', { class: 'sn-got-count' }, [el('img', { attrs: { src: snowFile('gift'), alt: '' } }), el('span', { text: `${r.snow.got.length} / ${GIFTS.length}` })]),
    ]);
    later(420, () => { scene.append(show); const s = scene.getBoundingClientRect(); fx.sparkle(s.width / 2, s.height / 2, 30, size.T * 0.6); });
    snow = askQuest(r.snow);
    keep();
    talking++;
    await answer('snow', true, node, ['snow.got', thing(r.id)]);
    talking--;
    if (!alive) return;
    show.remove();
    opening = false;
    island.open(gift, false);
    draw();
    drawCards(r.id);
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
    };
    c.move = (p) => {
      const at = toIsland(p);
      c.to = dropAt(snow, at.x, at.y, isBlock(id) ? REACH.block : REACH.thing);
      // The hand stays where it put the last block down: the next block goes on the top of it.
      if (!c.to && c.over) {
        const { x, y } = c.over, foot = toScreen(x, y), h = heightFor(snow, x, y);
        if (h > 0 && Math.abs(at.x - foot.x) < 0.5 && at.y < foot.y + CELL_H / 2 && at.y > toScreen(x, y, h).y) c.to = { x, y, h };
      }
      ghost.style.transform = `translate(${p.x}px, ${p.y}px)`;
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
    island.land(topAt(snow, at.x, at.y));
    const p = toStage(toScreen(at.x, at.y, at.h || 0));
    fx.splat(p.x, p.y, size.T * 0.09);
    if (id) name(id);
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
  /** The eraser takes the thing on the top away. It goes back to the library. */
  function erase(it) {
    if (!it || !THINGS[it.id]) return;
    const c = toStage(centerOf(it));
    busy();
    sfx.pop();
    fx.splat(c.x, c.y, size.T * 0.15);
    change(take(snow, it.x, it.y).snow);
  }
  /** Choose the block for the next taps on the snow. */
  function choose(id) {
    brush = id;
    for (const node of cards.children) node.classList.toggle('is-chosen', node.dataset.thing === id);
    scene.classList.toggle('is-brush', Boolean(id));
    look(0, 0);
  }
  /** A tap on a card. A block stays in the hand for many taps on the snow. */
  function tapCard(id) {
    busy();
    if (!isBlock(id)) { choose(null); quickPut(id); return; }
    sfx.pebble();
    choose(brush === id ? null : id);
    instruct();
    if (!talking) say(brush ? [thing(id), 'snow.brush'] : howTo().slice(-1));
  }
  /** The thing goes to a free cell near the middle of the view, a little to the front, so that the tree does not cover it. */
  function quickPut(id) {
    const m = toIsland({ x: size.center.x, y: size.center.y + (size.H - size.y0) * 0.2 }), cell = freeNear(snow, Math.round(m.y / CELL_H + m.x + middle), Math.round(m.y / CELL_H - m.x + middle));
    if (!cell) { say(['snow.full']); return; }
    change(put(snow, id, cell.x, cell.y));
    placed({ ...cell, h: topAt(snow, cell.x, cell.y).h }, id);
  }

  // ---- The library ----

  function card(id, fresh) {
    const node = el('button', { class: `sn-card ${fresh ? 'is-fresh' : ''}`, dataset: { thing: id }, attrs: { type: 'button', 'aria-label': t(thing(id)) } }, [picture(snowFile(id))]);
    let c = null;
    draggable(node, {
      onTap: () => tapCard(id),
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
    choose(null);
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
    choose(null);
    scene.dataset.tool = tool;
    for (const [node, id, icon] of [[modeButton, 'throw', BALL], [eraser, 'erase', ERASER]]) {
      node.innerHTML = tool === id ? mitten(1) : icon;
      node.setAttribute('aria-label', t(tool === id ? 'snow.build' : `snow.${id}`));
    }
    instruct();
    say(howTo());
  }

  // ---- The place of the island on the screen ----

  let measuredAt = 0;
  function measure(f, now) {
    // The page measures the screen when it changes, and two times each second. That is less work than in each frame.
    if (size?.W === f.W && size.H === f.H && now - measuredAt < 500) return;
    measuredAt = now;
    // On a wide screen there is a place for the library between the two buttons at the top.
    scene.classList.toggle('is-wide', f.safe.y0 > 0 && f.W >= 900);
    const root = scene.closest('.body-stage');
    root.style.setProperty('--bar-x', `${Math.round(f.safe.x0)}px`);
    root.style.setProperty('--bar-y', `${Math.max(0, Math.round(f.safe.y0) - 8)}px`);
    const box = top.getBoundingClientRect(), s = scene.getBoundingClientRect(), x0 = f.safe.x0, y0 = Math.max(f.safe.y0, box.bottom - s.top);
    // A cell is large enough for a small finger, and a large screen shows most of the island.
    const T = Math.min(200, Math.max(94, Math.min((f.W - x0) / 13, (f.H - y0) / 5.6)));
    const was = size;
    // On a wide screen the library is at the very top, and a hand must get there.
    size = { W: f.W, H: f.H, T, x0, y0: f.safe.y0, handTop: scene.classList.contains('is-wide') ? 0 : f.safe.y0, center: { x: (x0 + f.W) / 2, y: (y0 + f.H) / 2 + T * 0.15 } };
    size.far = { x: Math.max(0, 8.4 - (f.W - x0) / 2 / T), up: Math.max(0, 5.9 - (size.center.y - y0) / T), down: Math.max(0, 5.2 - (f.H - size.center.y) / T) };
    if (!was || was.W !== f.W || was.H !== f.H) fitCards();
    if (!was || was.T !== T) { scene.style.setProperty('--t', `${T}px`); rects = null; }
    if (!was || was.W !== f.W || was.H !== f.H) {
      // The first view: the tree and the presents, and on a high screen also the house. The arrow at the bottom does not cover the presents.
      if (!was) {
        const high = (f.H - y0) / T, gift = toScreen(FIXED.gift.x, FIXED.gift.y).y - (f.H - ARROW_TOP - size.center.y) / T;
        aim = { x: f.W < f.H * 0.7 ? -0.2 : 0, y: Math.max(high > 5.6 ? -0.95 : -0.3, f.W < f.H ? gift : -1) };
        view = { ...aim };
      }
      look(0, 0);
      view = was ? view : { ...aim };
      fx.size(f.W, f.H); island.size(f.W, f.H);
    }
  }
  const toStage = (q) => ({ x: size.center.x + (q.x - view.x) * size.T, y: size.center.y + (q.y - view.y) * size.T });
  const toIsland = (p) => ({ x: (p.x - size.center.x) / size.T + view.x, y: (p.y - size.center.y) / size.T + view.y });
  const inStage = (x, y) => { const s = scene.getBoundingClientRect(); return { x: x - s.left, y: y - s.top }; };
  /** Move the view, in widths of a cell. */
  function look(dx, dy) {
    if (!size) return;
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
    const it = tool === 'throw' ? null : thingAt(snow, at.x, at.y);
    press = { id: e.pointerId, p, last: p, it, moved: false, carry: null, paint: null };
    scene.setPointerCapture?.(e.pointerId);
    // With a block or with the eraser, the finger draws.
    if (brush && (!it || isBlock(it.id) || it.rim)) { press.paint = { done: new Set(), h: null }; paint(p); }
    else if (tool === 'erase') { press.paint = { done: new Set(), h: null }; erase(it); }
  });
  /** The finger is over a point with a block or with the eraser. It builds one layer of a wall in one go. */
  function paint(p) {
    const at = toIsland(p), { done } = press.paint;
    if (tool === 'erase') {
      const it = thingAt(snow, at.x, at.y);
      if (it && isBlock(it.id) && !done.has(`${it.x},${it.y}`)) { done.add(`${it.x},${it.y}`); erase(it); }
      return;
    }
    const to = dropAt(snow, at.x, at.y);
    if (!to || done.has(`${to.x},${to.y}`)) return;
    press.paint.h ??= to.h;
    if (to.h !== press.paint.h) return;
    done.add(`${to.x},${to.y}`);
    if (!canPut(snow, to.x, to.y)) { if (!talking) say(['snow.full']); return; }
    change(put(snow, brush, to.x, to.y));
    placed(to, null);
  }
  scene.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    const p = inStage(e.clientX, e.clientY);
    if (press.paint) { paint(p); return; }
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
    const { it, moved, carry: c, paint: painted } = press, p = inStage(e.clientX, e.clientY);
    press = null;
    if (painted) return;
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
  /** A hand wakes a thing. An elephant also throws its snowball. */
  function rouse(it) {
    if (THINGS[it.id]?.pass === 'shot') dance(chain(snow, it.x, it.y));
    else wake(it);
  }
  function tapThing(it, p) {
    busy();
    if (!it) { fx.splat(p.x, p.y, size.T * 0.08); sfx.pebble(); return; }
    if (it.id === 'gift') { open(it); return; }
    if (isLine(it.id)) change(turn(snow, it.x, it.y));
    rouse(it.rim ? it : topAt(snow, it.x, it.y));
    if (it.id === 'soi' && snow.quest) say(wish());
    else name(it.id);
  }
  world.addEventListener('keydown', (e) => {
    const node = e.target.closest?.('.sn-thing');
    if (!node || !size || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    const [x, y] = node.dataset.at.split(',').map(Number), it = topAt(snow, x, y);
    if (tool === 'throw') throwAt(toStage(centerOf(it)));
    else if (tool === 'erase') erase(it);
    else tapThing(it, toStage(centerOf(it)));
  });

  // ---- The hands in front of the camera ----

  function kidOf(id) {
    if (!kids.has(id)) {
      const node = el('div', { class: 'sn-hand is-hidden' }, [el('div', { class: 'sn-hand-in', html: mitten(id + 1) + ERASER + AIM }), el('div', { html: RING })]);
      node.style.setProperty('--color', PLAYER_COLORS[id]);
      over.append(node);
      kids.set(id, { id, node, side: null, at: null, seenAt: 0, pose: null, carry: null, throwing: null, hold: null, trail: 0, on: null, last: '', free: false });
    }
    return kids.get(id);
  }

  /** With the first block, Sỏi tells one time how to build. */
  function firstBlock(id) {
    if (saidBuild || !isBlock(id)) return null;
    saidBuild = true;
    return ['snow.brushHand'];
  }

  /** The buttons that a hand can choose, with their places. */
  function buttons(now) {
    if (rects && now - rectsAt < 200) return rects;
    rectsAt = now;
    const s = scene.getBoundingClientRect(), lib = library.getBoundingClientRect();
    const box = (node) => { const r = node.getBoundingClientRect(); return { x0: r.left - s.left, x1: r.right - s.left, y0: r.top - s.top, y1: r.bottom - s.top }; };
    rects = [{ key: 'mode', box: box(modeButton), choose: () => setTool(tool === 'throw' ? 'hand' : 'throw') }, { key: 'erase', box: box(eraser), choose: () => setTool(tool === 'erase' ? 'hand' : 'erase') }];
    for (const b of arrows) if (!b.classList.contains('is-hidden')) rects.push({ key: `view-${b.dataset.view}`, box: box(b), view: VIEWS[b.dataset.view] });
    if (wishNode && tool === 'hand') rects.push({ key: 'wish', box: box(wishNode), choose: goPlay, need: HOLD.leave });
    if (tool !== 'hand') return rects;
    rects.push({ key: 'next', box: box(next), choose: turnPage, again: true });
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
    // A hand comes up from below, where an arrow is. It moves the view only when it was at another place first.
    if (b?.view) return k.free ? { key: b.key, view: b.view } : null;
    k.free = true;
    if (b?.id) return { key: b.key, need: HOLD.button, choose: () => { sfx.pebble(); busy(); k.carry = carry(b.id); if (!talking) say(firstBlock(b.id) || (snow.got.length < 3 ? ['snow.putHand'] : [thing(b.id)])); } };
    if (b) return { key: b.key, need: b.need || HOLD.button, choose: b.choose, again: b.again };
    if (hit.length) return null;
    // A hand that stays where it took the thing does not put it down again.
    if (k.carry && !k.carry.moved && Math.hypot(x - k.carry.start.x, y - k.carry.start.y) < size.T * 0.6) return null;
    if (k.carry) k.carry.moved = true;
    if (k.carry) {
      const { to, id } = k.carry;
      if (!to) return null;
      const cell = `${to.x},${to.y}`;
      if (!isBlock(id)) return { key: `cell-${cell}`, need: HOLD.put, choose: () => { k.carry.drop(); k.carry = null; k.hold = { on: `thing-${cell}`, held: 0, done: true }; } };
      // The next block comes into the hand at once. A tower grows more slowly than a wall.
      return { key: `cell-${cell},${to.h}`, need: k.last === cell ? HOLD.higher : HOLD.block, choose: () => { k.carry.drop(); k.last = cell; k.carry = carry(id); Object.assign(k.carry, { start: { ...k.at }, moved: true, out: true, over: to }); k.hold = null; } };
    }
    const at = toIsland(k.at), it = thingAt(snow, at.x, at.y);
    if (!it) return null;
    const key = `thing-${it.x},${it.y}`;
    if (tool === 'erase') return THINGS[it.id] ? { key: `${key},${it.h}`, it, need: HOLD.erase, choose: () => erase(it) } : null;
    if (tool === 'throw') return { key, it, need: HOLD.aim, choose: () => toss(k), quiet: true };
    if (it.id === 'gift') return { key, it, wake: true, need: HOLD.button, choose: () => open(it) };
    return { key, it, wake: true, need: HOLD.pick, choose: THINGS[it.id] ? () => { k.carry = pick(it); } : null };
  }
  const toss = (k) => throwAt({ ...k.at }, { x: k.at.x + (k.side === 'right' ? -1 : 1) * size.T * 0.9, y: size.H + 30 });

  function hands(k, p, f, now) {
    const list = p.ahead ? pointers(p.ahead) : [];
    const side = pointHand(k.side, list), same = !k.side || side === k.side;
    // The camera can lose a hand for a moment, for example when the other hand throws. The pointer waits.
    if (side && (same || now - k.seenAt > LOST_MS)) {
      const h = list.find((q) => q.side === side), m = 14;
      const to = { x: (size.x0 + m + h.u * (size.W - size.x0 - 2 * m)) / size.W, y: (size.handTop + m + h.v * (size.H - size.handTop - 2 * m)) / size.W };
      if (!same) k.at = null;
      if (!k.at) k.free = false;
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
    if (!k.at) { k.hold = null; k.on = null; return; }

    if (k.carry) {
      k.carry.start ??= { ...k.at };
      k.carry.move(k.at);
    }
    const on = under(k, now), need = on?.need || Infinity;
    k.on = on;
    k.hold = holdOn(k.hold, on?.key || null, f.dt, on?.choose ? need : Infinity);
    // An arrow waits a moment, because a hand often goes over it on its way.
    if (on?.view && k.hold.held > HOLD.view) { look(on.view[0] * f.dt * 3.2, on.view[1] * f.dt * 3.2); busy(); }
    // A friend wakes when the hand comes over it.
    if (on?.wake && !k.hold.woke && k.hold.held > 0.12) { k.hold.woke = true; busy(); rouse(on.it); name(on.it.id); }
    // The button for more cards works again and again while the hand stays on it.
    if (k.hold.chosen) { on.choose(); if (on.again) k.hold = null; }
    const full = on?.view ? HOLD.view : need, ring = (on?.choose && !on.quiet && !k.hold?.done) || (on?.view && k.hold?.held < full);
    const part = ring && k.hold ? Math.max(0, (k.hold.held / full - 0.15) / 0.85) : 0;
    k.node.style.setProperty('--p', String(Math.round(part * 100)));
    k.node.style.transform = `translate(${k.at.x}px, ${k.at.y}px)`;
    k.node.classList.toggle('is-left', k.side === 'left');
    k.node.classList.toggle('is-on', Boolean(on));
    k.trail += f.dt;
    if (tool !== 'throw' && k.trail > 0.05) { k.trail = 0; fx.sparkle(k.at.x, k.at.y + size.T * 0.22, 1, size.T * 0.16); }
  }

  /** The button of a remote or of a controller in the other hand: it chooses at once. True when a hand was there. */
  function pressRemote() {
    const here = [...kids.values()].filter((k) => k.at);
    if (!byHand() || opening || !here.length) return false;
    for (const k of here) {
      if (tool === 'throw' && !buttons(performance.now()).some((b) => k.on?.key === b.key)) toss(k);
      else if (k.on?.choose) { if (k.hold) k.hold.done = true; k.on.choose(); }
    }
    return true;
  }
  const remote = (e) => {
    if ((e.type === 'padtap' || (REMOTE.includes(e.key) && !e.repeat)) && pressRemote()) e.preventDefault();
  };
  addEventListener('keydown', remote);
  addEventListener('padtap', remote);

  let aloneAt = 0;
  let smokeAt = 0;
  const chimney = toScreen(AROUND[0].x - 0.62, AROUND[0].y - 0.18);
  chimney.y -= 2.5 * UP;
  /** The island lives: a friend moves a little, and smoke comes out of the house. */
  function live(now) {
    if (now > aloneAt) {
      const friend = aloneAt && island.someFriend(Math.random);
      if (friend) island.wake(friend, 0.4);
      aloneAt = now + ALONE_MS[0] + Math.random() * (ALONE_MS[1] - ALONE_MS[0]);
    }
    if (now > smokeAt) { smokeAt = now + 480; const p = toStage(chimney); fx.smoke(p.x, p.y, size.T * 0.13); }
  }

  stage.onFrame((f) => {
    if (!alive) return;
    const now = performance.now();
    measure(f, now);
    const ease = 1 - Math.exp(-f.dt * 9);
    view = { x: view.x + (aim.x - view.x) * ease, y: view.y + (aim.y - view.y) * ease };
    world.style.transform = `translate(${(size.center.x - view.x * size.T).toFixed(1)}px, ${(size.center.y - view.y * size.T).toFixed(1)}px)`;
    island.frame({ now, T: size.T, to: toStage, snow, drops: [...carries].filter((c) => c.to).map((c) => ({ id: c.id, look: c.look, ...c.to })) });
    // The island is at its place when the setup ends. The hands play a moment later.
    scene.classList.add('is-on');
    if (mode === 'setup') return;
    if (byHand()) {
      const here = f.paused ? [] : f.players.filter((p) => p.present);
      for (const p of here) hands(kidOf(p.id), p, f, now);
      for (const k of kids.values()) if (!here.some((p) => p.id === k.id)) hands(k, {}, f, now);
    }
    live(now);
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
    removeEventListener('keydown', remote);
    removeEventListener('padtap', remote);
    stage.stop();
  };
}
