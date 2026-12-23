// A place of the village: a near picture, and the games that the child finds there. On the first day some
// places are broken, and the child repairs them (js/core/repair.js).

import { t } from './i18n.js';
import { sfx } from './sound.js';
import { speak } from './speech.js';
import { el, wait } from './ui.js';
import { gamePicture } from './game-icons.js';
import { openGame } from './home.js';
import { getWorld, getSettings, gameStars } from './state.js';
import { worldData, layoutNow, onLayout, part, sceneBox, worldScreen, bubble, worldFile } from './scene.js';
import { gamesAt, repairNow } from '../logic/world.js';
import { startRepair } from './repair.js';

export function renderPlace(container, id) {
  const layout = layoutNow(), view = worldData().views[id][layout], all = getSettings().allOpen;
  const repair = repairNow(getWorld(), id, all);
  const screen = worldScreen(container, { name: 'place', label: `place.${id}.name`, back: '#/' });
  const first = repair ? part(`${id}-${layout}-first`, view.first, 'w-first') : null;
  const { scene, ready } = sceneBox(view.size, [part(`${id}-${layout}`), first]);
  screen.root.dataset.place = id;
  screen.root.prepend(scene);

  const showGames = () => {
    const games = gamesAt(id, gameStars, all).map((game) => bubble(el('img', { attrs: { src: gamePicture(game), alt: '' } }), t(`game.${game}.name`), (b) => openGame(game, b), `w-game w-game-${game}`));
    // The door of the house goes to the room of the child.
    if (id === 'home') {
      games.unshift(bubble(el('img', { attrs: { src: worldFile('room-bed-a'), alt: '' } }), t('room.name'), async (b) => {
        sfx.tap();
        b.classList.add('is-chosen');
        await Promise.race([speak('room.name'), wait(2500)]);
        if (b.isConnected) location.hash = '#/room';
      }, 'w-game w-room-door'));
    }
    const panel = el('div', { class: 'w-games', style: { '--count': String(games.length) } }, games);
    screen.root.append(panel);
    screen.say(`place.${id}.say`);
  };

  let stopRepair = null;
  if (repair) stopRepair = startRepair({ id: repair, screen, scene, first, view, layout, ready, onDone: showGames });
  else showGames();

  let inner = null;
  const stopLayout = onLayout(() => { stopRepair?.(); stopLayout(); inner = renderPlace(container, id); });
  return () => { stopRepair?.(); stopLayout(); inner?.(); };
}
