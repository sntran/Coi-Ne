// The sound of the bowed instruments: the violin and the đàn cò. It is computed from the movement of the strings and
// the body, with no recording. These functions do not use the DOM or the Web Audio API, so the tests can use them.
// js/core/fiddle-worklet.js runs them for the ears.
//
// - The strings, the bridge, and the body are one thing that moves in many ways at the same time. Each way is a
//   resonance: it has its own frequency, and it becomes quiet at its own speed. The violin has 150 of them, and the đàn
//   cò has 80. The app computes them one time from the length and the weight of the strings.
// - At each sample, each resonance goes on by its exact formula. So a string that nobody plays rings with the others.
// - The bow holds the string and takes it along (stick), until the string pulls too hard and jumps back (slip). This
//   occurs one time in each period of the note, and it makes the sound of a violin.
// - The finger is a soft spring on the string. It can slide, and it can roll (vibrato).
// - A helper hand presses the bow: hard enough for a clean sound, and not so hard that the string scratches.
//
// The method with one set of resonances is from the article "A Playable Violin Simulation". README.md has the links.

const TAU = 2 * Math.PI;

/**
 * The instruments.
 * length: the string from the nut to the bridge, in meters. bowAt: the place of the bow, as a part of the string.
 * strings: the open notes, and how hard each string is to move (kg/s).
 * body: the ways in which the body moves: [frequency, sharpness, how much the bridge gives way (s/kg), loudness at the
 *   left, loudness at the right].
 * glide: the time in which the finger slides to the next note. shake: how far and how fast the finger rolls.
 */
export const FIDDLES = Object.freeze({
  violin: {
    length: 0.325,
    bowAt: 0.1,
    loud: 1.9,
    glide: 0.012,
    shake: [0.0055, 5.4],
    notes: [60, 62, 64, 65, 67, 69, 71, 72],
    strings: [{ midi: 55, z: 0.33 }, { midi: 62, z: 0.26 }, { midi: 69, z: 0.21 }, { midi: 76, z: 0.17 }],
    // The first ones are the well-known low tones of a violin (the air in the body, then the plates). The group near
    // 2500 Hz is the "bridge hill".
    body: [
      [275, 16, 0.03, 0.85, 0.8], [395, 22, 0.03, 0.25, 0.32], [452, 26, 0.054, 0.9, 0.75], [545, 28, 0.054, 0.95, 1.05],
      [690, 24, 0.03, -0.5, -0.4], [845, 26, 0.03, 0.6, 0.72], [1010, 26, 0.03, -0.65, -0.5], [1190, 26, 0.03, 0.7, 0.8],
      [1420, 24, 0.03, -0.6, -0.72], [1690, 22, 0.03, 0.62, 0.52], [1980, 20, 0.036, -0.5, -0.6], [2320, 16, 0.048, 0.56, 0.5],
      [2710, 14, 0.048, -0.5, -0.58], [3180, 14, 0.042, 0.42, 0.36], [3750, 12, 0.03, -0.3, -0.34], [4500, 10, 0.024, 0.22, 0.18],
      [5600, 8, 0.018, -0.14, -0.16], [7200, 6, 0.012, 0.08, 0.07],
    ],
  },
  // The đàn cò has two strings, no board under them, and a small body with a skin. Its notes are the Vietnamese
  // five-note scale (hò, xự, xang, xê, cống, líu), so it sounds good with the t'rưng, the flute, and the đàn tranh.
  co: {
    length: 0.36,
    bowAt: 0.1,
    loud: 2.4,
    glide: 0.035,
    shake: [0.009, 5.8],
    notes: [60, 62, 65, 67, 69, 72],
    strings: [{ midi: 60, z: 0.29 }, { midi: 67, z: 0.21 }],
    // The tones of the skin (820 to 2220 Hz) were measured on an erhu, the Chinese sister of the đàn cò.
    body: [
      [480, 14, 0.06, 0.5, 0.45], [820, 12, 0.11, 1, 0.9], [1570, 14, 0.065, -0.7, -0.8], [1870, 14, 0.06, 0.65, 0.5],
      [2080, 16, 0.05, -0.55, -0.6], [2220, 16, 0.05, 0.6, 0.5], [2650, 14, 0.045, -0.5, -0.45], [3100, 12, 0.035, 0.4, 0.45],
      [3700, 10, 0.025, -0.3, -0.25], [4700, 8, 0.02, 0.18, 0.2], [6200, 6, 0.015, -0.1, -0.1],
    ],
  },
});

