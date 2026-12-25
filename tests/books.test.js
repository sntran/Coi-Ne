import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { seeded } from '../js/logic/random.js';
import { clapStep, NEAR, FAR } from '../js/logic/books.js';
import { DEVICES, NINE, pieces, tiltOf } from '../js/logic/devices.js';
import { BOOKS, BOOK_IDS, linesOf, nameOf, normalizeShelf, noteKey, placeIn, problemsIn, readTo, timesRead } from '../js/logic/books.js';

const STEPS = [1, 2, 3];
/** Each problem of each book, at each step, with some different numbers. */
function* problems(seeds = 12) {
  for (const id of BOOK_IDS) for (const [n, page] of BOOKS[id].entries()) {
    if (!page.device) continue;
    const [name, skin, opts = {}] = page.device;
    for (const step of STEPS) for (let seed = 1; seed <= seeds; seed++) yield { id, n, name, skin, step, d: DEVICES[name], task: DEVICES[name].task(step, seeded(seed), { ...opts, skin }), seed };
  }
}
const label = (p) => `${p.id} page ${p.n + 1} (${p.name}, step ${p.step}, seed ${p.seed})`;
const ids = (list) => list.map((q) => q.id);

test('each book has a story and three or more problems, and it starts and ends with the story', () => {
  for (const id of BOOK_IDS) {
    const pages = BOOKS[id];
    assert.ok(problemsIn(id) >= 3, id);
    assert.ok(!pages[0].device && !pages.at(-1).device, id);
    const kinds = pages.filter((p) => p.device).map((p) => p.device[0] + p.device[1]);
    assert.equal(new Set(kinds).size, kinds.length, `${id}: a problem comes two times`);
    for (const p of pages) assert.ok(p.lines > 0 && (!p.on || p.on.length === p.lines), id);
  }
});

test('the good moves of each problem lead to the end, and each move is possible', () => {
  for (const p of problems()) {
    const { d, task } = p;
    let s = d.start(task), moves = 0;
    assert.ok(!d.done(task, s), `${label(p)}: done at the start`);
    while (!d.done(task, s)) {
      assert.ok(moves++ < 30, `${label(p)}: too many moves`);
      const move = d.next(task, s), spots = d.spots(task, s);
      if (move.tap) {
        assert.ok(spots.find((q) => q.id === move.tap)?.tap, `${label(p)}: no tap on ${move.tap}`);
        s = d.tap(task, s, move.tap).state;
      } else {
        const thing = d.tray(task, s).find((q) => q.id === move.thing);
        assert.ok(thing?.left > 0, `${label(p)}: ${move.thing} is not in the tray`);
        assert.ok(ids(spots).includes(move.spot), label(p));
        s = d.put(task, s, move.thing, move.spot).state;
      }
    }
  }
});

test('after any moves the problem can still be solved: a child cannot get stuck', () => {
  for (const p of problems(6)) {
    const { d, task } = p, rand = seeded(p.seed + 100);
    let s = d.start(task);
    for (let i = 0; i < 14 && !d.done(task, s); i++) {
      const things = d.tray(task, s).filter((q) => q.left > 0), spots = d.spots(task, s), taps = spots.filter((q) => q.tap);
      if (things.length && (rand() < 0.75 || !taps.length)) {
        const free = spots.filter((q) => q.only !== 'tap'), r = d.put(task, s, things[Math.floor(rand() * things.length)].id, free[Math.floor(rand() * free.length)].id);
        s = r.state;
      } else if (taps.length) s = d.tap(task, s, taps[Math.floor(rand() * taps.length)].id)?.state || s;
      for (const q of d.look(task, s)) assert.ok(q.id && (q.pic || q.kind), label(p));
      assert.equal(new Set(ids(d.look(task, s))).size, d.look(task, s).length, `${label(p)}: two pictures have one id`);
    }
    for (let i = 0; i < 60 && !d.done(task, s); i++) {
      const move = d.next(task, s);
      if (move.tap) { const r = d.tap(task, s, move.tap); assert.ok(r, `${label(p)}: the tap on ${move.tap} does nothing`); s = r.state; } else {
        assert.ok(d.tray(task, s).find((q) => q.id === move.thing)?.left > 0, `${label(p)}: ${move.thing} is not there`);
        s = d.put(task, s, move.thing, move.spot).state;
      }
    }
    assert.ok(d.done(task, s), `${label(p)}: no way to the end`);
  }
});

