// Shared parts of the user interface.

import { t, getLang } from './i18n.js';
import { speak, speakAll, speakBoth, stopSpeech } from './speech.js';
import { sfx } from './sound.js';
import { icons } from './icons.js';
import { mascot } from './mascot.js';
import { cut, crayon, scribble } from './paper.js';
import { starPath } from './paper-art.js';
import { record, changeLevel, gameLevel, totalStars, giftCount, rampStep, levelBack } from './state.js';
import { picture } from './images.js';
import { newSticker } from '../logic/stickers.js';
import { ASK_NEXT } from '../logic/progress.js';
import { newThing, thingFile } from '../logic/world.js';
import { isTap, isTextHigh } from '../logic/lost.js';
import { watchStage, wobble } from './lost.js';

/**
 * Make an element.
 * @param {string} tag
 * @param {object} [props] class, attrs, html, dataset, style
 * @param {Array<Node|null>} [children]
 */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.html != null) node.innerHTML = props.html;
  if (props.text != null) node.textContent = props.text;
  for (const [k, v] of Object.entries(props.style || {})) {
    if (k.startsWith('--')) node.style.setProperty(k, v);
    else node.style[k] = v;
  }
  if (props.dataset) Object.assign(node.dataset, props.dataset);
  for (const [k, v] of Object.entries(props.attrs || {})) if (v != null) node.setAttribute(k, v);
  for (const c of children) if (c) node.append(c);
  return node;
}

export { wobble };

export const SVG_NS = 'http://www.w3.org/2000/svg';

export function svgEl(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) node.setAttribute(k, v);
  for (const c of children) if (c) node.append(c);
  return node;
}

/**
 * Call fn when the user taps the element. It uses Pointer Events.
 * The Enter key and the Space key also work.
 */
export function onTap(node, fn) {
  let start = null;
  // The D-pad of a game controller can go to this element (see js/core/gamepad.js).
  node.dataset.pad = '';
  node.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    node.classList.add('is-pressed');
  });
  const end = () => { start = null; node.classList.remove('is-pressed'); };
  node.addEventListener('pointerup', (e) => {
    const s = start;
    end();
    if (!s || s.id !== e.pointerId) return;
    // The finger of a child slides: it is a tap as long as it stays on the thing.
    if (isTap(s, { x: e.clientX, y: e.clientY }, node.getBoundingClientRect())) fn(e);
  });
  node.addEventListener('pointercancel', end);
  node.addEventListener('pointerleave', end);
  node.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn(e);
    }
  });
  return node;
}

/**
 * A picture that does the same as a control near it, or that tells something. A finger can use it. The D-pad of a controller
 * does not stop there, so the way through the controls stays short.
 */
export function alsoTap(node, fn) {
  onTap(node, fn);
  delete node.dataset.pad;
  node.dataset.own = 'tap';
  return node;
}

/** A round button with an icon and a label for screen readers. */
export function iconButton(icon, labelKey, fn, className = '') {
  const b = el('button', {
    class: `icon-btn ${className}`,
    html: icons[icon] || icon,
    attrs: { type: 'button', 'aria-label': t(labelKey) },
  });
  if (fn) onTap(b, fn);
  return b;
}

/**
 * The small "EN" button (or "VI" button in English mode).
 * A tap speaks the word in the current language and then in the other language.
 */
export function langBadge(key, params) {
  const b = el('button', {
    class: 'lang-badge',
    text: t('ui.otherLangBadge'),
    attrs: { type: 'button', 'aria-label': t('ui.otherLangLabel') },
  });
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  onTap(b, (e) => {
    e.stopPropagation();
    sfx.tap();
    speakBoth(key, params);
  });
  return b;
}

/** Wait for a time in milliseconds. */
export function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** The screen that the Home button of a game opens: the map, a place, or the list of the games. */
let backScreen = '#/';
export function setBackScreen(hash) {
  backScreen = hash || '#/';
}
export const getBackScreen = () => backScreen;

/**
 * Make the screen of a game: a Home button, a speaker button, and a stage.
 * @returns {{root: HTMLElement, stage: HTMLElement, bar: HTMLElement, setInstruction: Function, say: Function}}
 */
