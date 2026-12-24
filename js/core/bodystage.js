// The stage of the body games: the camera picture as a mirror, a ring on the hands of each child,
// and the guide that helps the children stand at a good place.
//
// 1. The guide asks for the camera, and loads the body tracker (js/core/body.js).
// 2. It tells the children to step back or to come closer, until the camera sees one child well.
// 3. The game starts. When the camera sees nobody for a short time, the guide comes back.
// With no camera, the child can play with touch: the guide has a button for it.

import { t } from './i18n.js';
import { speak, stopSpeech } from './speech.js';
import { sfx } from './sound.js';
import { el, iconButton, wait } from './ui.js';
import { PAW } from './paper-art.js';
import { mascot } from './mascot.js';
import { startBody, cameraPermission } from './body.js';
import { cameraButton } from './camera-button.js';
import { installState } from './install.js';
import { cameraSteps } from '../logic/camera.js';
import {
  PLAYER_COLORS, toPoints, trackPlayers, aheadPose, isPresent, framing, handsOf, partSpots, legsSeen, neckOf, coverBox, toStage, seen,
} from '../logic/body.js';

// The camera must see a child well for this time before the game starts.
const OK_MS = 900;
// With nobody in the picture for this time, the game waits.
const NOBODY_MS = 2500;
// The guide does not speak more often than this, and says the same thing again after REPEAT_MS.
const TALK_GAP_MS = 3500;
const REPEAT_MS = 9000;

// The shape of a child, to show where to stand.
const OUTLINE = `<svg viewBox="0 0 100 160" aria-hidden="true">
  <circle cx="50" cy="26" r="17"/>
  <path d="M30 52 Q50 44 70 52 L78 96 Q72 100 66 96 L64 80 L62 112 L60 152 L52 152 L50 116 L48 152 L40 152 L38 112 L36 80 L34 96 Q28 100 22 96 Z"/>
</svg>`;

let saidTip = false;

/**
 * Make the stage of a body game.
 * @param {object} screen the game screen (see gameScreen in ui.js)
 * @param {HTMLElement} [options.glass] a globe: while the guide is open, the camera picture is in its round glass (css/globe.css)
 * @param {() => Promise<void>} [options.enter] what the child sees between the guide and the game
 * @returns {{layer: HTMLElement, ready: Promise<'camera'|'touch'>, onFrame: Function, mode: Function, stop: Function}}
 *   layer is the place for the game: it has the size of the stage. onFrame(fn) calls fn at each
 *   animation frame with {now, dt, W, H, paused, players, safe}; each player has its color, its
 *   pose (camera pixels), and its hands, head, and neck on the stage.
 */
