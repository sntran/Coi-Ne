// The speed of the car, from the GPS of the tablet.
//
// No numbers from the screen or the sensors here: main.js gives each GPS fix and the
// time, and reads the speed back. Thus the tests can check each rule.
//
// A GPS fix comes about once each second. The speed in a fix comes from the Doppler
// shift of the satellite signals: it is good while the car moves, and near zero (but
// not zero) when the car stands. Some devices give no speed: then the speed comes from
// the distance between two good fixes.
//
//   standing   Below STAND m/s, the car stands (a red light, a stop sign, traffic).
//   no GPS     No fix yet, or no permission: the car goes at FALLBACK, as before.
//   quiet      Android sends few fixes, or none, while the car stands: the place does
//              not change. So no fix for QUIET seconds at a town speed (below FAST)
//              means that the car stands.
//   lost       No fix for LOST seconds at a highway speed (a tunnel): the speed slowly
//              goes back to FALLBACK.

export const FALLBACK = 20; // m/s, about 45 mph
export const STAND = 0.8; // m/s
export const MAX = 45; // m/s, about 100 mph: more is a bad fix
export const LOST = 60; // seconds
export const QUIET = 3; // seconds
export const FAST = 15; // m/s, about 34 mph
const BAD_ACCURACY = 40; // metres

const R = 6371000;
const RAD = Math.PI / 180;

// The distance in metres between two points on the earth.
export function distance(a, b) {
  const dLat = (b.latitude - a.latitude) * RAD;
  const dLon = (b.longitude - a.longitude) * RAD;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * RAD) * Math.cos(b.latitude * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function makeSpeed() {
  const s = {
    value: FALLBACK, // the speed that the game uses, m/s
    target: FALLBACK,
    source: "none", // "none", "gps"
    lastFix: null, // { latitude, longitude, accuracy, t }
    lastFixAt: -Infinity, // seconds
    fixes: 0, // the count of fixes, for the panel of tests
    error: null, // the last error of the GPS: "denied", "unavailable", "timeout"
    lastGood: FALLBACK, // the last speed from a fix
    standing: 0, // seconds that the car has stood
  };

  // coords: from the Geolocation API. t: seconds.
  s.fix = (coords, t) => {
    if (!coords || !Number.isFinite(coords.latitude)) return;
    const acc = Number.isFinite(coords.accuracy) ? coords.accuracy : 0;
    if (acc > BAD_ACCURACY) return;
    let v = null;
    if (Number.isFinite(coords.speed) && coords.speed >= 0) v = coords.speed;
    else if (s.lastFix) {
      const dt = t - s.lastFix.t;
      // Two fixes that are close in time give a jumpy speed; far apart, an old one.
      if (dt >= 0.8 && dt <= 10) {
        const d = distance(s.lastFix, coords);
        // A fix moves around by its accuracy: less than that is no move.
        const noise = Math.max(acc, s.lastFix.accuracy, 3);
        v = d <= noise ? 0 : d / dt;
      }
    }
    s.lastFix = { latitude: coords.latitude, longitude: coords.longitude, accuracy: acc, t };
    s.lastFixAt = t;
    s.fixes++;
    s.error = null;
    if (v == null || v > MAX) return;
    s.target = v < STAND ? 0 : v;
    s.lastGood = s.target;
    s.source = "gps";
  };

  // dt: seconds since the last update. t: seconds now.
  s.update = (dt, t) => {
    const quiet = t - s.lastFixAt;
    if (s.source === "gps" && s.lastGood < FAST && quiet > QUIET) {
      s.target = 0;
    } else if (s.source === "gps" && quiet > LOST) {
      s.target += (FALLBACK - s.target) * (1 - Math.exp(-dt / 10));
    }
    // A car slows faster than it speeds up; and the GPS is already a second late.
    const tau = s.target < s.value ? 0.7 : 1.4;
    s.value += (s.target - s.value) * (1 - Math.exp(-dt / tau));
    if (s.target === 0 && s.value < 0.3) s.value = 0;
    s.standing = s.value < STAND ? s.standing + dt : 0;
  };

  return s;
}
