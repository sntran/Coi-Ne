// A drive with no car: a road of straights and bends, for a computer or for a tablet
// that does not give its sensors. Then the game still plays, and the road on the screen
// shows each bend before the car gets to it.
//
// The road is a list of knots (distance, curvature). Between two knots the curvature
// changes in a straight line, so each bend starts and ends softly. Curvature is in
// 1/metres: positive bends to the left.

export function makeScript(random = Math.random) {
  const knots = [[0, 0]];
  let end = 0;
  const between = (a, b) => a + (b - a) * random();

  function grow(to) {
    while (end < to) {
      const straight = between(120, 420);
      const sign = random() < 0.5 ? -1 : 1;
      const angle = (between(25, 85) * Math.PI) / 180;
      const radius = between(90, 260);
      const k = sign / radius;
      const ramp = 25;
      const hold = Math.max(10, angle * radius - ramp);
      end += straight;
      knots.push([end, 0]);
      end += ramp;
      knots.push([end, k]);
      end += hold;
      knots.push([end, k]);
      end += ramp;
      knots.push([end, 0]);
    }
  }

  // The curvature of the road at a distance s along it.
  let at = 0;
  function curvature(s) {
    grow(s + 1);
    if (at >= knots.length - 1 || knots[at][0] > s) at = 0;
    while (at < knots.length - 2 && knots[at + 1][0] <= s) at++;
    const [s0, k0] = knots[at];
    const [s1, k1] = knots[at + 1];
    return s1 > s0 ? k0 + ((k1 - k0) * (s - s0)) / (s1 - s0) : k1;
  }

  // Bumps at random places: a few each kilometre.
  let nextBump = between(150, 500);
  function bumpBetween(a, b) {
    if (b < nextBump || a >= b) return 0;
    nextBump = b + between(120, 500);
    return between(0.3, 1);
  }

  // Drop the knots far behind, so that a long drive does not grow the list without end.
  function forget(s) {
    while (knots.length > 4 && knots[1][0] < s - 1000) knots.shift();
    at = 0;
  }

  return { curvature, bumpBetween, forget, knots };
}

// The speed of the pretend car on that road: it slows down before a sharp bend, and it
// stops at a red light now and then (every 0.6 to 1.4 km, for 6 to 14 seconds), so that a
// test at home shows the birds that land and the guess that waits.
export const CRUISE = 20; // m/s, about 45 mph
const BRAKE = 2.5; // m/s², slowing down
const SPEED_UP = 2; // m/s², after a stop
const SIDE = 2.6; // m/s²: the most push to the side in a bend
export const REACT = 1.2; // seconds from green to the start of the car

export function makeSimSpeed(script, random = Math.random) {
  const between = (a, b) => a + (b - a) * random();
  const p = {
    speed: CRUISE,
    standing: 0, // seconds that the car has stood
    light: between(600, 1400), // the distance of the next red light
    wait: 0, // seconds left at the light
    react: 0, // seconds left after the light turns green, before the car starts
    green: false, // the light of the last stop is green
  };

  // The safe speed for the bends in the next stretch of road.
  function bendLimit(s) {
    let k = 0;
    for (let d = 0; d <= 80; d += 8) k = Math.max(k, Math.abs(script.curvature(s + d)));
    return k > 1e-4 ? Math.min(CRUISE, Math.sqrt(SIDE / k)) : CRUISE;
  }

  // dt: seconds. s: the distance of the car now. Gives the speed for this step.
  p.step = (dt, s) => {
    if (p.wait > 0) {
      p.wait -= dt;
      p.speed = 0;
      p.standing += dt;
      if (p.wait <= 0) {
        // Green: the driver starts after a short time, as a real driver does.
        p.light = s + between(600, 1400);
        p.green = true;
        p.react = REACT;
      }
      return p.speed;
    }
    if (p.react > 0) {
      p.react -= dt;
      p.speed = 0;
      p.standing += dt;
      return p.speed;
    }
    let want = bendLimit(s);
    // Slow down to stop at the light: v² = 2·a·d.
    const toLight = p.light - s;
    if (toLight <= 0.5) {
      p.speed = 0;
      p.wait = between(6, 14);
      p.green = false;
      p.standing = 0;
      return p.speed;
    }
    want = Math.min(want, Math.sqrt(2 * BRAKE * Math.max(0, toLight - 0.5)));
    if (want < p.speed) p.speed = Math.max(want, p.speed - BRAKE * 1.6 * dt);
    else p.speed = Math.min(want, p.speed + SPEED_UP * dt);
    // A crawl into the light: go the last steps at walking speed, not slower.
    if (toLight < 6) p.speed = Math.max(p.speed, 1.2);
    p.standing = p.speed < 0.8 ? p.standing + dt : 0;
    return p.speed;
  };

  return p;
}