export function gameScreen(container, game) {
  let instruction = [];
  const home = iconButton('home', 'ui.home', () => {
    stopSpeech();
    location.hash = backScreen;
  }, 'home-btn');
  const again = () => { const now = typeof instruction === 'function' ? instruction() : instruction; if (now.length) speakAll(now); };
  const speaker = iconButton('speaker', 'ui.repeat', again, 'speaker-btn');
  const tools = el('div', { class: 'bar-tools' });
  const bar = el('div', { class: 'game-bar' }, [home, tools, speaker]);
  const stage = el('main', { class: 'stage', attrs: { 'aria-label': t(`game.${game}.name`) } });
  const root = el('div', { class: `screen game-screen game-${game}` }, [bar, stage]);
  container.replaceChildren(root);
  const miss = watchStage(stage, again);
  return {
    /** The answer to a touch that did nothing, for a game with its own code for touches (see js/core/lost.js). */
    miss,
    root,
    stage,
    bar,
    tools,
    /** Set the instruction that the speaker button speaks again: keys, or a function that gives them. */
    setInstruction(items) {
      instruction = Array.isArray(items) || typeof items === 'function' ? items : [items];
    },
    /** Set the instruction and speak it now. */
    say(items) {
      this.setInstruction(items);
      return speakAll(instruction);
    },
  };
}

// The star for 5 good answers in a row: cut paper with crayon rays.
const BIG_STAR = `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"><g class="star-light">${crayon(Array.from({ length: 14 }, (_, i) => {
  const a = (i * Math.PI) / 7;
  const at = (r) => `${(60 + r * Math.cos(a)).toFixed(1)} ${(60 + r * Math.sin(a)).toFixed(1)}`;
  return `M${at(49)} L${at(i % 2 ? 60 : 64)}`;
}).join(' '), 'orange', 5)}</g>${cut(starPath(60, 63, 43, 0.54), 'yellow', { step: 8, high: 2.4 })}${scribble(60, 66, 17, 15, 'orange', { width: 3.6, gap: 7 })}</svg>`;

function overlay(className = '') {
  const layer = el('div', { class: `overlay ${className}` });
  document.body.append(layer);
  requestAnimationFrame(() => layer.classList.add('is-open'));
  return layer;
}

function closeOverlay(layer) {
  layer.classList.remove('is-open');
  setTimeout(() => layer.remove(), 250);
}

/** Show small stars and hearts that float up. */
export function burst(anchor) {
  const r = anchor?.getBoundingClientRect?.() || { left: innerWidth / 2 - 40, top: innerHeight / 2 - 40, width: 80, height: 80 };
  const layer = el('div', { class: 'burst', attrs: { 'aria-hidden': 'true' } });
  layer.style.left = `${r.left + r.width / 2}px`;
  layer.style.top = `${r.top + r.height / 2}px`;
  const bits = [
    'M12 1 L15 9 L23 9 L17 14 L19 22 L12 17 L5 22 L7 14 L1 9 L9 9 Z',
    'M12 21 C4 15 2 11 2 8 C2 4 5 2 8 2 C10 2 11 3 12 5 C13 3 14 2 16 2 C19 2 22 4 22 8 C22 11 20 15 12 21 Z',
    'M12 3 A9 9 0 1 1 11.9 3 Z',
  ];
  const colors = ['yellow', 'red', 'leaf', 'blue', 'orange', 'white', 'purple', 'pink', 'sea', 'yellow', 'red', 'leaf'];
  colors.forEach((color, i) => {
    const angle = (i / colors.length) * Math.PI * 2;
    // The bits go to two circles, one after the other.
    const far = i % 2 ? 128 : 84;
    const p = el('span', {
      class: 'burst-bit',
      html: `<svg viewBox="0 0 24 24">${cut(bits[i % bits.length], color, { step: 5, high: 1.2 })}</svg>`,
    });
    p.style.setProperty('--dx', `${Math.cos(angle) * far}px`);
    p.style.setProperty('--dy', `${Math.sin(angle) * far - 40}px`);
    p.style.setProperty('--turn', `${i % 2 ? 160 : -160}deg`);
    layer.append(p);
  });
  document.body.append(layer);
  setTimeout(() => layer.remove(), 1200);
}

let soiPop = null;
/** Sỏi comes up from the bottom corner for a short time. */
export function soiCheers() {
  soiPop?.remove();
  soiPop = mascot('happy', 'soi-pop');
  document.body.append(soiPop);
  const me = soiPop;
  setTimeout(() => me.remove(), 1800);
}

/** Praise for a correct answer: "Giỏi quá!", a happy sound, and a small animation. */
export function celebrate(anchor, extra = []) {
  sfx.happy();
  burst(anchor);
  soiCheers();
  return speakAll(['praise.great', ...extra]);
}

/** A soft and kind answer for a wrong answer. */
export function tryAgain(target) {
  if (target) {
    target.classList.remove('wiggle');
    void target.offsetWidth;
    target.classList.add('wiggle');
  }
  return speak('praise.tryAgain');
}

