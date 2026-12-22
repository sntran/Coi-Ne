// The violin for the ears: it starts the audio worklet and sends it the bow and the fingers. The rules of the sound
// are in js/logic/bow.js. A browser with no audio worklet uses the bowed sound of the keyboard.

import { audio, instruments } from './sound.js';

const LOUD = 0.9;
let loading = null;

function load(ctx) {
  if (!loading) {
    loading = ctx.audioWorklet
      ? ctx.audioWorklet.addModule(new URL('./violin-worklet.js', import.meta.url)).then(() => true, () => false)
      : Promise.resolve(false);
  }
  return loading;
}

/** The simple violin for a browser with no audio worklet. */
function simple() {
  const freq = (m) => 440 * 2 ** ((m - 69) / 12);
  let midi = 69;
  let sound = null;
  const stop = () => { sound?.stop(); sound = null; };
  return {
    send({ finger, bow, pluck, close }) {
      if (finger != null && finger !== midi) {
        midi = finger;
        if (sound) { stop(); sound = instruments.key('strings', freq(midi)); }
      }
      if (bow != null) {
        if (Math.abs(bow) < 0.01) stop();
        else if (!sound) sound = instruments.key('strings', freq(midi));
      }
      if (pluck != null) { midi = pluck; const p = instruments.key('piano', freq(midi)); setTimeout(() => p.stop(), 250); }
      if (close) stop();
    },
  };
}

/**
 * Take a violin. It starts to load at once, and it is ready for the first touch.
 * @param {(levels: number[]) => void} [onLevels] gets the movement of the four strings while they sound
 */
export function openViolin(onLevels) {
  let line = null;
  let started = false;
  let closed = false;
  let waiting = [];
  function start() {
    const ctx = audio();
    if (started || !ctx) return;
    started = true;
    load(ctx).then((good) => {
      if (good) {
        try {
          const node = new AudioWorkletNode(ctx, 'violin', { numberOfInputs: 0, outputChannelCount: [2] });
          const gain = ctx.createGain();
          gain.gain.value = LOUD;
          node.connect(gain).connect(ctx.destination);
          node.port.onmessage = ({ data }) => { if (!closed) onLevels?.(data); };
          line = { send: (m) => node.port.postMessage(m) };
        } catch {
          line = simple();
        }
      } else line = simple();
      waiting.forEach((m) => line.send(m));
      waiting = [];
    });
  }
  function send(m) {
    start();
    if (line) line.send(m);
    else if (waiting.length < 40) waiting.push(m);
  }
  start();
  return {
    /** Put the finger on a note (a MIDI number). */
    finger: (midi) => send({ finger: midi }),
    /** The speed of the bow in meters each second. The sign is the direction. */
    bow: (speed) => send({ bow: speed }),
    /** Pluck a note with a fingertip. */
    pluck: (midi) => send({ pluck: midi }),
    /** Take the bow away. The strings ring, and then the violin stops. */
    close() {
      if (closed) return;
      closed = true;
      send({ bow: 0, close: true });
    },
  };
}

// The recordings of the studio play on their own violins, so the child can play at the same time. The bow changes
// its direction for each note.
const players = [];
export function playViolin({ m, v = 0.25, p = false }, ms = 400) {
  const now = performance.now();
  // Two notes that follow each other are on the same violin.
  let one = players.find((x) => Math.abs(x.end - now) < 60) || players.find((x) => x.end < now);
  if (!one) {
    if (players.length >= 3) one = players[0];
    else { one = { violin: openViolin(), end: 0, way: 1, timer: 0, rest: 0 }; players.push(one); }
  }
  clearTimeout(one.timer);
  clearTimeout(one.rest);
  one.end = now + ms;
  if (p) one.violin.pluck(m);
  else {
    one.way = -one.way;
    one.violin.finger(m);
    one.violin.bow(one.way * v);
    one.timer = setTimeout(() => one.violin.bow(0), ms);
  }
  // After a rest, the violin goes away.
  one.rest = setTimeout(() => { one.violin.close(); players.splice(players.indexOf(one), 1); }, ms + 6000);
}
