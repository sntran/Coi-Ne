// Rules of the village (Làng của con): the places and their games, the repairs of the first day,
// the gifts for the room, and the ways on the map. These functions do not use the DOM.

import { SEASON_GAMES } from './season.js';
import { BOOK_IDS, OLDER_BOOKS, isOlder } from './books.js';

/** The games at each place. Each game of the app is at one place. */
export const PLACE_GAMES = {
  home: ['coloring', 'sorting', 'giaothua', 'snow', 'tet', 'feelings', 'memory', 'where', 'seek', 'spot'],
  garden: ['farm', 'patterns', 'fruit', 'stork'],
  bridge: ['tao', 'numbers', 'bubbles'],
  library: [...BOOK_IDS],
  // The picture of the yard shows children who play Rồng rắn lên mây. So this game is there from the first day.
  dinh: ['hoa', 'lan', 'rongran', 'oanquan', 'taptamvong', 'nuna', 'oantuti', 'choichuyen', 'chichi', 'loco', 'bitmat'],
  banyan: ['cards', 'go', 'fish', 'chess'],
  market: ['market', 'share'],
  school: ['letters', 'shapes', 'trace', 'tones', 'dots'],
  workshop: ['build', 'smash'],
  rong: ['music', 'drum', 'lessons', 'festival', 'band'],
  field: ['kite', 'body', 'rope', 'cau', 'freeze'],
  car: ['flock', 'train'],
};
export const PLACES = Object.keys(PLACE_GAMES);

/** The number of games that a place shows at first. Each star from its games shows one more. */
const FIRST = { home: 3, garden: 2, library: BOOK_IDS.length, dinh: 3 };
const firstCount = (place) => FIRST[place] || 2;

/** The places on the other side of the canal. The child sees them when the bridge is good again. */
export const FAR = ['school', 'workshop', 'rong', 'field', 'car'];

/** The stop on the map where the child stands at each place. */
export const STOP_OF = { bridge: 'bank', sign: 'start' };
export const stopOf = (place) => STOP_OF[place] || place;

export const placeOf = (game) => PLACES.find((p) => PLACE_GAMES[p].includes(game)) || null;

// The repairs of the first day. A piece goes to its own hole. With first, those pieces come before the others:
// the child takes the weeds away, and then the plants come. With order, the pieces go one after the other.
export const REPAIRS = {
  roof: { place: 'home', pieces: ['roof-circle', 'roof-square', 'roof-triangle', 'roof-rectangle'] },
  garden: { place: 'garden', first: ['weed-1', 'weed-2', 'weed-3', 'weed-4', 'weed-5'], pieces: ['plant-carrot', 'plant-tomato', 'plant-melon'] },
  bridge: { place: 'bridge', order: true, pieces: ['plank-1', 'plank-2', 'plank-3', 'plank-4', 'plank-5'] },
};
export const REPAIR_IDS = Object.keys(REPAIRS);
export const repairOf = (place) => REPAIR_IDS.find((id) => REPAIRS[id].place === place) || null;
const allPieces = (id) => [...(REPAIRS[id].first || []), ...REPAIRS[id].pieces];

/** The things for the room, in the order that the child gets them. The first ones are free. */
export const FREE_THINGS = 2;
export const THINGS = ['bed', 'rug', 'lamp', 'frame', 'plant', 'table', 'chair', 'toys', 'star', 'cat', 'shelf', 'clock', 'kite', 'hammock', 'fishbowl', 'drum'];
export const WALL_THINGS = ['frame', 'star', 'clock', 'kite'];
/** The picture of a thing of the room. A thing of the floor has two turns, and a thing of the wall has two walls. */
export const thingFile = (id, turn = turnsOf(id)[0]) => `pictures/world/room-${id}-${turn}.webp`;
export const TURNS = { floor: ['a', 'b'], wall: ['back', 'left'] };
const turnsOf = (id) => (WALL_THINGS.includes(id) ? TURNS.wall : TURNS.floor);

/** The bed and the rug are in the room on the first day. */
const FIRST_ROOM = [{ id: 'bed', x: 43, y: 50, turn: 'a' }, { id: 'rug', x: 52, y: 65, turn: 'a' }];

export function emptyWorld() {
  return { repairs: Object.fromEntries(REPAIR_IDS.map((id) => [id, []])), room: FIRST_ROOM.map((t) => ({ ...t })), at: 'start' };
}

const percent = (v) => Math.min(100, Math.max(0, Math.round(v * 10) / 10));

