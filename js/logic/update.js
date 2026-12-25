// Updates. The service worker keeps the files on the tablet, so the app opens with the old copy
// and gets a new version in the background. When the new version is ready, the app reloads at a
// good time: at once on the Play screen, or after a long break if a child plays.
// These functions do not use the DOM.

import { RESET_AFTER_MS } from './rest.js';

/**
 * Tell if the app can reload now to show the new version.
 * @param {{ready: boolean, started: boolean, hiddenMs: number}} input
 *   ready: a new version took control of the page (not the first install).
 *   started: the child tapped Play.
 *   hiddenMs: how long the app was off the screen before now (0 if it was on the screen).
 */
export function shouldReload({ ready, started, hiddenMs = 0 }) {
  if (!ready) return false;
  if (!started) return true;
  // After a long break the rest count starts again, so a reload loses nothing.
  return hiddenMs >= RESET_AFTER_MS;
}

/**
 * The news for the parents when the app starts: 'updated' when this version is not the version of the last visit.
 * @param {string|null} last the version of the last visit, or null at the first visit
 * @param {string} now
 */
export const newsOf = (last, now) => (last && now && last !== now ? 'updated' : null);