/** The string for a note, as a beginner plays it: the highest open string that is not above the note. */
export function stringOf(midi, name = 'violin') {
  const { strings } = FIDDLES[name];
  let s = 0;
  for (let i = 0; i < strings.length; i++) if (strings[i].midi <= midi) s = i;
  return s;
}

/** The place of the finger on the string: 0 is the nut (no finger), 1 is the bridge. */
export function fingerAt(midi, name = 'violin') {
  return Math.max(0, 1 - 2 ** ((FIDDLES[name].strings[stringOf(midi, name)].midi - midi) / 12));
}

// One slide across the instrument on the screen is this part of a real bow, in meters.
const BOW_ON_SCREEN = 0.32;
// The fastest bow, in meters each second.
export const MAX_BOW = 0.6;

/**
 * The speed of the bow from the movement of a finger on the screen.
 * @param {number} speed the speed until now, in meters each second
 * @param {number} moved the movement since then, as a part of the width of the instrument
 * @param {number} dt the time since then, in seconds
 */
export function bowSpeed(speed, moved, dt) {
  const next = speed + ((moved * BOW_ON_SCREEN) / dt - speed) * (1 - Math.exp(-dt / 0.045));
  if (Math.abs(next) < 0.012) return 0;
  return Math.max(-MAX_BOW, Math.min(MAX_BOW, next));
}

const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

// The highest resonance, and the highest one on a slow device, in hertz.
const TOP = 11000;
const TOP_SLOW = 5500;
// A string becomes quiet: at each frequency, and more at a high frequency.
const LOSS = 1.2;
const LOSS_HIGH = 3e-7;

// The friction of the rosin: strong when the string sticks, weaker when it slides fast.
const STICK = 0.8;
const SLIDE = 0.25;
// The rosin becomes weak at this part of the bow speed. On a real bow this speed is always the same, and a slow bow is
// difficult to play. Here the rosin goes with the bow, so a small child gets a clean sound at each speed.
const SLIDE_PART = 0.25;
const SLIDE_LEAST = 0.02;
// The string also twists under the bow. The twist runs 5 times faster than the other waves, and it becomes quiet very
// soon, so it calms the string.
const TWIST = 0.42;
const TWIST_FAST = 5.2;
const TWIST_BACK = 0.7;
// The helper hand presses with this part of the largest force that gives a clean sound.
const PRESS = 0.45;
// At the start of a stroke the hand presses more, so that the string begins at once.
const BITE = 1.3;
const BITE_TIME = 0.04;
// The helper hand listens for this number of periods. When the string slips two times in each period, the sound is thin,
// and the hand begins the stroke again.
const LISTEN = 10;
// The finger on the string: how stiff it is (N/m), and how much it calms the string (kg/s).
const FINGER = 6e4;
const FINGER_CALM = 4;
// The finger moves each 32 samples.
const STEP = 32;

/** The place where fn goes from plus to minus. */
function zeroOf(fn, lo, hi) {
  let a = lo;
  let b = hi;
  for (let i = 0; i < 46; i++) {
    const m = (a + b) / 2;
    if (fn(m) > 0) a = m; else b = m;
  }
  return (a + b) / 2;
}

/**
 * All the resonances of the strings, the bridge, and the body together, from low to high.
 * @param {object} kind see FIDDLES
 * @param {number} top the highest frequency
 * @returns {{w: number, loss: number, sizes: number[], l: number, r: number}[]} w: the frequency (radians each second);
 *   loss: how soon it is quiet; sizes: how much each string moves in it; l, r: how loud the body is at each side
 */
