// Move game: Đá cầu (Keep the shuttlecock up). A shuttlecock with feathers (trái cầu) comes down
// slowly, and the child hits it up again with the head, a hand, or a leg. With two or three children,
// it goes from one child to the next. Sỏi counts up, says the part of the body, or counts down until
// the shuttlecock flies to the moon. A shuttlecock on the ground is not bad: Sỏi throws it again, and
// the count stays. With no camera, the child taps a button at the right time. The rules are in
// js/logic/cau.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments } from '../core/sound.js';
import { el, answer, burst, wait, iconButton } from '../core/ui.js';
import { picture } from '../core/images.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { childFigure, FIGURE_WIDE_BOX } from '../core/figure.js';
import {
  makeRound, hittersOf, isPart, hitBy, landPlace, topPlace, launch, flyStep, nextDownMs, canHit, canTouch, MISS_ROW,
} from '../logic/cau.js';

// The shuttlecock stays on the ground for this time. Then Sỏi throws it again.
const REST_MS = 900;
const TALK_GAP_MS = 6000;

const CAU = `<svg viewBox="0 0 100 120" aria-hidden="true">
  <g stroke="#3b2a2a" stroke-width="2.5" stroke-linejoin="round">
    <path d="M46 84 Q6 58 14 14 Q36 30 50 82 Z" fill="#e0463c"/><path d="M54 84 Q94 58 86 14 Q64 30 50 82 Z" fill="#3d8bfd"/>
    <path d="M48 84 Q24 40 38 4 Q54 30 52 82 Z" fill="#ffd166"/><path d="M52 84 Q76 40 62 4 Q46 30 48 82 Z" fill="#2fb36b"/>
  </g>
  <path d="M46 80 Q24 52 20 26 M54 80 Q76 52 80 26 M50 80 Q44 44 42 16 M50 80 Q56 44 58 16" stroke="#fff" stroke-width="2" fill="none" opacity="0.7"/>
  <rect x="42" y="78" width="16" height="16" rx="3" fill="#fff" stroke="#3b2a2a" stroke-width="2.5"/>
  <ellipse cx="50" cy="98" rx="24" ry="8" fill="#e0463c" stroke="#3b2a2a" stroke-width="2.5"/><ellipse cx="50" cy="106" rx="24" ry="8" fill="#ffb238" stroke="#3b2a2a" stroke-width="2.5"/>
</svg>`;

// The pictures of the parts of the body, for the cards and the buttons.
const HAND = (flip) => `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"${flip ? ' style="transform: scaleX(-1)"' : ''}><path d="M18 60 V44 L8 32 Q5 27 10 25 Q14 24 18 30 L22 35 V12 Q22 7 26.5 7 Q31 7 31 12 V28 V8 Q31 3 35.5 3 Q40 3 40 8 V28 V12 Q40 7 44.5 7 Q49 7 49 12 V32 V20 Q49 15 53 15 Q57 15 57 20 V42 Q57 52 48 60 Z" fill="#f6c9a0" stroke="#3b2a2a" stroke-width="3" stroke-linejoin="round"/></svg>`;
const PART_ICONS = {
  head: '<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><circle cx="32" cy="35" r="24" fill="#f6c9a0" stroke="#3b2a2a" stroke-width="3"/><path d="M8 33 Q8 8 32 8 Q56 8 56 33 Q48 19 32 20 Q16 19 8 33 Z" fill="#3b2a2a"/><circle cx="23" cy="36" r="3" fill="#3b2a2a"/><circle cx="41" cy="36" r="3" fill="#3b2a2a"/><path d="M24 46 q8 7 16 0" fill="none" stroke="#3b2a2a" stroke-width="3" stroke-linecap="round"/></svg>',
  hand: HAND(false),
  leftHand: HAND(true),
  rightHand: HAND(false),
  leg: '<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><path d="M24 4 H40 L42 40 Q58 44 60 54 Q60 60 54 60 H22 Q18 60 19 54 Z" fill="#f6c9a0" stroke="#3b2a2a" stroke-width="3" stroke-linejoin="round"/><path d="M20 48 Q34 52 42 40 Q58 44 60 54 Q60 60 54 60 H22 Q18 60 20 48 Z" fill="#e0463c" stroke="#3b2a2a" stroke-width="3" stroke-linejoin="round"/></svg>',
};
// The shape of the child on the screen (touch) for each part.
const SHAPES = { head: 'down', hand: 'oneUp', leftHand: 'oneUp', rightHand: 'oneUp', leg: 'leg' };

