// The green-light launch, for a bigger child. At a red light the child holds a finger on the
// screen: the flock crouches, ready. The child watches the real light through the
// windshield and lets go when it turns green. A driver starts a second or two after green,
// so a release in the EARLY seconds before the car starts is a perfect start: the flock
// bursts forward and one more bird joins. A release long before that is "not yet": the
// flock sits back, and the child can hold again. A finger still down when the car starts is
// a late start: the flock takes off as always.
//
// No sensors and no screen here: main.js gives the times. Thus the tests can check each rule.

export const HOLD = 0.4; // seconds of a still finger to get ready
export const EARLY = 2.5; // seconds: the longest wait from the release to the start of the car

export function makeLaunch() {
  const l = { state: "idle", releasedAt: 0 }; // "idle", "holding", "set"

  // The finger has been still for HOLD seconds, at a red light.
  l.hold = () => {
    l.state = "holding";
  };
  // The finger lets go. t: seconds.
  l.release = (t) => {
    if (l.state !== "holding") return;
    l.state = "set";
    l.releasedAt = t;
  };
  // Time goes on: a release too long ago, with no start, is too early. Returns "early" once.
  l.tick = (t) => {
    if (l.state === "set" && t - l.releasedAt > EARLY) {
      l.state = "idle";
      return "early";
    }
    return null;
  };
  // The car starts. Returns "perfect", "late" or "plain" (no hold).
  l.start = (t) => {
    const was = l.state;
    l.state = "idle";
    if (was === "set" && t - l.releasedAt <= EARLY) return "perfect";
    if (was === "holding") return "late";
    return "plain";
  };
  l.reset = () => {
    l.state = "idle";
  };
  return l;
}
