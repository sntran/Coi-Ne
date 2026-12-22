// A violin or a đàn cò in the sound part of the browser (an audio worklet), so that the sound does not stop when the
// screen is busy. js/logic/bow.js computes the sound. js/core/fiddle.js sends the bow and the fingers.
import { Fiddle } from '../logic/bow.js';

const FRAMES_PER_LEVEL = 1024;
// The worklet looks at its own speed each 300 blocks (0.8 seconds). When it needs more than this part of the time, the
// device is slow, and the instrument computes fewer resonances.
const LOOK_BLOCKS = 300;
const TOO_SLOW = 0.45;

class FiddleSound extends AudioWorkletProcessor {
  constructor({ processorOptions: { name, light } }) {
    super();
    this.fiddle = new Fiddle(name, sampleRate);
    if (light) this.fiddle.lighter();
    this.light = light;
    this.count = 0;
    this.blocks = 0;
    this.spent = 0;
    this.open = true;
    this.port.onmessage = ({ data }) => {
      if (data.finger != null) this.fiddle.finger(data.finger);
      if (data.bow != null) this.fiddle.bow(data.bow);
      if (data.pluck != null) this.fiddle.pluck(data.pluck);
      if (data.close) this.open = false;
    };
  }

  process(inputs, [out]) {
    const { fiddle } = this;
    // A quiet instrument does not compute, so it does not use the battery.
    if (fiddle.quiet) return this.open;
    const start = Date.now();
    fiddle.process(out[0], out[1] || out[0]);
    this.spent += Date.now() - start;
    const frames = out[0].length;
    if (++this.blocks === LOOK_BLOCKS) {
      if (!this.light && this.spent / 1000 > TOO_SLOW * ((frames * LOOK_BLOCKS) / sampleRate)) {
        this.light = true;
        fiddle.lighter();
        this.port.postMessage({ light: true });
      }
      this.blocks = 0;
      this.spent = 0;
    }
    this.count += frames;
    if (this.count >= FRAMES_PER_LEVEL || fiddle.quiet) {
      this.count = 0;
      this.port.postMessage({ levels: fiddle.levels() });
    }
    return true;
  }
}

registerProcessor('fiddle', FiddleSound);
