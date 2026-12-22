// The sound of the violin, computed from the movement of its strings. There is no recording. These functions do not
// use the DOM or the Web Audio API, so the tests can use them. js/core/violin-worklet.js runs them for the ears.
//
// - A string is two waves that run along it: one to the finger (or the nut), one to the bridge. Each end sends the
//   wave back, a little softer and rounder.
// - The bow holds the string and takes it along (stick), until the string pulls too hard and jumps back (slip). This
//   occurs one time in each period of the note, and it makes the sound of a violin.
// - All four strings always move. The wood takes the force of the strings at the bridge, and it moves the bridge a
//   little. So a string that nobody plays rings softly with the others.
// - A helper hand presses the bow: hard enough for a clean sound, and not so hard that the string scratches.
//
// The method is from McIntyre, Schumacher, and Woodhouse (1983) and from Smith (digital waveguides). README.md has
// the links.

/** The open strings, from low to high: Sol, Rê, La, Mi (G3, D4, A4, E5), as MIDI notes. */
export const OPEN_STRINGS = Object.freeze([55, 62, 69, 76]);

/** The eight notes of the screen: Đô to Đố, the same notes as the first keyboard. */
export const VIOLIN_NOTES = Object.freeze([60, 62, 64, 65, 67, 69, 71, 72]);

/** The string for a note, as a beginner plays it: the highest open string that is not above the note. */
export function stringOf(midi) {
  let s = 0;
  for (let i = 0; i < OPEN_STRINGS.length; i++) if (OPEN_STRINGS[i] <= midi) s = i;
  return s;
}

/** The place of the finger on the string: 0 is the nut (no finger), 1 is the bridge. */
export function fingerAt(midi) {
  return 1 - 2 ** ((OPEN_STRINGS[stringOf(midi)] - midi) / 12);
}

// One slide across the violin on the screen is this part of a real bow, in meters.
const BOW_ON_SCREEN = 0.32;

/**
 * The speed of the bow from the movement of a finger on the screen.
 * @param {number} speed the speed until now, in meters each second
 * @param {number} moved the movement since then, as a part of the width of the violin
 * @param {number} dt the time since then, in seconds
 */
export function bowSpeed(speed, moved, dt) {
  const next = speed + ((moved * BOW_ON_SCREEN) / dt - speed) * (1 - Math.exp(-dt / 0.045));
  if (Math.abs(next) < 0.012) return 0;
  return Math.max(-MAX_BOW, Math.min(MAX_BOW, next));
}

const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

// How hard each string is to move (kg/s), and how round its waves become at the bridge.
const STRINGS = [
  { z: 0.33, dark: 0.35 },
  { z: 0.26, dark: 0.31 },
  { z: 0.21, dark: 0.25 },
  { z: 0.17, dark: 0.18 },
];

// The bow is at this part of the string, seen from the bridge.
const BOW_PLACE = 0.1;
// The friction of the rosin: strong when the string sticks, weaker when it slides fast.
const STICK = 0.8;
const SLIDE = 0.25;
// The rosin becomes weak at this part of the bow speed. On a real bow this speed is always the same, and a slow bow is
// difficult to play. Here the rosin goes with the bow, so a small child gets a clean sound at each speed.
const SLIDE_PART = 0.25;
const SLIDE_LEAST = 0.02;
// The string also twists under the bow. The twist is a wave too. It is 5 times faster than the other waves, and it
// becomes quiet very soon, so it calms the string.
const TWIST = 0.42;
const TWIST_FAST = 5.2;
const TWIST_BACK = 0.7;
// The helper hand presses with this part of the largest force that gives a clean sound.
const PRESS = 0.4;
// At the start of a stroke the hand presses more, so that the string begins at once.
const BITE = 0.8;
const BITE_TIME = 0.06;
// The fastest bow, in meters each second.
export const MAX_BOW = 0.6;

