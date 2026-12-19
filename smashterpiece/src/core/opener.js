// The app that opened the game. Another app on the same site (for example
// Coi Nè) can open the game with ?home=<address>&lang=<code>. Then the
// start screen shows a Home button that goes back to that app, and the
// game starts in the language of that app.
// This module does not use three.js or the DOM.

/**
 * Give the address for the Home button, or null when there is no Home button.
 * The address must be on the same site, and out of the folder of the game.
 * @param {string} search The query of the page, for example "?home=..%2F".
 * @param {string} pageUrl The full address of the page.
 */
export function homeLink(search, pageUrl) {
  const raw = new URLSearchParams(search).get('home');
  if (!raw) return null;
  try {
    const url = new URL(raw, pageUrl);
    const own = new URL('./', pageUrl);
    if (url.origin !== own.origin || url.href.startsWith(own.href)) return null;
    return url.href;
  } catch {
    return null;
  }
}

/**
 * Give the language that the app asks for (?lang=), or null.
 * The game uses it only when the player did not choose a language.
 */
export function openerLanguage(search) {
  const code = new URLSearchParams(search).get('lang');
  return code ? code.toLowerCase() : null;
}