export function bodyStage(screen, { glass = null, enter = null } = {}) {
  screen.root.classList.add('is-body');
  const video = el('video', { class: 'body-video', attrs: { muted: '', playsinline: '', autoplay: '', 'aria-hidden': 'true' } });
  const layer = el('div', { class: 'body-layer' });
  const marks = el('div', { class: 'body-marks', attrs: { 'aria-hidden': 'true' } });
  const outline = el('div', { class: 'body-outline', html: OUTLINE });
  const soi = mascot('happy', 'body-soi');
  const message = el('p', { class: 'body-message', attrs: { role: 'status' } });
  const ring = el('div', {
    class: 'body-progress',
    html: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" class="body-progress-back"/><circle cx="20" cy="20" r="16" class="body-progress-fill" pathLength="100"/></svg>',
  });
  const buttons = el('div', { class: 'body-buttons' });
  // The steps to allow the camera, when the browser blocks it.
  const steps = el('ol', { class: 'body-steps' });
  const tip = el('p', { class: 'body-tip', text: t('body.tip') });
  const card = el('div', { class: 'body-card' }, [soi, el('div', { class: 'body-card-text' }, [message, steps, ring, buttons, tip])]);
  const guide = el('div', { class: 'body-guide' }, [outline, card]);
  const root = el('div', { class: `body-stage is-setup ${glass ? 'has-glass' : ''}` }, [video, layer, glass, marks, guide]);
  // The outline of the child is in the glass, under the guide card.
  if (glass) glass.after(outline);
  video.addEventListener('playing', () => root.classList.add('is-live'));
  screen.stage.replaceChildren(root);

  let alive = true;
  let stopCamera = () => {};
  let mode = 'setup';
  let resolveReady;
  const ready = new Promise((r) => { resolveReady = r; });
  let players = [];
  let lookSize = { w: 640, h: 480 };
  let okSince = 0;
  let lastPresent = performance.now();
  let paused = false;
  let status = '';
  let permission = null;
  let said = { key: '', at: 0 };
  const listeners = [];
  const handNodes = new Map();

  /** Speak a line of the guide, but not too often. */
  function talk(key, params) {
    const now = performance.now();
    if (key === said.key && now - said.at < REPEAT_MS) return;
    if (key !== said.key && now - said.at < TALK_GAP_MS && said.key) return;
    said = { key, at: now };
    message.textContent = t(key, params);
    speak(key, params);
  }

  function show(key, params, { speakIt = true } = {}) {
    message.textContent = t(key, params);
    if (speakIt) talk(key, params);
  }

  function setButtons(list) {
    buttons.replaceChildren(...list);
  }

  /** The guide goes away. First the stage can show something, for example a flight into the glass. */
  async function leaveGuide(...names) {
    if (enter) {
      root.classList.add('is-entering');
      await enter();
    }
    root.classList.remove('is-entering', 'is-setup', ...names);
  }

  function playByTouch() {
    if (mode === 'touch') return;
    stopCamera();
    stopSpeech();
    mode = 'touch';
    players = [];
    leaveGuide('is-waiting', 'is-error', 'is-loading').then(() => {
      if (!alive) return;
      root.classList.add('is-touch');
      resolveReady('touch');
    });
  }

  function touchButton() {
    const b = iconButton('right', 'body.touch', playByTouch, 'body-touch');
    b.append(el('span', { text: t('body.touch') }));
    return b;
  }

  /** The steps for the parent, when the browser blocks the camera and its button does not help. */
  function showSteps(on) {
    steps.replaceChildren(...(on ? cameraSteps(navigator.userAgent, installState.installed) : [])
      .map((key) => el('li', { text: t(key, { host: location.host }) })));
  }

  /** The camera button of the browser. A tap makes the browser ask, also after "never allow". */
  function askButton() {
    return cameraButton({
      open: (stream) => {
        if (alive && mode === 'setup' && ['ask', 'blocked', 'denied'].includes(status)) start(stream);
        else stream.getTracks().forEach((track) => track.stop());
      },
      fail: () => {
        if (alive && status === 'blocked') showSteps(true);
      },
      press: () => {
        if (!alive) return;
        if (status === 'blocked') showSteps(true);
        else if (status === 'denied') start();
      },
    });
  }

  function onStatus(s) {
    if (!alive) return;
    status = s.status;
    root.dataset.status = status;
    if (status === 'camera' || status === 'ask') {
      show(status === 'ask' ? 'body.setup.ask' : 'body.setup.camera', undefined, { speakIt: status === 'ask' });
      setButtons([status === 'ask' && askButton(), touchButton()].filter(Boolean));
    } else if (status === 'loading') {
      ring.style.setProperty('--p', String(Math.round((s.progress || 0) * 100)));
      if (!root.classList.contains('is-loading')) {
        root.classList.add('is-loading');
        show('body.setup.loading');
      }
    } else if (status === 'on') {
      root.classList.remove('is-loading');
      setButtons([touchButton()]);
      if (!saidTip) {
        saidTip = true;
        said = { key: 'body.tip', at: performance.now() };
        message.textContent = t('body.setup.find');
        speak('body.tip').then(() => { if (alive && mode === 'setup') talk('body.setup.find'); });
      } else show('body.setup.find');
    } else {
      // An error: the camera or the tracker does not work.
      root.classList.remove('is-loading');
      root.classList.add('is-error');
      show(`body.err.${status}`);
      const ask = status === 'blocked' || status === 'denied' ? askButton() : null;
      const again = ask || iconButton('again', 'body.retry', () => start(), 'body-retry');
      setButtons(status === 'none' || status === 'unsupported' ? [touchButton()] : [again, touchButton()]);
      showSteps(status === 'blocked' && !ask);
      root.classList.toggle('has-steps', status === 'blocked' || Boolean(ask));
      watchPermission();
    }
  }

  /** A parent can allow the camera in the settings of the browser. Then the game starts again by itself. */
  async function watchPermission() {
    permission ||= await cameraPermission();
    if (!permission) return;
    permission.onchange = () => {
      // The camera button gives its own picture. Wait for it a moment, and do not open the camera two times.
      setTimeout(() => {
        if (alive && permission.state === 'granted' && root.classList.contains('is-error')) start();
      }, 1500);
    };
  }

  function onLook({ poses, w, h, at, now }) {
    if (!alive || mode === 'touch') return;
    lookSize = { w, h };
    players = trackPlayers(players, poses.map((lm) => toPoints(lm, w, h)), now, at);
    const present = players.filter((p) => isPresent(p, now));
    if (present.length) lastPresent = now;
    if (mode === 'setup') {
      if (!present.length) {
        okSince = 0;
        show('body.setup.find');
        return;
      }
      const states = present.map((p) => framing(p.pose, w, h));
      if (states.includes('ok')) {
        okSince ||= now;
        if (now - okSince >= OK_MS) begin(present.length);
        else message.textContent = t('body.setup.hold');
      } else {
        okSince = 0;
        show(states.includes('back') ? 'body.setup.back' : 'body.setup.closer');
      }
      return;
    }
    // In the game: wait while nobody is in the picture.
    const away = now - lastPresent > NOBODY_MS;
    if (away && !paused) {
      paused = true;
      root.classList.add('is-waiting');
      said = { key: '', at: 0 };
      show('body.setup.where');
    } else if (!away && paused) {
      paused = false;
      root.classList.remove('is-waiting');
      sfx.happy();
    } else if (paused) {
      show('body.setup.where');
    }
  }

  function begin(count) {
    mode = 'camera';
    const open = leaveGuide();
    sfx.happy();
    stopSpeech();
    const go = count > 1 ? speak('body.setup.okMany', { n: { key: `num.${count}` } }) : speak('body.setup.ok');
    Promise.all([go, open]).then(() => wait(200)).then(() => { if (alive) resolveReady('camera'); });
  }

  function start(opened) {
    stopCamera();
    mode = 'setup';
    root.classList.add('is-setup');
    root.classList.remove('is-touch', 'is-error', 'is-live');
    stopCamera = startBody({ video, opened, onStatus, onLook });
  }

  // The part of the stage that the bar of buttons does not cover.
  function safeArea(W, H) {
    const s = root.getBoundingClientRect();
    const b = screen.bar.getBoundingClientRect();
    const portrait = b.width >= b.height;
    return portrait
      ? { x0: 0, y0: Math.max(0, b.bottom - s.top), x1: W, y1: H }
      : { x0: Math.max(0, b.right - s.left), y0: 0, x1: W, y1: H };
  }

  function drawMarks(list) {
    const seenIds = new Set();
    for (const p of list) {
      for (const h of p.hands) {
        const id = `${p.id}-${h.side}`;
        seenIds.add(id);
        let node = handNodes.get(id);
        if (!node) {
          node = el('div', { class: 'body-hand', html: PAW });
          node.style.setProperty('--color', p.color);
          marks.append(node);
          handNodes.set(id, node);
        }
        node.classList.toggle('is-hidden', !h.seen || !p.present);
        node.style.width = node.style.height = `${h.r * 2}px`;
        node.style.transform = `translate(${h.x - h.r}px, ${h.y - h.r}px)`;
      }
      const tagId = `${p.id}-tag`;
      seenIds.add(tagId);
      let tag = handNodes.get(tagId);
      if (!tag) {
        tag = el('div', { class: 'body-tag', html: '<svg viewBox="0 0 24 24"><path d="M12 1 L15 9 L23 9 L17 14 L19 22 L12 17 L5 22 L7 14 L1 9 L9 9 Z"/></svg>' });
        tag.style.setProperty('--color', p.color);
        marks.append(tag);
        handNodes.set(tagId, tag);
      }
      tag.classList.toggle('is-hidden', !p.present);
      // The star stays in the stage, also when the head is at the top edge.
      tag.style.transform = `translate(${p.top.x - 20}px, ${Math.max(4, p.top.y - 48)}px)`;
    }
    for (const [id, node] of handNodes) {
      if (!seenIds.has(id)) {
        node.remove();
        handNodes.delete(id);
      }
    }
  }

  let last = performance.now();
  function frame(now) {
    if (!alive) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const W = root.clientWidth;
    const H = root.clientHeight;
    if (!W || !H) return;
    // In the glass, the camera picture is small, and the marks are in a box with the same size.
    const inGlass = glass && mode === 'setup' ? video.offsetWidth : 0;
    const box = inGlass ? coverBox(lookSize.w, lookSize.h, inGlass, inGlass) : coverBox(lookSize.w, lookSize.h, W, H);
    const list = mode === 'touch' ? [] : players.map((p) => {
      const scale = box.s;
      const size = p.size * scale;
      // The marks go to the place where the body is now, a moment after the last look.
      const ahead = aheadPose(p, performance.now());
      const hands = handsOf(ahead).map((h) => {
        const at = toStage(h, box);
        return { side: h.side, x: at.x, y: at.y, r: Math.max(26, size * 0.32), seen: seen(h) };
      });
      const head = partSpots(ahead).head?.[0];
      const top = head ? toStage({ x: head.x, y: head.y - head.r * 0.6 }, box) : toStage(neckOf(ahead), box);
      return {
        id: p.id,
        color: PLAYER_COLORS[p.id],
        present: isPresent(p, performance.now()),
        pose: p.pose,
        // The points where the body is now, a moment after the last look.
        ahead,
        size,
        hands,
        top,
        neck: toStage(neckOf(ahead), box),
        legs: legsSeen(p.pose),
      };
    });
    drawMarks(list);
    const info = {
      now, dt, W, H, paused: paused || mode === 'setup', players: list, safe: safeArea(W, H), mode,
      // The place on the stage of a circle of the camera picture, for example a knee of a pose.
      toStage: (c) => ({ ...c, ...toStage(c, box), r: (c.r || 0) * box.s }),
    };
    for (const fn of listeners) fn(info);
  }
  requestAnimationFrame(frame);
  start();

  return {
    layer,
    root,
    ready,
    mode: () => mode,
    onFrame(fn) {
      listeners.push(fn);
    },
    stop() {
      alive = false;
      if (permission) permission.onchange = null;
      stopCamera();
    },
  };
}