// The wood: [frequency, sharpness, loudness at the left, loudness at the right]. The first ones are the well-known
// low modes of a violin (the air in the body, then the plates). The group near 2500 Hz is the "bridge hill".
const WOOD = [
  [275, 16, 0.85, 0.8], [395, 22, 0.25, 0.32], [452, 26, 0.9, 0.75], [545, 28, 0.95, 1.05], [690, 24, -0.5, -0.4],
  [845, 26, 0.6, 0.72], [1010, 26, -0.65, -0.5], [1190, 26, 0.7, 0.8], [1420, 24, -0.6, -0.72], [1690, 22, 0.62, 0.52],
  [1980, 20, -0.5, -0.6], [2320, 16, 0.56, 0.5], [2710, 14, -0.5, -0.58], [3180, 14, 0.42, 0.36], [3750, 12, -0.3, -0.34],
  [4500, 10, 0.22, 0.18], [5600, 8, -0.14, -0.16], [7200, 6, 0.08, 0.07],
];

/** The speed of the slide between the bow and the string, or 0 when the string cannot slide. */
function slideSpeed(gap, give, soft) {
  const k = Math.abs(gap) - give * SLIDE;
  const h = k - soft;
  const inside = h * h + 4 * soft * (k - give * (STICK - SLIDE));
  return inside < 0 ? 0 : Math.max(0, (h + Math.sqrt(inside)) / 2);
}

const LOUD = 1.5;
const LINE = 1024;
const MASK = LINE - 1;

/** A violin that plays at `rate` samples each second. */
export class Violin {
  constructor(rate = 48000, seed = 7) {
    this.rate = rate;
    this.seed = seed;
    this.time = 0;
    this.strings = STRINGS.map((s, i) => {
      const dark = s.dark ** (48000 / rate);
      return {
        i, z: s.z, dark, open: frequency(OPEN_STRINGS[i]),
        toNut: new Float32Array(LINE), toBridge: new Float32Array(LINE), at: 0,
        twistNut: new Float32Array(LINE), twistBridge: new Float32Array(LINE), twistFar: 1, twistNear: 1,
        freq: frequency(OPEN_STRINGS[i]), want: 0, len: 0, near: 0, keep: 0.995,
        round: 0, slips: false, press: 0, pluck: 0, pluckT: 0, mute: 0, held: false, level: 0, slipCount: 0,
      };
    });
    for (const s of this.strings) this.tune(s, s.open, true);
    this.on = 2;
    this.midi = 69;
    this.speed = 0;
    this.goal = 0;
    this.way = 0;
    this.bite = BITE;
    this.shake = 0;
    this.noteAge = 0;
    this.wood = WOOD.map(([f, q, l, r]) => {
      const w = (2 * Math.PI * f) / rate;
      const a = Math.sin(w) / (2 * q);
      return { b: a / (1 + a), a1: (-2 * Math.cos(w)) / (1 + a), a2: (1 - a) / (1 + a), l, r, x1: 0, x2: 0, y1: 0, y2: 0 };
    });
    this.bridge = 0;
    // True when no string moves. Then there is nothing to compute.
    this.quiet = true;
    this.calm = 0;
    // The room: four echoes that go around.
    this.room = [1487, 1759, 2011, 2393].map((n) => ({ buf: new Float32Array(Math.round((n * rate) / 48000)), at: 0, low: 0 }));
  }

  noise() {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 2147483648 - 1;
  }

  /** The length of the string in samples, without the time that the round end needs. */
  tune(s, freq, now = false) {
    s.freq = freq;
    const w = (2 * Math.PI * freq) / this.rate;
    const late = Math.atan2(s.dark * Math.sin(w), 1 - s.dark * Math.cos(w)) / w;
    s.want = this.rate / freq - late;
    s.near = Math.max(4, Math.round((this.rate / freq) * BOW_PLACE));
    s.twistNear = Math.max(1, Math.round(s.near / TWIST_FAST));
    s.twistFar = Math.max(1, Math.round((this.rate / freq - s.near) / TWIST_FAST));
    // An open string rings for a long time. A finger is soft, so its string stops sooner.
    const seconds = Math.abs(freq - s.open) < 0.5 ? 1.7 : 1.1;
    s.keep = 10 ** (-3 / (seconds * freq));
    if (now) s.len = s.want;
  }

