// The voices of the app: sound files in voices/, made with an open voice model (see README.md).
//
// data/voices/<voice>.json tells where each clip is. The sounds of one kind of text are one file, for example
// voices/my-duyen/market.mp3. The app downloads the files of the chosen voice only, and keeps them in a cache of
// its own. So a new version of the app downloads only the files that changed.

import { downloadOrder, joinSounds, planClips, SPEAKERS, wavBytes } from '../logic/voicepack.js';

export const VOICE_CACHE = 'coine-voices';
const RATE = 24000;
// The files that stay in the memory.
const KEEP = 10;
// After a failed download, for example with no network, the app tries again after this time.
const RETRY_MS = 60000;

/** The state of the download, for the settings. */
const status = { speaker: null, done: 0, total: 0, state: 'none' };
const listeners = new Set();
const memory = new Map();
let pack = null;
let run = 0;

function setStatus(next) {
  Object.assign(status, next);
  for (const fn of [...listeners]) fn({ ...status });
}

/** Call fn at each change of the download. Returns a function that stops the calls. */
export function onVoiceDownload(fn) {
  listeners.add(fn);
  fn({ ...status });
  return () => listeners.delete(fn);
}

const cacheOf = async () => {
  try {
    return await caches.open(VOICE_CACHE);
  } catch {
    // No cache (for example a page with no https). Then the files come from the network each time.
    return null;
  }
};

const fileUrl = (speaker, index, name) => `voices/${speaker}/${name}.mp3?v=${index.files[name][0]}`;

/** Choose a voice of the app. "device" turns the voices of the app off. */
export async function loadSpeaker(speaker) {
  run += 1;
  if (pack?.speaker === speaker) return;
  memory.clear();
  pack = null;
  setStatus({ speaker, done: 0, total: 0, state: 'none' });
  if (speaker === 'device' || !SPEAKERS.includes(speaker)) return;
  try {
    const res = await fetch(`data/voices/${speaker}.json`);
    if (!res.ok || status.speaker !== speaker) return;
    const index = await res.json();
    if (status.speaker !== speaker) return;
    pack = { speaker, index, names: Object.keys(index.files) };
    setStatus({ total: pack.names.reduce((n, name) => n + index.files[name][1], 0) });
  } catch {
    // No list of clips. The voice of the device speaks.
  }
}

/** The bytes of one file: from the memory, the cache, or the network. */
function getFile(from, name) {
  const { speaker, index } = from;
  const url = fileUrl(speaker, index, name);
  if (memory.has(url)) {
    const hit = memory.get(url);
    memory.delete(url);
    memory.set(url, hit);
    return hit;
  }
  const load = (async () => {
    const cache = await cacheOf();
    const hit = await cache?.match(url);
    if (hit) return hit.arrayBuffer();
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    // A full disk must not stop the voice.
    if (cache && res.status === 200) await cache.put(url, res.clone()).catch(() => {});
    return res.arrayBuffer();
  })();
  memory.set(url, load);
  load.catch(() => memory.delete(url));
  if (memory.size > KEEP) memory.delete(memory.keys().next().value);
  return load;
}

let decoder = null;
async function decode(bytes) {
  decoder ??= new OfflineAudioContext(1, 1, RATE);
  return (await decoder.decodeAudioData(bytes)).getChannelData(0);
}

/** True when the voice has the clips for a text. */
export function canSay(text) {
  return Boolean(pack && planClips(text, (n) => n in pack.index.clips));
}

/**
 * The sound of a text in the chosen voice, or null when the voice does not have it, or when the file does not come
 * in time. Then the download goes on for the next time.
 * @returns {Promise<Blob|null>}
 */
export async function soundFor(text, ms = 3000) {
  const from = pack;
  const plan = from && planClips(text, (n) => n in from.index.clips);
  if (!plan) return null;
  const { clips } = from.index;
  const slice = async (name) => {
    const [file, at, length] = clips[name];
    return (await getFile(from, from.names[file])).slice(at, at + length);
  };
  const make = async () => {
    if (plan.length === 1 && plan[0].length === 1) return new Blob([await slice(plan[0][0])], { type: 'audio/mpeg' });
    const parts = await Promise.all(plan.map((names) => Promise.all(names.map(async (n) => decode(await slice(n))))));
    return new Blob([wavBytes(joinSounds(parts, RATE), RATE)], { type: 'audio/wav' });
  };
  try {
    return await Promise.race([make(), new Promise((resolve) => { setTimeout(resolve, ms, null); })]);
  } catch {
    return null;
  }
}

/** Mobile data, or a device that saves data. Then the app downloads a file only when a game needs it. */
function slowDown() {
  const net = navigator.connection;
  return Boolean(net && (net.saveData || net.type === 'cellular'));
}

/**
 * Download all the files of the chosen voice, one after the other, so that it works offline.
 * @param {boolean} [now] true for a tap of the parent: download on mobile data also
 */
export async function downloadVoice(now = false) {
  const from = pack;
  const my = ++run;
  if (!from) return;
  const cache = await cacheOf();
  if (!cache) return setStatus({ state: 'online' });
  const wanted = new Map(downloadOrder(from.names).map((n) => [new URL(fileUrl(from.speaker, from.index, n), document.baseURI).href, n]));
  const have = new Set((await cache.keys()).map((r) => r.url));
  let done = 0;
  for (const [url, name] of wanted) if (have.has(url)) done += from.index.files[name][1];
  const missing = [...wanted].filter(([url]) => !have.has(url));
  if (my !== run) return;
  if (missing.length && !now && slowDown()) return setStatus({ done, state: 'waiting' });
  setStatus({ done, state: missing.length ? 'loading' : 'ready' });
  for (const [url, name] of missing) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      await cache.put(url, res);
    } catch {
      if (my !== run) return;
      setStatus({ state: 'stopped' });
      setTimeout(() => { if (my === run) downloadVoice(now); }, RETRY_MS);
      return;
    }
    if (my !== run) return;
    done += from.index.files[name][1];
    setStatus({ done });
  }
  // The voice is complete. Delete the files of the other voice and the old files.
  for (const url of have) if (!wanted.has(url)) await cache.delete(url);
  if (my === run) setStatus({ state: 'ready' });
}
