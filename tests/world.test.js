// Tests for the rules of the village (js/logic/world.js).

import test from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BOOK_IDS, OLDER_BOOKS } from '../js/logic/books.js';
import * as W from '../js/logic/world.js';
import { ALL_GAMES, EXPLORE_APPS, gamePicture } from '../js/core/game-icons.js';
import { ROOT, readJson } from './helpers.js';
import { asleep } from '../js/logic/season.js';

const none = () => 0;
const repaired = (...ids) => ids.reduce((w, id) => [...(W.REPAIRS[id].first || []), ...W.REPAIRS[id].pieces].reduce((v, p) => W.putPiece(v, id, p), w), W.emptyWorld());

test('each game is at one place, and each place has games', () => {
  const all = W.PLACES.flatMap((p) => W.PLACE_GAMES[p]);
  assert.deepEqual([...all].sort(), [...ALL_GAMES, ...EXPLORE_APPS].sort());
  for (const p of W.PLACES) assert.ok(W.PLACE_GAMES[p].length >= 2, p);
  for (const g of all) assert.ok(W.PLACE_GAMES[W.placeOf(g)].includes(g));
  assert.equal(W.placeOf('stickers'), null);
});

test('the roof: a piece fits only its own hole', () => {
  let w = W.emptyWorld();
  assert.equal(W.fits(w, 'roof', 'roof-circle', 'roof-square'), false);
  assert.equal(W.fits(w, 'roof', 'roof-circle', 'roof-circle'), true);
  w = W.putPiece(w, 'roof', 'roof-circle');
  assert.equal(W.fits(w, 'roof', 'roof-circle', 'roof-circle'), false, 'a piece goes in one time');
  assert.equal(W.piecesLeft(w, 'roof').length, 3);
  assert.equal(W.isRepaired(w, 'roof'), false);
  assert.equal(W.isRepaired(repaired('roof'), 'roof'), true);
});

test('the garden: the weeds go first, and then the plants come', () => {
  let w = W.emptyWorld();
  assert.deepEqual(W.piecesLeft(w, 'garden'), W.REPAIRS.garden.first);
  assert.equal(W.fits(w, 'garden', 'plant-carrot', 'plant-carrot'), false);
  for (const p of W.REPAIRS.garden.first) w = W.putPiece(w, 'garden', p);
  assert.deepEqual(W.piecesLeft(w, 'garden'), W.REPAIRS.garden.pieces);
  assert.equal(W.fits(w, 'garden', 'plant-carrot', 'plant-carrot'), true);
});

test('the bridge: the planks go in the order of the numbers', () => {
  let w = W.emptyWorld();
  assert.equal(W.fits(w, 'bridge', 'plank-2', 'plank-2'), false);
  assert.equal(W.fits(w, 'bridge', 'plank-1', 'plank-4'), true, 'the hole is not important');
  w = W.putPiece(w, 'bridge', 'plank-1');
  assert.equal(W.fits(w, 'bridge', 'plank-2', null), true);
});

test('the bridge opens the far places, and a parent can open all of them', () => {
  const w = W.emptyWorld();
  for (const p of W.PLACES) assert.equal(W.isOpen(w, p), !W.FAR.includes(p), p);
  for (const p of W.PLACES) assert.equal(W.isOpen(repaired('bridge'), p), true);
  for (const p of W.PLACES) assert.equal(W.isOpen(w, p, true), true);
  assert.equal(W.repairNow(w, 'home'), 'roof');
  assert.equal(W.repairNow(w, 'home', true), null);
  assert.equal(W.repairNow(w, 'dinh'), null);
});

