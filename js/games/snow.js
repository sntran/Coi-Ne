// Move game: Đảo tuyết (Snow island). The island of the child: a world of cubes in the snow. It stays from day to day.
//
// In front of the camera, a hand moves a mitten. The thing under the mitten gets a white line, and a friend dances. The
// child holds the hand on a thing at the top to take it, and holds the hand on the snow to put it down. The thing stays in
// the hand, so that the child puts down many of them in one go. Near an edge of the screen, the hand moves the view. The
// eraser takes things away. With the snowballs, one hand aims, and the other hand goes up quickly to throw. The thing that
// the ball hits moves, and it gives the hit to its neighbors.
//
// The presents stand on round stages of ice, with their numbers. An open present shows its friend. The next presents wait
// with a lock.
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
import { snowGlobe, whiteOut, goOut } from '../core/globe.js';
import { PLAYER_COLORS } from '../logic/body.js';
import {
  THINGS, FIXED, RIM, AROUND, GIFTS, SIZE, CELL_H, UP, HOLD, DANCE_S, REACH, snowFile, pictureBox, toScreen, centerOf, thingAt, dropAt,
  topAt, allThings, owned, PAGES, blockedAt, edgePush, VIEW_SPEED, canPut, heightFor, put, take, turn, turnFor, freeNear, chain, friendsIn, openGift, askQuest, newDay, dayOf, isLine,
  pointers, pointHand, followHand, throwStep, holdOn,
} from '../logic/snow.js';

const HERE = '#/play/snow';
// A thing that wakes moves for this time. The next thing in a chain starts after STEP_MS.
const AWAKE_MS = DANCE_S * 1000;
const STEP_MS = 190;
// A snowball first presses the thing down. Then the thing dances.
const HIT_MS = 260;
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
/** The steps of a present that opens: it shakes, then the dark shape of the new friend shows, and then its colors. */
const SHAKE_MS = 950;
const SHAPE_MS = 900;
/** The pieces that jump out of a thing when a snowball hits it (colors of css/snow.css). */
const WOODEN = ['brown', 'crumb'], PAPER = ['gold', 'red', 'fire3', 'fire2'];
const CRUMBS = { cake: ['crumb', 'brown', 'ice'], snowman: ['white', 'shade'], snow: ['white', 'ice'], ice: ['ice', 'white'], cup: ['brown', 'white'], present: PAPER, gift: PAPER, candy: ['red', 'white'], sweet: ['red', 'white', 'gold'], brick: ['red'], bamboo: ['fire4', 'crumb'], wood: WOODEN, log: WOODEN, logs: WOODEN, sled: WOODEN, fence: WOODEN, post: WOODEN, sign: WOODEN };

const mitten = (n) => `<img src="pictures/world/snow-mitten-${n}.webp" alt="" draggable="false" decoding="sync">`;
const ERASER = '<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-38 32 32)"><rect x="8" y="20" width="48" height="25" rx="7" class="sn-eraser"/><path d="M27 20h22a7 7 0 0 1 7 7v11a7 7 0 0 1-7 7H27z" class="sn-eraser-top"/><rect x="8" y="20" width="48" height="25" rx="7" class="sn-line" stroke-width="3.5"/></g></svg>';
/** The cross to aim: a snowflake in a circle, and four small arrows. */
const FLAKE = [0, 60, 120].map((a) => `<path transform="rotate(${a} 32 32)" d="M32 20v24M28.5 23l3.5 3.5 3.5-3.5M28.5 41l3.5-3.5 3.5 3.5"/>`).join('');
const AIM = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="19" class="sn-aim-glass"/><g class="sn-aim-back" fill="none" stroke-width="8"><circle cx="32" cy="32" r="19"/></g><g class="sn-aim" fill="none" stroke-width="4"><circle cx="32" cy="32" r="19"/></g><g class="sn-aim-flake" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${FLAKE}</g>${[0, 90, 180, 270].map((a) => `<path class="sn-aim-tip" transform="rotate(${a} 32 32)" d="M32 1l6.5 9h-13z"/>`).join('')}</svg>`;
const CHECK = '<svg class="sn-day-check" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 34l15 16 29-36" class="sn-check-back"/><path d="M10 34l15 16 29-36" class="sn-check"/></svg>';
const RING = '<svg class="sn-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17.5" pathLength="100"/></svg>';
const small = (file, name = '') => `<img src="${file}" alt="" draggable="false" decoding="sync" class="${name}">`;
const BALL = small(snowFile('ball'));
/** The button for the other page of the library shows what is there: blocks or friends. */
const PAGE = { blocks: small(snowFile('stone')), friends: small(snowFile('snowman')) };
const SWAP = '<svg class="sn-swap" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" class="sn-swap-back"/><path d="M18 27a15 15 0 0 1 26-5M46 37a15 15 0 0 1-26 5M45 12v11H34M19 52V41h11" class="sn-line" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const arrow = (turnBy) => `<svg viewBox="0 0 64 64" aria-hidden="true" style="transform:rotate(${turnBy}deg)"><path d="M24 14l18 18-18 18" class="sn-line" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const VIEWS = { left: [-1, 0, 180], right: [1, 0, 0], up: [0, -1, -90], down: [0, 1, 90] };

