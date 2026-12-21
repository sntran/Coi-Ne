// Rules for the game controller (gamepad). These functions do not use the DOM.
//
// The controller moves a large finger on the screen. The finger does what a real finger does:
// it taps, holds, and drags. So each game works with a controller, with no change in the game.
// - The D-pad (or the arrow buttons) jumps the finger to the next control in that direction.
// - The left or the right stick moves the finger freely, for a drag or a place on a picture.
// - A (or X, or a trigger) is the finger: press to touch, hold to hold or to drag, let go to lift.
// - B (or Back) goes back: "No" in a question, the close button, or the Home button.
// - Y (or Start) says the instruction again (the speaker button).
// The buttons use the "standard" layout of the Gamepad API (the place of the button, not its letter).

export const TAP_BUTTONS = [0, 2, 6, 7];
export const BACK_BUTTONS = [1, 8];
export const SAY_BUTTONS = [3, 9];
export const DIRECTIONS = { 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

// A stick that moves less than this is at rest. Old sticks do not come back to 0 exactly.
export const DEAD_ZONE = 0.22;
// A held D-pad button moves again after this time, and then again after each REPEAT_EVERY.
export const REPEAT_AFTER = 380;
export const REPEAT_EVERY = 150;

/** True when one of the buttons is down. `buttons` is a list of booleans. */
export function anyDown(buttons, list) {
  return list.some((i) => Boolean(buttons[i]));
}

/**
 * The move of the finger for one stick in one frame.
 * @param {number} ax the stick from -1 (left) to 1 (right)
 * @param {number} ay the stick from -1 (up) to 1 (down)
 * @param {number} ms the time of the frame
 * @param {number} speed the speed at full tilt, in pixels per second
 * A small tilt moves slowly, for a careful move. A full tilt moves fast.
 */
export function stickMove(ax, ay, ms, speed) {
  const m = Math.hypot(ax, ay);
  if (!(m > DEAD_ZONE)) return { dx: 0, dy: 0 };
  const power = Math.min(1, (m - DEAD_ZONE) / (1 - DEAD_ZONE)) ** 1.6;
  const step = (speed * power * ms) / 1000;
  return { dx: (ax / m) * step, dy: (ay / m) * step };
}

/** The stick with the larger tilt, so that a child can use either stick. */
export function strongerStick(axes) {
  const left = [axes[0] || 0, axes[1] || 0];
  const right = [axes[2] || 0, axes[3] || 0];
  return Math.hypot(...right) > Math.hypot(...left) ? right : left;
}

/**
 * True when a held D-pad button must move the finger now.
 * @param {number} since the time when the button went down
 * @param {number} last the time of the last move, or -1 if none
 */
export function repeatDue(now, since, last) {
  if (last < 0) return true;
  if (now - since < REPEAT_AFTER) return false;
  return now - last >= REPEAT_EVERY;
}

/**
 * The next control in a direction, as in the spatial navigation of a TV.
 * @param {{x: number, y: number}} from the place of the finger
 * @param {'up'|'down'|'left'|'right'} dir
 * @param {{x: number, y: number, w: number, h: number, on?: number, ax?: number, ay?: number}[]} rects
 *   the boxes of the controls. `ax, ay` is the point that the finger goes to (the middle, if not given).
 *   `on` is the index of the control that a small control is on (for example, the EN button on a picture).
 * @param {number} [current] the index of the control under the finger, or -1
 * @returns {number} the index of the control, or -1 when there is none in that direction
 */
export function pickTarget(from, dir, rects, current = -1) {
  const horizontal = dir === 'left' || dir === 'right';
  const sign = dir === 'right' || dir === 'down' ? 1 : -1;
  // The best control in the cone of the direction (45 degrees to each side), and the best of all.
  // A control out of the cone is a choice only when the cone has no control.
  let best = -1;
  let bestScore = Infinity;
  let any = -1;
  let anyScore = Infinity;
  rects.forEach((r, i) => {
    if (i === current) return;
    const cx = r.ax ?? r.x + r.w / 2;
    const cy = r.ay ?? r.y + r.h / 2;
    // The distance in the direction, from the finger to the point of the control.
    const main = (horizontal ? cx - from.x : cy - from.y) * sign;
    if (main <= 4) return;
    // A small control on the control under the finger: up or down goes to it first.
    // Left and right go past it, to the next control in the row.
    if (current >= 0 && r.on === current) {
      if (horizontal) return;
      if (main - 1e6 < bestScore) {
        bestScore = main - 1e6;
        best = i;
      }
      return;
    }
    // The distance at the side: 0 when the control is in line with the finger.
    const lo = horizontal ? r.y : r.x;
    const hi = horizontal ? r.y + r.h : r.x + r.w;
    const at = horizontal ? from.y : from.x;
    const side = at < lo ? lo - at : at > hi ? at - hi : 0;
    const off = Math.abs((horizontal ? cy : cx) - at);
    // A control that is not in line costs more than one that is far, but in line.
    const score = main + side * 2.5 + off * 0.15;
    if (side === 0 || off <= main) {
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    } else if (score < anyScore) {
      anyScore = score;
      any = i;
    }
  });
  return best >= 0 ? best : any;
}

/** The control nearest to a point: the first place of the finger. */
export function nearestTarget(from, rects) {
  let best = -1;
  let bestD = Infinity;
  rects.forEach((r, i) => {
    const d = Math.hypot(r.x + r.w / 2 - from.x, r.y + r.h / 2 - from.y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}
