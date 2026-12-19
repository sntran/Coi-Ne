// Waves of a hand in the air, from the place of the hand in the camera picture.
//
// No camera here: hands.js gives the place of the hand some times each second, and this
// file decides what the hand did. Thus the tests can check each rule.
//
// The place is in the frame of the child: x from 0 (the child's left) to 1 (the child's
// right), y from 0 (top) to 1 (bottom). The camera picture is a mirror, so hands.js turns
// it round first.
//
//   left, right  One big, quick sweep of the hand to the side. The same as a swipe.
//   straight     One big, quick sweep up.
//   hello        A wave from side to side, as to say hello: three short moves or more,
//                back and forth.
//
// A wave from side to side starts with a move to one side. Thus a sweep counts only when
// the hand then stops, goes out of the picture, or comes back slowly. After a quick move
// back, the sweep waits: a third move makes a hello, and a stop keeps the first sweep (a
// child flicks the hand to the side and back).

export const SWEEP = 0.25; // of the width of the picture
export const SWEEP_SPEED = 0.35; // widths each second
export const TURN_BACK = 0.06; // a move back of this size starts a new stroke
export const HELLO_MOVES = 3;
export const HELLO_TIME = 1.6; // seconds
export const WAIT = 0.35; // seconds: the wait for a quick move back after a sweep
export const REST = 0.9; // seconds: no new wave after a wave

export function makeWaves(onWave) {
  const w = {
    stroke: null, // { t0, x0, y0, t1, x1, y1, dir }
    strokes: [], // the ends of recent strokes: { t, size }
    pending: null, // a sweep that waits: { kind, at, size }
    flick: null, // a sweep with a quick move back: { kind, until }
    quiet: -Infinity, // no new wave before this time
    still: 0, // seconds that the hand has not moved
    last: null, // the last place: { t, x, y }
    rise: [], // places of the last moments, for a sweep up
  };

  function emit(kind, t) {
    if (t < w.quiet) return;
    w.quiet = t + (kind === "hello" ? HELLO_TIME : REST);
    w.pending = null;
    w.flick = null;
    w.strokes = [];
    w.rise = [];
    onWave(kind);
  }

  // The end of a stroke: a sweep, or a small move of a hello.
  function endStroke(s, t, why) {
    const dx = s.x1 - s.x0;
    const dy = s.y1 - s.y0;
    const time = Math.max(0.05, s.t1 - s.t0);
    const size = Math.abs(dx);
    if (size >= TURN_BACK) {
      w.strokes.push({ t: s.t1, size });
      w.strokes = w.strokes.filter((k) => t - k.t <= HELLO_TIME);
      if (w.strokes.length >= HELLO_MOVES) {
        emit("hello", t);
        return;
      }
    }
    // The move back of a flick: the first sweep counts, not this one.
    if (w.flick && why !== "turn" && t <= w.flick.until) {
      emit(w.flick.kind, t);
      return;
    }
    if (size >= SWEEP && size / time >= SWEEP_SPEED && size >= 1.5 * Math.abs(dy)) {
      const kind = dx < 0 ? "left" : "right";
      if (why === "turn") w.pending = { kind, at: t + WAIT, size };
      else emit(kind, t);
    }
  }

  // A place of the hand at the time t (seconds), or null: no hand in the picture.
  w.see = (hand, t) => {
    const dt = w.last ? t - w.last.t : 0;
    if (!hand) {
      w.still = 0;
      if (w.stroke) endStroke(w.stroke, t, "lost");
      if (w.pending) emit(w.pending.kind, t);
      w.stroke = null;
      w.last = null;
      w.rise = [];
      return;
    }
    const { x, y } = hand;

    // A sweep up: in the last half second, the hand went up by SWEEP, and not much to the side.
    w.rise.push({ t, x, y });
    w.rise = w.rise.filter((p) => t - p.t <= 0.6);
    const low = w.rise.reduce((a, p) => (p.y > a.y ? p : a), w.rise[0]);
    if (low.y - y >= SWEEP && Math.abs(x - low.x) < 0.5 * (low.y - y)) emit("straight", t);

    if (w.last) {
      const move = Math.hypot(x - w.last.x, y - w.last.y);
      // Still: less than a small shake, or slower than 0.08 widths each second.
      w.still = move < Math.max(0.02, 0.08 * dt) ? w.still + dt : 0;
    }
    w.last = { t, x, y };

    // A quick move back after a sweep: the sweep was the start of a hello.
    if (w.pending) {
      const s = w.stroke;
      const back = s ? Math.abs(s.x1 - s.x0) : 0;
      if (back >= 0.6 * w.pending.size) {
        w.flick = { kind: w.pending.kind, until: t + 1.2 };
        w.pending = null;
      }
      else if (t >= w.pending.at) emit(w.pending.kind, t);
    }

    if (!w.stroke) {
      w.stroke = { t0: t, x0: x, y0: y, t1: t, x1: x, y1: y, dir: 0 };
      return;
    }
    const s = w.stroke;
    const dir = Math.sign(x - s.x1);
    if (s.dir === 0) {
      if (Math.abs(x - s.x0) > 0.02) s.dir = Math.sign(x - s.x0);
      s.x1 = x;
      s.y1 = y;
      s.t1 = t;
      if (s.dir === 0) {
        s.x0 = x;
        s.y0 = y;
        s.t0 = t;
      }
      return;
    }
    if (dir === s.dir || dir === 0) {
      // Further the same way: the stroke grows.
      if ((x - s.x1) * s.dir > 0.005) {
        s.x1 = x;
        s.y1 = y;
        s.t1 = t;
      }
    } else if (Math.abs(x - s.x1) >= TURN_BACK) {
      // Back the other way: the stroke ends, and a new one starts at the turn.
      endStroke(s, t, "turn");
      w.stroke = { t0: s.t1, x0: s.x1, y0: s.y1, t1: t, x1: x, y1: y, dir: -s.dir };
      return;
    }
    // The hand stops after a stroke: the stroke ends.
    if (w.still >= 0.2 && Math.abs(s.x1 - s.x0) >= TURN_BACK) {
      endStroke(s, t, "still");
      if (w.pending) emit(w.pending.kind, t);
      w.stroke = { t0: t, x0: x, y0: y, t1: t, x1: x, y1: y, dir: 0 };
    }
  };

  // Time goes on with no new picture (the camera is slow, or off).
  w.tick = (t) => {
    if (w.pending && t >= w.pending.at) emit(w.pending.kind, t);
  };

  return w;
}
