// Updates of the app, for the parents. The service worker keeps the files on the tablet, so the
// app opens with the saved copy and gets a new version in the background.
// - The Play screen shows a small ring that fills while a new version downloads. When it is
//   ready, Sỏi jumps and the app reloads (see logic/update.js for when).
// - The settings show the version and its date, and "Update now" when a new version waits.

import { shouldReload } from '../logic/update.js';

export const updateState = {
  version: null, // the version that runs now
  built: null, // its date
  done: 0, // files of a new version on the tablet
  total: 0, // files in it; 0: no download now
  waiting: false, // a new version is ready, and waits for a break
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

let readyHandler = null;
/** The Play screen sets this: it shows a jump before the reload. */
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
    } else if (m.type === 'coine-progress' && m.version !== updateState.version) {
      updateState.done = m.done;
      updateState.total = m.total;
      emit();
    }
  });
  askVersion();

  // With no controller, this is the first install: the files are new already.
  const hadController = Boolean(sw.controller);
  let ready = false;
  let hiddenSince = null;
  let reloading = false;
  const tryReload = (hiddenMs = 0) => {
    if (reloading || !shouldReload({ ready, started: isStarted(), hiddenMs })) return;
    reloading = true;
    if (readyHandler && !isStarted()) {
      readyHandler();
      setTimeout(applyUpdate, 900);
    } else {
      applyUpdate();
    }
  };
  sw.addEventListener('controllerchange', () => {
    updateState.done = 0;
    updateState.total = 0;
    if (!hadController) {
      askVersion();
      emit();
      return;
    }
    ready = true;
    updateState.waiting = true;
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
