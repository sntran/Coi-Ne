// The home screen: Sỏi and one large picture button for each game.

import { t, getLang } from './i18n.js';
import { speak, stopSpeech } from './speech.js';
import { sfx } from './sound.js';
import { el, onTap, wait } from './ui.js';
import { mascot, setExpression } from './mascot.js';
import { gameIcons, LEARNING_GAMES, MOVE_GAMES, FOLK_GAMES, THINKING_GAMES, EXPLORE_GAMES, EXPLORE_APPS, APP_LINKS } from './game-icons.js';
import { settingsButton } from './settings.js';
import { icons } from './icons.js';

let opening = false;

function gameButton(id) {
  const b = el('button', {
    class: `game-btn game-btn-${id}`,
    html: gameIcons[id],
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

function group(titleKey, ids, className) {
  const title = el('h2', { class: 'group-title', text: t(titleKey) });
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
  const header = el('header', { class: 'home-header' }, [book, soi, settingsButton()]);
  const root = el('div', { class: 'screen home-screen' }, [
    header,
    el('div', { class: 'home-groups' }, [
      group('home.learning', LEARNING_GAMES, 'group-learning'),
      group('home.move', MOVE_GAMES, 'group-move'),
      group('home.folk', FOLK_GAMES, 'group-folk'),
      group('home.thinking', THINKING_GAMES, 'group-thinking'),
      group('home.explore', [...EXPLORE_GAMES, ...EXPLORE_APPS], 'group-explore'),
    ]),
  ]);
  container.replaceChildren(root);
  return () => {};
}
