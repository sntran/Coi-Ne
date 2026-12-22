// Body game: Bắt bong bóng (Catch the bubbles). The children stand in front of the camera and pop
// bubbles with their hands. All the children play together: each pop fills the same jar.
// With no camera, the child taps the bubbles. The rules are in js/logic/bubbles.js.

import { t, getLang } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, answer, burst } from '../core/ui.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { BUBBLE } from '../core/paper-art.js';
import { PALETTE } from '../logic/colors.js';
import { PAPER } from '../logic/paper-colors.js';
import { PLAYER_COLORS, reachBox } from '../logic/body.js';
import { soundKey } from '../logic/letters.js';
import {
  makeRound, isTarget, nextValue, bubbleRadius, floatBox, makeBubble, moveBubbles, touches, pushAway, ON_SCREEN,
} from '../logic/bubbles.js';

const hexOf = (id) => PALETTE.find((c) => c.id === id)?.hex || PAPER.blue;
// After a bubble that is not the answer, Sỏi says the instruction again, but not more often than this.
const REMIND_MS = 5000;

let lettersPromise = null;
function loadLetters() {
  lettersPromise ||= fetch('data/letters.json').then((r) => r.json());
  return lettersPromise;
}

export function mount(screen) {
  const lang = getLang();
  const stage = bodyStage(screen);
  const jar = el('div', { class: 'bubble-jar', attrs: { role: 'img', 'aria-label': t('bubbles.jar') } });
  screen.tools.append(jar);
  const field = el('div', { class: 'bubble-field' });
  stage.layer.append(field);

  let alive = true;
  let mode = 'setup';
  let letters = [];
  let round = null;
  let popped = 0;
  let wrongs = 0;
  let playing = false;
  let bubbles = [];
  let nextId = 1;
  let remindAt = 0;
  let size = { W: 0, H: 0, r: 40, safe: { x0: 0, y0: 0, x1: 0, y1: 0 } };
  let box = null;
  const nodes = new Map();
  const lastWrong = new Map();

  function instruction() {
    const touch = mode === 'touch';
    if (round.kind === 'any') return [touch ? 'bubbles.anyTouch' : 'bubbles.any'];
    if (round.kind === 'color') return [{ key: 'bubbles.color', params: { c: { key: `color.${round.target}` } } }];
    if (round.kind === 'number') return [{ key: 'bubbles.number', params: { n: { key: `num.${round.target}` } } }];
    if (round.kind === 'order') return ['bubbles.order'];
    const letter = letters.find((l) => l.id === round.target);
    return [{ key: 'bubbles.letter', params: { s: { key: soundKey(lang, letter) } } }];
  }

  function label(value) {
    if (round.kind === 'number' || round.kind === 'order') return t(`num.${value}`);
    if (round.kind === 'letter') return t(soundKey(lang, letters.find((l) => l.id === value)));
    return t(`color.${value}`);
  }

  function drawJar() {
    const slots = [];
    for (let i = 0; i < round.goal; i++) {
      const slot = el('span', { class: `jar-slot${i < popped ? ' is-full' : ''}` });
      if (round.kind === 'order') slot.textContent = String(round.order[i]);
      slots.push(slot);
    }
    jar.replaceChildren(...slots);
  }

  function bubbleNode(b) {
    const node = el('div', { class: 'bubble', html: BUBBLE, dataset: { id: String(b.id), value: String(b.value) }, attrs: { role: 'button', 'aria-label': label(b.value) } });
    if (round.kind === 'number' || round.kind === 'order') {
      node.append(el('span', { class: 'bubble-text', text: String(b.value) }));
    } else if (round.kind === 'letter') {
      node.append(el('span', { class: 'bubble-text', text: letters.find((l) => l.id === b.value)?.glyph || '', attrs: { lang } }));
    } else {
      node.style.setProperty('--c', hexOf(b.value));
      node.classList.add('is-color');
    }
    node.style.width = node.style.height = `${b.r * 2}px`;
    // A tap pops the bubble too: with no camera, and for a parent who helps.
    node.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const now = bubbles.find((x) => x.id === b.id);
      if (now) hit(now, { x: now.x, y: now.y, r: now.r }, PLAYER_COLORS[0]);
    });
    node.dataset.pad = '';
    field.append(node);
    nodes.set(b.id, node);
    return node;
  }

  function addBubble() {
    const value = nextValue(round, bubbles.map((b) => b.value), popped);
    // A new bubble comes away from the hands, so that the child moves to catch it.
    const hands = (stage.lastFrame?.players || []).filter((p) => p.present)
      .flatMap((p) => p.hands.filter((h) => h.seen).map((h) => ({ x: h.x, y: h.y, r: h.r * 2 })));
    const b = makeBubble(nextId++, value, box, size.r, Math.random, [...bubbles, ...hands]);
    bubbles.push(b);
    const node = bubbleNode(b);
    node.classList.add('is-new');
    setTimeout(() => node.classList.remove('is-new'), 400);
  }

  function removeBubble(id, popAnimation) {
    bubbles = bubbles.filter((b) => b.id !== id);
    const node = nodes.get(id);
    nodes.delete(id);
    if (!node) return;
    if (popAnimation) {
      node.classList.add('is-pop');
      setTimeout(() => node.remove(), 320);
    } else node.remove();
  }

  /** A hand or a finger touches a bubble. */
  function hit(b, hand, color) {
    if (!playing) return;
    if (!isTarget(round, b.value, popped)) {
      const now = performance.now();
      bubbles = bubbles.map((x) => (x.id === b.id ? pushAway(x, hand) : x));
      // One touch is one mistake, even when the hand stays on the bubble for some time.
      if (now - (lastWrong.get(b.id) || 0) > 1000) {
        wrongs++;
        const node = nodes.get(b.id);
        node?.classList.remove('is-wobble');
        void node?.offsetWidth;
        node?.classList.add('is-wobble');
        if (now - remindAt > REMIND_MS) {
          remindAt = now;
          speakAll(instruction());
        }
      }
      lastWrong.set(b.id, now);
      return;
    }
    const node = nodes.get(b.id);
    if (node) {
      node.style.setProperty('--pop', color);
      burst(node);
    }
    sfx.pop();
    removeBubble(b.id, true);
    popped++;
    drawJar();
    if (round.kind === 'order') speak(`num.${b.value}`);
    if (popped >= round.goal) {
      endRound();
      return;
    }
    while (bubbles.length < ON_SCREEN) addBubble();
  }

  async function endRound() {
    playing = false;
    // The other bubbles pop too, for fun.
    for (const b of [...bubbles]) removeBubble(b.id, true);
    const res = await answer('bubbles', true, jar, [], wrongs <= 2);
    if (!alive) return;
    if (res.levelUp) sfx.happy();
    newRound();
  }

  async function newRound() {
    if (!alive) return;
    const level = gameLevel('bubbles');
    if (level >= 4 && !letters.length) letters = (await loadLetters())[lang] || [];
    round = makeRound(level, gameStep('bubbles'), Math.random, letters);
    popped = 0;
    wrongs = 0;
    lastWrong.clear();
    drawJar();
    for (const b of [...bubbles]) removeBubble(b.id, false);
    updateBox(stage.lastFrame);
    while (bubbles.length < ON_SCREEN) addBubble();
    remindAt = performance.now();
    playing = true;
    await screen.say(instruction());
  }

  function updateBox(f) {
    if (!f || !f.W) return;
    size = { W: f.W, H: f.H, r: bubbleRadius(f.W, f.H), safe: f.safe };
    const bodies = f.players.filter((p) => p.present).map((p) => ({ center: p.neck, size: p.size }));
    box = floatBox(mode === 'camera' ? reachBox(bodies, f.W, f.H) : null, f.safe, size.r);
  }

  stage.onFrame((f) => {
    stage.lastFrame = f;
    if (!round || !alive) return;
    // The box follows the children slowly, so that the bubbles do not jump.
    const old = box;
    updateBox(f);
    if (old && box) {
      const k = Math.min(1, f.dt * 2);
      box = {
        x0: old.x0 + (box.x0 - old.x0) * k,
        y0: old.y0 + (box.y0 - old.y0) * k,
        x1: old.x1 + (box.x1 - old.x1) * k,
        y1: old.y1 + (box.y1 - old.y1) * k,
      };
    }
    if (!f.paused) {
      bubbles = moveBubbles(bubbles, f.dt, box);
      if (playing) {
        for (const p of f.players) {
          if (!p.present) continue;
          for (const h of p.hands) {
            if (!h.seen) continue;
            const b = bubbles.find((x) => touches(x, h));
            if (b) hit(b, h, p.color);
            if (!playing) return;
          }
        }
      }
    }
    for (const b of bubbles) {
      const node = nodes.get(b.id);
      if (node) node.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px)`;
    }
  });

  stage.ready.then((m) => {
    if (!alive) return;
    mode = m;
    newRound();
  });

  return () => {
    alive = false;
    playing = false;
    stage.stop();
  };
}
