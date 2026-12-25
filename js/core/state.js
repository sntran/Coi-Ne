// The state of the app in the browser: settings, level progress, and the gallery.
// The rules are in js/logic/save.js and js/logic/progress.js.

import {
  createStore, loadSettings, saveSettings, loadGallery, saveToGallery, removeFromGallery,
} from '../logic/save.js';
import {
  normalizeProgress, getLevel, setLevel, recordAnswer, getStep, moveStep, stepsIn, hasPlayed } from '../logic/progress.js';
import { normalizeBook } from '../logic/stickers.js';
import { normalizeWorld, isRepaired, REPAIR_IDS } from '../logic/world.js';
import { normalizeSnow, gameDone } from '../logic/snow.js';
import { normalizeTet, treeCalls } from '../logic/tet.js';
import { normalizeTao, taoCalls } from '../logic/tao.js';
import { normalizeShelf } from '../logic/books.js';
import { normalizeHoa, streetCalls } from '../logic/hoa.js';
import { normalizeNights, nightCalls } from '../logic/giaothua.js';
import { normalizeLan, lionCalls } from '../logic/lan.js';
import { asleep, daysToTet, inSeason } from '../logic/season.js';
import { today, travels } from './clock.js';

function browserStorage() {
  try {
    const k = 'coine.test';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    const map = new Map();
    return { getItem: (x) => map.get(x) ?? null, setItem: (x, v) => map.set(x, String(v)), removeItem: (x) => map.delete(x) };
  }
}

const store = createStore(browserStorage());
let settings = loadSettings(store);
let progress = normalizeProgress(store.read('progress', null));
let gallery = loadGallery(store);
let stickerBook = normalizeBook(store.read('stickers', null));
let world = normalizeWorld(store.read('world', null));
let snow = normalizeSnow(store.read('snow', null));
let tet = normalizeTet(store.read('tet', null));
let tao = normalizeTao(store.read('tao', null));
let shelf = normalizeShelf(store.read('shelf', null));
let hoa = normalizeHoa(store.read('hoa', null));
let lan = normalizeLan(store.read('lan', null));
let nights = normalizeNights(store.read('nights', null));

export function getSettings() {
  return settings;
}

export function updateSettings(patch) {
  settings = { ...settings, ...patch };
  saveSettings(store, settings);
  return settings;
}

export function gameLevel(game) {
  return getLevel(progress, game);
}

/** The step of a game in its level. A higher step is a little harder. */
export function gameStep(game) {
  return getStep(progress, game);
}

/** The good rounds in a row at this step (0 to 2). The piano lessons use it for the three plays of a song. */
export function goodRun(game) {
  return progress.games[game]?.up || 0;
}

/**
 * Set the level of a game. A parent sets it in the settings. The game sets it after a star (auto).
 * @param {number} [step] the step in the new level, 1 if not given
 */
export function changeLevel(game, level, auto = false, step = 1) {
  progress = setLevel(progress, game, level, auto, step);
  store.write('progress', progress);
  return getLevel(progress, game);
}

/** The last step of the level before. The game goes back to it when a new level is too hard. */
export function levelBack(game) {
  const level = Math.max(1, gameLevel(game) - 1);
  return changeLevel(game, level, false, stepsIn(game, level));
}

/**
 * Move the step of a game up or down after an answer or a round.
 * @param {boolean|null} good
 * @returns {'up'|'down'|'levelDown'|null}
 */
export function rampStep(game, good) {
  const result = moveStep(progress, game, good);
  progress = result.progress;
  store.write('progress', progress);
  return result.change;
}

export function gameStars(game) {
  return progress.games[game]?.stars || 0;
}

export const gamePlayed = (game) => hasPlayed(progress, game);

export function record(game, correct) {
  const result = recordAnswer(progress, game, correct);
  progress = result.progress;
  store.write('progress', progress);
  // A good round in the game that Sỏi asked for brings a present to the snow island.
  const next = correct ? gameDone(snow, game) : snow, present = next !== snow;
  if (present) saveSnow(next);
  return { ...result, present };
}

