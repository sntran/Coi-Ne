// Move game: Đường hoa Tết (The Tết flower street). It is open from 14 days before Tết until 14 days after it (js/logic/season.js).
//
// On each day before Tết, a boat brings two things for the street: flowers, trees, lanterns, a gate. The child takes them out of the
// boat and puts them at the places of the street. In the evening the lanterns give light. After nine boats, the child cuts the ribbon,
// and the village comes to see the street. Each thing dances and plays a note when the child or a visitor touches it.
//
// In front of the camera, both hands carry things, and more children can help. With no camera, the child does the same with a finger
// or with a controller. The rules are in js/logic/hoa.js, and the picture is in js/core/street-view.js.

import { t } from '../core/i18n.js';
import { speakAll } from '../core/speech.js';
import { sfx, instruments, bleat, SCALE } from '../core/sound.js';
import { el, answer, onTap, wait } from '../core/ui.js';
import { bodyStage } from '../core/bodystage.js';
import { getHoa, saveHoa } from '../core/state.js';
import { today as dayNow, travels } from '../core/clock.js';
import { loadWorldData } from '../core/scene.js';
import { streetView, loadStreet, MIDDLE } from '../core/street-view.js';
import { pointers, followHand, holdOn } from '../logic/snow.js';
import { daysToTet } from '../logic/season.js';
import { SONG } from '../logic/tet.js';
import { PLACES, THINGS, VISITORS, cargo, cut, freeFor, guestsOf, keepStreet, kindOf, move, nearPlace, noteOf, phase, pictureOf, placeKind, put, streetOf, thingAt, yearOf } from '../logic/hoa.js';

const LOST_MS = 350;
/** Sỏi says again what to do when the child does nothing for this time, but not more than HELPS times. */
const HELP_MS = 15000;
const HELPS = 3;
const NAME_MS = 2600;
const FLY_MS = 620;
/** The boat needs this time to come or to go, and it comes from this far (in units). */
const BOAT_MS = 2600;
const BOAT_FAR = 9;
/** In front of the camera: a thing stands when the hand stays at a place for this time, and a hand takes a thing again after this time (seconds). */
const PUT_S = 0.5;
const TAKE_S = 1.3;
/** How far from a place a hand or a finger can be, in units of the place. */
const NEAR = 1.7;
const DROP_FAR = 4;
/** The time between two things of the dance of the whole street. */
const WAVE_MS = 130;

const MOON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path class="ho-moon" d="M31 6a19 19 0 1 0 12 26A16 16 0 0 1 31 6z"/><circle class="ho-sun" cx="24" cy="24" r="10"/><g class="ho-rays">' + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M24 5v6" transform="rotate(${a} 24 24)"/>`).join('') + '</g></svg>';

let saidIntro = false;