/** Make good data from the saved data. */
export function normalizeWorld(raw) {
  const world = emptyWorld();
  if (!raw || typeof raw !== 'object') return world;
  for (const id of REPAIR_IDS) {
    const list = raw.repairs?.[id];
    if (Array.isArray(list)) world.repairs[id] = allPieces(id).filter((p) => list.includes(p));
  }
  if (Array.isArray(raw.room)) {
    const seen = new Set();
    world.room = raw.room.filter((t) => t && THINGS.includes(t.id) && Number.isFinite(t.x) && Number.isFinite(t.y) && !seen.has(t.id) && seen.add(t.id))
      .map((t) => ({ id: t.id, x: percent(t.x), y: percent(t.y), turn: turnsOf(t.id).includes(t.turn) ? t.turn : turnsOf(t.id)[0] }));
  }
  if (typeof raw.at === 'string') world.at = raw.at;
  // The child knows the way into the snow globe (js/core/globe.js).
  if (raw.globe === true) world.globe = true;
  return world;
}

// ---- Repairs ----

export const isRepaired = (world, id) => allPieces(id).every((p) => world.repairs[id].includes(p));

/** The pieces that the child can use now: the first pieces, and then the others. */
export function piecesLeft(world, id) {
  const { first = [], pieces } = REPAIRS[id], done = world.repairs[id];
  const early = first.filter((p) => !done.includes(p));
  return early.length ? early : pieces.filter((p) => !done.includes(p));
}

/**
 * Can the piece go to this hole? In a repair with an order, only the next piece can go, and the hole is not important.
 * @returns {boolean}
 */
export function fits(world, id, piece, hole) {
  const left = piecesLeft(world, id);
  if (!left.includes(piece)) return false;
  return REPAIRS[id].order ? left[0] === piece : piece === hole;
}

/** Put a piece in its place. Returns the new data. */
export function putPiece(world, id, piece) {
  if (!allPieces(id).includes(piece) || world.repairs[id].includes(piece)) return world;
  return { ...world, repairs: { ...world.repairs, [id]: [...world.repairs[id], piece] } };
}

// ---- Places ----

/** Can the child go to the place? The far places need the bridge. With all, a parent opened all the places. */
export const isOpen = (world, place, all = false) => all || !FAR.includes(place) || isRepaired(world, 'bridge');

/** The repair that the child must do at the place now, or null. */
export function repairNow(world, place, all = false) {
  const id = repairOf(place);
  return id && !all && !isRepaired(world, id) ? id : null;
}

/**
 * The games that the place shows now. More stars at the place give more games. A button at the place shows all of them (js/core/places.js).
 * @param {(game: string) => number} starsIn the stars of a game
 * @param {string[]} [asleep] the games of another season (js/logic/season.js)
 * @param {(game: string) => boolean} [played] did the child play the game before?
 */
export function gamesAt(place, starsIn, all = false, asleep = [], played = () => false) {
  const games = PLACE_GAMES[place].filter((g) => !asleep.includes(g));
  if (all) return games;
  const stars = games.reduce((n, g) => n + starsIn(g), 0);
  // A game that the child played before is always there, so that the child finds it again. A game of the season is there too, because it
  // stays only for some days.
  return games.filter((g, i) => i < firstCount(place) + stars || starsIn(g) > 0 || played(g) || SEASON_GAMES.includes(g));
}

export const NEEDS = 3;
/**
 * The bubbles on the map: where somebody needs the child, or wants to play. Never more than 3.
 * The repairs come first, then the game that calls. Then each place asks for the game with the fewest stars. The day
 * changes the places.
 * @param {string[]} [options.call] the games where something waits for the child, for example a present on the snow island
 * @param {string[]} [options.asleep] the games of another season
 * @returns {Array<{place: string, repair?: string, game?: string, calls?: boolean}>}
 */
export function needs(world, starsIn, { all = false, day = 0, call = [], asleep = [] } = {}) {
  const list = REPAIR_IDS.filter((id) => repairNow(world, REPAIRS[id].place, all)).map((id) => ({ place: REPAIRS[id].place, repair: id }));
  const free = PLACES.filter((p) => isOpen(world, p, all) && !repairNow(world, p, all));
  for (const game of call) if (free.includes(placeOf(game)) && list.length < NEEDS && !list.some((n) => n.place === placeOf(game))) list.push({ place: placeOf(game), game, calls: true });
  // On the first day only the repairs ask, so the child sees one clear thing after the other.
  for (let i = 0; i < free.length && list.length < NEEDS; i++) {
    const place = free[(i * 3 + day) % free.length];
    if (list.some((n) => n.place === place)) continue;
    // A book for older children calls only a child who finished one of them.
    const older = OLDER_BOOKS.some((g) => starsIn(g) > 0);
    const game = gamesAt(place, starsIn, all, asleep).filter((g) => older || !isOlder(g)).reduce((a, b) => (starsIn(b) < starsIn(a) ? b : a));
    list.push({ place, game });
  }
  return list;
}

