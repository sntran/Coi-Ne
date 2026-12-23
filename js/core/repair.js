// The repairs of the first day: the roof (shapes), the garden (count the weeds, then the same plants), and
// the bridge (planks in the order of their numbers). The rules are in js/logic/world.js.

import { t } from './i18n.js';
import { sfx } from './sound.js';
import { speak, speakAll } from './speech.js';
import { el, onTap, wait, burst, soiCheers, tryAgain, giftPrompt } from './ui.js';
import { draggable } from './drag.js';
import { shuffle } from '../logic/random.js';
import { getWorld, saveWorld, giftCount } from './state.js';
import { part, worldFile, pointStyle } from './scene.js';
import { openTheFar } from './map.js';
import { REPAIRS, piecesLeft, fits, putPiece, isRepaired, newThing } from '../logic/world.js';

/** What Sỏi says for a piece. */
const WORD = {
  'roof-circle': 'shape.circle', 'roof-square': 'shape.square', 'roof-triangle': 'shape.triangle', 'roof-rectangle': 'shape.rectangle',
  'plant-carrot': 'farm.crop.carrot.1', 'plant-tomato': 'farm.crop.tomato.1', 'plant-melon': 'farm.crop.watermelon.1',
};
/** The clean shapes of the tile pieces and of their holes, in a box of 100 x 100. */
const SHAPE = {
  'roof-circle': '<circle cx="50" cy="50" r="48"/>', 'roof-square': '<rect x="5" y="5" width="90" height="90" rx="4"/>',
  'roof-triangle': '<path d="M50 4 L98 94 H2 Z"/>', 'roof-rectangle': '<rect x="0" y="28" width="100" height="44" rx="4"/>',
};
const line = (piece) => SHAPE[piece].replace('/>', ' class="w-line"/>');
/** A piece of the roof: tiles in a clean shape. */
const tiles = (piece, layout) => `<svg class="w-shape" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="clip-${piece}">${SHAPE[piece]}</clipPath>
  <image href="${worldFile(`roof-square-${layout}`)}" x="-6" y="-6" width="112" height="112" preserveAspectRatio="none" clip-path="url(#clip-${piece})"/>${line(piece)}</svg>`;
const numberOf = (piece) => piece.match(/^plank-(\d)$/)?.[1];
const middle = ([x, y, w, h]) => [x + w / 2, y + h / 2];

/**
 * Start a repair in the scene of a place.
 * @returns {Function} a function that stops it
 */
