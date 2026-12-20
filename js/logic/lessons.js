// Rules of the piano lessons (Học đàn). These functions do not use the DOM.
//
// The lessons are a path of small steps, as in a piano book for young children. Each level is a
// unit, and each step of a level is one lesson. A lesson teaches one new thing, and the lessons
// after it use that thing again. The path uses two well-known ways to teach music to young children:
// - The Kodály way: hear and sing before you read. The notes come in this order: Sol and Mi (the
//   "cuckoo" call that children sing in many countries), La, then Đô Rê Mi, then the five notes
//   Đô Rê Mi Sol La. The Vietnamese folk music uses a five-note scale too. Then Fa, low Sol and
//   low La, Si, and high Đô. Rhythm comes with the notes: ta (one beat), ti-ti (two half beats),
//   ta-a (two beats), and suỵt (a rest).
// - The Suzuki way: listen first, copy by ear, and learn a song part by part. A song lesson has
//   three plays. 1: Sỏi plays each part, and the child plays it with the next key lit. 2: the
//   whole song with the lit keys. 3: the child reads the colored notes, and the keys do not shine.
// Like each first piano book, the path also teaches where the notes are: Đô is just at the left
// of the group of two black keys, and Fa is just at the left of the group of three black keys.
// The songs are old folk songs and old music, free for all to use, or short songs made for Coi Nè.

import { WHITE_KEYS, whiteIndex, noteIndex } from './music.js';

// The notes in solfa, from middle C (Đô). "s," is the low Sol and "d'" is the high Đô.
export const SOLFA = { 's,': 55, 'l,': 57, 't,': 59, d: 60, r: 62, m: 64, f: 65, s: 67, l: 69, t: 71, "d'": 72 };
// The place of each note name in an octave (0 is Đô).
export const PITCH = { d: 0, r: 2, m: 4, f: 5, s: 7, l: 9, t: 11 };

/** The notes of a melody such as "s m s:2". A note can have a length in beats after a colon. */
export function parse(text) {
  return text.trim().split(/\s+/).map((tok) => {
    const [name, len] = tok.split(':');
    if (!(name in SOLFA)) throw new Error(`unknown note ${name}`);
    return { m: SOLFA[name], len: len ? Number(len) : 1 };
  });
}

// The rhythm signs: ta is one beat, ti-ti is two half beats, ta-a is two beats, and shh (suỵt) is
// one beat of rest.
export const RHYTHM = {
  ta: { beats: 1, taps: [0] },
  'ti-ti': { beats: 1, taps: [0, 0.5] },
  'ta-a': { beats: 2, taps: [0] },
  shh: { beats: 1, taps: [] },
};

/** The times of the taps of a rhythm such as "ta ti-ti ta-a", in beats. */
export function rhythmOf(text) {
  const signs = text.trim().split(/\s+/);
  const onsets = [];
  let at = 0;
  for (const s of signs) {
    if (!RHYTHM[s]) throw new Error(`unknown rhythm sign ${s}`);
    for (const x of RHYTHM[s].taps) onsets.push(at + x);
    at += RHYTHM[s].beats;
  }
  return { signs, onsets, total: at };
}

/**
 * Check the taps of the child (in ms) against a rhythm. The speed can be a little different, but
 * the long and short times must be in the right places. A young child gets a wide margin.
 */
export function checkRhythm(onsets, taps, beat = 600) {
  if (taps.length !== onsets.length) return false;
  if (onsets.length < 2) return true;
  const want = onsets.slice(1).map((o, i) => o - onsets[i]);
  const got = taps.slice(1).map((x, i) => x - taps[i]);
  const scale = got.reduce((a, b) => a + b, 0) / want.reduce((a, b) => a + b, 0);
  // The beat of the child: not more than about two times faster or slower than the beat of Sỏi.
  if (scale < beat * 0.45 || scale > beat * 2.2) return false;
  return got.every((g, i) => {
    const r = g / scale / want[i];
    return r >= 0.68 && r <= 1.45;
  });
}

