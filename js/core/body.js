// The camera and the body tracker for the body games (Trò chơi vận động).
//
// The body tracker is MediaPipe Pose (Apache License 2.0), in vendor/mediapipe/. It finds 33 points
// on each body in the camera picture. It runs on the device: the pictures do not go to a server,
// and the app does not keep them. The rules that use the points are in js/logic/body.js.
//
// The files of the tracker are big (about 20 MB). The service worker keeps them after the first
// use, so the body games work offline after one time with the network.

import { MAX_PLAYERS } from '../logic/body.js';
import { cameraReason } from '../logic/camera.js';

const BASE = 'vendor/mediapipe/';
const FILES = ['vision_bundle.mjs', 'vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'pose_landmarker_lite.task'];
// The time between two looks of the tracker. A slow device looks less often.
const LOOK_MS = 66;
const SLOW_LOOK_MS = 110;

let trackerPromise = null;
let tracker = null;
let delegate = '';

/** The camera picture that the tracker needs: the front camera, and a small picture. */
export const CAMERA = { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } };

const url = (file) => new URL(`${BASE}${file}`, location.href).href;

/**
 * Download the files of the tracker, and tell the progress (0 to 1). The service worker keeps them.
 * Files that are in the cache come at once.
 */
async function prefetch(onProgress) {
  const sizes = FILES.map(() => 0);
  const done = FILES.map(() => 0);
  const tell = () => {
    const total = sizes.reduce((a, b) => a + b, 0);
    if (total > 0) onProgress?.(Math.min(1, done.reduce((a, b) => a + b, 0) / total));
  };
  await Promise.all(FILES.map(async (file, i) => {
    const res = await fetch(url(file));
    if (!res.ok) throw new Error(`${file}: ${res.status}`);
    sizes[i] = Number(res.headers.get('content-length')) || 0;
    if (!res.body || !sizes[i]) {
      await res.arrayBuffer();
      return;
    }
    const reader = res.body.getReader();
    for (;;) {
      const { done: end, value } = await reader.read();
      if (end) break;
      done[i] += value.length;
      tell();
    }
  }));
  onProgress?.(1);
}

async function makeTracker(delegates) {
  const { FilesetResolver, PoseLandmarker } = await import(url('vision_bundle.mjs'));
  const files = await FilesetResolver.forVisionTasks(new URL(BASE, location.href).href.replace(/\/$/, ''));
  let error = null;
  for (const d of delegates) {
    try {
      const t = await PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: url('pose_landmarker_lite.task'), delegate: d },
        runningMode: 'VIDEO',
        numPoses: MAX_PLAYERS,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      delegate = d;
      return t;
    } catch (e) {
      error = e;
    }
  }
  throw error || new Error('no tracker');
}

/**
 * Load the tracker one time. The games use the same tracker.
 * It runs on the CPU first, as in Flock Ahead: the GPU path of some tablets starts well, but then
 * fails or finds nothing.
 */
function loadTracker(onProgress) {
  trackerPromise ||= (async () => {
    await prefetch(onProgress);
    tracker = await makeTracker(['CPU', 'GPU']);
    return tracker;
  })().catch((e) => {
    trackerPromise = null;
    throw e;
  });
  return trackerPromise;
}

/** The permission for the camera: a PermissionStatus with `state` and `onchange`, or null when the browser does not tell. */
export async function cameraPermission() {
  try {
    return await navigator.permissions.query({ name: 'camera' });
  } catch {
    return null;
  }
}

/** Open the front camera. The error has a reason (see cameraReason) and a short detail for the parent. */
async function openCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw Object.assign(new Error('no camera'), { reason: cameraReason({ supported: false }), detail: 'no getUserMedia' });
  }
  const start = performance.now();
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: false, video: CAMERA });
  } catch (e) {
    const took = performance.now() - start;
    const name = e?.name || '';
    const permission = (await cameraPermission())?.state || 'unknown';
    throw Object.assign(new Error(name || 'camera'), {
      reason: cameraReason({ name, permission, took }),
      detail: [name, e?.message].filter(Boolean).join(': '),
    });
  }
}

