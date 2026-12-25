// Level progress for each game. These functions do not use the DOM.
//
// Each level has one or more steps. A step makes the same game a little harder,
// for example larger numbers or a faster hand. The steps follow the child:
// - After UP_AFTER good answers in a row, the game goes one step up.
// - After DOWN_AFTER hard answers in a row, the game goes one step down.
// This holds most answers correct, with some effort (near 80 to 85 percent).
// At the last step of a level, a star takes the child to the next level. The child does not choose.
// If the child came to a level this way and its first step is too hard (DOWN_AFTER + 1 hard answers
// in a row), the game goes back to the last step of the level before.

import { BOOK_IDS, isBook, problemsIn } from './books.js';

export const STREAK_FOR_STAR = 5;
/** A book of the library gives its star after all its problems, because one problem takes more time than one answer. */
export const starAfter = (game) => (isBook(game) ? problemsIn(game) : STREAK_FOR_STAR);
export const UP_AFTER = 3;
export const DOWN_AFTER = 2;

export const MAX_LEVELS = Object.freeze({
  coloring: 1,
  numbers: 5,
  patterns: 9,
  shapes: 3,
  sorting: 2,
  letters: 3,
  memory: 4,
  oanquan: 3,
  taptamvong: 3,
  oantuti: 1,
  choichuyen: 3,
  tones: 3,
  trace: 2,
  dots: 2,
  where: 3,
  feelings: 3,
  market: 4,
  music: 1,
  festival: 1,
  share: 3,
  chichi: 2,
  nuna: 2,
  loco: 2,
  bitmat: 2,
  rongran: 2,
  go: 6,
  chess: 8,
  spot: 3,
  seek: 4,
  cards: 3,
  fish: 3,
  lessons: 7,
  body: 4,
  bubbles: 4,
  freeze: 4,
  stork: 4,
  rope: 4,
  train: 4,
  drum: 4,
  fruit: 4,
  kite: 4,
  cau: 4,
  band: 4,
  snow: 1,
  tet: 1,
  tao: 1,
  hoa: 1,
  giaothua: 1,
  lan: 1,
  build: 4,
  farm: 4,
  // The books of the library: the numbers get larger with the steps (js/logic/devices.js).
  ...Object.fromEntries(BOOK_IDS.map((id) => [id, 1])),
});

// The number of steps in each level. A game that is not in this list has 1 step in each level.
export const STEPS = Object.freeze({
  numbers: [3, 3, 3, 3, 4],
  patterns: [2, 2, 2, 2, 2, 2, 2, 2, 2],
  sorting: [2, 2],
  letters: [1, 2, 3],
  tones: [1, 1, 3],
  memory: [1, 1, 1, 3],
  shapes: [1, 3, 3],
  market: [2, 2, 3, 3],
  share: [2, 2, 3],
  taptamvong: [1, 3, 4],
  chichi: [2, 4],
  choichuyen: [1, 1, 3],
  nuna: [1, 2],
  loco: [2, 2],
  bitmat: [2, 3],
  rongran: [2, 3],
  oanquan: [1, 2, 3],
  // The lessons of each unit of Học đàn (LESSON_COUNTS in lessons.js).
  lessons: [6, 6, 6, 6, 6, 6, 5],
  // The steps of Cờ vây (GO_STEPS in go.js).
  go: [3, 2, 3, 3, 3, 2],
  // The steps of Cờ vua (CHESS_STEPS in chess.js).
  chess: [3, 3, 3, 3, 3, 3, 3, 3],
  // The steps of the body games (BODY_STEPS in bodyparts.js, BUBBLE_STEPS in bubbles.js).
  body: [2, 2, 2, 2],
  bubbles: [2, 2, 2, 2],
  // FREEZE_STEPS in freeze.js, STORK_STEPS in stork.js.
  freeze: [2, 2, 2, 2],
  stork: [2, 2, 2, 2],
  // ROPE_STEPS in rope.js, TRAIN_STEPS in train.js, DRUM_STEPS in drum.js.
  rope: [2, 2, 2, 2],
  train: [2, 2, 2, 2],
  drum: [2, 2, 2, 2],
  // FRUIT_STEPS in fruit.js, KITE_STEPS in kite.js, CAU_STEPS in cau.js.
  fruit: [2, 2, 2, 2],
  kite: [2, 2, 2, 2],
  cau: [2, 2, 2, 2],
  // BAND_STEPS in band.js.
  band: [2, 2, 2, 2],
  // BUILD_STEPS in build.js and FARM_STEPS in farm.js.
  build: [2, 2, 2, 2],
  farm: [2, 2, 2, 2],
  ...Object.fromEntries(BOOK_IDS.map((id) => [id, [3]])),
});

// In these games the next level is another kind of play, not a harder one. For example, Cảm xúc
// goes from stories to slow breaths, and Tập viết goes from letters to digits. Each round of these
// levels is correct, so the game cannot see when the child does not like the new level.
// At the last step, Sỏi asks the child before the game goes to the next level.
export const ASK_NEXT = Object.freeze(new Set(['feelings', 'trace']));