export function resonances(kind, top = TOP) {
  const L = kind.length;
  const strings = kind.strings.map((s) => {
    const c = 2 * L * frequency(s.midi);
    return { c, pull: s.z * c, mass: s.z / c };
  });
  const body = kind.body.map(([f, q, give, l, r]) => {
    const w = TAU * f;
    return { w, m: q / (w * give), loss: w / (2 * q), l: l / give, r: r / give };
  });
  // How far the body goes when a force of 1 pushes the bridge at the frequency w.
  const goes = (w) => body.reduce((y, b) => y + 1 / (b.m * (b.w * b.w - w * w)), 0);
  // The force that the bridge needs to move by 1. It is zero at a resonance: the bridge moves with no force from outside.
  const force = (w) => strings.reduce((f, s) => f + ((s.pull * w) / s.c) / Math.tan((w * L) / s.c), 1 / goes(w));
  // Between two edges the force goes from plus to minus one time, so there is one resonance.
  const edges = [0];
  for (let i = 1; i < body.length; i++) edges.push(zeroOf((w) => -goes(w), body[i - 1].w * (1 + 1e-12), body[i].w * (1 - 1e-12)));
  for (const s of strings) for (let n = 1; (n * s.c) / (2 * L) < top; n++) edges.push((n * Math.PI * s.c) / L);
  edges.sort((a, b) => a - b);
  const list = [];
  for (let i = 1; i < edges.length; i++) {
    const wide = edges[i] - edges[i - 1];
    if (wide < 1e-6) continue;
    const w = zeroOf(force, edges[i - 1] + wide * 1e-9, edges[i] - wide * 1e-9);
    // The moving mass and the loss of each part, when the bridge moves by 1.
    let mass = 0;
    let loss = 0;
    let l = 0;
    let r = 0;
    const sizes = strings.map((s) => {
      const k = w / s.c;
      const size = 1 / Math.sin(k * L);
      const m = s.mass * size * size * (L / 2 - Math.sin(2 * k * L) / (4 * k));
      mass += m;
      loss += m * (LOSS + LOSS_HIGH * (w / TAU) ** 2);
      return size;
    });
    const push = 1 / goes(w);
    for (const b of body) {
      const size = push / (b.m * (b.w * b.w - w * w));
      mass += b.m * size * size;
      loss += b.m * size * size * b.loss;
      l += b.l * size;
      r += b.r * size;
    }
    const one = 1 / Math.sqrt(mass);
    list.push({ w, loss: loss / mass, sizes: sizes.map((x) => x * one), l: l * one, r: r * one });
  }
  return list;
}

/** The exact step of a resonance for the time dt: the numbers for its place q and its speed p, and for a force. */
function stepOf(w, loss, dt) {
  const turn = Math.sqrt(w * w - loss * loss);
  const e = Math.exp(-loss * dt);
  const c = Math.cos(turn * dt);
  const s = Math.sin(turn * dt);
  const qq = e * (c + (loss / turn) * s);
  const qp = (e * s) / turn;
  return { qq, qp, pq: -w * w * qp, pp: e * (c - (loss / turn) * s), fq: (1 - qq) / (w * w), fp: qp };
}

/** The speed of the slide between the bow and the string, or 0 when the string cannot slide. */
function slideSpeed(gap, give, soft) {
  const k = Math.abs(gap) - give * SLIDE;
  const h = k - soft;
  const inside = h * h + 4 * soft * (k - give * (STICK - SLIDE));
  return inside < 0 ? 0 : Math.max(0, (h + Math.sqrt(inside)) / 2);
}

/** A violin or a đàn cò that plays at `rate` samples each second. */
export class Fiddle {
  constructor(name = 'violin', rate = 48000, seed = 7) {
    this.name = name;
    this.kind = FIDDLES[name];
    this.rate = rate;
    this.seed = seed;
    const { kind } = this;
    const list = resonances(kind);
    // The number of resonances that sound. A slow device leaves out the highest ones.
    this.n = list.length;
    this.few = list.filter((m) => m.w < TAU * TOP_SLOW).length;
    const row = (fn) => Float64Array.from(list, fn);
    const steps = list.map((m) => stepOf(m.w, m.loss, 1 / rate));
    this.steps = {};
    for (const key of ['qq', 'qp', 'pq', 'pp', 'fq', 'fp']) this.steps[key] = row((_, k) => steps[k][key]);
    this.outLeft = row((m) => m.l);
    this.outRight = row((m) => m.r);
    // The place and the speed of each resonance now.
    this.q = row(() => 0);
    this.p = row(() => 0);
    // How much each resonance moves the string at the bow, at the finger, and at the finger that leaves a string.
    this.atBow = row(() => 0);
    this.atFinger = row(() => 0);
    this.atOld = row(() => 0);
    this.strings = kind.strings.map((s, i) => {
      const c = 2 * kind.length * frequency(s.midi);
      return { ...s, size: row((m) => m.sizes[i]), wave: row((m) => m.w / c), w: row((m) => m.w), twist: this.twistOf(s, c), slipCount: 0 };
    });
    this.on = 0;
    this.midi = 0;
    this.goal = 0;
    this.seconds = 0;
    // The room: four echoes that go around.
    this.room = [1487, 1759, 2011, 2393].map((n) => ({ buf: new Float32Array(Math.round((n * rate) / 48000)), at: 0, low: 0 }));
    this.rest();
    this.finger(kind.strings[1].midi);
  }

