// Folk game 9: Tập tầm vông. Na hides a candy in one hand. The child finds it.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, answer, wait, reloadGame } from '../core/ui.js';
import { kidBust, handMarkup, NA } from '../core/kids.js';
import { picture } from '../core/images.js';
import { playStory } from '../core/story.js';
import { gameLevel, gameStep } from '../core/state.js';
import { makeRound, isCorrect } from '../logic/taptamvong.js';

const STORY = [
  { scene: 'village', key: 'story.taptamvong.1' },
  { scene: 'taptamvong', key: 'story.taptamvong.2' },
  { scene: 'taptamvong', key: 'story.taptamvong.3' },
];

// A rice bowl (chén) that stands upside down: the foot of the bowl is at the top.
const CUP = `<svg viewBox="0 0 100 90" aria-hidden="true">
  <path d="M35 26 V16 H65 V26 Z" fill="#fff" stroke="#4f3540" stroke-width="4" stroke-linejoin="round"/>
  <path d="M4 82 C4 50 14 28 34 25 H66 C86 28 96 50 96 82 Z" fill="#fff" stroke="#4f3540" stroke-width="4" stroke-linejoin="round"/>
  <path d="M5.6 68 Q50 76 94.4 68 M7.6 59 Q50 66 92.4 59" fill="none" stroke="#5b9bd8" stroke-width="4" stroke-linecap="round"/>
  <path d="M34 40 q4 -8 8 0 q-4 6 -8 0 M58 40 q4 -8 8 0 q-4 6 -8 0 M46 34 q4 -8 8 0 q-4 6 -8 0" fill="#5b9bd8"/>
  <path d="M3 82 H97" stroke="#4f3540" stroke-width="6" stroke-linecap="round"/></svg>`;
// The faces of Na.
const MOODS = { happy: 'happy', curious: 'smile', thinking: 'wait' };

export function mount(screen) {
  const level = gameLevel('taptamvong');
  let alive = true;
  let round = null;
  let slots = [];
  let items = [];
  let accepting = false;

  const na = el('div', { class: 'ttv-kid' });
  const showMood = (name) => { na.innerHTML = kidBust({ ...NA, mood: MOODS[name] }); };
  showMood('happy');
  const table = el('div', { class: 'ttv-table' });
  const rhyme = el('div', { class: 'rhyme-text', attrs: { lang: 'vi' } });
  const layout = el('div', { class: 'ttv-layout' }, [na, rhyme, table]);

  function place(item, slot) {
    item.dataset.slot = String(slot);
    item.style.left = `${((slot + 1) / (round.count + 1)) * 100}%`;
  }

  function build() {
    table.replaceChildren();
    table.style.setProperty('--n', String(round.count));
    table.style.setProperty('--swap', `${round.moveMs - 50}ms`);
    items = [];
    slots = [];
    for (let k = 0; k < round.count; k++) {
      const item = el('button', {
        class: `ttv-item ${round.cups ? 'is-cup' : 'is-hand'}`,
        attrs: { type: 'button', 'aria-label': t(round.cups ? 'taptamvong.cup' : 'taptamvong.hand') },
      });
      const candy = picture('candy', 'ttv-candy');
      const cover = el('div', { class: 'ttv-cover', html: round.cups ? CUP : handMarkup(false) });
      item.append(candy, cover);
      item.dataset.hasCandy = String(k === round.start);
      onTap(item, () => choose(item));
      table.append(item);
      items.push(item);
      slots.push(k);
      place(item, k);
    }
  }

  function open(item, isOpen) {
    item.classList.toggle('is-open', isOpen);
    if (!round.cups) item.querySelector('.ttv-cover').innerHTML = handMarkup(isOpen);
  }

  async function swapAll() {
    for (const [a, b] of round.swaps) {
      if (!alive) return;
      const ia = items.find((it) => Number(it.dataset.slot) === a);
      const ib = items.find((it) => Number(it.dataset.slot) === b);
      ia.classList.add('is-moving-up');
      ib.classList.add('is-moving-down');
      place(ia, b);
      place(ib, a);
      sfx.flip();
      await wait(round.moveMs);
      ia.classList.remove('is-moving-up');
      ib.classList.remove('is-moving-down');
      await wait(150);
    }
  }

  async function sing(during) {
    rhyme.textContent = t('dongdao.taptamvong', undefined, 'vi');
    rhyme.classList.add('is-on');
    table.classList.add('is-singing');
    await Promise.all([speakAll([{ key: 'dongdao.taptamvong', lang: 'vi' }]), during ? during() : null]);
    table.classList.remove('is-singing');
    rhyme.classList.remove('is-on');
  }

  async function playRound() {
    round = makeRound(level, Math.random, gameStep('taptamvong'));
    accepting = false;
    build();
    showMood('happy');
    const candyItem = items[round.start];
    if (!round.showStart) {
      // Level 1: the candy is in front of Na. Then Na closes the hands.
      table.classList.add('show-candy');
      await speak('taptamvong.show');
      if (!alive) return;
      await speak('taptamvong.hide');
      table.classList.add('is-hidden');
      await wait(900);
      table.classList.remove('show-candy');
      table.classList.remove('is-hidden');
      await wait(400);
      await sing();
    } else {
      open(candyItem, true);
      await speak(round.cups ? 'taptamvong.watchCup' : 'taptamvong.watchHand');
      if (!alive) return;
      await wait(500);
      open(candyItem, false);
      await wait(500);
      showMood('curious');
      await sing(swapAll);
    }
    if (!alive) return;
    showMood('thinking');
    accepting = true;
    screen.say(round.cups ? 'taptamvong.askCup' : 'taptamvong.askHand');
  }

  async function choose(item) {
    if (!accepting) return;
    accepting = false;
    sfx.tap();
    const slot = Number(item.dataset.slot);
    const correct = isCorrect(round, slot);
    open(item, true);
    await wait(400);
    let result;
    if (correct) {
      showMood('happy');
      result = await answer('taptamvong', true, item, ['taptamvong.found']);
    } else {
      const right = items.find((it) => it.dataset.hasCandy === 'true');
      await wait(300);
      open(right, true);
      showMood('curious');
      await speak('taptamvong.here');
      result = await answer('taptamvong', false, item);
    }
    if (!alive) return;
    if (result.levelUp) return reloadGame();
    await wait(900);
    if (alive) playRound();
  }

  screen.stage.replaceChildren(layout);
  playStory(screen, 'taptamvong', STORY).then(() => {
    if (alive) playRound();
  });
  return () => {
    alive = false;
  };
}
