// Short sounds made with the Web Audio API. The site uses no sound files from other sources.

let ctx = null;

export function unlockSound() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq, start, dur, { type = 'sine', gain = 0.18, slide = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  /** A soft tap. */
  tap() { tone(660, 0, 0.08, { type: 'triangle', gain: 0.08 }); },
  /** A happy sound for a correct answer. */
  happy() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.28, { type: 'triangle', gain: 0.14 }));
  },
  /** A longer sound for a star. */
  star() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => tone(f, i * 0.1, 0.4, { type: 'sine', gain: 0.14 }));
  },
  /** A small pop when a color fills an area. */
  pop() { tone(420, 0, 0.12, { type: 'sine', gain: 0.14, slide: 1.8 }); },
  /** A pebble falls into a square. */
  pebble() { tone(900, 0, 0.07, { type: 'triangle', gain: 0.1, slide: 0.6 }); },
  /** A card turns over. */
  flip() { tone(300, 0, 0.12, { type: 'sine', gain: 0.1, slide: 1.6 }); },
  /** A shape snaps into its place. */
  snap() { tone(700, 0, 0.06, { type: 'square', gain: 0.05 }); tone(1050, 0.06, 0.1, { type: 'triangle', gain: 0.1 }); },
  /** A ball goes up. */
  up() { tone(300, 0, 0.35, { type: 'sine', gain: 0.1, slide: 2.2 }); },
  /** A ball comes down. */
  down() { tone(660, 0, 0.3, { type: 'sine', gain: 0.1, slide: 0.45 }); },
};

// Sounds of the musical instruments. The notes use the Vietnamese five-note scale
// (hò, xự, xang, xê, cống), close to C, D, F, G, and A.

export const SCALE = [261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 784.0, 880.0, 1046.5];

function noiseBuffer(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function envelope(g, t0, attack, peak, decay) {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
}

export const instruments = {
  /** Đàn t'rưng: a bamboo tube. A short and woody sound. level is the loudness: 1 is a normal hit. */
  trung(freq, level = 1) {
    if (!ctx) return;
    const t0 = ctx.currentTime;
    for (const [mult, gain] of [[1, 0.3], [2.76, 0.06], [5.4, 0.02]]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      envelope(g, t0, 0.005, gain * level, mult === 1 ? 0.7 : 0.2);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.9);
    }
  },
  /** Trống: the skin of the drum. */
  drum() {
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.setValueAtTime(130, t0);
    osc.frequency.exponentialRampToValueAtTime(48, t0 + 0.45);
    envelope(g, t0, 0.005, 0.6, 0.5);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.6);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.1);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    const ng = ctx.createGain();
    envelope(ng, t0, 0.002, 0.2, 0.08);
    src.connect(f).connect(ng).connect(ctx.destination);
    src.start(t0);
  },
  /** Trống: the wooden rim of the drum. A short "cắc" sound. */
  rim() {
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.06);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2200;
    f.Q.value = 3;
    const g = ctx.createGain();
    envelope(g, t0, 0.001, 0.5, 0.05);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t0);
    tone(1500, 0, 0.05, { type: 'square', gain: 0.03 });
  },
  /** Sáo trúc: the flute. The sound lasts until stop() is called. */
  flute(freq) {
    if (!ctx) return { stop() {} };
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.5;
    const vibGain = ctx.createGain();
    vibGain.gain.value = freq * 0.012;
    vib.connect(vibGain).connect(osc.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.2, t0 + 0.08);
    const breath = ctx.createBufferSource();
    breath.buffer = noiseBuffer(2);
    breath.loop = true;
    const bf = ctx.createBiquadFilter();
    bf.type = 'bandpass';
    bf.frequency.value = freq * 2;
    const bg = ctx.createGain();
    bg.gain.value = 0.015;
    breath.connect(bf).connect(bg).connect(ctx.destination);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    vib.start(t0);
    breath.start(t0);
    return {
      stop() {
        const t1 = ctx.currentTime;
        g.gain.cancelScheduledValues(t1);
        g.gain.setValueAtTime(g.gain.value, t1);
        g.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.12);
        bg.gain.setValueAtTime(0.0001, t1 + 0.1);
        osc.stop(t1 + 0.15);
        vib.stop(t1 + 0.15);
        breath.stop(t1 + 0.15);
      },
    };
  },
  /** Đàn bầu: pluck the string. bend(ratio) changes the pitch while the string sounds. */
  bau(freq) {
    if (!ctx) return { bend() {} };
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2400, t0);
    f.frequency.exponentialRampToValueAtTime(500, t0 + 1.5);
    const g = ctx.createGain();
    envelope(g, t0, 0.01, 0.2, 2.2);
    osc.connect(f).connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 2.4);
    return {
      bend(ratio) {
        osc.frequency.setTargetAtTime(freq * ratio, ctx.currentTime, 0.05);
      },
    };
  },
};

