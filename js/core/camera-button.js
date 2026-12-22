// The camera button that the browser draws: the <camera> element (Chrome 153 and later, on Android and
// on computers). A page cannot ask again after "never allow", but this button can: the browser knows
// that a person tapped it, and it asks again ("Allow this time"). It asks for the camera only, and not
// for the microphone. The browser chooses the words of the button, and it limits the styles: the height
// is not more than 3 times the font size, and nothing can cover the button, not even a shadow.
// The README has a link to the document about it.

import { CAMERA } from './body.js';

export const hasCameraButton = () => 'HTMLCameraElement' in globalThis;

/**
 * Make the button, or null when the browser does not have it.
 * @param {object} on
 * @param {(stream: MediaStream) => void} on.open the camera is open
 * @param {(error: DOMException|null) => void} on.fail the person closed the question, or the camera did not open
 * @param {() => void} on.press a press with a game controller. The browser accepts only a real tap on
 *   its button, thus the page must do something else.
 */
export function cameraButton({ open, fail, press }) {
  if (!hasCameraButton()) return null;
  const node = document.createElement('camera');
  node.className = 'camera-btn';
  node.dataset.pad = '';
  node.setConstraints?.(CAMERA);
  node.addEventListener('track', () => {
    if (node.track?.readyState === 'live') open(new MediaStream([node.track]));
  });
  node.addEventListener('click', (event) => {
    if (!event.isTrusted) press();
  });
  node.addEventListener('cancel', () => fail(null));
  node.addEventListener('error', () => fail(node.error || null));
  return node;
}
