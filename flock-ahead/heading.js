// The heading of the car: which way it goes, in degrees. It grows on a turn to the left.
//
// No sensors and no screen here: main.js gives the turn from the gyroscope, the speed and
// the direction from the GPS, and reads the heading back. Thus the tests can check each rule.
//
// The gyroscope feels each turn of the tablet, also a turn in the hands of a child. A car
// cannot turn that fast: roads have wide curves, so that the car does not slide. Thus:
//
//   cap      The turn can be at most what a car can do at this speed: a push to the side
//            of A_LAT m/s² (about 0.25 g, a firm curve), and never more than MAX_TURN
//            degrees each second (a street corner). At 45 mph this is about 7°/s, at
//            65 mph about 5°/s. A car that stands does not turn.
//   GPS      Above COURSE_SPEED, the GPS gives the direction of the car, and a hand cannot
//            change it. Between two GPS fixes the gyroscope moves the heading; at each fix
//            the heading goes slowly (PULL seconds) to the direction of the GPS. So a twist
//            of the tablet goes away in a few seconds, and a real bend stays.
//   draw     The road on the screen bends by the turn, made smooth over DRAW seconds: real
//            curves come in slowly.

export const A_LAT = 2.5; // m/s²
export const MAX_TURN = 30; // degrees each second
export const COURSE_SPEED = 4.5; // m/s, about 10 mph: slower, the direction of the GPS is not good
export const COURSE_AGE = 3; // seconds: an older direction is not used
export const PULL = 2; // seconds
export const DRAW = 1.5; // seconds

const DEG = 180 / Math.PI;
export const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

// The largest turn, in degrees each second, of a car at the speed v (m/s).
export function maxTurn(v) {
  if (!(v >= 0.5)) return 0;
  return Math.min(MAX_TURN, (A_LAT / v) * DEG);
}

export function makeHeading() {
  const h = {
    value: 0, // degrees, the heading that the game uses
    rate: 0, // degrees each second, the change of the heading in the last step
    draw: 0, // degrees each second, smooth: for the bend of the road on the screen
    cap: 0, // the cap now
    gps: false, // true while the GPS steers the heading
    offset: null, // the GPS direction and the heading of the game have different zeros
    anchor: null, // the heading from the last GPS direction
    since: 0, // the turn of the gyroscope since that direction
    anchorAt: -Infinity, // seconds
  };

  // A new direction from the GPS. course: degrees, clockwise from north (as the GPS gives
  // it). t: seconds.
  h.course = (course, speed, t) => {
    if (!Number.isFinite(course) || !(speed >= COURSE_SPEED)) return;
    const fromGps = -course;
    if (h.offset == null) h.offset = wrap(h.value - fromGps);
    h.anchor = fromGps + h.offset;
    h.since = 0;
    h.anchorAt = t;
  };

  // gyro: the turn from the gyroscope, degrees each second. speed: m/s. t: seconds.
  h.step = (dt, gyro, speed, t) => {
    if (!(dt > 0)) return h;
    const before = h.value;
    h.cap = maxTurn(speed);
    const turn = Math.max(-h.cap, Math.min(h.cap, gyro || 0));
    h.value += turn * dt;
    h.since += turn * dt;
    h.gps = h.anchor != null && t - h.anchorAt <= COURSE_AGE && speed >= COURSE_SPEED;
    if (h.gps) {
      const error = wrap(h.anchor + h.since - h.value);
      h.value += error * (1 - Math.exp(-dt / PULL));
    }
    h.rate = (h.value - before) / dt;
    h.draw += (h.rate - h.draw) * (1 - Math.exp(-dt / DRAW));
    return h;
  };

  return h;
}