/** The number of steps in a level of a game. */
export function stepsIn(game, level) {
  const list = STEPS[game];
  return (list && list[clampLevel(game, level) - 1]) || 1;
}

export function clampStep(game, level, step) {
  const n = Math.floor(Number(step) || 1);
  return Math.min(stepsIn(game, level), Math.max(1, n));
}

export function emptyProgress() {
  return { games: {} };
}

export function normalizeProgress(raw) {
  const progress = emptyProgress();
  const games = raw && typeof raw === 'object' && raw.games && typeof raw.games === 'object' ? raw.games : {};
  for (const id of Object.keys(MAX_LEVELS)) {
    const g = games[id] || {};
    const level = clampLevel(id, g.level);
    progress.games[id] = {
      level,
      streak: count(g.streak),
      stars: count(g.stars),
      step: clampStep(id, level, g.step),
      up: count(g.up),
      down: count(g.down),
      auto: g.auto === true,
    };
  }
  return progress;
}

function count(value) {
  return Math.max(0, Math.floor(Number(value) || 0));
}

export function clampLevel(game, level) {
  const max = MAX_LEVELS[game] || 1;
  const n = Math.floor(Number(level) || 1);
  return Math.min(max, Math.max(1, n));
}

function gameState(progress, game) {
  return progress.games[game] || { level: 1, streak: 0, stars: 0, step: 1, up: 0, down: 0, auto: false };
}

/** Did the child play a round of the game before? */
export function hasPlayed(progress, game) {
  const { level, step, streak, stars, up, down } = gameState(progress, game);
  return level > 1 || step > 1 || streak + stars + up + down > 0;
}

export function getLevel(progress, game) {
  return clampLevel(game, gameState(progress, game).level);
}

export function getStep(progress, game) {
  const g = gameState(progress, game);
  return clampStep(game, g.level, g.step);
}

/**
 * Set the level of a game, for example from the settings. The game starts at step 1.
 * @param {boolean} auto true when the game changed the level by itself, not a parent.
 * @param {number} step the step in the new level.
 */
export function setLevel(progress, game, level, auto = false, step = 1) {
  const g = gameState(progress, game);
  const l = clampLevel(game, level);
  return {
    ...progress,
    games: {
      ...progress.games,
      [game]: { ...g, level: l, streak: 0, step: clampStep(game, l, step), up: 0, down: 0, auto },
    },
  };
}

/**
 * Move the step of a game after one answer or one round.
 * @param {boolean|null} good true for a good answer, false for a hard answer, null for no change.
 * @returns {{progress: object, change: 'up'|'down'|'levelDown'|null}}
 *   levelDown: the child came to this level by a star, and step 1 is too hard.
 *   Then the caller sets the previous level.
 */
export function moveStep(progress, game, good) {
  if (good !== true && good !== false) return { progress, change: null };
  const g = gameState(progress, game);
  const level = clampLevel(game, g.level);
  let step = clampStep(game, level, g.step);
  let up = good ? (g.up || 0) + 1 : 0;
  let down = good ? 0 : (g.down || 0) + 1;
  let change = null;
  if (up >= UP_AFTER) {
    up = 0;
    if (step < stepsIn(game, level)) {
      step += 1;
      change = 'up';
    }
  }
  if (down >= DOWN_AFTER) {
    if (step > 1) {
      step -= 1;
      down = 0;
      change = 'down';
    } else if (!(g.auto && level > 1)) {
      down = 0;
    } else if (down > DOWN_AFTER) {
      // A new level gets one more try before the game goes back.
      down = 0;
      change = 'levelDown';
    }
  }
  return { progress: { ...progress, games: { ...progress.games, [game]: { ...g, level, step, up, down } } }, change };
}

/**
 * Record one answer.
 * A wrong answer sets the streak to 0. It does not take away stars.
 * After STREAK_FOR_STAR correct answers in a row (see starAfter), the child gets a star.
 * suggestNext is true when the star comes at the last step of a level that is not the last level.
 * Then the game goes to the next level.
 * @returns {{progress: object, star: boolean, suggestNext: boolean}}
 */
export function recordAnswer(progress, game, correct) {
  const g = gameState(progress, game);
  let streak = correct ? g.streak + 1 : 0;
  let stars = g.stars;
  let star = false;
  if (streak >= starAfter(game)) {
    star = true;
    stars += 1;
    streak = 0;
  }
  const level = clampLevel(game, g.level);
  const atTop = clampStep(game, level, g.step) >= stepsIn(game, level);
  const suggestNext = star && atTop && level < (MAX_LEVELS[game] || 1);
  return {
    progress: { ...progress, games: { ...progress.games, [game]: { ...g, level, streak, stars } } },
    star,
    suggestNext,
  };
}
