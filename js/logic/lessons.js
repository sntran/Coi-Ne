// Rules of the piano lessons (Học đàn). These functions do not use the DOM.
//
// The lessons use two well-known ways to teach music to young children:
// - The Kodály way: sing and hear before you read. The first notes are Sol and Mi (the "cuckoo"
//   call that children sing in many countries), then La, then the five-note scale Đô Rê Mi Sol La.
//   The Vietnamese folk music uses a five-note scale too.
// - The Suzuki way: listen first, then copy by ear, in very small steps. The first songs are short
//   folk songs, and each song is learned part by part.
// Levels 1 to 3 are echo games: Sỏi plays a short pattern, and the child plays it back.
// Levels 4 and 5 are songs: Sỏi plays a part, then the child plays it, with the next key lit.
// All the songs are old folk songs or old music, free for all to use.

// The notes in solfa: d r m f s l t for Đô Rê Mi Fa Sol La Si (C D E F G A B), from middle C.
export const SOLFA = { d: 60, r: 62, m: 64, f: 65, s: 67, l: 69, t: 71 };
const NAMES = Object.fromEntries(Object.entries(SOLFA).map(([k, v]) => [v, k]));

/** The MIDI notes of a pattern such as "s m s". A note can have a length after a colon: "d:2". */
export function parse(text) {
  return text.trim().split(/\s+/).map((tok) => {
    const [name, len] = tok.split(':');
    if (!(name in SOLFA)) throw new Error(`unknown note ${name}`);
    return { m: SOLFA[name], len: len ? Number(len) : 1 };
  });
}

/** The solfa name of a MIDI note, for example "s" for 67. */
export function nameOf(m) {
  return NAMES[m] ?? '';
}

// The note name keys (music.note.0 to 6) in the order of SOLFA.
export const NOTE_INDEX = { d: 0, r: 1, m: 2, f: 3, s: 4, l: 5, t: 6 };

// Echo patterns in the Kodály order. Each pattern is short, like a call that children sing.
const ECHO = {
  1: ['s m', 'm s', 's s m', 's m m', 'm m s', 's m s', 'm s m', 's s m m', 's m s m'],
  2: ['s l s', 's l s m', 'm s l', 'l s m', 's s l l s', 'm s l s', 'l l s m', 's m l s'],
  3: ['m r d', 'd r m', 's m d', 'd m s', 'm r d r', 'l s m', 's l s m r', 'd r m s', 'm s l s m', 'r m s m r d'],
};

// The songs: each song has parts (phrases). Length 1 is one beat, 2 is two beats, 0.5 is half a beat.
export const SONGS = {
  // Hot Cross Buns: an old English street song. Many first piano books start with it.
  buns: ['m r d:2', 'm r d:2', 'd:0.5 d:0.5 d:0.5 d:0.5 r:0.5 r:0.5 r:0.5 r:0.5', 'm r d:2'],
  // Mary Had a Little Lamb: an American folk song from the 1800s.
  lamb: ['m r d r m m m:2', 'r r r:2 m s s:2', 'm r d r m m m m', 'r r m r d:4'],
  // Twinkle, Twinkle, Little Star: an old French tune. The first song of the Suzuki books.
  star: ['d d s s l l s:2', 'f f m m r r d:2', 's s f f m m r:2', 's s f f m m r:2', 'd d s s l l s:2', 'f f m m r r d:2'],
  // Lightly Row (Hänschen klein): an old German folk song, the second song of the Suzuki books.
  lightly: ['s m m:2', 'f r r:2', 'd r m f', 's s s:2', 's m m:2', 'f r r:2', 'd m s s', 'd:4'],
  // Ode to Joy: from the ninth symphony of Beethoven (1824).
  joy: ['m m f s', 's f m r', 'd d r m', 'm:1.5 r:0.5 r:2', 'm m f s', 's f m r', 'd d r m', 'r:1.5 d:0.5 d:2'],
};

export const LEVELS = {
  1: { type: 'echo', notes: 's m', count: 4 },
  2: { type: 'echo', notes: 'm s l', count: 4 },
  3: { type: 'echo', notes: 'd r m s l', count: 5 },
  4: { type: 'song', songs: ['buns', 'lamb'] },
  5: { type: 'song', songs: ['star', 'lightly', 'joy'] },
};

export function levelOf(level) {
  return Math.min(5, Math.max(1, Math.floor(Number(level) || 1)));
}

/**
 * The white keys to show: from the lowest note to the highest note. The keys between them show too,
 * so that the child learns the real places of the notes. used tells the keys that the lesson uses.
 */
export function keysFor(parts) {
  const all = parts.flat().map((n) => n.m);
  const low = Math.min(...all);
  const high = Math.max(...all);
  const white = Object.values(SOLFA).filter((m) => m >= low && m <= high);
  return white.map((m) => ({ m, used: all.includes(m) }));
}

/**
 * A round of a lesson. For an echo level: some patterns, each a little longer than the one before.
 * For a song level: one song, not the same as the last song.
 * @returns {{level: number, type: string, song: string|null, parts: {m: number, len: number}[][], keys: object[]}}
 */
export function makeRound(level, rand = Math.random, lastSong = null) {
  const lv = levelOf(level);
  const L = LEVELS[lv];
  if (L.type === 'song') {
    const choices = L.songs.filter((s) => s !== lastSong);
    const song = choices[Math.floor(rand() * choices.length)];
    const parts = SONGS[song].map(parse);
    return { level: lv, type: 'song', song, parts, keys: keysFor(parts) };
  }
  // Short patterns first. A pattern is not the same as the pattern before it.
  const pool = [...ECHO[lv]].sort((a, b) => a.split(' ').length - b.split(' ').length);
  const parts = [];
  let last = '';
  for (let i = 0; i < L.count; i++) {
    const from = Math.floor((i / L.count) * pool.length);
    const to = Math.max(from + 1, Math.floor(((i + 1) / L.count) * pool.length));
    let p = pool[from + Math.floor(rand() * (to - from))];
    if (p === last) p = pool[from === 0 ? to - 1 : from];
    parts.push(parse(p));
    last = p;
  }
  // The keys of an echo level are always the keys of the level, not only the keys of the patterns.
  return { level: lv, type: 'echo', song: null, parts, keys: keysFor([parse(L.notes)]) };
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
  return type === 'echo' ? 650 : 520;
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

/** A round was good when the child made few mistakes. */
export function goodRound(mistakes, parts) {
  return mistakes <= Math.max(2, Math.floor(parts / 2));
}