/**
 * Open the camera for a moment, and close it again. The parent uses this in the settings.
 * @returns {Promise<{ok: boolean, reason?: string, detail?: string}>}
 */
export async function testCamera() {
  try {
    const stream = await openCamera();
    stream.getTracks().forEach((t) => t.stop());
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e.reason, detail: e.detail };
  }
}

/**
 * Start the camera and the tracker.
 * @param {object} options
 * @param {HTMLVideoElement} options.video the video element that shows the camera
 * @param {MediaStream} [options.opened] a camera that is open already (see camera-button.js)
 * @param {(state: {status: string, progress?: number}) => void} options.onStatus
 *   'camera' (opens the camera), 'ask' (the browser asks the person), 'loading' (with progress), 'on',
 *   or an error: 'blocked', 'denied', 'unsupported', 'none', 'busy', 'offline' (the files are not in the cache, and there is no network),
 *   'failed' (the tracker does not start on this device)
 * @param {(look: {poses: object[][], w: number, h: number, now: number}) => void} options.onLook
 *   the poses of each look of the tracker: lists of 33 points with x and y from 0 to 1
 * @returns {() => void} stop: the camera turns off
 */
export function startBody({ video, opened, onStatus, onLook }) {
  let stopped = false;
  let stream = null;
  let answered = false;
  let timer = 0;

  // The browser checks of the site (tools/browser/) give test poses here, in place of the camera.
  const fake = globalThis.__coineFakeBody;
  if (fake) {
    onStatus({ status: 'on' });
    const look = () => {
      if (stopped) return;
      const r = fake.look(performance.now());
      onLook({ poses: r.poses, w: r.w, h: r.h, now: performance.now() });
      timer = setTimeout(look, LOOK_MS);
    };
    timer = setTimeout(look, 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }

  (async () => {
    onStatus({ status: 'camera' });
    cameraPermission().then((p) => {
      if (p?.state === 'prompt' && !opened && !stopped && !answered) onStatus({ status: 'ask' });
    });
    try {
      stream = opened || await openCamera();
      answered = true;
    } catch (e) {
      answered = true;
      if (!stopped) onStatus({ status: e.reason });
      return;
    }
    if (stopped) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    video.play().catch(() => {});
    onStatus({ status: 'loading', progress: 0 });
    let t;
    try {
      t = await loadTracker((p) => {
        if (!stopped) onStatus({ status: 'loading', progress: p });
      });
    } catch {
      if (!stopped) onStatus({ status: navigator.onLine === false ? 'offline' : 'failed' });
      return;
    }
    if (stopped) return;
    onStatus({ status: 'on' });
    let lastFrame = -1;
    let errors = 0;
    let wait = LOOK_MS;
    const look = () => {
      if (stopped) return;
      timer = setTimeout(look, wait);
      // A hidden page (the screen is off, or another app is open) does not use the camera.
      const visible = document.visibilityState === 'visible';
      stream.getVideoTracks().forEach((track) => { track.enabled = visible; });
      if (!visible || video.readyState < 2 || video.currentTime === lastFrame) return;
      lastFrame = video.currentTime;
      const start = performance.now();
      try {
        const r = tracker.detectForVideo(video, start);
        errors = 0;
        const took = performance.now() - start;
        wait = took > 45 ? SLOW_LOOK_MS : LOOK_MS;
        onLook({ poses: r.landmarks || [], w: video.videoWidth, h: video.videoHeight, now: performance.now() });
      } catch {
        // A tracker that fails again and again: try the other kind one time.
        if (++errors === 5) {
          makeTracker([delegate === 'CPU' ? 'GPU' : 'CPU']).then((next) => {
            try { tracker.close(); } catch { /* The old tracker is gone. */ }
            tracker = next;
            trackerPromise = Promise.resolve(next);
            errors = 0;
          }).catch(() => {});
        }
      }
    };
    look();
  })();

  return () => {
    stopped = true;
    clearTimeout(timer);
    stream?.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  };
}