/**
 * Record an answer, praise the child, and show a star after 5 correct answers in a row.
 * The step of the game follows the child (see js/logic/progress.js). The child does not choose a level:
 * a star at the last step of a level goes to the next level, and Sỏi says so.
 * In the games of ASK_NEXT, the next level is another kind of play. There Sỏi asks first.
 * @param {boolean|null} [good] for the steps: true for a good answer, false for a hard one,
 *   null for no change. The default is the value of correct.
 * @returns {Promise<{levelUp: boolean, level: number}>}
 *   levelUp is true when the level changed (up or back). Then the game opens again.
 */
export async function answer(game, correct, anchor, extra = [], good = correct) {
  const starsBefore = totalStars(), giftsBefore = giftCount();
  const change = rampStep(game, good);
  const result = record(game, correct);
  if (!correct) {
    await tryAgain(anchor);
    if (change === 'levelDown') return easierLevel(game);
    return { levelUp: false, level: gameLevel(game) };
  }
  // Sỏi asked for this round on the snow island (js/games/snow.js): a present waits there now.
  if (result.present) document.querySelector('.home-btn')?.classList.toggle('has-present', backScreen === '#/play/snow');
  await celebrate(anchor, result.present ? [...extra, 'snow.back'] : extra);
  if (change === 'levelDown') return easierLevel(game);
  if (!result.star) return { levelUp: false, level: gameLevel(game) };
  const ask = result.suggestNext && ASK_NEXT.has(game);
  const go = await starPrompt(result.suggestNext, newSticker(starsBefore, totalStars()), ask, newThing(giftsBefore, giftCount()));
  if (result.suggestNext && go) {
    const level = changeLevel(game, gameLevel(game) + 1, true);
    return { levelUp: true, level };
  }
  return { levelUp: false, level: gameLevel(game) };
}

/**
 * Move the step of a game after a round that has no answer of its own, for example a round
 * with many mistakes. Returns true when the game must open again at an easier level.
 */
export async function rampRound(game, good) {
  if (rampStep(game, good) !== 'levelDown') return false;
  await easierLevel(game);
  return true;
}

/** Go back to the last step of the level before. Sỏi says it kindly. */
async function easierLevel(game) {
  const level = levelBack(game);
  await speak('praise.easier');
  return { levelUp: true, level };
}

/**
 * Show a star, and the new sticker and the new thing for the room if there are some. With a new thing, the
 * child can go back to the village. A child who does nothing plays on. If there is a next level, Sỏi says that it comes now.
 * With ask, Sỏi asks if the child wants the new game, and the child taps yes or no.
 * @returns {Promise<boolean>} true when the game goes to the next level.
 */
export function starPrompt(nextLevel, sticker = null, ask = false, thing = null) {
  return new Promise((resolve) => {
    const layer = overlay('star-layer');
    const star = el('div', { class: 'big-star', html: BIG_STAR });
    const soi = mascot('happy', 'star-soi');
    const prize = sticker ? el('div', { class: 'star-sticker' }, [picture(sticker)]) : null;
    const card = el('div', { class: 'dialog-card' }, [el('div', { class: 'star-row' }, [star, prize, thing ? giftPicture(thing) : null]), soi]);
    const praise = thing ? ['praise.star', 'room.gift', `room.thing.${thing}`] : sticker ? ['praise.star', 'stickers.new'] : ['praise.star'];
    layer.append(card);
    sfx.star();
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      closeOverlay(layer);
      resolve(value);
    };
    if (nextLevel && ask) {
      const yes = iconButton('check', 'ui.yes', () => { stopSpeech(); finish(true); }, 'answer-yes');
      const no = iconButton('again', 'ui.no', () => { stopSpeech(); finish(false); }, 'answer-no');
      card.append(el('div', { class: 'dialog-actions' }, [yes, no]));
      speakAll([...praise, 'praise.newGame']);
      return;
    }
    if (nextLevel) praise.push('praise.nextLevel');
    if (thing) {
      const village = iconButton('home', 'world.back', () => { stopSpeech(); done = true; closeOverlay(layer); location.hash = '#/room'; }, 'star-village');
      const more = iconButton('play', 'world.more', () => { stopSpeech(); finish(nextLevel); }, 'star-more');
      card.append(el('div', { class: 'dialog-actions' }, [village, more]));
      praise.push('world.stay');
    }
    speakAll(praise).then(() => wait(thing ? 2600 : 400)).then(() => finish(nextLevel));
    onTap(layer, () => finish(nextLevel));
  });
}

const giftPicture = (thing) => el('div', { class: 'star-gift' }, [el('img', { attrs: { src: thingFile(thing), alt: '' } })]);

