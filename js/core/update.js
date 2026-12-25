// Updates of the app, for the parents. The service worker keeps the files on the tablet, so the
// app opens with the saved copy and gets a new version in the background.
// - The title screen shows a card with a bar while files download: the first time, so that the app works offline, and later for a
//   new version. When the new version is ready, the card tells it, Sỏi jumps, and the app reloads (see logic/update.js for when).
//   After the reload, the card tells that this is the new version.
// - The settings show the version and its date, and "Update now" when a new version waits. Then the gear has a red point.

import { newsOf, shouldReload } from '../logic/update.js';
import { seenVersion } from './state.js';

/** The time to read "a new version is here" before the app reloads. */
const READ_MS = 2200;
/** Good news stays for this time. */
const NEWS_MS = 7000;

export const updateState = {
  version: null, // the version that runs now
  built: null, // its date
  done: 0, // files of a new version on the tablet
  total: 0, // files in it; 0: no download now
  waiting: false, // a new version is ready, and waits for a break
  first: false, // this is the first download, not a new version
  news: null, // 'kept': the first download is complete. 'updated': the app is new since the last visit
};

const listeners = new Set();
function emit() {
  for (const fn of [...listeners]) fn(updateState);
}

/** Call fn now and at each change. Returns a function that stops the calls. */
export function onUpdate(fn) {
  listeners.add(fn);
  fn(updateState);
  return () => listeners.delete(fn);
}

let newsClock = 0;
function tellNews(news) {
  if (!news) return;
  updateState.news = news;
  emit();
  clearTimeout(newsClock);
  newsClock = setTimeout(() => { updateState.news = null; emit(); }, NEWS_MS);
}

let readyHandler = null;
/** The title screen sets this: it tells the news before the reload. */
export function onReady(fn) {
  readyHandler = fn;
}

export function applyUpdate() {
  location.reload();
}

/**
 * Look for a new version at the start and each time the app comes back on the screen.
 * isStarted: a function that tells if the child tapped Play.
 */
export function watchUpdates(isStarted) {
  const sw = navigator.serviceWorker;
  const askVersion = () => sw.controller && sw.controller.postMessage({ type: 'coine-version' });
  sw.addEventListener('message', (event) => {
    const m = event.data || {};
    if (m.type === 'coine-version') {
      updateState.version = m.version;
      updateState.built = m.built;
      emit();
      tellNews(newsOf(seenVersion(m.version), m.version));
    } else if (m.type === 'coine-progress' && m.version !== updateState.version) {
      updateState.done = m.done;
      updateState.total = m.total;
      emit();
    }
  });
  askVersion();

  // With no controller, this is the first install: the files are new already.
  let hadController = Boolean(sw.controller);
  updateState.first = !hadController;
  let ready = false;
  let hiddenSince = null;
  let reloading = false;
  const tryReload = (hiddenMs = 0) => {
    if (reloading || !shouldReload({ ready, started: isStarted(), hiddenMs })) return;
    reloading = true;
    if (readyHandler && !isStarted()) {
      readyHandler();
      setTimeout(applyUpdate, READ_MS);
    } else {
      applyUpdate();
    }
  };
  sw.addEventListener('controllerchange', () => {
    updateState.done = 0;
    updateState.total = 0;
    if (!hadController) {
      // The next download is a new version, also when the app stays open.
      hadController = true;
      updateState.first = false;
      askVersion();
      tellNews('kept');
      return;
    }
    ready = true;
    updateState.waiting = true;
    document.documentElement.dataset.update = 'waiting';
    emit();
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