let saidIntro = false;

export function mount(screen) {
  const stage = bodyStage(screen);
  const scene = el('div', { class: 'cq-scene' });
  const moon = el('div', { class: 'cq-moon' }, [picture('fullmoon', 'cq-moon-pic')]);
  const count = el('div', { class: 'cq-count' });
  const card = el('div', { class: 'cq-card is-hidden' });
  const top = el('div', { class: 'cq-top', attrs: { 'aria-hidden': 'true' } }, [count, card]);
  const shadow = el('div', { class: 'cq-shadow' });
  const node = el('div', { class: 'cq-cau', html: CAU });
  const kid = el('div', { class: 'cq-kid', html: `<svg viewBox="${FIGURE_WIDE_BOX}" class="bp-figure" aria-hidden="true">${childFigure('down')}</svg>` });
  const buttons = el('div', { class: 'cq-buttons' });
  scene.append(el('div', { class: 'rp-ground' }), moon, top, shadow, kid, node, buttons);
  stage.layer.append(scene);

  let alive = true;
  let mode = 'setup';
  let round = null;
  let lastHits = 0;
  let cau = null;
  let done = 0;
  let listening = false;
  let downMs = 0;
  let turn = 0;
  let missRow = 0;
  let wrongs = 0;
  let helped = false;
  let restAt = 0;
  let talkAt = 0;
  let size = null;
  let frame = null;
  let kidTimer = 0;

  const want = () => round.parts[done] || '';
  const partName = (p) => ({ key: `cau.part.${p}` });

  function instruction() {
    const how = mode === 'touch' ? 'cau.anyTouch' : 'cau.any';
    if (round.kind === 'any') return [how];
    if (round.kind === 'count') return [{ key: 'cau.count', params: { n: { key: `num.${round.hits}` } } }];
    if (round.kind === 'down') return ['cau.down'];
    return [mode === 'touch' ? 'cau.partsTouch' : 'cau.parts', { pause: 200 }, { key: 'cau.use', params: { p: partName(want()) } }];
  }

  function drawCount() {
    // Level 4 counts down. The other levels count up.
    count.textContent = String(round.kind === 'down' ? round.hits - done : done);
    count.style.setProperty('--p', String(Math.round((done / round.hits) * 100)));
    card.classList.toggle('is-hidden', !want());
    if (want()) card.innerHTML = PART_ICONS[want()];
    moon.classList.toggle('is-hidden', round.kind !== 'down');
  }

  function measure(f) {
    const min = Math.min(f.W, f.H);
    const r = Math.min(64, Math.max(40, min * 0.09));
    const touch = mode === 'touch';
    const m = r + 6;
    // With touch, the ground is over the buttons, at the feet of the child on the screen.
    const ground = touch ? kid.offsetTop + kid.offsetHeight - r * 0.6 : f.H * 0.93 - r * 0.6;
    // With touch in a wide window, the buttons are at the right side, and the shuttlecock stays away from them.
    const right = touch && f.W > f.H ? buttons.offsetLeft - 8 : f.safe.x1;
    const heads = touch ? [] : f.players.filter((p) => p.present).map((p) => p.top.y);
    return { r, ground, top: topPlace(f.safe.y0 + r + 8, heads, r), box: { x0: f.safe.x0 + m, x1: right - m }, W: f.W, H: f.H };
  }

  /** The children that play now: their place and their body size on the stage. */
  function bodies() {
    // The CSS moves the child to the left by half of the width, thus offsetLeft is the middle.
    if (mode === 'touch') return [{ id: 0, x: kid.offsetLeft, size: kid.offsetWidth * 0.16 }];
    return (frame?.players || []).filter((p) => p.present).map((p) => ({ id: p.id, x: p.neck.x, size: p.size }));
  }

  /** The place where the shuttlecock comes down next. It goes to the children one after the other. */
  function nextPlace() {
    const list = bodies();
    if (!list.length) return size.W / 2;
    return landPlace(list[turn++ % list.length], size.box, want(), Math.random);
  }

  /** Sỏi throws the shuttlecock from the top. */
  function serve() {
    const x = nextPlace();
    cau = { x, y: size.top, r: size.r, phase: 'down', t: 0, x0: x, y0: size.top, toX: x, top: size.top };
    node.classList.remove('is-rest', 'is-moon');
    node.classList.add('is-new');
    setTimeout(() => node.classList.remove('is-new'), 300);
  }

  function say(items, now, gap = TALK_GAP_MS) {
    if (now - talkAt < gap) return;
    talkAt = now;
    speakAll(items);
  }

  /** A part of a child hits the shuttlecock. */
  function hit(part) {
    const now = performance.now();
    const good = isPart(want(), part);
    node.classList.remove('is-hit');
    void node.offsetWidth;
    node.classList.add('is-hit');
    node.dataset.part = part;
    if (!good) {
      wrongs++;
      sfx.tap();
      cau = launch(cau, nextPlace(), size.top);
      say(['praise.tryAgain', { pause: 150 }, { key: 'cau.use', params: { p: partName(want()) } }], now, 3500);
      return;
    }
    done++;
    missRow = 0;
    downMs = nextDownMs(downMs, round.downMs, 0);
    burst(node);
    if (round.kind === 'count') {
      sfx.up();
      speak(`num.${done}`);
    } else if (round.kind === 'down') {
      sfx.up();
      speak(`num.${round.hits - done + 1}`);
    } else instruments.piano(392 * 2 ** (Math.min(done, 12) / 6));
    drawCount();
    if (done >= round.hits) {
      endRound();
      return;
    }
    cau = launch(cau, nextPlace(), size.top);
    if (round.kind === 'parts') {
      talkAt = now;
      speakAll([{ key: 'cau.use', params: { p: partName(want()) } }]);
    }
  }

  async function newRound() {
    if (!alive) return;
    const legs = mode === 'touch' || bodies().length === 0 || frame.players.filter((p) => p.present).every((p) => p.legs);
    round = makeRound(gameLevel('cau'), gameStep('cau'), Math.random, { legs, last: lastHits });
    lastHits = round.hits;
    done = 0;
    cau = null;
    missRow = 0;
    wrongs = 0;
    helped = false;
    downMs = round.downMs;
    listening = false;
    node.classList.remove('is-moon');
    node.classList.add('is-hidden');
    drawCount();
    if (mode === 'touch') touchButtons();
    screen.setInstruction(instruction());
    const items = [];
    if (!saidIntro) {
      saidIntro = true;
      items.push('cau.intro', { pause: 250 });
      if (round.kind === 'count' || round.kind === 'down') items.push(mode === 'touch' ? 'cau.anyTouch' : 'cau.any', { pause: 250 });
    }
    await speakAll([...items, ...instruction()]);
    if (!alive) return;
    talkAt = performance.now();
    listening = true;
  }

  async function endRound() {
    listening = false;
    const moonTime = round.kind === 'down';
    if (moonTime) {
      // The shuttlecock flies to the moon.
      const m = moon.getBoundingClientRect();
      const s = scene.getBoundingClientRect();
      node.classList.add('is-moon');
      node.style.transform = `translate(${m.left - s.left + m.width / 2 - size.r}px, ${m.top - s.top + m.height / 2 - size.r}px)`;
      sfx.star();
      await wait(1000);
      if (!alive) return;
      moon.classList.add('is-happy');
    } else cau = launch(cau, cau.x, size.top);
    const res = await answer('cau', true, moonTime ? moon : count, [moonTime ? 'cau.moon' : 'cau.good'], wrongs <= 2 && !helped);
    if (!alive) return;
    moon.classList.remove('is-happy');
    if (res.levelUp) sfx.happy();
    await wait(300);
    newRound();
  }

  /** The shuttlecock is on the ground: Sỏi throws it again. The count stays. */
  function rest(now) {
    restAt = now;
    missRow++;
    node.classList.add('is-rest');
    downMs = nextDownMs(downMs, round.downMs, missRow);
    if (missRow % MISS_ROW !== 0) return;
    helped = true;
    const tip = mode === 'touch' ? 'cau.tipTouch' : want() === 'leg' ? 'cau.tipLeg' : 'cau.tip';
    say(['cau.fall', { pause: 150 }, tip], now);
  }

  // With touch: the child on the screen hits the shuttlecock.
  function touchHit(part) {
    showKid(part);
    if (!listening || !cau || !canTouch(cau, size.ground)) {
      sfx.tap();
      return;
    }
    hit(part);
  }

  function showKid(part) {
    const svg = kid.querySelector('svg');
    svg.innerHTML = childFigure(SHAPES[part]);
    // The picture has the hand at the left side up.
    kid.classList.toggle('is-flip', part === 'rightHand');
    kid.classList.remove('is-hit');
    void kid.offsetWidth;
    kid.classList.add('is-hit');
    clearTimeout(kidTimer);
    kidTimer = setTimeout(() => {
      svg.innerHTML = childFigure('down');
      kid.classList.remove('is-flip', 'is-hit');
    }, 500);
  }

  function touchButtons() {
    // The left hand is at the left, as in a mirror.
    const order = ['leftHand', 'hand', 'head', 'leg', 'rightHand'];
    const parts = round.kind === 'parts' ? order.filter((p) => round.parts.includes(p)) : ['leg'];
    buttons.replaceChildren(...parts.map((p) => {
      const b = iconButton(PART_ICONS[p], `cau.part.${p}`, () => touchHit(p), `cq-btn cq-btn-${p}`);
      if (round.kind !== 'parts') {
        b.setAttribute('aria-label', t('cau.kick'));
        b.append(el('span', { text: t('cau.kick') }));
        b.classList.add('is-wide');
      }
      return b;
    }));
  }

  stage.onFrame((f) => {
    frame = f;
    if (!round || !alive) return;
    const now = performance.now();
    size = measure(f);
    scene.dataset.on = listening && !f.paused ? '1' : '0';
    scene.dataset.want = want();
    scene.dataset.done = String(done);
    if (listening && !f.paused) {
      if (!cau) {
        node.classList.remove('is-hidden');
        serve();
      } else if (cau.phase === 'rest') {
        if (now - restAt > REST_MS) serve();
      } else {
        cau = flyStep({ ...cau, r: size.r }, f.dt, size.ground, downMs);
        if (cau.phase === 'rest') rest(now);
        else if (canHit(cau) && mode === 'camera') {
          const hitters = f.players.filter((p) => p.present).flatMap((p) => hittersOf(p.pose).map((h) => f.toStage(h)));
          const part = hitBy(cau, hitters, want());
          if (part) hit(part);
        }
      }
    } else if (cau && !listening && !node.classList.contains('is-moon')) {
      cau = flyStep(cau, f.dt, size.ground, downMs);
    }
    if (!cau) return;
    scene.dataset.phase = cau.phase;
    scene.dataset.ready = canTouch(cau, size.ground) ? '1' : '0';
    node.style.width = `${cau.r * 2}px`;
    if (node.classList.contains('is-moon')) return;
    node.style.transform = `translate(${cau.x - cau.r}px, ${cau.y - cau.r}px)`;
    // The shadow shows where it comes down.
    const near = Math.max(0.25, Math.min(1, (cau.y - size.top) / (size.ground - size.top)));
    shadow.style.transform = `translate(${cau.toX - 40}px, ${size.ground + size.r * 0.5}px) scale(${near})`;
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
    clearTimeout(kidTimer);
    stage.stop();
  };
}
