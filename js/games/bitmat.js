// Folk game: Bịt mắt bắt dê. The eyes of the child are covered. The child moves a finger on the
// dark screen. Near the goat, the goat calls louder and more often. A finger on the goat catches it.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx, bleat, hasSound } from '../core/sound.js';
import { el, answer, wait, reloadGame, burst } from '../core/ui.js';
import { PAPER, cut, disc, strip, crayon } from '../core/paper.js';
import { playStory } from '../core/story.js';
import { mascot } from '../core/mascot.js';
import { gameLevel, gameStep } from '../core/state.js';
import { makeRound, nearness, bleatGap, bleatGain, bleatPan, nearestGoat, isOnGoat, catchGoat } from '../logic/bitmat.js';

const STORY = [
  { scene: 'bitmat', key: 'story.bitmat.1' },
  { scene: 'bitmatCall', key: 'story.bitmat.2' },
  { scene: 'soi', key: 'story.bitmat.3' },
];
// The finger must stay on the goat for this time. A ring around the finger fills in this time.
const HOLD_MS = 700;
// After this time, the goat shows a little.
const HINT_MS = 25000;

const GOAT = `<svg viewBox="0 0 120 100" aria-hidden="true">
  ${strip('M30 36 Q20 20 26 8', 'wood', 6)}${strip('M44 32 Q44 16 54 8', 'wood', 6)}
  ${cut('M46 74 L54 74 L53 95 L46 95 Z M60 78 L68 78 L67 97 L60 97 Z M82 78 L90 78 L90 97 L83 97 Z M95 72 L103 72 L103 95 L96 95 Z', 'pale')}
  ${cut('M100 50 C108 42 116 44 116 52 C114 60 106 62 102 60 Z', 'white')}${disc(72, 62, 35, 'white', { ry: 22 })}
  ${cut('M50 34 L64 30 C66 38 60 46 52 46 Z', 'white')}${cut('M24 34 C20 58 24 68 36 69 C48 69 54 58 54 44 C54 32 46 28 38 28 C30 28 26 30 24 34 Z', 'white')}
  ${cut('M29 64 L40 67 C39 76 34 82 29 85 C30 78 30 72 29 64 Z', 'pale')}
  ${crayon('M62 54 q6 6 12 0 q6 6 12 0 M66 66 q6 6 12 0 q6 6 12 0', 'pale', 3.4, 0.4)}
  <circle cx="33" cy="46" r="2.9" fill="${PAPER.ink}"/><circle cx="44" cy="46" r="2.9" fill="${PAPER.ink}"/>
  ${disc(36, 60, 4.6, 'pink', { ry: 3, flat: true })}</svg>`;

