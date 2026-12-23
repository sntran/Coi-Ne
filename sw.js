// The service worker. It keeps all the files of the site and the Tailwind script in the cache,
// so that the site works offline after the first visit.
// Do not change the list by hand. Run: node tools/build-sw.js

const VERSION = '13e399dfe382';
// The day this version came out. tools/build-sw.js changes it with VERSION.
const BUILT = '2026-12-23';
const CACHE = `coine-${VERSION}`;
const TAILWIND_URL = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.3/dist/index.global.js';
// Apps in their own folder have their own service worker. This one does not answer for them.
const APPS = ['flock-ahead', 'smashterpiece'];
// Big files that this service worker keeps only after their first use, in a cache of their own (the
// body tracker). A new version of Coi Nè keeps this cache. It changes only when these files change.
const LAZY = ['vendor'];
const LAZY_VERSION = 'f30fe6b04a1c';
const LAZY_CACHE = `coine-lazy-${LAZY_VERSION}`;
// The voices of the app. js/core/voicepack.js downloads them and keeps them in this cache.
const VOICES = ['voices'];
const VOICE_CACHE = 'coine-voices';

const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './credits.json',
  './css/app.css',
  './css/paper.css',
  './js/app.js',
  './js/core/band-art.js',
  './js/core/body.js',
  './js/core/bodystage.js',
  './js/core/camera-button.js',
  './js/core/clips.js',
  './js/core/crayon.js',
  './js/core/dance.js',
  './js/core/drag.js',
  './js/core/fiddle-worklet.js',
  './js/core/fiddle.js',
  './js/core/game-icons.js',
  './js/core/gamepad.js',
  './js/core/home.js',
  './js/core/i18n.js',
  './js/core/icons.js',
  './js/core/images.js',
  './js/core/install.js',
  './js/core/mascot.js',
  './js/core/music-art.js',
  './js/core/paper-art.js',
  './js/core/paper.js',
  './js/core/puppet.js',
  './js/core/recorder.js',
  './js/core/rest.js',
  './js/core/scenery.js',
  './js/core/settings.js',
  './js/core/shapes.js',
  './js/core/sound.js',
  './js/core/speech.js',
  './js/core/state.js',
  './js/core/story.js',
  './js/core/tracker-worker.js',
  './js/core/tracker.js',
  './js/core/ui.js',
  './js/core/update.js',
  './js/core/village-art.js',
  './js/core/village.js',
  './js/core/voicepack.js',
  './js/core/where-scenes.js',
  './js/games/band.js',
  './js/games/bitmat.js',
  './js/games/body.js',
  './js/games/bubbles.js',
  './js/games/build.js',
  './js/games/cards.js',
  './js/games/cau.js',
  './js/games/chess.js',
  './js/games/chichi.js',
  './js/games/choichuyen.js',
  './js/games/coloring.js',
  './js/games/dots.js',
  './js/games/drum.js',
  './js/games/farm.js',
  './js/games/feelings.js',
  './js/games/festival.js',
  './js/games/fish.js',
  './js/games/freeze.js',
  './js/games/fruit.js',
  './js/games/go.js',
  './js/games/kite.js',
  './js/games/lessons.js',
  './js/games/letters.js',
  './js/games/loco.js',
  './js/games/market.js',
  './js/games/memory.js',
  './js/games/music.js',
  './js/games/numbers.js',
  './js/games/nuna.js',
  './js/games/oanquan.js',
  './js/games/oantuti.js',
  './js/games/outline.js',
  './js/games/patterns.js',
  './js/games/rongran.js',
  './js/games/rope.js',
  './js/games/seek.js',
  './js/games/shapes.js',
  './js/games/share.js',
  './js/games/sorting.js',
  './js/games/spot.js',
  './js/games/stickers.js',
  './js/games/stork.js',
  './js/games/taptamvong.js',
  './js/games/tones.js',
  './js/games/trace.js',
  './js/games/train.js',
  './js/games/where.js',
  './js/logic/band.js',
  './js/logic/bitmat.js',
  './js/logic/body.js',
  './js/logic/bodyparts.js',
  './js/logic/bow.js',
  './js/logic/bubbles.js',
  './js/logic/build.js',
  './js/logic/camera.js',
  './js/logic/cards.js',
  './js/logic/cau.js',
  './js/logic/chess.js',
  './js/logic/chichi.js',
  './js/logic/choichuyen.js',
  './js/logic/coloring.js',
  './js/logic/colors.js',
  './js/logic/dots-data.js',
  './js/logic/dots.js',
  './js/logic/drum.js',
  './js/logic/farm.js',
  './js/logic/feelings.js',
  './js/logic/festival.js',
  './js/logic/fish.js',
  './js/logic/freeze.js',
  './js/logic/fruit.js',
  './js/logic/go.js',
  './js/logic/kite.js',
  './js/logic/lessons.js',
  './js/logic/letters.js',
  './js/logic/loco.js',
  './js/logic/market.js',
  './js/logic/memory.js',
  './js/logic/music.js',
  './js/logic/numbers.js',
  './js/logic/nuna.js',
  './js/logic/oanquan.js',
  './js/logic/oantuti.js',
  './js/logic/pad.js',
  './js/logic/paper-colors.js',
  './js/logic/paper.js',
  './js/logic/patterns.js',
  './js/logic/progress.js',
  './js/logic/puppet.js',
  './js/logic/random.js',
  './js/logic/recordings.js',
  './js/logic/rest.js',
  './js/logic/rongran.js',
  './js/logic/rope.js',
  './js/logic/save.js',
  './js/logic/seek.js',
  './js/logic/shapes.js',
  './js/logic/share.js',
  './js/logic/sorting.js',
  './js/logic/spot.js',
  './js/logic/stickers.js',
  './js/logic/stork.js',
  './js/logic/taptamvong.js',
  './js/logic/tones.js',
  './js/logic/trace.js',
  './js/logic/train.js',
  './js/logic/update.js',
  './js/logic/village.js',
  './js/logic/voicepack.js',
  './js/logic/where.js',
  './lang/en.json',
  './lang/vi.json',
  './data/coloring.json',
  './data/go-puzzles.json',
  './data/images.json',
  './data/letters.json',
  './data/strokes.json',
  './data/voices/my-duyen.json',
  './data/voices/thuc-doan.json',
  './pictures/cut/airplane.svg',
  './pictures/cut/aodai.svg',
  './pictures/cut/apple.svg',
  './pictures/cut/automobile.svg',
  './pictures/cut/baby.svg',
  './pictures/cut/backpack.svg',
  './pictures/cut/ball.svg',
  './pictures/cut/balloon.svg',
  './pictures/cut/banana.svg',
  './pictures/cut/banhchung.svg',
  './pictures/cut/banhtet.svg',
  './pictures/cut/basket.svg',
  './pictures/cut/batpho.svg',
  './pictures/cut/battery.svg',
  './pictures/cut/bear.svg',
  './pictures/cut/bee.svg',
  './pictures/cut/bell.svg',
  './pictures/cut/bicycle.svg',
  './pictures/cut/bird.svg',
  './pictures/cut/blossom.svg',
  './pictures/cut/boot.svg',
  './pictures/cut/bulb.svg',
  './pictures/cut/bus.svg',
  './pictures/cut/butterfly.svg',
  './pictures/cut/caidieu.svg',
  './pictures/cut/cake.svg',
  './pictures/cut/candy.svg',
  './pictures/cut/canoe.svg',
  './pictures/cut/car.svg',
  './pictures/cut/carrot.svg',
  './pictures/cut/cat.svg',
  './pictures/cut/caydachucuoi.svg',
  './pictures/cut/caytre.svg',
  './pictures/cut/cherries.svg',
  './pictures/cut/chick.svg',
  './pictures/cut/chili.svg',
  './pictures/cut/coconut.svg',
  './pictures/cut/contrau.svg',
  './pictures/cut/corn.svg',
  './pictures/cut/cow.svg',
  './pictures/cut/cow2.svg',
  './pictures/cut/crab.svg',
  './pictures/cut/dad.svg',
  './pictures/cut/daisy.svg',
  './pictures/cut/denongsao.svg',
  './pictures/cut/dog.svg',
  './pictures/cut/door.svg',
  './pictures/cut/dress.svg',
  './pictures/cut/duck.svg',
  './pictures/cut/dudu.svg',
  './pictures/cut/egg.svg',
  './pictures/cut/eggplant.svg',
  './pictures/cut/elephant.svg',
  './pictures/cut/fan.svg',
  './pictures/cut/fish.svg',
  './pictures/cut/fox.svg',
  './pictures/cut/frog.svg',
  './pictures/cut/fullmoon.svg',
  './pictures/cut/gift.svg',
  './pictures/cut/goldfish.svg',
  './pictures/cut/grandma.svg',
  './pictures/cut/grapes.svg',
  './pictures/cut/hat.svg',
  './pictures/cut/heart.svg',
  './pictures/cut/hen.svg',
  './pictures/cut/hibiscus.svg',
  './pictures/cut/hoamai.svg',
  './pictures/cut/hoasen.svg',
  './pictures/cut/house.svg',
  './pictures/cut/icecream.svg',
  './pictures/cut/juice.svg',
  './pictures/cut/kite.svg',
  './pictures/cut/ladybug.svg',
  './pictures/cut/lantern.svg',
  './pictures/cut/leaf.svg',
  './pictures/cut/lion.svg',
  './pictures/cut/lixi.svg',
  './pictures/cut/lollipop.svg',
  './pictures/cut/longdencachep.svg',
  './pictures/cut/mamnguqua.svg',
  './pictures/cut/mangcau.svg',
  './pictures/cut/mango.svg',
  './pictures/cut/mom.svg',
  './pictures/cut/monkey.svg',
  './pictures/cut/moon.svg',
  './pictures/cut/mooncake.svg',
  './pictures/cut/mouse.svg',
  './pictures/cut/mushroom.svg',
  './pictures/cut/nest.svg',
  './pictures/cut/nonla.svg',
  './pictures/cut/nurse.svg',
  './pictures/cut/octopus.svg',
  './pictures/cut/orange.svg',
  './pictures/cut/otter.svg',
  './pictures/cut/palm.svg',
  './pictures/cut/paper.svg',
  './pictures/cut/peach.svg',
  './pictures/cut/pear.svg',
  './pictures/cut/penguin.svg',
  './pictures/cut/pig.svg',
  './pictures/cut/pineapple.svg',
  './pictures/cut/princess.svg',
  './pictures/cut/rabbit.svg',
  './pictures/cut/rice.svg',
  './pictures/cut/riceball.svg',
  './pictures/cut/rock.svg',
  './pictures/cut/rocket.svg',
  './pictures/cut/rooster.svg',
  './pictures/cut/rose.svg',
  './pictures/cut/sailboat.svg',
  './pictures/cut/scissors.svg',
  './pictures/cut/scissors2.svg',
  './pictures/cut/seedling.svg',
  './pictures/cut/shrimp.svg',
  './pictures/cut/snail.svg',
  './pictures/cut/socks.svg',
  './pictures/cut/star.svg',
  './pictures/cut/strawberry.svg',
  './pictures/cut/sun.svg',
  './pictures/cut/sunflower.svg',
  './pictures/cut/sung.svg',
  './pictures/cut/swan.svg',
  './pictures/cut/taxi.svg',
  './pictures/cut/teapot.svg',
  './pictures/cut/teddy.svg',
  './pictures/cut/thunder.svg',
  './pictures/cut/tomato.svg',
  './pictures/cut/tree.svg',
  './pictures/cut/tshirt.svg',
  './pictures/cut/tulip.svg',
  './pictures/cut/turtle.svg',
  './pictures/cut/umbrella.svg',
  './pictures/cut/violin.svg',
  './pictures/cut/watermelon.svg',
  './pictures/cut/whale.svg',
  './pictures/cut/xichlo.svg',
  './pictures/cut/yoyo.svg',
  './pictures/cut/zebra.svg',
  './pictures/festival/banh-tet.svg',
  './pictures/festival/cay-da-chu-cuoi.svg',
  './pictures/festival/hoa-mai.svg',
  './pictures/festival/long-den-ca-chep.svg',
  './pictures/festival/mam-ngu-qua.svg',
  './pictures/paper/grain.png',
  './pictures/twemoji/1f334.svg',
  './pictures/twemoji/1f337.svg',
  './pictures/twemoji/1f339.svg',
  './pictures/twemoji/1f33a.svg',
  './pictures/twemoji/1f33b.svg',
  './pictures/twemoji/1f33c.svg',
  './pictures/twemoji/1f33d.svg',
  './pictures/twemoji/1f344.svg',
  './pictures/twemoji/1f345.svg',
  './pictures/twemoji/1f347.svg',
  './pictures/twemoji/1f34a.svg',
  './pictures/twemoji/1f34d.svg',
  './pictures/twemoji/1f34e.svg',
  './pictures/twemoji/1f350.svg',
  './pictures/twemoji/1f353.svg',
  './pictures/twemoji/1f359.svg',
  './pictures/twemoji/1f36d.svg',
  './pictures/twemoji/1f381.svg',
  './pictures/twemoji/1f382.svg',
  './pictures/twemoji/1f392.svg',
  './pictures/twemoji/1f3e0.svg',
  './pictures/twemoji/1f3ee.svg',
  './pictures/twemoji/1f40c.svg',
  './pictures/twemoji/1f413.svg',
  './pictures/twemoji/1f418.svg',
  './pictures/twemoji/1f41d.svg',
  './pictures/twemoji/1f420.svg',
  './pictures/twemoji/1f422.svg',
  './pictures/twemoji/1f425.svg',
  './pictures/twemoji/1f427.svg',
  './pictures/twemoji/1f42e.svg',
  './pictures/twemoji/1f430.svg',
  './pictures/twemoji/1f433.svg',
  './pictures/twemoji/1f438.svg',
  './pictures/twemoji/1f455.svg',
  './pictures/twemoji/1f457.svg',
  './pictures/twemoji/1f4a1.svg',
  './pictures/twemoji/1f514.svg',
  './pictures/twemoji/1f680.svg',
  './pictures/twemoji/1f68d.svg',
  './pictures/twemoji/1f696.svg',
  './pictures/twemoji/1f698.svg',
  './pictures/twemoji/1f6aa.svg',
  './pictures/twemoji/1f6f6.svg',
  './pictures/twemoji/1f955.svg',
  './pictures/twemoji/1f9e6.svg',
  './pictures/twemoji/1f9fa.svg',
  './pictures/twemoji/2602.svg',
  './pictures/twemoji/26bd.svg',
  './pictures/twemoji/26f5.svg',
  './pictures/twemoji/2708.svg',
  './pictures/vietnam/ao-dai.svg',
  './pictures/vietnam/banh-chung.svg',
  './pictures/vietnam/bat-pho.svg',
  './pictures/vietnam/cai-dieu.svg',
  './pictures/vietnam/cay-tre.svg',
  './pictures/vietnam/con-trau.svg',
  './pictures/vietnam/den-ong-sao.svg',
  './pictures/vietnam/hoa-sen.svg',
  './pictures/vietnam/non-la.svg',
  './pictures/vietnam/xich-lo.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/icon-maskable.svg',
  './icons/icon.svg',
  './fonts/OFL.txt',
  './fonts/baloo-2-latin.woff2',
  './fonts/baloo-2-vietnamese.woff2',
  './audio/en/index.json',
  './audio/vi/index.json',
];