test('the same move again and again does not solve a problem of choice', () => {
  // The idea is the only way to the goal (see the rules in devices.js). In these devices each thing alone fails for some numbers.
  for (const name of ['join', 'balance', 'make']) {
    const alone = [...problems(20)].filter((p) => p.name === name && p.step === 3);
    let solved = 0;
    for (const { d, task } of alone) for (const thing of d.tray(task, d.start(task))) {
      let s = d.start(task);
      for (let i = 0; i < 12 && !d.done(task, s) && d.tray(task, s).find((q) => q.id === thing.id)?.left > 0; i++) s = d.put(task, s, thing.id, d.spots(task, s)[0].id).state;
      if (d.done(task, s)) solved++;
    }
    assert.ok(solved < alone.length, `${name}: ${solved} of ${alone.length}`);
  }
});

test('pieces: a list of sizes with one sum', () => {
  assert.deepEqual(pieces([{ n: 2 }, { n: 5, max: 1 }], 9), [5, 2, 2]);
  assert.equal(pieces([{ n: 2 }], 5), null);
  assert.deepEqual(pieces([{ n: 2 }], 0), []);
});

test('join: a piece that is too long falls back, and the text tells how much is too much', () => {
  const { join } = DEVICES, t = { skin: 'stream', step: 1, gap: 4, sizes: [{ n: 1 }, { n: 3 }] };
  const one = join.put(t, join.start(t), '3').state, over = join.put(t, one, '3');
  assert.deepEqual(over.state, one);
  assert.equal(over.flash.over, 3);
  assert.deepEqual(over.note, { key: 'over', params: { n: 2 }, miss: true });
  assert.equal(join.put(t, one, '1').note.key, 'done');
  // The pieces lie end to end, and the open joints are the rest.
  const look = join.look(t, one);
  assert.equal(look.filter((q) => q.kind === 'joint').length, 1);
});

test('stack: the hill must be higher than the mark, and not only the same', () => {
  const { stack } = DEVICES, t = { skin: 'hill', step: 1, waves: [2, 4], sizes: [{ n: 1 }, { n: 2 }] };
  const same = stack.put(t, stack.start(t), '2');
  assert.equal(same.note.key, 'same');
  const safe = stack.put(t, same.state, '1');
  assert.equal(safe.note.key, 'safe');
  // The water is there now, so the top layer stays.
  assert.equal(stack.tap(t, safe.state, 'hill'), null);
});

test('jar: a leaf floats and does not raise the water, and a large stone raises it more', () => {
  const { jar } = DEVICES, t = { skin: 'sink', step: 1, water: 3, goal: 6, things: ['stone-1', 'stone-2', 'leaf'], max: {} }, s0 = jar.start(t);
  const high = (s) => jar.look(t, s).find((q) => q.id === 'water').h;
  const leaf = jar.put(t, s0, 'leaf'), small = jar.put(t, s0, 'stone-1'), large = jar.put(t, s0, 'stone-2');
  assert.equal(high(leaf.state), high(s0));
  assert.ok(high(small.state) > high(s0) && high(large.state) > high(small.state));
  assert.equal(leaf.note.key, 'float');
  // The leaf comes out before the stone.
  const both = jar.put(t, leaf.state, 'stone-1').state;
  assert.deepEqual(jar.tap(t, both, 'jar').state.put, ['stone-1']);
});

