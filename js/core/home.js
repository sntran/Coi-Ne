// The home screen: Sỏi and one large picture button for each game.

import { t, getLang } from './i18n.js';
import { speak, stopSpeech } from './speech.js';
import { sfx } from './sound.js';
import { el, onTap, wait } from './ui.js';
import { mascot, setExpression } from './mascot.js';
import { gameIcon, LEARNING_GAMES, MOVE_GAMES, FOLK_GAMES, THINKING_GAMES, EXPLORE_GAMES, VILLAGE_GAMES, EXPLORE_APPS, APP_LINKS } from './game-icons.js';
import { settingsButton } from './settings.js';
import { icons } from './icons.js';
import { homeLand } from './scenery.js';
import { crayon } from './paper.js';

let opening = false;

function gameButton(id) {
  const b = el('button', {
    class: `game-btn game-btn-${id}`,
    html: gameIcon(id),
    attrs: { type: 'button', 'aria-label': t(`game.${id}.name`) },
  });
  onTap(b, async () => {
    if (opening) return;
    opening = true;
    sfx.tap();
    b.classList.add('is-chosen');
    // Speak the name of the game, then open it. Do not wait too long.
    await Promise.race([speak(`game.${id}.name`), wait(2500)]);
    opening = false;
    if (APP_LINKS[id]) location.href = `${APP_LINKS[id]}?home=..%2F&lang=${getLang()}`;
    else location.hash = `#/play/${id}`;
  });
  return b;
}

/** The crayon line under the name of a group. */
const underline = (color) => `<svg viewBox="0 0 200 14" class="group-line" aria-hidden="true">${crayon('M6 8 Q50 2 100 7 T194 5', color, 5.5)}</svg>`;

function group(titleKey, ids, className, color) {
  const title = el('h2', { class: 'group-title', text: t(titleKey) });
  title.insertAdjacentHTML('beforeend', underline(color));
  onTap(title, () => speak(titleKey));
  return el('section', { class: `game-group ${className}` }, [
    title,
    el('div', { class: 'game-grid' }, ids.map(gameButton)),
  ]);
}

export function renderHome(container) {
  opening = false;
  const soi = mascot('happy', 'home-soi');
  soi.setAttribute('role', 'button');
  soi.setAttribute('aria-label', t('soi.name'));
  soi.tabIndex = 0;
  onTap(soi, async () => {
    stopSpeech();
    setExpression(soi, 'curious');
    soi.classList.remove('bounce');
    void soi.offsetWidth;
    soi.classList.add('bounce');
    await speak('soi.look');
    setExpression(soi, 'happy');
  });
  const book = el('button', { class: 'icon-btn sticker-btn', html: icons.stickers, attrs: { type: 'button', 'aria-label': t('game.stickers.name') } });
  onTap(book, async () => {
    sfx.tap();
    await Promise.race([speak('game.stickers.name'), wait(2500)]);
    location.hash = '#/play/stickers';
  });
  const header = el('header', { class: 'home-header' }, [
    el('div', { class: 'home-land', html: homeLand(), attrs: { 'aria-hidden': 'true' } }), book, soi, settingsButton(),
  ]);
  const root = el('div', { class: 'screen home-screen' }, [
    header,
    el('div', { class: 'home-groups' }, [
      group('home.village', VILLAGE_GAMES, 'group-village', 'leaf'),
      group('home.learning', LEARNING_GAMES, 'group-learning', 'red'),
      group('home.move', MOVE_GAMES, 'group-move', 'orange'),
      group('home.folk', FOLK_GAMES, 'group-folk', 'green'),
      group('home.thinking', THINKING_GAMES, 'group-thinking', 'purple'),
      group('home.explore', [...EXPLORE_GAMES, ...EXPLORE_APPS], 'group-explore', 'sea'),
    ]),
  ]);
  container.replaceChildren(root);
  return () => {};
}