export function mount(screen) {
  const stage = bodyStage(screen), trip = travels(), today = dayNow(), left = daysToTet(today), year = yearOf(today);
  let street = streetOf(getHoa(), today, trip);

  const canvas = el('canvas', { class: 'ho-land', attrs: { 'aria-hidden': 'true' } });
  const places = el('div', { class: 'ho-places' });
  const light = el('button', { class: 'ho-light', dataset: { pad: '' }, attrs: { type: 'button', 'aria-label': t('hoa.light') }, html: MOON });
  onTap(light, () => { busy(); evening(!isNight); say([isNight ? 'hoa.night' : 'hoa.morning']); });
  const scene = el('div', { class: 'ho-scene' }, [canvas, places, light]);
  stage.layer.append(scene);

  let view = null;
  let alive = true;
  let mode = 'setup';
  let talking = 0;
  let namedAt = 0;
  let lastAt = performance.now();
  let helps = 0;
  let isNight = false;
  /** A story runs now: a boat comes or goes, or the street opens. The child can still touch the things. */
  let story = false;
  let size = null;
  /** The boat: how far it is from the landing (in units), and its things. A thing in a hand or in the air is not on the boat. */
  let boat = null;
  const grips = new Map();
  /** The things that fly to a place after a tap: { id, from, place, at }. */
  let flights = [];

  // ---- Words ----

  const byHand = () => mode === 'camera';
  const now = () => performance.now();
  const busy = () => { lastAt = now(); };
  async function say(items) {
    talking++;
    await speakAll(items);
    talking--;
  }
  const phaseNow = () => phase(street, left, trip);
  const howTo = () => ({ boat: [byHand() ? 'hoa.putHand' : 'hoa.putTouch'], ribbon: ['hoa.ribbon'], open: ['hoa.play'], rest: ['hoa.play'] })[phaseNow()];
  function instruct(speak = true) {
    screen.setInstruction(howTo());
    if (speak && !talking) say(howTo());
  }
  /** Say a short line, but not when Sỏi speaks and not too often. */
  function tell(key) {
    if (talking || now() - namedAt < NAME_MS) return;
    namedAt = now();
    say([key]);
  }
  const thingText = (id) => `hoa.thing.${pictureOf(id, year)}`;

  // ---- The street ----

  function change(next) {
    street = next;
    saveHoa(keepStreet(getHoa(), today, street, trip));
    draw();
  }
  const held = () => [...grips.values()].filter((k) => k.carry).map((k) => k.carry.id);
  const inAir = (id) => flights.some((f) => f.id === id) || held().includes(id);
  /** The things that still stand on the boat. */
  const onBoat = () => (boat?.state === 'here' ? cargo(street, left, trip).filter((id) => !inAir(id)) : []);

  function draw() {
    scene.dataset.phase = phaseNow();
    scene.dataset.boats = String(street.boats);
    scene.dataset.things = String(Object.keys(street.placed).length);
    scene.dataset.carry = held().join(' ');
    scene.classList.toggle('is-night', isNight);
    drawPlaces();
  }
  /** The parts that take the controller and the keyboard: the things of the boat, the things of the street, and the ribbon. */
  function drawPlaces() {
    if (!view || !size) return;
    const list = [], at = (key, x, y, label, r) => list.push({ key, x, y, label, r });
    for (const id of onBoat()) { const d = view.deck(id, boat.ids.indexOf(id)); at(`cargo-${id}`, d.middle.x, d.middle.y, t(thingText(id)), d.r); }
    for (const [id, place] of Object.entries(street.placed)) { const c = middleOf(place); at(`thing-${id}`, c.x, c.y, t(thingText(id)), 40); }
    if (phaseNow() === 'ribbon') { const r = view.ribbonAt(); at('ribbon', r.x, r.y, t('hoa.cut'), Math.max(44, r.unit)); }
    // While a thing is in a hand, the finger of a controller can go to the free places.
    const kinds = held().map(kindOf);
    for (const place of PLACES) if (kinds.includes(placeKind(place)) && !thingAt(street, place)) { const c = middleOf(place); at(`free-${place}`, c.x, c.y, t('hoa.place'), 40); }
    if (boat?.state === 'here') { const d = view.dock; at('lady', d.x + 2.1 * d.unit, d.y - 1.2 * d.unit, t('hoa.lady'), 42); }
    const old = new Map([...places.children].map((n) => [n.dataset.key, n]));
    for (const { key, x, y, label, r } of list) {
      const node = old.get(key) || el('span', { class: 'ho-place', dataset: { key, pad: '' }, attrs: { role: 'button', tabindex: '0' } });
      old.delete(key);
      node.setAttribute('aria-label', label);
      Object.assign(node.style, { left: `${x - r}px`, top: `${y - r}px`, width: `${r * 2}px`, height: `${r * 2}px` });
      node.at = { x, y };
      if (!node.isConnected) places.append(node);
    }
    for (const node of old.values()) node.remove();
  }
  places.addEventListener('keydown', (e) => {
    if (!e.target.at || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    tap(e.target.at, e.target.dataset.key);
  });

  const middleOf = (place) => { const p = view.points[place]; return { x: p.x, y: p.y - MIDDLE[placeKind(place)] * p.unit, unit: p.unit }; };
  const middles = () => Object.fromEntries(PLACES.map((p) => [p, middleOf(p)]));
  /** The place where a thing in a hand would stand: a free one, or for a thing of the street also the place of a different thing. */
  function placeFor(carry, p, far) {
    const best = nearPlace(middles(), carry.id, p, (place) => place === carry.place || !thingAt(street, place) || Boolean(carry.place));
    return best && best.far < far ? best.place : null;
  }

  /** A thing stands at its place now. */
  function stand(id, place) {
    busy();
    const next = street.placed[id] ? move(street, id, place) : put(street, id, place), left0 = street.boats, fresh = !street.placed[id];
    if (next === street) { draw(); return; }
    change(next);
    const c = middleOf(place);
    view.land(place, now());
    instruments.kit('tomLow', 0.5);
    wait(160).then(() => { if (alive) { view.burst(c.x, c.y, 16, { far: c.unit * 1.3 }); instruments.trung(SCALE[noteOf(place)], 0.8); instruments.key('musicbox', SCALE[noteOf(place)]); } });
    sfx.happy();
    if (street.boats > left0) leave(id);
    else if (fresh) { namedAt = 0; tell(thingText(id)); }
  }
  /** A thing dances and plays its note. */
  function play(place, speak = true) {
    if (!view.dance(place, now())) return;
    busy();
    const c = middleOf(place), note = SCALE[noteOf(place)], id = thingAt(street, place);
    instruments.trung(note, 0.7);
    if (placeKind(place) !== 'small') instruments.key('musicbox', note);
    view.burst(c.x, c.y - c.unit * 0.3, 6, { far: c.unit });
    if (speak) tell(thingText(id));
  }
  /** All the things dance, from the landing to the far end. They play the song of the mai tree. */
  function wave(from = 0) {
    const list = Object.values(street.placed).sort((a, b) => view.points[b].y - view.points[a].y);
    list.forEach((place, i) => wait(from + i * WAVE_MS).then(() => { if (!alive) return; view.dance(place, now()); instruments.key('musicbox', SCALE[SONG[i % SONG.length]]); const c = middleOf(place); view.burst(c.x, c.y, 3, { far: c.unit }); }));
    return from + list.length * WAVE_MS;
  }
  function evening(on) {
    isNight = on;
    scene.classList.toggle('is-night', on);
    (on ? sfx.down : sfx.up)();
  }

  // ---- The boat ----

  /** The boat with the next things comes to the landing. */
  async function come(speak = true) {
    const ids = cargo(street, left, trip);
    if (!ids.length) return;
    // A thing that already stands in the street stays there, and the other thing keeps its place on the boat.
    boat = { state: 'come', at: now(), x: -BOAT_FAR, ids: ids.length === 2 ? ids : [ids[0]] };
    sfx.up();
    for (let n = 0; n < 4; n++) wait(300 + n * 420).then(() => { if (alive) instruments.key('musicbox', SCALE[4 + n * 2]); });
    loadStreet(ids.map((id) => pictureOf(id, year)));
    if (speak) say(['hoa.boat']);
    await wait(BOAT_MS);
    if (!alive) return;
    boat.state = 'here';
    draw();
  }
  /** The boat is empty: it goes, and the next one comes. When no boat waits, it is the evening. */
  async function leave(last) {
    story = true;
    await wait(500);
    if (!alive) return;
    boat = { ...boat, state: 'go', at: now() };
    sfx.down();
    draw();
    await say([thingText(last)]);
    if (!alive) return;
    if (phaseNow() === 'boat') {
      await come();
      if (!alive) return;
      await answer('hoa', true, light, []);
    } else {
      await say(['hoa.bye']);
      boat = null;
      if (!alive) return;
      if (phaseNow() === 'ribbon') { await answer('hoa', true, light, []); }
      else {
        evening(true);
        wave(700);
        await answer('hoa', true, light, ['hoa.night', { pause: 300 }, 'hoa.tomorrow']);
      }
    }
    story = false;
    if (alive) { busy(); draw(); instruct(); }
  }

  // ---- The ribbon ----

  /** The ribbon is cut: the street is open, all the things dance, and the village comes. */
  async function open() {
    if (phaseNow() !== 'ribbon' || story) return;
    story = true;
    busy();
    view.cutRibbon(now());
    sfx.snap();
    change(cut(street));
    if (isNight) evening(false);
    for (let n = 0; n < 8; n++) wait(n * 330).then(() => { if (alive) view.burst(size.W * (0.15 + 0.7 * Math.random()), size.H * (0.12 + 0.3 * Math.random()), 22, { far: size.W * 0.16, up: 0.4, kinds: ['gold', 'pink', 'red', 'light', 'leaf'], fall: 1.4 }); });
    sfx.star();
    wave(400);
    await answer('hoa', true, light, ['hoa.opened']);
    if (!alive) return;
    await wait(1500);
    if (!alive) return;
    evening(true);
    wave(500);
    await say(['hoa.night', { pause: 300 }, 'hoa.move']);
    story = false;
    if (alive) { draw(); instruct(false); }
  }

  // ---- A hand or a finger ----

  const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  function greet(v) {
    if (!view.greet(v, now())) return;
    busy();
    const id = v.id;
    if (id === 'de' || id === 'decon') bleat(id === 'de' ? 0.5 : 0.4);
    else [0, 2].forEach((n) => wait(n * 90).then(() => instruments.key('musicbox', SCALE[VISITORS.indexOf(id) + n])));
    tell(`hoa.guest.${id}`);
  }
  /** The thing of the street at a point: the nearest one to the child. */
  function placeAt(p) {
    let best = null;
    for (const place of Object.values(street.placed)) {
      const q = view.points[place], dx = Math.abs(p.x - q.x) / q.unit, dy = (q.y - p.y) / q.unit, kind = placeKind(place);
      const hit = kind === 'over' ? (Math.abs(dx - 1.95) < 0.38 && dy > -0.2 && dy < 2.8) || (dx < 2.1 && dy > 2.1 && dy < 3.6) : kind === 'large' ? dx < 0.95 && dy > -0.35 && dy < 2.5 : dx < 0.85 && dy > -0.4 && dy < 1.35;
      // The posts of a gate are thin, so the flowers beside them come first.
      const rank = q.y - (kind === 'over' ? q.unit * 2 : 0);
      if (hit && (!best || rank > best.rank)) best = { place, rank };
    }
    return best?.place || null;
  }
  /** What is at a point? Returns { key, do(grip), hold(grip) }. */
  function under(p, hand) {
    for (const id of onBoat()) {
      const d = view.deck(id, boat.ids.indexOf(id));
      if (far(d.middle, p) < d.r) return { key: `cargo-${id}`, do: (k) => take(k, id) };
    }
    if (hand && size.light && Math.abs(p.x - size.light.x) < size.light.r && Math.abs(p.y - size.light.y) < size.light.r) return { key: 'light', hold: () => light.click() };
    if (phaseNow() === 'ribbon') { const r = view.ribbonAt(); if (Math.abs(p.x - r.x) < r.unit * 1.9 && Math.abs(p.y - r.y) < Math.max(36, r.unit * 0.8)) return { key: 'ribbon', do: open }; }
    const v = view.guestNear(p);
    if (v) return { key: `guest-${v.id}`, do: () => greet(v) };
    if (boat?.state === 'here') { const d = view.dock; if (Math.abs(p.x - d.x - 2.1 * d.unit) < d.unit * 0.7 && Math.abs(p.y - d.y + 1.2 * d.unit) < d.unit * 1.3) return { key: 'lady', do: () => { if (view.dance('lady', now())) { busy(); instruments.flute(SCALE[7]); tell('hoa.boat'); } } }; }
    const place = placeAt(p);
    if (place) return { key: `place-${place}`, place, do: (k) => play(place, !k.moved), hold: (k) => { if (!story) take(k, thingAt(street, place), place); } };
    return null;
  }
  function take(k, id, place = null) {
    busy();
    sfx.tap();
    instruments.kit('hihat', 0.3);
    k.carry = { id, place, spot: null };
    k.hold = null;
    draw();
  }
  /** A hand or a finger is at a point now. */
  function act(k, seconds = 0) {
    const p = k.at;
    if (k.carry) {
      k.carry.spot = placeFor(k.carry, p, k.hand ? NEAR : DROP_FAR);
      if (!k.hand) return;
      // A thing of the street goes first away from its old place.
      if (k.carry.place && !k.carry.away) { if (k.carry.spot === k.carry.place) k.carry.spot = null; else k.carry.away = true; }
      k.hold = holdOn(k.hold, k.carry.spot, seconds, PUT_S);
      if (k.hold.chosen) { const { id, spot } = k.carry; k.carry = null; k.hold = null; k.over = `place-${spot}`; k.stay = true; stand(id, spot); }
      return;
    }
    const on = under(p, k.hand), key = on?.key || null;
    if (key !== k.over) { k.over = key; k.stay = false; k.hold = null; on?.do?.(k); if (k.carry) return; }
    // After a thing stands, the hand first goes away before it can take the thing again.
    if (on?.hold && k.hand && !k.stay) {
      k.hold = holdOn(k.hold, key, seconds, on.key === 'light' ? 0.6 : TAKE_S);
      if (k.hold.chosen) on.hold(k);
    }
  }
  /** A tap on a thing of the boat: it flies to the next free place by itself. */
  function fly(id, from, to = null) {
    const place = to || freeFor(street, id).find((q) => !flights.some((f) => f.place === q));
    if (!place) return;
    busy();
    flights.push({ id, from, place, at: now(), x: from.x, y: from.y });
    sfx.up();
    draw();
  }
  function moveFlights(at) {
    for (const f of flights) {
      const q = Math.min(1, (at - f.at) / FLY_MS), e = q * q * (3 - 2 * q), to = middleOf(f.place);
      f.x = f.from.x + (to.x - f.from.x) * e; f.y = f.from.y + (to.y - f.from.y) * e - Math.sin(q * Math.PI) * size.H * 0.06; f.gone = q === 1;
    }
    const done = flights.filter((f) => f.gone);
    flights = flights.filter((f) => !f.gone);
    for (const f of done) stand(f.id, f.place);
  }
  function tap(p, key = null) {
    const id = key?.startsWith('cargo-') ? key.slice(6) : null, thing = key?.startsWith('thing-') ? key.slice(6) : null;
    if (id) { if (onBoat().includes(id)) fly(id, p); return; }
    if (thing) { play(street.placed[thing]); return; }
    under(p, false)?.do?.({});
  }
  /** A tap on the free road: a thing of the boat that fits there comes to this place. Returns false when there is none. */
  function bring(p) {
    for (const id of onBoat()) {
      const place = placeFor({ id, place: null }, p, DROP_FAR);
      if (!place || flights.some((f) => f.place === place)) continue;
      fly(id, view.deck(id, boat.ids.indexOf(id)).middle, place);
      return true;
    }
    return false;
  }
  /** The finger goes up, or the camera does not see the hand any more. */
  function release(k, p, still) {
    const c = k.carry;
    k.carry = null;
    if (!c) return;
    if (still && !c.place) { fly(c.id, p); return; }
    const spot = placeFor(c, p, DROP_FAR), onWater = p.y > view.dock.y - view.dock.unit * 0.9;
    if (spot && !(onWater && !c.place) && (!k.hand || c.spot)) stand(c.id, spot);
    else { sfx.down(); draw(); }
  }

  const inStage = (e) => { const s = scene.getBoundingClientRect(); return { x: e.clientX - s.left, y: e.clientY - s.top }; };
  scene.dataset.own = '';
  scene.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || mode === 'setup' || !size || !view || e.target.closest('.ho-light')) return;
    e.preventDefault();
    scene.setPointerCapture?.(e.pointerId);
    const p = inStage(e), k = { at: p, from: p, carry: null, over: null, moved: false }, on = under(p, false);
    grips.set(`finger-${e.pointerId}`, k);
    k.place = on?.place || null;
    k.miss = !on;
    act(k);
  });
  scene.addEventListener('pointermove', (e) => {
    const k = grips.get(`finger-${e.pointerId}`);
    if (!k) return;
    const p = inStage(e), from = k.at, steps = Math.min(10, Math.ceil(far(from, p) / 18));
    if (!k.moved && far(k.from, p) > 16) {
      k.moved = true;
      // A finger that starts on a thing pulls the thing. A finger that starts beside the things plays music on them.
      if (k.place && !k.carry && !story) take(k, thingAt(street, k.place), k.place);
    }
    for (let n = 1; n <= steps; n++) { k.at = { x: from.x + ((p.x - from.x) * n) / steps, y: from.y + ((p.y - from.y) * n) / steps }; act(k); }
  });
  const lift = (e) => {
    const id = `finger-${e.pointerId}`, k = grips.get(id);
    if (!k) return;
    grips.delete(id);
    release(k, inStage(e), !k.moved);
    if (k.miss && !k.moved && e.type === 'pointerup' && !bring(inStage(e))) screen.miss(e);
  };
  scene.addEventListener('pointerup', lift);
  scene.addEventListener('pointercancel', lift);

  /** The hands of the children in front of the camera. */
  function hands(players, f, at) {
    for (const p of players) {
      for (const h of pointers(p.pose)) {
        if (!h.seen || !h.up) continue;
        const id = `hand-${p.id}-${h.side}`;
        let k = grips.get(id);
        if (!k) { k = { hand: true, n: (p.id % 3) + 1, side: h.side, at: null, carry: null, over: null }; grips.set(id, k); }
        const q = followHand(k.at && { x: k.at.x / size.W, y: k.at.y / size.W }, { x: h.u, y: h.v * (size.H / size.W) }, f.dt), last = k.at;
        k.at = { x: q.x * size.W, y: q.y * size.W };
        k.seenAt = at;
        if (last && far(last, k.at) > 30) { const to = k.at; k.at = { x: (last.x + to.x) / 2, y: (last.y + to.y) / 2 }; act(k, f.dt / 2); k.at = to; act(k, f.dt / 2); } else act(k, f.dt);
      }
    }
    for (const [id, k] of grips) {
      if (!k.hand || at - k.seenAt < LOST_MS) continue;
      grips.delete(id);
      release(k, k.at, false);
    }
  }

  // ---- The picture ----

  function measure(f) {
    if (size && size.W === f.W && size.H === f.H) return;
    size = { W: f.W, H: f.H };
    scene.classList.toggle('is-wide', f.W >= f.H);
    scene.style.setProperty('--bar-x', `${f.safe.x0}px`);
    view.size(f.W, f.H);
    const s = scene.getBoundingClientRect(), r = light.getBoundingClientRect();
    size.light = { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, r: r.width / 2 + 12 };
    drawPlaces();
  }
  let places0 = 0;
  stage.onFrame((f) => {
    if (!alive || !view) return;
    const at = now();
    measure(f);
    scene.classList.add('is-on');
    if (byHand()) hands(f.paused ? [] : f.players.filter((p) => p.present), f, at);
    moveFlights(at);
    if (boat) {
      const q = Math.min(1, (at - boat.at) / BOAT_MS);
      boat.x = boat.state === 'come' ? -BOAT_FAR * (1 - q) ** 2 : boat.state === 'go' ? BOAT_FAR * q * q : 0;
    }
    const list = [...grips.values()].filter((k) => k.at), carried = [
      ...flights.map((c) => ({ id: c.id, x: c.x, y: c.y, unit: view.unitAt(c.y), place: null })),
      ...list.filter((k) => k.carry).map((k) => ({ id: k.carry.id, x: k.at.x, y: k.at.y, unit: view.unitAt(k.at.y), place: k.carry.spot })),
    ], shown = onBoat();
    // A picture of the page moves with the visitors, but the places for the controller stay. They change only with the street.
    if (at - places0 > 1000) { places0 = at; if (places.childElementCount === 0) drawPlaces(); }
    view.frame({
      now: at, dt: f.dt, street, carried,
      boat: boat && { x: boat.x, ids: boat.ids.map((id) => (boat.state === 'come' || shown.includes(id) ? id : null)), wait: boat.state === 'here' && !story },
      free: [...new Set(held().map(kindOf))],
      visitors: story && !street.opened ? [] : guestsOf(street), most: f.W < f.H && f.W < 600 ? 2 : 3,
      isNight, ribbon: phaseNow() === 'ribbon',
      hands: list.filter((k) => k.hand).map((k) => ({ x: k.at.x, y: k.at.y, n: k.n, side: k.side, closed: Boolean(k.carry) })),
    });
    if (mode === 'setup') return;
    if (talking || story || flights.length || list.some((k) => k.carry)) busy();
    else if (at - lastAt > HELP_MS && helps < HELPS && !f.paused) { helps++; busy(); instruct(); }
  });

  loadWorldData().then(async () => {
    if (!alive) return;
    view = streetView(canvas, year);
    draw();
    // First the pictures of the street, and then the other pictures, so that a new thing shows at once.
    await loadStreet([...Object.keys(street.placed).map((id) => pictureOf(id, year)), 'boat', 'hull', ...cargo(street, left, trip).map((id) => pictureOf(id, year))]);
    await loadStreet([...THINGS.map((id) => pictureOf(id, year)), ...guestsOf(street).flatMap((id) => [0, 1, 2].map((k) => `${id}-${k}`))]);
  });
  stage.ready.then(async (m) => {
    await loadWorldData();
    if (!alive) return;
    mode = m;
    scene.dataset.mode = mode;
    stage.root.classList.toggle('is-small-camera', byHand());
    draw();
    screen.setInstruction(howTo());
    busy();
    const intro = saidIntro ? [] : ['hoa.intro', { pause: 200 }], what = phaseNow();
    saidIntro = true;
    if (what === 'boat') { come(false); say([...intro, 'hoa.boat', { pause: 200 }, ...howTo()]); }
    else say([...(what === 'rest' && !street.boats ? intro : []), ...howTo(), ...(what === 'rest' ? [{ pause: 200 }, 'hoa.tomorrow'] : [])]);
  });

  return () => {
    alive = false;
    stage.stop();
  };
}
