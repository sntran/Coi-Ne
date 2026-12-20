// The service worker: it keeps a copy of each file of the game, so that the game opens
// and plays with no network (in the car).
//
// A file comes from the copy at once. When the network is there, a new copy comes in at
// the same time, for the next start. Change VERSION for each new version of the game, so that
// the game sees the update and reloads at a good time (see main.js).
//
// The files of the hand tracker (about 22 MB) have a cache of their own, HANDS, so that a
// new VERSION of the game does not load them again. Change HANDS only when they change.
// They come in after the game files, so that a slow network does not hold up the game.

const VERSION = "flock-ahead-9";
const HANDS = "flock-ahead-hands-1";
const HAND_FILES = [
  "./mediapipe/vision_bundle.mjs",
  "./mediapipe/vision_wasm_internal.js",
  "./mediapipe/vision_wasm_internal.wasm",
  "./mediapipe/hand_landmarker.task",
];
const FILES = [
  "./",
  "./index.html",
  "./main.js",
  "./motion.js",
  "./speed.js",
  "./heading.js",
  "./voice.js",
  "./launch.js",
  "./hands.js",
  "./waves.js",
  "./drive.js",
  "./flock.js",
  "./rules.js",
  "./sound.js",
  "./grade.js",
  "./art.config.json",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./three/three.module.js",
  "./three/three.core.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
  // Not in waitUntil: the game works without them, and they are big.
  caches.open(HANDS).then(async (cache) => {
    for (const f of HAND_FILES) if (!(await cache.match(f))) await cache.add(f).catch(() => {});
  });
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      // Only the old caches of this game: other apps on the same site (Coi Nè) keep theirs.
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("flock-ahead-") && k !== VERSION && k !== HANDS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  // The tracker files: from their cache, else from the network into the cache.
  if (url.pathname.includes("/mediapipe/")) {
    event.respondWith(
      caches.open(HANDS).then(async (cache) => {
        const copy = await cache.match(request, { ignoreSearch: true });
        if (copy) return copy;
        const response = await fetch(request);
        if (response.ok) cache.put(url.href.split("?")[0], response.clone());
        return response;
      }),
    );
    return;
  }
  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const copy = await cache.match(request, { ignoreSearch: true });
      const fresh = fetch(request)
        .then((response) => {
          if (response.ok) cache.put(request.url.split("?")[0], response.clone());
          return response;
        })
        .catch(() => null);
      if (copy) {
        event.waitUntil(fresh);
        return copy;
      }
      return (await fresh) || (await cache.match("./")) || Response.error();
    }),
  );
});