  /** Put the finger on the string for a note, or take it away for an open string. */
  finger(midi) {
    const i = stringOf(midi);
    const s = this.strings[i];
    if (i !== this.on) {
      const old = this.strings[this.on];
      old.held = false;
      // The finger goes up: the string is quiet for a moment, and then it is open again.
      if (Math.abs(old.freq - old.open) > 0.5) old.mute = Math.round(this.rate * 0.09);
      this.on = i;
    }
    if (midi !== this.midi) this.noteAge = 0;
    this.midi = midi;
    s.mute = 0;
    // The finger comes down while the string moves: a very short slide. A quiet string has the new length at once.
    this.tune(s, frequency(midi), s.level < 1e-4);
  }

  /** The speed of the bow in meters each second. The sign is the direction. 0 takes the bow off the string. */
  bow(speed) {
    this.goal = Math.max(-MAX_BOW, Math.min(MAX_BOW, speed));
    if (this.goal) this.quiet = false;
  }

  /** Pluck the string of the note with a fingertip (pizzicato). */
  pluck(midi, force = 1) {
    this.finger(midi);
    const s = this.strings[this.on];
    s.pluck = force;
    s.pluckT = 0;
    this.quiet = false;
  }

  /** The movement of each string now, from 0. The screen uses it to shake the strings. */
  levels() {
    return this.strings.map((s) => s.level);
  }

