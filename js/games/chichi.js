// Folk game: Chi chi chành chành. The child holds a finger on the open hand while the đồng dao
// plays. On the last word the hand closes, and the child pulls the finger out fast.

import { t } from '../core/i18n.js';
import { speak, speakAll, stopSpeech } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, answer, wait, reloadGame } from '../core/ui.js';
import { playStory } from '../core/story.js';
import { cut, disc, crayon } from '../core/paper.js';
import { mascot, setExpression } from '../core/mascot.js';
import { gameLevel, gameStep } from '../core/state.js';
import { LINES, makeRound, lift } from '../logic/chichi.js';

const STORY = [
  { scene: 'chichi', key: 'story.chichi.1' },
  { scene: 'chichi', key: 'story.chichi.2' },
  { scene: 'soi', key: 'story.chichi.3' },
];
// Each finger: the base on the palm, the angle, the length, and the width.
const FINGERS = [
  [66, 100, -20, 62, 26],
  [94, 90, -6, 72, 27],
  [122, 92, 8, 66, 26],
  [146, 106, 22, 52, 23],
  [52, 150, -64, 50, 28],
];

/** A finger that points up from (x, y). */
const finger = (x, y, len, w) => {
  const [l, r, top] = [x - w / 2, x + w / 2, y - len];
  return `${cut(`M${l} ${y + 14} L${l + 1} ${top + 12} C${l + 1} ${top - 3} ${r - 1} ${top - 3} ${r - 1} ${top + 12} L${r} ${y + 14} Z`, 'skin')}
    ${crayon(`M${x - w / 4} ${top + 12} q${w / 4} -6 ${w / 2} 0`, 'white', 3, 0.3)}${crayon(`M${x - w / 4} ${y - len / 2} h${w / 2}`, 'tan', 2.4, 0.3)}`;
};

function handMarkup() {
  const fingers = FINGERS.map(([x, y, a, len, w]) => `<g transform="rotate(${a} ${x} ${y})">
      <g class="chichi-finger" style="transform-origin: ${x}px ${y}px">${finger(x, y, len, w)}</g></g>`).join('');
  return `<svg viewBox="0 0 200 230" aria-hidden="true">
    ${cut('M70 216 C67 200 65 194 63 186 L137 186 C135 196 133 204 130 216 Z', 'skin')}
    ${disc(102, 144, 64, 'skin', { ry: 58 })}
    ${crayon('M62 126 Q100 112 140 124 M64 156 Q74 176 92 188 M150 146 Q146 170 128 184', 'tan', 3)}
    <g class="chichi-spot">${crayon('M102 130 C115 130 122 139 122 150 C122 161 114 170 102 170 C90 170 82 161 82 150 C82 139 90 130 102 130', 'red', 4)}</g>
    <g class="chichi-tip">${disc(102, 150, 15, 'tan')}</g>
    ${fingers}
  </svg>`;
}

export function mount(screen) {
  const level = gameLevel('chichi');
  let alive = true;
  const newRound = () => makeRound(level, Math.random, gameStep('chichi'));
  let round = newRound();
  let phase = 'idle';
  let line = 0;
  let holding = null;
  let closeTimer = 0;

  const rhyme = el('div', { class: 'rhyme-text chichi-rhyme', attrs: { lang: 'vi' } });
  const hand = el('div', {
    class: 'chichi-hand',
    html: handMarkup(),
    attrs: { role: 'button', tabindex: '0', 'aria-label': t('chichi.hand') },
  });
  const soi = mascot('happy', 'chichi-soi');
  const layout = el('div', { class: 'chichi-layout' }, [el('div', { class: 'chichi-top' }, [soi, rhyme]), hand]);

  function reset() {
    phase = 'idle';
    line = 0;
    round = newRound();
    hand.style.setProperty('--close', `${round.closeMs}ms`);
    hand.classList.remove('is-closing', 'is-closed', 'is-held', 'is-trick');
    rhyme.classList.remove('is-on');
    setExpression(soi, 'happy');
    screen.say(['chichi.put']);
  }

  async function sing() {
    phase = 'song';
    setExpression(soi, 'happy');
    while (line < LINES) {
      const key = `dongdao.chichi.${line + 1}`;
      rhyme.textContent = t(key, undefined, 'vi');
      rhyme.classList.add('is-on');
      const finished = await speakAll([{ key, lang: 'vi' }]);
      if (!alive || phase !== 'song' || !finished) return;
      line += 1;
      if (round.tricks.includes(line - 1)) {
        // The trick: the hand moves a little, but it does not close.
        hand.classList.add('is-trick');
        await wait(380);
        hand.classList.remove('is-trick');
        if (!alive || phase !== 'song') return;
      }
    }
    close();
  }

  function close() {
    phase = 'closing';
    hand.classList.add('is-closing');
    sfx.flip();
    closeTimer = setTimeout(() => {
      if (!alive || phase !== 'closing') return;
      phase = 'closed';
      hand.classList.add('is-closed');
      if (holding !== null) caught();
    }, round.closeMs);
  }

  async function caught() {
    phase = 'done';
    setExpression(soi, 'surprised');
    sfx.snap();
    await speak('chichi.caught');
    if (!alive) return;
    const r = await answer('chichi', false, hand);
    if (!alive) return;
    if (r.levelUp) return reloadGame();
    await wait(600);
    if (alive) reset();
  }

  async function escaped() {
    phase = 'done';
    clearTimeout(closeTimer);
    hand.classList.add('is-closed');
    setExpression(soi, 'happy');
    const r = await answer('chichi', true, hand, ['chichi.escaped']);
    if (!alive) return;
    if (r.levelUp) return reloadGame();
    await wait(500);
    if (alive) reset();
  }

  hand.dataset.pad = '';
  hand.addEventListener('pointerdown', (e) => {
    if (holding !== null || e.button > 0) return;
    if (phase !== 'idle' && phase !== 'paused') return;
    e.preventDefault();
    holding = e.pointerId;
    hand.setPointerCapture?.(e.pointerId);
    hand.classList.add('is-held');
    sfx.tap();
    sing();
  });
  const up = (e) => {
    if (e.pointerId !== holding) return;
    holding = null;
    hand.classList.remove('is-held');
    const result = lift(phase);
    if (phase === 'song') {
      // The finger left too early. The song waits for the finger.
      phase = 'paused';
      stopSpeech();
      speak('chichi.wait');
    } else if (result === 'escaped' && phase === 'closing') {
      escaped();
    }
  };
  hand.addEventListener('pointerup', up);
  hand.addEventListener('pointercancel', up);
  hand.addEventListener('contextmenu', (e) => e.preventDefault());

  screen.stage.replaceChildren(layout);
  playStory(screen, 'chichi', STORY).then(() => {
    if (alive) reset();
  });
  return () => {
    alive = false;
    clearTimeout(closeTimer);
  };
}
