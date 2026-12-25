// Move game: Cây mai Tết (The Tết mai tree). It is open only near Tết (js/logic/season.js). When the calendar at the house shows a
// different day (js/core/clock.js), the calendar in the game also turns its pages, and the tree changes from day to day.
//
// In front of the camera, both hands take the leaves off the tree: a leaf stays in the hand, gets longer, and goes off. More
// children can help. Then a hand takes water out of the jar and gives it to the tree. The buds grow with the real days until
// Tết, and each water brings a visitor or a thing for the tree. At Tết each touch opens a flower with its note.
//
// With no camera, the child does the same with a finger, or with the finger of a controller. A tap also does each thing.
// The rules are in js/logic/tet.js, and the picture is in js/core/tet-view.js.

import { t } from '../core/i18n.js';
import { speakAll } from '../core/speech.js';
import { sfx, instruments, bleat, SCALE } from '../core/sound.js';
import { el, answer, onTap, wait } from '../core/ui.js';
import { bodyStage } from '../core/bodystage.js';
import { getTet, saveTet } from '../core/state.js';
import { today as dayNow, travels, travelTo } from '../core/clock.js';
import { loadWorldData, worldFile } from '../core/scene.js';
import { tetView } from '../core/tet-view.js';
import { pointers, followHand, holdOn } from '../logic/snow.js';
import { addDays } from '../logic/season.js';
import {
  SPOTS, POURS, SONG, PULL, VISITORS, THINGS, treeOf, keepTree, timeGoes, hasTomorrow, dayFor, leavesLeft, pull, water, wantsWater, ripe, openBud, allOpen,
  guests, toHang, hang, phase, nearest, byDistance,
} from '../logic/tet.js';

const file = (name) => worldFile(`tet-${name}`);
const LOST_MS = 350;
/** Sỏi says again what to do when the child does nothing for this time, but not more than HELPS times. */
const HELP_MS = 15000;
const HELPS = 3;
const NAME_MS = 2600;
/** A tap pulls the leaf for this time. The dipper needs this time to fly to the tree, and to give its water. */
const TAP_PULL_MS = 280;
const FLY_MS = 520;
const POUR_MS = 950;
/** In front of the camera, a thing hangs when the hand stays at the tree for this time (seconds). */
const HANG_S = 0.55;
/** A page of the calendar flies away for this time, and Sỏi speaks when no page turns for the second time. */
const PAGE_MS = 650;
const QUIET_MS = 900;
/** So many things show at one time. The others come when there is a place. */
const TRAY = 2;
/** On a tall screen, the small camera picture is this part of the height (--small in css/tet.css). */
const SMALL_CAMERA = 0.2;
/** How near a hand must be, in units of the tree (the pot is about 1 wide). */
const REACH = { leaf: 0.3, bud: 0.27, tree: 0.6 };

const DROP = '<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 2C16 9 21 14 21 20a9 9 0 0 1-18 0C3 14 8 9 12 2z"/><path class="tt-drop-shine" d="M7.5 19a4.6 4.6 0 0 0 3.6 5"/></svg>';

let saidIntro = false;