export function startRepair({ id, screen, scene, first, view, layout, ready, onDone }) {
  const rule = REPAIRS[id], boxes = view.pieces;
  const tray = el('div', { class: `w-tray w-tray-${id}` });
  const holes = new Map();
  let picked = null, misses = 0, stopped = false;
  screen.root.append(tray);

  const put = (piece, className = '') => {
    const img = part(`${piece}-${layout}`, boxes[piece], `w-piece-in ${className}`);
    img.dataset.piece = piece;
    scene.append(img);
    return img;
  };
  const pick = (node) => {
    tray.querySelectorAll('.is-picked').forEach((n) => n.classList.remove('is-picked'));
    picked = node;
    node?.classList.add('is-picked');
    scene.classList.toggle('is-choosing', !!node);
  };

  /** Try to put a piece in a hole. A wrong hole is not a problem: the piece goes back, and Sỏi says it softly. */
  const place = (node, hole) => {
    const piece = node.dataset.piece;
    if (!fits(getWorld(), id, piece, hole)) {
      misses += 1;
      node.classList.add('is-back');
      setTimeout(() => node.classList.remove('is-back'), 350);
      node.style.transform = '';
      tryAgain(node);
      // After two mistakes, the right hole or the next piece shows itself.
      if (misses >= 2) (rule.order ? tray.querySelector(`[data-piece="${piecesLeft(getWorld(), id)[0]}"]`) : holes.get(piece))?.classList.add('is-hint');
      return;
    }
    misses = 0;
    pick(null);
    saveWorld(putPiece(getWorld(), id, piece));
    sfx.snap();
    const img = put(piece, 'is-new');
    burst(img);
    node.remove();
    holes.get(piece)?.remove();
    holes.delete(piece);
    scene.querySelectorAll('.is-hint').forEach((n) => n.classList.remove('is-hint'));
    if (!check()) speak(numberOf(piece) ? `num.${numberOf(piece)}` : WORD[piece]);
  };

  /** Where the child let go of a piece: the nearest hole, or null. */
  const holeAt = (x, y) => {
    const r = scene.getBoundingClientRect();
    const near = piecesLeft(getWorld(), id).map((p) => {
      const [cx, cy] = middle(boxes[p]);
      const reach = Math.max(70, (Math.max(boxes[p][2] * r.width, boxes[p][3] * r.height) / 100) * 0.75);
      return { p, far: Math.hypot(r.left + (cx * r.width) / 100 - x, r.top + (cy * r.height) / 100 - y) / reach };
    }).filter((h) => h.far < (rule.order ? 3 : 1)).sort((a, b) => a.far - b.far);
    return near[0]?.p || null;
  };

  // After a tap on a piece, a tap near a hole is also good. So a small finger does not have to hit it exactly.
  if (!rule.order) scene.addEventListener('click', (e) => {
    const hole = picked && !e.target.closest('.w-hole') && holeAt(e.clientX, e.clientY);
    if (hole) place(picked, hole);
  });

  const trayPiece = (piece) => {
    const number = numberOf(piece);
    const label = number ? t(`num.${number}`) : t(WORD[piece]);
    const picture = SHAPE[piece] ? el('span', { html: tiles(piece, layout) }).firstElementChild : el('img', { attrs: { src: worldFile(`${piece}-${layout}`), alt: '', draggable: 'false' } });
    const node = el('button', { class: `w-piece w-${piece}`, dataset: { piece }, attrs: { type: 'button', 'aria-label': label } }, [
      picture,
      number ? el('span', { class: 'w-number', text: number }) : null,
    ]);
    const tap = () => {
      if (rule.order) return place(node, null);
      pick(picked === node ? null : node);
      return speak(WORD[piece]);
    };
    node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
    let from = null;
    draggable(node, {
      onTap: tap,
      onStart: (x, y) => {
        pick(null);
        sfx.pebble();
        // The piece gets its real size in the scene.
        const img = picture.getBoundingClientRect(), r = scene.getBoundingClientRect();
        from = { x, y, k: Math.max(0.6, Math.min(2.4, (boxes[piece][2] * r.width) / 100 / img.width)) };
        scene.classList.add('is-choosing');
      },
      onMove: (x, y) => { node.style.transform = `translate(${x - from.x}px, ${y - from.y}px) scale(${from.k})`; },
      onEnd: (x, y, e, cancelled) => {
        scene.classList.remove('is-choosing');
        const r = node.getBoundingClientRect();
        const hole = cancelled ? null : holeAt(r.left + r.width / 2, r.top + r.height / 2) || holeAt(x, y);
        if (hole) return place(node, hole);
        node.classList.add('is-back');
        setTimeout(() => node.classList.remove('is-back'), 350);
        node.style.transform = '';
      },
    });
    return node;
  };

  const showPieces = () => {
    const left = piecesLeft(getWorld(), id);
    tray.replaceChildren(...shuffle(Math.random, left).map(trayPiece));
    if (rule.order) return;
    for (const piece of left) {
      const hole = el('button', { class: 'w-hole', attrs: { type: 'button', 'aria-label': t(WORD[piece]) } });
      Object.assign(hole.style, pointStyle(...middle(boxes[piece])));
      if (SHAPE[piece]) {
        const [, , w, h] = boxes[piece], flat = piece === 'roof-rectangle';
        hole.classList.add('is-shape');
        Object.assign(hole.style, { width: `${w * 0.86}%`, height: `${h * 0.86}%` });
        hole.innerHTML = `<svg viewBox="${flat ? '0 28 100 44' : '0 0 100 100'}" preserveAspectRatio="none" aria-hidden="true">${line(piece)}</svg>`;
      }
      onTap(hole, () => { if (picked) place(picked, piece); else speak(`repair.${id}.do`); });
      holes.set(piece, hole);
      scene.append(hole);
    }
  };

  /** The weeds are in the scene. One tap takes one away, and Sỏi counts. */
  const showWeeds = () => {
    const weeds = [];
    let lastPull = 0;
    for (const piece of piecesLeft(getWorld(), id)) {
      const [x, y, w, h] = boxes[piece];
      const weed = el('button', { class: 'w-weed', dataset: { piece }, attrs: { type: 'button', 'aria-label': t('repair.garden.first') } }, [
        el('img', { attrs: { src: worldFile(`${piece}-${layout}`), alt: '', draggable: 'false' } }),
      ]);
      Object.assign(weed.style, { ...pointStyle(x + w / 2, y + h / 2), width: `${w}%`, height: `${h}%`, zIndex: String(Math.round((y + h) * 10)) });
      const pull = async () => {
        if (weed.classList.contains('is-out')) return;
        lastPull = performance.now();
        weed.classList.add('is-out');
        sfx.pop();
        saveWorld(putPiece(getWorld(), id, piece));
        const out = getWorld().repairs[id].filter((p) => rule.first.includes(p)).length;
        setTimeout(() => weed.remove(), 700);
        // Do not wait too long for the voice.
        await Promise.race([speak(`num.${out}`), wait(2500)]);
        if (stopped || out < rule.first.length) return;
        sfx.happy();
        showPieces();
        screen.say(`repair.${id}.do`);
      };
      onTap(weed, pull);
      weeds.push({ weed, pull });
      scene.append(weed);
    }
    // The weeds are small on a phone. A tap near a weed is also good: the nearest weed goes out.
    scene.addEventListener('click', (e) => {
      if (e.target.closest('.w-weed') || performance.now() - lastPull < 350) return;
      const near = weeds.filter((w) => !w.weed.classList.contains('is-out')).map((w) => {
        const r = w.weed.getBoundingClientRect();
        return { ...w, far: Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY) };
      }).sort((a, b) => a.far - b.far)[0];
      if (near?.far < 60) near.pull();
    });
  };

  /** Is the repair complete? Then the good picture comes, and the child gets a gift for the room. */
  const check = () => {
    if (!isRepaired(getWorld(), id)) return false;
    (async () => {
      tray.remove();
      await wait(500);
      if (stopped) return;
      sfx.star();
      soiCheers();
      first.classList.add('is-gone');
      scene.querySelectorAll('.w-piece-in').forEach((n) => n.classList.add('is-gone'));
      await speakAll(['praise.great', `repair.${id}.done`]);
      if (stopped) return;
      const thing = newThing(giftCount() - 1, giftCount());
      if (thing) await giftPrompt(thing);
      if (stopped) return;
      if (id === 'bridge') { openTheFar(); location.hash = '#/'; } else onDone();
    })();
    return true;
  };

  for (const piece of getWorld().repairs[id].filter((p) => !rule.first?.includes(p))) put(piece);
  const weeds = rule.first && piecesLeft(getWorld(), id).some((p) => rule.first.includes(p));
  ready.then(() => { if (!stopped) { if (weeds) showWeeds(); else showPieces(); } });
  screen.say(weeds ? `repair.${id}.first` : `repair.${id}.do`);
  return () => { stopped = true; };
}