/**
 * The shortest way between two stops of the map.
 * @param {Object<string, number[]>} stops the points
 * @param {string[][]} ways the pairs of stops with a way between them
 * @returns {string[]} the stops from the first to the last
 */
export function route(stops, ways, from, to) {
  if (!stops[from] || !stops[to]) return stops[to] ? [to] : [];
  const far = (a, b) => Math.hypot(stops[a][0] - stops[b][0], stops[a][1] - stops[b][1]);
  const cost = { [from]: 0 }, before = {}, open = new Set([from]);
  while (open.size) {
    const here = [...open].reduce((a, b) => (cost[b] < cost[a] ? b : a));
    if (here === to) break;
    open.delete(here);
    for (const pair of ways) {
      if (!pair.includes(here)) continue;
      const next = pair[0] === here ? pair[1] : pair[0], c = cost[here] + far(here, next);
      if (cost[next] != null && cost[next] <= c) continue;
      cost[next] = c; before[next] = here; open.add(next);
    }
  }
  if (cost[to] == null) return [to];
  const list = [to];
  while (list[0] !== from) list.unshift(before[list[0]]);
  return list;
}

// ---- The room ----

export const thingCount = (stars) => Math.min(THINGS.length, FREE_THINGS + Math.max(0, Math.floor(stars || 0)));
/** The things that the child has. */
export const thingsFor = (stars) => THINGS.slice(0, thingCount(stars));
/** The thing that a new star gives, or null. */
export function newThing(before, after) {
  const b = thingCount(after);
  return b > thingCount(before) ? THINGS[b - 1] : null;
}
/** The things that the child has and that are not in the room yet. */
export const thingsInBox = (world, stars) => thingsFor(stars).filter((id) => !world.room.some((t) => t.id === id));

const inside = (poly, [x, y]) => {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
    const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (c !== 0 && sign !== 0 && Math.sign(c) !== sign) return false;
    if (c !== 0) sign = Math.sign(c);
  }
  return true;
};
/** The nearest point in a shape with no holes and no corners that go in. */
export function nearest(poly, point) {
  if (inside(poly, point)) return point;
  let best = null, far = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], dx = bx - ax, dy = by - ay;
    const k = Math.min(1, Math.max(0, ((point[0] - ax) * dx + (point[1] - ay) * dy) / (dx * dx + dy * dy)));
    const p = [ax + dx * k, ay + dy * k], d = Math.hypot(p[0] - point[0], p[1] - point[1]);
    if (d < far) { far = d; best = p; }
  }
  return best;
}

/**
 * Put a thing in the room, or move it. A thing of the wall goes to the nearest wall and turns to it.
 * @param {{floor: number[][], back: number[][], left: number[][]}} areas the shapes in percent of the picture
 */
export function placeThing(world, areas, id, x, y, turn = null) {
  const old = world.room.find((t) => t.id === id);
  let at, side;
  if (WALL_THINGS.includes(id)) {
    const both = TURNS.wall.map((name) => ({ name, p: nearest(areas[name], [x, y]) }));
    const gap = ({ p }) => Math.hypot(p[0] - x, p[1] - y);
    const best = gap(both[1]) < gap(both[0]) ? both[1] : both[0];
    at = best.p; side = best.name;
  } else {
    at = nearest(areas.floor, [x, y]);
    side = turn || old?.turn || TURNS.floor[0];
  }
  const thing = { id, x: percent(at[0]), y: percent(at[1]), turn: side };
  return { ...world, room: [...world.room.filter((t) => t.id !== id), thing] };
}

/** The things at a correct place: a thing that is outside the shapes comes to their edge. */
export const keepInside = (room, areas) => room.map((t) => {
  const [x, y] = nearest(areas[WALL_THINGS.includes(t.id) ? t.turn : 'floor'], [t.x, t.y]).map(percent);
  return { ...t, x, y };
});

/** Turn a thing of the floor. A thing of the wall does not turn. */
export function turnThing(world, id) {
  if (WALL_THINGS.includes(id)) return world;
  return { ...world, room: world.room.map((t) => (t.id === id ? { ...t, turn: t.turn === 'a' ? 'b' : 'a' } : t)) };
}

/** Put a thing back in the box. */
export const takeThing = (world, id) => ({ ...world, room: world.room.filter((t) => t.id !== id) });

/** The things from the back to the front: the walls, the rug, and then the things of the floor. */
export function backToFront(room) {
  const layer = (t) => (WALL_THINGS.includes(t.id) ? 0 : t.id === 'rug' ? 1 : 2);
  return [...room].sort((a, b) => layer(a) - layer(b) || a.y - b.y);
}
