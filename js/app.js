// Start the app: load the texts, show the Play button, and open the screens.

import { loadLanguages, setLang, t } from './core/i18n.js';
import { initSpeech, setSpeaker, setSpeechOptions, unlockSpeech, stopSpeech, onCaption, waitForVoices } from './core/speech.js';
import { unlockSound, sfx } from './core/sound.js';
import { el, gameScreen, showCaption, hideCaption, setBackScreen } from './core/ui.js';
import { loadFaces, mascot } from './core/mascot.js';
import { showTitle } from './core/title.js';
import { renderList } from './core/home.js';
import { renderMap } from './core/map.js';
import { renderPlace } from './core/places.js';
import { renderCalendar } from './core/calendar.js';
import { renderRoom } from './core/room.js';
import { loadWorldData } from './core/scene.js';
import { PLACES, isOpen } from './logic/world.js';
import { onSettingsChange, closeSettings } from './core/settings.js';
import { getSettings, getWorld, sleepingGames } from './core/state.js';
import { ALL_GAMES } from './core/game-icons.js';
import { loadImages } from './core/images.js';
import { startRestClock } from './core/rest.js';
import { watchUpdates } from './core/update.js';
import { initGamepad } from './core/gamepad.js';
import { setScenery } from './core/scenery.js';
import { setupCrayons } from './core/crayon.js';

/** After this time, a screen that still loads shows Sỏi. */
const SLOW_MS = 350;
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
  // With a slow network, Sỏi hops until the game is here.
  const waiting = el('div', { class: 'game-loading', attrs: { 'aria-hidden': 'true' } }, [mascot('happy'), el('i')]);
  const clock = setTimeout(() => screen.root.append(waiting), SLOW_MS);
  const mod = await import(`./games/${id}.js`).finally(() => { clearTimeout(clock); waiting.remove(); });
  if (my !== routeId) return;
  cleanup = mod.mount(screen, { game: id, path: match[2] || '' }) || (() => {});
}

function showStart() {
  const stop = showTitle(app, () => {
    if (started) return;
    started = true;
    // iPad browsers speak and play sounds only after a tap.
    unlockSpeech();
    unlockSound();
    sfx.happy();
    startRestClock();
    stop();
    route();
  });
  setScenery();
  // The first picture of index.html goes away, and the title screen is under it.
  document.getElementById('first')?.classList.add('is-over');
  setTimeout(() => document.getElementById('first')?.remove(), 700);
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