// The songs. Each song has parts, and each part has 4 or 8 beats.
export const SONGS = {
  // Made for Coi Nè: the cuckoo call, Sol and Mi.
  cuckoo: ['s m s m', 's s m:2', 's m s m', 's:2 m:2'],
  // Made for Coi Nè: Sol, Mi, and La.
  rain: ['s s l l', 's s m:2', 's s l l', 's m s:2'],
  ball: ['s l s m', 's l s m', 'm s l s', 's m:3'],
  // Hot Cross Buns: an old English street song. Many first piano books start with it.
  buns: ['m r d:2', 'm r d:2', 'd:0.5 d:0.5 d:0.5 d:0.5 r:0.5 r:0.5 r:0.5 r:0.5', 'm r d:2'],
  // Au Clair de la Lune: an old French song, the first part.
  moon: ['d d d r m:2 r:2', 'd m r r d:4', 'd d d r m:2 r:2', 'd m r r d:4'],
  // Mary Had a Little Lamb: an American folk song from the 1800s.
  lamb: ['m r d r m m m:2', 'r r r:2 m s s:2', 'm r d r m m m m', 'r r m r d:4'],
  // Made for Coi Nè: a song with the five notes Đô Rê Mi Sol La.
  boat: ['m s l:2', 's m r:2', 'd r m s', 'm r d:2'],
  // Ode to Joy: from the ninth symphony of Beethoven (1824), the first part.
  joy: ['m m f s', 's f m r', 'd d r m', 'm:1.5 r:0.5 r:2', 'm m f s', 's f m r', 'd d r m', 'r:1.5 d:0.5 d:2'],
  // Lightly Row (Hänschen klein): an old German folk song, the second song of the Suzuki books.
  lightly: ['s m m:2 f r r:2', 'd r m f s s s:2', 's m m:2 f r r:2', 'd m s s d:4',
    'r r r r r m f:2', 'm m m m m f s:2', 's m m:2 f r r:2', 'd m s s d:4'],
  // Jingle Bells: by James Lord Pierpont (1857), the chorus.
  bells: ['m m m:2 m m m:2', 'm s d r m:4', 'f f f f f m m m', 'm r r m r:2 s:2',
    'm m m:2 m m m:2', 'm s d r m:4', 'f f f f f m m m:0.5 m:0.5', 's s f r d:4'],
  // Twinkle, Twinkle, Little Star: an old French tune. The first song of the Suzuki books.
  star: ['d d s s l l s:2', 'f f m m r r d:2', 's s f f m m r:2', 's s f f m m r:2', 'd d s s l l s:2', 'f f m m r r d:2'],
  // London Bridge: an old English song.
  bridge: ['s:1.5 l:0.5 s f m f s:2', 'r m f:2 m f s:2', 's:1.5 l:0.5 s f m f s:2', 'r:2 s:2 m d:3'],
  // Old MacDonald Had a Farm: an old folk song, the chorus. It uses the low Sol and the low La.
  farm: ['d d d s, l, l, s,:2', 'm m r r d:3 s,', 'd d d s, l, l, s,:2', 'm m r r d:4'],
  // Made for Coi Nè: up and down the stairs, to the high Đô.
  stairs: ["m f s l t d':2 d'", "d' t l s f m:2 m", "s l t d' s l t d'", "d' t l s m:4"],
};