/** The sound output of the page, or null before the first touch. */
export function audio() {
  return ctx;
}

/** True when the device can play the sounds of the games. */
export function hasSound() {
  return Boolean(ctx);
}

/**
 * The call of a goat: "beee". A buzzy tone that shakes fast, like the voice of a goat.
 * @param {number} gain the loudness, from 0 to 1
 * @param {number} pan from -1 (left) to 1 (right)
 */
export function bleat(gain = 0.5, pan = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const dur = 0.55;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(470, t0);
  osc.frequency.linearRampToValueAtTime(420, t0 + dur);
  // The fast shake of the voice.
  const shake = ctx.createOscillator();
  shake.frequency.value = 11;
  const shakeDepth = ctx.createGain();
  shakeDepth.gain.value = 0.5;
  const amp = ctx.createGain();
  amp.gain.value = 0.5;
  shake.connect(shakeDepth).connect(amp.gain);
  const nose = ctx.createBiquadFilter();
  nose.type = 'bandpass';
  nose.frequency.value = 1300;
  nose.Q.value = 1.4;
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 3200;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.001, 0.9 * gain), t0 + 0.06);
  g.gain.setValueAtTime(0.9 * gain, t0 + dur - 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let out = g;
  if (ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    g.connect(p);
    out = p;
  }
  osc.connect(amp).connect(nose).connect(soft).connect(g);
  out.connect(ctx.destination);
  osc.start(t0);
  shake.start(t0);
  osc.stop(t0 + dur + 0.05);
  shake.stop(t0 + dur + 0.05);
}

// Plucked strings (the đàn tranh and the guitar) with the Karplus-Strong method: a short noise
// goes around a loop and becomes softer and rounder each time. The sound is computed one time for
// each note and kept.
const plucks = new Map();
function pluckBuffer(freq, bright, seconds) {
  const key = `${freq.toFixed(2)}:${bright}`;
  if (plucks.has(key)) return plucks.get(key);
  const sr = ctx.sampleRate;
  const period = Math.max(2, Math.round(sr / freq + 0.5));
  const n = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(1, n, sr);
  const out = buf.getChannelData(0);
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  let idx = 0;
  let last = 0;
  for (let i = 0; i < n; i++) {
    const cur = ring[idx];
    const nxt = ring[(idx + 1) % period];
    out[i] = cur;
    // bright near 1 keeps more of the high sound; the average makes the string softer.
    const avg = 0.5 * (cur + nxt);
    ring[idx] = 0.996 * (bright * avg + (1 - bright) * (0.5 * (avg + last)));
    last = avg;
    idx = (idx + 1) % period;
  }
  // Each new value is the average of this sample and the next one, so the loop is half a sample
  // shorter than the ring. playbackRate corrects the pitch.
  const value = { buf, rate: freq / (sr / (period - 0.5)) };
  plucks.set(key, value);
  return value;
}

function playPluck(freq, { bright, seconds, gain, delay = 0, pan = 0 }) {
  if (!ctx) return;
  const { buf, rate } = pluckBuffer(freq, bright, seconds);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const g = ctx.createGain();
  const t0 = ctx.currentTime + delay;
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  let out = src.connect(g);
  if (ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    out = out.connect(p);
  }
  out.connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + seconds + 0.05);
}

