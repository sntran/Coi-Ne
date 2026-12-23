// Rules for the voices of the app (the sound files in voices/). These functions do not use the DOM.
//
// A voice has one clip for each text that does not change. A text with a number or a name, for example
// "Má dặn con mua 3 trái dừa nha.", has no clip of its own. The app joins it from the longest clips that
// there are: "Má dặn con mua" + "ba trái dừa" + "nha".

/** The voices of the app for Vietnamese. "device" is the voice of the phone or the tablet. */
export const SPEAKERS = Object.freeze(['my-duyen', 'thuc-doan', 'device']);
export const DEFAULT_SPEAKER = SPEAKERS[0];

// A part of a sentence with more clips than this sounds like a list of words. Then the app does not join it.
const MAX_PIECES = 7;
const EDGE = /^[\s.,:;!?…"“”+-]+|[\s.,:;!?…"“”+-]+$/g;

/** Vietnamese number words for 0 to 100, as the child hears them. */
export function numberWords(n) {
  const ones = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  if (n < 10) return ones[n];
  if (n === 100) return 'một trăm';
  const ten = Math.floor(n / 10);
  const one = n % 10;
  const head = ten === 1 ? 'mười' : `${ones[ten]} mươi`;
  if (!one) return head;
  if (one === 1 && ten > 1) return `${head} mốt`;
  if (one === 4 && ten > 1) return `${head} tư`;
  return `${head} ${one === 5 ? 'lăm' : ones[one]}`;
}

/** The name of a clip: small letters, numbers as words, and no marks at the ends. */
export function clipName(text) {
  return text.normalize('NFC').toLowerCase()
    .replace(/\d+/g, (d) => (Number(d) <= 100 ? numberWords(Number(d)) : d))
    .replace(/\s+/g, ' ')
    .replace(EDGE, '');
}

/** The parts of a text between the marks, as clip names. */
export function partsOf(text) {
  return clipName(text).split(/[.,:;!?…"“”]+/).map((p) => p.replace(EDGE, '')).filter(Boolean);
}

/** The smallest number of clips that make a part, or null. */
function join(part, has) {
  if (has(part)) return [part];
  const words = part.split(' ');
  const best = [[]];
  for (let end = 1; end <= words.length; end++) {
    for (let start = 0; start < end; start++) {
      if (!best[start]) continue;
      if (best[end] && best[end].length <= best[start].length + 1) continue;
      const piece = words.slice(start, end).join(' ');
      if (has(piece)) best[end] = [...best[start], piece];
    }
  }
  const pieces = best[words.length];
  return pieces && pieces.length <= MAX_PIECES ? pieces : null;
}

/**
 * The clips to play for a text.
 * @param {string} text
 * @param {(name: string) => boolean} has true when the voice has this clip
 * @returns {string[][]|null} one list of clips for each part between two marks, or null when the voice cannot say it
 */
export function planClips(text, has) {
  const name = clipName(text);
  if (!name) return null;
  if (has(name)) return [[name]];
  const plan = partsOf(text).map((part) => join(part, has));
  return plan.every(Boolean) ? plan : null;
}

/** A good voice setting: one of SPEAKERS. */
export function normalizeSpeaker(value) {
  return SPEAKERS.includes(value) ? value : DEFAULT_SPEAKER;
}

// The app plays clips at this speed when the speed in the settings is NORMAL_RATE.
export const NORMAL_RATE = 0.9;

/** The speed to play a clip for a speed in the settings. The voices of the app already speak slowly. */
export function clipRate(rate) {
  return Math.min(1.5, Math.max(0.5, rate / NORMAL_RATE));
}

// The pause between two clips of one part, and at a mark, in seconds.
export const PIECE_GAP = 0.03;
export const PART_GAP = 0.22;

/** Cut the quiet ends of a sound. An MP3 decoder adds some of them. */
export function trimSound(samples, limit = 0.004) {
  let from = 0;
  let to = samples.length;
  while (from < to && Math.abs(samples[from]) < limit) from += 1;
  while (to > from && Math.abs(samples[to - 1]) < limit) to -= 1;
  return samples.subarray(from, to);
}

/**
 * Join sounds to one sentence.
 * @param {Float32Array[][]} parts the sounds of each part, as in planClips
 * @param {number} rate samples in one second
 */
export function joinSounds(parts, rate) {
  const steps = [];
  let length = 0;
  parts.forEach((sounds) => sounds.forEach((sound, j) => {
    if (length) length += Math.round((j ? PIECE_GAP : PART_GAP) * rate);
    const cut = trimSound(sound);
    steps.push([length, cut]);
    length += cut.length;
  }));
  const out = new Float32Array(length);
  for (const [at, sound] of steps) out.set(sound, at);
  return out;
}

/** The bytes of a WAV file (one channel, 16 bits). */
export function wavBytes(samples, rate) {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const word = (at, text) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  word(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  word(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((x, i) => view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, x)) * 32767), true));
  return view.buffer;
}

// The sounds that each child hears first. The app downloads these files before the others.
const FIRST = ['soi', 'ui', 'praise', 'home', 'num', 'settings', 'game', 'story'];

/** The files of a voice in the order of the download. */
export function downloadOrder(names) {
  const place = (n) => (FIRST.includes(n) ? FIRST.indexOf(n) : FIRST.length);
  return [...names].sort((a, b) => place(a) - place(b));
}
