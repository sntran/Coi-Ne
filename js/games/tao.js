// Move game: Ông Táo về trời (The kitchen gods go to the sky). It is open from the 23rd day of the last lunar month until the day before
// Tết (js/logic/season.js). Each child steers a carp with a kitchen god on it, and up to three children fly together.
//
// 1. The river: both arms up, and the carps jump out of the water.
// 2. The sky: the arms steer the carp as an airplane, and the carp catches sky lanterns. In each lantern is a good thing that the
//    child did in this app. A lantern that nobody catches comes again.
// 3. The gate of the sky: both arms up, and the carps jump through it and become dragons.
// 4. The stars: the dragon flies along a way of stars, and each star plays a note. A star that stays behind does not matter.
// 5. The hall: Ngọc Hoàng hears the good things, and he laughs.
//
// With no camera, the carp flies to the finger, and a tap is the same as the arms up. The rules are in js/logic/tao.js, and the
// picture is in js/core/tao-view.js.

import { t } from '../core/i18n.js';
import { speakAll } from '../core/speech.js';
import { sfx, instruments, SCALE } from '../core/sound.js';
import { el, answer, onTap, wait } from '../core/ui.js';
import { bodyStage } from '../core/bodystage.js';
import { gameStars, getSnow, getTao, getTet, getWorld, saveTao } from '../core/state.js';
import { today, travels } from '../core/clock.js';
import { loadWorldData, worldFile } from '../core/scene.js';
import { taoView, loadTao, carpFiles, dragonFiles, godFiles } from '../core/tao-view.js';
import { steerOf, flyKite } from '../logic/kite.js';
import { REPAIR_IDS, isRepaired } from '../logic/world.js';
import {
  LANTERNS, WAVES, WAVE_STARS, arrived, deedPicture, deedsFor, flightsOf, lanternAt, placeAgo, pullChain, starWay, turnTo, wayUp,
} from '../logic/tao.js';

/** Both arms must be up for this time, so that a quick movement does not start the jump. */
const UP_S = 0.3;
const UP = 0.5;
/** Sỏi says again what to do when nothing happens for this time, but not more than HELPS times in one part. */
const HELP_MS = 13000;
const HELPS = 3;
/** The speed of the sky, in heights of the stage for each second. */
const SPEED = { river: 0, jump: 0.75, sky: 0.2, gate: 0.05, leap: 0.6, stars: 0.3, palace: 0 };
const JUMP_MS = 1500;
const LEAP_MS = 1150;
const PALACE_MS = 2600;
/** The other carps are behind the carp of the child by this time. */
const BEHIND_MS = 420;
/** The points of the body of a dragon, and the gods on it: how many points behind the head. */
const LINKS = 24;
const SEATS = [8, 13, 18];
const NEXT_MS = 900;
const BIRDS_MS = 9000;
const ease = (q) => q * q * (3 - 2 * q);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let saidIntro = false;

/** What the child did in the app, for the good things that the gods tell. */
function facts() {
  const world = getWorld(), trees = Object.values(getTet());
  return {
    stars: gameStars,
    repairs: REPAIR_IDS.filter((id) => isRepaired(world, id)),
    things: world.room.length,
    // Only the leaves that the child took off: on the days of the calendar, the app also takes leaves off (timeGoes in js/logic/tet.js).
    leaves: Math.max(0, ...trees.map((tree) => tree.pulled.length)),
    snow: getSnow().got.length > 0,
  };
}

