// The rules of a guess. No sensors and no screen here: only numbers, so that the
// tests can check each rule.
//
// The player swipes the way the road will bend: left, right, or up (straight on).
// Then the real turn of the car decides:
//
//   left      Correct when the car turns more than 18° to the left. Missed when it
//             turns more than 18° to the right. After 30 s with neither, the guess ends.
//   right     The same, the other way.
//   straight  Missed when the car turns more than 12° either way. Correct after 10 s
//             with no such turn.
//
// A new swipe replaces the guess that waits. The heading grows on a turn to the left.
//
// The times are times of the drive: main.js stops the clock while the car stands, so
// that a long red light does not end a guess.

export const TURN = 18; // degrees
export const WOBBLE = 12; // degrees
export const STRAIGHT_TIME = 10; // seconds
export const WAIT = 30; // seconds

export function makeGuess(kind, heading, time) {
  return { kind, heading, time };
}

// The result of a guess now: "correct", "missed", "ended" or null (it still waits).
export function judge(guess, heading, time) {
  if (!guess) return null;
  const turn = heading - guess.heading;
  const age = time - guess.time;
  if (guess.kind === "straight") {
    if (Math.abs(turn) > WOBBLE) return "missed";
    if (age >= STRAIGHT_TIME) return "correct";
    return null;
  }
  const sign = guess.kind === "left" ? 1 : -1;
  if (turn * sign > TURN) return "correct";
  if (turn * sign < -TURN) return "missed";
  if (age >= WAIT) return "ended";
  return null;
}

// A swipe from the move of a finger. dx, dy: pixels (dy grows down). ms: the time.
// A down swipe is no guess: a small child drags down by accident.
export function swipeOf(dx, dy, ms) {
  if (ms > 1500 || Math.hypot(dx, dy) < 50) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "straight" : null;
}
