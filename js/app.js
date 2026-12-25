// Start the app: load the texts, show the Play button, and open the screens.

import { loadLanguages, setLang, t } from './core/i18n.js';
import { initSpeech, setSpeaker, setSpeechOptions, unlockSpeech, stopSpeech, onCaption, waitForVoices } from './core/speech.js';
import { unlockSound, sfx } from './core/sound.js';
import { el, onTap, gameScreen, showCaption, hideCaption, dedication, setBackScreen } from './core/ui.js';
import { icons } from './core/icons.js';
import { mascot, loadFaces } from './core/mascot.js';
import { renderList } from './core/home.js';
import { renderMap } from './core/map.js';
import { renderPlace } from './core/places.js';
import { renderCalendar } from './core/calendar.js';
import { renderRoom } from './core/room.js';
import { loadWorldData, worldData, layoutNow, onLayout, part, sceneBox } from './core/scene.js';
import { PLACES, isOpen } from './logic/world.js';
import { onSettingsChange, closeSettings } from './core/settings.js';
import { getSettings, getWorld, sleepingGames } from './core/state.js';
import { ALL_GAMES } from './core/game-icons.js';
import { loadImages } from './core/images.js';
import { startRestClock } from './core/rest.js';
import { watchUpdates, onUpdate, onReady } from './core/update.js';
import { onInstall, promptInstall } from './core/install.js';
import { initGamepad } from './core/gamepad.js';
import { setScenery } from './core/scenery.js';
import { setupCrayons } from './core/crayon.js';

const GAMES = new Set([...ALL_GAMES, 'stickers']);
const app = document.getElementById('app');
let cleanup = () => {};
let started = false;
let routeId = 0;

/** The screens of the village: the map (the home screen), a place, the room, and the list of the games. */
function showVillage() {
  const [, name, id] = location.hash.match(/^#\/(\w+)(?:\/(\w+))?$/) || [];
  // The Home button of a game comes back to this screen.
  const back = () => setBackScreen(location.hash);
  if (name === 'list') { back(); return renderList(app); }
  if (name === 'room') { back(); return renderRoom(app); }
  if (name === 'calendar') { back(); return renderCalendar(app); }
  if (name === 'place' && PLACES.includes(id) && isOpen(getWorld(), id, getSettings().allOpen)) { back(); return renderPlace(app, id); }
  setBackScreen('#/');
  return renderMap(app);
}

async function route(keepSettings = false) {
  const my = ++routeId;
  stopSpeech();
  hideCaption();
  if (!keepSettings) closeSettings();
  cleanup();
  cleanup = () => {};
  document.querySelectorAll('.overlay:not(.settings-layer):not(.rest-layer)').forEach((o) => o.remove());
  const match = location.hash.match(/^#\/play\/([a-z]+)(?:\/(.*))?$/);
  const id = match && GAMES.has(match[1]) && !sleepingGames().includes(match[1]) ? match[1] : null;
  setScenery(id || '');
  if (!id) {
    cleanup = showVillage();
    return;
  }
  const screen = gameScreen(app, id);
  const mod = await import(`./games/${id}.js`);
  if (my !== routeId) return;
  cleanup = mod.mount(screen, { game: id, path: match[2] || '' }) || (() => {});
}

function showStart() {
  const play = el('button', {
    class: 'play-btn',
    html: icons.play,
    attrs: { type: 'button', 'aria-label': t('ui.play') },
  });
  const soi = mascot('curious', 'start-soi');
  // For the parents: a ring that fills while a new version downloads, and Install.
  const ring = el('div', {
    class: 'update-ring',
    html: '<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="20" cy="20" r="16" class="update-ring-back"/><circle cx="20" cy="20" r="16" class="update-ring-fill" pathLength="100"/></svg>',
  });
  const fill = ring.querySelector('.update-ring-fill');
  const install = el('button', {
    class: 'install-btn',
    html: icons.install,
    attrs: { type: 'button', hidden: '' },
  }, [el('span', { text: t('settings.installButton') })]);
  onTap(install, () => promptInstall());
  // Behind the button: the house of the child.
  const house = () => { const layout = layoutNow(), { size } = worldData().views.home[layout]; return sceneBox(size, [part(`home-${layout}`)]).scene; };
  const start = el('div', { class: 'screen start-screen world-screen' }, [
    house(),
    ring,
    install,
    soi,
    play,
    dedication('start-dedication'),
  ]);
  setScenery();
  app.replaceChildren(start);
  const stopLayout = onLayout(() => { if (start.isConnected) start.querySelector('.w-scene').replaceWith(house()); else stopLayout(); });
  const stopUpdate = onUpdate((u) => {
    if (!start.isConnected && started) return stopUpdate();
    const on = u.total > 0;
    ring.classList.toggle('is-on', on);
    if (on) fill.style.strokeDashoffset = String(100 - (100 * u.done) / u.total);
  });
  const stopInstall = onInstall((s) => {
    if (!start.isConnected && started) return stopInstall();
    install.hidden = !s.can;
  });
  // A new version is ready: Sỏi jumps, then the app reloads.
  onReady(() => {
    soi.classList.remove('bounce');
    void soi.offsetWidth;
    soi.classList.add('bounce');
    ring.classList.add('is-done');
  });
  const begin = () => {
    if (started) return;
    started = true;
    // iPad browsers speak and play sounds only after a tap.
    unlockSpeech();
    unlockSound();
    sfx.happy();
    startRestClock();
    stopLayout();
    route();
  };
  onTap(play, begin);
  play.addEventListener('click', begin);
}

async function boot() {
  const settings = getSettings();
  await Promise.all([loadLanguages(), loadImages(), loadWorldData()]);
  setLang(settings.lang);
  // The start screen shows first. Then the voice downloads for offline use.
  await Promise.all([initSpeech(), setSpeaker(settings.speaker, 5000)]);
  setSpeechOptions({ voice: settings.voice, rate: settings.rate, voices: settings.voices });
  onCaption(showCaption);
  onSettingsChange(({ lang, village }) => {
    if (lang) setLang(lang);
    if (lang || village) route(true);
  });
  // A small child holds the finger on a picture for a long time. The menu of the browser (save the picture, search) must not open.
  // The settings are for a parent, and their links keep the menu.
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest?.('.settings-layer')) e.preventDefault(); });
  window.addEventListener('hashchange', () => {
    if (started) route();
  });
  window.addEventListener('coine:reload', () => {
    if (started) route();
  });
  setupCrayons();
  showStart();
  loadFaces();
  // A game controller moves a finger on the screen (see js/core/gamepad.js).
  initGamepad();
  waitForVoices();
  // The service worker keeps the files for offline use.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) watchUpdates(() => started);
}

boot();