test('pour: one scoop is higher in a thin cup, and equal means the same number of scoops', () => {
  const { pour } = DEVICES, t = { skin: 'birds', step: 1, cups: ['wide', 'tall'], each: 2, all: 4 };
  const look = pour.look(t, { cups: [1, 1] }), h = (id) => look.find((q) => q.id === `${id}-water`).h;
  assert.ok(h('tall') > h('wide') * 2);
  assert.ok(pour.done(t, { cups: [2, 2] }));
  assert.equal(pour.put(t, { cups: [2, 1] }, 'scoop', 'wide').note.key, 'few');
});

test('balance: the heavy side goes down', () => {
  assert.ok(tiltOf({ a: [3], b: [1] }) < 0);
  assert.equal(tiltOf({ a: [3], b: [1, 2] }), 0);
  assert.ok(tiltOf({ a: [1], b: [3] }) > 0);
});

test('make: each animal ends with nine, and ten is too many', () => {
  const { make } = DEVICES, t = { skin: 'gifts', step: 1, sizes: [{ n: 1 }, { n: 2 }], rounds: [{ animal: 'elephant', have: 8 }] }, s = make.start(t);
  assert.equal(make.put(t, s, '2').note.key, 'over');
  assert.equal(make.put(t, s, '2').note.params.n, NINE + 1);
  assert.equal(make.put(t, s, '1').note.key, 'done');
  assert.equal(make.look(t, s).filter((q) => q.ghost).length, 1);
});