  /** The twist of a string under the bow: a few resonances of its own. */
  twistOf({ z }, c) {
    const { kind, rate } = this;
    const fast = c * TWIST_FAST;
    const first = fast / (2 * kind.length);
    const mass = ((z / TWIST) * kind.length) / (2 * fast);
    const loss = -Math.log(TWIST_BACK ** 2) * first;
    const list = [];
    for (let k = 1; k * first < TOP; k++) {
      const s = stepOf(TAU * k * first, loss, 1 / rate);
      list.push({ ...s, fq: s.fq / mass, fp: s.fp / mass, at: Math.sin(k * Math.PI * kind.bowAt), q: 0, p: 0 });
    }
    list.give = list.reduce((g, m) => g + m.fp * m.at * m.at, 0);
    return list;
  }

  noise() {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 2147483648 - 1;
  }

  /** A slow device: compute only the lower half of the resonances. The sound is a little darker. */
  lighter() {
    this.n = this.few;
    this.touch();
  }

  /** How much each resonance moves the string s at a place: 0 is the nut, 1 is the bridge. */
  place(out, s, at) {
    const { size, wave } = this.strings[s];
    const x = at * this.kind.length;
    for (let k = 0; k < out.length; k++) out[k] = size[k] * Math.sin(wave[k] * x);
  }

  /** How much the string gives way at the bow and at the fingers. */
  touch() {
    const { n, atBow, atFinger, atOld, steps: { fq, fp } } = this;
    const g = { bow: this.strings[this.on].twist.give, q: 0, p: 0, bowP: 0, bowQ: 0, oldQ: 0, oldP: 0 };
    for (let k = 0; k < n; k++) {
      const b = atBow[k];
      const f = atFinger[k];
      const o = atOld[k];
      g.bow += fp[k] * b * b;
      g.q += fq[k] * f * f;
      g.p += fp[k] * f * f;
      g.bowQ += fq[k] * b * f;
      g.bowP += fp[k] * b * f;
      g.oldQ += fq[k] * o * o;
      g.oldP += fp[k] * o * o;
    }
    this.give = g;
  }

  /** Put the finger on the string for a note, or take it away for an open string. The note can be between two keys. */
  finger(midi) {
    const s = stringOf(midi, this.name);
    if (s !== this.on || !this.midi) {
      // The finger stays on the old string for a moment, so that this string does not ring on. Then it goes up.
      this.atOld.set(this.atFinger);
      this.oldHold = this.hold;
      this.oldPush = this.fingerPush;
      this.oldTime = 0.09;
      this.hold = 0;
      this.fingerPush = 0;
      this.on = s;
      this.place(this.atBow, s, 1 - this.kind.bowAt);
    }
    if (Math.abs(midi - this.midi) > 0.6) {
      this.noteAge = 0;
      this.listened = 0;
      this.heard = this.strings[s].slipCount;
    }
    this.midi = midi;
    this.want = fingerAt(midi, this.name);
    // A finger that comes down is at its place at once. A finger that is on the string slides.
    if (this.want > 0.001 && this.hold < 0.05) this.at = this.want;
    if (this.want > 0.001) this.place(this.atFinger, s, this.at);
    this.touch();
  }

  /** The speed of the bow in meters each second. The sign is the direction. 0 takes the bow off the string. */
  bow(speed) {
    this.goal = Math.max(-MAX_BOW, Math.min(MAX_BOW, speed));
    if (this.goal) this.quiet = false;
  }

  /** Pluck the string of the note with a fingertip (pizzicato). */
  pluck(midi, force = 1) {
    this.finger(midi);
    this.plucks = force;
    this.pluckTime = 0;
    this.quiet = false;
  }

