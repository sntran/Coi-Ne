// The violin in the sound part of the browser (an audio worklet), so that the sound does not stop when the screen is
// busy. js/logic/bow.js computes the sound. js/core/violin.js sends the bow and the fingers.
import { Violin } from '../logic/bow.js';

const FRAMES_PER_LEVEL = 1024;

class ViolinSound extends AudioWorkletProcessor {
  constructor() {
    super();
    this.violin = new Violin(sampleRate);
    this.count = 0;
    this.open = true;
    this.port.onmessage = ({ data }) => {
      if (data.finger != null) this.violin.finger(data.finger);
      if (data.bow != null) this.violin.bow(data.bow);
      if (data.pluck != null) this.violin.pluck(data.pluck);
      if (data.close) this.open = false;
    };
  }

  process(inputs, [out]) {
    const { violin } = this;
    // A quiet violin does not compute, so it does not use the battery.
    if (violin.quiet) return this.open;
    violin.process(out[0], out[1] || out[0]);
    this.count += out[0].length;
    if (this.count >= FRAMES_PER_LEVEL || violin.quiet) {
      this.count = 0;
      this.port.postMessage(violin.levels());
    }
    return true;
  }
}

registerProcessor('violin', ViolinSound);