function noiseHit(t0, { type, freq, q = 1, gain, decay }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(decay + 0.05);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  envelope(g, t0, 0.002, gain, decay);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0);
}

function drop(t0, from, to, dur, gain, type = 'sine') {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  envelope(g, t0, 0.003, gain, dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// The pads of the drum set. level is the loudness, from 0 to 1.
const KIT = {
  kick(t0, level) { drop(t0, 150, 42, 0.42, 0.9 * level); noiseHit(t0, { type: 'lowpass', freq: 1200, gain: 0.15 * level, decay: 0.02 }); },
  snare(t0, level) { noiseHit(t0, { type: 'bandpass', freq: 1900, q: 0.7, gain: 0.5 * level, decay: 0.2 }); drop(t0, 200, 150, 0.12, 0.25 * level, 'triangle'); },
  hihat(t0, level) { noiseHit(t0, { type: 'highpass', freq: 7500, gain: 0.22 * level, decay: 0.06 }); },
  crash(t0, level) { noiseHit(t0, { type: 'highpass', freq: 4500, gain: 0.3 * level, decay: 1.4 }); noiseHit(t0, { type: 'bandpass', freq: 9000, q: 0.5, gain: 0.15 * level, decay: 0.8 }); },
  tomHigh(t0, level) { drop(t0, 240, 160, 0.3, 0.6 * level); },
  tomLow(t0, level) { drop(t0, 150, 95, 0.42, 0.7 * level); },
};

Object.assign(instruments, {
  /** Đàn tranh: a bright plucked string. */
  tranh(freq) {
    playPluck(freq, { bright: 0.92, seconds: 2.4, gain: 0.45 });
  },
  /** The guitar: plucked strings. A strum plays the notes one after the other, a little apart. */
  guitar(freqs, gap = 0.028, level = 1) {
    const list = Array.isArray(freqs) ? freqs : [freqs];
    list.forEach((f, i) => playPluck(f, { bright: 0.6, seconds: 2.2, gain: 0.32 * level, delay: i * gap, pan: (i / Math.max(1, list.length - 1) - 0.5) * 0.4 }));
  },
  /** The keyboard: a tone like a piano. The high parts end sooner than the low parts. */
  piano(freq) {
    if (!ctx) return;
    const t0 = ctx.currentTime;
    [[1, 0.22, 1.8], [2, 0.1, 1.1], [3, 0.05, 0.7], [4, 0.025, 0.45]].forEach(([mult, gain, decay]) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      const g = ctx.createGain();
      envelope(g, t0, 0.004, gain, decay);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + decay + 0.05);
    });
    noiseHit(t0, { type: 'bandpass', freq: freq * 4, q: 1, gain: 0.03, decay: 0.03 });
  },
  /** One pad of the drum set. */
  kit(pad, level = 1) {
    if (!ctx || !KIT[pad]) return;
    KIT[pad](ctx.currentTime, level);
  },
});

// The sounds of the keyboard. Each sound returns { stop() }: a key sounds while the finger is on it.
// piano: a tone that becomes softer by itself, and stops soon after the finger goes up.
// organ: a full tone that stays the same until the finger goes up.
// musicbox: a small bright bell that rings after the finger goes up.
// strings: a soft bowed tone with a slow start and a small shake (vibrato).
export const KEY_SOUNDS = ['piano', 'organ', 'musicbox', 'strings'];

