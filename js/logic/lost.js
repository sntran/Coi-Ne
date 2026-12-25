// Rules for a touch that no part of a game takes. A child touches what looks nice, and does not know which pictures the game
// listens to. So each touch gets an answer, and after some lost touches the app shows and says again how to play.

/** A finger of a child slides a little. A tap can move so many pixels, or more when it stays on the same thing. */
export const SLIP = 30;
/** After so many lost touches in a row, the things that take a touch move, and then Sỏi says the instruction again. */
export const CALL_AT = 2, SAY_AT = 3;
/** After this time with no lost touch, the count starts again. */
export const FORGET_MS = 9000;
/** A drag starts after this many pixels: a finger is less exact than a mouse. */
export const DRAG_FROM = { touch: 16, pen: 12, mouse: 10 };
/** A drag that is this short, in pixels and in time, was a tap. */
export const FLICK = { far: 32, ms: 300 };

const inside = (p, box, more = 0) => p.x >= box.left - more && p.x <= box.right + more && p.y >= box.top - more && p.y <= box.bottom + more;

/** Is this press a tap? `box` is the thing under the finger ({ left, top, right, bottom }). */
export function isTap(from, to, box) {
  return Math.hypot(to.x - from.x, to.y - from.y) <= SLIP || Boolean(box && inside(to, box));
}

/** Was this drag only a tap of a finger that is not steady? */
export const isFlick = (from, to, ms) => ms <= FLICK.ms && Math.hypot(to.x - from.x, to.y - from.y) <= FLICK.far;

export const newCount = () => ({ n: 0, at: 0 });

/** One more lost touch at the time `now`: the new count, and what the app does. */
export function lose(count, now) {
  const n = now - count.at > FORGET_MS ? 1 : count.n + 1;
  // After the instruction, the count goes back, so that Sỏi does not say it at each touch.
  return { count: { n: n >= SAY_AT ? 0 : n, at: now }, call: n >= CALL_AT, say: n >= SAY_AT };
}

/**
 * The picture that the child means: the smallest one under the finger. A picture that fills more than half of the view is the
 * background.
 * @param {{left: number, top: number, right: number, bottom: number}[]} boxes
 * @returns {number} the index, or -1
 */
export function pictureAt(boxes, p, view) {
  let best = -1, least = view.W * view.H * 0.5;
  boxes.forEach((b, i) => {
    const area = (b.right - b.left) * (b.bottom - b.top);
    if (area > 0 && area < least && inside(p, b)) { best = i; least = area; }
  });
  return best;
}

/**
 * The place of the text on a device with no voice: at the bottom, or under the bar at the top when the text would cover more of
 * the things that the child can touch.
 * @param {object} low the box at the bottom
 * @param {object} high the box at the top
 * @param {object[]} things the boxes of the things that take a touch
 */
export function isTextHigh(low, high, things) {
  const covers = (box) => things.reduce((sum, b) => {
    const w = Math.min(b.right, box.right) - Math.max(b.left, box.left), h = Math.min(b.bottom, box.bottom) - Math.max(b.top, box.top);
    // A thing that is almost as large as the screen, such as a board to draw on, has free places at each side.
    return w > 0 && h > 0 && b.bottom - b.top < 3 * (box.bottom - box.top) ? sum + (w * h) / ((b.right - b.left) * (b.bottom - b.top)) : sum;
  }, 0);
  return covers(low) > 0.2 && covers(high) < covers(low);
}