export function getGallery() {
  return gallery;
}

export function putInGallery(item) {
  const result = saveToGallery(gallery, item);
  gallery = result.list;
  store.write('gallery', gallery);
  return result.entry;
}

export function deleteFromGallery(id) {
  gallery = removeFromGallery(gallery, id);
  store.write('gallery', gallery);
}

/** All the stars of the child, in all games. */
export function totalStars() {
  return Object.values(progress.games).reduce((n, g) => n + (g.stars || 0), 0);
}

export function getStickerBook() {
  return stickerBook;
}

export function saveStickerBook(book) {
  stickerBook = book;
  store.write('stickers', book);
}

/** The village of the child: the repairs, the room, and where the child stands (see js/logic/world.js). */
export function getWorld() {
  return world;
}

export function saveWorld(next) {
  world = next;
  store.write('world', world);
  return world;
}

/** The snow island of the child (see js/logic/snow.js). */
export function getSnow() {
  return snow;
}

export function saveSnow(next) {
  snow = next;
  store.write('snow', snow);
  return snow;
}

/** The mai trees of the child, one for each year, and one for the days of the calendar (see js/logic/tet.js). */
export function getTet() {
  return tet;
}

export function saveTet(next) {
  tet = next;
  store.write('tet', tet);
  return tet;
}
/** The mai tree waits for the child today. */
export const treeWaits = () => treeCalls(tet, today(), travels());

/** Keep the version of the app that runs now. Gives the version of the visit before, or null. */
export function seenVersion(version) {
  const last = store.read('version', null);
  if (last !== version) store.write('version', version);
  return typeof last === 'string' ? last : null;
}

/** The books of the library: the page where the child stopped, and how many times the child read it (see js/logic/books.js). */
export function getShelf() {
  return shelf;
}

export function saveShelf(next) {
  shelf = next;
  store.write('shelf', shelf);
  return shelf;
}

/** The flights of the kitchen gods in each year (see js/logic/tao.js). */
export function getTao() {
  return tao;
}

export function saveTao(next) {
  tao = next;
  store.write('tao', tao);
  return tao;
}
/** The kitchen gods wait for the child at the river. */
export const taoWaits = () => taoCalls(tao, today(), travels());

/** The flower streets of the child, one for each year (see js/logic/hoa.js). */
export function getHoa() {
  return hoa;
}

export function saveHoa(next) {
  hoa = next;
  store.write('hoa', hoa);
  return hoa;
}
/** A flower boat waits for the child at the landing. */
export const boatWaits = () => streetCalls(hoa, today(), daysToTet(today()), travels());

/** The last evening of each year (see js/logic/giaothua.js). */
export function getNights() {
  return nights;
}

export function saveNights(next) {
  nights = next;
  store.write('nights', nights);
  return nights;
}
/** The family waits for the child at the pot of bánh tét. */
export const nightWaits = () => inSeason('giaothua', today()) && nightCalls(nights, today(), travels());

/** The envelopes and the lion dances of each year (see js/logic/lan.js). */
export function getLan() {
  return lan;
}

export function saveLan(next) {
  lan = next;
  store.write('lan', lan);
  return lan;
}
/** The grandparents and the lion wait for the child in the flower street. */
export const lionWaits = () => lionCalls(lan, today(), travels());

/** The games of another season. They sleep today. */
export const sleepingGames = () => asleep(today());

/** The gifts for the room come from the stars and from the repairs. */
export function giftCount() {
  return totalStars() + REPAIR_IDS.filter((id) => isRepaired(world, id)).length;
}

/** Read saved data of a game, for example the songs of the studio. */
export function readData(name, fallback) {
  return store.read(name, fallback);
}

/** Save data of a game. Returns false when the browser cannot save. */
export function writeData(name, value) {
  return store.write(name, value);
}
