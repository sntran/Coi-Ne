// The hand in the air: the front camera and MediaPipe hand tracking.
//
// The camera picture stays in the tablet: the tracker runs here, in the page, and finds
// the hand in each picture. Nothing is kept and nothing is sent. The files of the tracker
// (about 22 MB) come from this site, and the service worker keeps them for the car.
//
// Some times each second, the place of the hand goes to waves.js, which decides when the
// hand made a wave. The camera starts at the first touch, so that the question of the
// browser comes as a step of the play. With no camera, no permission, or a tracker that
// does not start, the game goes on with swipes only.

import { makeWaves } from "./waves.js";

const EVERY = 100; // milliseconds between two looks at the camera

// state: an object that this function keeps up to date, so the screen can show the camera:
// status is "asking", "loading", "on", "no camera" or "no tracker".
export async function startHands({ onWave, onHand, state = {} }) {
  Object.assign(state, { status: "off", seen: false, x: 0.5, y: 0.5, looks: 0, trail: [] });
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return state;
  let stream;
  try {
    state.status = "asking";
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 15 } },
      audio: false,
    });
  } catch {
    state.status = "no camera";
    return state;
  }
  const video = document.createElement("video");
  state.video = video; // main.js shows it small, as a mirror, so the child sees what the camera sees
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  try {
    await video.play();
  } catch {}

  // The tracker runs on the CPU first: at 10 looks each second a small picture is fast
  // there, and the GPU path of some tablets starts well but then fails or finds nothing.
  let tracker = null;
  let make = null;
  try {
    state.status = "loading";
    const { FilesetResolver, HandLandmarker } = await import("./mediapipe/vision_bundle.mjs");
    const files = await FilesetResolver.forVisionTasks(new URL("./mediapipe", location.href).href);
    make = async (delegates) => {
      for (const delegate of delegates) {
        try {
          const t = await HandLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath: new URL("./mediapipe/hand_landmarker.task", location.href).href, delegate },
            runningMode: "VIDEO",
            numHands: 2,
            minHandDetectionConfidence: 0.5,
            minHandPresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
          state.delegate = delegate;
          return t;
        } catch (e) {
          state.error = String((e && e.message) || e).slice(0, 80);
        }
      }
      return null;
    };
    tracker = await make(["CPU", "GPU"]);
  } catch (e) {
    state.error = String((e && e.message) || e).slice(0, 80);
  }
  if (!tracker) {
    for (const t of stream.getTracks()) t.stop();
    state.status = "no tracker";
    return state;
  }

  const waves = makeWaves(onWave);
  state.status = "on";
  let lastFrame = -1;
  let following = null;
  let errors = 0;
  let switching = false;
  function look() {
    setTimeout(look, EVERY);
    // A hidden page (the screen off, another app) does not use the camera.
    const visible = document.visibilityState === "visible";
    for (const t of stream.getVideoTracks()) t.enabled = visible;
    if (!visible || video.readyState < 2 || video.currentTime === lastFrame) return;
    lastFrame = video.currentTime;
    const now = performance.now();
    let hand = null;
    if (switching) return;
    try {
      const r = tracker.detectForVideo(video, now);
      errors = 0;
      // The middle of each palm: the wrist and the bases of the four fingers. The camera
      // sees the child from the front: its left is the child's right.
      const palms = (r.landmarks || []).map((lm) => {
        let x = 0;
        let y = 0;
        for (const i of [0, 5, 9, 13, 17]) {
          x += lm[i].x;
          y += lm[i].y;
        }
        const size = Math.hypot(lm[0].x - lm[9].x, lm[0].y - lm[9].y);
        return { x: 1 - x / 5, y: y / 5, size };
      });
      // With two hands in the picture, keep to the hand of the last look; else the biggest
      // hand (the nearest one). A jump from one hand to the other is no wave.
      if (palms.length) {
        hand = following
          ? palms.reduce((a, p) => (Math.hypot(p.x - following.x, p.y - following.y) < Math.hypot(a.x - following.x, a.y - following.y) ? p : a))
          : palms.reduce((a, p) => (p.size > a.size ? p : a));
      }
    } catch (e) {
      // A tracker that fails on each picture: start the other kind once.
      state.error = String((e && e.message) || e).slice(0, 80);
      if (++errors >= 5 && !switching) {
        switching = true;
        const other = state.delegate === "CPU" ? ["GPU"] : ["CPU"];
        make(other).then((t) => {
          if (t) {
            try {
              tracker.close();
            } catch {}
            tracker = t;
          }
          errors = 0;
          switching = false;
        });
      }
      return;
    }
    following = hand;
    state.looks++;
    state.seen = !!hand;
    // The last places, for the play-tests.
    state.trail.push(hand ? [+(now / 1000).toFixed(2), +hand.x.toFixed(2), +hand.y.toFixed(2)] : [+(now / 1000).toFixed(2)]);
    if (state.trail.length > 40) state.trail.shift();
    if (hand) {
      state.x = hand.x;
      state.y = hand.y;
    }
    waves.see(hand, now / 1000);
    waves.tick(now / 1000);
    onHand(hand);
  }
  look();
  return state;
}