export function mount(screen) {
  const level = gameLevel('bitmat');
  let alive = true;
  let round = null;
  let finger = null;
  let pointer = null;
  let onGoat = -1;
  let holdTimer = 0;
  let timer = 0;
  let hintTimer = 0;
  let busy = false;
  let shown = false;
  let saidNear = false;

  const field = el('div', { class: 'bitmat-field', attrs: { role: 'application', 'aria-label': t('bitmat.field'), 'data-pad': '' } });
  // The light under the finger. It is cold far from the goat and warm near the goat.
  const hand = el('div', {
    class: 'bitmat-hand',
    html: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bitmat-ring" cx="50" cy="50" r="44" pathLength="100"/></svg>',
  });
  hand.style.setProperty('--hold', `${HOLD_MS}ms`);
  // One goat picture for each goat to catch. A caught goat gets its color.
  const goals = el('div', { class: 'bitmat-goals' });
  const soi = mascot('happy', 'bitmat-soi');
  const scarf = el('div', { class: 'bitmat-scarf' });
  field.append(scarf, hand, goals);
  screen.stage.replaceChildren(el('div', { class: 'bitmat-layout' }, [field, soi]));

  function place(node, p) {
    node.style.left = `${p.x * 100}%`;
    node.style.top = `${p.y * 100}%`;
  }

  function drawGoals() {
    goals.replaceChildren(...round.goats.map((_, i) => el('span', {
      class: `bitmat-goal ${round.caught.includes(i) ? 'is-caught' : ''}`,
      html: GOAT,
    })));
  }

  /** At the start, the goat stands in the yard. Then the scarf comes down and the goat hides. */
  async function showGoats() {
    field.classList.add('is-open');
    const demo = round.goats.map((_, i) => {
      const goat = el('div', { class: 'bitmat-goat bitmat-demo', html: GOAT });
      place(goat, { x: (i + 1) / (round.goats.length + 1), y: 0.55 });
      goat.style.setProperty('--size', '30%');
      field.append(goat);
      return goat;
    });
    bleat(0.6, 0);
    await speak(['bitmat.show', 'bitmat.show', 'bitmat.showTwo', 'bitmat.showThree'][round.goats.length]);
    if (!alive) return;
    field.classList.remove('is-open');
    demo.forEach((g) => g.classList.add('is-hiding'));
    await wait(800);
    demo.forEach((g) => g.remove());
  }

  async function newRound() {
    round = makeRound(level, Math.random, gameStep('bitmat'), field.clientWidth / (field.clientHeight || 1));
    busy = true;
    saidNear = false;
    field.querySelectorAll('.bitmat-goat').forEach((g) => g.remove());
    field.classList.remove('is-hint');
    drawGoals();
    if (!shown) {
      shown = true;
      await showGoats();
      if (!alive) return;
    }
    busy = false;
    round.goats.forEach((g, i) => {
      const goat = el('div', { class: 'bitmat-goat', html: GOAT, dataset: { goat: String(i) } });
      place(goat, g);
      goat.style.setProperty('--size', `${round.radius * 2 * 100}%`);
      field.append(goat);
    });
    field.classList.remove('is-open');
    field.classList.toggle('is-quiet', !hasSound());
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      if (!alive || busy) return;
      field.classList.add('is-hint');
      speak('bitmat.hint');
    }, hasSound() ? HINT_MS : 3000);
    screen.say(['bitmat.move']).then(() => {
      if (alive) call();
    });
  }

  // The goat calls again and again. The time between the calls depends on the finger.
  function call() {
    clearTimeout(timer);
    if (!alive || busy || !round) return;
    const i = finger ? nearestGoat(round, finger) : round.goats.findIndex((_, k) => !round.caught.includes(k));
    if (i < 0) return;
    const goat = round.goats[i];
    const near = finger ? nearness(finger, goat) : 0.2;
    bleat(bleatGain(near), finger ? bleatPan(finger, goat) : 0);
    field.querySelector(`.bitmat-goat[data-goat="${i}"]`)?.classList.add('is-calling');
    setTimeout(() => field.querySelector(`.bitmat-goat[data-goat="${i}"]`)?.classList.remove('is-calling'), 500);
    timer = setTimeout(call, bleatGap(near) + 550);
  }

  function pointAt(e) {
    const r = field.getBoundingClientRect();
    finger = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
    place(hand, finger);
    hand.classList.add('is-on');
    const i = nearestGoat(round, finger);
    if (i < 0) return;
    const near = nearness(finger, round.goats[i]);
    hand.style.setProperty('--near', near.toFixed(2));
    if (isOnGoat(round, finger, i)) {
      if (onGoat === i) return;
      onGoat = i;
      hand.classList.add('is-holding');
      if (!saidNear) {
        saidNear = true;
        speak('bitmat.near');
      }
      clearTimeout(holdTimer);
      holdTimer = setTimeout(() => {
        if (alive && onGoat === i && pointer !== null) caught(i);
      }, HOLD_MS);
    } else {
      onGoat = -1;
      hand.classList.remove('is-holding');
      clearTimeout(holdTimer);
    }
  }

  async function caught(i) {
    if (busy) return;
    busy = true;
    clearTimeout(timer);
    onGoat = -1;
    hand.classList.remove('is-holding');
    const r = catchGoat(round, i);
    round = r.round;
    drawGoals();
    const goat = field.querySelector(`.bitmat-goat[data-goat="${i}"]`);
    goat.classList.add('is-caught');
    sfx.happy();
    burst(goat);
    bleat(0.8, 0);
    if (!r.done) {
      await speakAll(['bitmat.caught', 'bitmat.more']);
      if (!alive) return;
      busy = false;
      call();
      return;
    }
    clearTimeout(hintTimer);
    field.classList.add('is-open');
    await wait(400);
    if (!alive) return;
    // A round that needed the hint was hard. With no sound, the hint is a part of each round.
    const res = await answer('bitmat', true, soi, ['bitmat.caught'], !hasSound() || !field.classList.contains('is-hint'));
    if (!alive) return;
    if (res.levelUp) return reloadGame();
    await wait(400);
    if (alive) newRound();
  }

  field.addEventListener('pointerdown', (e) => {
    if (pointer !== null || !round) return;
    e.preventDefault();
    pointer = e.pointerId;
    field.setPointerCapture?.(e.pointerId);
    pointAt(e);
    // A touch starts the next call soon, so the child hears the change.
    clearTimeout(timer);
    timer = setTimeout(call, 150);
  });
  field.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer || busy) return;
    pointAt(e);
  });
  const up = (e) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    onGoat = -1;
    clearTimeout(holdTimer);
    hand.classList.remove('is-on', 'is-holding');
  };
  field.addEventListener('pointerup', up);
  field.addEventListener('pointercancel', up);

  playStory(screen, 'bitmat', STORY).then(() => {
    if (alive) newRound();
  });
  return () => {
    alive = false;
    clearTimeout(timer);
    clearTimeout(hintTimer);
    clearTimeout(holdTimer);
  };
}
