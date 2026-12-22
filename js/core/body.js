// The camera and the body tracker for the body games (Trò chơi vận động).
//
// The body tracker is MediaPipe Pose (Apache License 2.0), in vendor/mediapipe/. It finds 33 points
// on each body in the camera picture. It runs on the device: the pictures do not go to a server,
// and the app does not keep them. The rules that use the points are in js/logic/body.js.
//
// The files of the tracker are big (about 20 MB). The service worker keeps them after the first
// use, so the body games work offline after one time with the network.
//
// The marks on the screen must follow the hands with no lag. So the tracker runs in a worker
// (tracker-worker.js), and it gets each new camera picture at once. When it is busy, it skips the old
// pictures and takes the newest one.

import { createTracker } from './tracker.js';
import { cameraReason } from '../logic/camera.js';

const BASE = 'vendor/mediapipe/';
const FILES = ['vision_bundle.mjs', 'vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'pose_landmarker_lite.task'];
// With no worker, the tracker stops the page while it looks. Then it looks less often.
const PAGE_LOOK_MS = 66;
const SLOW_PAGE_LOOK_MS = 110;
// The time between two looks of the test bodies.
const FAKE_LOOK_MS = 40;
// A worker that does not answer for this time is broken.
const WORKER_MS = 8000;

let trackerPromise = null;

/** How quick the tracker was in the last game: looks in one second, and the time of one look. */
export const trackerSpeed = { perSecond: 0, ms: 0, worker: false };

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

/** The tracker in a worker. It fails when the browser cannot run the tracker there. */
async function workerTracker(base) {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') throw new Error('no worker');
  const worker = new Worker(new URL('./tracker-worker.js', import.meta.url));
  const ask = (message, transfer = [], ms = WORKER_MS) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('no answer')), ms);
    worker.onmessage = ({ data }) => {
      clearTimeout(timer);
      if (data.error) reject(new Error(data.error));
      else resolve(data);
    };
    worker.onerror = (e) => {
      clearTimeout(timer);
      reject(new Error(e.message || 'worker'));
    };
    worker.postMessage(message, transfer);
  });
  let last = Promise.resolve();
  try {
    await ask({ base }, [], WORKER_MS * 4);
  } catch (e) {
    worker.terminate();
    throw e;
  }
  return {
    worker: true,
    rest: () => 0,
    look(video, at) {
      // The look of a game that ends can still run when the next game starts. The looks wait for each other.
      const next = last.then(async () => {
        const image = await createImageBitmap(video);
        return (await ask({ image, at }, [image])).poses;
      });
      last = next.catch(() => {});
      return next;
    },
    close: () => worker.terminate(),
  };
}

/** The tracker in the page. Each look stops the page for a moment. */
async function pageTracker(base) {
  const tracker = await createTracker(base);
  let took = 0;
  return {
    worker: false,
    rest: () => (took > 45 ? SLOW_PAGE_LOOK_MS : PAGE_LOOK_MS) - took,
    async look(video, at) {
      const start = performance.now();
      const poses = await tracker.look(video, at);
      took = performance.now() - start;
      return poses;
    },
    close() {},
  };
}

/** Load the tracker one time. The games use the same tracker. */
function loadTracker(onProgress) {
  trackerPromise ||= (async () => {
    await prefetch(onProgress);
    const base = new URL(BASE, location.href).href;
    try {
      return await workerTracker(base);
    } catch {
      return pageTracker(base);
    }
  })().catch((e) => {
    trackerPromise = null;
    throw e;
  });
  return trackerPromise;
}

/** The worker stopped: use the tracker in the page from now on. */
function replaceTracker(old) {
  old.close();
  trackerPromise = pageTracker(new URL(BASE, location.href).href);
  return trackerPromise;
}

/** Call fn at each new picture of the camera. Returns a function that stops the calls. */
function onPicture(video, fn) {
  let stopped = false;
  let handle = 0;
  if (video.requestVideoFrameCallback) {
    const next = (now) => {
      if (stopped) return;
      handle = video.requestVideoFrameCallback(next);
      fn(now);
    };
    handle = video.requestVideoFrameCallback(next);
  } else {
    let time = -1;
    const next = (now) => {
      if (stopped) return;
      handle = requestAnimationFrame(next);
      if (video.currentTime === time) return;
      time = video.currentTime;
      fn(now);
    };
    handle = requestAnimationFrame(next);
  }
  return () => {
    stopped = true;
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(handle);
    else cancelAnimationFrame(handle);
  };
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
 *   the poses of each look of the tracker: lists of 33 points with x and y from 0 to 1. `at` is the
 *   time of the camera picture, and `now` is the time of the answer.
 * @returns {() => void} stop: the camera turns off
 */
export function startBody({ video, opened, onStatus, onLook }) {
  let stopped = false;
  let stream = null;
  let answered = false;
  let timer = 0;
  let stopLooking = () => {};

  // The browser checks of the site (tools/browser/) give test poses here, in place of the camera.
  const fake = globalThis.__coineFakeBody;
  if (fake) {
    onStatus({ status: 'on' });
    const look = () => {
      if (stopped) return;
      const r = fake.look(performance.now());
      const now = performance.now();
      onLook({ poses: r.poses, w: r.w, h: r.h, at: now, now });
      timer = setTimeout(look, FAKE_LOOK_MS);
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
    let tracker;
    try {
      tracker = await loadTracker((p) => {
        if (!stopped) onStatus({ status: 'loading', progress: p });
      });
    } catch {
      if (!stopped) onStatus({ status: navigator.onLine === false ? 'offline' : 'failed' });
      return;
    }
    if (stopped) return;
    onStatus({ status: 'on' });
    // One look at a time. A picture that comes during a look waits, and a newer picture takes its place.
    let waiting = 0;
    let busy = false;
    let restUntil = 0;
    let count = 0;
    let countSince = performance.now();
    const look = async () => {
      const start = performance.now();
      if (busy || !waiting || stopped || start < restUntil) return;
      const at = waiting;
      waiting = 0;
      busy = true;
      const w = video.videoWidth;
      const h = video.videoHeight;
      try {
        const poses = await tracker.look(video, at);
        const now = performance.now();
        if (poses && !stopped) onLook({ poses, w, h, at, now });
        count++;
        trackerSpeed.ms = trackerSpeed.ms ? trackerSpeed.ms * 0.9 + (now - start) * 0.1 : now - start;
        if (now - countSince > 2000) {
          Object.assign(trackerSpeed, { perSecond: (count * 1000) / (now - countSince), worker: tracker.worker });
          count = 0;
          countSince = now;
        }
      } catch {
        // The worker stopped. The page does the work from now on.
        if (tracker.worker && !stopped) tracker = await replaceTracker(tracker).catch(() => tracker);
      }
      busy = false;
      const rest = tracker.rest();
      restUntil = performance.now() + rest;
      if (rest > 0) timer = setTimeout(look, rest + 1);
      else look();
    };
    const stopPictures = onPicture(video, (now) => {
      waiting = now;
      look();
    });
    // A hidden page (the screen is off, or another app is open) does not use the camera.
    const onVisible = () => stream.getVideoTracks().forEach((track) => { track.enabled = document.visibilityState === 'visible'; });
    document.addEventListener('visibilitychange', onVisible);
    onVisible();
    stopLooking = () => {
      stopPictures();
      document.removeEventListener('visibilitychange', onVisible);
    };
  })();

  return () => {
    stopped = true;
    clearTimeout(timer);
    stopLooking();
    stream?.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  };
}
