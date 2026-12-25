// Folk game: Nu na nu nống. The child sings: each tap on the next leg sings one word.
// The leg at the last word folds in. This is counting one to one: one word, one leg.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, alsoTap, answer, wait, reloadGame } from '../core/ui.js';
import { playStory } from '../core/story.js';
import { gameLevel, gameStep } from '../core/state.js';
import { childHead, LOOKS } from '../core/puppet.js';
import { cut, disc, strip, crayon } from '../core/paper.js';
import { songWords, makeGame, tapLeg } from '../logic/nuna.js';

const LINE_KEYS = Array.from({ length: 10 }, (_, i) => `dongdao.nuna.${i + 1}`);
const STORY = [
  { scene: 'nuna', key: 'story.nuna.1' },
  { scene: 'nunaSing', key: 'story.nuna.2' },
  { scene: 'soi', key: 'story.nuna.3' },
];
const KIDS = ['na', 'ti', 'mi', 'su'];

function bodyMarkup(look) {
  const c = LOOKS[look];
  return `<svg viewBox="-50 -40 100 90" aria-hidden="true">
    ${strip('M-18 24 L-36 42', 'skin', 8.5)}${strip('M18 24 L36 42', 'skin', 8.5)}
    ${cut('M-18 14 L18 14 L23 50 L-23 50 Z', c.shirt)}${crayon('M-18 32 H18 M-19 40 H19', c.trim, 4)}
    ${childHead({ x: 0, y: -8, r: 24, look })}
  </svg>`;
}

/** A leg that lies on the ground: the shorts, the knee, and a foot with no shoe. */
function legMarkup(look) {
  return `<svg viewBox="0 0 40 120" aria-hidden="true">
    ${cut('M11 34 L29 34 L28 96 L12 96 Z', 'skin')}${cut('M7 0 L33 0 L32 44 L8 44 Z', LOOKS[look].pants)}
    ${disc(20, 103, 14, 'skin', { ry: 12 })}${crayon('M13 60 q7 5 14 0 M11 97 v-6 M16 94 v-6 M21 93 v-6 M26 95 v-6', 'tan', 2.2, 0.3)}
  </svg>`;
}

export function mount(screen) {
  const level = gameLevel('nuna');
  let alive = true;
  let busy = false;
  const lineWords = LINE_KEYS.map((k) => songWords([t(k, undefined, 'vi')]));
  const words = lineWords.flat();
  let state = makeGame(level);
  let hint = level < 2;
  let mistakes = 0;

  const lyric = el('div', { class: 'nuna-lyric', attrs: { lang: 'vi' } });
  const row = el('div', { class: 'nuna-row' });
  const legs = [];
  screen.stage.replaceChildren(el('div', { class: 'nuna-layout' }, [lyric, row]));

  function showLine(wordIndex) {
    let start = 0;
    let line = 0;
    while (line < lineWords.length - 1 && start + lineWords[line].length <= wordIndex) {
      start += lineWords[line].length;
      line += 1;
    }
    lyric.replaceChildren(...lineWords[line].map((w, i) => el('span', {
      class: `nuna-word ${start + i < wordIndex ? 'is-sung' : ''} ${start + i === wordIndex ? 'is-now' : ''}`,
      text: w,
    })));
  }

  function markNext() {
    legs.forEach((leg, i) => leg.classList.toggle('is-next', hint && i === state.next));
  }

  function build() {
    state = makeGame(level, gameStep('nuna'));
    mistakes = 0;
    legs.length = 0;
    row.replaceChildren(...Array.from({ length: state.kids }, (_, k) => {
      const kid = KIDS[k];
      const pair = [0, 1].map((side) => {
        const index = k * 2 + side;
        const leg = el('button', { class: 'nuna-leg', html: legMarkup(kid), attrs: { type: 'button', 'aria-label': t('nuna.leg') } });
        onTap(leg, () => tap(index));
        legs.push(leg);
        return leg;
      });
      // A touch on the child is a touch on a leg of this child: the next one of the song, if it is here.
      const body = alsoTap(el('div', { class: 'nuna-body', html: bodyMarkup(kid) }), () => {
        const mine = [k * 2, k * 2 + 1];
        tap(mine.find((i) => i === state.next) ?? mine.find((i) => state.out[i]) ?? mine[0]);
      });
      return el('div', { class: 'nuna-kid' }, [body, el('div', { class: 'nuna-legs' }, pair)]);
    }));
    showLine(0);
    markNext();
  }

  async function tap(index) {
    if (busy || !state.out[index]) return;
    const r = tapLeg(state, index, words.length);
    if (r.event === 'wrong') {
      mistakes += 1;
      hint = true;
      markNext();
      legs[index].classList.remove('wiggle');
      void legs[index].offsetWidth;
      legs[index].classList.add('wiggle');
      speak('nuna.next');
      return;
    }
    state = r.state;
    if (level >= 2) hint = false;
    legs[index].classList.remove('is-touched');
    void legs[index].offsetWidth;
    legs[index].classList.add('is-touched');
    showLine(r.word);
    if (r.event === 'word') {
      markNext();
      speakAll([{ text: words[r.word], lang: 'vi' }]);
      return;
    }
    // The last word: this leg folds in.
    busy = true;
    markNext();
    legs.forEach((l) => l.classList.remove('is-next'));
    await speakAll([{ text: words[r.word], lang: 'vi' }]);
    if (!alive) return;
    legs[index].classList.add('is-folded');
    sfx.pop();
    await speak('nuna.fold');
    if (!alive) return;
    if (!r.done) {
      await speak('nuna.again');
      if (!alive) return;
      busy = false;
      showLine(0);
      hint = level < 2;
      markNext();
      return;
    }
    const res = await answer('nuna', true, row, [], mistakes <= 1);
    if (!alive) return;
    if (res.levelUp) return reloadGame();
    await wait(400);
    if (!alive) return;
    busy = false;
    hint = level < 2;
    build();
    screen.say(['nuna.tap']);
  }

  playStory(screen, 'nuna', STORY).then(() => {
    if (!alive) return;
    build();
    screen.say(['nuna.tap']);
  });
  return () => {
    alive = false;
  };
}
