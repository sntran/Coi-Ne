// Move game: Thả diều (Fly the kite). Each child flies a kite with the arms. The arms are out as the
// wings of an airplane: when the child leans to a side, the kite flies to that side. Both arms up:
// the kite goes up. Both arms down: it goes down. The kites get the stars that Sỏi says: at the left
// or at the right, the numbers in order, or some colors in order. With no camera, the child taps a
// star, and the kite flies to it. The rules are in js/logic/kite.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments } from '../core/sound.js';
import { el, answer, burst, wait, onTap } from '../core/ui.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { smileFace } from '../core/cute.js';
import { PALETTE } from '../logic/colors.js';
import { PLAYER_COLORS } from '../logic/body.js';
import { makeRound, isNext, steerOf, flyKite, wayPlace, starPlaces, CHOOSE_S } from '../logic/kite.js';

// When no kite gets a star for this time, Sỏi says the instruction again, and the star shines.
const HELP_MS = 10000;
const WRONG_TALK_MS = 5000;
// At level 2, the wind takes the kites back to the middle after each star.
const HOME_MS = 1100;
// The words of Sỏi are at the bottom of the screen on a device with no voice. No star is under them.
const CAPTION_H = 92;

const hexOf = (id) => PALETTE.find((c) => c.id === id)?.hex || '#ffd23f';
// The notes for the stars: the tune goes up with each star.
const NOTES = [523.25, 587.33, 698.46, 784, 880, 1046.5];

const KITE = `<svg viewBox="0 0 120 150" aria-hidden="true">
  <path d="M60 92 Q48 112 62 124 Q74 136 60 148" fill="none" stroke="#4f3540" stroke-width="2.5" stroke-linecap="round"/>
  <g fill="var(--color)" stroke="#4f3540" stroke-width="2" stroke-linejoin="round"><path d="M55 112 L44 105 L46 119 Z M55 112 L66 105 L64 119 Z M66 132 L56 126 L57 139 Z M66 132 L77 126 L75 139 Z"/></g>
  <path d="M60 4 Q88 20 114 44 Q92 74 60 96 Q28 74 6 44 Q32 20 60 4 Z" fill="var(--color)"/>
  <path d="M60 4 Q32 20 6 44 L60 44 Z M60 96 Q92 74 114 44 L60 44 Z" fill="#fff" opacity="0.32"/>
  <ellipse cx="60" cy="48" rx="33" ry="25" fill="#fff6e6"/>
  ${smileFace(60, 43, 1.5)}
  <path d="M26 36 Q40 22 52 15" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity="0.75"/>
  <path d="M60 4 Q88 20 114 44 Q92 74 60 96 Q28 74 6 44 Q32 20 60 4 Z" fill="none" stroke="#4f3540" stroke-width="3" stroke-linejoin="round"/>
</svg>`;

const STAR = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4 L40.5 22.5 L60.5 25 L45.8 39 L49.6 59 L32 49.2 L14.4 59 L18.2 39 L3.5 25 L23.5 22.5 Z" fill="var(--star)" stroke="var(--star)" stroke-width="5" stroke-linejoin="round"/>
  <path d="M32 4 L40.5 22.5 L60.5 25 L45.8 39 L49.6 59 L32 49.2 L14.4 59 L18.2 39 L3.5 25 L23.5 22.5 Z" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" transform="translate(32 33) scale(1.12) translate(-32 -33)"/>
  <path d="M26 21 L31 11" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.7"/></svg>`;

const CLOUD = `<svg viewBox="0 0 160 80" aria-hidden="true"><path d="M34 72 C8 72 6 42 30 40 C30 18 60 10 74 28 C92 10 124 20 122 42 C148 42 152 72 126 72 Z" fill="#fff" opacity="0.9"/>
  <path d="M34 72 C20 72 12 63 13 54 C32 64 118 66 143 56 C143 65 137 72 126 72 Z" fill="#dcebfa" opacity="0.8"/></svg>`;

let saidIntro = false;
let saidUpDown = false;