function voice(freq, parts, { attack = 0.005, release = 0.12, gain = 0.2, type = 'sine', vibrato = 0, filter = 0, ring = false } = {}) {
  if (!ctx) return { stop() {} };
  const t0 = ctx.currentTime;
  // Low notes are louder to the ear when they are a little stronger; high notes a little softer.
  const level = gain * Math.min(1.4, Math.max(0.55, Math.sqrt(262 / freq)));
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.exponentialRampToValueAtTime(level, t0 + attack);
  let last = out;
  if (filter) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = Math.min(12000, freq * filter);
    out.connect(f);
    last = f;
  }
  last.connect(ctx.destination);
  const oscs = [];
  let vib = null;
  if (vibrato) {
    vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    vib.start(t0 + 0.25);
  }
  let longest = 0;
  for (const [mult, g, decay] of parts) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq * mult;
    if (vib) {
      const depth = ctx.createGain();
      depth.gain.value = freq * mult * vibrato;
      vib.connect(depth).connect(osc.frequency);
    }
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(g, t0);
    // A part with a decay becomes softer by itself; a part with no decay stays.
    if (decay) pg.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    longest = Math.max(longest, decay || 0);
    osc.connect(pg).connect(out);
    osc.start(t0);
    oscs.push(osc);
  }
  let stopped = false;
  const end = (at) => {
    for (const o of oscs) o.stop(at);
    if (vib) vib.stop(at);
  };
  // A sound that ends by itself stops its parts when it is silent.
  if (longest && ring) end(t0 + longest + 0.1);
  return {
    stop() {
      if (stopped || ring) return;
      stopped = true;
      const t1 = ctx.currentTime;
      if (out.gain.cancelAndHoldAtTime) out.gain.cancelAndHoldAtTime(t1);
      else {
        out.gain.cancelScheduledValues(t1);
        out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t1);
      }
      out.gain.exponentialRampToValueAtTime(0.0001, t1 + release);
      end(t1 + release + 0.05);
    },
  };
}

const KEYS = {
  piano: (f) => voice(f, [[1, 0.55, 2.6], [2, 0.22, 1.4], [3, 0.1, 0.8], [4, 0.05, 0.5], [5.02, 0.02, 0.3]], { attack: 0.004, release: 0.18 }),
  organ: (f) => voice(f, [[0.5, 0.25], [1, 0.45], [2, 0.3], [3, 0.12], [4, 0.1], [6, 0.05]], { attack: 0.02, release: 0.08, gain: 0.13 }),
  musicbox: (f) => voice(f * 2, [[1, 0.6, 1.3], [3.01, 0.12, 0.4], [5.4, 0.05, 0.15]], { attack: 0.002, gain: 0.18, ring: true }),
  strings: (f) => voice(f, [[1, 0.4], [1.004, 0.3]], { attack: 0.18, release: 0.35, gain: 0.12, type: 'sawtooth', vibrato: 0.006, filter: 5 }),
};

/** Play a key of the keyboard with a sound of KEY_SOUNDS. Returns { stop() }. */
instruments.key = (sound, freq) => (KEYS[sound] || KEYS.piano)(freq);

/** The sounds of the last evening of the year: the fire and the fireworks. They are soft, so that no child gets a fright. */
export const sparks = {
  /** A rocket goes up. */
  rocket() { tone(420, 0, 0.62, { type: 'sine', gain: 0.045, slide: 3.4 }); },
  /** A firework opens: a deep soft sound, and then small sparks. level: from 0 to 1. */
  boom(level = 1) {
    if (!ctx) return;
    const t0 = ctx.currentTime;
    drop(t0, 120, 38, 0.6, 0.42 * level);
    noiseHit(t0, { type: 'lowpass', freq: 700, gain: 0.2 * level, decay: 0.35 });
    for (let k = 0; k < 9; k++) noiseHit(t0 + 0.35 + Math.random() * 0.9, { type: 'highpass', freq: 5200, gain: 0.05 * level, decay: 0.03 + Math.random() * 0.03 });
  },
  /** The wood of a fire. */
  crackle(level = 1) {
    if (!ctx) return;
    for (let k = 0; k < 3; k++) noiseHit(ctx.currentTime + Math.random() * 0.5, { type: 'bandpass', freq: 1400 + Math.random() * 2400, q: 2, gain: 0.09 * level, decay: 0.02 + Math.random() * 0.03 });
  },
  /** The water boils. */
  bubble() { tone(260 + Math.random() * 240, 0, 0.09, { type: 'sine', gain: 0.05, slide: 1.9 }); },
};
