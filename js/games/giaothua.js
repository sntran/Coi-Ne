// Move game: Đêm giao thừa (The last evening of the year). It is open from the day before Tết until the second day after it.
//
// The family sits at the pot of bánh tét in front of the house. The child puts three logs on the fire until the water boils, and hangs
// the cakes on the rack. The family counts from five to one, and the new year comes. Then the child throws fireworks: a hand that goes
// up sends a rocket into the sky, and a hand with a sparkler writes with light. After twelve fireworks there is a large finale with the
// animal of the new year.
//
// With no camera, the child does the same with a finger or with a controller. The rules are in js/logic/giaothua.js, and the picture is
// in js/core/night-view.js.

import { t } from '../core/i18n.js';
import { speakAll } from '../core/speech.js';
import { sfx, instruments, sparks, bleat, SCALE } from '../core/sound.js';
import { el, answer, onTap, wait } from '../core/ui.js';
import { bodyStage } from '../core/bodystage.js';
import { getNights, saveNights } from '../core/state.js';
import { today as dayNow, travels } from '../core/clock.js';
import { loadWorldData, worldFile } from '../core/scene.js';
import { nightView, loadNight, FAMILY } from '../core/night-view.js';
import { pointers, followHand } from '../logic/snow.js';
import { CAKES, COUNT, FINALE, LOGS, addFire, addLog, cookAgain, finale, finaleOf, fireOf, hangCake, keepNight, nightOf, phaseOf, throwUp, yearOf } from '../logic/giaothua.js';

const LOST_MS = 350;
/** Sỏi says again what to do when the child does nothing for this time, but not more than HELPS times. */
const HELP_MS = 14000;
const HELPS = 3;
const NAME_MS = 2600;
const FLY_MS = 620;
/** The time for each number when the family counts. */
const COUNT_MS = 1150;
/** The family looks at the sky for this time after a firework. */
const JOY_MS = 2600;
/** The places in the sky for a controller, from 0 to 1. */
const SKY = [0.18, 0.5, 0.82].flatMap((x) => [0.2, 0.42].map((y) => [x, y]));

let saidIntro = false;