// Tell the open pages how far the download of a new version is, for the ring on the Play screen.
async function tell(message) {
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const page of pages) page.postMessage(message);
}

// Get the files a few at a time, and tell the pages after each one. "no-cache" asks the server
// again, so that a copy in the HTTP cache of the browser cannot mix old and new files.
async function download(cache) {
  const total = FILES.length;
  let next = 0;
  let done = 0;
  let told = 0;
  const one = async () => {
    while (next < total) {
      const file = FILES[next++];
      await cache.add(new Request(file, { cache: 'no-cache' }));
      done++;
      const now = Date.now();
      if (done === total || now - told > 150) {
        told = now;
        tell({ type: 'coine-progress', version: VERSION, done, total });
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, one));
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'coine-version' && event.source) {
    event.source.postMessage({ type: 'coine-version', version: VERSION, built: BUILT });
  }
});

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await download(cache);
    try {
      await cache.add(new Request(TAILWIND_URL, { mode: 'cors' }));
    } catch {
      // The fetch handler keeps the script at the next visit.
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('coine-') && ![CACHE, LAZY_CACHE, VOICE_CACHE].includes(n)).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function fromCache(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const response = await fetch(request);
  // Keep a copy of the Tailwind script, and of a recorded audio file that the list does not have yet.
  if (response.ok && (request.url === TAILWIND_URL || new URL(request.url).pathname.includes('/audio/'))) {
    cache.put(request, response.clone());
  }
  return response;
}

// A big file: from its cache, or from the network the first time. Then the cache keeps it.
// The page gets the file while it downloads (for its progress ring), and the cache gets a copy.
async function fromLazyCache(event) {
  const { request } = event;
  const cache = await caches.open(LAZY_CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.status === 200) event.waitUntil(cache.put(request, response.clone()));
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const base = new URL('./', self.location.href).pathname;
  if (APPS.some((app) => url.origin === self.location.origin && url.pathname.startsWith(`${base}${app}/`))) return;
  if (url.origin === self.location.origin && VOICES.some((item) => url.pathname.startsWith(`${base}${item}/`))) return;
  if (url.origin === self.location.origin && LAZY.some((item) => url.pathname.startsWith(`${base}${item}/`))) {
    event.respondWith(fromLazyCache(event));
    return;
  }
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match('./index.html')) || fetch(request);
    })());
    return;
  }
  if (url.origin === self.location.origin || url.href === TAILWIND_URL) {
    event.respondWith(fromCache(request));
  }
});
