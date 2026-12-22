// Game: Find the differences (Tìm điểm khác). Two pictures look the same, but some things are not
// the same. The child taps each difference, on the left picture or on the right picture.

import { t } from '../core/i18n.js';
import { speak, stopSpeech } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, answer, wait, reloadGame } from '../core/ui.js';
import { picture } from '../core/images.js';
import { PAPER, cut, crayon } from '../core/paper.js';
import { gameLevel } from '../core/state.js';
import { makeRound, diffAt, goodRound, standAt, WIDTH, HEIGHT, BOARD } from '../logic/spot.js';

/** Shelves on a wall. Each row of toys stands on a board. The wallpaper has crayon stripes. */
const shelves = (rows) => `<svg viewBox="0 0 100 75" preserveAspectRatio="none" class="spot-bg" aria-hidden="true">
  <rect width="100" height="75" fill="${PAPER.cream}"/>
  ${crayon('M8 0 V75 M25 0 V75 M42 0 V75 M59 0 V75 M76 0 V75 M93 0 V75', 'straw', 1.6, 0.4)}
  ${Array.from({ length: rows }, (_, i) => {
    const y = ((i + 1) * HEIGHT) / rows - BOARD;
    return `${cut(`M-1 ${y} L101 ${y} L101 ${y + BOARD} L-1 ${y + BOARD} Z`, 'wood', { rough: 0.25, step: 5, high: 0.6 })}${crayon(`M4 ${y + BOARD / 2} H34 M42 ${y + BOARD / 2} H60 M70 ${y + BOARD / 2} H95`, 'straw', 0.7, 0.2)}`;
  }).join('')}</svg>`;

// What Sỏi says for each kind of difference.
function sayFound(d) {
  const o = { key: `pic.${d.from}` };
  if (d.kind === 'changed') return speak('spot.found.changed', { a: o, b: { key: `pic.${d.to}` } });
  return speak(`spot.found.${d.kind}`, { o });
}

export function mount(screen) {
  const level = gameLevel('spot');
  let alive = true;
  let busy = false;
  let round = null;
  let found = [];
  let misses = 0;
  let missesSinceFind = 0;
  let panels = [];
  let dots = null;
  let first = true;

  function place(node, x, y, size) {
    node.style.left = `${((x - size / 2) / WIDTH) * 100}%`;
    node.style.top = `${((y - size / 2) / HEIGHT) * 100}%`;
    node.style.width = `${(size / WIDTH) * 100}%`;
    node.style.height = `${(size / HEIGHT) * 100}%`;
  }

  function panel(list, side) {
    const box = el('button', { class: `spot-panel spot-${side}`, html: shelves(round.rows), attrs: { type: 'button', 'aria-label': t('spot.picture') } });
    for (const p of list) {
      if (p.hidden) continue;
      const { size, y } = standAt(p);
      const img = picture(p.pic, 'spot-pic');
      place(img, p.x, y, size);
      if (p.turn) img.classList.add('is-turned');
      if (p.hue) img.style.filter = `hue-rotate(${p.hue}deg) saturate(1.5)`;
      box.append(img);
    }
    box.addEventListener('pointerdown', (e) => tap(box, e));
    return box;
  }

  function ring(d, cls) {
    return panels.map((box) => {
      const r = el('span', { class: `spot-ring ${cls}` });
      place(r, d.x, d.y, d.r * 2);
      box.append(r);
      return r;
    });
  }

  function start() {
    round = makeRound(level);
    found = [];
    misses = 0;
    missesSinceFind = 0;
    busy = false;
    panels = [panel(round.left, 'left'), panel(round.right, 'right')];
    // The places of the differences, for the play-through test.
    panels[1].dataset.diffs = JSON.stringify(round.diffs.map((d) => [d.x, d.y]));
    dots = el('div', { class: 'spot-dots', attrs: { 'aria-hidden': 'true' } }, round.diffs.map(() => el('span', { class: 'spot-dot' })));
    screen.stage.replaceChildren(el('div', { class: 'spot-layout' }, [dots, el('div', { class: 'spot-pair' }, panels)]));
    const ask = { key: 'spot.find', params: { n: { key: `num.${round.diffs.length}` } } };
    screen.say(first ? ['spot.intro', ask] : [ask]);
    first = false;
  }

  async function tap(box, e) {
    if (busy) return;
    const r = box.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * WIDTH;
    const y = ((e.clientY - r.top) / r.height) * HEIGHT;
    const i = diffAt(round, found, x, y);
    if (i < 0) {
      misses += 1;
      missesSinceFind += 1;
      sfx.tap();
      const dot = el('span', { class: 'spot-miss' });
      place(dot, x, y, 8);
      box.append(dot);
      setTimeout(() => dot.remove(), 600);
      // A soft word, not each time. After some wrong taps, one difference shines.
      if (missesSinceFind === 1) speak('praise.tryAgain');
      if (missesSinceFind === 3) hint();
      return;
    }
    found.push(i);
    missesSinceFind = 0;
    screen.stage.querySelectorAll('.spot-ring.is-hint').forEach((n) => n.remove());
    sfx.pop();
    ring(round.diffs[i], 'is-found');
    dots.children[found.length - 1].classList.add('is-on');
    stopSpeech();
    if (found.length < round.diffs.length) {
      sayFound(round.diffs[i]);
      return;
    }
    busy = true;
    await sayFound(round.diffs[i]);
    if (!alive) return;
    const res = await answer('spot', true, panels[1], ['spot.allFound'], goodRound(misses));
    if (!alive) return;
    if (res.levelUp) return reloadGame();
    await wait(500);
    if (alive) start();
  }

  function hint() {
    const left = round.diffs.findIndex((_, i) => !found.includes(i));
    if (left < 0) return;
    screen.stage.querySelectorAll('.spot-ring.is-hint').forEach((n) => n.remove());
    ring(round.diffs[left], 'is-hint');
    speak('spot.hint');
  }

  start();
  return () => { alive = false; };
}
