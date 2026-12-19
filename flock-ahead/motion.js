// The motion of the car, from the sensors of the tablet.
//
// The tablet can be in any position: flat on a lap, up on a headrest, turned on its
// side. Thus the code first finds "up" in the frame of the tablet, and then it measures
// only the turn around "up" (the turn of the car) and the push along "up" (a bump).
//
//   yaw   The turn of the car, in degrees each second. Positive is a turn to the left.
//   bump  A short push up or down: a bump in the road.
//   push  The push along the road or to the side (m/s², smooth): a car that starts to move
//         pushes the tablet before the GPS knows it.
//
// The sensors (the frame of the device: x to the right of the screen, y to the top of
// the screen, z out of the screen):
//
//   deviceorientation  beta and gamma give "up" with no doubt about the sign.
//   devicemotion       rotationRate (a gyroscope) gives the turn. A tablet with no
//                      gyroscope (for example a Fire HD 10) gives only the acceleration:
//                      then the turn comes from the push to the side in a curve.

export const SPEED = 20; // m/s, about 45 mph: the speed of the car in the game.

const DEG = 180 / Math.PI;

// "Up" in the frame of the device, from the angles of deviceorientation.
export function upFromOrientation(beta, gamma) {
  const b = beta / DEG;
  const g = gamma / DEG;
  return [-Math.sin(g) * Math.cos(b), Math.sin(b), Math.cos(g) * Math.cos(b)];
}

// The turn around "up", in degrees each second.
//
// rotationRate: alpha is the turn around x, beta around y, gamma around z (the W3C spec,
// and Chrome, Firefox and Safari all do this). These are not the axes of the angles of
// deviceorientation, where alpha is around z. A turn is positive when it goes against
// the clock, seen from the end of the axis: so a car that turns to the left gives a
// positive turn around "up".
export function yawFromRotation(rate, up) {
  return rate.alpha * up[0] + rate.beta * up[1] + rate.gamma * up[2];
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// speed: the speed of the car now, in m/s (from the GPS, or SPEED with no GPS).
export function makeMotion({ onBump = () => {}, speed = () => SPEED } = {}) {
  const m = {
    yaw: 0, // filtered, degrees each second
    source: null, // "gyro", "accel" or null
    up: [0, 1, 0],
    gravity: null,
    sign: 1, // some browsers give the acceleration with gravity with the other sign
    hasOrientation: false,
    raw: 0,
    lateral: 0,
    push: 0,
    lastBump: -1e9,
    last: null,
  };

  m.orientation = (beta, gamma) => {
    if (beta == null || gamma == null) return;
    m.up = upFromOrientation(beta, gamma);
    m.hasOrientation = true;
  };

  // One devicemotion event. now: milliseconds.
  m.motion = (aig, rate, acc, now) => {
    const dt = m.last == null ? 1 / 60 : Math.min(0.2, Math.max(0.001, (now - m.last) / 1000));
    m.last = now;
    const haveG = aig && aig.x != null;
    if (haveG) {
      const a = [aig.x, aig.y, aig.z];
      if (!m.gravity) m.gravity = a;
      // How fast the estimate of gravity follows the sensor. With no gyroscope, a long
      // curve pushes the tablet to the side for many seconds, and a fast estimate would
      // take that push for gravity: then it follows slowly. But a tilt of the tablet in
      // the hands changes the way of the pull and not its size: then it follows fast.
      const size = Math.hypot(a[0], a[1], a[2]);
      const cos = dot(norm(a), norm(m.gravity));
      const tilted = Math.abs(size - 9.81) < 0.35 && cos < Math.cos(12 / DEG);
      const slow = rate && rate.alpha != null ? 0.8 : 10;
      const k = 1 - Math.exp(-dt / (tilted ? 0.4 : slow));
      m.gravity = m.gravity.map((v, i) => v + (a[i] - v) * k);
      if (m.hasOrientation) {
        // Check the sign of the gravity once it is steady, against the angles.
        const s = Math.sign(dot(norm(m.gravity), m.up));
        if (s !== 0) m.sign += (s - m.sign) * Math.min(1, dt * 0.5);
      } else {
        m.up = norm(m.gravity.map((v) => v * (m.sign >= 0 ? 1 : -1)));
      }
    }
    const sign = m.sign >= 0 ? 1 : -1;
    let raw = 0;
    if (rate && rate.alpha != null) {
      m.source = "gyro";
      raw = yawFromRotation(rate, m.up);
    } else if (haveG) {
      m.source = "accel";
      const lin = [aig.x - m.gravity[0], aig.y - m.gravity[1], aig.z - m.gravity[2]].map((v) => v * sign);
      const right = norm([1 - m.up[0] * m.up[0], -m.up[0] * m.up[1], -m.up[0] * m.up[2]]);
      const k = 1 - Math.exp(-dt / 0.6);
      m.lateral += (dot(lin, right) - m.lateral) * k;
      // In a curve to the left, the car (and the tablet) is pushed to the left. The turn
      // is the push over the speed. A slow or standing car gives no turn this way: a hand
      // on the tablet would give a big one.
      const v = speed();
      raw = v < 4 ? 0 : (-m.lateral / v) * DEG;
    }
    m.raw = raw;
    m.yaw += (raw - m.yaw) * (1 - Math.exp(-dt / 0.35));

    // The push in the plane of the road: the push with no gravity in it, less its part along "up".
    let lin = null;
    if (acc && acc.x != null) lin = [acc.x, acc.y, acc.z];
    else if (haveG) lin = [aig.x - m.gravity[0], aig.y - m.gravity[1], aig.z - m.gravity[2]].map((v) => v * sign);
    if (lin) {
      const along = dot(lin, m.up);
      const flat = Math.hypot(lin[0] - along * m.up[0], lin[1] - along * m.up[1], lin[2] - along * m.up[2]);
      m.push += (flat - m.push) * (1 - Math.exp(-dt / 0.15));
    }

    // A bump: a push along "up", with no gravity in it.
    let vertical = null;
    if (acc && acc.x != null) vertical = dot([acc.x, acc.y, acc.z], m.up);
    else if (haveG) vertical = dot([aig.x - m.gravity[0], aig.y - m.gravity[1], aig.z - m.gravity[2]], m.up) * sign;
    if (vertical != null && Math.abs(vertical) > 2.8 && now - m.lastBump > 350) {
      m.lastBump = now;
      onBump(Math.min(1, 0.3 + (Math.abs(vertical) - 2.8) / 4));
    }
  };

  // The turn with a small dead zone, so that the noise of the road is no turn.
  m.turn = () => (Math.abs(m.yaw) < 1.2 ? 0 : m.yaw - Math.sign(m.yaw) * 1.2);
  return m;
}
