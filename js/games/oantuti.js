// Folk game 10: Oẳn tù tì (rock, paper, scissors). The child plays against Tí.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, wait, langBadge, celebrate } from '../core/ui.js';
import { kidFace } from '../core/puppet.js';
import { picture } from '../core/images.js';
import { playStory } from '../core/story.js';
import { HANDS, outcome, reasonKey, friendHand } from '../logic/oantuti.js';

const PICTURE = { bua: 'rock', bao: 'paper', keo: 'scissors' };
const STORY = [
  { scene: 'village', key: 'story.oantuti.1' },
  { scene: 'oantuti', key: 'story.oantuti.2' },
  { scene: 'oantuti', key: 'story.oantuti.3' },
];

const MOODS = { happy: 'open', curious: 'smile', thinking: 'calm' };

export function mount(screen) {
  let alive = true;
  let accepting = false;
  let singing = false;
  let early = null;

  const ti = el('div', { class: 'ott-kid' });
  const showMood = (name) => { ti.innerHTML = kidFace('ti', MOODS[name]); };
  showMood('happy');
  const tiHandBox = el('div', { class: 'ott-hand is-ti' }, [picture('rock')]);
  const kidHandBox = el('div', { class: 'ott-hand is-kid' }, [picture('rock')]);
  const chant = el('div', { class: 'rhyme-text', attrs: { lang: 'vi' } });
  const reason = el('div', { class: 'ott-reason' });
  const arena = el('div', { class: 'ott-arena' }, [
    el('div', { class: 'ott-side' }, [ti, tiHandBox]),
    reason,
    el('div', { class: 'ott-side' }, [kidHandBox]),
  ]);
  const choices = el('div', { class: 'ott-choices' }, HANDS.map((h) => {
    const b = el('button', { class: 'choice ott-choice', attrs: { type: 'button', 'aria-label': t(`oantuti.hand.${h}`) } }, [
      picture(PICTURE[h]),
      langBadge(`oantuti.hand.${h}`),
    ]);
    onTap(b, () => choose(h, b));
    return b;
  }));
  const layout = el('div', { class: 'ott-layout' }, [arena, chant, choices]);

  function showHand(box, hand) {
    box.replaceChildren(picture(PICTURE[hand]));
  }

  async function round() {
    accepting = false;
    arena.classList.remove('is-shown', 'kid-wins', 'ti-wins');
    reason.replaceChildren();
    showHand(tiHandBox, 'bua');
    showHand(kidHandBox, 'bua');
    showMood('curious');
    arena.classList.add('is-shaking');
    chant.textContent = t('dongdao.oantuti', undefined, 'vi');
    chant.classList.add('is-on');
    // The child can choose while the rhyme runs. The hand opens at the end of the rhyme.
    early = null;
    singing = true;
    await speakAll([{ key: 'dongdao.oantuti', lang: 'vi' }]);
    singing = false;
    chant.classList.remove('is-on');
    arena.classList.remove('is-shaking');
    if (!alive) return;
    accepting = true;
    choices.querySelectorAll('.is-early').forEach((b) => b.classList.remove('is-early'));
    if (early) return choose(early.hand, early.button);
    screen.say('oantuti.choose');
  }

  async function choose(hand, button) {
    if (singing) {
      early = { hand, button };
      sfx.tap();
      choices.querySelectorAll('.ott-choice').forEach((b) => b.classList.toggle('is-early', b === button));
    }
    if (!accepting) return;
    accepting = false;
    sfx.tap();
    button.classList.add('bounce');
    setTimeout(() => button.classList.remove('bounce'), 500);
    const other = friendHand();
    showHand(kidHandBox, hand);
    showHand(tiHandBox, other);
    arena.classList.add('is-shown');
    sfx.flip();
    const result = outcome(hand, other);
    // Show which hand wins and why.
    const why = reasonKey(hand, other);
    reason.replaceChildren(el('div', { class: 'ott-why', text: t(why) }));
    if (result === 'win') arena.classList.add('kid-wins');
    if (result === 'lose') arena.classList.add('ti-wins');
    await speakAll([{ key: 'oantuti.friendShows', params: { h: { key: `oantuti.hand.${other}` } } }, { key: why }]);
    if (!alive) return;
    if (result === 'win') {
      showMood('happy');
      await celebrate(kidHandBox, ['oantuti.kidWins']);
    } else if (result === 'lose') {
      showMood('happy');
      await speak('oantuti.friendWins');
    } else {
      showMood('thinking');
      await speak('oantuti.tie');
    }
    await wait(900);
    if (alive) round();
  }

  screen.stage.replaceChildren(layout);
  playStory(screen, 'oantuti', STORY).then(() => {
    if (alive) round();
  });
  return () => {
    alive = false;
  };
}
