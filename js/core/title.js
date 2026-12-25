// The title screen: the name of the app in letters of clay, Sỏi, the Play button, and some small animals that visit.
//
// Everything on it answers to a touch: a letter jumps and plays a note, an animal goes away, and Sỏi jumps, waves, or turns around.
// When no one touches the screen, something small happens every few seconds. One thing at a time, so that the Play button stays the
// main thing. When the device asks for less motion, nothing moves alone.
//
// The status card at the top is for the parents (js/core/update.js): how far the first download is, or a new version.

import { t } from './i18n.js';
import { icons } from './icons.js';
import { el, onTap, alsoTap, dedication, wait } from './ui.js';
import { sfx, instruments, unlockSound, SCALE } from './sound.js';
import { speak, unlockSpeech } from './speech.js';
import { soiFile } from './mascot.js';
import { onUpdate, onReady } from './update.js';
import { onVoiceDownload } from './voicepack.js';
import { onInstall, promptInstall } from './install.js';
import { layoutNow, onLayout, part, sceneBox, worldData, worldFile } from './scene.js';
import { HELLOS, nextAct, statusOf } from '../logic/title.js';

const LETTERS = ['c', 'o', 'i', 'n', 'e'];
/** The notes of the letters. */
const NOTES = [0, 2, 3, 4, 5];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const at = (x, y, more = '') => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) ${more}`;

/** Sỏi with many pictures. Only one shows, so a change of the picture does not blink. */
function actor() {
  const files = { happy: soiFile('happy'), curious: soiFile('curious'), surprised: soiFile('surprised'), sleepy: soiFile('sleepy'), 'wave-a': worldFile('soi-wave-a'), 'wave-b': worldFile('soi-wave-b'), joy: worldFile('soi-joy'), 'run-a': worldFile('soi-run-a'), 'run-b': worldFile('soi-run-b') };
  const pics = Object.fromEntries(Object.entries(files).map(([id, src]) => [id, el('img', { attrs: { src, alt: '', draggable: 'false' } })]));
  const blink = el('img', { class: 'soi-blink', attrs: { src: worldFile('soi-blink'), alt: '' } });
  const body = el('div', { class: 'ts-soi-body' }, [...Object.values(pics), blink]);
  const node = el('div', { class: 'start-soi ts-soi' }, [body]);
  const show = (id) => { for (const [k, img] of Object.entries(pics)) img.classList.toggle('is-on', k === id); blink.classList.toggle('is-on', id === 'happy'); };
  show('happy');
  return { node, body, show };
}

/** The card for the parents. It shows only when there is something to tell. */
function statusCard() {
  const text = el('span', { class: 'ts-status-text' }), number = el('b', { class: 'ts-status-number' }), fill = el('i');
  const bar = el('span', { class: 'ts-status-bar' }, [fill, el('img', { attrs: { src: soiFile('happy'), alt: '' } })]);
  const card = el('div', { class: 'ts-status', attrs: { role: 'status' } }, [el('span', { class: 'ts-status-line' }, [text, number]), bar]);
  return (s) => {
    card.classList.toggle('is-on', Boolean(s));
    if (!s) return card;
    card.dataset.kind = s.kind;
    text.textContent = t(`start.${s.kind}`);
    number.textContent = s.percent == null ? '' : `${s.percent}%`;
    bar.hidden = s.percent == null;
    card.style.setProperty('--done', `${s.percent ?? 100}%`);
    return card;
  };
}

/**
 * @param {HTMLElement} app the place for the screen
 * @param {() => void} onPlay the child touched the Play button
 */
export function showTitle(app, onPlay) {
  let alive = true, busy = false, lastTouch = performance.now(), hello = 0, last = null;
  const play = el('button', { class: 'play-btn', html: icons.play, attrs: { type: 'button', 'aria-label': t('ui.play') } });
  const soi = actor(), air = el('div', { class: 'ts-air', attrs: { 'aria-hidden': 'true' } }), ground = el('div', { class: 'ts-air ts-ground', attrs: { 'aria-hidden': 'true' } });
  const { title: word } = worldData();
  const letters = LETTERS.map((id, i) => {
    const [x, y, w, h] = word[id];
    const b = el('div', { class: 'ts-letter', style: { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, '--i': String(i) } }, [el('img', { attrs: { src: worldFile(`title-${id}`), alt: '', draggable: 'false' } })]);
    alsoTap(b, () => { touched(); hop(b.firstChild); instruments.key('musicbox', SCALE[NOTES[i]] * 2); });
    return b;
  });
  const name = el('h1', { class: 'ts-name', attrs: { 'aria-label': t('app.name') }, style: { '--ratio': String(word.ratio) } }, letters);
  const install = el('button', { class: 'install-btn', html: icons.install, attrs: { type: 'button', hidden: '' } }, [el('span', { text: t('settings.installButton') })]);
  onTap(install, () => promptInstall());
  const setStatus = statusCard(), top = el('div', { class: 'ts-top' }, [setStatus(null), install]);
  // Behind all: the house of the child.
  const house = () => { const layout = layoutNow(), { size } = worldData().views.home[layout]; return sceneBox(size, [part(`home-${layout}`)]).scene; };
  const root = el('div', { class: 'screen start-screen world-screen' }, [house(), el('div', { class: 'ts-shade', attrs: { 'aria-hidden': 'true' } }), top, name, ground, air, soi.node, play, dedication('start-dedication')]);
  app.replaceChildren(root);

  const touched = () => { lastTouch = performance.now(); unlockSound(); };
  const here = () => alive && root.isConnected;
  const box = (node) => { const a = node.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };
  const run = (node, frames, o) => node.animate(frames, { easing: 'ease-in-out', ...(typeof o === 'number' ? { duration: o } : o) }).finished.catch(() => {});

  // ---- The letters ----

  /** A soft thing jumps: it becomes flat, long, and then flat again. */
  const hop = (node, high = 0.34, ms = 620) => run(node, [{ transform: 'none' }, { transform: 'scale(1.14, 0.82)', offset: 0.18 }, { transform: `translateY(${-high * 100}%) scale(0.92, 1.1)`, offset: 0.48 }, { transform: 'scale(1.1, 0.88)', offset: 0.78 }, { transform: 'none' }], ms);
  const wave = () => Promise.all(letters.map(async (b, i) => { await wait(i * 110); if (here()) await hop(b.firstChild, 0.2, 560); }));

  // ---- Sỏi ----

  const flap = async (a, b, times, ms) => { for (let i = 0; i < times && here(); i++) { soi.show(i % 2 ? b : a); await wait(ms); } };
  const ACTS = {
    async wave() { await flap('wave-a', 'wave-b', 6, 190); },
    async jump() { soi.show('joy'); await run(soi.body, [{ transform: 'none' }, { transform: 'scale(1.1, 0.86)', offset: 0.16 }, { transform: 'translateY(-34%) scale(0.94, 1.07)', offset: 0.46 }, { transform: 'scale(1.09, 0.89)', offset: 0.76 }, { transform: 'none' }], { duration: 640, iterations: 2 }); },
    async turn() { soi.show('joy'); await run(soi.body, [{ transform: 'scaleX(1)' }, { transform: 'translateY(-12%) scaleX(-1)', offset: 0.33 }, { transform: 'translateY(-12%) scaleX(1)', offset: 0.66 }, { transform: 'scaleX(1)' }], 760); await flap('joy', 'joy', 1, 200); },
    async tickle() { soi.show('joy'); await run(soi.body, [{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '6deg' }, { rotate: '0deg' }], { duration: 260, iterations: 4 }); },
    async look() { soi.show('curious'); await run(soi.body, [{ rotate: '0deg' }, { rotate: '-6deg', offset: 0.25 }, { rotate: '-6deg', offset: 0.45 }, { rotate: '6deg', offset: 0.7 }, { rotate: '6deg', offset: 0.85 }, { rotate: '0deg' }], 2200); },
    /** Sỏi runs out at the right, and comes back from the left. */
    async round() { const b = box(soi.node), W = root.clientWidth; await dash(0, W - b.x + 20); if (here()) await dash(-b.x - b.w - 20, 0); },
  };
  async function dash(from, to) {
    let on = true;
    const legs = (async () => { for (let i = 0; on && here(); i++) { soi.show(i % 2 ? 'run-b' : 'run-a'); await wait(105); } })();
    await run(soi.node, [{ transform: at(from, 0) }, { transform: at(to, 0) }], { duration: 420 + Math.abs(to - from) * 2.1, easing: to === 0 ? 'cubic-bezier(0.2, 0.6, 0.3, 1)' : 'cubic-bezier(0.5, 0, 0.8, 0.6)', fill: 'forwards' });
    on = false;
    await legs;
    if (to === 0) soi.node.getAnimations().forEach((a) => a.cancel());
  }
  async function act(id) {
    if (busy || !here()) return;
    busy = true;
    await ACTS[id]();
    if (here()) soi.show('happy');
    busy = false;
  }
  alsoTap(soi.node, () => {
    touched();
    unlockSpeech();
    if (busy) { sfx.pop(); return; }
    const { act: id, say } = HELLOS[hello++ % HELLOS.length];
    sfx.up();
    act(id);
    if (say) speak(say);
  });

  // ---- The visitors ----

  /** An animal with two pictures. A touch sends it away. */
  function visitor(id, { ms, width, noise = sfx.pop, layer = air }) {
    const pics = ['a', 'b'].map((k) => el('img', { attrs: { src: worldFile(`tet-${id}-${k}`), alt: '', draggable: 'false' } }));
    const inner = el('div', { class: 'ts-guest-body' }, pics), node = el('div', { class: `ts-guest ts-${id}`, style: { width: `${width}px` } }, [inner]);
    let frame = 0, moving = null;
    const v = { node, inner, gone: false, pose(k) { pics.forEach((p, i) => p.classList.toggle('is-on', i === k)); } };
    v.pose(0);
    const clock = ms && setInterval(() => v.pose(frame ^= 1), ms);
    v.move = async (frames, o) => { if (v.gone || !here()) return; moving = node.animate(frames, { fill: 'forwards', easing: 'ease-in-out', ...o }); await moving.finished.catch(() => {}); };
    v.leave = () => { clearInterval(clock); node.remove(); };
    v.scare = async () => {
      if (v.gone) return;
      v.gone = true;
      const now = getComputedStyle(node).transform, side = Math.random() < 0.5 ? -1 : 1;
      moving?.cancel();
      node.style.transform = now;
      await run(node, [{ transform: now }, { transform: `translate(${side * root.clientWidth * 0.8}px, ${-root.clientHeight * 0.5}px) ${now}` }], { duration: 1300, easing: 'ease-in', fill: 'forwards' });
    };
    alsoTap(node, () => { touched(); noise(); v.scare(); });
    layer.append(node);
    return v;
  }
  const VISITS = {
    /** A butterfly comes, sits on the nose of Sỏi, and goes on. */
    async butterfly() {
      const size = Math.min(64, root.clientWidth * 0.13), v = visitor('butterfly', { ms: 130, width: size }), b = box(soi.node), W = root.clientWidth, H = root.clientHeight;
      const nose = [b.x + b.w * 0.55 - size / 2, b.y + b.h * 0.36 - size * 0.62], left = Math.random() < 0.5, x0 = left ? -size * 1.4 : W + size * 0.4;
      await v.move([{ transform: at(x0, H * 0.3) }, { transform: at(W * (left ? 0.24 : 0.76), H * 0.2) }, { transform: at(W * (left ? 0.62 : 0.38), H * 0.42) }, { transform: at(W * (left ? 0.72 : 0.3), H * 0.56) }, { transform: at(...nose) }], { duration: 5200 });
      if (!v.gone && !busy && here()) {
        busy = true;
        soi.show('surprised');
        await wait(1500);
        if (here()) soi.show('happy');
        busy = false;
      }
      await v.move([{ transform: at(...nose) }, { transform: at(W * 0.5, H * 0.34) }, { transform: at(left ? W + size : -size * 2, H * 0.1) }], { duration: 3200, easing: 'ease-in' });
      if (v.gone) await wait(1300);
      v.leave();
    },
    /** A sparrow comes to the letters and jumps from one to the next. Each letter goes down a little under it. */
    async sparrow() {
      const size = Math.min(74, root.clientWidth * 0.15), v = visitor('sparrow', { width: size }), W = root.clientWidth;
      const spot = (b) => { const r = box(b); return [r.x + r.w / 2 - size / 2, r.y - size * 0.8]; }, order = Math.random() < 0.5 ? [4, 3, 1, 0] : [0, 1, 3, 4], side = order[0] ? 1 : -1;
      const fly = async (from, to, ms, high) => {
        v.pose(1);
        await v.move([{ transform: at(...from) }, { transform: at((from[0] + to[0]) / 2, Math.min(from[1], to[1]) - high) }, { transform: at(...to) }], { duration: ms });
        v.pose(0);
      };
      let from = [side > 0 ? W + 20 : -size - 20, box(name).y - 10];
      for (const i of order) {
        const to = spot(letters[i]);
        await fly(from, to, from[0] < -size || from[0] > W ? 1500 : 480, 26);
        if (v.gone || !here()) break;
        run(letters[i].firstChild, [{ transform: 'none' }, { transform: 'scale(1.07, 0.88)' }, { transform: 'none' }], 320);
        await wait(rand(350, 900));
        from = to;
      }
      if (!v.gone) await fly(from, [side > 0 ? -size - 20 : W + 20, from[1] - 90], 1700, 40); else await wait(1300);
      v.leave();
    },
    /** A rooster walks behind Sỏi. */
    async rooster() {
      const b = box(soi.node), size = b.h * 0.62, v = visitor('rooster', { ms: 0, width: size, layer: ground, noise: () => { sfx.up(); } }), W = root.clientWidth, y = b.y + b.h * 0.93 - size;
      const walk = v.inner.animate([{ rotate: '-3deg', translate: '0 0' }, { rotate: '3deg', translate: '0 -5%' }, { rotate: '-3deg', translate: '0 0' }], { duration: 520, iterations: Infinity });
      await v.move([{ transform: at(W + 10, y) }, { transform: at(W * 0.74, y) }], { duration: 2600, easing: 'linear' });
      if (!v.gone) { walk.pause(); for (let i = 0; i < 4 && !v.gone; i++) { v.pose(i % 2 ? 0 : 1); await wait(300); } walk.play(); }
      await v.move([{ transform: at(W * 0.74, y) }, { transform: at(-size - 20, y) }], { duration: W * 9, easing: 'linear' });
      if (v.gone) await wait(1300);
      v.leave();
    },
    async letters() { await wave(); },
    async soi() { await act(['wave', 'look', 'jump', 'round'][Math.floor(Math.random() * 4)]); },
  };

  async function live() {
    if (calm()) return;
    // Sỏi of the first picture (index.html) sits at the same place, so the change does not show.
    await wait(500);
    await act('wave');
    while (here()) {
      await wait(rand(1600, 3200));
      if (!here()) return;
      if (document.hidden) continue;
      // With no one there, Sỏi sleeps. A touch wakes Sỏi.
      if (performance.now() - lastTouch > SLEEP_MS && !busy) {
        soi.show('sleepy');
        soi.node.classList.add('is-asleep');
        while (here() && performance.now() - lastTouch > SLEEP_MS) await wait(300);
        soi.node.classList.remove('is-asleep');
        if (!here()) return;
        await act('jump');
        continue;
      }
      last = nextAct(Math.random, last);
      await VISITS[last]();
    }
  }
  const wake = () => { lastTouch = performance.now(); };
  root.addEventListener('pointerdown', wake);

  // ---- The status card ----

  const seen = { update: null, voice: null, ready: false };
  const tell = () => { if (alive) setStatus(statusOf(seen)); };
  const stopUpdate = onUpdate((u) => { seen.update = { ...u }; tell(); });
  const stopVoice = onVoiceDownload((v) => { seen.voice = v; tell(); });
  const stopInstall = onInstall((s) => { install.hidden = !s.can; });
  onReady(() => {
    seen.ready = true;
    tell();
    if (!busy) act('jump');
  });
  const stopLayout = onLayout(() => root.querySelector('.w-scene')?.replaceWith(house()));

  onTap(play, onPlay);
  play.addEventListener('click', onPlay);
  live();
  return () => {
    alive = false;
    stopLayout();
    stopUpdate();
    stopVoice();
    stopInstall();
    onReady(null);
  };
}
/** After this time with no touch, Sỏi sleeps. */
const SLEEP_MS = 45000;
