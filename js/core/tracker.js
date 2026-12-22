// The body tracker (MediaPipe Pose) for the body games. This file runs in a worker
// (tracker-worker.js), or in the page when the browser cannot run the tracker in a worker.
//
// A look for more bodies than the tracker follows now takes about 45 % more time, because it must
// search all the picture. So there is a tracker for each number of bodies: the tracker for one body
// follows one child quickly. From time to time, one more tracker searches all the picture for a new
// child (see nextLook in js/logic/body.js). The search uses each picture alone: a tracker that starts
// from an old place gives wrong points for a moment.

import { MAX_PLAYERS, nextLook, afterLook } from '../logic/body.js';

const MODEL = 'pose_landmarker_lite.task';
// A tracker that fails this many times, one after the other, changes to the other kind.
const MAX_ERRORS = 5;

/**
 * Load the tracker.
 * It runs on the CPU first, as in Flock Ahead: the GPU path of some tablets starts well, but then
 * fails or finds nothing.
 * @param {string} base the address of the folder vendor/mediapipe/
 * @returns {Promise<{look: (image, at: number) => object[][]|null}>} look gives the bodies in the
 *   picture, or null when this look failed.
 */
export async function createTracker(base) {
  const { FilesetResolver, PoseLandmarker } = await import(`${base}vision_bundle.mjs`);
  const files = await FilesetResolver.forVisionTasks(base.replace(/\/$/, ''));
  let kind = 'CPU';
  // trackers[0] searches all the picture. trackers[n] follows n bodies.
  let trackers = [];
  let state = { bodies: 0, searchAt: 0 };
  let errors = 0;
  let time = 0;

  const make = (n) => PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: `${base}${MODEL}`, delegate: kind },
    runningMode: n === 0 ? 'IMAGE' : 'VIDEO',
    numPoses: n || MAX_PLAYERS,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  async function load(next) {
    for (const t of trackers) {
      try { t?.close(); } catch { /* The old tracker is gone. */ }
    }
    kind = next;
    trackers = [];
    state = { bodies: 0, searchAt: 0 };
    trackers[0] = await make(0);
    trackers[1] = await make(1);
  }

  try {
    await load('CPU');
  } catch {
    await load('GPU');
  }

  return {
    async look(image, at) {
      // The tracker needs a time that goes up from look to look.
      time = Math.max(at, time + 1);
      const n = nextLook(state, at);
      try {
        trackers[n] ||= await make(n);
        const found = (n === 0 ? trackers[0].detect(image) : trackers[n].detectForVideo(image, time)).landmarks || [];
        state = afterLook(state, n, found.length, at);
        errors = 0;
        return found.map((body) => body.map(({ x, y, visibility }) => ({ x, y, visibility })));
      } catch {
        errors++;
        if (errors === MAX_ERRORS) await load(kind === 'CPU' ? 'GPU' : 'CPU');
        return null;
      }
    },
  };
}
