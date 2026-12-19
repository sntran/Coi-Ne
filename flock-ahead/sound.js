// Small sounds, made in the browser: no files to load, and they work offline.
// The browser lets a page make sound only after a touch, so `wake` comes from the
// first touch.

let ctx = null;
let out = null;

export function wake() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ctx = new A();
    out = ctx.createGain();
    out.gain.value = 0.32;
    out.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
}

function tone(freq, start, length, { to = freq, type = "sine", level = 1 } = {}) {
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(level, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + length + 0.02);
}

// A new bird: two bright chirps that go up.
export function join() {
  tone(1900, 0, 0.09, { to: 2600 });
  tone(2300, 0.11, 0.12, { to: 3200 });
}

// A tap on a bird: one short chirp, a little different each time.
export function chirp() {
  const f = 2100 + Math.random() * 700;
  tone(f, 0, 0.07, { to: f * 1.25, level: 0.7 });
}

// The guess is set: a soft click.
export function swipe() {
  tone(660, 0, 0.06, { to: 880, type: "triangle", level: 0.35 });
}

// The road went the other way: a soft low note, not a loud "wrong".
export function miss() {
  tone(420, 0, 0.18, { to: 330, type: "triangle", level: 0.3 });
}

// A bump: the flock flaps.
export function flap(strength) {
  tone(160, 0, 0.12, { to: 90, type: "triangle", level: 0.25 * strength });
}
