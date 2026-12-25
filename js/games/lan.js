// Move game: Múa lân (The lion dance). It is open from the first day of Tết until 14 days after it (js/logic/season.js).
//
// First the child wishes the grandparents a good year, and gets a red envelope with a wish, one for each day. Then the drum starts, and
// the lion comes through the flower street of the child (js/games/hoa.js). The child leads the lion: it goes where the hand goes, and
// each thing that it passes dances and plays a note. At three gates hangs the luck. Two hands up: the lion stands up and takes it. With
// each luck, one more friend walks behind the lion. The last luck is a scroll with the words of the new year.
//
// A second child leads Ông Địa with his fan, and more children play on the things of the street. With no camera, the child does the
// same with a finger or with a controller. The rules are in js/logic/lan.js, and the picture is in js/core/street-view.js.

import { t } from '../core/i18n.js';
import { speakAll } from '../core/speech.js';
import { sfx, instruments, bleat, SCALE } from '../core/sound.js';
import { el, answer, wait } from '../core/ui.js';
import { bodyStage } from '../core/bodystage.js';
import { getHoa, getLan, saveLan } from '../core/state.js';
import { today as dayNow, travels } from '../core/clock.js';
import { loadWorldData, worldFile } from '../core/scene.js';
import { streetView, loadStreet, GUEST_VIEW, MIDDLE } from '../core/street-view.js';
import { pointers, pointHand, followHand } from '../logic/snow.js';
import { SONG } from '../logic/tet.js';
import { noteOf, pictureOf, placeKind, streetOf, thingAt, yearOf } from '../logic/hoa.js';
import { BEAT_MS, HOLD_S, LUCK, NEAR_GATE, AT_GATE, PARADE, START, addDance, beatAt, fullStreet, hasEnvelope, holdFor, lifts, onWay, paradeOf, stopAt, takeEnvelope, walkTo, wishOf, wishes } from '../logic/lan.js';

const LOST_MS = 350;
/** Sỏi says again what to do when the child does nothing for this time, but not more than HELPS times. */
const HELP_MS = 13000;
const HELPS = 3;
const NAME_MS = 2600;
/** The lion is a little larger than in the village, so that a small screen shows its face well. */
const LION = 1.15;
/** The time that the lion needs to stand up and to take the luck. */
const STAND_MS = 1300;
const BITE_MS = 620;
/** The scroll and the envelope stay open for at least this time. */
const SHOW_MS = 3400;
/** How far behind the lion its friends walk, in parts of the way. */
const BEHIND = 0.2;
const APART = 0.07;
/** How far Ông Địa and the friends go from the middle of the street, so that we see all of them. */
const BESIDE = 0.95;
const ZIGZAG = 0.6;
/** The height of the luck under the gate, and the length of its string (in units). */
const HANG = 2.95;
const STRING = 0.3;
/** The next luck comes down to its gate in this time. */
const HANG_MS = 700;
/** The things beside the lion dance again after this time. */
const AGAIN_MS = 1700;
const WAVE_MS = 110;
/** The two figures of a couple, and where the drum is, in units from the nearest flowers. */
const DRUM = [-1.5, 0.3];
const COUPLE = [[1.2, 0.3], [2.05, 0.18]];

let saidIntro = false;

