// The numbers that the problems of the books really say. The problems are rules without the screen (js/logic/devices.js), so this file
// plays them many times and writes down each text with its values. Then a sentence such as "seven times three is twenty-one" gets one
// natural clip, and no clip has a product that is not correct.

import { BOOK_IDS, BOOKS } from '../../js/logic/books.js';
import { DEVICES } from '../../js/logic/devices.js';
import { seeded } from '../../js/logic/random.js';

const SEEDS = 150;

/** { 'book.<device>.<skin>.<note>': [{ n: 12, k: 3 }, …] }: the values of each text of a problem that has values. */
export function valuesOfBooks(only = BOOK_IDS) {
  const seen = {};
  const note = (n, name, skin) => {
    if (!n) return;
    if (n.params && Object.keys(n.params).length) (seen[`book.${name}.${skin}.${n.key}`] ??= new Map()).set(JSON.stringify(n.params), n.params);
    note(n.then, name, skin);
  };
  for (const id of only) for (const { device } of BOOKS[id]) {
    if (!device) continue;
    const [name, skin, more] = device, d = DEVICES[name];
    for (let step = 1; step <= 3; step++) for (let seed = 0; seed < SEEDS; seed++) {
      const rand = seeded(seed * 7919 + step), task = d.task(step, rand, { skin, ...more }), first = d.start(task);
      const keep = (r) => { note(r?.note, name, skin); return r?.state; };
      if (d.ask) note(d.ask(task, first), name, skin);
      // The same thing again and again.
      for (const { id: thing } of d.tray(task, first)) {
        let s = first;
        for (let i = 0; i < 12 && !d.done(task, s) && d.tray(task, s).find((q) => q.id === thing)?.left > 0; i++) s = keep(d.put(task, s, thing, d.spots(task, s)[0].id)) || s;
      }
      // Good moves and other moves.
      let s = first;
      for (let i = 0; i < 40 && !d.done(task, s); i++) {
        const spots = d.spots(task, s), place = spots.find((q) => q.only !== 'tap');
        const all = [...d.tray(task, s).filter((q) => q.left > 0 && place).map((q) => d.put(task, s, q.id, place.id)), ...spots.filter((q) => q.tap).map((q) => d.tap(task, s, q.id))];
        all.forEach(keep);
        const good = d.next(task, s), r = rand() < 0.55 ? (good.tap ? d.tap(task, s, good.tap) : d.put(task, s, good.thing, good.spot)) : all[Math.floor(rand() * all.length)];
        s = r?.state || s;
      }
    }
  }
  return Object.fromEntries(Object.entries(seen).map(([key, list]) => [key, [...list.values()]]));
}