test('a place shows some games, and each star shows one more', () => {
  assert.deepEqual(W.gamesAt('dinh', none), W.PLACE_GAMES.dinh.slice(0, 3));
  assert.equal(W.gamesAt('dinh', (g) => (g === 'oanquan' ? 2 : 0)).length, 5);
  assert.equal(W.gamesAt('dinh', none, true).length, 11);
  assert.ok(W.gamesAt('home', (g) => (g === 'spot' ? 1 : 0)).includes('spot'), 'a game with a star stays');
  assert.ok(W.gamesAt('dinh', none, false, [], (g) => g === 'bitmat').includes('bitmat'), 'a game that the child played stays');
  // The picture of the yard shows this game.
  assert.ok(W.gamesAt('dinh', none, false, asleep('2026-07-01')).slice(0, 1).includes('rongran'));
  // Four season games are open on one day at most. The books are all together in the library.
  assert.deepEqual(W.gamesAt('library', none), BOOK_IDS);
  for (const [day, most] of [['2026-07-01', 14], ['2026-12-24', 14], ['2027-02-05', 16], ['2027-02-06', 16]]) {
    const open = W.PLACES.filter((p) => p !== 'library' && W.isOpen(W.emptyWorld(), p)).flatMap((p) => W.gamesAt(p, none, false, asleep(day)));
    assert.ok(open.length <= most, `${open.length} games on the first day, ${day}`);
  }
});

test('the bubbles: the repairs first, never more than 3, and each at another place', () => {
  assert.deepEqual(W.needs(W.emptyWorld(), none).map((n) => n.repair), ['roof', 'garden', 'bridge']);
  for (const w of [repaired('roof'), repaired('roof', 'garden'), repaired('roof', 'garden', 'bridge')]) for (let day = 0; day < 20; day++) {
    const list = W.needs(w, none, { day });
    assert.equal(list.length, 3);
    assert.equal(new Set(list.map((n) => n.place)).size, 3);
    for (const n of list) {
      assert.ok(W.isOpen(w, n.place));
      if (n.game) assert.ok(W.gamesAt(n.place, none).includes(n.game));
    }
  }
});

test('a book for older children does not call a child who did not finish one', () => {
  const w = repaired('roof', 'garden', 'bridge'), call = (stars) => new Set(Array.from({ length: 20 }, (_, day) => W.needs(w, stars, { day }).find((n) => n.place === 'library')?.game).filter(Boolean));
  const young = (g) => (BOOK_IDS.includes(g) && !OLDER_BOOKS.includes(g) ? 3 : 0);
  for (const g of call(young)) assert.ok(!OLDER_BOOKS.includes(g), g);
  assert.ok([...call((g) => young(g) + (g === 'cuoi' ? 1 : 0))].some((g) => OLDER_BOOKS.includes(g)));
});

test('a game that calls gets a bubble at its place, after the repairs', () => {
  assert.ok(!W.needs(W.emptyWorld(), none, { call: ['snow'] }).some((n) => n.calls), 'the roof is broken');
  for (const w of [repaired('roof'), repaired('roof', 'garden'), repaired('roof', 'garden', 'bridge')]) for (let day = 0; day < 20; day++) {
    const list = W.needs(w, none, { day, call: ['snow'] });
    assert.equal(list.length, 3);
    assert.equal(new Set(list.map((n) => n.place)).size, 3);
    assert.deepEqual(list.filter((n) => n.calls), [{ place: 'home', game: 'snow', calls: true }]);
  }
});

test('a game of another season is not at its place, and it does not ask for the child', () => {
  const none = () => 0, all = W.gamesAt('home', none, true), some = W.gamesAt('home', none, true, ['snow', 'tet']);
  assert.ok(all.includes('snow') && all.includes('tet'));
  assert.deepEqual(some, all.filter((g) => !['snow', 'tet'].includes(g)));
  // A game of the season is always at its place, also for a child with no stars.
  assert.deepEqual(W.gamesAt('home', none, false, asleep('2026-12-24')), ['coloring', 'sorting', 'snow']);
  assert.deepEqual(W.gamesAt('home', none, false, asleep('2027-02-05')), ['coloring', 'sorting', 'giaothua', 'tet']);
  assert.deepEqual(W.gamesAt('home', none, false, asleep('2027-07-01')).length, 3);
  const w = repaired('roof', 'garden', 'bridge');
  for (let day = 0; day < 40; day++) assert.ok(!W.needs(w, none, { all: true, day, asleep: ['snow', 'tet'] }).some((n) => ['snow', 'tet'].includes(n.game)), `day ${day}`);
});