// The path. Each level is a unit, and each step of the level is a lesson.
// echo: Sỏi plays a short melody, and the child plays it back. len is the shortest and the
//   longest melody. say is the text that tells the notes.
// song: a song in three plays (see above).
// find: find a note on the keyboard, with no names on the keys.
// rhythm: Sỏi plays a rhythm on the drum, and the child plays it back.
// review: an old song again.
export const UNITS = [
  // 1. Sol and Mi, ta and ti-ti.
  [
    { type: 'echo', notes: 's m', len: [1, 2], say: 'sm' },
    { type: 'rhythm', patterns: ['ta ta ta ta', 'ta ta ti-ti ta', 'ti-ti ta ta ta', 'ta ti-ti ta ta'] },
    { type: 'echo', notes: 's m', len: [2, 3], say: 'sm' },
    { type: 'song', song: 'cuckoo' },
    { type: 'rhythm', patterns: ['ti-ti ti-ti ta ta', 'ta ti-ti ti-ti ta', 'ti-ti ta ti-ti ta', 'ta ta ti-ti ti-ti'] },
    { type: 'echo', notes: 's m', len: [3, 4], say: 'sm' },
  ],
  // 2. La, ta-a and the rest.
  [
    { type: 'echo', notes: 's l', len: [2, 3], say: 'sl' },
    { type: 'echo', notes: 'm s l', len: [2, 3], say: 'msl' },
    { type: 'song', song: 'rain' },
    { type: 'rhythm', patterns: ['ta ta ta-a', 'ta-a ta ta', 'ta shh ta shh', 'ti-ti ta ta-a', 'ta ta ti-ti shh'] },
    { type: 'echo', notes: 'm s l', len: [3, 4], say: 'msl' },
    { type: 'song', song: 'ball' },
  ],
  // 3. Đô Rê Mi, and where Đô is.
  [
    { type: 'find', targets: 'd' },
    { type: 'echo', notes: 'd r m', len: [2, 3], say: 'drm' },
    { type: 'song', song: 'buns' },
    { type: 'find', targets: 'r m' },
    { type: 'song', song: 'moon' },
    { type: 'echo', notes: 'd r m', len: [3, 4], say: 'drm' },
  ],
  // 4. The five notes Đô Rê Mi Sol La.
  [
    { type: 'echo', notes: 'd m s', len: [2, 3], say: 'dms' },
    { type: 'song', song: 'lamb' },
    { type: 'rhythm', patterns: ['ta ti-ti ta-a', 'ti-ti ti-ti ta shh', 'ta-a ti-ti ta', 'ta ta ti-ti ti-ti', 'shh ta ti-ti ta'] },
    { type: 'echo', notes: 'd r m s l', len: [3, 4], say: 'pent' },
    { type: 'song', song: 'boat' },
    { type: 'echo', notes: 'd r m s l', len: [4, 5], say: 'pent' },
  ],
  // 5. Five fingers on five keys: Đô to Sol, and where Fa is.
  [
    { type: 'find', targets: 'f s' },
    { type: 'echo', notes: 'd r m f s', len: [3, 4], say: 'five' },
    { type: 'song', song: 'joy' },
    { type: 'song', song: 'lightly' },
    { type: 'song', song: 'bells' },
    { type: 'echo', notes: 'd r m f s', len: [4, 5], say: 'five' },
  ],
  // 6. La, and the low notes.
  [
    { type: 'echo', notes: 'd r m f s l', len: [3, 4], say: 'six' },
    { type: 'song', song: 'star' },
    { type: 'rhythm', patterns: ['ta ti-ti ta shh', 'ti-ti ta-a ta', 'ta-a shh ti-ti', 'ti-ti ti-ti ta-a', 'shh ti-ti ta ta'] },
    { type: 'song', song: 'bridge' },
    { type: 'echo', notes: 's, l, d r m', len: [3, 4], say: 'low' },
    { type: 'song', song: 'farm' },
  ],
  // 7. Si and high Đô, and the old songs again.
  [
    { type: 'find', targets: 'l t' },
    { type: 'echo', notes: "s l t d'", len: [3, 4], say: 'top' },
    { type: 'song', song: 'stairs' },
    { type: 'echo', notes: "m f s l t d'", len: [4, 5], say: 'upper' },
    { type: 'review' },
  ],
];

// The number of lessons in each unit, for the steps of the levels (see progress.js).
export const LESSON_COUNTS = UNITS.map((u) => u.length);
export const UNIT_COUNT = UNITS.length;

/** The lesson at a level and a step. */
export function lessonAt(level, step) {
  const unit = UNITS[Math.min(UNIT_COUNT, Math.max(1, Math.floor(level) || 1)) - 1];
  return unit[Math.min(unit.length, Math.max(1, Math.floor(step) || 1)) - 1];
}

/** The songs of the path, in order. The review plays them again. */
export const PATH_SONGS = UNITS.flat().filter((l) => l.type === 'song').map((l) => l.song);

/**
 * The white keys from the lowest note to the highest note. The keys between them show too,
 * so that the child learns the real places of the notes. used tells the keys that the lesson uses.
 */
export function keysFor(parts) {
  const all = parts.flat().map((n) => n.m);
  const low = Math.min(...all);
  const high = Math.max(...all);
  return WHITE_KEYS.filter((m) => m >= low && m <= high).map((m) => ({ m, used: all.includes(m) }));
}

/**
 * A melody to play back. It moves mostly by steps between the notes of the lesson, as children's
 * songs do, with some repeated notes and some small jumps. It is not the same as the last melody.
 */
export function echoMelody(notes, length, rand = Math.random, last = null) {
  const list = [...new Set(notes)].sort((a, b) => a - b);
  let out = [];
  for (let tries = 0; tries < 30; tries++) {
    let i = Math.floor(rand() * list.length);
    out = [list[i]];
    while (out.length < length) {
      const r = rand();
      const size = r < 0.2 ? 0 : r < 0.8 ? 1 : 2;
      let move = rand() < 0.5 ? -size : size;
      if (i + move < 0 || i + move >= list.length) move = -move;
      i = Math.min(list.length - 1, Math.max(0, i + move));
      out.push(list[i]);
    }
    const flat = list.length > 1 && length > 1 && out.every((m) => m === out[0]);
    const same = last && last.length === out.length && last.every((n, k) => n.m === out[k]);
    if (!flat && !same) break;
  }
  return out.map((m) => ({ m, len: 1 }));
}

