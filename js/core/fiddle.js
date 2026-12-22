// The violin and the đàn cò for the ears: it starts the audio worklet and sends it the bow and the fingers. The rules
// of the sound are in js/logic/bow.js. A browser with no audio worklet uses the bowed sound of the keyboard.

import { audio, instruments } from './sound.js';

const LOUD = 0.9;
let loading = null;
// True when the device is slow. Then each new instrument starts with fewer resonances.
let light = false;

function load(ctx) {
  if (!loading) {
    loading = ctx.audioWorklet
      ? ctx.audioWorklet.addModule(new URL('./fiddle-worklet.js', import.meta.url)).then(() => true, () => false)
      : Promise.resolve(false);
  }
  return loading;
}

/** The simple sound for a browser with no audio worklet. */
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
 * Take an instrument. It starts to load at once, and it is ready for the first touch.
 * @param {string} name violin or co (see FIDDLES in js/logic/bow.js)
 * @param {(levels: number[]) => void} [onLevels] gets the movement of each string while the strings sound
 */
export function openFiddle(name, onLevels) {
  let line = null;
  let gain = null;
  let part = 1;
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
          const node = new AudioWorkletNode(ctx, 'fiddle', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { name, light } });
          gain = ctx.createGain();
          gain.gain.value = LOUD * part;
          node.connect(gain).connect(ctx.destination);
          node.port.onmessage = ({ data }) => {
            if (data.light) light = true;
            else if (!closed) onLevels?.(data.levels);
          };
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
    /** Put the finger on a note (a MIDI number). It can be between two notes. */
    finger: (midi) => send({ finger: midi }),
    /** The speed of the bow in meters each second. The sign is the direction. */
    bow: (speed) => send({ bow: speed }),
    /** Pluck a note with a fingertip. */
    pluck: (midi) => send({ pluck: midi }),
    /** How loud the instrument is, from 0 to 1. Instruments that play together are softer, so the sum stays clean. */
    loud(value) {
      part = value;
      gain?.gain.setTargetAtTime(LOUD * part, gain.context.currentTime, 0.08);
    },
    /** Take the bow away. The strings ring, and then the instrument stops. */
    close() {
      if (closed) return;
      closed = true;
      send({ bow: 0, close: true });
    },
  };
}

// The recordings of the studio play on their own instruments, so the child can play at the same time. The bow changes
// its direction for each note.
const players = [];
export function playFiddle(name, { m, v = 0.25, p = false }, ms = 400) {
  const now = performance.now();
  const mine = players.filter((x) => x.name === name);
  // Two notes that follow each other are on the same instrument.
  let one = mine.find((x) => Math.abs(x.end - now) < 60) || mine.find((x) => x.end < now);
  if (!one) {
    if (mine.length >= 2) one = mine[0];
    else { one = { name, fiddle: openFiddle(name), end: 0, way: 1, timer: 0, rest: 0 }; players.push(one); }
  }
  clearTimeout(one.timer);
  clearTimeout(one.rest);
  one.end = now + ms;
  if (p) one.fiddle.pluck(m);
  else {
    one.way = -one.way;
    one.fiddle.finger(m);
    one.fiddle.bow(one.way * v);
    one.timer = setTimeout(() => one.fiddle.bow(0), ms);
  }
  // After a rest, the instrument goes away.
  one.rest = setTimeout(() => { one.fiddle.close(); players.splice(players.indexOf(one), 1); }, ms + 6000);
}
