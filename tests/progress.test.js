import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyProgress, normalizeProgress, getLevel, setLevel, recordAnswer, clampLevel, MAX_LEVELS, STREAK_FOR_STAR,
  STEPS, stepsIn, getStep, moveStep, UP_AFTER, DOWN_AFTER, ASK_NEXT,
} from '../js/logic/progress.js';
import {
  createStore, memoryStorage, loadSettings, saveSettings, loadGallery, saveToGallery, removeFromGallery, DEFAULT_SETTINGS,
} from '../js/logic/save.js';

test('after 5 correct answers in a row at the last step, the child gets a star and the next level', () => {
  let p = normalizeProgress({ games: { numbers: { level: 1, step: 3 } } });
  let r;
  for (let i = 0; i < STREAK_FOR_STAR - 1; i++) {
    r = recordAnswer(p, 'numbers', true);
    assert.equal(r.star, false);
    p = r.progress;
  }
  r = recordAnswer(p, 'numbers', true);
  assert.equal(r.star, true);
  assert.equal(r.suggestNext, true);
  assert.equal(r.progress.games.numbers.stars, 1);
  assert.equal(r.progress.games.numbers.streak, 0);
});

test('a wrong answer sets the streak to 0 but does not take away stars or levels', () => {
  let p = normalizeProgress({ games: { numbers: { level: 3, streak: 4, stars: 2 } } });
  p = recordAnswer(p, 'numbers', false).progress;
  assert.deepEqual(p.games.numbers, { level: 3, streak: 0, stars: 2, step: 1, up: 0, down: 0, auto: false });
});

test('at the last level, a star does not suggest a next level', () => {
  const p = normalizeProgress({ games: { memory: { level: 4, streak: 4, stars: 0 } } });
  const r = recordAnswer(p, 'memory', true);
  assert.equal(r.star, true);
  assert.equal(r.suggestNext, false);
});

test('a star before the last step of a level does not go to the next level', () => {
  const p = normalizeProgress({ games: { numbers: { level: 1, step: 2, streak: 4 } } });
  const r = recordAnswer(p, 'numbers', true);
  assert.equal(r.star, true);
  assert.equal(r.suggestNext, false);
});

test('good answers move the step up, and hard answers move it down', () => {
  let p = normalizeProgress(null);
  let r;
  for (let i = 0; i < UP_AFTER - 1; i++) {
    r = moveStep(p, 'numbers', true);
    assert.equal(r.change, null);
    p = r.progress;
  }
  r = moveStep(p, 'numbers', true);
  assert.equal(r.change, 'up');
  p = r.progress;
  assert.equal(getStep(p, 'numbers'), 2);
  // One hard answer is not enough. A good answer between two hard answers starts the count again.
  p = moveStep(p, 'numbers', false).progress;
  p = moveStep(p, 'numbers', true).progress;
  p = moveStep(p, 'numbers', false).progress;
  assert.equal(getStep(p, 'numbers'), 2);
  r = moveStep(p, 'numbers', false);
  assert.equal(r.change, 'down');
  assert.equal(getStep(r.progress, 'numbers'), 1);
  assert.equal(DOWN_AFTER, 2);
});

test('the step stays in the steps of the level, and null changes nothing', () => {
  let p = normalizeProgress({ games: { numbers: { level: 1, step: 3 } } });
  for (let i = 0; i < 10; i++) p = moveStep(p, 'numbers', true).progress;
  assert.equal(getStep(p, 'numbers'), 3);
  p = normalizeProgress({ games: { numbers: { level: 1, step: 1 } } });
  for (let i = 0; i < 10; i++) p = moveStep(p, 'numbers', false).progress;
  assert.equal(getStep(p, 'numbers'), 1);
  assert.equal(moveStep(p, 'numbers', null).progress, p);
  assert.equal(normalizeProgress({ games: { numbers: { level: 1, step: 99 } } }).games.numbers.step, 3);
  assert.equal(stepsIn('oantuti', 1), 1);
  for (const [game, list] of Object.entries(STEPS)) assert.equal(list.length, MAX_LEVELS[game], game);
});

