import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { seeded } from '../js/logic/random.js';
import { clapStep, NEAR, FAR } from '../js/logic/books.js';
import { OLDER, PHASES, JUMPS, partsOf, STRINGS } from '../js/logic/devices-older.js';
import { DEVICES, NINE, pieces, tiltOf } from '../js/logic/devices.js';
import { BOOKS, BOOK_IDS, OLDER_BOOKS, linesOf, nameOf, normalizeShelf, noteKey, placeIn, problemsIn, readTo, timesRead } from '../js/logic/books.js';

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
    assert.ok(p.d.spots(p.task, p.d.start(p.task)).some((s) => s.near || s.wide), label(p));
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
  const noteOf = (name, skin, note) => { need.add(`book.${name}.${skin}.${note.key}`); for (const v of Object.values(note.params || {})) need.add(typeof v === 'number' ? `num.${v}` : v.key); };
  for (const { d, task, name, skin, seed } of problems(40)) {
    const rand = seeded(seed + 77);
    let s = d.start(task);
    if (d.ask) { const q = d.ask(task, s); if (q) noteOf(name, skin, q); }
    for (let i = 0; i < 40 && !d.done(task, s); i++) {
      const things = d.tray(task, s), free = things.filter((q) => q.left > 0), spots = d.spots(task, s);
      for (const q of things) need.add(`bookLabel.${q.pic}`);
      const spot = spots[Math.floor(rand() * spots.length)], good = d.next(task, s), way = rand();
      const r = way < 0.35 ? (good.tap ? d.tap(task, s, good.tap) : d.put(task, s, good.thing, good.spot)) : way < 0.75 && free.length && spot.only !== 'tap' ? d.put(task, s, free[Math.floor(rand() * free.length)].id, spot.id) : spot.tap ? d.tap(task, s, spot.id) : null;
      if (!r) continue;
      s = r.state;
      if (r.note) noteOf(name, skin, r.note);
      if (r.note?.then) noteOf(name, skin, r.note.then);
    }
  }
  // The same thing again and again: a shelf that is full.
  for (const { d, task, name, skin } of problems(40)) for (const thing of d.tray(task, d.start(task))) {
    let s = d.start(task);
    for (let i = 0; i < 12 && !d.done(task, s) && d.tray(task, s).find((q) => q.id === thing.id)?.left > 0; i++) { const r = d.put(task, s, thing.id, d.spots(task, s)[0].id); s = r.state; if (r.note) noteOf(name, skin, r.note); }
  }
  assert.deepEqual([...need].filter((k) => !(k in texts)), []);
  // No text of a device is left over: each note can come.
  const unused = Object.keys(texts).filter((k) => new RegExp(`^book\\.(${Object.keys(DEVICES).join('|')})\\.`).test(k) && !need.has(k));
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

// ---- The devices for older children ----

test('the books for older children are books, and each new device is in one of them', () => {
  for (const id of OLDER_BOOKS) assert.ok(BOOK_IDS.includes(id), id);
  const used = new Set(BOOK_IDS.flatMap((id) => BOOKS[id].filter((p) => p.device).map((p) => p.device[0])));
  for (const name of Object.keys(OLDER)) assert.ok(used.has(name), name);
});

test('each move that shows its way has states that can be drawn, and it ends', () => {
  for (const p of problems(8)) {
    if (!(p.name in OLDER)) continue;
    const { d, task } = p, s = d.start(task);
    const moves = [...d.tray(task, s).filter((q) => q.left > 0).map((q) => d.put(task, s, q.id, d.spots(task, s)[0].id)), ...d.spots(task, s).filter((q) => q.tap).map((q) => d.tap(task, s, q.id))];
    for (const r of moves) for (const now of [...(r.steps || []), r.flash].filter(Boolean)) {
      const list = d.look(task, now);
      assert.equal(new Set(ids(list)).size, list.length, label(p));
      for (const q of list) assert.ok([q.x ?? 0, q.y ?? 0, q.z ?? 0].every(Number.isFinite), `${label(p)}: ${q.id}`);
    }
  }
});

test('rows: a row of another length falls, too many falls, and only some rows get to the number', () => {
  const { rows } = DEVICES, t = { skin: 'cake', step: 2, racks: 6, goal: 24, sizes: [5, 6, 7] }, one = rows.put(t, rows.start(t), '6').state;
  assert.equal(rows.put(t, one, '5').note.key, 'odd');
  assert.deepEqual(rows.put(t, one, '6').note, { key: 'have', params: { c: 6, r: 2, n: 12 } });
  let s = rows.start(t);
  for (let i = 0; i < 4; i++) s = rows.put(t, s, '5').state;
  assert.equal(rows.put(t, s, '5').note.key, 'over');
  // In each problem one row is right, and one or more rows are not.
  for (const p of problems(30)) if (p.name === 'rows') { const good = p.task.sizes.filter((n) => p.d.fits(p.task, n)).length; assert.ok(good >= 1 && good < p.task.sizes.length, label(p)); }
});

test('share: all the places get the same, and the rest is less than the number of the places', () => {
  for (const p of problems(20)) if (p.name === 'share') {
    const { task, d } = p;
    let s = d.start(task);
    while (!d.done(task, s)) s = d.put(task, s, d.next(task, s).thing).state;
    assert.equal(s.each.reduce((a, b) => a + b, 0), task.q, label(p));
    assert.equal(d.left(task, s), task.r);
    // No sheet or cake gets lost: the number of the pictures stays the same.
    const pics = (state) => d.look(task, state).filter((q) => /^t\d+$/.test(q.id)).length;
    assert.equal(pics(d.start(task)), task.n);
    assert.equal(pics(s), task.n);
  }
});

