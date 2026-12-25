// The list of all the games (Tất cả trò chơi): one large picture button for each game. The home screen is the
// map of the village (js/core/map.js). Its signpost opens this list.

import { t, getLang } from './i18n.js';
import { speak, stopSpeech } from './speech.js';
import { sfx } from './sound.js';
import { el, onTap, wait, iconButton } from './ui.js';
import { mascot, setExpression } from './mascot.js';
import { gamePicture, LEARNING_GAMES, MOVE_GAMES, FOLK_GAMES, THINKING_GAMES, EXPLORE_GAMES, VILLAGE_GAMES, BOOK_GAMES, EXPLORE_APPS, APP_LINKS } from './game-icons.js';
import { settingsButton } from './settings.js';
import { homeLand } from './scenery.js';
import { crayon } from './paper.js';
import { goIn } from './globe.js';
import { sleepingGames } from './state.js';

let opening = false;

/** Speak the name of the game, then open it. */
export async function openGame(id, button) {
  if (opening) return;
  opening = true;
  sfx.tap();
  // The way to the snow island goes through the snow globe.
  if (id === 'snow') {
    // Also after an error on the way, the next tap must work.
    try { await goIn(button, () => { location.hash = `#/play/${id}`; }); } finally { opening = false; }
    return;
  }
  button.classList.add('is-chosen');
  // Do not wait too long.
  await Promise.race([speak(`game.${id}.name`), wait(2500)]);
  opening = false;
  // The child went to another screen while Sỏi spoke.
  if (!button.isConnected) return;
  if (APP_LINKS[id]) location.href = `${APP_LINKS[id]}?home=..%2F&lang=${getLang()}`;
  else location.hash = `#/play/${id}`;
}

function gameButton(id) {
  const b = el('button', {
    class: `game-btn game-btn-${id}`,
    attrs: { type: 'button', 'aria-label': t(`game.${id}.name`) },
  }, [el('img', { attrs: { src: gamePicture(id), alt: '', width: '256', height: '256', decoding: 'async' } })]);
  onTap(b, () => openGame(id, b));
  return b;
}

/** The crayon line under the name of a group. */
const underline = (color) => `<svg viewBox="0 0 200 14" class="group-line" aria-hidden="true">${crayon('M6 8 Q50 2 100 7 T194 5', color, 5.5)}</svg>`;

function group(titleKey, ids, className, color) {
  const title = el('h2', { class: 'group-title', text: t(titleKey) });
  title.insertAdjacentHTML('beforeend', underline(color));
  onTap(title, () => speak(titleKey));
  const asleep = sleepingGames();
  return el('section', { class: `game-group ${className}` }, [
    title,
    el('div', { class: 'game-grid' }, ids.filter((id) => !asleep.includes(id)).map(gameButton)),
  ]);
}

export function renderList(container) {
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
  const village = iconButton('home', 'world.back', () => {
    stopSpeech();
    location.hash = '#/';
  }, 'home-btn');
  const header = el('header', { class: 'home-header' }, [
    el('div', { class: 'home-land', html: homeLand(), attrs: { 'aria-hidden': 'true' } }), village, soi, settingsButton(),
  ]);
  const root = el('div', { class: 'screen home-screen' }, [
    header,
    el('div', { class: 'home-groups' }, [
      group('home.village', VILLAGE_GAMES, 'group-village', 'leaf'),
      group('place.library.name', BOOK_GAMES, 'group-books', 'blue'),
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