test('the village remembers that the child knows the way into the snow globe', () => {
  assert.equal(W.normalizeWorld({ globe: true }).globe, true);
  assert.ok(!('globe' in W.normalizeWorld({ globe: 'yes' })));
  assert.ok(!('globe' in W.emptyWorld()));
});

test('the way on the map is the shortest way', () => {
  const stops = { a: [0, 0], b: [10, 0], c: [10, 10], d: [0, 30], e: [50, 50] };
  const ways = [['a', 'b'], ['b', 'c'], ['a', 'd'], ['d', 'c']];
  assert.deepEqual(W.route(stops, ways, 'a', 'c'), ['a', 'b', 'c']);
  assert.deepEqual(W.route(stops, ways, 'c', 'a'), ['c', 'b', 'a']);
  assert.deepEqual(W.route(stops, ways, 'a', 'a'), ['a']);
  assert.deepEqual(W.route(stops, ways, 'a', 'e'), ['e'], 'no way: go there directly');
  assert.deepEqual(W.route(stops, ways, 'old', 'b'), ['b'], 'an old saved stop');
});

test('each star gives a thing for the room, until the child has all of them', () => {
  assert.deepEqual(W.thingsFor(0), ['bed', 'rug']);
  assert.equal(W.newThing(0, 1), 'lamp');
  assert.equal(W.newThing(1, 1), null);
  assert.equal(W.newThing(100, 101), null);
  assert.equal(W.thingsFor(100).length, W.THINGS.length);
  assert.deepEqual(W.thingsInBox(W.emptyWorld(), 1), ['lamp']);
});

const AREAS = { floor: [[20, 60], [50, 45], [80, 60], [50, 80]], back: [[50, 10], [80, 20], [80, 45], [50, 32]], left: [[20, 20], [50, 10], [50, 32], [20, 45]] };

test('a thing of the floor stays on the floor, and a thing of the wall turns to its wall', () => {
  let w = W.placeThing(W.emptyWorld(), AREAS, 'lamp', 50, 60);
  assert.deepEqual(w.room.at(-1), { id: 'lamp', x: 50, y: 60, turn: 'a' });
  w = W.placeThing(w, AREAS, 'lamp', 50, 99);
  assert.deepEqual(w.room.at(-1), { id: 'lamp', x: 50, y: 80, turn: 'a' });
  assert.equal(w.room.filter((t) => t.id === 'lamp').length, 1);
  w = W.turnThing(w, 'lamp');
  assert.equal(w.room.at(-1).turn, 'b');
  assert.equal(W.placeThing(w, AREAS, 'lamp', 50, 60).room.at(-1).turn, 'b', 'a move keeps the turn');
  w = W.placeThing(w, AREAS, 'clock', 30, 25);
  assert.equal(w.room.at(-1).turn, 'left');
  w = W.placeThing(w, AREAS, 'clock', 70, 25);
  assert.equal(w.room.at(-1).turn, 'back');
  assert.equal(W.turnThing(w, 'clock').room.at(-1).turn, 'back');
  assert.ok(!W.takeThing(w, 'clock').room.some((t) => t.id === 'clock'));
});

test('a saved thing that is outside the room comes back to its edge', () => {
  const room = [{ id: 'bed', x: 50, y: 60, turn: 'b' }, { id: 'lamp', x: 50, y: 99, turn: 'a' }, { id: 'clock', x: 1, y: 25, turn: 'left' }];
  const [bed, lamp, clock] = W.keepInside(room, AREAS);
  assert.deepEqual(bed, room[0], 'a thing in the room stays where it is');
  assert.deepEqual(lamp, { id: 'lamp', x: 50, y: 80, turn: 'a' });
  assert.deepEqual(clock, { id: 'clock', x: 20, y: 25, turn: 'left' });
});