test('magic counts by tens to one hundred, and back to zero', () => {
  const { magic } = DEVICES, up = magic.task(1, null, { skin: 'nhap' }), down = magic.task(1, null, { skin: 'xuat', way: -1, times: 5, each: 20 });
  const run = (t) => { const list = []; for (let s = magic.start(t); !magic.done(t, s);) { const r = magic.tap(t, s, 'hands'); s = r.state; list.push(r.note.params.n); } return list; };
  assert.deepEqual(run(up), [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
  assert.deepEqual(run(down), [80, 60, 40, 20, 0]);
});

test('magic: the piece that the child touches is the piece that goes, in each order', () => {
  const { magic } = DEVICES, t = magic.task(1, null, { skin: 'nhap' });
  for (const order of [[9, 8, 7, 6, 5, 4, 3, 2, 1, 0], [4, 0, 9, 2, 7, 1, 8, 3, 6, 5]]) {
    let s = magic.start(t);
    for (const [k, i] of order.entries()) {
      assert.ok(magic.look(t, s).find((q) => q.id === `ten${i}`).touch, `piece ${i} can take a touch`);
      s = magic.tap(t, s, 'hands', `ten${i}`).state;
      const now = magic.look(t, s).find((q) => q.id === `ten${i}`);
      assert.deepEqual([now.x, now.order, now.touch], [0, k, undefined]);
    }
    assert.ok(magic.done(t, s));
  }
  // A touch on a piece that is in the pole sends the next piece.
  const one = magic.tap(t, magic.start(t), 'hands', 'ten5').state;
  assert.deepEqual(magic.tap(t, one, 'hands', 'ten5').state.on, [5, 0]);
});

test('a problem with no things in the tray takes a touch on all of the page, and it tells how to play at the start', () => {
  for (const p of problems(1)) if (!p.d.tray(p.task, p.d.start(p.task)).length) {
    assert.ok(p.d.spots(p.task, p.d.start(p.task))[0].wide, label(p));
    assert.ok(p.d.how, label(p));
  }
});

test('no text of a book asks the child to say or to call words: the app cannot hear', () => {
  const texts = JSON.parse(fs.readFileSync(new URL('../lang/vi.json', import.meta.url)));
  for (const [key, text] of Object.entries(texts)) if (key.startsWith('book.')) assert.doesNotMatch(text, /(^|\s)con (hãy )?(hô|nói|kêu|la|đọc)(?!\S)|rồi hô/iu, key);
});

test('span: three hands and then the cut, and a wrong length costs nothing', () => {
  const { span } = DEVICES, t = { skin: 'bag', step: 1, most: 6, goals: [3] };
  const short = span.tap(t, { round: 0, n: 2 }, 'cut'), long = span.tap(t, { round: 0, n: 4 }, 'cut');
  assert.equal(short.note.key, 'short');
  assert.equal(long.note.key, 'long');
  assert.equal(long.state.n, 4);
  assert.ok(span.done(t, span.tap(t, { round: 0, n: 3 }, 'cut').state));
});

test('the app remembers the page, and a book that ends starts again', () => {
  let shelf = normalizeShelf(null);
  assert.equal(placeIn(shelf, 'tretram'), 0);
  shelf = readTo(shelf, 'tretram', 4);
  assert.equal(placeIn(shelf, 'tretram'), 4);
  shelf = readTo(shelf, 'tretram', BOOKS.tretram.length);
  assert.equal(placeIn(shelf, 'tretram'), 0);
  assert.equal(timesRead(shelf, 'tretram'), 1);
  assert.deepEqual(normalizeShelf({ tretram: { page: 99, read: -2 }, other: { page: 1 } }), { tretram: { page: 0, read: 0 } });
});

test('each text of the books is in the language files', () => {
  const texts = JSON.parse(fs.readFileSync('lang/vi.json', 'utf8')), need = new Set(['book.intro', 'book.more', 'book.end', 'book.hand']);
  for (const id of BOOK_IDS) BOOKS[id].forEach((page, n) => {
    for (const key of linesOf(id, n)) need.add(key);
    for (const q of [...page.back, ...page.things, ...(page.end || [])]) if (nameOf(q)) need.add(nameOf(q));
    if (page.device) need.add(noteKey(page.device, 'tip'));
    if (page.device?.[0] === 'magic') need.add(noteKey(page.device, 'tip.body'));
  });
  // Any moves: each thing to each place, and taps. So all the notes come.
  for (const { d, task, name, skin, seed } of problems(20)) {
    const rand = seeded(seed + 77);
    let s = d.start(task);
    for (let i = 0; i < 40 && !d.done(task, s); i++) {
      const things = d.tray(task, s), free = things.filter((q) => q.left > 0), spots = d.spots(task, s);
      for (const q of things) need.add(`bookLabel.${q.pic}`);
      const spot = spots[Math.floor(rand() * spots.length)], good = d.next(task, s), way = rand();
      const r = way < 0.35 ? (good.tap ? d.tap(task, s, good.tap) : d.put(task, s, good.thing, good.spot)) : way < 0.75 && free.length && spot.only !== 'tap' ? d.put(task, s, free[Math.floor(rand() * free.length)].id, spot.id) : spot.tap ? d.tap(task, s, spot.id) : null;
      if (!r) continue;
      s = r.state;
      if (r.note) { need.add(`book.${name}.${skin}.${r.note.key}`); for (const v of Object.values(r.note.params || {})) need.add(typeof v === 'number' ? `num.${v}` : v.key); }
    }
  }
  assert.deepEqual([...need].filter((k) => !(k in texts)), []);
  // No text of a device is left over: each note can come.
  const unused = Object.keys(texts).filter((k) => /^book\.(join|stack|jar|pour|balance|make|chain|magic|lift|span)\./.test(k) && !need.has(k));
  assert.deepEqual(unused, []);
});

test('the magic in front of the camera: the hands go apart and come together for each call', () => {
  let ready = false, hits = 0;
  for (const gap of [0.8, 0.4, 1.3, 0.9, 0.4, 0.4, 0.9, 0.4, null, 1.4, null, 0.3]) { const r = clapStep(ready, gap, 1); ready = r.ready; hits += r.hit; }
  assert.equal(hits, 2, 'hands that stay together, or that go only a little apart, do not call again');
  let r = clapStep(false, NEAR - 0.1, -1);
  assert.deepEqual(r, { ready: true, hit: false });
  r = clapStep(r.ready, FAR + 0.1, -1);
  assert.deepEqual(r, { ready: false, hit: true });
});