export function mount(screen) {
  const stage = bodyStage(screen), trip = travels();
  const canvas = el('canvas', { class: 'ta-sky', attrs: { 'aria-hidden': 'true' } });
  // The scroll (tờ sớ) at the top: each lantern puts its good thing on it.
  const slots = Array.from({ length: LANTERNS }, () => el('span', { class: 'ta-slot' }));
  const report = el('div', { class: 'ta-report', attrs: { 'aria-hidden': 'true' } }, slots);
  // The thing that the child must touch now: for the D-pad of a controller, and for the keyboard.
  const target = el('span', { class: 'ta-target is-hidden', dataset: { pad: '' }, attrs: { role: 'button', tabindex: '0' } });
  const again = el('button', { class: 'ta-again is-hidden', attrs: { type: 'button', 'aria-label': t('tao.again') } }, [el('img', { attrs: { src: worldFile('game-tao'), alt: '', draggable: 'false' } })]);
  const scene = el('div', { class: 'ta-scene' }, [canvas, report, target, again]);
  stage.layer.append(scene);

  let view = null, alive = true, mode = 'setup', size = null, talking = 0, lastAt = performance.now(), helps = 0;
  let phase = 'river', phaseAt = 0, deeds = [], told = [], done = 0, wave = 0;
  let speed = 0, scroll = 0, river = 0, palace = null, gate = null, flash = 0, laugh = false, boost = 0;
  let pilots = [], lanterns = [], stars = [], birds = [], dragons = [], trail = [];
  let missed = 0, lastX = null, nextAt = Infinity, birdAt = 0, ids = 0, caught = 0, leapt = false, upFor = 0;

  // ---- Words ----

  const now = () => performance.now();
  const byHand = () => mode === 'camera';
  const busy = () => { lastAt = now(); };
  async function say(items) {
    talking++;
    await speakAll(items);
    talking--;
  }
  function howTo() {
    const way = byHand() ? 'Hand' : 'Touch';
    return { river: [`tao.jump${way}`], sky: [`tao.fly${way}`], gate: [`tao.gate${way}`], stars: ['tao.stars'], palace: ['tao.palace'] }[phase];
  }
  function go(next) {
    phase = next;
    phaseAt = now();
    helps = 0;
    upFor = 0;
    leapt = false;
    busy();
    scene.dataset.phase = phase;
    screen.setInstruction(howTo());
    report.classList.toggle('is-hidden', ['river', 'stars'].includes(phase));
    aim();
  }

  // ---- The carps ----

  const box = () => ({ x0: size.edge, x1: size.W - size.edge, y0: size.top, y1: size.low });
  /** The place of a carp on the water: the red carp is in front, and the others are to the right of it, away from the bridge. */
  function onWater(n) {
    const w = view.water(), [x, y] = (view.layout === 'tall' ? [[0, 0], [1.35, -1.05], [2.75, -0.3]] : [[0, 0], [2.3, -0.65], [4.5, -0.2]])[n];
    return { x: clamp(w.x + x * size.U, size.edge, size.W - size.edge), y: w.y + y * size.U };
  }
  /** One pilot for each child. The first child has the red carp. */
  function pilotOf(id) {
    let p = pilots.find((q) => q.id === id);
    if (p) return p;
    const free = [0, 1, 2].filter((n) => !pilots.some((q) => q.team === n)), team = free.includes(id) ? id : free[0];
    if (team === undefined) return null;
    p = { id, team, ...(phase === 'river' ? onWater(team) : { x: size.W / 2, y: size.low }), vx: 0, vy: 0, turn: 0, steer: null, to: null, here: true };
    pilots.push(p);
    return p;
  }
  const lead = () => pilots.find((p) => p.here) || pilots[0];

  // ---- The river ----

  function start() {
    deeds = deedsFor(facts(), flightsOf(getTao(), today(), trip).told);
    told = []; done = 0; wave = 0; river = 0; palace = null; gate = null; laugh = false; scroll = 0; speed = 0;
    lanterns = []; stars = []; birds = []; dragons = []; trail = []; missed = 0; lastX = null; nextAt = Infinity; caught = 0;
    for (const p of pilots) Object.assign(p, onWater(p.team), { vx: 0, vy: 0, to: null });
    for (const s of slots) s.replaceChildren();
    again.classList.add('is-hidden');
    view.jump(0);
    go('river');
  }
  function jump() {
    if (phase !== 'river' || leapt) return;
    leapt = true;
    busy();
    sfx.up();
    instruments.kit('crash', 0.35);
    [0, 2, 4, 5, 7].forEach((n, i) => wait(i * 110).then(() => { if (alive) instruments.key('musicbox', SCALE[n]); }));
    for (const c of carps()) view.sparkle(c.x, c.y + size.U * 0.3, 26, size.U * 4, 'water', { r: size.U * 0.1, fall: size.U * 9, life: 0.9 });
    phaseAt = now();
    wait(JUMP_MS).then(() => {
      if (!alive) return;
      go('sky');
      nextAt = now() + 200;
      say(howTo());
    });
  }

  // ---- The sky lanterns ----

  const inSky = () => lanterns.filter((l) => l.state === 'fly');
  /** A lantern for each child who flies now, but not more than the scroll has places. */
  const room = () => Math.min(Math.max(1, pilots.filter((p) => p.here).length), LANTERNS - done) - inSky().length;
  function newLantern(at) {
    nextAt = Infinity;
    if (room() < 1) return;
    const size0 = view.lanternSize(), near = lead(), b = box(), deed = deeds.find((id) => !told.includes(id) && !lanterns.some((l) => l.deed === id));
    // After two lanterns that nobody caught, the next one comes to the carp.
    lastX = missed > 1 && near ? clamp((near.x - b.x0) / (b.x1 - b.x0), 0.08, 0.92) : lanternAt(lastX);
    lanterns.push({ id: ++ids, deed, picture: deedPicture(deed), base: b.x0 + lastX * (b.x1 - b.x0), x: 0, y: size.H * -0.12, size: size0, state: 'fly', at });
    if (room() > 0) nextAt = at + NEXT_MS;
    aim();
  }
  function moveLanterns(at, dt) {
    for (const l of lanterns) {
      if (l.state === 'fly') {
        l.y += (speed * size.H * 0.86 + size.H * 0.02) * dt;
        l.x = l.base + Math.sin((at - l.at) / 1100) * size.W * 0.03;
        if (l.y > size.H + l.size) { l.gone = true; missed++; nextAt = at + 200; }
        // The child sees the lantern under the scroll before the carp can catch it.
        else if (phase === 'sky' && l.y > size.top - size.U * 0.9) for (const p of pilots) if (p.here && Math.hypot(p.x - l.x, p.y - size.U * 0.5 - l.y) < l.size * 0.42 + size.U * 0.85) { take(l, p); break; }
      } else {
        // The lantern flies to its place on the scroll, and gets smaller.
        const q = Math.min(1, (at - l.at) / 850), e = ease(q), to = middle(slots[l.slot]);
        l.x = l.from.x + (to.x - l.from.x) * e;
        l.y = l.from.y + (to.y - l.from.y) * e - Math.sin(q * Math.PI) * size.H * 0.05;
        l.size = l.big + (to.r * 2.4 - l.big) * e;
        l.alpha = q > 0.85 ? (1 - q) / 0.15 : 1;
        if (q === 1) { l.gone = true; fill(l.slot, l.picture); }
      }
    }
    lanterns = lanterns.filter((l) => !l.gone);
  }
  const middle = (node) => { const r = node.getBoundingClientRect(), s = scene.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, r: r.width / 2 }; };
  function fill(n, picture) {
    slots[n].replaceChildren(el('img', { attrs: { src: worldFile(picture), alt: '', draggable: 'false' } }));
    const m = middle(slots[n]);
    view.sparkle(m.x, m.y, 12, size.U * 2);
    sfx.snap();
  }
  async function take(l, p) {
    busy();
    Object.assign(l, { state: 'go', slot: done, from: { x: l.x, y: l.y }, big: l.size, at: now() });
    done++;
    told.push(l.deed);
    missed = 0;
    for (const q of pilots) if (q.to?.lantern === l) q.to = null;
    scene.dataset.done = String(done);
    view.sparkle(l.x, l.y, 22, size.U * 4);
    sfx.happy();
    instruments.key('musicbox', SCALE[done + 3]);
    p.joy = now();
    aim();
    const last = done === LANTERNS;
    if (!last) nextAt = Math.min(nextAt, now() + NEXT_MS);
    await say([`tao.deed.${l.deed}`, ...(done === LANTERNS - 1 && !last ? ['tao.last'] : [])]);
    if (alive && last && phase === 'sky') openGate();
  }

  // ---- The gate of the sky ----

  function openGate() {
    gate = { x: size.W / 2, y: -view.gate().high, light: 0 };
    go('gate');
    instruments.kit('crash', 0.3);
    [4, 5, 7, 9].forEach((n, i) => wait(i * 160).then(() => { if (alive) instruments.key('musicbox', SCALE[n]); }));
    say(['tao.gate', ...howTo()]);
  }
  const gateY = () => Math.max(size.top + view.gate().high * 0.3, size.H * 0.46);
  function leap() {
    // The gate must be on the screen before the jump.
    if (phase !== 'gate' || leapt || gate.y < gateY() - size.H * 0.12) return;
    leapt = true;
    busy();
    phaseAt = now();
    sfx.up();
    for (const p of pilots) p.from = { x: p.x, y: p.y };
    trail = [];
    wait(LEAP_MS).then(() => {
      if (!alive) return;
      flash = 1.25;
      sfx.star();
      instruments.drum();
      makeDragons();
      view.sparkle(gate.x, gate.y, 60, size.U * 7, 'gold', { r: size.U * 0.12, life: 1.4 });
      go('stars');
      wave = 0;
      say(['tao.dragon', { pause: 150 }, ...howTo()]).then(() => { busy(); });
      wait(2300).then(() => { if (alive && phase === 'stars') newWave(); });
    });
  }

  // ---- The dragons and the stars ----

  /** One dragon for each child. The gods with no child ride with the first dragon. */
  function makeDragons() {
    const here = pilots.filter((p) => p.here);
    if (!here.length) here.push(pilots[0]);
    const free = [0, 1, 2].filter((n) => !here.some((p) => p.team === n));
    dragons = here.map((p, i) => ({
      pilot: p, team: p.team, turn: p.turn, gods: [p.team, ...(i ? [] : free)].map((team, n) => ({ team, at: SEATS[n] })),
      chain: Array.from({ length: LINKS + 1 }, (_, n) => ({ x: gate.x, y: gate.y + n * 2 })),
    }));
    here.forEach((p, i) => { p.x = gate.x + (i - (here.length - 1) / 2) * size.U * 2; p.y = gate.y; p.to = null; });
  }
  function newWave() {
    const way = starWay(wave), b = box(), long = size.H * 0.95;
    stars = way.map((s, i) => ({ id: i, x: b.x0 + s.x * (b.x1 - b.x0), y: -size.H * 0.08 - s.y * long, size: size.U * 1.15, note: [0, 1, 2, 3, 4, 5, 6, 7][i] + wave }));
    aim();
  }
  function moveStars(dt) {
    if (!stars.length) return;
    for (const s of stars) {
      s.y += speed * size.H * dt;
      if (s.got) continue;
      if (dragons.some((d) => d.pilot.here && Math.hypot(d.pilot.x - s.x, d.pilot.y - s.y) < size.U * 1.5)) {
        s.got = true;
        caught++;
        busy();
        instruments.key('musicbox', SCALE[s.note]);
        instruments.trung(SCALE[s.note], 0.5);
        view.sparkle(s.x, s.y, 14, size.U * 3);
      }
    }
    if (stars.every((s) => s.got || s.y > size.H + s.size)) {
      stars = [];
      wave++;
      scene.dataset.wave = String(wave);
      if (wave < WAVES) wait(500).then(() => { if (alive && phase === 'stars') newWave(); });
      else toPalace();
    }
  }

  // ---- The hall ----

  async function toPalace() {
    go('palace');
    stars = [];
    palace = -size.H;
    for (const s of slots) s.classList.remove('is-told');
    const first = say(['tao.palace', { pause: 100 }, 'tao.report']);
    await wait(PALACE_MS);
    await first;
    // The gods read the scroll: each good thing shines with a note.
    for (const [n, s] of slots.entries()) {
      if (!alive) return;
      s.classList.add('is-told');
      const m = middle(s);
      view.sparkle(m.x, m.y, 12, size.U * 2.4);
      instruments.key('musicbox', SCALE[n + 4]);
      instruments.trung(SCALE[n + 4], 0.5);
      await wait(430);
    }
    if (!alive) return;
    laugh = true;
    instruments.drum();
    saveTao(arrived(getTao(), today(), trip, deeds));
    const k = view.hall();
    for (let n = 0; n < 12; n++) wait(n * 260).then(() => { if (alive) view.sparkle(size.W * (0.1 + Math.random() * 0.8), size.H * Math.random() * 0.5, 12, size.U * 2.2, n % 3 ? 'gold' : 'pink', { r: size.U * 0.09, fall: size.U * 1.4, life: 1.8 }); });
    view.sparkle(k.x, k.y - k.unit * 1.6, 40, k.unit * 3);
    await answer('tao', true, report, ['tao.laugh', 'tao.wish']);
    if (!alive) return;
    again.classList.remove('is-hidden');
    aim();
    busy();
  }
  onTap(again, () => { sfx.tap(); start(); say(howTo()); });

  // ---- The finger ----

  /** The place that the child must touch now follows its thing. */
  function aim() {
    const on = { river: !leapt && 'carp', sky: lanterns.some((l) => l.state === 'fly') && 'lantern', gate: !leapt && 'gate', stars: stars.length > 0 && 'star' }[phase];
    target.classList.toggle('is-hidden', !on);
    if (on && target.dataset.on !== on) { target.dataset.on = on; target.setAttribute('aria-label', t(`tao.${on}`)); }
  }
  function placeTarget() {
    const p = lead(), l = lanterns.find((q) => q.state === 'fly'), s = stars.filter((q) => !q.got && q.y > 0).sort((a, b) => b.y - a.y)[0];
    // tools/browser/body.mjs also reads these places.
    target.carps = pilots.filter((q) => q.here).map((q) => ({ x: q.x, y: q.y }));
    target.fly = phase === 'sky' ? inSky().map((q) => ({ x: q.x, y: Math.max(q.y, size.top) })) : [];
    const at = phase === 'river' ? p && { x: p.x, y: p.y } : phase === 'sky' ? l : phase === 'gate' ? gate : s;
    if (!at) return;
    const y = clamp(at.y, size.top * 0.8, size.H - 60);
    target.style.transform = `translate(${at.x}px, ${y}px) translate(-50%, -50%)`;
    target.at = { x: at.x, y };
  }
  /** A tap or a finger at a point of the stage. */
  function touch(point) {
    busy();
    if (phase === 'river') return jump();
    if (phase === 'gate') return leap();
    const bird = birds.find((b) => Math.hypot(b.x - point.x, b.y - point.y) < b.size * 0.6);
    if (bird) { instruments.flute(SCALE[7]).stop(); view.sparkle(bird.x, bird.y, 8, size.U * 2); }
    if (byHand() || !['sky', 'stars'].includes(phase)) return undefined;
    const p = lead();
    if (!p) return undefined;
    // A finger on a lantern holds it: the carp follows the lantern until it has it.
    const l = lanterns.find((q) => q.state === 'fly' && Math.hypot(q.x - point.x, q.y - point.y) < q.size * 0.75);
    p.to = l ? { lantern: l } : { x: point.x, y: point.y };
    return undefined;
  }
  const inStage = (e) => { const s = scene.getBoundingClientRect(); return { x: e.clientX - s.left, y: e.clientY - s.top }; };
  let finger = null;
  scene.dataset.own = '';
  scene.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || mode === 'setup' || !size || e.target.closest('.ta-again')) return;
    e.preventDefault();
    finger = e.pointerId;
    scene.setPointerCapture?.(e.pointerId);
    touch(inStage(e));
  });
  scene.addEventListener('pointermove', (e) => {
    if (finger !== e.pointerId || byHand() || !['sky', 'stars'].includes(phase)) return;
    const p = lead(), at = inStage(e);
    // The carp leaves a lantern only when the finger really moves away from it.
    if (p && !(p.to?.lantern?.state === 'fly' && Math.hypot(p.to.lantern.x - at.x, p.to.lantern.y - at.y) < p.to.lantern.size)) p.to = at;
    busy();
  });
  for (const type of ['pointerup', 'pointercancel']) scene.addEventListener(type, (e) => { if (finger === e.pointerId) finger = null; });
  target.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && target.at) { e.preventDefault(); touch(target.at); } });
  // In front of the camera, the button of a controller in the hand is the same as the arms up.
  const padTap = (e) => { if (byHand() && ['river', 'gate'].includes(phase)) { e.preventDefault(); touch({ x: 0, y: 0 }); } };
  window.addEventListener('padtap', padTap);

  // ---- The movement ----

  const toPoint = (p, to, b) => ({ x: clamp((to.x - p.x) / ((b.x1 - b.x0) * 0.16), -1, 1), y: clamp((p.y - to.y) / ((b.y1 - b.y0) * 0.2), -1, 1) });
  function movePilots(players, dt, at) {
    const live = new Set();
    for (const q of players) {
      const p = pilotOf(q.id);
      if (!p) continue;
      live.add(p.id);
      if (q.pose && p.pose !== q.pose) { p.pose = q.pose; p.steer = steerOf(q.pose); }
    }
    for (const p of pilots) p.here = live.has(p.id);
    const b = box(), here = pilots.filter((p) => p.here), high = here.length > 0 && here.some((p) => (p.steer?.y || 0) > UP);
    if (byHand() && ['river', 'gate'].includes(phase)) { upFor = high ? upFor + dt : 0; if (upFor > UP_S) (phase === 'river' ? jump : leap)(); }
    boost += (((phase === 'sky' && Math.max(0, ...here.map((p) => p.steer?.y || 0))) || 0) - boost) * Math.min(1, dt * 2);
    for (const p of pilots) {
      if (phase === 'river') {
        const w = onWater(p.team), q = leapt ? Math.min(1, (at - phaseAt) / JUMP_MS) : 0;
        const goal = { x: w.x + (p.steer && !leapt ? p.steer.x * size.U * 0.8 : 0), y: w.y };
        if (!leapt) { p.vx = (goal.x - p.x) * 3; p.x += p.vx * dt; p.y = goal.y + Math.sin(at / 500 + p.team) * size.U * 0.07; } else {
          // The jump: up in a curve to the middle of the sky.
          const to = { x: b.x0 + (b.x1 - b.x0) * [0.5, 0.25, 0.75][p.team], y: size.H * 0.62 };
          p.x = goal.x + (to.x - goal.x) * ease(q);
          p.y = goal.y + (to.y - goal.y) * ease(q) - Math.sin(q * Math.PI) * size.H * 0.16;
          p.vx = 0;
        }
      } else if (phase === 'gate' && leapt) {
        const q = Math.min(1, (at - phaseAt) / LEAP_MS), e = ease(q);
        p.x = p.from.x + (gate.x - p.from.x) * e;
        p.y = p.from.y + (gate.y - p.from.y) * q + Math.sin(q * Math.PI) * size.H * 0.06;
        p.vx = (gate.x - p.from.x) * 1.4;
      } else if (phase === 'palace') {
        // The dragons fly slowly in a ring: over the throne on a tall screen, and behind the throne on a wide screen.
        const n = dragons.findIndex((d) => d.pilot === p), a = at / 1700 + (n * 6.28) / Math.max(1, dragons.length), k = view.hall(), high = Math.max(size.top + size.U * 0.3, size.H * 0.3), low = Math.max(high + size.U * 2.6, k.y - k.unit * 3.3);
        const goal = { x: size.W / 2 + Math.cos(a) * Math.min(size.W * 0.36, size.U * 5), y: (high + low) / 2 + (Math.sin(a) * (low - high)) / 2 }, x = p.x;
        p.x += (goal.x - p.x) * Math.min(1, dt * 2.4);
        p.y += (goal.y - p.y) * Math.min(1, dt * 2.4);
        p.vx = (p.x - x) / Math.max(dt, 0.001);
      } else {
        const l = p.to?.lantern;
        if (l && (l.state !== 'fly' || l.gone)) p.to = null;
        let steer = p.here ? p.steer : null, pull = null;
        if (!byHand()) steer = p.to ? toPoint(p, l ? { x: l.x, y: l.y + size.U * 0.5 } : p.to, b) : null;
        // In front of the gate, the carps wait under it.
        if (phase === 'gate') steer = toPoint(p, { x: gate.x + [0, -1, 1][p.team] * size.U * 1.7, y: Math.min(size.low, gateY() + view.gate().high * 0.36) }, b);
        else {
          const near = [...lanterns.filter((q) => q.state === 'fly'), ...stars.filter((s) => !s.got && s.y > 0)].find((q) => Math.hypot(q.x - p.x, q.y - p.y) < (q.deed ? q.size * 1.35 : size.U * 2.3));
          if (near && (p.here || !byHand())) pull = near;
        }
        // A dragon that nobody steers with a finger flies along the stars by itself, a little late.
        if (phase === 'stars' && !steer && !byHand()) { const s = stars.filter((q) => !q.got && q.y > size.H * 0.2 && q.y < p.y).sort((a, c) => c.y - a.y)[0]; const y = size.H * (size.W > size.H ? 0.44 : 0.56); steer = toPoint(p, { x: s ? s.x : size.W / 2, y }, b); steer.x *= 0.6; }
        const was = p.y;
        Object.assign(p, flyKite(p, steer, dt, b, pull));
        p.lift = (was - p.y) / Math.max(dt, 0.001) / (size.H * 0.5);
        const cloud = view.cloudAt(p);
        if (cloud && cloud !== p.cloud) { view.puff(cloud); instruments.kit('hihat', 0.12); view.sparkle(p.x, p.y, 7, size.U * 1.8, 'light', { r: size.U * 0.13, fall: 0 }); }
        p.cloud = cloud;
      }
      p.turn = turnTo(p.turn, p.vx, size.W * 0.32, dt);
      if (leapt && phase === 'river') p.lift = 0.9;
    }
  }
  /** All the carps in this frame: those of the children, and the others that swim behind the first one. */
  function carps() {
    if (dragons.length) return [];
    const first = lead(), list = pilots.filter((p) => p.here || p === first).map((p) => ({ ...p, U: size.U, water: phase === 'river' && !leapt }));
    const free = [0, 1, 2].filter((n) => !list.some((c) => c.team === n));
    const own = free.map((team, i) => {
      if (phase === 'river' && !leapt) { const w = onWater(team); return { team, x: w.x, y: w.y + Math.sin(now() / 500 + team) * size.U * 0.07, turn: 0, U: size.U * 0.86, water: true }; }
      const ago = placeAgo(trail, now() - BEHIND_MS * (i + 1)) || first, side = i ? 1 : -1, apart = size.U * (phase === 'gate' && leapt ? 0.4 : 1.55);
      return { team, x: clamp(ago.x + side * apart, size.edge * 0.7, size.W - size.edge * 0.7), y: ago.y + size.U * (1.15 + i * 0.5), turn: ago.turn ?? 0, lift: ago.lift, U: size.U * 0.78 };
    });
    // The carp that is lower on the screen is nearer.
    return [...own, ...list].sort((a, c) => a.y - c.y);
  }
  function moveDragons(dt) {
    for (const d of dragons) {
      const p = d.pilot, U = size.U * 0.94;
      d.U = U;
      d.turn = p.turn;
      d.chain = pullChain(d.chain, p, (U * 7.6) / LINKS, speed * size.H * dt * 0.8);
    }
  }
  function moveBirds(at, dt) {
    if (phase === 'sky' && at > birdAt) {
      birdAt = at + BIRDS_MS;
      const way = Math.random() < 0.5 ? 1 : -1, y = size.H * (0.2 + Math.random() * 0.35);
      for (let n = 0; n < 3; n++) birds.push({ id: ++ids, way, x: way > 0 ? -size.U * (1 + n * 1.6) : size.W + size.U * (1 + n * 1.6), y: y + n * size.U * 0.7, size: size.U * 1.5 });
    }
    for (const b of birds) { b.x += b.way * size.W * 0.14 * dt; b.y += speed * size.H * 0.25 * dt; }
    birds = birds.filter((b) => (b.way > 0 ? b.x < size.W + b.size : b.x > -b.size) && b.y < size.H + b.size);
  }

  // ---- The picture ----

  function measure(f) {
    if (size && size.W === f.W && size.H === f.H) return;
    const old = size, U = Math.min(f.W * 0.135, f.H * 0.098), wide = f.W >= f.H;
    size = { W: f.W, H: f.H, U };
    scene.classList.toggle('is-wide', wide);
    scene.style.setProperty('--bar-x', `${f.safe.x0}px`);
    scene.style.setProperty('--bar-y', `${f.safe.y0}px`);
    view.size(f.W, f.H);
    const s = scene.getBoundingClientRect(), r = report.getBoundingClientRect();
    size.edge = Math.max(U * 1.15, wide ? f.safe.x0 + U * 0.6 : 0);
    // A carp does not fly under the scroll or under the caption.
    size.top = Math.max(r.bottom - s.top, f.H * 0.16) + U * 1.1;
    size.low = f.H - Math.max(U * 1.2, Math.min(110, f.H * 0.14));
    if (old) for (const p of pilots) { p.x *= f.W / old.W; p.y *= f.H / old.H; }
    if (gate) gate.x = f.W / 2;
    if (old) for (const l of lanterns) { l.base *= f.W / old.W; l.size = view.lanternSize(); }
  }
  stage.onFrame((f) => {
    if (!alive || !view) return;
    const at = now(), dt = f.paused && byHand() ? 0 : Math.min(f.dt, 0.05);
    measure(f);
    scene.classList.add('is-on');
    const players = !byHand() ? [{ id: 0 }] : f.players.filter((p) => p.present);
    if (!pilots.length) pilotOf(players[0]?.id ?? 0);
    if (mode !== 'setup') {
      const to = phase === 'river' ? (leapt ? SPEED.jump : 0) : phase === 'gate' && leapt ? SPEED.leap : SPEED[phase] * (1 + boost * 0.7);
      speed += (to - speed) * Math.min(1, dt * (phase === 'river' ? 3.4 : 1.8));
      scroll += speed * size.H * dt;
      river = Math.min(size.H * 1.4, river + speed * size.H * dt);
      movePilots(players, dt, at);
      if (at > nextAt && phase === 'sky' && dt) newLantern(at);
      moveLanterns(at, dt);
      moveBirds(at, dt);
      if (gate) {
        if (phase === 'gate') { gate.y += (gateY() - gate.y) * Math.min(1, dt * 1.6); gate.light = leapt ? Math.min(1, (at - phaseAt) / LEAP_MS) : 0.3 + 0.2 * Math.sin(at / 300); } else { gate.y += speed * size.H * dt * 1.2; gate.light = 0.4; if (gate.y > size.H * 1.6) gate = null; }
      }
      if (dragons.length) moveDragons(dt);
      if (phase === 'stars') moveStars(dt);
      if (palace !== null) palace += (0 - palace) * Math.min(1, dt * 2.2);
      flash = Math.max(0, flash - dt * 1.7);
      const p = lead();
      if (p && !dragons.length) { trail.push({ x: p.x, y: p.y, turn: p.turn, lift: p.lift, at }); while (trail.length > 2 && trail[0].at < at - 2500) trail.shift(); }
      placeTarget();
    }
    view.frame({
      now: at, dt: Math.min(f.dt, 0.05), way: wayUp(phase, phase === 'stars' ? wave : done), scroll, river: river < size.H * 1.3 ? river : null, palace, gate, birds, lanterns, stars, laugh, flash,
      carps: carps(), dragons,
    });
    if (mode === 'setup') return;
    if (talking || leapt || phase === 'palace') busy();
    else if (at - lastAt > HELP_MS && helps < HELPS && !f.paused) { helps++; busy(); say(howTo()); }
  });

  const pictures = ['tao-lantern', 'tao-star', 'tao-gate', 'tao-king-1', 'tao-king-2', 'tao-cloud-1', 'tao-cloud-2', 'tao-cloud-3', 'tao-stork-1', 'tao-stork-2', 'tao-scroll', ...[0, 1, 2].flatMap((n) => [...carpFiles(n), ...dragonFiles(n), ...godFiles(n)])];
  loadWorldData().then(() => {
    if (!alive) return;
    view = taoView(canvas);
    loadTao(pictures);
    loadTao([`tao-palace-${innerWidth >= innerHeight ? 'wide' : 'tall'}`]);
  });
  stage.ready.then(async (m) => {
    await loadWorldData();
    if (!alive) return;
    mode = m;
    scene.dataset.mode = mode;
    scene.dataset.done = '0';
    stage.root.classList.toggle('is-small-camera', byHand());
    deeds = deedsFor(facts(), flightsOf(getTao(), today(), trip).told);
    loadTao(deeds.map(deedPicture));
    go('river');
    const intro = saidIntro ? [] : ['tao.intro', { pause: 200 }, 'tao.why', { pause: 200 }];
    saidIntro = true;
    say([...intro, ...howTo()]);
  });

  return () => {
    alive = false;
    window.removeEventListener('padtap', padTap);
    stage.stop();
  };
}