test('a level that the game chose goes back when its first step is too hard', () => {
  let p = setLevel(normalizeProgress(null), 'memory', 3, true);
  p = moveStep(p, 'memory', false).progress;
  p = moveStep(p, 'memory', false).progress;
  assert.equal(moveStep(p, 'memory', false).change, 'levelDown');
  // A level that a parent chose stays.
  p = setLevel(normalizeProgress(null), 'memory', 3, false);
  for (let i = 0; i < 5; i++) {
    const r = moveStep(p, 'memory', false);
    assert.equal(r.change, null);
    p = r.progress;
  }
});

test('levels stay in the range of each game', () => {
  assert.equal(clampLevel('numbers', 9), MAX_LEVELS.numbers);
  assert.equal(clampLevel('numbers', 0), 1);
  assert.equal(clampLevel('numbers', 'x'), 1);
  let p = emptyProgress();
  p = setLevel(p, 'patterns', 7);
  assert.equal(getLevel(p, 'patterns'), 7);
  p = setLevel(p, 'patterns', 20);
  assert.equal(getLevel(p, 'patterns'), 9);
  assert.equal(getLevel(emptyProgress(), 'letters'), 1);
});

test('bad saved progress becomes a clean progress', () => {
  const p = normalizeProgress({ games: { numbers: { level: -3, streak: 'a', stars: null } }, extra: 1 });
  assert.deepEqual(p.games.numbers, { level: 1, streak: 0, stars: 0, step: 1, up: 0, down: 0, auto: false });
  assert.deepEqual(Object.keys(p.games).sort(), Object.keys(MAX_LEVELS).sort());
});

test('settings: save and load, with safe values', () => {
  const store = createStore(memoryStorage());
  assert.deepEqual(loadSettings(store), { ...DEFAULT_SETTINGS });
  saveSettings(store, { lang: 'en', voice: false, rate: 1.1, voices: { vi: 'com.apple.voice.Linh', en: null }, speaker: 'thuc-doan', rest: 15, allOpen: true, allSeasons: true });
  assert.deepEqual(loadSettings(store), { lang: 'en', voice: false, rate: 1.1, voices: { vi: 'com.apple.voice.Linh', en: null }, speaker: 'thuc-doan', rest: 15, allOpen: true, allSeasons: true });
  saveSettings(store, { lang: 'fr', voice: 'yes', rate: 9, voices: { vi: 3, en: '' }, speaker: 'robot', allOpen: 'yes', allSeasons: 1 });
  assert.deepEqual(loadSettings(store), { lang: 'vi', voice: true, rate: 1.3, voices: { vi: null, en: null }, speaker: 'my-duyen', rest: 20, allOpen: false, allSeasons: false });
  saveSettings(store, { voices: 'bad' });
  assert.deepEqual(loadSettings(store).voices, { vi: null, en: null });
});

test('the store survives bad JSON and a full storage', () => {
  const storage = memoryStorage();
  storage.setItem('coine.settings', '{bad');
  const store = createStore(storage);
  assert.equal(store.read('settings', 'fallback'), 'fallback');
  const full = createStore({ getItem: () => null, setItem: () => { throw new Error('full'); } });
  assert.equal(full.write('x', 1), false);
});

test('the gallery adds, updates, and removes pictures', () => {
  const store = createStore(memoryStorage());
  let list = loadGallery(store);
  assert.deepEqual(list, []);
  let r = saveToGallery(list, { picture: 'fish', fills: { 0: '#e84a3f' } }, 1000);
  list = r.list;
  const id = r.entry.id;
  r = saveToGallery(list, { id, picture: 'fish', fills: { 0: '#e84a3f', 1: '#3f6fd8' } }, 2000);
  list = r.list;
  assert.equal(list.length, 1);
  assert.deepEqual(list[0].fills, { 0: '#e84a3f', 1: '#3f6fd8' });
  list = saveToGallery(list, { picture: 'cow', fills: {} }, 3000).list;
  assert.equal(list.length, 2);
  assert.equal(list[0].picture, 'cow', 'the newest picture is first');
  store.write('gallery', list);
  assert.equal(loadGallery(store).length, 2);
  list = removeFromGallery(list, id);
  assert.deepEqual(list.map((g) => g.picture), ['cow']);
  store.write('gallery', [{ bad: true }, null, ...list]);
  assert.equal(loadGallery(store).length, 1);
});

test('the games that ask before the next level are games with levels', () => {
  for (const game of ASK_NEXT) assert.ok(MAX_LEVELS[game] > 1, game);
});