let saidIntro = false;
let saidMore = false;
let saidBuild = false;
let saidMany = false;
/** The screen before the island. The Home button goes there, also after a wish of Sỏi. */
let before = '#/';

/** On a high screen, the view moves when a hand is this near to the lower edge (pixels). */
const EDGE = 120;

const isBlock = (id) => THINGS[id]?.kind === 'block';
const middle = (SIZE - 1) / 2;
const thing = (id) => `snow.thing.${id === 'spruce' ? 'pine' : id}`;
const picture = (file, box) => {
  const img = el('img', { attrs: { src: file, alt: '', draggable: 'false', decoding: 'sync' } });
  if (box) for (const [k, v] of Object.entries(box)) img.style[k] = `calc(var(--t) * ${v.toFixed(4)})`;
  return img;
};

export function mount(screen) {
  if (getBackScreen() === HERE) setBackScreen(before);
  // The way here goes through the snow globe: first the child sees the own picture in the glass.
  const stage = bodyStage(screen, { glass: snowGlobe(), enter: whiteOut });
  let snow = askQuest(newDay(getSnow(), dayOf(new Date())));
  saveSnow(snow);

  const world = el('div', { class: 'sn-world' });
  const plate = el('canvas', { class: 'sn-land', attrs: { 'aria-hidden': 'true' } });
  const canvas = el('canvas', { class: 'sn-fx', attrs: { 'aria-hidden': 'true' } });
  const cards = el('div', { class: 'sn-cards' });
  const next = iconButton(arrow(0), 'snow.next', () => turnPage(), 'sn-next');
  const pageButton = iconButton('', 'snow.blocks', () => swapPage(), 'sn-page');
  const library = el('div', { class: 'sn-library', attrs: { 'aria-label': t('snow.library') } }, [pageButton, cards, next]);
  const modeButton = iconButton(BALL, 'snow.throw', () => setTool(tool === 'throw' ? 'hand' : 'throw'), 'sn-mode');
  const eraser = iconButton(ERASER, 'snow.erase', () => setTool(tool === 'erase' ? 'hand' : 'erase'), 'sn-erase');
  const daysButton = iconButton(small(snowFile('gift')), 'snow.days', () => showDays(), 'sn-days-btn');
  const edges = Object.keys(VIEWS).map((id) => el('span', { class: `sn-edge is-${id}`, html: arrow(VIEWS[id][2]) }));
  const arrows = Object.entries(VIEWS).map(([id, [x, y, by]]) => {
    const b = iconButton(arrow(by), `snow.view.${id}`, () => look(x * 1.6, y * 1.6), `sn-arrow is-${id}`);
    b.dataset.view = id;
    return b;
  });
  const top = el('div', { class: 'sn-top' }, [library, el('div', { class: 'sn-tools' }, [modeButton, eraser, daysButton])]);
  const over = el('div', { class: 'sn-hands', attrs: { 'aria-hidden': 'true' } });
  const scene = el('div', { class: 'sn-scene' }, [plate, world, canvas, ...edges, ...arrows, top, over]);
  stage.layer.append(scene);
  const fx = snowFx(canvas), island = snowView(plate);

  let alive = true;
  let mode = 'setup';
  let tool = 'hand';
  /** The block that a tap puts on the snow, when the child plays with touch. */
  let brush = null;
  /** The page of the library: friends or blocks. */
  let page = PAGES[0];
  /** The place of the presents, when it is open: { node, at }. */
  let days = null;
  /** How strongly the hands move the view in each direction. */
  let pushes = {};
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
    if (days) return snow.waiting ? ['snow.gift', byHand() ? 'snow.giftHand' : 'snow.giftTouch'] : ['snow.tomorrow'];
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

  /** A thing wakes: it dances for a moment, and it makes its sound. wait: milliseconds before it dances. */
  function wake(it, step = 0, wait = 0) {
    island.wake(it, 1, wait);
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
    fx.throwBall(from || { x: (end.x + size.W) / 3, y: size.H * 0.66 }, end, size.T * 0.19, () => land(hit, end));
  }
  function land(hit, p) {
    if (!alive) return;
    fx.splat(p.x, p.y, size.T * 0.2);
    fx.puff(p.x, p.y, size.T * 0.42);
    instruments.kit('tomLow', 0.35);
    instruments.kit('hihat', 0.5);
    if (hit) {
      island.hit(hit);
      if (CRUMBS[hit.id]) fx.crumbs(p.x, p.y, size.T * 0.2, CRUMBS[hit.id]);
    }
    const list = !hit ? [] : hit.rim ? [{ ...hit, step: 0 }] : chain(snow, hit.x, hit.y);
    scene.dataset.chain = String(list.length);
    if (list.length) dance(list, HIT_MS);
  }
  /** The things of a chain dance one after the other. An elephant throws the hit to a thing that is far away. */
  function dance(list, wait = 0) {
    for (const it of list) {
      later(it.step * STEP_MS, () => wake(it, it.step, it.step ? 0 : wait));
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

  // ---- The place of the presents ----

  /** The three pictures of a friend. The style file shows one of them. */
  const poses = (id) => ['a', 'b', 'c'].map((s) => el('img', { class: `is-${s}`, attrs: { src: snowFile(id, 'y', s), alt: '' } }));
  /** One round stage: an open present shows its friend, and a present that must wait has a lock. */
  function dayStage(n) {
    const id = snow.got[n], state = id ? 'got' : n < snow.got.length + snow.waiting ? 'ready' : 'locked';
    const show = id ? poses(id) : [el('img', { attrs: { src: snowFile('gift'), alt: '' } })];
    const stand = el('span', { class: 'sn-day-thing' }, show);
    if (state === 'locked') stand.append(el('img', { class: 'sn-day-lock', attrs: { src: snowFile('lock'), alt: '' } }));
    const node = el('button', { class: `sn-day is-${state}`, dataset: { n: String(n + 1), hold: `present-${n}` }, attrs: { type: 'button', 'aria-label': `${n + 1}. ${t(id ? thing(id) : 'snow.thing.gift')}` } }, [
      el('img', { class: 'sn-day-podium', attrs: { src: snowFile('podium'), alt: '' } }), stand, el('span', { class: 'sn-day-number', text: String(n + 1) }), ...(id ? [el('span', { class: 'sn-day-mark', html: CHECK })] : []),
    ]);
    node.choose = () => {
      if (opening) return;
      busy();
      if (state === 'ready') { open(); return; }
      node.classList.remove('is-shaking');
      void node.offsetWidth;
      node.classList.add('is-shaking');
      if (id) { instruments.key('musicbox', SCALE[4]); if (!talking) say([thing(id), `snow.fun.${id}`]); } else { sfx.pebble(); if (!talking) say(['snow.tomorrow']); }
    };
    onTap(node, node.choose);
    return node;
  }
  /** Show the presents. at: the number of the one in the middle, from 0. */
  function showDays(at = Math.min(snow.got.length, GIFTS.length - 1), quiet = false) {
    if (!size || opening) return;
    if (!days) {
      const move = (by, name) => {
        const b = iconButton(arrow(by < 0 ? 180 : 0), name, () => { sfx.flip(); busy(); turnDays(by); }, `sn-day-arrow is-${by < 0 ? 'left' : 'right'}`);
        Object.assign(b, { choose: () => turnDays(by), again: true });
        return b;
      };
      const leave = () => { sfx.flip(); busy(); hideDays(); instruct(); };
      const close = iconButton(small(snowFile('tree')), 'snow.island', leave, 'sn-day-close');
      close.choose = leave;
      const row = el('div', { class: 'sn-day-row' });
      const node = el('div', { class: 'sn-days' }, [
        el('img', { class: 'sn-cliffs is-left', attrs: { src: snowFile('cliffs'), alt: '' } }), el('img', { class: 'sn-cliffs is-right', attrs: { src: snowFile('cliffs'), alt: '' } }),
        el('p', { class: 'sn-day-count' }, [el('img', { attrs: { src: snowFile('gift'), alt: '' } }), el('span', { text: '' })]), row, move(-1, 'snow.view.left'), move(1, 'snow.view.right'), close,
      ]);
      for (const [k, b] of node.querySelectorAll('.icon-btn').entries()) b.dataset.hold = `button-${k}`;
      for (const k of kids.values()) { k.carry?.back(); k.carry = null; k.hold = null; }
      choose(null);
      days = { node, row, at: 0 };
      scene.insertBefore(node, over);
      scene.classList.add('is-days');
      if (!quiet) { sfx.flip(); instruct(); say([...howTo(), ...(snow.waiting ? [] : wish())]); }
    }
    days.at = at;
    turnDays(0);
  }
  function turnDays(by) {
    days.at = Math.min(GIFTS.length - 1, Math.max(0, days.at + by));
    days.row.replaceChildren(...[-1, 0, 1].map((d) => (GIFTS[days.at + d] ? dayStage(days.at + d) : el('span', { class: 'sn-day is-none' }))));
    days.node.querySelector('.sn-day-count span').textContent = `${snow.got.length} / ${GIFTS.length}`;
    const [left, right] = days.node.querySelectorAll('.sn-day-arrow');
    left.classList.toggle('is-hidden', days.at === 0);
    right.classList.toggle('is-hidden', days.at === GIFTS.length - 1);
    rects = null;
  }
  function hideDays() {
    days?.node.remove();
    days = null;
    scene.classList.remove('is-days');
    rects = null;
  }

  /** Open a present: it shakes, the dark shape of the new friend shows, and then the friend dances on its stage. */
  async function open(gift = topAt(snow, FIXED.gift.x, FIXED.gift.y)) {
    if (opening || !snow.waiting) return;
    busy();
    showDays(snow.got.length, true);
    opening = true;
    const r = openGift(snow), stand = days.row.children[1], quick = matchMedia('(prefers-reduced-motion: reduce)').matches;
    snow = askQuest(r.snow);
    keep();
    days.node.classList.add('is-opening');
    sfx.star();
    const wait = (ms) => new Promise((done) => { setTimeout(done, quick ? Math.min(ms, 200) : ms); });
    for (let n = 0; n < 5; n++) later(n * 170, () => instruments.kit('tomLow', 0.2 + n * 0.08));
    await wait(SHAKE_MS);
    if (!alive) return;
    const friend = el('span', { class: 'sn-day-thing is-shape' }, poses(r.id));
    const flash = el('span', { class: 'sn-day-flash' }), words = el('div', { class: 'sn-day-words' }, [el('p', { class: 'sn-got-name', text: t(thing(r.id)) }), el('p', { class: 'sn-got-fun', text: t(`snow.fun.${r.id}`) })]);
    stand.querySelector('.sn-day-thing').replaceWith(friend);
    days.node.append(flash);
    sfx.up();
    await wait(SHAPE_MS);
    if (!alive) return;
    friend.classList.remove('is-shape');
    flash.remove();
    days.node.append(words);
    days.node.querySelector('.sn-day-count span').textContent = `${snow.got.length} / ${GIFTS.length}`;
    const b = friend.getBoundingClientRect(), s = scene.getBoundingClientRect(), mid = { x: b.left - s.left + b.width / 2, y: b.top - s.top + b.height * 0.6 };
    fx.papers(mid.x, mid.y, b.width * 0.16, PAPER);
    fx.sparkle(mid.x, mid.y, 24, b.width * 0.3);
    instruments.kit('crash', 0.4);
    talking++;
    await answer('snow', true, friend, ['snow.got', thing(r.id), `snow.fun.${r.id}`]);
    talking--;
    if (!alive) return;
    opening = false;
    hideDays();
    draw();
    page = 'friends';
    drawCards(r.id);
    if (gift) island.land(gift);
    // In front of the camera, the new thing goes into the hand of the child that is there.
    const kid = byHand() && [...kids.values()].find((k) => k.at && !k.carry);
    if (kid && tool === 'hand') kid.carry = carry(r.id);
    instruct();
    say(kid ? ['snow.putHand'] : howTo().slice(-1));
  }

  // ---- To take a thing and to put it down ----

  /** A thing in a hand or under a finger. from: its cell on the island, or null for a new thing. */
  function carry(id, way = 'x', from = null) {
    const ghost = el('div', { class: 'sn-ghost' }, [picture(snowFile(id, way), pictureBox(id))]);
    scene.append(ghost);
    const c = { id, look: way, from, to: null, no: null, since: performance.now() };
    carries.add(c);
    scene.classList.add('is-carrying');
    const end = () => {
      ghost.remove();
      carries.delete(c);
      scene.classList.toggle('is-carrying', carries.size > 0);
    };
    /** The island shows the thing at its cell. Over the library, the thing is at the hand. */
    c.move = (p, inBox = false) => {
      const at = toIsland(p);
      ghost.style.transform = `translate(${p.x}px, ${p.y}px)`;
      ghost.classList.toggle('is-hidden', !inBox);
      c.to = c.no = null;
      if (inBox) return;
      c.to = dropAt(snow, at.x, at.y, isBlock(id) ? REACH.block : REACH.thing);
      // The hand stays where it put the last block down: the next block goes on the top of it.
      if (!c.to && c.over) {
        const { x, y } = c.over, foot = toScreen(x, y), h = heightFor(snow, x, y);
        if (h > 0 && Math.abs(at.x - foot.x) < 0.5 && at.y < foot.y + CELL_H / 2 && at.y > toScreen(x, y, h).y) c.to = { x, y, h };
      }
      if (!c.to) c.no = blockedAt(snow, at.x, at.y);
      else if (isLine(id)) c.to.look = from ? way : turnFor(snow, c.to.x, c.to.y);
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
      onMove: (x, y) => c.move(inStage(x, y), overLibrary(x, y)),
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
    cards.replaceChildren(...owned(snow, page).map((id) => card(id, id === fresh)));
    cards.scrollLeft = 0;
    const other = page === 'blocks' ? 'friends' : 'blocks';
    pageButton.innerHTML = PAGE[other] + SWAP;
    pageButton.setAttribute('aria-label', t(`snow.${other}`));
    library.dataset.page = page;
    choose(null);
    fitCards();
    rects = null;
  }
  /** Change between the friends and the blocks. */
  function swapPage() {
    page = page === 'blocks' ? 'friends' : 'blocks';
    busy();
    sfx.flip();
    drawCards();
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
    drawTools();
    instruct();
    say(howTo());
  }
  /** The two buttons show what comes next: with the eraser or with a new thing in the hand, the mitten makes the hand free. */
  let shown = '';
  function drawTools() {
    const full = [...kids.values()].some((k) => k.carry && !k.carry.from), now = `${tool} ${full}`;
    if (now === shown) return;
    shown = now;
    for (const [node, id, icon] of [[modeButton, 'throw', BALL], [eraser, 'erase', ERASER]]) {
      const free = tool === id || (id === 'erase' && full);
      node.innerHTML = free ? mitten(1) : icon;
      node.setAttribute('aria-label', t(free ? 'snow.build' : `snow.${id}`));
    }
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
    const T = Math.min(200, Math.max(94, Math.min((f.W - x0) / 13.5, (f.H - y0) / 5.8)));
    const was = size;
    // On a wide screen the library is at the very top, and a hand must get there.
    size = { W: f.W, H: f.H, T, x0, y0: f.safe.y0, under: y0, handTop: scene.classList.contains('is-wide') ? 0 : f.safe.y0, center: { x: (x0 + f.W) / 2, y: (y0 + f.H) / 2 + T * 0.15 } };
    size.far = { x: Math.max(0, 12.2 - (f.W - x0) / 2 / T), up: Math.max(0, 8.1 - (size.center.y - y0) / T), down: Math.max(0, 7.1 - (f.H - size.center.y) / T) };
    if (!was || was.W !== f.W || was.H !== f.H) fitCards();
    if (!was || was.T !== T) { scene.style.setProperty('--t', `${T}px`); rects = null; }
    if (!was || was.W !== f.W || was.H !== f.H) {
      // The first view: the tree and the presents, and on a high screen also the house. The arrow at the bottom does not cover the presents.
      if (!was) {
        const high = (f.H - y0) / T, gift = toScreen(FIXED.gift.x, FIXED.gift.y).y - (f.H - EDGE - size.center.y) / T;
        aim = { x: f.W < f.H * 0.7 ? -0.3 : 0, y: Math.max(high > 5.6 ? -0.95 : -0.3, f.W < f.H ? gift : -1) };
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
  scene.dataset.own = '';
  scene.addEventListener('pointerdown', (e) => {
    if (press || e.button > 0 || !size || mode === 'setup') return;
    if (e.target.closest('.sn-top, .sn-arrow, .sn-wish, .sn-days')) {
      if (!e.target.closest('[data-pad], button')) screen.miss(e);
      return;
    }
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
      press.carry.move(p, overLibrary(e.clientX, e.clientY));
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
    if (days) {
      // The buttons are over the presents.
      rects = ['.icon-btn', '.sn-day'].flatMap((kind) => [...days.node.querySelectorAll(`${kind}[data-hold]:not(.is-hidden)`)]).map((b) => ({ key: b.dataset.hold, box: box(b), choose: b.choose, again: b.again, node: b }));
      return rects;
    }
    rects = [{ key: 'mode', node: modeButton, box: box(modeButton), choose: () => setTool(tool === 'throw' ? 'hand' : 'throw') }, { key: 'erase', node: eraser, box: box(eraser), choose: (k) => (k?.carry && !k.carry.from ? freeHand(k) : setTool(tool === 'erase' ? 'hand' : 'erase')) }, { key: 'days', node: daysButton, box: box(daysButton), choose: () => showDays() }];
    if (wishNode && tool === 'hand') rects.push({ key: 'wish', box: box(wishNode), choose: goPlay, need: HOLD.leave });
    if (tool !== 'hand') return rects;
    rects.push({ key: 'next', node: next, box: box(next), choose: turnPage, again: true, shelf: true }, { key: 'page', node: pageButton, box: box(pageButton), choose: swapPage, shelf: true });
    for (const node of cards.children) {
      const r = node.getBoundingClientRect(), mid = (r.left + r.right) / 2;
      if (mid > lib.left && mid < next.getBoundingClientRect().left) rects.push({ key: `card-${node.dataset.thing}`, node, box: box(node), id: node.dataset.thing });
    }
    rects.push({ key: 'library', box: box(library), library: true });
    return rects;
  }

  /** A new thing goes back to the library, and the hand is free. */
  function freeHand(k) {
    k.carry?.away();
    k.carry = null;
    instruct();
  }
  const inside = ({ box: b }, { x, y }) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;

  /** What is under the hand: { key, need, choose, wake, it }. */
  function under(k, now) {
    if (opening) return null;
    const { x, y } = k.at, hit = buttons(now).filter((b) => inside(b, k.at)), b = hit.find((q) => !q.library);
    // The library is the box for a thing that comes from the island. Such a thing must first leave it.
    if (k.carry) {
      const box = hit.some((q) => q.library || q.id || q.shelf);
      if (!box) k.carry.out = true;
      if (box && k.carry.from) return k.carry.out ? { key: 'away', need: HOLD.button, choose: () => freeHand(k) } : null;
      if (b?.id && b.id === k.carry.id) return null;
    }
    // With a thing in the hand, the child can take a different thing.
    if (b?.id) return { key: b.key, need: HOLD.button, choose: () => { sfx.pebble(); busy(); k.carry?.away(); k.last = ''; k.carry = carry(b.id); if (!talking) say(firstBlock(b.id) || (snow.got.length < 3 ? ['snow.putHand'] : [thing(b.id)])); } };
    if (b) return { key: b.key, need: b.need || HOLD.button, choose: () => b.choose(k), again: b.again };
    if (hit.length || days) return null;
    if (k.carry) {
      const { to, id, from } = k.carry;
      // A hand that stays where it took the thing does not put it down again. A button of a remote does.
      if (!k.carry.moved && Math.hypot(x - k.carry.start.x, y - k.carry.start.y) >= size.T * 0.6) k.carry.moved = true;
      if (!to) return null;
      const cell = `${to.x},${to.y}`, { moved } = k.carry;
      if (from) return { key: `${moved ? 'cell' : 'wait'}-${cell}`, need: moved ? HOLD.put : Infinity, choose: () => { k.carry.drop(); k.carry = null; k.hold = { on: `thing-${cell}`, held: 0, done: true }; } };
      // The next thing comes into the hand at once. A tower grows more slowly than a wall. A friend waits until the hand moves.
      return { key: `${moved ? 'cell' : 'wait'}-${cell},${to.h}`, need: !moved ? Infinity : !isBlock(id) ? HOLD.put : k.last === cell ? HOLD.higher : HOLD.block, choose: () => {
        k.carry.drop();
        k.last = cell;
        k.carry = carry(id);
        Object.assign(k.carry, { start: { ...k.at }, moved: isBlock(id), out: true, over: isBlock(id) ? to : null });
        k.hold = null;
        if (!saidMany && !isBlock(id) && !talking) { saidMany = true; say(['snow.freeHand']); }
      } };
    }
    const at = toIsland(k.at), it = thingAt(snow, at.x, at.y);
    if (!it) return null;
    const key = `thing-${it.x},${it.y}`;
    if (tool === 'erase') return THINGS[it.id] ? { key: `${key},${it.h}`, it, need: HOLD.erase, choose: () => erase(it) } : null;
    if (tool === 'throw') return { key, it, need: HOLD.aim, choose: () => toss(k), quiet: true };
    if (it.id === 'gift') return { key, it, wake: true, need: HOLD.button, choose: () => open(it) };
    return { key, it, wake: true, need: HOLD.pick, choose: THINGS[it.id] ? () => { k.carry = pick(it); } : null };
  }
  const toss = (k) => throwAt({ ...k.at }, { x: (k.at.x + size.W / 2) / 2 + (k.side === 'right' ? -1 : 1) * size.W * 0.08, y: size.H * 0.66 });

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
      k.carry.move(k.at, !days && buttons(now).some((b) => inside(b, k.at)));
    }
    const on = under(k, now), need = on?.need || Infinity;
    k.on = on;
    k.hold = holdOn(k.hold, on?.key || null, f.dt, on?.choose ? need : Infinity);
    pushView(k, f, now);
    // A friend wakes when the hand comes over it.
    if (on?.wake && !k.hold.woke && k.hold.held > 0.12) { k.hold.woke = true; busy(); rouse(on.it); name(on.it.id); }
    // The button for more cards works again and again while the hand stays on it.
    if (k.hold.chosen) { on.choose(); if (on.again) k.hold = null; }
    const part = on?.choose && !on.quiet && k.hold && !k.hold.done ? Math.max(0, (k.hold.held / need - 0.15) / 0.85) : 0;
    k.node.style.setProperty('--p', String(Math.round(part * 100)));
    k.node.style.transform = `translate(${k.at.x}px, ${k.at.y}px)`;
    k.node.classList.toggle('is-left', k.side === 'left');
    k.node.classList.toggle('is-on', Boolean(on));
    k.trail += f.dt;
    if (tool !== 'throw' && k.trail > 0.05) { k.trail = 0; fx.sparkle(k.at.x, k.at.y + size.T * 0.22, 1, size.T * 0.16); }
  }

  /** Near an edge of the screen, the hand moves the view. A hand that comes up from below must first be in the free middle. */
  function pushView(k, f, now) {
    if (days || opening) return;
    const push = edgePush(k.at, { x0: size.x0, y0: size.under, x1: size.W, y1: size.H }), button = buttons(now).some((b) => inside(b, k.at));
        // A hand on a thing near the edge can take it. The view moves only when the hand is at the very edge.
    const calm = k.on?.it && Math.max(Math.abs(push.x), Math.abs(push.y)) < 0.5;
    if (button || calm || (!push.x && !push.y)) { k.free = true; k.edge = 0; return; }
    if (!k.free) return;
    k.edge = (k.edge || 0) + f.dt;
    if (k.edge < HOLD.view) return;
    look(push.x * f.dt * VIEW_SPEED, push.y * f.dt * VIEW_SPEED * 0.75);
    busy();
    for (const [id, [x, y]] of Object.entries(VIEWS)) pushes[id] = Math.max(pushes[id] || 0, push.x * x + push.y * y);
  }
  /** The card or the button under a hand glows. */
  let glowing = [];
  function drawGlow(now) {
    const next = opening ? [] : buttons(now).filter((b) => b.node && [...kids.values()].some((k) => k.at && inside(b, k.at))).map((b) => b.node);
    for (const node of glowing) if (!next.includes(node)) node.classList.remove('is-near');
    for (const node of next) node.classList.add('is-near');
    glowing = next;
  }
  /** Light arrows at the edges show where the view goes. */
  function drawEdges() {
    for (const node of edges) {
      const id = Object.keys(VIEWS)[edges.indexOf(node)], on = String(arrows.find((b) => b.dataset.view === id).classList.contains('is-hidden') ? 0 : Math.min(1, Math.round((pushes[id] || 0) * 10) / 5));
      if (node.dataset.on !== on) { node.dataset.on = on; node.style.opacity = on; }
    }
    pushes = {};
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
  const chimney = toScreen(AROUND[0].x - 0.95, AROUND[0].y + 0.34);
  chimney.y -= 3.7 * UP;
  /** The island lives: a friend moves a little, and smoke comes out of the house. */
  function live(now) {
    if (now > aloneAt) {
      const friend = aloneAt && island.someFriend(Math.random);
      if (friend) island.wake(friend, 0.4);
      aloneAt = now + ALONE_MS[0] + Math.random() * (ALONE_MS[1] - ALONE_MS[0]);
    }
    if (now > smokeAt) { smokeAt = now + 480; const p = toStage(chimney); fx.smoke(p.x, p.y, size.T * 0.13); }
  }

  /** The things under the hands and under a finger get a white line. */
  const marks = () => (days ? [] : [...[...kids.values()].filter((k) => k.at && !k.carry).map((k) => k.on?.it), press && !press.carry ? press.it : null].filter(Boolean));

  stage.onFrame((f) => {
    if (!alive) return;
    const now = performance.now();
    measure(f, now);
    const ease = 1 - Math.exp(-f.dt * 9);
    view = { x: view.x + (aim.x - view.x) * ease, y: view.y + (aim.y - view.y) * ease };
    world.style.transform = `translate(${(size.center.x - view.x * size.T).toFixed(1)}px, ${(size.center.y - view.y * size.T).toFixed(1)}px)`;
    island.frame({ now, T: size.T, to: toStage, snow, drops: [...carries].filter((c) => c.to || c.no).map((c) => ({ id: c.id, look: c.look, since: c.since, ...(c.to || c.no), no: !c.to })), marks: marks() });
    // The island is at its place when the setup ends. The hands play a moment later.
    scene.classList.add('is-on');
    if (mode === 'setup') return;
    if (byHand()) {
      const here = f.paused ? [] : f.players.filter((p) => p.present);
      for (const p of here) hands(kidOf(p.id), p, f, now);
      for (const k of kids.values()) if (!here.some((p) => p.id === k.id)) hands(k, {}, f, now);
      drawEdges();
      drawGlow(now);
      drawTools();
    }
    live(now);
    fx.frame(f.dt);
    scene.dataset.carry = [...carries].map((c) => c.id).join(' ');
    if (talking || carries.size) busy();
    else if (now - lastAt > HELP_MS && helps < HELPS && !f.paused) { helps++; busy(); say(helps === 2 && byHand() && !days ? ['snow.edgeHand'] : [...howTo(), ...wish()]); }
  });

  draw();
  drawCards();
  stage.ready.then(async (m) => {
    if (!alive) return;
    mode = m;
    scene.dataset.tool = tool;
    scene.dataset.mode = mode;
    stage.root.classList.toggle('is-small-camera', byHand());
    // Sỏi waits at the tree, and jumps.
    island.wake(topAt(snow, FIXED.soi.x, FIXED.soi.y));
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
    if (mode !== 'setup') goOut(plate);
    stage.stop();
  };
}
