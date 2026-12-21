// The dance music of Bé làm tượng: a short tune with drums, made in the browser. It plays again and
// again until stop(). The tunes are in js/logic/freeze.js.

import { instruments } from './sound.js';
import { DANCE_TUNES, DANCE_DRUMS, DANCE_STEP_MS } from '../logic/freeze.js';

const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

/**
 * Start the music.
 * @param {number} index the number of the tune
 * @returns {{stop: () => void}}
 */
export function startDance(index = 0) {
  const tune = DANCE_TUNES[index % DANCE_TUNES.length];
  let step = 0;
  const play = () => {
    const i = step % tune.length;
    for (const pad of DANCE_DRUMS[i]) instruments.kit(pad, pad === 'hihat' ? 0.3 : 0.65);
    // A low note on the first beat of each half, and the tune over it.
    if (i % 8 === 0) instruments.piano(freq(i === 0 ? 48 : 55));
    if (tune[i] !== null) instruments.piano(freq(tune[i]));
    step++;
  };
  play();
  const timer = setInterval(play, DANCE_STEP_MS);
  return {
    stop() {
      clearInterval(timer);
    },
  };
}
