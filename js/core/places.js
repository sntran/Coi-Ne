// A place of the village: a near picture, and the games that the child finds there. On the first day some
// places are broken, and the child repairs them (js/core/repair.js).

import { t } from './i18n.js';
import { sfx, instruments, SCALE } from './sound.js';
import { speak, stopSpeech } from './speech.js';
import { el, wait, onTap } from './ui.js';
import { gamePicture } from './game-icons.js';
import { openGame } from './home.js';
import { getWorld, getSettings, gamePlayed, gameStars, getTet, treeWaits, taoWaits, boatWaits, nightWaits, lionWaits, sleepingGames } from './state.js';
import { worldData, layoutNow, onLayout, part, sceneBox, worldScreen, bubble, worldFile } from './scene.js';
import { gamesAt, placeOf, repairNow } from '../logic/world.js';
import { isOlder } from '../logic/books.js';
import { snowGlobe, presentWaits, comesBack } from './globe.js';
import { treePicture } from './tet-view.js';
import { today, travels } from './clock.js';
import { snowFile } from '../logic/snow.js';
import { treeOf } from '../logic/tet.js';
import { startRepair } from './repair.js';

/** The bubble of a game. A book for older children has a small mark. */
function gameBubble(game) {
  const b = bubble(el('img', { attrs: { src: gamePicture(game), alt: '' } }), t(`game.${game}.name`), (it) => openGame(game, it), `w-game w-game-${game}`);
  if (isOlder(game)) b.append(el('span', { class: 'w-older', text: t('app.older'), attrs: { 'aria-hidden': 'true' } }));
  return b;
}

/** The magic snow globe of the house. It is larger than the bubbles of the games. When a present waits on the island, the globe shows it. */
function globeButton() {
  const waits = presentWaits(), gift = waits && el('img', { class: 'w-globe-gift', attrs: { src: snowFile('gift'), alt: '' } });
  const b = el('button', { class: `w-game w-game-snow w-globe${waits ? ' has-present' : ''}${comesBack() ? ' is-back' : ''}`, attrs: { type: 'button', 'aria-label': t('game.snow.name') } }, [snowGlobe(), gift]);
  onTap(b, () => openGame('snow', b));
  return b;
}

/** Out of the winter the globe sleeps: a tap shakes it, and it plays, but there is no way in. */
function sleepingGlobe() {
  const b = el('button', { class: 'w-bubble w-game w-asleep', attrs: { type: 'button', 'aria-label': t('globe.sleep') } }, [snowGlobe()]);
  onTap(b, () => {
    b.classList.add('is-shaken');
    [6, 5, 3, 2].forEach((n, i) => wait(i * 260).then(() => instruments.key('musicbox', SCALE[n])));
    speak('globe.sleep');
    wait(3200).then(() => b.classList.remove('is-shaken'));
  });
  return b;
}
/** The mai tree of the child, as it is today. In its season it is large, at the place of the globe. */
function treeButton() {
  const b = el('button', { class: 'w-game w-game-tet w-globe w-maitree', attrs: { type: 'button', 'aria-label': t('game.tet.name') } });
  treePicture(treeOf(getTet(), today(), travels())).then((picture) => b.append(picture));
  onTap(b, () => openGame('tet', b));
  return b;
}

export function renderPlace(container, id) {
  const layout = layoutNow(), view = worldData().views[id][layout], all = getSettings().allOpen;
  const repair = repairNow(getWorld(), id, all);
  const screen = worldScreen(container, { name: 'place', label: `place.${id}.name`, back: '#/' });
  const first = repair ? part(`${id}-${layout}-first`, view.first, 'w-first') : null;
  const { scene, ready } = sceneBox(view.size, [part(`${id}-${layout}`), first]);
  screen.root.dataset.place = id;
  screen.root.prepend(scene);

  /** The bubbles of the games. With every, all the games of the place show, also the ones that wait for more stars. */
  const showGames = (every = all) => {
    const asleep = sleepingGames(), tetNow = asleep.includes('snow') && !asleep.includes('tet');
    const here = gamesAt(id, gameStars, every, asleep, gamePlayed), games = here.map((game) => (game === 'snow' ? globeButton() : game === 'tet' && tetNow ? treeButton() : gameBubble(game)));
    // The door of the house goes to the room of the child.
    if (id === 'home') {
      games.unshift(bubble(el('img', { attrs: { src: worldFile('room-bed-a'), alt: '' } }), t('room.name'), async (b) => {
        sfx.tap();
        b.classList.add('is-chosen');
        await Promise.race([speak('room.name'), wait(2500)]);
        if (b.isConnected) location.hash = '#/room';
      }, 'w-game w-room-door'));
    }
    if (id === 'home' && asleep.includes('snow')) games.push(sleepingGlobe());
    // The globe or the tree is in the middle of its row.
    const globe = games.find((b) => b.classList.contains('w-globe'));
    if (globe) games.splice(Math.floor((games.length - 1) / 2), 0, ...games.splice(games.indexOf(globe), 1));
    // Three points: there are more games here. A child who looks for a game finds it with one tap.
    if (here.length < gamesAt(id, gameStars, true, asleep).length) {
      games.push(bubble(el('span', { class: 'w-more-dots', html: '<i></i><i></i><i></i>' }), t('world.all'), () => {
        sfx.pop();
        stopSpeech();
        panel.remove();
        showGames(true);
      }, 'w-game w-more'));
    }
    const panel = el('div', { class: `w-games${globe ? ' has-globe' : ''}`, style: { '--count': String(games.length + (globe ? 0.8 : 0)) } }, games);
    screen.root.append(panel);
    screen.say(every && !all ? 'world.all' : id === placeOf('lan') && lionWaits() ? 'lan.waits' : id === placeOf('giaothua') && nightWaits() ? 'giaothua.waits' : id === placeOf('tao') && taoWaits() ? 'tao.waits' : id === placeOf('hoa') && boatWaits() ? 'hoa.waits' : globe && tetNow && treeWaits() ? 'tet.waits' : globe && comesBack() ? 'globe.back' : globe && presentWaits() ? ['globe.present', `place.${id}.say`] : `place.${id}.say`);
  };

  let stopRepair = null;
  if (repair) stopRepair = startRepair({ id: repair, screen, scene, first, view, layout, ready, onDone: () => showGames() });
  else showGames();

  let inner = null;
  const stopLayout = onLayout(() => { stopRepair?.(); stopLayout(); inner = renderPlace(container, id); });
  return () => { stopRepair?.(); stopLayout(); inner?.(); };
}
