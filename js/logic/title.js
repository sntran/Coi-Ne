// The title screen: what happens next, and what the status card tells. These functions do not use the DOM.

/** What Sỏi does at each touch, one after the other. say: the text that Sỏi says. */
export const HELLOS = Object.freeze([
  { act: 'jump', say: 'start.hello' },
  { act: 'turn', say: null },
  { act: 'tickle', say: 'start.tickle' },
  { act: 'wave', say: 'start.come' },
]);

/** The small things that happen alone, and how often: a higher number comes more often. */
export const ACTS = Object.freeze({ soi: 4, butterfly: 3, sparrow: 3, rooster: 2, letters: 2 });

/** The next thing. The same thing does not come two times one after the other. */
export function nextAct(rand, last = null) {
  const list = Object.entries(ACTS).filter(([id]) => id !== last);
  let at = rand() * list.reduce((sum, [, n]) => sum + n, 0);
  for (const [id, n] of list) { at -= n; if (at < 0) return id; }
  return list.at(-1)[0];
}

const percentOf = (done, total) => Math.min(100, Math.floor((100 * done) / total));

/**
 * What the status card tells the parents, or null when there is nothing to tell. The most important thing comes first:
 * a new version that opens now, the download of files, the download of the voice, and then good news that is over.
 * @param {{update: object, voice: object, ready: boolean}} seen the states of update.js and voicepack.js. ready: the app reloads now
 * @returns {{kind: string, percent: number|null}|null} the text is start.<kind>
 */
export function statusOf({ update, voice, ready = false }) {
  if (ready) return { kind: 'ready', percent: 100 };
  if (update?.total > 0) return { kind: update.first ? 'saving' : 'loading', percent: percentOf(update.done, update.total) };
  if (voice?.state === 'loading' && voice.total > 0) return { kind: 'voice', percent: percentOf(voice.done, voice.total) };
  if (update?.news) return { kind: update.news, percent: null };
  return null;
}