  /** The movement of each string now, from 0. The screen uses it to shake the strings. */
  levels() {
    const { n, q, p } = this;
    return this.strings.map(({ size, w }) => {
      let sum = 0;
      for (let k = 0; k < n; k++) sum += size[k] * size[k] * (p[k] * p[k] + w[k] * w[k] * q[k] * q[k]);
      return Math.sqrt(sum) / 2;
    });
  }

  /** The finger slides to its note, and it rolls a little when it stays on a note (vibrato). */
  moveFinger() {
    const dt = STEP / this.rate;
    const { kind } = this;
    this.noteAge += dt;
    this.seconds += dt;
    if (this.want < 0.001) return;
    this.at += (this.want - this.at) * (1 - Math.exp(-dt / kind.glide));
    const roll = this.noteAge < 0.35 ? 0 : kind.shake[0] * Math.min(1, (this.noteAge - 0.35) * 2.5) * Math.sin(TAU * kind.shake[1] * this.seconds);
    const at = 1 - (1 - this.at) * (1 + roll);
    if (Math.abs(at - this.shown) < 1e-6) return;
    this.shown = at;
    this.place(this.atFinger, this.on, at);
    this.touch();
  }

  /** Compute the next samples into the two channels. */
  process(left, right = left) {
    const { rate, kind, n, q, p, atBow, atFinger, atOld, outLeft, outRight, room, steps: { qq, qp, pq, pp, fq, fp } } = this;
    const count = left.length;
    const ease = 1 - Math.exp(-1 / (rate * 0.018));
    const pressEase = 1 - Math.exp(-1 / (rate * 0.006));
    const holdEase = 1 - Math.exp(-1 / (rate * 0.004));
    const bite = Math.exp(-1 / (rate * BITE_TIME));
    const string = this.strings[this.on];
    const { twist } = string;
    const note = frequency(this.midi);
    for (let j = 0; j < count; j++) {
      if (j % STEP === 0) this.moveFinger();
      const { give } = this;
      // Each resonance goes on, with the forces of the bow and the fingers. The body gives the sound.
      const { bowPush, fingerPush, oldPush } = this;
      let bowV = 0;
      let y = 0;
      let v = 0;
      let oldY = 0;
      let oldV = 0;
      let l = 0;
      let r = 0;
      for (let k = 0; k < n; k++) {
        const b = atBow[k];
        const f = atFinger[k];
        const o = atOld[k];
        const push = b * bowPush + f * fingerPush + o * oldPush;
        const q0 = q[k] + fq[k] * push;
        const p0 = p[k] + fp[k] * push;
        l += outLeft[k] * p0;
        r += outRight[k] * p0;
        const q1 = qq[k] * q0 + qp[k] * p0;
        const p1 = pq[k] * q0 + pp[k] * p0;
        q[k] = q1;
        p[k] = p1;
        bowV += b * p1;
        y += f * q1;
        v += f * p1;
        oldY += o * q1;
        oldV += o * p1;
      }
      for (let k = 0; k < twist.length; k++) {
        const m = twist[k];
        const q0 = m.q + m.fq * m.at * bowPush;
        const p0 = m.p + m.fp * m.at * bowPush;
        m.q = m.qq * q0 + m.qp * p0;
        m.p = m.pq * q0 + m.pp * p0;
        bowV += m.at * m.p;
      }

      // The hand with the bow. It presses more when the bow is faster, so the bow is light when it turns around.
      this.speed += (this.goal - this.speed) * ease;
      const speed = Math.abs(this.speed);
      const way = speed > 0.01 ? Math.sign(this.speed) : 0;
      if (way !== this.way) {
        this.bite = BITE;
        this.listened = 0;
        this.heard = string.slipCount;
      } else this.bite *= bite;
      this.way = way;
      this.listened += 1 / rate;
      if (this.listened > LISTEN / note) {
        if (string.slipCount - this.heard >= 2 * LISTEN - 1) this.bite += BITE;
        this.listened = 0;
        this.heard = string.slipCount;
      }
      const soft = Math.max(SLIDE_LEAST, SLIDE_PART * speed);
      const most = (2 * string.z * speed) / ((STICK - SLIDE) * kind.bowAt);
      this.press += (PRESS * (1 + this.bite) * most - this.press) * pressEase;

      // The finger holds the string, and the bow moves it. The two forces belong together.
      this.hold += ((this.want > 0.001 ? 1 : 0) - this.hold) * holdEase;
      const stiff = FINGER * this.hold;
      const calm = FINGER_CALM * this.hold;
      const all = 1 + stiff * give.q + calm * give.p;
      const alone = -(stiff * y + calm * v) / all;
      const byBow = -(stiff * give.bowQ + calm * give.bowP) / all;
      const bowGive = give.bow + give.bowP * byBow;
      let push = 0;
      if (this.press > 1e-4) {
        const press = this.press * (1 + 0.05 * this.noise());
        const gap = bowV + give.bowP * alone - this.speed;
        const hold = -gap / bowGive;
        const slide = slideSpeed(gap, press * bowGive, soft);
        if (Math.abs(hold) <= STICK * press && !(this.slips && slide > 0)) {
          push = hold;
          this.slips = false;
        } else {
          if (!this.slips) string.slipCount++;
          this.slips = true;
          push = -Math.sign(gap) * (SLIDE + ((STICK - SLIDE) * soft) / (soft + slide)) * press;
        }
      } else this.slips = false;
      if (this.plucks > 0) {
        // A fingertip pulls the string to the side for a moment, and then lets it go.
        this.pluckTime += 1 / rate;
        if (this.pluckTime < 0.007) push += this.plucks * 0.9 * (this.pluckTime / 0.007);
        else if (this.pluckTime < 0.0074) push += this.plucks * 0.9 * (1 - (this.pluckTime - 0.007) / 0.0004);
        else this.plucks = 0;
      }
      this.bowPush = push;
      this.fingerPush = alone + byBow * push;
      if (this.oldTime > 0) this.oldTime -= 1 / rate;
      else this.oldHold = this.oldHold > 1e-4 ? this.oldHold * (1 - holdEase) : 0;
      const oldStiff = FINGER * this.oldHold;
      const oldCalm = FINGER_CALM * this.oldHold;
      this.oldPush = -(oldStiff * oldY + oldCalm * oldV) / (1 + oldStiff * give.oldQ + oldCalm * give.oldP);

      // The room.
      const [a, b, c, d] = room;
      const ea = a.buf[a.at];
      const eb = b.buf[b.at];
      const ec = c.buf[c.at];
      const ed = d.buf[d.at];
      const half = (ea + eb + ec + ed) / 2;
      const dry = (l + r) / 2;
      let i = 0;
      for (const e of room) {
        const back = (i === 0 ? ea : i === 1 ? eb : i === 2 ? ec : ed) - half;
        e.low += 0.45 * (back - e.low);
        e.buf[e.at] = dry + e.low * 0.72;
        e.at = e.at + 1 === e.buf.length ? 0 : e.at + 1;
        i++;
      }
      left[j] = Math.tanh(kind.loud * (l + 0.16 * (ea - ec)));
      right[j] = Math.tanh(kind.loud * (r + 0.16 * (eb - ed)));
    }
    // The instrument is quiet when the bow is away and nobody can hear the strings and the room for half a second.
    let top = Math.abs(this.goal);
    for (let j = 0; j < count; j += 4) top = Math.max(top, Math.abs(left[j]));
    this.still = top < 3e-5 ? this.still + count / rate : 0;
    if (this.still > 0.5) this.rest();
  }

  /** Stop all the movement. */
  rest() {
    this.q.fill(0);
    this.p.fill(0);
    for (const { twist } of this.strings) for (const m of twist) { m.q = 0; m.p = 0; }
    for (const e of this.room) { e.buf.fill(0); e.low = 0; }
    // The bow: its speed, its press, and its direction.
    this.speed = 0;
    this.press = 0;
    this.way = 0;
    this.bite = BITE;
    this.slips = false;
    // What the helper hand heard.
    this.listened = 0;
    this.heard = 0;
    this.plucks = 0;
    this.pluckTime = 0;
    // The fingers: the place that the finger wants, its place now, and how much it holds the string.
    this.want ??= 0;
    this.at ??= 0;
    this.shown = -1;
    this.hold = 0;
    this.noteAge = 0;
    this.oldHold = 0;
    this.oldTime = 0;
    this.bowPush = 0;
    this.fingerPush = 0;
    this.oldPush = 0;
    // True when nothing moves. Then there is nothing to compute.
    this.still = 0;
    this.quiet = true;
  }
}