test('cut: the strings make equal parts, or parts that are not equal', () => {
  const sizes = (list) => partsOf(list).map((q) => Math.round(q.size * 1000) / 1000).sort();
  assert.deepEqual(sizes(['v2', 'h2']), [0.25, 0.25, 0.25, 0.25]);
  assert.deepEqual(sizes(['v2', 'h2', 'd1', 'd2']), Array(8).fill(0.125));
  assert.deepEqual(sizes(['v1', 'v3', 'h1', 'h3']), Array(9).fill(0.111));
  assert.deepEqual(sizes(['v1']), [0.333, 0.667]);
  assert.ok(Math.abs(partsOf(Object.keys(STRINGS)).reduce((n, q) => n + q.size, 0) - 1) < 1e-9);
});

test('clock: after 12 comes 1, and the hand goes hour by hour', () => {
  const { clock } = DEVICES, t = { skin: 'pot', step: 2, jobs: [{ from: 9, need: 5 }] }, s = clock.start(t), good = clock.tap(t, s, 'h2');
  assert.equal(good.note.key, 'done');
  assert.equal(good.steps.length, 5);
  assert.deepEqual(clock.tap(t, s, 'h12').note, { key: 'early', params: { n: 3 }, miss: true });
  assert.equal(clock.tap(t, s, 'h12').state, s, 'the hand goes back');
});

test('boat: first the elephant makes the mark, and then the stones go to the same mark', () => {
  const { boat } = DEVICES, t = { skin: 'voi', step: 1, sizes: [{ n: 1 }, { n: 2 }], weight: 4 }, s = boat.start(t), low = (state) => boat.look(t, state).find((q) => q.id === 'boat').y;
  assert.equal(boat.put(t, s, '2').note.key, 'first');
  const on = boat.put(t, s, 'voi'), two = boat.put(t, on.state, '2').state, four = boat.put(t, two, '2');
  assert.ok(low(on.flash) < low(two) && low(two) < low(on.state));
  assert.equal(low(four.state), low(on.flash));
  assert.equal(four.note.key, 'done');
});

test('coops: the hens that are left need a coop too', () => {
  const { coops } = DEVICES, t = { skin: 'ga', step: 2, m: 5, n: 17, need: 4, q: 3, r: 2 };
  assert.deepEqual(coops.tap(t, { k: 3, shut: false }, 'mo').note, { key: 'few', params: { n: 2 }, miss: true });
  assert.equal(coops.tap(t, { k: 4, shut: false }, 'mo').note.key, 'rest');
  assert.equal(coops.tap(t, { k: 5, shut: false }, 'mo').note.key, 'many');
});

test('jump: in each problem one jump is good, and the others go too far or land on a frog', () => {
  const { jump } = DEVICES;
  for (const [i, list] of JUMPS.entries()) for (const [end, frogs, sizes] of list) {
    const t = { step: i + 1, end, frogs, sizes }, keys = sizes.map((n) => jump.put(t, jump.start(t), String(n)).note.key);
    assert.equal(keys.filter((k) => k === 'done').length, 1, `${end}: ${keys}`);
    assert.ok(end <= 30);
  }
});

test('legs: the riddle of the old people has the answer of the book', () => {
  const { legs } = DEVICES, t = { h: 36, legs: 100, step: 3 };
  let s = legs.start(t);
  assert.equal(legs.tap(t, s, 'ba').note.key, 'few');
  while (!legs.done(t, s)) s = legs.tap(t, s, legs.next(t, s).tap).state;
  assert.deepEqual([36 - s.dogs.length, s.dogs.length], [22, 14]);
});

test('shade: the shadow is on the other side of the sun, and a low sun makes a long shadow', () => {
  const { shade } = DEVICES, t = { step: 1, beds: [1, 5] }, s = shade.start(t), at = (sun) => { const l = shade.look(t, { round: 0, sun }); return [l.find((q) => q.id === 'sun').x, l.find((q) => q.id === 'crown').x]; };
  for (const sun of [0, 1, 2, 4, 5, 6]) { const [x, tip] = at(sun); assert.ok(x * tip < 0); }
  assert.ok(Math.abs(at(0)[1]) > Math.abs(at(1)[1]) && Math.abs(at(1)[1]) > Math.abs(at(2)[1]) && at(3)[1] === 0);
  assert.deepEqual(['s1', 's0', 's2', 's3', 's5'].map((id) => shade.tap(t, s, id).note.key), ['good', 'long', 'short', 'noon', 'side']);
});

test('spin and moon: noon is at the side of the sun, and the full moon is on the other side of the Earth', () => {
  const { spin, moon } = DEVICES, t = spin.task(1, seeded(1), { skin: 'dat' }), x = (at) => spin.look(t, { round: 0, at }).find((q) => q.id === 'house').x, earth = spin.look(t, spin.start(t)).find((q) => q.id === 'earth').x;
  assert.ok(x(4) < earth && x(0) > earth, 'the sun is at the left');
  assert.equal(PHASES[4], 'full');
  const m = moon.task(1, seeded(1), { skin: 'trang' }), look = (at) => moon.look(m, { round: 0, at }), pos = (at, id) => look(at).find((q) => q.id === id).x;
  assert.ok(pos(4, 'moon') > pos(4, 'earth') && pos(0, 'moon') < pos(0, 'earth'));
});
