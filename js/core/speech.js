// Voice. speak(key) plays the recording of the parent, or a recorded file, when one exists.
// If not, a Vietnamese text comes from the voice of the app that the parent chose (js/core/voicepack.js).
// If that voice does not have the text, the voice of the device (speechSynthesis) speaks.
// If the device has no voice for the language, the text shows.

import { t, getLang, otherLang } from './i18n.js';
import { listClips, getClip } from './clips.js';
import { clipId } from '../logic/recordings.js';
import { clipRate } from '../logic/voicepack.js';
import { downloadVoice, loadSpeaker, soundFor } from './voicepack.js';

const recorded = { vi: new Map(), en: new Map() };
// The recordings of the parent, in IndexedDB. They come before the files and the device voice.
const clips = new Set();
const clipUrls = new Map();
const options = { voice: true, rate: 0.9, voices: { vi: null, en: null } };
let voices = [];
let token = 0;
let player = null;
let captionHandler = () => {};

const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;

// The languages for which a set voice failed, but the language alone worked.
// For these languages, the device picks the voice.
const langOnly = new Set();
// The errors that tell that the voice cannot speak, not that a new text stopped it.
const FAILED = new Set(['synthesis-failed', 'synthesis-unavailable', 'voice-unavailable', 'language-unavailable']);
const TAGS = { vi: 'vi-VN', en: 'en-US' };

/** A text for the device voice. Some devices give the language as "vi_VN". The web needs "vi-VN". */
function utterance(text, lang, voice) {
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = (voice?.lang || TAGS[lang] || lang).replace('_', '-');
  u.rate = options.rate;
  return u;
}

function refreshVoices() {
  if (synth) voices = synth.getVoices();
}

/** Load the list of recorded files and start to look for voices. */
export async function initSpeech() {
  await Promise.all(Object.keys(recorded).map(async (lang) => {
    try {
      const res = await fetch(`audio/${lang}/index.json`);
      const files = res.ok ? await res.json() : [];
      for (const file of files) recorded[lang].set(file.replace(/\.[a-z0-9]+$/i, ''), file);
    } catch {
      // No list of recorded files. Use the voice of the device.
    }
  }));
  for (const id of await listClips()) clips.add(id);
  if (synth) {
    refreshVoices();
    synth.addEventListener?.('voiceschanged', refreshVoices);
  }
  player = new Audio();
  player.preload = 'auto';
}

/** Wait a short time for the voices, because some browsers load them late. */
export function waitForVoices(ms = 1500) {
  if (!synth || voices.length) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { refreshVoices(); resolve(); };
    synth.addEventListener?.('voiceschanged', done, { once: true });
    setTimeout(done, ms);
  });
}

export function setSpeechOptions(next) {
  Object.assign(options, next);
}

/** Choose who speaks Vietnamese: a voice of the app, or "device". Then the app downloads the voice. */
export async function setSpeaker(speaker, wait = 0) {
  await loadSpeaker(speaker);
  setTimeout(downloadVoice, wait);
}

/** Speak a text in one language with one voice, to test the voice. */
export function testVoice(key, lang, voice) {
  stopSpeech();
  if (!synth || !voice) return;
  const u = utterance(t(key, undefined, lang), lang, voice);
  watch(u, voice, true);
  synth.speak(u);
}

// What the device voice did with the last text. The settings show it, to help the parent find
// why a device does not speak. state: 'waiting', 'spoke', 'error', 'silent' (no start), or 'quiet'
// (an end with no start).
const report = { state: null, error: '', voice: '', fromTap: false, listeners: new Set() };

/** Call fn at each change of the report. Returns a function that stops the calls. */
export function onVoiceReport(fn) {
  report.listeners.add(fn);
  return () => report.listeners.delete(fn);
}

export function voiceReport() {
  return { state: report.state, error: report.error, voice: report.voice, fromTap: report.fromTap };
}

function setReport(state, error = '') {
  report.state = state;
  report.error = error;
  for (const fn of [...report.listeners]) fn(voiceReport());
}

/** Follow the events of an utterance for the report. */
function watch(u, voice, fromTap = false) {
  let started = false;
  report.voice = voice ? `${voice.name} (${voice.lang})` : u.lang;
  report.fromTap = fromTap;
  setReport('waiting');
  u.addEventListener('start', () => { started = true; setReport('spoke'); });
  u.addEventListener('end', () => { if (!started) setReport('quiet'); });
  u.addEventListener('error', (e) => {
    if (e && (e.error === 'interrupted' || e.error === 'canceled')) return;
    setReport('error', (e && e.error) || '');
  });
  setTimeout(() => { if (!started && report.state === 'waiting') setReport('silent'); }, 1500);
}