export function mount(screen) {
  const stage = bodyStage(screen), trip = travels(), today = dayNow(), year = yearOf(today), street = fullStreet(streetOf(getHoa(), today, trip));

  const canvas = el('canvas', { class: 'ho-land', attrs: { 'aria-hidden': 'true' } });
  const places = el('div', { class: 'ho-places' });
  const envelope = el('img', { class: 'la-envelope', attrs: { alt: '', src: worldFile('lan-lixi') } });
  const words = el('p', { class: 'la-words' });
  const card = el('div', { class: 'la-card is-hidden' }, [envelope, words]);
  const scroll = el('div', { class: 'la-scroll is-hidden', attrs: { 'aria-label': t('lan.newYear') } }, [el('div', { class: 'la-paper' }, t('lan.scroll').split(' ').map((word) => el('span', { text: word })))]);
  const scene = el('div', { class: 'ho-scene la-scene' }, [canvas, places, card, scroll]);
  stage.layer.append(scene);

  let view = null;
  let alive = true;
  let mode = 'setup';
  let talking = 0;
  let namedAt = 0;
  let lastAt = performance.now();
  let helps = 0;
  let size = null;
  /** wish: the grandparents wait for the child. dance: the lion is in the street. */
  let phase = hasEnvelope(getLan(), today, trip) ? 'wish' : 'dance';
  /** A story runs now: the envelope opens, the lion takes the luck, or the scroll opens. */
  let story = false;
  let lion = { ...START };
  let dia = { t: START.t + 0.14, side: -0.5, goes: 0 };
  let facing = 1;
  /** The side of Ông Địa: not the side of the lion. */
  let diaSide = -1;
  /** How many parts of the luck the lion has, and if it has danced with the scroll already. */
  let taken = 0;
  let danced = 0;
  /** The lion stands up from this time. */
  let standAt = -1e9;
  /** The luck that the child touched: the lion goes there by itself. */
  let goal = null;
  let toldGate = false;
  let hungAt = 0;
  let parade = [];
  let gates = [];
  let beat = -1;
  let joyAt = -1e9;
  let elderJoy = -1e9;
  let hold = 0;
  let isLifted = false;
  const passed = new Map();
  const grips = new Map();
  const leading = new Map();

  // ---- Words ----

  const byHand = () => mode === 'camera';
  const now = () => performance.now();
  const busy = () => { lastAt = now(); };
  async function say(items) {
    talking++;
    await speakAll(items);
    talking--;
  }
  const atGate = () => taken < LUCK.length && Math.abs(lion.t - gates[taken].t) <= NEAR_GATE;
  const howTo = () => (phase === 'wish' ? [byHand() ? 'lan.wishHand' : 'lan.wishTouch'] : atGate() ? [byHand() ? 'lan.liftHand' : 'lan.liftTouch'] : [byHand() ? 'lan.leadHand' : 'lan.leadTouch']);
  function instruct(speak = true) {
    screen.setInstruction(howTo());
    if (speak && !talking) say(howTo());
  }
  function tell(key) {
    if (talking || now() - namedAt < NAME_MS) return;
    namedAt = now();
    say([key]);
  }

  // ---- The places for a controller and for a finger ----

  const middleOf = (place) => { const p = view.points[place]; return { x: p.x, y: p.y - MIDDLE[placeKind(place)] * p.unit, unit: p.unit }; };
  const luckAt = (n) => { const [, place, side] = LUCK[n], p = view.points[place]; return { x: p.x + side * p.unit, y: p.y - (HANG - 0.3) * p.unit, unit: p.unit }; };
  const drumAt = () => { const p = view.points['small-0']; return { x: Math.max(p.unit * 0.8, p.x + DRUM[0] * p.unit), y: p.y + DRUM[1] * p.unit, unit: p.unit }; };
  const elderAt = (n) => {
    if (phase === 'wish') { const p = view.wayAt(0.93); return { x: p.x + (n ? 0.62 : -0.62) * p.unit * 1.3, y: p.y, unit: p.unit * 1.3 }; }
    const p = view.points['small-1'], [dx, dy] = COUPLE[n];
    return { x: Math.min(size.W - p.unit * (n ? 0.5 : 1.25), p.x + dx * p.unit), y: p.y + dy * p.unit, unit: p.unit };
  };

  function draw() {
    scene.dataset.phase = phase;
    scene.dataset.taken = String(taken);
    scene.dataset.danced = String(danced);
    scene.dataset.story = String(story);
    drawPlaces();
  }
  function drawPlaces() {
    if (!view || !size) return;
    const list = [], at = (key, x, y, label, r) => list.push({ key, x, y, label, r });
    if (phase === 'wish') { const a = elderAt(0), b = elderAt(1); at('elders', (a.x + b.x) / 2, a.y - a.unit, t('lan.elders'), Math.max(56, a.unit * 1.3)); }
    else {
      if (taken < LUCK.length) { const p = luckAt(taken); at('luck', p.x, p.y, t(`lan.luck.${LUCK[taken][0]}`), 44); }
      for (const [id, place] of Object.entries(street.placed)) { const c = middleOf(place); at(`thing-${place}`, c.x, c.y, t(`hoa.thing.${pictureOf(id, year)}`), 40); }
      const d = drumAt(); at('drum', d.x, d.y - d.unit * 0.8, t('lan.drum'), 44);
    }
    const old = new Map([...places.children].map((n) => [n.dataset.key, n]));
    for (const { key, x, y, label, r } of list) {
      const node = old.get(key) || el('span', { class: 'ho-place', dataset: { key, pad: '' }, attrs: { role: 'button', tabindex: '0' } });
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
    touch(e.target.at, e.target.dataset.key);
  });

  // ---- The envelope ----

  /** The child wishes the grandparents a good year. They give an envelope with a wish for the child. */
  async function wish() {
    if (phase !== 'wish' || story) return;
    story = true;
    busy();
    elderJoy = now();
    sfx.happy();
    draw();
    await say(['lan.wish']);
    if (!alive) return;
    await say(['lan.give']);
    if (!alive) return;
    const key = `lan.words.${wishOf(today)}`;
    envelope.src = worldFile('lan-lixi');
    words.textContent = '';
    card.classList.remove('is-hidden', 'is-open');
    scene.dataset.card = 'closed';
    sfx.up();
    await wait(900);
    if (!alive) return;
    envelope.src = worldFile('lan-mo');
    words.textContent = t(key);
    card.classList.add('is-open');
    scene.dataset.card = 'open';
    saveLan(takeEnvelope(getLan(), today, trip));
    sfx.star();
    view.burst(size.W / 2, size.H * 0.4, 30, { far: Math.min(size.W, size.H) * 0.4, kinds: ['gold', 'light', 'red'], fall: 1.3 });
    await Promise.all([answer('lan', true, card, [key]), wait(SHOW_MS)]);
    if (!alive) return;
    card.classList.add('is-hidden');
    scene.dataset.card = '';
    phase = 'dance';
    story = false;
    draw();
    start();
  }

  // ---- The dance ----

  /** The drum calls the lion. */
  function start(speak = true) {
    busy();
    joyAt = now();
    instruments.kit('crash', 0.8);
    screen.setInstruction(howTo());
    if (speak) say(['lan.comes', { pause: 150 }, ...howTo()]);
  }
  /** A thing of the street dances and plays its note. */
  function play(place, speak = false) {
    if (!view.dance(place, now())) return;
    const c = middleOf(place), note = SCALE[noteOf(place)];
    instruments.trung(note, 0.6);
    if (placeKind(place) !== 'small') instruments.key('musicbox', note);
    view.burst(c.x, c.y - c.unit * 0.3, 5, { far: c.unit });
    if (speak) { busy(); tell(`hoa.thing.${pictureOf(thingAt(street, place), year)}`); }
  }
  /** The things beside the lion dance. */
  function pass(at) {
    if (lion.goes < 0.2) return;
    const p = view.wayAt(lion.t);
    for (const place of Object.values(street.placed)) {
      const q = view.points[place];
      if (Math.abs(q.y - p.y) > q.unit * 0.3 || at - (passed.get(place) || -1e9) < AGAIN_MS) continue;
      passed.set(place, at);
      play(place);
    }
  }
  /** The lion stands up. When luck hangs over it, the lion takes it. */
  function stand() {
    if (phase !== 'dance' || story || now() - standAt < STAND_MS) return;
    busy();
    standAt = now();
    sfx.up();
    instruments.kit('crash', 0.7);
    if (atGate() && Math.abs(lion.t - gates[taken].t) <= AT_GATE * 2.5) take();
  }
  async function take() {
    story = true;
    goal = null;
    const n = taken, [id] = LUCK[n], p = luckAt(n);
    draw();
    await wait(BITE_MS);
    if (!alive) return;
    taken++;
    hungAt = now();
    toldGate = false;
    helps = 0;
    draw();
    sfx.snap();
    view.burst(p.x, p.y, 26, { far: p.unit * 2.2, up: 0.7, kinds: id === 'rau' ? ['leaf', 'leaf', 'light'] : ['gold', 'red', 'light'], fall: 1.3 });
    [0, 2, 4, 7].forEach((k, i) => wait(i * 90).then(() => { if (alive) instruments.key('musicbox', SCALE[k]); }));
    if (taken === LUCK.length) { await feast(); return; }
    sfx.happy();
    await say([`lan.take.${id}`, { pause: 150 }, `lan.friend.${PARADE[taken]}`]);
    story = false;
    if (alive) { busy(); draw(); instruct(); }
  }
  /** The scroll opens, and all the things and all the friends dance. Then the luck hangs at the gates again. */
  async function feast() {
    scroll.classList.remove('is-hidden');
    scene.dataset.card = 'scroll';
    joyAt = now();
    elderJoy = now();
    sfx.star();
    for (let n = 0; n < 9; n++) wait(n * 330).then(() => { if (alive) view.burst(size.W * (0.12 + 0.76 * Math.random()), size.H * (0.1 + 0.3 * Math.random()), 22, { far: size.W * 0.16, up: 0.4, kinds: ['gold', 'pink', 'red', 'light'], fall: 1.4 }); });
    const list = Object.values(street.placed).sort((a, b) => view.points[b].y - view.points[a].y);
    list.forEach((place, i) => wait(300 + i * WAVE_MS).then(() => { if (alive) { view.dance(place, now()); instruments.key('musicbox', SCALE[SONG[i % SONG.length]]); } }));
    saveLan(addDance(getLan(), today, trip));
    await Promise.all([answer('lan', true, scroll, ['lan.newYear', { pause: 200 }, 'lan.scrollSay']), wait(SHOW_MS)]);
    if (!alive) return;
    scroll.classList.add('is-hidden');
    scene.dataset.card = '';
    danced++;
    taken = 0;
    hungAt = now();
    story = false;
    busy();
    draw();
    screen.setInstruction(howTo());
    say(['lan.again']);
  }
  function drumRoll() {
    busy();
    joyAt = now();
    [0, 110, 220, 330, 420, 500].forEach((ms, i) => wait(ms).then(() => { if (alive) instruments.kit(i === 5 ? 'crash' : 'tomLow', 0.55 + i * 0.07); }));
    tell('lan.drumSay');
  }

  // ---- A hand or a finger ----

  const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const near = (p, q, r) => far(p, q) < r;
  /** The thing of the street at a point: the nearest one to the child. */
  function thingUnder(p) {
    let best = null;
    for (const place of Object.values(street.placed)) {
      if (placeKind(place) === 'over') continue;
      const q = view.points[place], dx = Math.abs(p.x - q.x) / q.unit, dy = (q.y - p.y) / q.unit, tall = placeKind(place) === 'large';
      if (dx < (tall ? 0.95 : 0.85) && dy > -0.4 && dy < (tall ? 2.5 : 1.35) && (!best || q.y > best.y)) best = { place, y: q.y };
    }
    return best?.place || null;
  }
  /** A tap, or a button of the controller. */
  /** Returns false when nothing at this point takes the touch. */
  function touch(p, key = null) {
    if (phase === 'wish') { const a = elderAt(0), b = elderAt(1), on = Boolean(key) || (Math.abs(p.x - (a.x + b.x) / 2) < a.unit * 1.8 && p.y < a.y + 20 && p.y > a.y - a.unit * 2.6); if (on) wish(); return on; }
    if (story) return true;
    if (key === 'luck' || (taken < LUCK.length && near(p, luckAt(taken), Math.max(48, luckAt(taken).unit)))) { goal = taken; busy(); return true; }
    const d = drumAt();
    if (key === 'drum' || near(p, { x: d.x, y: d.y - d.unit * 0.8 }, Math.max(44, d.unit * 1.1))) { drumRoll(); return true; }
    for (const n of [0, 1]) { const e = elderAt(n); if (Math.abs(p.x - e.x) < e.unit * 0.55 && p.y < e.y + 8 && p.y > e.y - e.unit * 2.1) { elderJoy = now(); busy(); tell(n ? 'lan.guest.ba' : 'lan.guest.ong'); return true; } }
    const l = view.wayAt(lion.t, lion.side);
    if (!key && Math.abs(p.x - l.x) < l.unit * 1.2 && p.y < l.y && p.y > l.y - l.unit * 2.6) { stand(); return true; }
    const place = key?.startsWith('thing-') ? key.slice(6) : thingUnder(p);
    if (place) play(place, true);
    if (key && place) grips.set('pad', { at: view.points[place], until: now() + 1600 });
    // In the dance, the lion comes to the finger.
    return true;
  }
  const inStage = (e) => { const s = scene.getBoundingClientRect(); return { x: e.clientX - s.left, y: e.clientY - s.top }; };
  scene.dataset.own = '';
  scene.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || mode === 'setup' || !size || !view) return;
    e.preventDefault();
    scene.setPointerCapture?.(e.pointerId);
    const p = inStage(e);
    goal = null;
    grips.delete('pad');
    grips.set(`finger-${e.pointerId}`, { at: p, from: p });
    if (!touch(p)) screen.miss(e);
    busy();
  });
  scene.addEventListener('pointermove', (e) => {
    const k = grips.get(`finger-${e.pointerId}`);
    if (!k) return;
    k.at = inStage(e);
    if (far(k.from, k.at) > 16) k.moved = true;
    // The finger goes over the luck, and the lion waits under it: the lion takes it.
    if (phase === 'dance' && !story && taken < LUCK.length && k.moved && atGate() && near(k.at, luckAt(taken), Math.max(40, luckAt(taken).unit * 0.8))) goal = taken;
  });
  const lift = (e) => grips.delete(`finger-${e.pointerId}`);
  scene.addEventListener('pointerup', lift);
  scene.addEventListener('pointercancel', lift);

  /** The children in front of the camera: the first one leads the lion, the second one leads Ông Địa, and the others play on the things. */
  function hands(players, f, at) {
    players.forEach((p, n) => {
      const all = pointers(p.pose), up = lifts(p.pose);
      if (n === 0) {
        hold = holdFor(hold, phase === 'wish' && !story && wishes(p.pose), f.dt);
        if (hold >= HOLD_S) { hold = 0; wish(); }
        if (phase === 'dance' && up && !story && taken < LUCK.length && atGate()) goal = taken;
        else if (phase === 'dance' && up && !isLifted) stand();
        isLifted = up;
      }
      const side = pointHand(leading.get(p.id), all), h = all.find((q) => q.side === side), id = `hand-${p.id}`;
      leading.set(p.id, side);
      if (!h || (up && n === 0)) return;
      let k = grips.get(id);
      if (!k) { k = { hand: true, who: p.id, n: (p.id % 3) + 1, at: null }; grips.set(id, k); }
      const q = followHand(k.at && { x: k.at.x / size.W, y: k.at.y / size.W }, { x: h.u, y: h.v * (size.H / size.W) }, f.dt);
      Object.assign(k, { at: { x: q.x * size.W, y: q.y * size.W }, side: h.side, order: n, seenAt: at });
      if (n > 1 && phase === 'dance') { const place = thingUnder(k.at); if (place && place !== k.over) play(place, true); k.over = place; }
    });
    for (const [id, k] of grips) if (k.hand && at - k.seenAt > LOST_MS) grips.delete(id);
  }

  // ---- The figures ----

  /** The lion, Ông Địa, and the friends go one step. */
  function move(f, at) {
    const list = [...grips.values()].filter((k) => k.at && !(k.hand && k.order > 1)), [first, second] = byHand() ? [list.find((k) => !k.hand || k.order === 0), list.find((k) => k.order === 1)] : list, gate = taken < LUCK.length ? gates[taken] : null;
    if (grips.get('pad')?.until < at) grips.delete('pad');
    if (story) { lion = walkTo(lion, scene.dataset.card === 'scroll' ? { t: 0.93, side: -diaSide * 0.5 } : null, f.dt); }
    else {
      const to = goal !== null ? gates[goal] : first && !(at - standAt < STAND_MS) ? stopAt(lion, onWay(view.way, first.at), gate) : null, was = lion.side;
      lion = walkTo(lion, to, f.dt);
      if (Math.abs(lion.side - was) > 0.002) facing = lion.side > was ? 1 : -1;
      if (lion.goes > 0.3) busy();
      if (goal !== null && Math.abs(lion.t - gates[goal].t) < AT_GATE / 2 && Math.abs(lion.side - gates[goal].side) < 0.1) stand();
      if (!toldGate && gate && Math.abs(lion.t - gate.t) < AT_GATE && goal === null && !talking) { toldGate = true; instruct(); }
      if (toldGate && !atGate()) { toldGate = false; screen.setInstruction(howTo()); }
      pass(at);
    }
    // Ông Địa goes with the hand of the second child. With one child, he dances beside the lion.
    if (lion.side * diaSide > 0.35) diaSide = -diaSide;
    // When the next luck hangs at his side, he goes to the middle, so that it does not cover his face.
    const behind = !story && taken < LUCK.length && LUCK[taken][2] * diaSide > 0;
    const aim = second ? onWay(view.way, second.at) : { t: Math.min(1, lion.t + 0.06), side: diaSide * BESIDE * (behind ? 0.15 : 1) + Math.sin(at / 900) * 0.12 };
    dia = walkTo(dia, { ...aim, t: Math.max(START.t, aim.t) }, f.dt * 1.25);
    // Each friend goes after the one in front.
    const ids = paradeOf(taken, danced);
    while (parade.length < ids.length) { const last = parade.at(-1) || lion; parade.push({ id: ids[parade.length], t: Math.max(0.02, last.t - 0.2), side: last.side, goes: 0, bornAt: at }); }
    parade.forEach((v, i) => {
      const next = walkTo(v, { t: Math.max(0.02 + (ids.length - i) * 0.02, lion.t - BEHIND - i * APART), side: Math.min(1, Math.max(-1, lion.side * 0.4 + (i % 2 ? ZIGZAG : -ZIGZAG))) }, f.dt * 1.1);
      Object.assign(v, next);
    });
  }
  const step = (at, ms, late = 0) => Math.floor(at / ms + late) % 2;
  /** The pictures of all the figures for this frame. */
  function figures(at) {
    const list = [], joy = at - joyAt < 2600 || (scene.dataset.card === 'scroll'), up = (at - standAt) / STAND_MS, stands = up >= 0 && up < 1;
    // The grandparents, and the boy at the drum.
    for (const n of [0, 1]) { const e = elderAt(n), glad = at - elderJoy < 2400 || joy; list.push({ name: `${n ? 'ba' : 'ong'}-${glad ? 2 : step(at, 900, n / 2) && phase === 'wish' ? 1 : 0}`, view: 'elder', ...e, up: glad ? Math.abs(Math.sin(at / 210 + n)) * 0.08 : 0 }); }
    if (phase === 'wish') return { list, main: null };
    const d = drumAt(), plays = lion.goes > 0.15 || joy || stands;
    list.push({ name: `lan-drum-${plays ? step(at, BEAT_MS * 2) : 0}`, view: 'drum', ...d, sy: plays && beatAt(beat) !== '.' ? 1.02 : 1 });
    // The next luck comes down to its gate.
    if (taken < LUCK.length) {
      const [id, place, side] = LUCK[taken], p = view.points[place], q = Math.min(1, Math.max(0, (at - hungAt) / HANG_MS)), drop = (1 - q) ** 3 * 1.2;
      const o = { x: p.x + side * p.unit, y: p.y, unit: p.unit, up: HANG * 0.94 + drop, middle: -0.3 };
      list.push({ ...o, glow: true, front: 1 }, { ...o, name: `lan-luck-${id}`, view: 'luck', string: STRING + drop, turn: Math.sin(at / 700) * 0.06, alpha: q, front: 5 });
    }
    // The lion.
    const p = view.wayAt(lion.t, lion.side), waits = !stands && !story && atGate() && lion.goes < 0.3, hop = lion.goes * Math.abs(Math.sin((at / BEAT_MS / 2) * Math.PI)) * 0.16;
    const frame = stands ? 4 : joy ? [0, 3, 1, 2][Math.floor(at / 330) % 4] : lion.goes > 0.2 ? step(at, BEAT_MS * 2) : waits ? 3 : Math.floor(at / 1600) % 3 === 2 ? 2 : 0;
    list.push({ name: `lan-lion-${frame}`, view: 'lion', x: p.x, y: p.y, unit: p.unit * LION, sx: facing, up: stands ? Math.sin(Math.min(1, up * 1.6) * Math.PI) * 0.22 : joy ? Math.abs(Math.sin(at / 165)) * 0.14 : hop, sy: 1 + 0.012 * Math.sin(at / 260), front: 3 });
    const o = view.wayAt(dia.t, dia.side), glad = joy || stands;
    list.push({ name: `lan-dia-${glad ? 2 : step(at, 330)}`, view: 'dia', x: o.x, y: o.y, unit: o.unit, up: glad ? Math.abs(Math.sin(at / 200)) * 0.16 : 0.02, front: 3.5 });
    for (const [i, v] of parade.entries()) { const q = view.wayAt(v.t, v.side); list.push({ name: `${v.id}-${glad ? 2 : v.goes > 0.2 ? step(at, 230, i / 2) : 0}`, view: GUEST_VIEW[v.id], x: q.x, y: q.y, unit: q.unit, up: glad ? Math.abs(Math.sin(at / 190 + i)) * 0.2 : v.goes * Math.abs(Math.sin(at / 230 * Math.PI + i)) * 0.06, alpha: Math.min(1, (at - v.bornAt) / 500), front: 2.5 }); }
    return { list, main: p.y };
  }
  /** The drum plays while the lion moves. */
  function drum(at) {
    const n = Math.floor(at / BEAT_MS);
    if (n === beat) return;
    beat = n;
    const on = scene.dataset.card === 'scroll' || at - standAt < STAND_MS ? 1 : lion.goes, what = beatAt(n);
    if (phase !== 'dance' || on < 0.2 || what === '.') return;
    const level = (talking ? 0.3 : 0.62) * on;
    if (what === 'k') instruments.kit('hihat', level * 0.8); else instruments.kit('tomLow', level);
    if (what === 'C') instruments.kit('crash', level * 0.5);
  }

  // ---- The picture ----

  function measure(f) {
    if (size && size.W === f.W && size.H === f.H) return;
    size = { W: f.W, H: f.H };
    scene.classList.toggle('is-wide', f.W >= f.H);
    view.size(f.W, f.H);
    gates = LUCK.map(([, place, side]) => ({ t: onWay(view.way, view.points[place]).t, side }));
    drawPlaces();
  }
  stage.onFrame((f) => {
    if (!alive || !view) return;
    const at = now();
    measure(f);
    scene.classList.add('is-on');
    if (byHand()) hands(f.paused ? [] : f.players.filter((p) => p.present), f, at);
    if (phase === 'dance' && mode !== 'setup' && !f.paused) { move(f, at); drum(at); }
    const { list, main } = figures(at);
    scene.dataset.lion = lion.t.toFixed(2);
    scene.dataset.dia = dia.t.toFixed(2);
    view.frame({
      now: at, dt: f.dt, street, boat: null, actors: list, main,
      hands: [...grips.values()].filter((k) => k.hand && k.at).map((k) => ({ x: k.at.x, y: k.at.y, n: k.n, side: k.side, closed: false })),
    });
    if (mode === 'setup') return;
    if (talking || story) busy();
    else if (at - lastAt > HELP_MS && helps < HELPS && !f.paused) { helps++; busy(); instruct(); }
  });

  loadWorldData().then(async () => {
    if (!alive) return;
    view = streetView(canvas, year);
    draw();
    // First the street and the grandparents, and then the lion and its friends.
    await loadStreet([...Object.keys(street.placed).map((id) => pictureOf(id, year)), ...[0, 1, 2].flatMap((k) => [`ong-${k}`, `ba-${k}`])]);
    await loadStreet([...[0, 1, 2, 3, 4].map((k) => `lan-lion-${k}`), ...[0, 1, 2].map((k) => `lan-dia-${k}`), 'lan-drum-0', 'lan-drum-1', ...LUCK.map(([id]) => `lan-luck-${id}`), 'lan-lixi', 'lan-mo', ...PARADE.flatMap((id) => [0, 1, 2].map((k) => `${id}-${k}`))]);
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
    const intro = saidIntro ? [] : ['lan.intro', { pause: 200 }];
    saidIntro = true;
    if (phase === 'wish') say([...intro, ...howTo()]);
    else start();
  });

  return () => {
    alive = false;
    stage.stop();
  };
}