export function mount(screen) {
  const stage = bodyStage(screen), trip = travels();
  let today = dayNow(), tree = treeOf(getTet(), today, trip);
  const day = () => dayFor(today);

  const yard = el('img', { class: 'tt-yard', attrs: { alt: '', draggable: 'false' } });
  const canvas = el('canvas', { class: 'tt-land', attrs: { 'aria-hidden': 'true' } });
  const places = el('div', { class: 'tt-places' });
  const number = el('span', { class: 'tt-number' });
  const calendar = el('button', { class: 'tt-calendar', attrs: { type: 'button', 'aria-label': t('tet.calendar') } }, [el('img', { attrs: { src: file('calendar'), alt: '', draggable: 'false' } }), number]);
  onTap(calendar, () => tapCalendar());
  const count = el('span', { class: 'tt-count', attrs: { 'aria-hidden': 'true' } }, [el('img', { attrs: { alt: '' } }), el('b')]);
  const top = el('div', { class: 'tt-top' }, [calendar, count]);
  const drops = el('span', { class: 'tt-drops', attrs: { 'aria-hidden': 'true' }, html: DROP.repeat(POURS) });
  const tray = el('div', { class: 'tt-tray' });
  const scene = el('div', { class: 'tt-scene' }, [yard, canvas, places, top, drops, tray]);
  stage.layer.append(scene);

  let view = null;
  let alive = true;
  let mode = 'setup';
  let talking = 0;
  let namedAt = 0;
  let lastAt = performance.now();
  let helps = 0;
  let pours = 0;
  /** A story runs now: the visitors that come, or the feast. The child can still touch the tree. */
  let story = false;
  let size = null;
  /** The hands and the fingers on the tree. */
  const grips = new Map();
  /** The leaves that a tap pulls, and the dippers in the air. */
  let tugs = [], dippers = [];
  /** The things that fly to the tree after a tap. */
  let flights = [];

  // ---- Words ----

  const byHand = () => mode === 'camera';
  async function say(items) {
    talking++;
    await speakAll(items);
    talking--;
  }
  const now = () => performance.now();
  const busy = () => { lastAt = now(); };
  function daysText() {
    const { left } = day();
    return left > 1 ? { key: 'tet.days', params: { n: left } } : left === 1 ? 'tet.oneDay' : left === 0 ? 'tet.today' : 'tet.after';
  }
  function sayDays() { sfx.flip(); busy(); if (!talking) say([daysText()]); }
  /** On a different day of the calendar, a page can turn when the leaves are off. */
  const canTurn = () => trip && !story && !leavesLeft(tree) && hasTomorrow(today);
  const tapCalendar = () => (canTurn() ? turnPage() : sayDays());
  let quiet = 0;
  /** A page goes off the calendar: it is the next day, and the tree changes. */
  function turnPage() {
    busy();
    sfx.flip();
    const old = el('span', { class: 'tt-number is-off', text: number.textContent });
    calendar.append(old);
    setTimeout(() => old.remove(), PAGE_MS);
    pours = 0;
    today = addDays(today, 1);
    travelTo(today);
    change(timeGoes(tree, today));
    for (const id of guests(tree)) view.wake(id, now());
    view.shake(0.35);
    instruments.key('musicbox', SCALE[Math.max(0, 8 - Math.max(0, day().left)) % SCALE.length]);
    clearTimeout(quiet);
    quiet = setTimeout(async () => {
      if (!alive || story) return;
      if (day().left === 0) { sfx.star(); const c = view.crown(); view.petals(c.x, c.y, 12, 1); }
      await say([daysText()]);
      if (alive && !story) instruct();
    }, QUIET_MS);
  }
  function howTo() {
    const way = byHand() ? 'Hand' : 'Touch';
    return {
      leaves: [`tet.pull${way}`], water: [`tet.water${way}`], hang: [`tet.hang${way}`], open: ['tet.open'], full: ['tet.play'], rest: [canTurn() ? 'tet.turnPage' : 'tet.tomorrow'],
    }[phase(tree, day())];
  }
  function instruct(speak = true) {
    screen.setInstruction(howTo());
    if (speak && !talking) say(howTo());
  }
  /** Say a short line, but not when Sỏi speaks and not too often. */
  function tell(key) {
    if (talking || now() - namedAt < NAME_MS) return;
    namedAt = now();
    say([key]);
  }

  // ---- The tree ----

  function change(next) {
    tree = next;
    saveTet(keepTree(getTet(), today, tree, trip));
    draw();
  }
  /** The parts of the screen that show the numbers and the things. */
  function draw() {
    const what = phase(tree, day()), { left } = day();
    scene.dataset.phase = what;
    scene.dataset.left = String(leavesLeft(tree));
    scene.dataset.open = String(tree.open.length);
    number.textContent = left > 0 ? String(left) : '';
    calendar.classList.toggle('is-tet', left <= 0);
    calendar.classList.toggle('is-next', canTurn() && ['rest', 'full'].includes(what));
    scene.dataset.day = today;
    const leaves = what === 'leaves', flowers = !leaves && tree.open.length > 0;
    count.classList.toggle('is-hidden', !leaves && !flowers);
    const picture = file(leaves ? 'one-1' : 'flower');
    if (count.dataset.picture !== picture) { count.dataset.picture = picture; count.firstChild.src = picture; }
    count.lastChild.textContent = String(leaves ? leavesLeft(tree) : tree.open.length);
    drops.classList.toggle('is-hidden', !wantsWater(tree, day()) || what === 'leaves');
    drops.querySelectorAll('svg').forEach((d, i) => d.classList.toggle('is-full', i < pours));
    drawTray();
    drawPlaces();
  }
  function drawTray() {
    const wait = toHang(tree).filter((id) => ![...grips.values()].some((k) => k.carry?.id === id) && !flights.some((f) => f.id === id) && !hidden.has(id)).slice(0, TRAY);
    for (const b of [...tray.children]) if (!wait.includes(b.dataset.thing)) b.remove();
    for (const id of wait) {
      if (tray.querySelector(`[data-thing="${id}"]`)) continue;
      const b = el('button', { class: 'tt-thing', dataset: { thing: id, pad: '' }, attrs: { type: 'button', 'aria-label': t(`tet.thing.${id}`) } }, [el('img', { attrs: { src: file(id), alt: '', draggable: 'false' } })]);
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flyUp(id, middle(b)); } });
      tray.append(b);
    }
  }
  /** Gifts that did not show yet: they come one after the other. */
  const hidden = new Set();

  /** The parts that take the controller and the keyboard: the leaves or the buds, the jar, and the visitors. */
  function drawPlaces() {
    if (!view || !size) return;
    const what = phase(tree, day()), open = ripe(tree), list = [];
    const at = (key, x, y, label, r = 40) => list.push({ key, x, y, label, r });
    const showSpot = (i) => (what === 'leaves' ? !tree.pulled.includes(i) : open.includes(i) || tree.open.includes(i));
    view.points().forEach((p, i) => { if (showSpot(i)) at(`spot-${i}`, p.x + Math.sin(p.turn) * view.U * 0.2, p.y - Math.cos(p.turn) * view.U * 0.2, t(what === 'leaves' ? 'tet.leaf' : 'tet.flower')); });
    if (what !== 'leaves') { const m = view.middleOf('jar', 0); at('jar', m.x, m.y, t('tet.jar'), m.r); }
    for (const id of ['soi', ...guests(tree)]) if (!['butterfly', 'dragonfly'].includes(id)) { const m = view.middleOf(id, 0); at(`guest-${id}`, m.x, m.y, id === 'soi' ? t('soi.name') : t(`tet.guest.${id}`)); }
    const old = new Map([...places.children].map((n) => [n.dataset.key, n]));
    for (const { key, x, y, label, r } of list) {
      const node = old.get(key) || el('span', { class: 'tt-place', dataset: { key, pad: '' }, attrs: { role: 'button', tabindex: '0' } });
      old.delete(key);
      node.setAttribute('aria-label', label);
      Object.assign(node.style, { left: `${x - r}px`, top: `${y - r}px`, width: `${r * 2}px`, height: `${r * 2}px` });
      node.at = { x, y };
      if (!node.isConnected) places.append(node);
    }
    for (const node of old.values()) node.remove();
  }
  places.addEventListener('keydown', (e) => {
    if (!e.target.at || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    tap(e.target.at);
  });

  // ---- The leaves ----

  const hasLeaf = (i) => !tree.pulled.includes(i) && !tugs.some((g) => g.i === i);
  function snap(i, at) {
    if (tree.pulled.includes(i)) return;
    busy();
    const friend = view.hiddenAt(i);
    view.drop(i, at, now());
    view.sparkle(at.x, at.y, 5, 0.22, 'light');
    sfx.snap();
    change(pull(tree, i));
    const left = leavesLeft(tree);
    instruments.trung(SCALE[(SPOTS - left) % 5 + 3], 0.5);
    if (friend) { view.arrive(friend, now()); namedAt = 0; tell(`tet.guest.${friend}`); }
    else if (left === SPOTS / 2) tell('tet.half');
    else if (left === 5) tell('tet.few');
    if (!left) bare();
  }
  /** The tree has no leaves. A child who is quick can give it water while Sỏi speaks. */
  async function bare() {
    await wait(500);
    if (!alive) return;
    view.shake(0.6);
    await answer('tet', true, count, ['tet.bare']);
    if (alive && !story && !pours) instruct();
  }
  /** A tap pulls the leaf: the leaf goes a little to the side and off. */
  function tug(i, from) {
    const p = view.points()[i], way = p.turn + (from ? Math.sign(from.x - p.x) * 0.3 : 0);
    tugs.push({ i, at: now(), x: p.x, y: p.y, way });
    sfx.flip();
  }

  // ---- The water ----

  const jarTop = () => { const m = view.standing('jar'); return { x: m.x, y: m.y - view.U * m.s * 0.86 }; };
  const overTree = (p) => { const c = view.crown(), pot = view.potAt(); return Math.abs(p.x - c.x) < c.rx * 0.95 && p.y > c.y - c.ry * 1.3 && p.y < pot.y + view.U * 0.2; };
  /** A place over the pot, a little to the right, so that the water falls into the pot. */
  const pourAt = () => { const pot = view.potAt(); return { x: pot.x + view.U * 0.3, y: pot.y - view.U * 0.55 }; };
  function takeDipper(owner) {
    busy();
    sfx.up();
    instruments.kit('hihat', 0.3);
    const d = { ...jarTop(), tilt: 0, full: true, owner, state: owner ? 'held' : 'go', at: now(), from: jarTop() };
    dippers.push(d);
    return d;
  }
  function moveDippers(at) {
    for (const d of dippers) {
      const age = at - d.at;
      if (d.state === 'held') {
        const p = d.owner.at;
        if (!p) { back(d); continue; }
        d.x = p.x - view.U * 0.12; d.y = p.y;
        if (d.full && overTree(p)) start(d);
      } else if (d.state === 'go') {
        const q = Math.min(1, age / FLY_MS), to = pourAt(), e = q * q * (3 - 2 * q);
        d.x = d.from.x + (to.x - d.from.x) * e; d.y = d.from.y + (to.y - d.from.y) * e - Math.sin(q * Math.PI) * view.U * 0.4;
        if (q === 1) start(d);
      } else if (d.state === 'pour') {
        if (d.owner?.at) { d.x = d.owner.at.x - view.U * 0.12; d.y = d.owner.at.y; }
        d.tilt = Math.min(0.85, age / 180);
        if (age > 140 && at - (d.wetAt || 0) > 45) { d.wetAt = at; view.pour(d.x - view.U * 0.2, d.y + view.U * 0.04); }
        if (age > POUR_MS) { d.full = false; poured(); back(d); }
      } else if (d.state === 'back') {
        const q = Math.min(1, age / FLY_MS), to = jarTop();
        d.tilt *= 0.86;
        d.x = d.from.x + (to.x - d.from.x) * q; d.y = d.from.y + (to.y - d.from.y) * q - Math.sin(q * Math.PI) * view.U * 0.3;
        d.gone = q === 1;
      }
    }
    dippers = dippers.filter((d) => !d.gone);
  }
  function start(d) { d.state = 'pour'; d.at = now(); sfx.down(); for (let n = 0; n < 5; n++) wait(n * 130).then(() => { if (alive) instruments.key('musicbox', SCALE[8 - n]); }); }
  function back(d) { if (d.owner) { d.owner.carry = null; d.owner.over = 'jar'; } Object.assign(d, { state: 'back', at: now(), from: { x: d.x, y: d.y }, owner: null }); }
  function poured() {
    busy();
    view.nudge(view.potAt(), 0.5, 2.4);
    if (!wantsWater(tree, day())) { tell('tet.enough'); return; }
    if (story) return;
    pours++;
    instruments.trung(SCALE[2 + pours * 2], 0.8);
    draw();
    if (pours >= POURS) drink();
  }
  /** The tree drank its water: the buds grow, and the gifts come. */
  async function drink() {
    story = true;
    pours = 0;
    const r = water(tree, day());
    for (const g of r.gifts) hidden.add(g);
    change(r.tree);
    grow();
    await say(['tet.grow']);
    for (const g of r.gifts) {
      if (!alive) return;
      hidden.delete(g);
      if (VISITORS.includes(g)) { view.arrive(g, now()); sound(g); } else { sfx.happy(); }
      draw();
      await say([VISITORS.includes(g) ? `tet.guest.${g}` : `tet.thing.${g}`]);
    }
    if (!alive) return;
    await answer('tet', true, calendar, ripe(tree).length && !allOpen(tree) && day().left > 0 ? ['tet.early'] : []);
    story = false;
    if (alive) { draw(); instruct(); }
  }
  function grow() {
    sfx.happy();
    view.shake(0.5);
    view.points().forEach((p, i) => { if (i % 3 === 0) wait(i * 28).then(() => { if (alive) view.sparkle(p.x, p.y - view.U * 0.1, 3, 0.16); }); });
  }

  // ---- The flowers ----

  function open(i) {
    const next = openBud(tree, i);
    if (next === tree) return;
    busy();
    const p = view.points()[i], note = SONG[(next.open.length - 1) % SONG.length];
    change(next);
    instruments.trung(SCALE[note], 0.9);
    instruments.key('musicbox', SCALE[note]);
    view.sparkle(p.x, p.y - view.U * 0.12, 9, 0.26);
    view.petals(p.x, p.y, 2);
    view.nudge(p, 0.6, 0.5);
    if (allOpen(tree)) wait(700).then(bloomed);
    else if (!ripe(tree).length) wait(900).then(() => { if (alive && !story) instruct(); });
  }
  /** All the flowers are open: the feast. */
  async function bloomed() {
    if (!alive) return;
    story = true;
    view.shake(1);
    for (const id of ['soi', ...guests(tree)]) view.wake(id, now());
    for (let n = 0; n < 9; n++) wait(n * 420).then(() => { if (alive) { const c = view.crown(); view.petals(c.x, c.y, 7, 1.1); if (n % 2) for (const id of guests(tree)) if (Math.random() < 0.5) view.wake(id, now()); } });
    SONG.slice(24, 36).forEach((note, i) => wait(i * 190).then(() => { if (alive) instruments.key('musicbox', SCALE[note]); }));
    await answer('tet', true, calendar, ['tet.full']);
    story = false;
    if (alive) { draw(); instruct(false); }
  }
  let played = 0;
  function ring(i) {
    busy();
    const p = view.points()[i];
    instruments.key('musicbox', SCALE[SONG[played++ % SONG.length]]);
    view.nudge(p, 0.7, 0.45);
    view.petals(p.x, p.y, 1);
    view.sparkle(p.x, p.y - view.U * 0.1, 3, 0.18);
  }

  // ---- The visitors and the things ----

  function sound(id) {
    const note = { ladybug: 9, snail: 2, butterfly: 8, dragonfly: 7, mantis: 5, soi: 6 }[id];
    if (id === 'goat') bleat(0.5);
    else if (id === 'sparrow') [9, 10, 9, 10].forEach((n, i) => wait(i * 90).then(() => instruments.key('musicbox', SCALE[n])));
    else if (id === 'frog') [0, 1].forEach((n) => wait(n * 190).then(() => instruments.kit('tomLow', 0.5)));
    else if (id === 'rooster') [5, 7, 8, 6].forEach((n, i) => wait(i * 150).then(() => instruments.flute(SCALE[n])));
    else instruments.key('musicbox', SCALE[note ?? 5]);
  }
  function greet(id) {
    if (view.isAwake(id, now())) return;
    busy();
    view.wake(id, now());
    sound(id);
    if (id !== 'soi') tell(`tet.guest.${id}`);
  }
  const middle = (node) => { const r = node.getBoundingClientRect(), s = scene.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 }; };
  /** The thing goes to a place of the tree near the point. */
  function putUp(id, p) {
    const points = view.points().map((q) => ({ x: q.x, y: q.y + view.U * 0.2 })), near = byDistance(points, p), next = hang(tree, id, near[0], near);
    if (next === tree) return;
    busy();
    change(next);
    const at = view.hangPoint(next.hung[id]);
    view.nudge(at, 1.2, 0.6);
    view.sparkle(at.x, at.y + view.U * 0.25, 8, 0.24);
    sfx.happy();
    if (!story) wait(500).then(() => { if (alive && !story) instruct(); });
  }
  /** After a tap, the thing flies to a free place by itself. */
  function flyUp(id, from) {
    const c = view.crown(), n = THINGS.indexOf(id), to = { x: c.x + (((n * 3) % 7) / 6 - 0.5) * 1.5 * c.rx, y: c.y + (((n * 5) % 7) / 6 - 0.4) * 1.1 * c.ry };
    flights.push({ id, from, to, at: now(), x: from.x, y: from.y });
    sfx.up();
    drawTray();
  }
  function moveFlights(at) {
    for (const f of flights) {
      const q = Math.min(1, (at - f.at) / FLY_MS), e = q * q * (3 - 2 * q);
      f.x = f.from.x + (f.to.x - f.from.x) * e; f.y = f.from.y + (f.to.y - f.from.y) * e;
      f.gone = q === 1;
    }
    const done = flights.filter((f) => f.gone);
    flights = flights.filter((f) => !f.gone);
    for (const f of done) putUp(f.id, f);
  }

  // ---- A hand or a finger ----

  let rects = [], rectsAt = 0;
  /** The things in the tray and the buttons, for a hand in front of the camera. */
  function nodes(at) {
    if (at - rectsAt > 300) {
      rectsAt = at;
      const s = scene.getBoundingClientRect();
      rects = [...tray.children, calendar].map((node) => { const r = node.getBoundingClientRect(); return { node, x0: r.left - s.left - 14, y0: r.top - s.top - 14, x1: r.right - s.left + 14, y1: r.bottom - s.top + 14 }; });
    }
    return rects.filter((r) => r.node.isConnected);
  }
  const inside = (r, p) => p.x > r.x0 && p.x < r.x1 && p.y > r.y0 && p.y < r.y1;

  /** What is at a point of the screen? Returns { key, do(grip) }. A finger taps the buttons itself, and a hand holds still on them. */
  function under(p, at, hand) {
    const points = view.points(), U = view.U, tip = points.map((q) => ({ x: q.x + Math.sin(q.turn) * U * 0.16, y: q.y - Math.cos(q.turn) * U * 0.16 }));
    const found = nodes(at).filter((r) => inside(r, p)).map((r) => r.node), node = found.find((n) => n.dataset.thing), button = hand && found.find((n) => !n.dataset.thing);
    if (node) return { key: `thing-${node.dataset.thing}`, do: (k) => { k.carry = { id: node.dataset.thing, from: middle(node) }; sfx.tap(); drawTray(); } };
    const leaves = leavesLeft(tree) > 0;
    if (leaves) {
      const i = nearest(tip, p, U * REACH.leaf, hasLeaf);
      if (i >= 0 && ![...grips.values()].some((k) => k.leaf === i)) return { key: `leaf-${i}`, do: (k) => { k.leaf = i; view.nudge(points[i], 0.25, 0.3); sfx.tap(); busy(); } };
    }
    if (button) return { key: 'calendar', hold: tapCalendar };
    if (!leaves) {
      const m = view.middleOf('jar', at);
      if (Math.hypot(p.x - m.x, p.y - m.y) < m.r * 1.1) return { key: 'jar', do: (k) => { if (!story) k.carry = { dipper: takeDipper(k) }; } };
      const buds = ripe(tree), i = nearest(tip, p, U * REACH.bud, (n) => buds.includes(n));
      if (i >= 0 && !story) return { key: `bud-${i}`, do: () => open(i) };
    }
    for (const id of [...guests(tree)].reverse().concat('soi')) {
      const m = view.middleOf(id, at);
      if (Math.hypot(p.x - m.x, p.y - m.y) < m.r * 0.85) return { key: `guest-${id}`, do: () => greet(id) };
    }
    for (const [id, i] of Object.entries(tree.hung)) {
      const q = view.hangPoint(i);
      if (Math.hypot(p.x - q.x, p.y - q.y - U * 0.25) < U * 0.2) return { key: `hung-${id}`, do: () => { busy(); view.nudge(q, 2, 0.3); instruments.trung(SCALE[THINGS.indexOf(id) + 3], 0.7); view.sparkle(q.x, q.y + U * 0.25, 4, 0.2); } };
    }
    if (!leaves) {
      const i = nearest(tip, p, U * REACH.bud);
      if (i >= 0) return { key: `twig-${i}`, do: () => (tree.open.includes(i) ? ring(i) : (view.nudge(points[i], 0.5, 0.3), instruments.key('musicbox', SCALE[1 + (i % 4)]))) };
    }
    return null;
  }
  const farFrom = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  /** A hand or a finger is at a point now. */
  function act(k, at, seconds = 0) {
    const p = k.at, U = view.U;
    if (k.carry?.id) {
      const c = view.crown(), near = Math.hypot((p.x - c.x) / (c.rx * 1.05), (p.y - c.y) / (c.ry * 1.15)) < 1;
      k.carry.still = near && k.carry.last && farFrom(k.carry.last, p) < U * 0.05 ? (k.carry.still || 0) + seconds : 0;
      k.carry.last = { ...p };
      if (k.hand && k.carry.still > HANG_S) { const { id } = k.carry; k.carry = null; k.over = 'wait'; putUp(id, p); }
      return;
    }
    if (k.carry) return;
    if (k.leaf >= 0) {
      if (tree.pulled.includes(k.leaf)) k.leaf = -1;
      else if (farFrom(p, view.points()[k.leaf]) > U * PULL * REACH.tree + U * 0.12) { const i = k.leaf; k.leaf = -1; snap(i, p); }
      return;
    }
    const on = under(p, at, k.hand);
    if (on?.hold) {
      k.hold = holdOn(k.hold, on.key, seconds, 0.5);
      if (k.hold.chosen) on.hold();
    } else k.hold = null;
    if ((on?.key || null) === k.over) return;
    k.over = on?.key || null;
    on?.do?.(k);
  }
  /** A tap at a point does all the work of a pull or of a drag. */
  function tap(p) {
    const k = { at: p, leaf: -1, carry: null, over: null };
    act(k, now());
    release(k, p, true);
  }
  function release(k, p, still) {
    if (k.leaf >= 0) { tug(k.leaf, p); k.leaf = -1; }
    const c = k.carry;
    k.carry = null;
    if (c?.id) {
      const crown = view.crown();
      if (still) flyUp(c.id, c.from);
      else if (Math.hypot((p.x - crown.x) / (crown.rx * 1.25), (p.y - crown.y) / (crown.ry * 1.4)) < 1) putUp(c.id, p);
      else drawTray();
    } else if (c?.dipper) {
      const d = c.dipper;
      if (d.state === 'pour') d.owner = null;
      else if (still) Object.assign(d, { state: 'go', owner: null, at: now(), from: { x: d.x, y: d.y } });
      else if (d.state === 'held') back(d);
    }
  }

  const inStage = (e) => { const s = scene.getBoundingClientRect(); return { x: e.clientX - s.left, y: e.clientY - s.top }; };
  scene.dataset.own = '';
  scene.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || mode === 'setup' || !size || e.target.closest('.tt-calendar')) return;
    e.preventDefault();
    scene.setPointerCapture?.(e.pointerId);
    rectsAt = 0;
    const p = inStage(e), k = { at: p, from: p, leaf: -1, carry: null, over: null, moved: false };
    grips.set(`finger-${e.pointerId}`, k);
    act(k, now());
    k.miss = !k.over && !k.carry && k.leaf < 0;
  });
  scene.addEventListener('pointermove', (e) => {
    const k = grips.get(`finger-${e.pointerId}`);
    if (!k) return;
    const p = inStage(e), from = k.at, steps = Math.min(12, Math.ceil(farFrom(from, p) / 14));
    if (farFrom(k.from, p) > 16) k.moved = true;
    // A quick finger takes each leaf on its way.
    for (let n = 1; n <= steps; n++) { k.at = { x: from.x + ((p.x - from.x) * n) / steps, y: from.y + ((p.y - from.y) * n) / steps }; act(k, now()); }
  });
  const lift = (e) => {
    const id = `finger-${e.pointerId}`, k = grips.get(id);
    if (!k) return;
    grips.delete(id);
    release(k, inStage(e), !k.moved);
    if (k.miss && !k.moved && e.type === 'pointerup') screen.miss(e);
  };
  scene.addEventListener('pointerup', lift);
  scene.addEventListener('pointercancel', lift);

  /** The hands of the children in front of the camera. */
  function hands(players, f, at) {
    const live = new Set();
    for (const p of players) {
      for (const h of pointers(p.pose)) {
        const id = `hand-${p.id}-${h.side}`;
        let k = grips.get(id);
        live.add(id);
        if (h.seen && h.up) {
          if (!k) { k = { hand: true, n: (p.id % 3) + 1, side: h.side, at: null, leaf: -1, carry: null, over: null }; grips.set(id, k); }
          const q = followHand(k.at && { x: k.at.x / size.W, y: k.at.y / size.W }, { x: h.u, y: h.v * (size.H / size.W) }, f.dt), last = k.at;
          k.at = { x: q.x * size.W, y: q.y * size.W };
          k.seenAt = at;
          if (last && farFrom(last, k.at) > 30) { const to = k.at; k.at = { x: (last.x + to.x) / 2, y: (last.y + to.y) / 2 }; act(k, at, f.dt / 2); k.at = to; }
          act(k, at, f.dt);
        }
      }
    }
    for (const [id, k] of grips) {
      if (!k.hand || (live.has(id) && at - k.seenAt < LOST_MS)) continue;
      if (at - k.seenAt < LOST_MS) continue;
      grips.delete(id);
      k.leaf = -1;
      release(k, k.at || { x: 0, y: 0 }, false);
    }
  }

  // ---- The picture ----

  function measure(f) {
    const camera = !byHand() ? 0 : f.W > f.H ? f.W * 0.2 + 20 : f.H * SMALL_CAMERA + 14;
    if (size && size.W === f.W && size.H === f.H && size.camera === camera) return;
    size = { W: f.W, H: f.H, camera };
    const wide = f.W >= f.H, name = file(`yard-${wide ? 'wide' : 'tall'}`);
    if (!yard.src.endsWith(name)) yard.src = name;
    scene.classList.toggle('is-wide', wide);
    scene.style.setProperty('--bar-x', `${f.safe.x0}px`);
    scene.style.setProperty('--bar-y', `${f.safe.y0}px`);
    // The leaves must not be under the calendar and the number.
    const s0 = scene.getBoundingClientRect(), r = top.getBoundingClientRect();
    view.size(f.W, f.H, { top: wide ? 0 : r.bottom - s0.top, side: f.safe.x0, start: wide ? r.right - s0.left : 0, camera });
    const m = view.middleOf('jar', 0);
    // On a tall screen, the gifts are over the head of Sỏi, so that the caption does not cover them.
    const s = view.middleOf('soi', 0), tall = view.layout === 'tall';
    tray.style.left = tall ? `${s.x}px` : '';
    tray.style.top = tall ? `${s.y - s.r * 1.25}px` : '';
    drops.style.transform = `translate(${m.x}px, ${m.y - m.r * 1.5}px) translate(-50%, -100%)`;
    drawPlaces();
  }
  let petalAt = 0;
  stage.onFrame((f) => {
    if (!alive || !view) return;
    const at = now();
    measure(f);
    scene.classList.add('is-on');
    if (byHand()) hands(f.paused ? [] : f.players.filter((p) => p.present), f, at);
    for (const g of tugs) {
      const q = Math.min(1, (at - g.at) / TAP_PULL_MS), d = view.U * 0.42 * q * q, p = view.points()[g.i];
      g.x = p.x + Math.sin(g.way) * d; g.y = p.y - Math.cos(g.way) * d; g.gone = q === 1;
    }
    const off = tugs.filter((g) => g.gone);
    tugs = tugs.filter((g) => !g.gone);
    for (const g of off) snap(g.i, g);
    moveDippers(at);
    moveFlights(at);
    // At Tết, some petals always fall.
    if (tree.open.length > 20 && at > petalAt) { petalAt = at + 900; const c = view.crown(); view.petals(c.x, c.y, 1, 1.2); }
    const list = [...grips.values()];
    view.frame({
      now: at, dt: f.dt, state: tree,
      held: [...tugs, ...list.filter((k) => k.leaf >= 0 && k.at).map((k) => ({ i: k.leaf, x: k.at.x, y: k.at.y }))],
      dippers,
      carried: [...flights, ...list.filter((k) => k.carry?.id && k.at).map((k) => ({ id: k.carry.id, x: k.at.x, y: k.at.y }))],
      hands: list.filter((k) => k.hand && k.at).map((k) => ({ x: k.at.x, y: k.at.y, n: k.n, side: k.side, closed: k.leaf >= 0 || Boolean(k.carry) })),
    });
    if (mode === 'setup') return;
    if (talking || story || dippers.length) busy();
    else if (at - lastAt > HELP_MS && helps < HELPS && !f.paused) { helps++; busy(); instruct(); }
  });

  loadWorldData().then(() => {
    if (!alive) return;
    view = tetView(canvas);
    draw();
  });
  stage.ready.then(async (m) => {
    await loadWorldData();
    if (!alive) return;
    mode = m;
    scene.dataset.mode = mode;
    stage.root.classList.toggle('is-small-camera', byHand());
    draw();
    screen.setInstruction(howTo());
    busy();
    const leaves = leavesLeft(tree) > 0, intro = saidIntro && !leaves ? [] : [leaves ? 'tet.intro' : daysText(), { pause: 200 }];
    saidIntro = true;
    say([...intro, ...howTo()]);
  });

  return () => {
    alive = false;
    stage.stop();
  };
}