/** Show a new thing for the room. A tap closes it. */
export function giftPrompt(thing) {
  return new Promise((resolve) => {
    const layer = overlay('star-layer');
    layer.append(el('div', { class: 'dialog-card' }, [giftPicture(thing), mascot('happy', 'star-soi')]));
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      closeOverlay(layer);
      resolve();
    };
    sfx.happy();
    speakAll(['room.gift', `room.thing.${thing}`]).then(() => wait(700)).then(finish);
    onTap(layer, finish);
  });
}

/** Ask yes or no with two large buttons. */
export function confirmDialog(questionKey, iconName = 'clear') {
  return new Promise((resolve) => {
    const layer = overlay('confirm-layer');
    const pic = el('div', { class: 'dialog-icon', html: icons[iconName] || '' });
    const finish = (value) => {
      stopSpeech();
      closeOverlay(layer);
      resolve(value);
    };
    const yes = iconButton('check', 'ui.yes', () => finish(true), 'answer-yes');
    const no = iconButton('cross', 'ui.no', () => finish(false), 'answer-no');
    layer.append(el('div', { class: 'dialog-card' }, [pic, el('div', { class: 'dialog-actions' }, [yes, no])]));
    speak(questionKey);
  });
}

let captionTimer = 0;
/** Show a text with a speaker icon when the device cannot speak. */
export function showCaption(text, lang) {
  let box = document.getElementById('caption');
  if (!box) {
    box = el('div', { class: 'caption', attrs: { id: 'caption', role: 'status' } });
    document.body.append(box);
  }
  box.replaceChildren(el('span', { class: 'caption-icon', html: icons.speaker }), el('span', { text, attrs: { lang } }));
  // The text must not cover the buttons that it talks about.
  const things = [...document.querySelectorAll('.stage :is([data-pad], button)')].filter((n) => n.checkVisibility?.({ visibilityProperty: true }) !== false).map((n) => n.getBoundingClientRect());
  const { offsetLeft, offsetWidth: w, offsetHeight: h } = box, left = offsetLeft - w / 2, bar = document.querySelector('.game-bar')?.getBoundingClientRect();
  const top = bar && bar.width > bar.height ? bar.bottom : 8, at = (y) => ({ left, right: left + w, top: y, bottom: y + h });
  box.classList.toggle('is-high', isTextHigh(at(innerHeight - 16 - h), at(top), things));
  box.classList.add('is-open');
  clearTimeout(captionTimer);
  captionTimer = setTimeout(() => box.classList.remove('is-open'), Math.min(6000, 1500 + text.length * 60));
}

/** A new screen starts with no caption of the screen before. */
export function hideCaption() {
  clearTimeout(captionTimer);
  document.getElementById('caption')?.classList.remove('is-open');
}

/** The name of the language, for example to show in the settings. */
export function langName(lang) {
  return t(`settings.lang.${lang}`, undefined, getLang());
}

const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true">${cut('M12 21 C4 15 2 11 2 8 C2 4 5 2 8 2 C10 2 11 3 12 5 C13 3 14 2 16 2 C19 2 22 4 22 8 C22 11 20 15 12 21 Z', 'red', { step: 4, high: 0.8 })}</svg>`;

/** The dedication of Coi Nè: a small heart and two short lines. */
export function dedication(className = '') {
  return el('p', { class: `dedication ${className}` }, [
    el('span', { class: 'dedication-heart', html: HEART }),
    el('span', { class: 'dedication-to', text: t('dedication.to') }),
    el('span', { class: 'dedication-from', text: t('dedication.from') }),
  ]);
}

/** Open the current game again, for example after the level changes. */
export function reloadGame() {
  window.dispatchEvent(new Event('coine:reload'));
}

/**
 * A button that works only after a hold of some seconds. It is a gate for parents.
 * A ring around the button fills while the parent holds it.
 */
export function holdButton(iconName, labelKey, onDone, className = '', ms = 3000) {
  const ring = `<svg viewBox="0 0 100 100" class="hold-ring" aria-hidden="true">
    <circle cx="50" cy="50" r="46" pathLength="100" class="hold-ring-bar"/></svg>`;
  const b = el('button', {
    class: `icon-btn hold-btn ${className}`,
    html: (icons[iconName] || '') + ring,
    attrs: { type: 'button', 'aria-label': t(labelKey) },
  });
  b.style.setProperty('--hold', `${ms}ms`);
  let timer = 0;
  const cancel = () => {
    clearTimeout(timer);
    b.classList.remove('is-holding');
  };
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cancel();
    b.classList.add('is-holding');
    timer = setTimeout(() => {
      b.classList.remove('is-holding');
      onDone();
    }, ms);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, cancel));
  return b;
}