export function mount(screen) {
  const stage = bodyStage(screen);
  const jar = el('div', { class: 'bubble-jar kt-list', attrs: { 'aria-hidden': 'true' } });
  screen.tools.append(jar);
  const scene = el('div', { class: 'kt-scene' });
  const sky = el('div', { class: 'kt-clouds', attrs: { 'aria-hidden': 'true' } }, [1, 2, 3].map((i) => el('div', { class: `kt-cloud kt-cloud-${i}`, html: CLOUD })));
  const field = el('div', { class: 'kt-field' });
  const kites = el('div', { class: 'kt-kites', attrs: { 'aria-hidden': 'true' } });
  scene.append(sky, field, kites);
  stage.layer.append(scene);

  let alive = true;
  let mode = 'setup';
  let round = null;
  let done = 0;
  let values = [];
  let stars = [];
  let listening = false;
  let homeUntil = 0;
  let wrongs = 0;
  let helps = 0;
  let wrongAt = 0;
  let lastGood = 0;
  let size = null;
  let nextId = 1;
  const kids = new Map();

  const color = (id) => ({ key: `color.${id}` });

  /** What Sỏi says for the next star. */
  function instruction() {
    const touch = mode === 'touch';
    if (round.kind === 'any') return [touch ? 'kite.anyTouch' : 'kite.any'];
    if (round.kind === 'way') return [`kite.way.${round.list[done]}`];
    if (round.kind === 'order') return done ? [{ key: 'kite.next', params: { n: { key: `num.${round.list[done]}` } } }] : ['kite.order'];
    if (done) return [{ key: 'kite.nextColor', params: { c: color(round.list[done]) } }];
    const [a, b, c] = round.list;
    return [{ key: `kite.memory${round.goal}`, params: { a: color(a), b: color(b), ...(c ? { c: color(c) } : {}) } }];
  }

  /** The places at the top: one for each star. A place gets the color or the number when a kite has the star. */
  function drawList() {
    jar.replaceChildren(...Array.from({ length: round.goal }, (_, i) => {
      const slot = el('span', { class: `jar-slot kt-slot${i < done ? ' is-full' : ''}` });
      if (round.kind === 'order') slot.textContent = String(round.list[i]);
      if (i < done) slot.style.setProperty('--star', hexOf(values[i]));
      return slot;
    }));
  }

  function measure(f) {
    const min = Math.min(f.W, f.H);
    const star = Math.min(62, Math.max(42, min * 0.095));
    const kite = Math.min(150, Math.max(72, min * 0.2));
    const m = star + 8;
    const box = { x0: f.safe.x0 + m, y0: f.safe.y0 + m, x1: f.safe.x1 - m, y1: Math.min(f.H * 0.76, f.H - CAPTION_H - star) };
    return { star, kite, box, W: f.W, H: f.H };
  }

  function starLabel(value) {
    if (round.kind === 'order') return t(`num.${value}`);
    if (round.kind === 'way') return t(`kite.way.${value}`);
    return t('kite.star', { c: color(value) });
  }

  function addStar(value, place) {
    const hex = hexOf(round.kind === 'memory' ? value : 'yellow');
    const node = el('div', { class: 'kt-star', html: STAR, attrs: { role: 'button', 'aria-label': starLabel(value) } });
    node.dataset.value = String(value);
    node.style.setProperty('--star', hex);
    if (round.kind === 'order') node.append(el('span', { class: 'kt-star-text', text: String(value) }));
    const s = { id: nextId++, value, x: place.x, y: place.y, node };
    // A tap calls the kite of the child that plays with touch.
    onTap(node, () => {
      if (mode === 'touch' && listening) kidOf(0).to = { x: s.x, y: s.y, star: s.id };
    });
    stars.push(s);
    field.append(node);
    return s;
  }

  function placeStars() {
    if (round.kind === 'way') {
      for (const way of round.stars) addStar(way, wayPlace(way, size.box));
      return;
    }
    const avoid = [...kids.values()].filter((k) => k.kite).map((k) => k.kite);
    starPlaces(round.stars.length, size.box, size.star, Math.random, avoid).forEach((p, i) => addStar(round.stars[i], p));
  }

  function removeStar(s) {
    stars = stars.filter((x) => x !== s);
    s.node.classList.add('is-got');
    setTimeout(() => s.node.remove(), 450);
  }

  function kidOf(id) {
    let k = kids.get(id);
    if (!k) {
      const node = el('div', { class: 'kt-kite', html: KITE });
      const string = el('div', { class: 'kt-string' });
      node.style.setProperty('--color', PLAYER_COLORS[id] || PLAYER_COLORS[0]);
      kites.append(string, node);
      k = { id, node, string, kite: null, steer: null, pose: null, to: null, on: null, onFor: 0, present: false };
      kids.set(id, k);
    }
    return k;
  }

  /** The place of a kite in the middle of the sky. Two or three kites are beside each other. */
  function homeOf(k) {
    const here = [...kids.values()].filter((x) => x.present || x === k);
    const i = here.indexOf(k) - (here.length - 1) / 2;
    return { x: (size.box.x0 + size.box.x1) / 2 + i * size.kite * 0.9, y: (size.box.y0 + size.box.y1) / 2 };
  }

  function getStar(k, s, now) {
    values.push(round.kind === 'memory' ? s.value : 'yellow');
    done++;
    lastGood = now;
    k.to = null;
    burst(s.node);
    instruments.piano(NOTES[Math.min(NOTES.length - 1, done - 1)]);
    field.querySelectorAll('.is-help').forEach((n) => n.classList.remove('is-help'));
    drawList();
    if (done >= round.goal) {
      removeStar(s);
      endRound(k);
      return;
    }
    if (round.kind === 'way') {
      // The stars at the sides stay. The wind takes the kites back, and then Sỏi says the next way.
      s.node.classList.add('is-blink');
      setTimeout(() => s.node.classList.remove('is-blink'), 600);
      homeUntil = now + HOME_MS;
      screen.setInstruction(instruction());
      speakAll([{ pause: 500 }, ...instruction()]);
      return;
    }
    removeStar(s);
    screen.setInstruction(instruction());
    if (round.kind === 'order') speak(`num.${s.value}`);
    if (round.kind === 'any' && stars.length < round.stars.length && done + stars.length < round.goal) {
      const avoid = [...stars, ...[...kids.values()].filter((x) => x.kite).map((x) => x.kite)];
      addStar('yellow', starPlaces(1, size.box, size.star, Math.random, avoid)[0]);
    }
  }

  function wrongStar(k, s, now) {
    wrongs++;
    lastGood = now;
    k.to = null;
    s.node.classList.remove('is-wobble');
    void s.node.offsetWidth;
    s.node.classList.add('is-wobble');
    // A small wind takes the kite away from the star.
    const d = Math.hypot(k.kite.x - s.x, k.kite.y - s.y) || 1;
    k.kite = { ...k.kite, vx: ((k.kite.x - s.x) / d || 0) * size.kite * 4, vy: ((k.kite.y - s.y) / d || 1) * size.kite * 4 };
    k.onFor = -1.5;
    if (now - wrongAt > WRONG_TALK_MS) {
      wrongAt = now;
      speakAll(['praise.tryAgain', { pause: 200 }, ...instruction()]);
    }
  }

  async function newRound() {
    if (!alive) return;
    round = makeRound(gameLevel('kite'), gameStep('kite'), Math.random);
    done = 0;
    values = [];
    wrongs = 0;
    helps = 0;
    homeUntil = 0;
    listening = false;
    for (const s of stars) s.node.remove();
    stars = [];
    for (const k of kids.values()) {
      k.to = null;
      k.on = null;
      k.onFor = 0;
    }
    if (size) placeStars();
    drawList();
    screen.setInstruction(instruction());
    const items = [];
    if (!saidIntro) {
      saidIntro = true;
      items.push('kite.intro', { pause: 250 });
      if (round.kind !== 'any' && mode === 'camera') items.push('kite.any', { pause: 250 });
    }
    if (!round.auto && mode === 'camera' && !saidUpDown) {
      saidUpDown = true;
      items.push('kite.upDown', { pause: 250 });
    }
    await speakAll([...items, ...instruction()]);
    if (!alive) return;
    lastGood = performance.now();
    listening = true;
  }

  async function endRound(k) {
    listening = false;
    for (const s of stars) s.node.classList.add('is-got');
    const res = await answer('kite', true, k.node, ['kite.good'], wrongs <= 1 && helps <= 1);
    if (!alive) return;
    if (res.levelUp) sfx.happy();
    await wait(300);
    newRound();
  }

  /** The star that this kite can get now, and that is the nearest. */
  function nearestNext(k) {
    let best = null;
    let bestD = Infinity;
    for (const s of stars) {
      if (!isNext(round, done, s.value)) continue;
      const d = Math.hypot(k.kite.x - s.x, k.kite.y - s.y);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best && { star: best, d: bestD };
  }

  function steerTo(k, to) {
    const kx = (to.x - k.kite.x) / ((size.box.x1 - size.box.x0) * 0.18);
    const ky = (k.kite.y - to.y) / ((size.box.y1 - size.box.y0) * 0.18);
    const one = (v) => Math.min(1, Math.max(-1, v));
    return { x: one(kx), y: one(ky) };
  }

  function moveKite(k, f, now) {
    k.kite ||= { ...homeOf(k), vx: 0, vy: 0 };
    const home = now < homeUntil || !listening;
    let steer = k.steer;
    let pull = null;
    if (home) steer = round && round.kind === 'way' ? steerTo(k, homeOf(k)) : null;
    else {
      const near = nearestNext(k);
      if (mode === 'touch') steer = k.to ? steerTo(k, k.to) : null;
      else if (round.auto && near) steer = { x: steer?.x || 0, y: steerTo(k, near.star).y };
      // A right star that is near pulls the kite a little.
      if (near && near.d < size.star * 1.7) pull = near.star;
    }
    k.kite = flyKite(k.kite, steer, f.dt, size.box, pull);
    if (home) return;
    const on = stars.find((s) => Math.hypot(k.kite.x - s.x, k.kite.y - s.y) < size.star * 0.75 + size.kite * 0.25);
    if (!on) {
      k.on = null;
      k.onFor = Math.min(0, k.onFor + f.dt);
      return;
    }
    if (isNext(round, done, on.value)) {
      getStar(k, on, now);
      return;
    }
    if (k.on !== on.id) {
      k.on = on.id;
      k.onFor = Math.min(0, k.onFor);
    }
    k.onFor += f.dt;
    if (k.onFor >= CHOOSE_S) wrongStar(k, on, now);
  }

  function drawKite(k, hand) {
    const { x, y, vx } = k.kite;
    const h = size.kite * 1.25;
    const angle = Math.max(-28, Math.min(28, (vx / (size.W || 1)) * 70));
    k.node.style.width = `${size.kite}px`;
    k.node.style.transform = `translate(${x - size.kite / 2}px, ${y - h * 0.4}px) rotate(${angle.toFixed(1)}deg)`;
    // The string goes from the kite to the hand of the child.
    const dx = hand.x - x;
    const dy = hand.y - y;
    k.string.style.width = `${Math.hypot(dx, dy)}px`;
    k.string.style.transform = `translate(${x}px, ${y}px) rotate(${Math.atan2(dy, dx)}rad)`;
  }

  scene.addEventListener('pointerdown', (e) => {
    if (mode !== 'touch' || !listening || e.target.closest('.kt-star') || !size) return;
    const at = scene.getBoundingClientRect();
    kidOf(0).to = { x: e.clientX - at.left, y: Math.min(size.box.y1, e.clientY - at.top), star: 0 };
  });

  stage.onFrame((f) => {
    if (!alive || mode === 'setup') return;
    const now = performance.now();
    size = measure(f);
    if (!round) return;
    if (!stars.length && !done && !listening) placeStars();
    const here = mode === 'touch' ? [{ id: 0, present: true }] : f.players.filter((p) => p.present);
    for (const k of kids.values()) k.present = here.some((p) => p.id === k.id);
    for (const p of here) {
      const k = kidOf(p.id);
      k.present = true;
      if (p.pose && k.pose !== p.pose) {
        k.pose = p.pose;
        k.steer = steerOf(p.pose);
      }
      if (!f.paused) moveKite(k, f, now);
      if (!k.kite) continue;
      const seenHands = (p.hands || []).filter((h) => h.seen);
      const hand = seenHands.length ? seenHands.reduce((a, b) => (a.y < b.y ? a : b)) : p.neck || { x: size.W / 2, y: size.H };
      drawKite(k, hand);
    }
    for (const k of kids.values()) {
      k.node.classList.toggle('is-hidden', !k.present);
      k.string.classList.toggle('is-hidden', !k.present);
    }
    for (const s of stars) {
      if (round.kind === 'way') Object.assign(s, wayPlace(s.value, size.box));
      s.node.style.width = s.node.style.height = `${size.star * 2}px`;
      s.node.style.left = `${s.x - size.star}px`;
      s.node.style.top = `${s.y - size.star}px`;
    }
    scene.dataset.on = listening && !f.paused && now >= homeUntil ? '1' : '0';
    scene.dataset.kind = round.kind;
    scene.dataset.next = round.kind === 'any' ? '' : String(round.list[done] ?? '');
    if (listening && !f.paused && now - lastGood > HELP_MS) {
      lastGood = now;
      helps++;
      speakAll(round.kind === 'any' || mode === 'touch' ? instruction() : [...instruction(), { pause: 200 }, 'kite.any']);
      const s = stars.find((x) => isNext(round, done, x.value));
      s?.node.classList.add('is-help');
    }
  });

  stage.ready.then((m) => {
    if (!alive) return;
    mode = m;
    scene.classList.toggle('is-touch', mode === 'touch');
    newRound();
  });

  return () => {
    alive = false;
    listening = false;
    stage.stop();
  };
}
