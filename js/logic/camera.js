// Why the camera does not open, and which help a parent needs. These functions do not use the DOM.
//
// The browser keeps one answer about the camera for the full address of the site. All the apps at the
// same address (for example Coi Nè and Flock Ahead) use the same answer. When the answer is "block",
// the browser does not ask again, and a web page cannot make it ask: only a parent can change it.

// A person needs more time than this to answer a question. When the browser says "no" faster, there
// was no question on the screen.
export const NO_QUESTION_MS = 400;

/**
 * The reason why the camera did not open.
 * @param {object} e
 * @param {boolean} [e.supported] false when the browser cannot use a camera on this page
 * @param {string} [e.name] the name of the error of getUserMedia
 * @param {string} [e.permission] 'granted', 'denied', 'prompt', or 'unknown', after the error
 * @param {number} [e.took] the time from the call to the error (ms)
 * @returns {'unsupported'|'blocked'|'denied'|'busy'|'none'}
 *   'blocked': the browser or the device blocks the camera, and it does not ask.
 *   'denied': a person said no, or closed the question. The browser can ask again.
 */
export function cameraReason({ supported = true, name = '', permission = 'unknown', took = Infinity }) {
  if (!supported || name === 'NotSupportedError' || name === 'TypeError') return 'unsupported';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return permission === 'denied' || took < NO_QUESTION_MS ? 'blocked' : 'denied';
  }
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy';
  return 'none';
}

/**
 * The keys of the steps that show a parent how to allow the camera on this device.
 * @param {string} userAgent
 * @param {boolean} installed the app runs from the home screen: it has no menu of the browser, but its
 *   icon on Android has "Site settings"
 */
export function cameraSteps(userAgent = '', installed = false) {
  const android = /android/i.test(userAgent);
  if (android && installed) return ['camera.steps.app.1', 'camera.steps.app.2', 'camera.steps.app.3'];
  return android
    ? ['camera.steps.android.1', 'camera.steps.android.2', 'camera.steps.android.3']
    : ['camera.steps.other.1', 'camera.steps.other.2'];
}
