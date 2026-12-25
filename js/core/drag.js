// Drag with Pointer Events. The HTML drag and drop API does not work well on touch screens.

import { DRAG_FROM, isFlick } from '../logic/lost.js';

/**
 * Let the user drag an element.
 * A short press without a move is a tap. A quick, small slip of the finger is a tap too: then onEnd gets cancelled = true first.
 * @param {HTMLElement} node
 * @param {{onTap?: Function, onStart?: Function, onMove?: Function, onEnd?: Function, enabled?: Function}} handlers
 *   onMove and onEnd get (x, y, event) in client coordinates. onEnd also gets cancelled.
 */
export function draggable(node, { onTap, onStart, onMove, onEnd, enabled = () => true }) {
  let drag = null;
  node.style.touchAction = 'none';
  // The D-pad of a game controller can go to this element (see js/core/gamepad.js).
  node.dataset.pad = '';
  node.addEventListener('pointerdown', (e) => {
    if (drag || !enabled() || e.button > 0) return;
    e.preventDefault();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, from: DRAG_FROM[e.pointerType] || DRAG_FROM.mouse, moved: false };
    node.setPointerCapture?.(e.pointerId);
  });
  node.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > drag.from) {
      drag.moved = true;
      node.classList.add('is-dragging');
      onStart?.(drag.x, drag.y, e);
    }
    if (drag.moved) onMove?.(e.clientX, e.clientY, e);
  });
  const finish = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    node.classList.remove('is-dragging');
    const flick = d.moved && !cancelled && Boolean(onTap) && isFlick(d, { x: e.clientX, y: e.clientY }, e.timeStamp - d.at);
    if (d.moved) onEnd?.(e.clientX, e.clientY, e, cancelled || flick);
    if (flick || (!d.moved && !cancelled)) onTap?.(e);
  };
  node.addEventListener('pointerup', (e) => finish(e, false));
  node.addEventListener('pointercancel', (e) => finish(e, true));
}

/** Find the element under a point, but not the dragged element. */
export function elementBelow(x, y, dragged) {
  const old = dragged.style.pointerEvents;
  dragged.style.pointerEvents = 'none';
  const hit = document.elementFromPoint(x, y);
  dragged.style.pointerEvents = old;
  return hit;
}