/** All the voices of the device for a language. */
export function listVoices(lang) {
  refreshVoices();
  return voices.filter((v) => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(lang));
}

/** The voice for a language: the voice that the parent chose, or else the best voice of the device. */
export function findVoice(lang) {
  const list = listVoices(lang);
  const chosen = options.voices?.[lang];
  if (chosen) {
    const match = list.find((v) => v.voiceURI === chosen || v.name === chosen);
    if (match) return match;
  }
  return list.find((v) => v.localService && v.default) || list.find((v) => v.localService) || list[0] || null;
}

/** Tell the voice that a recording of the parent was added or removed. */
export function noteClip(lang, key, present) {
  const id = clipId(lang, key);
  if (present) clips.add(id);
  else clips.delete(id);
  const url = clipUrls.get(id);
  if (url) URL.revokeObjectURL(url);
  clipUrls.delete(id);
}

export function hasClip(lang, key) {
  return clips.has(clipId(lang, key));
}

async function clipUrl(id) {
  if (!clipUrls.has(id)) {
    const blob = await getClip(id);
    if (!blob) return null;
    clipUrls.set(id, URL.createObjectURL(blob));
  }
  return clipUrls.get(id);
}

export function hasVoice(lang) {
  return Boolean(findVoice(lang));
}

export function hasRecording(key, lang) {
  return recorded[lang].has(key);
}

/** Show the text when the device cannot speak it. */
export function onCaption(fn) {
  captionHandler = fn;
}

/** Call this in the handler of the first tap. iPad browsers speak only after a tap. */
export function unlockSpeech() {
  if (synth) {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    synth.speak(u);
  }
  if (player) {
    // A short silent sound lets the audio element play later without a tap.
    player.src = silentWav();
    player.play().catch(() => {});
  }
}

function silentWav() {
  const samples = 800;
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + samples, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true);
  v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

// The time of the last cancel. Some browsers (Safari on iPad) drop an utterance that starts
// right after a cancel, with no sound and no end event. Thus a new utterance waits a little.
let lastCancel = -Infinity;
const AFTER_CANCEL_MS = 150;

// The page shows that the app speaks: data-speaking on <html>. The browser checks wait for its end.
const mark = (on) => document.documentElement.toggleAttribute('data-speaking', on);

