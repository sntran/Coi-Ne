// The rules of Trống lân (The lion drums). Each child has two drums, at the left and at the right
// of the body, and at level 4 a gong over the head. A hand that goes into a drum hits it, and the
// lion dances. At higher levels Sỏi plays a short beat, and the children play the same beat. These
// functions do not use the DOM.

// Each level has 2 steps (see STEPS in progress.js).
export const DRUM_STEPS = Object.freeze([2, 2, 2, 2]);

export const PADS = Object.freeze(['left', 'right', 'gong']);

// A hand stays in a drum until it is this much farther than the edge (a part of the radius).
const LEAVE = 1.25;

/**
 * The places of the drums of a child, on the stage. The stage is a mirror, so the left drum is
 * near the left hand of the child, at the left of the screen.
 * @param {{x: number, y: number}} neck the neck of the child on the stage
 * @param {number} size the body size on the stage
 * @param {{W: number, H: number, gong?: boolean}} box the size of the stage; gong: also the gong
 * @returns {Object<string, {x: number, y: number, r: number}>}
 */
export function drumSpots(neck, size, { W, H, gong = false }) {
  // A drum at the edge of the stage moves in, so that all of it is on the stage. The left drum
  // stays at the left of the right drum, so that the two drums do not cover each other.
  const spot = (x, y, r, lo = r, hi = W - r) => ({ x: Math.min(hi, Math.max(lo, x)), y: Math.min(H - r, Math.max(r, y)), r });
  const r = Math.max(34, size * 0.58);
  const spots = {
    left: spot(neck.x - size * 1.45, neck.y + size * 0.9, r, r, W - r * 3),
    right: spot(neck.x + size * 1.45, neck.y + size * 0.9, r, r * 3, W - r),
  };
  if (gong) spots.gong = spot(neck.x, neck.y - size * 2, Math.max(34, size * 0.7));
  return spots;
}

/**
 * One look at the hands of a child. A hand that comes into a drum hits it one time. It hits again
 * only after it goes out of the drum.
 * @param {{left: string|null, right: string|null}} inside the drum of each hand after the last look
 * @param {{side: string, x: number, y: number, seen: boolean}[]} hands on the stage
 * @param {Object<string, {x, y, r}>} spots see drumSpots
 * @returns {{inside: object, hits: string[]}}
 */
export function hitStep(inside, hands, spots) {
  const next = { ...inside };
  const hits = [];
  for (const h of hands) {
    const was = inside[h.side] || null;
    if (!h.seen) {
      next[h.side] = null;
      continue;
    }
    if (was && spots[was] && Math.hypot(h.x - spots[was].x, h.y - spots[was].y) < spots[was].r * LEAVE) continue;
    let now = null;
    for (const [pad, s] of Object.entries(spots)) {
      if (Math.hypot(h.x - s.x, h.y - s.y) < s.r) now = pad;
    }
    next[h.side] = now;
    if (now && now !== was && !hits.includes(now)) hits.push(now);
  }
  return { inside: next, hits };
}

/**
 * Make a beat: a list of pads. Each beat has the left drum and the right drum. A beat with the gong
 * has the gong one time or more, but not two times in a row.
 */
export function makeBeat(n, gong, rand, last = []) {
  for (let tries = 0; tries < 40; tries++) {
    const beat = [];
    for (let i = 0; i < n; i++) {
      const pads = gong && beat[i - 1] !== 'gong' ? PADS : ['left', 'right'];
      beat.push(pads[Math.floor(rand() * pads.length)]);
    }
    const ok = beat.includes('left') && beat.includes('right') && (!gong || beat.includes('gong'));
    if (ok && beat.join() !== last.join()) return beat;
  }
  return gong ? ['left', 'gong', 'right', 'gong'].slice(0, Math.max(3, n)) : ['left', 'right', 'left', 'right'].slice(0, n);
}

/**
 * Make a round.
 * @param {number} level 1 to 4
 * @param {number} step 1 or 2
 * @param {() => number} rand
 * @param {{last?: string[]}} options last: the beat of the last round
 * @returns {{hits: number, beat: string[], gong: boolean}} hits: level 1, the hits of all the
 *   children together that make the lion dance; beat: the beat to play (empty at level 1)
 */
export function makeRound(level, step, rand, { last = [] } = {}) {
  const two = step >= 2;
  if (level <= 1) return { hits: two ? 14 : 10, beat: [], gong: false };
  if (level === 2) return { hits: 0, beat: makeBeat(two ? 3 : 2, false, rand, last), gong: false };
  if (level === 3) return { hits: 0, beat: makeBeat(two ? 4 : 3, false, rand, last), gong: false };
  return { hits: 0, beat: makeBeat(two ? 4 : 3, true, rand, last), gong: true };
}

/**
 * A hit of a child that plays the beat.
 * @param {number} done the pads of the beat that the child played
 * @param {string[]} beat
 * @param {string} pad the pad that the child hit
 * @returns {{done: number, end: boolean, wrong: boolean}} after a wrong pad the child starts again;
 *   a wrong pad that is the first pad of the beat is a new start
 */
export function beatStep(done, beat, pad) {
  if (beat[done] === pad) return { done: done + 1, end: done + 1 >= beat.length, wrong: false };
  const again = beat[0] === pad ? 1 : 0;
  return { done: again, end: again >= beat.length, wrong: true };
}