test('the first things are in the room, also in the real picture', () => {
  const data = readJson('data/world.json');
  assert.deepEqual(W.keepInside(W.emptyWorld().room, data.room), W.emptyWorld().room);
});

test('the rug is always under the other things', () => {
  const order = W.backToFront([{ id: 'bed', y: 50 }, { id: 'rug', y: 90 }, { id: 'lamp', y: 40 }, { id: 'clock', y: 95 }]).map((t) => t.id);
  assert.deepEqual(order, ['clock', 'rug', 'lamp', 'bed']);
});

test('bad saved data gives good data', () => {
  assert.deepEqual(W.normalizeWorld(null), W.emptyWorld());
  assert.deepEqual(W.normalizeWorld({ repairs: 5, room: 'x', at: 7 }), W.emptyWorld());
  const w = W.normalizeWorld({ repairs: { roof: ['roof-circle', 'x'] }, room: [{ id: 'lamp', x: 400, y: 20, turn: 'q' }, { id: 'lamp', x: 1, y: 1 }, { id: 'no', x: 1, y: 1 }], at: 'yard' });
  assert.deepEqual(w.repairs.roof, ['roof-circle']);
  assert.deepEqual(w.room, [{ id: 'lamp', x: 100, y: 20, turn: 'a' }]);
  assert.equal(w.at, 'yard');
  const all = repaired('roof', 'garden', 'bridge');
  assert.deepEqual(W.normalizeWorld(JSON.parse(JSON.stringify(all))), all);
});

test('each picture of the village is in the repository, with its place in data/world.json', () => {
  const data = readJson('data/world.json');
  const need = (name) => assert.ok(existsSync(join(ROOT, 'pictures/world', `${name}.webp`)), name);
  const isBox = (box, name) => assert.ok(Array.isArray(box) && box.length === 4 && box.every(Number.isFinite), name);
  for (const g of [...ALL_GAMES, ...EXPLORE_APPS]) assert.ok(existsSync(join(ROOT, gamePicture(g))), g);
  for (const layout of ['tall', 'wide']) {
    const map = data.map[layout];
    need(`map-${layout}`);
    for (const id of [...W.REPAIR_IDS, 'clouds']) { need(`map-${layout}-${id}`); isBox(map.patches[id], `${layout} ${id}`); }
    for (const id of W.PLACES) {
      assert.ok(map.places[id] && map.stops[W.stopOf(id)], `${layout} ${id}`);
      need(`${id}-${layout}`);
      const { pieces, first } = data.views[id][layout];
      if (first) need(`${id}-${layout}-first`);
      for (const [piece, box] of Object.entries(pieces || {})) { need(`${piece}-${layout}`); isBox(box, `${layout} ${piece}`); }
    }
    for (const { first = [], pieces } of Object.values(W.REPAIRS)) for (const p of [...first, ...pieces]) need(`${p}-${layout}`);
  }
  for (const id of W.THINGS) for (const turn of W.WALL_THINGS.includes(id) ? ['back', 'left'] : ['a', 'b']) { need(`room-${id}-${turn}`); isBox(data.things[`${id}-${turn}`], `${id} ${turn}`); }
  for (const name of ['room', 'room-out-tall', 'room-out-wide']) need(name);
});

test('the list of all the games has each group', () => {
  const home = fs.readFileSync('js/core/home.js', 'utf8'), icons = fs.readFileSync('js/core/game-icons.js', 'utf8');
  const groups = [...icons.match(/export const ALL_GAMES = \[(.*)\]/)[1].matchAll(/\.\.\.(\w+)/g)].map((m) => m[1]);
  assert.ok(groups.length >= 7);
  for (const g of groups) assert.match(home, new RegExp(`group\\([^\\n]*\\b${g}\\b`), g);
});