  /** Compute the next samples into the two channels. */
  process(left, right = left) {
    const { rate, strings, wood, room } = this;
    const n = left.length;
    const ease = 1 - Math.exp(-1 / (rate * 0.018));
    const glide = 1 - Math.exp(-1 / (rate * 0.006));
    const pressEase = 1 - Math.exp(-1 / (rate * 0.006));
    const fade = 1 - Math.exp(-1 / (rate * 0.05));
    const bite = Math.exp(-1 / (rate * BITE_TIME));
    for (let k = 0; k < n; k++) {
      this.speed += (this.goal - this.speed) * ease;
      const speed = Math.abs(this.speed);
      const way = speed > 0.01 ? Math.sign(this.speed) : 0;
      if (way !== this.way) this.bite = BITE;
      else this.bite *= bite;
      this.way = way;
      const soft = Math.max(SLIDE_LEAST, SLIDE_PART * speed);
      this.noteAge += 1 / rate;
      this.shake += 1 / rate;
      let force = 0;
      for (let q = 0; q < 4; q++) {
        const s = strings[q];
        const bowed = q === this.on;
        // A finger that stays on a note rolls a little (vibrato). An open string has no finger.
        let want = s.want;
        if (bowed && s.freq !== s.open && this.noteAge > 0.35) {
          want *= 1 + 0.0055 * Math.min(1, (this.noteAge - 0.35) * 2.5) * Math.sin(2 * Math.PI * 5.4 * this.shake);
        }
        s.len += (want - s.len) * glide;
        let keep = s.keep;
        if (s.mute > 0) {
          s.mute--;
          keep *= 0.93;
          if (s.mute === 0) this.tune(s, s.open, true);
        }
        // The waves that come back from the bridge and from the finger.
        const { at } = s;
        const x = s.toBridge[(at - s.near) & MASK];
        s.round += (1 - s.dark) * (x - s.round);
        const fromBridge = -keep * s.round + this.bridge;
        const far = s.len - s.near;
        const whole = Math.floor(far);
        const f = far - whole;
        const p0 = s.toNut[(at - whole + 1) & MASK];
        const p1 = s.toNut[(at - whole) & MASK];
        const p2 = s.toNut[(at - whole - 1) & MASK];
        const p3 = s.toNut[(at - whole - 2) & MASK];
        // The value between two samples (Lagrange, four points).
        const g1 = f + 1; const g2 = f - 1; const g3 = f - 2;
        const fromNut = -(p1 * ((g1 * g2 * g3) / 2) - p2 * ((g1 * f * g3) / 2) + p3 * ((g1 * f * g2) / 6) - p0 * ((f * g2 * g3) / 6));
        const twistA = -TWIST_BACK * s.twistBridge[(at - s.twistNear) & MASK];
        const twistB = -TWIST_BACK * s.twistNut[(at - s.twistFar) & MASK];
        const free = fromBridge + fromNut + twistA + twistB;
        let push = 0;
        // The bow. The hand presses more when the bow is faster, so the bow is light when it turns around.
        const most = (2 * s.z * speed) / ((STICK - SLIDE) * BOW_PLACE);
        s.press += ((bowed ? PRESS * (1 + this.bite) * most : 0) - s.press) * pressEase;
        if (s.press > 1e-4) {
          const press = s.press * (1 + 0.05 * this.noise());
          const give = (1 + TWIST) / (2 * s.z);
          const gap = free - this.speed;
          const hold = -gap / give;
          if (Math.abs(hold) <= STICK * press && !(s.slips && slideSpeed(gap, press * give, soft) > 0)) {
            push = hold;
            s.slips = false;
          } else {
            const d = slideSpeed(gap, press * give, soft);
            if (!s.slips) s.slipCount++;
            s.slips = true;
            const rub = SLIDE + ((STICK - SLIDE) * soft) / (soft + d);
            push = -Math.sign(gap) * rub * press;
          }
        } else s.slips = false;
        if (s.pluck > 0) {
          // A fingertip pulls the string to the side for a moment, and then lets it go.
          s.pluckT += 1 / rate;
          if (s.pluckT < 0.007) push += s.pluck * 0.9 * (s.pluckT / 0.007);
          else if (s.pluckT < 0.0074) push += s.pluck * 0.9 * (1 - (s.pluckT - 0.007) / 0.0004);
          else s.pluck = 0;
        }
        const dv = push / (2 * s.z);
        s.toNut[at] = fromBridge + dv;
        s.toBridge[at] = fromNut + dv;
        s.twistNut[at] = twistA + dv * TWIST;
        s.twistBridge[at] = twistB + dv * TWIST;
        s.at = (at + 1) & MASK;
        force += s.z * (x + keep * s.round);
        s.level += (Math.abs(x) - s.level) * fade;
      }
      // The wood.
      let l = 0;
      let r = 0;
      for (let m = 0; m < wood.length; m++) {
        const w = wood[m];
        const y = w.b * (force - w.x2) - w.a1 * w.y1 - w.a2 * w.y2;
        w.x2 = w.x1; w.x1 = force; w.y2 = w.y1; w.y1 = y;
        l += w.l * y;
        r += w.r * y;
      }
      this.bridge = 0.012 * (l + r);
      // The room.
      const [a, b, c, d] = room;
      const ea = a.buf[a.at]; const eb = b.buf[b.at]; const ec = c.buf[c.at]; const ed = d.buf[d.at];
      const half = (ea + eb + ec + ed) / 2;
      const dry = (l + r) / 2;
      let j = 0;
      for (const e of room) {
        const back = (j === 0 ? ea : j === 1 ? eb : j === 2 ? ec : ed) - half;
        e.low += 0.45 * (back - e.low);
        e.buf[e.at] = dry + e.low * 0.72;
        e.at = e.at + 1 === e.buf.length ? 0 : e.at + 1;
        j++;
      }
      left[k] = Math.tanh(LOUD * (l + 0.16 * (ea - ec)));
      right[k] = Math.tanh(LOUD * (r + 0.16 * (eb - ed)));
    }
    // The violin is quiet when the bow is away and nobody can hear the strings and the room for half a second.
    let top = Math.abs(this.goal);
    for (let k = 0; k < n; k += 4) top = Math.max(top, Math.abs(left[k]));
    this.calm = top < 3e-5 ? this.calm + n / rate : 0;
    if (this.calm > 0.5) this.rest();
  }

  /** Stop all the movement. */
  rest() {
    for (const s of this.strings) {
      for (const line of [s.toNut, s.toBridge, s.twistNut, s.twistBridge]) line.fill(0);
      s.round = 0; s.press = 0; s.level = 0; s.slips = false;
      if (s.i !== this.on) this.tune(s, s.open, true);
      s.mute = 0;
    }
    for (const w of this.wood) { w.x1 = 0; w.x2 = 0; w.y1 = 0; w.y2 = 0; }
    for (const e of this.room) { e.buf.fill(0); e.low = 0; }
    this.speed = 0;
    this.bridge = 0;
    this.calm = 0;
    this.quiet = true;
  }
}