export function stopSpeech() {
  token += 1;
  mark(false);
  if (synth) {
    synth.cancel();
    lastCancel = performance.now();
  }
  if (player && !player.paused) player.pause();
  endFile();
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Ends the wait for the file that plays. A file that the app stops sends no end event.
let endFile = () => {};

function playFile(url, my, rate = 1) {
  return new Promise((resolve) => {
    if (my !== token) return resolve(false);
    // A stopped sound can also send an error later. Then the player already has the next sound.
    let finished = false;
    const done = (ok) => {
      if (finished) return;
      finished = true;
      player.onended = player.onerror = player.onpause = null;
      endFile = () => {};
      resolve(ok);
    };
    endFile = () => done(false);
    player.onended = () => done(true);
    // The device stopped the sound, for example for a phone call. The game must go on.
    player.onpause = () => { if (player.paused && !player.ended) done(true); };
    player.onerror = () => done(false);
    // The player sets its speed to the default speed when it gets a new file.
    player.defaultPlaybackRate = rate;
    player.src = url;
    player.playbackRate = rate;
    player.play().catch(() => done(false));
  });
}

// If the device voice does not start in this time, the text shows as a caption.
const START_MS = 1500;
// After this many utterances in a row that did not start, the caption shows at once with each text.
// Some installed apps (PWA) find a voice, but the voice never speaks. The app still tries the voice,
// and one utterance that starts turns the captions off again.
const MAX_SILENT = 2;
let silent = 0;

/** True when the device voice did not start for the last utterances. */
export function voiceIsSilent() {
  return silent >= MAX_SILENT;
}

async function speakText(text, lang, my) {
  const since = performance.now() - lastCancel;
  if (since < AFTER_CANCEL_MS) await wait(AFTER_CANCEL_MS - since);
  return new Promise((resolve) => {
    if (my !== token) return resolve();
    let finished = false;
    let started = false;
    let shown = false;
    let endTimer = 0;
    const readMs = Math.min(4000, 700 + text.length * 45);
    const showText = () => {
      if (shown || my !== token) return;
      shown = true;
      captionHandler(text, lang);
    };
    const done = () => {
      if (finished) return;
      finished = true;
      clearTimeout(endTimer);
      if (!started && my === token) silent += 1;
      resolve();
    };
    // The voice did not speak: show the text, and give the child time to see it.
    const notHeard = () => {
      showText();
      setTimeout(done, readMs);
    };
    // Some browsers do not send the end event. Stop to wait after a time.
    const waitForEnd = () => {
      clearTimeout(endTimer);
      endTimer = setTimeout(done, START_MS + Math.max(readMs, (text.length * 110) / options.rate));
    };
    const attempt = (plain) => {
      const voice = plain ? null : findVoice(lang);
      const u = utterance(text, lang, voice);
      u.onstart = () => {
        started = true;
        silent = 0;
      };
      // An end with no start (for example at once) means that the child heard nothing.
      u.onend = () => (started ? done() : notHeard());
      u.onerror = (e) => {
        const error = e && e.error;
        // A new text stops the old one. That is no fault of the voice.
        if (error === 'interrupted' || error === 'canceled') {
          started = true;
          return done();
        }
        // Some Android devices cannot speak with a set voice, but they can speak with the
        // language alone. Try one time more, and let the device pick the voice.
        if (!plain && !started && my === token && FAILED.has(error)) {
          langOnly.add(lang);
          waitForEnd();
          return attempt(true);
        }
        if (plain && !started) langOnly.delete(lang);
        notHeard();
      };
      if (plain) {
        u.addEventListener('start', () => langOnly.add(lang));
      }
      watch(u, voice);
      // A voice that the system paused (for example after the app was in the background) cannot speak.
      if (synth.paused) synth.resume();
      synth.speak(u);
    };
    if (voiceIsSilent()) showText();
    setTimeout(() => {
      if (!started && !finished) showText();
    }, START_MS);
    waitForEnd();
    attempt(langOnly.has(lang));
  });
}

async function speakOne(item, my) {
  const lang = item.lang || getLang();
  // An item with a text and no key is one word of a text, for example one word of a đồng dao.
  const text = item.text ?? t(item.key, item.params, lang);
  if (my !== token) return;
  if (options.voice && !item.params && item.key && clips.has(clipId(lang, item.key))) {
    const url = await clipUrl(clipId(lang, item.key));
    if (url && (await playFile(url, my))) return;
  }
  if (my !== token) return;
  if (options.voice && !item.params && item.key && recorded[lang].has(item.key)) {
    const ok = await playFile(`audio/${lang}/${recorded[lang].get(item.key)}`, my);
    if (ok) return;
  }
  if (my !== token) return;
  if (options.voice && lang === 'vi') {
    const sound = await soundFor(text);
    if (my !== token) return;
    if (sound) {
      const url = URL.createObjectURL(sound);
      const ok = await playFile(url, my, clipRate(options.rate));
      // The player can still load a sound that the app stopped early.
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      if (ok) return;
    }
  }
  if (my !== token) return;
  if (options.voice && synth && hasVoice(lang)) {
    await speakText(text, lang, my);
    return;
  }
  captionHandler(text, lang);
  await wait(Math.min(4000, 700 + text.length * 45));
}

/**
 * Speak a list of items one after the other. A new call stops the old one.
 * @param {Array<string|{key?: string, text?: string, lang?: string, params?: object, pause?: number}>} items
 */
export async function speakAll(items) {
  stopSpeech();
  const my = token;
  mark(true);
  for (const raw of items) {
    if (my !== token) return false;
    const item = typeof raw === 'string' ? { key: raw } : raw;
    if (item.pause) {
      await wait(item.pause);
      continue;
    }
    await speakOne(item, my);
  }
  if (my !== token) return false;
  mark(false);
  return true;
}

/** Speak the text of one key. */
export function speak(key, params, lang) {
  return speakAll([{ key, params, lang }]);
}

/** Speak the key in the current language and then in the other language. */
export function speakBoth(key, params) {
  const lang = getLang();
  return speakAll([{ key, params, lang }, { pause: 250 }, { key, params, lang: otherLang(lang) }]);
}
