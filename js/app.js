// Start the app: load the texts, show the Play button, and open the screens.

import { loadLanguages, setLang, t } from './core/i18n.js';
import { initSpeech, setSpeechOptions, unlockSpeech, speak, stopSpeech, onCaption, waitForVoices } from './core/speech.js';
import { unlockSound, sfx } from './core/sound.js';
import { el, onTap, gameScreen, showCaption, dedication } from './core/ui.js';
import { icons } from './core/icons.js';
import { mascot } from './core/mascot.js';
import { renderHome } from './core/home.js';
import { onSettingsChange, closeSettings } from './core/settings.js';
import { getSettings } from './core/state.js';
import { ALL_GAMES } from './core/game-icons.js';
import { loadImages } from './core/images.js';
import { startRestClock } from './core/rest.js';
import { shouldReload } from './logic/update.js';

const GAMES = new Set([...ALL_GAMES, 'stickers']);
const app = document.getElementById('app');
let cleanup = () => {};
let started = false;
let routeId = 0;

async function route(keepSettings = false) {
  const my = ++routeId;
  stopSpeech();
  if (!keepSettings) closeSettings();
  cleanup();
  cleanup = () => {};
  document.querySelectorAll('.overlay:not(.settings-layer):not(.rest-layer)').forEach((o) => o.remove());
  const match = location.hash.match(/^#\/play\/([a-z]+)(?:\/(.*))?$/);
  const id = match && GAMES.has(match[1]) ? match[1] : null;
  if (!id) {
    cleanup = renderHome(app) || (() => {});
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
  const start = el('div', { class: 'screen start-screen' }, [
    mascot('curious', 'start-soi'),
    play,
    dedication('start-dedication'),
  ]);
  app.replaceChildren(start);
  const begin = () => {
    if (started) return;
    started = true;
    // iPad browsers speak and play sounds only after a tap.
    unlockSpeech();
    unlockSound();
    sfx.happy();
    startRestClock();
    const atHome = !location.hash.startsWith('#/play/');
    route().then(() => {
      if (atHome) speak('soi.look');
    });
  };
  onTap(play, begin);
  play.addEventListener('click', begin);
}

async function boot() {
  const settings = getSettings();
  await Promise.all([loadLanguages(), loadImages()]);
  setLang(settings.lang);
  await initSpeech();
  setSpeechOptions({ voice: settings.voice, rate: settings.rate, voices: settings.voices });
  onCaption(showCaption);
  onSettingsChange(({ lang }) => {
    if (lang) {
      setLang(lang);
      route(true);
    }
  });
  window.addEventListener('hashchange', () => {
    if (started) route();
  });
  window.addEventListener('coine:reload', () => {
    if (started) route();
  });
  showStart();
  waitForVoices();
  // The service worker keeps the files for offline use.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) watchUpdates();
}

// Updates: look for a new version at the start and each time the app comes back on the screen.
// When the new version takes control, reload at a good time (see logic/update.js).
function watchUpdates() {
  const sw = navigator.serviceWorker;
  // With no controller, this is the first install: the files are new already.
  let ready = false;
  const hadController = Boolean(sw.controller);
  let hiddenSince = null;
  let reloading = false;
  const tryReload = (hiddenMs = 0) => {
    if (reloading || !shouldReload({ ready, started, hiddenMs })) return;
    reloading = true;
    location.reload();
  };
  sw.addEventListener('controllerchange', () => {
    if (!hadController) return;
    ready = true;
    tryReload();
  });
  sw.register('sw.js').then((reg) => {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        hiddenSince = Date.now();
        return;
      }
      const hiddenMs = hiddenSince == null ? 0 : Date.now() - hiddenSince;
      hiddenSince = null;
      tryReload(hiddenMs);
      reg.update().catch(() => {});
    });
  }).catch(() => {});
}

boot();