// Where the groups of black keys are. Đô, Rê, and Mi are at the group of two black keys.
// Fa, Sol, La, and Si are at the group of three black keys.
const GROUPS = [[0, 2, 4], [5, 7, 9, 11]];
const LOW_FIND = 48;
const HIGH_FIND = 84;

/**
 * A view of 6 white keys for a find lesson. The whole group of black keys next to the note is in
 * the view, so that the child can find the note from the black keys.
 * @returns {{keys: number[], targets: number[]}}
 */
export function findView(name, rand = Math.random) {
  const pc = PITCH[name];
  const group = GROUPS.find((g) => g.includes(pc));
  const starts = [];
  for (let s = whiteIndex(LOW_FIND); s + 6 <= whiteIndex(HIGH_FIND) + 1; s++) {
    const keys = WHITE_KEYS.slice(s, s + 6);
    for (let c = 48; c <= HIGH_FIND; c += 12) {
      if (group.every((p) => keys.includes(c + p))) starts.push(s);
    }
  }
  const s = starts[Math.floor(rand() * starts.length)];
  const keys = WHITE_KEYS.slice(s, s + 6);
  return { keys, targets: keys.filter((m) => m % 12 === pc) };
}

/** The name (d r m f s l t) of a white key in any octave. */
export function nameOf(m) {
  return Object.keys(PITCH)[noteIndex(m)] ?? '';
}

const pick = (list, rand) => list[Math.floor(rand() * list.length)];

/**
 * A round of a lesson.
 * @param {number} run the good rounds in a row in this lesson (0, 1, or 2). It sets the play of a song.
 * @param {{last?: string}} [before] the song of the round before, so that the review does not play it again.
 */
export function makeRound(level, step, rand = Math.random, run = 0, before = {}) {
  const lesson = lessonAt(level, step);
  const base = { lesson, type: lesson.type, level, step };
  if (lesson.type === 'echo') {
    const notes = parse(lesson.notes).map((n) => n.m);
    const [lo, hi] = lesson.len;
    const parts = [];
    for (let i = 0; i < 4; i++) {
      const length = lo + Math.round((i / 3) * (hi - lo));
      parts.push(echoMelody(notes, length, rand, parts[i - 1]));
    }
    return { ...base, parts, keys: keysFor([parse(lesson.notes)]), mode: 'echo' };
  }
  if (lesson.type === 'song' || lesson.type === 'review') {
    const learned = PATH_SONGS.filter((s) => s !== before.last);
    const song = lesson.type === 'review' ? pick(learned, rand) : lesson.song;
    const parts = SONGS[song].map(parse);
    // The review plays an old song with the lit keys first, then from the colored notes.
    const mode = lesson.type === 'review' ? (run === 0 ? 'play' : 'read') : ['learn', 'play', 'read'][Math.min(2, run)];
    return { ...base, song, parts, keys: keysFor(parts), mode };
  }
  if (lesson.type === 'find') {
    const names = lesson.targets.split(' ');
    const views = [];
    for (let i = 0; i < 4; i++) views.push({ name: names[i % names.length], ...findView(names[i % names.length], rand) });
    return { ...base, views };
  }
  // A rhythm lesson: 4 rhythms, the first one first, then the others in any order.
  const [first, ...rest] = lesson.patterns;
  const order = [first, ...rest.map((p) => [rand(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1])].slice(0, 4);
  return { ...base, rhythms: order.map(rhythmOf) };
}

/**
 * Check a key that the child plays. at is the place of the next note in the part.
 * @returns {'right'|'done'|'wrong'} done is the right note at the end of the part.
 */
export function check(part, at, m) {
  if (at >= part.length || part[at].m !== m) return 'wrong';
  return at === part.length - 1 ? 'done' : 'right';
}

/** The time of one beat, in milliseconds. A slower beat for an echo, so that the child can hear each note. */
export function beatMs(type) {
  if (type === 'echo') return 650;
  if (type === 'rhythm') return 600;
  return 520;
}

/** The times (ms from the start) of the notes of a part, and the time of the whole part. */
export function timesOf(part, beat) {
  let at = 0;
  const times = part.map((n) => {
    const t = at;
    at += n.len * beat;
    return t;
  });
  return { times, total: at };
}

/**
 * A round was good when the child made few mistakes. Reading the notes is new and harder, so it
 * gets more room.
 */
export function goodRound(mistakes, parts, mode = 'learn') {
  const room = mode === 'read' ? parts : Math.max(2, Math.floor(parts / 2));
  return mistakes <= room;
}