export function mount(screen) {
  const stage = bodyStage(screen), trip = travels(), today = dayNow(), year = yearOf(today);
  let night = nightOf(getNights(), today, trip);

  const canvas = el('canvas', { class: 'gt-land', attrs: { 'aria-hidden': 'true' } });
  const places = el('div', { class: 'gt-places' });
  const number = el('div', { class: 'gt-count', attrs: { 'aria-hidden': 'true' } });
  const again = el('button', { class: 'gt-again is-hidden', dataset: { pad: '' }, attrs: { type: 'button', 'aria-label': t('giaothua.again') } }, [el('img', { attrs: { src: worldFile('dem-cake'), alt: '', draggable: 'false' } })]);
  onTap(again, () => { if (!story) cookMore(); });
  const scene = el('div', { class: 'gt-scene' }, [canvas, number, places, again]);
  stage.layer.append(scene);

  let view = null;
  let alive = true;
  let mode = 'setup';
  let talking = 0;
  let namedAt = 0;
  let lastAt = performance.now();
  let helps = 0;
  /** A story runs now: the lid opens, or the family counts. */
  let story = false;
  let counted = false;
  let size = null;
  let fires = 0;
  let joyAt = -1e9;
  let shown = false;
  const grips = new Map();
  /** The things that fly to their place after a tap: { what, from, to, at }. */
  let flights = [];
  const said = new Set();

  // ---- Words ----

  const byHand = () => mode === 'camera';
  const now = () => performance.now();
  const busy = () => { lastAt = now(); };
  async function say(items) {
    talking++;
    await speakAll(items);
    talking--;
  }
  const phaseNow = () => phaseOf(night, counted);
  const howTo = () => ({ fire: ['giaothua.fire'], cakes: ['giaothua.cakes'], count: ['giaothua.wait'], sky: [byHand() ? 'giaothua.skyHand' : 'giaothua.skyTouch'] })[phaseNow()];
  function instruct(speak = true) {
    screen.setInstruction(howTo());
    if (speak && !talking) say(howTo());
  }
  function tell(key) {
    if (talking || now() - namedAt < NAME_MS) return;
    namedAt = now();
    say([key]);
  }

  // ---- The evening ----

  function change(next) {
    night = next;
    saveNights(keepNight(getNights(), today, night, trip));
    draw();
  }
  const held = (what) => [...grips.values()].filter((k) => k.carry === what).length + flights.filter((f) => f.what === what).length;
  /** The logs that the fire still needs, and the cakes that are still in the pot. */
  const logsLeft = () => (phaseNow() === 'fire' ? LOGS - night.logs - held('log') : 0);
  const cakesLeft = () => (phaseNow() === 'cakes' && !story ? CAKES - night.cakes - held('cake') : 0);

  function draw() {
    scene.dataset.phase = phaseNow();
    scene.dataset.logs = String(night.logs);
    scene.dataset.cakes = String(night.cakes);
    scene.dataset.fires = String(fires);
    scene.dataset.story = String(story);
    scene.dataset.carry = [...grips.values()].map((k) => k.carry).filter(Boolean).join(' ');
    again.classList.toggle('is-hidden', !(shown && counted));
    drawPlaces();
  }
  /** The parts that take the controller and the keyboard. */
  function drawPlaces() {
    if (!view || !size || view.moves) return;
    const list = [], at = (key, { x, y, r }, label) => list.push({ key, x, y, r, label }), phase = phaseNow();
    if (logsLeft() > 0) at('logs', view.spotOf('logs'), t('giaothua.logs'));
    if (cakesLeft() > 0) at('cake', view.spotOf('cake', Math.min(CAKES - 1, night.cakes + held('cake'))), t('giaothua.pot'));
    // The place where the thing in the hand goes.
    if (held('log')) at('fire', view.spotOf('fire'));
    if (held('cake')) at('hook', view.spotOf('hook', Math.min(CAKES - 1, night.cakes)));
    if (phase === 'sky' && !byHand()) SKY.forEach(([x, y], i) => at(`sky-${i}`, { x: x * size.W, y: y * size.H, r: 40 }, t('giaothua.sky')));
    if (phase !== 'sky') for (const id of FAMILY) at(`guest-${id}`, { ...view.spotOf(id), r: 40 }, t(`giaothua.guest.${id}`));
    const old = new Map([...places.children].map((n) => [n.dataset.key, n]));
    for (const { key, x, y, r, label } of list) {
      const node = old.get(key) || el('span', { class: 'gt-place', dataset: label ? { key, pad: '' } : { key }, attrs: label ? { role: 'button', tabindex: '0', 'aria-label': label } : { 'aria-hidden': 'true' } });
      old.delete(key);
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

  // ---- The fire and the cakes ----

  /** A log is in the fire now. */
  function burn() {
    if (phaseNow() !== 'fire') return;
    busy();
    change(addLog(night));
    const p = view.spotOf('fire');
    view.burst(p.x, p.y, 26, { far: p.unit * 1.5 });
    sparks.crackle();
    instruments.kit('tomLow', 0.35);
    [0, 2, 4].slice(0, night.logs).forEach((n, i) => wait(120 + i * 110).then(() => instruments.key('musicbox', SCALE[n + 2])));
    if (night.logs < LOGS) { namedAt = 0; tell(`giaothua.log.${night.logs}`); } else cook();
  }
  /** The water boils, and then the lid goes away. */
  async function cook() {
    story = true;
    draw();
    for (let n = 0; n < 16; n++) wait(n * 170).then(() => { if (alive) sparks.bubble(); });
    await say([`giaothua.log.${LOGS}`]);
    if (!alive) return;
    await wait(700);
    view.openLid(now());
    sfx.pop();
    sfx.happy();
    await say(['giaothua.ready']);
    if (!alive) return;
    story = false;
    busy();
    draw();
    instruct();
  }
  /** A pair of cakes hangs on the rack now. */
  function hang() {
    if (phaseNow() !== 'cakes') return;
    busy();
    change(hangCake(night));
    const p = view.spotOf('hook', night.cakes - 1);
    view.burst(p.x, p.y, 16, { far: p.unit });
    instruments.trung(SCALE[night.cakes * 2], 0.8);
    sfx.happy();
    namedAt = 0;
    if (night.cakes < CAKES) tell(`giaothua.cake.${night.cakes}`);
    else midnight([`giaothua.cake.${CAKES}`]);
  }
  function cookMore() {
    counted = false;
    shown = false;
    view.closeLid();
    view.toSky(false);
    sfx.down();
    change(cookAgain(night));
    wait(2800).then(() => { if (alive) { draw(); instruct(); } });
  }

  // ---- Midnight ----

  /** The family counts from five to one, and the new year comes. */
  async function midnight(first = []) {
    story = true;
    draw();
    screen.setInstruction(['giaothua.wait']);
    await say([...first, 'giaothua.wait']);
    if (!alive) return;
    view.toSky(true);
    await wait(2700);
    for (let n = COUNT; n > 0; n--) {
      if (!alive) return;
      busy();
      number.textContent = String(n);
      number.classList.remove('is-on');
      void number.offsetWidth;
      number.classList.add('is-on');
      instruments.drum();
      FAMILY.forEach((id) => view.cheer(id, now() - 700));
      speakAll([`num.${n}`]);
      await wait(COUNT_MS);
    }
    if (!alive) return;
    number.classList.remove('is-on');
    counted = true;
    joyAt = now();
    [[0.3, 0.3, 'ball'], [0.7, 0.27, 'mai'], [0.5, 0.18, 'willow']].forEach(([x, y, shape], i) => wait(i * 420).then(() => { if (alive) view.rocket(x * size.W, y * size.H, { shape, colors: fireOf(i * 3).colors, size: 1.1 }); }));
    [0, 2, 4, 5, 7, 9].forEach((n, i) => wait(i * 130).then(() => { if (alive) instruments.key('musicbox', SCALE[n]); }));
    // The child can send a firework at once, also while Sỏi still speaks.
    story = false;
    busy();
    draw();
    await say(['giaothua.newYear']);
    if (!alive) return;
    await wait(900);
    if (!alive || story) return;
    busy();
    instruct();
  }

  // ---- The fireworks ----

  /** The child sends a firework to a point of the screen. */
  function shoot(x, y) {
    if (story || phaseNow() !== 'sky' || !size) return;
    busy();
    helps = 0;
    const fire = fireOf(fires);
    fires++;
    night = addFire(night);
    saveNights(keepNight(getNights(), today, night, trip));
    scene.dataset.fires = String(fires);
    sparks.rocket();
    view.rocket(Math.min(size.W * 0.94, Math.max(size.W * 0.06, x)), Math.min(size.H * 0.52, Math.max(size.H * 0.1, y)), { ...fire, own: true });
    if (fires === FINALE) show();
  }
  /** Each firework makes a sound, and the family looks at the sky. */
  function opens(r) {
    joyAt = now();
    sparks.boom(Math.min(1, 0.55 * r.k));
    const from = Math.floor((r.x / size.W) * 6);
    [0, 2, 4].forEach((n, i) => wait(i * 90).then(() => instruments.key('musicbox', SCALE[Math.min(SCALE.length - 1, from + n)])));
    if (!story && !said.has(r.shape)) { const free = !talking && now() - namedAt > NAME_MS; if (free) { said.add(r.shape); tell(`giaothua.shape.${r.shape}`); } }
  }
  /** The large finale: eight fireworks, and at the end the animal of the new year. */
  async function show() {
    const list = finale(year);
    story = true;
    await wait(1700);
    if (!alive) return;
    say(['giaothua.finale']);
    for (const f of list) wait(f.at + 900).then(() => { if (alive) { sparks.rocket(); view.rocket(f.x * size.W, f.y * size.H, f); } });
    await wait(list.at(-1).at + 2400);
    if (!alive) return;
    await answer('giaothua', true, number, [`giaothua.year.${finaleOf(year)}`]);
    if (!alive) return;
    story = false;
    shown = true;
    busy();
    draw();
    instruct(false);
  }

  // ---- A hand or a finger ----

  const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const isAt = (p, spot) => far(p, spot) < spot.r;
  function under(p) {
    if (logsLeft() > 0 && isAt(p, view.spotOf('logs'))) return { key: 'log', take: 'log', at: view.spotOf('logs') };
    if (cakesLeft() > 0) for (let n = night.cakes + held('cake'); n < CAKES; n++) if (isAt(p, view.spotOf('cake', n))) return { key: 'cake', take: 'cake', at: view.spotOf('cake', n) };
    if (phaseNow() === 'sky') return null;
    // The family sits close together. A tap goes to the nearest one.
    const far = (id) => { const s = view.spotOf(id); return isAt(p, s) ? Math.hypot(p.x - s.x, p.y - s.y) : Infinity; };
    const id = FAMILY.reduce((a, b) => (far(b) < far(a) ? b : a));
    return far(id) < Infinity ? { key: `guest-${id}`, do: () => greet(id) } : null;
  }
  function greet(id) {
    if (!view.cheer(id, now())) return;
    busy();
    if (id === 'de' || id === 'decon') bleat(id === 'de' ? 0.5 : 0.4); else [0, 2].forEach((n) => wait(n * 90).then(() => instruments.key('musicbox', SCALE[FAMILY.indexOf(id) + n])));
    tell(`giaothua.guest.${id}`);
  }
  function take(k, { take: what, at }) {
    k.carry = what;
    k.took = at;
    busy();
    sfx.tap();
    draw();
  }
  /** Is the thing at its place? A log goes to the fire, and a cake goes to the rack. */
  const target = (what) => (what === 'log' ? view.spotOf('fire') : view.spotOf('hook', Math.min(CAKES - 1, night.cakes)));
  function arrive(what) { if (what === 'log') burn(); else hang(); }
  function act(k) {
    const p = k.at;
    if (k.carry) {
      // The two places are near to each other. So the thing arrives only when the hand is nearer to the new place.
      const what = k.carry, to = target(what);
      if (isAt(p, to) && far(p, to) < far(p, k.took)) { k.carry = null; k.over = what; arrive(what); }
      return;
    }
    const on = story && phaseNow() !== 'count' ? null : under(p), key = on?.key || null;
    if (key === k.over) return;
    k.over = key;
    if (on?.take) take(k, on); else on?.do?.();
  }
  function tap(p) {
    if (!view || !size) return;
    if (phaseNow() === 'sky') { shoot(p.x, p.y); return; }
    const on = under(p);
    if (on?.take) fly(on.take, p); else on?.do?.();
  }
  /** A tap on a thing: it flies to its place by itself. */
  function fly(what, from) {
    busy();
    const to = what === 'log' ? view.spotOf('fire') : view.spotOf('hook', Math.min(CAKES - 1, night.cakes + held('cake')));
    flights.push({ what, from, to, at: now(), x: from.x, y: from.y });
    sfx.up();
    draw();
  }
  function moveFlights(at) {
    for (const f of flights) { const q = Math.min(1, (at - f.at) / FLY_MS), e = q * q * (3 - 2 * q); f.x = f.from.x + (f.to.x - f.from.x) * e; f.y = f.from.y + (f.to.y - f.from.y) * e - Math.sin(q * Math.PI) * size.H * 0.08; f.gone = q === 1; }
    const done = flights.filter((f) => f.gone);
    flights = flights.filter((f) => !f.gone);
    for (const f of done) arrive(f.what);
  }
  function release(k, p, still) {
    const what = k.carry;
    k.carry = null;
    if (!what) return;
    if (still) fly(what, p);
    else if (!k.hand && far(p, target(what)) < target(what).r * 1.8) arrive(what);
    else { sfx.down(); draw(); }
  }

  const inStage = (e) => { const s = scene.getBoundingClientRect(); return { x: e.clientX - s.left, y: e.clientY - s.top }; };
  scene.dataset.own = '';
  scene.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || mode === 'setup' || !size || !view || e.target.closest('.gt-again')) return;
    e.preventDefault();
    scene.setPointerCapture?.(e.pointerId);
    const p = inStage(e), k = { at: p, from: p, carry: null, over: null, moved: false, n: e.pointerId };
    grips.set(`finger-${e.pointerId}`, k);
    if (phaseNow() === 'sky') { shoot(p.x, p.y); return; }
    act(k);
    k.miss = !k.over && !k.carry;
  });
  scene.addEventListener('pointermove', (e) => {
    const k = grips.get(`finger-${e.pointerId}`);
    if (!k) return;
    const p = inStage(e), from = k.at, steps = Math.min(10, Math.ceil(far(from, p) / 18));
    if (far(k.from, p) > 16) k.moved = true;
    if (phaseNow() === 'sky') { k.at = p; busy(); return; }
    for (let n = 1; n <= steps; n++) { k.at = { x: from.x + ((p.x - from.x) * n) / steps, y: from.y + ((p.y - from.y) * n) / steps }; act(k); }
  });
  const lift = (e) => {
    const id = `finger-${e.pointerId}`, k = grips.get(id);
    if (!k) return;
    grips.delete(id);
    const p = inStage(e);
    if (phaseNow() === 'sky' && k.moved && far(k.from, p) > size.W * 0.15) shoot(p.x, p.y);
    release(k, p, !k.moved);
    if (k.miss && !k.moved && phaseNow() !== 'sky' && e.type === 'pointerup') screen.miss(e);
  };
  scene.addEventListener('pointerup', lift);
  scene.addEventListener('pointercancel', lift);

  /** The hands of the children in front of the camera. */
  function hands(players, f, at) {
    for (const p of players) {
      for (const h of pointers(p.pose)) {
        const id = `hand-${p.id}-${h.side}`;
        let k = grips.get(id);
        if (!h.seen) continue;
        if (!k) { k = { hand: true, n: (p.id % 3) + 1, side: h.side, at: null, carry: null, over: null, shot: null }; grips.set(id, k); }
        const q = followHand(k.at && { x: k.at.x / size.W, y: k.at.y / size.W }, { x: h.u, y: h.v * (size.H / size.W) }, f.dt), last = k.at;
        k.at = { x: q.x * size.W, y: q.y * size.W };
        k.seenAt = at;
        k.up = h.up;
        if (phaseNow() === 'sky') {
          k.shot = throwUp(k.shot, k.at.y / size.H, f.dt);
          if (k.shot.fires) shoot(k.at.x, k.at.y - size.H * 0.08);
        } else if (h.up) {
          if (last && far(last, k.at) > 30) { const to = k.at; k.at = { x: (last.x + to.x) / 2, y: (last.y + to.y) / 2 }; act(k); k.at = to; }
          act(k);
        }
      }
    }
    for (const [id, k] of grips) {
      if (!k.hand || at - k.seenAt < LOST_MS) continue;
      grips.delete(id);
      release(k, k.at, false);
    }
  }

  // ---- The picture ----

  function measure(f) {
    if (size && size.W === f.W && size.H === f.H) return;
    size = { W: f.W, H: f.H };
    scene.classList.toggle('is-wide', f.W >= f.H);
    view.size(f.W, f.H);
    loadNight(view.layout);
    drawPlaces();
  }
  let moved = false;
  let crackleAt = 0;
  stage.onFrame((f) => {
    if (!alive || !view) return;
    const at = now();
    measure(f);
    scene.classList.add('is-on');
    if (byHand()) hands(f.paused ? [] : f.players.filter((p) => p.present), f, at);
    moveFlights(at);
    // The places for the controller come back when the view stands still.
    if (moved && !view.moves) drawPlaces();
    moved = view.moves;
    const list = [...grips.values()].filter((k) => k.at), sky = phaseNow() === 'sky' && !story;
    view.frame({
      now: at, dt: Math.min(f.dt, 0.06), night, phase: phaseNow(), joyful: at - joyAt < JOY_MS, dim: story && counted && fires >= FINALE,
      carried: [...flights, ...list.filter((k) => k.carry).map((k) => ({ what: k.carry, x: k.at.x, y: k.at.y }))],
      tools: list.filter((k) => (k.hand ? k.up || sky : sky && k.moved)).map((k) => ({ x: k.at.x, y: k.at.y, n: k.hand ? k.n : 0, side: k.side || '', closed: Boolean(k.carry), sparkler: sky && (!k.hand || k.at.y < size.H * 0.8) })),
    });
    if (mode === 'setup') return;
    if (phaseNow() !== 'sky' && night.logs && at - crackleAt > 1400) { crackleAt = at; sparks.crackle(0.5); }
    if (talking || story || flights.length || list.some((k) => k.carry)) busy();
    else if (at - lastAt > HELP_MS && helps < HELPS && !f.paused) { helps++; busy(); instruct(); }
  });

  loadWorldData().then(() => {
    if (!alive) return;
    view = nightView(canvas);
    view.onOpen(opens);
    if (night.logs === LOGS) view.openLid(-1e9);
    draw();
  });
  stage.ready.then(async (m) => {
    await loadWorldData();
    if (!alive) return;
    mode = m;
    scene.dataset.mode = mode;
    stage.root.classList.toggle('is-small-camera', byHand());
    draw();
    busy();
    const intro = saidIntro ? [] : ['giaothua.intro', { pause: 200 }];
    saidIntro = true;
    if (phaseNow() === 'count') { midnight(intro); return; }
    screen.setInstruction(howTo());
    say([...intro, ...howTo()]);
  });

  return () => {
    alive = false;
    stage.stop();
  };
}
