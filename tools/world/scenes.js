// The scenes of the village pictures: which models, which camera, and which light.

import * as T from 'three';
import { Build, V, C, reseed, mix, clamp } from './lib.js';
import { draw, paint, rich, shine, withShadow, boxOf, cutBox, sheetOf, webp, smallPng } from './draw.js';
import * as K from './people.js';
import * as S from './soi.js';
import { makeVillage, path, PLACES, STOPS, WAYS, PLANTS, WEEDS, height as ground } from './village.js';
import { HOLES } from './houses.js';
import { things, FLOOR, WALL, ROOM, FREE_WALL, PLINTH, emptyRoom } from './room.js';
import { ICONS, DEED_ICONS, TURN } from './icons.js';
import { TET_THINGS, tetGroups, TET_SHOTS, SIZES, EVENING_PLACES } from './tet-village.js';
import { HOOKS } from './tet.js';
import { FAMILY, NIGHT_THINGS, NIGHT_UNIT } from './tet-night.js';
import { LION_THINGS } from './tet-lion.js';
import { villagers, setFine, scaleOf } from './figures.js';
import { WALL_CALENDAR, wallCalendar, TREES, gameTree, hand, TET_GAME, TET_PARTS, HANG_IDS } from './tet-game.js';
import { YAWS, TEAMS, DRAGON, god, carp, dragonHead, dragonBody, skyLantern, CLOUDS, cloud, star, stork, scroll, skyGate, king, palace } from './tet-tao.js';
import { FRONT, DOCK, middle, PLACES as STREET_PLACES, STREET_VIEW, STREET_THINGS, VIEW_OF, VISITORS, VISITOR_VIEW, cargoBoat, cargoHull, cutLand, landing, streetLawn, bricks } from './tet-street.js';
import { BOOK_PICTURES, GLASS, glassAt, readingRoom } from './books.js';
import { LETTERS, TITLE_SOI, WORD, letter } from './title.js';
import { BOOK_UP } from '../../js/logic/devices.js';
import { SNOW_VIEW, SNOW_THINGS, snowThing, snowBall, openGlobe } from './snow.js';
import { snowGround, mitten, podium, snowCap, iceCliffs, lock } from './snow-land.js';
import { PICTURES, THINGS, RIM, TURNS, isLine, LOOK_DOWN } from '../../js/logic/snow.js';
import { PLAYER_COLORS } from '../../js/logic/body.js';

/** For a fast test: fewer frames, and smaller pictures. */
const quality = { frames: 24, scale: 1, ...window.quality };

const model = (fn, seed = 3) => { reseed(seed); const b = new Build(); fn(b); return b; };
const mesh = (fn, seed) => model(fn, seed).mesh(paint());

/** The light for one small thing. */
const SMALL = { sun: [-0.45, 1, 0.85], sunColor: '#fff0d2', sunPower: 3.0, ground: '#e8c9a0', skyPower: 2.4, fill: 1.35, center: [0, 0.6, 0], reach: 4, soft: 0.16, size: 1024 };

/** A camera that looks at a point from far away, so that the lines stay almost parallel. */
export function lens({ at, high, aspect, up = 0.3, around = 0, fov = 14 }) {
  const far = high / 2 / Math.tan((fov * Math.PI) / 360);
  const cam = new T.PerspectiveCamera(fov, aspect, Math.max(0.5, far - 30), far + 60);
  cam.position.set(at[0] + Math.sin(around) * Math.cos(up) * far, at[1] + Math.sin(up) * far, at[2] + Math.cos(around) * Math.cos(up) * far);
  cam.lookAt(V(...at));
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return cam;
}

/** One thing with its soft shadow and no background. */
export function thing(solid, { width, height, cam, frames = 32, light = SMALL, shadow = 0.8, exposure = 1, fade = 0 }) {
  const o = { cam, width, height, frames, light, exposure };
  const cut = draw({ ...o, show: [solid] });
  if (!shadow) return cut;
  const floor = mesh((b) => b.box(30, 0.1, 30, '#e9e2d4', [0, -0.05, 0], { round: 0.001, seg: 1, vary: 0 }));
  return withShadow(cut, draw({ ...o, show: [floor], cast: [solid] }), draw({ ...o, show: [floor] }), undefined, shadow, fade);
}

/** The part of the picture where some meshes are, with a border: { x, y, w, h } in pixels. */
function areaOf(meshes, cam, width, height, border = 0.02) {
  const p = V(0, 0, 0); let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
  for (const { geometry } of meshes) { const a = geometry.attributes.position; for (let i = 0; i < a.count; i += 7) { p.fromBufferAttribute(a, i).project(cam); const x = (p.x + 1) / 2, y = (1 - p.y) / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const from = (v, size) => Math.floor(Math.max(0, v - border) * size), to = (v, size) => Math.ceil(Math.min(1, v + border) * size);
  const x = from(x0, width), y = from(y0, height);
  return { x, y, w: Math.max(1, to(x1, width) - x), h: Math.max(1, to(y1, height) - y) };
}
/** The parts of a picture that are different in a second picture. The other pixels are empty, and the edge is soft. */
function difference(base, other, limit = 9) {
  const { width: w, height: h } = base, n = w * h;
  let mask = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = i * 4; const d = Math.max(Math.abs(base.data[k] - other.data[k]), Math.abs(base.data[k + 1] - other.data[k + 1]), Math.abs(base.data[k + 2] - other.data[k + 2])); mask[i] = d > limit ? 1 : 0; }
  const blur = (from, r, dx, dy) => { const to = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let q = 0; for (let k = -r; k <= r; k++) { const X = x + dx * k, Y = y + dy * k; if (X >= 0 && X < w && Y >= 0 && Y < h) q += from[Y * w + X]; } to[y * w + x] = q / (2 * r + 1); } return to; };
  mask = blur(blur(mask, 4, 1, 0), 4, 0, 1);
  const data = new Uint8ClampedArray(other.data);
  // One wrong pixel is noise. A group of them is a change.
  for (let i = 0; i < n; i++) data[i * 4 + 3] = 255 * Math.min(1, Math.max(0, (mask[i] - 0.06) * 5));
  return { width: w, height: h, data };
}
const percent = (v, size) => Math.round((v / size) * 10000) / 100;
/** A picture without its empty border, and its place in the large picture, in percent. */
function placed(cut, area, width, height, limit = 6) {
  const b = boxOf(cut, limit);
  return { picture: cutBox(cut, b), box: [percent(area.x + b.x, width), percent(area.y + b.y, height), percent(b.w, width), percent(b.h, height)] };
}

/** Soft clouds: a blur takes away the hard lines between the balls. */
function soften({ width, height, data }, size) {
  const canvas = () => Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true });
  const from = canvas(), to = canvas();
  from.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
  to.filter = `blur(${size}px) brightness(1.05)`;
  to.drawImage(from.canvas, 0, 0);
  return { width, height, data: to.getImageData(0, 0, width, height).data };
}

/** Light foam in the water around a cutout. */
function foam(picture, size, [r, g, b], power) {
  const { width, height, data } = picture, canvas = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true });
  const shape = Object.assign(document.createElement('canvas'), { width, height });
  shape.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
  canvas.filter = `blur(${size}px)`;
  canvas.drawImage(shape, 0, size * 0.5);
  const soft = canvas.getImageData(0, 0, width, height).data;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255, s = Math.min(1, (soft[i + 3] / 255) * 1.7) * power * (1 - a), all = a + s;
    if (all) { [r, g, b].forEach((q, k) => { data[i + k] = (data[i + k] * a + q * s) / all; }); data[i + 3] = all * 255; }
  }
  return picture;
}

const DAY = { sun: [-0.55, 0.9, 0.5], sunColor: '#fff0d2', sunPower: 3.3, ground: '#cdd6a0', skyPower: 2.1, fill: 0.85 };
const LAYOUTS = { tall: [1200, 1600], wide: [1600, 1200] };
const VIEWS = { tall: [1080, 1440], wide: [1440, 1080] };
const LAND = ['ground', 'water', 'grass', 'yard', 'library', 'dinh', 'children', 'banyan', 'pier', 'school', 'workshop', 'car', 'rong', 'field', 'kites', 'plantsNear', 'plantsFar'];
const sized = ([w, h]) => [Math.round(w * quality.scale), Math.round(h * quality.scale)];

/** The meshes of a village. Each group becomes a mesh when a picture needs it. */
function groupsOf(village) {
  const ready = {};
  const get = (name) => { ready[name] ||= village.make[name]().mesh(paint(name === 'clouds' ? { emissive: '#e6eefa', emissiveIntensity: 0.2 } : {})); if (name === 'grass') ready[name].castShadow = false; return ready[name]; };
  return (names) => names.map(get);
}

/** The camera of each close view: [u, v, y, high (the size of the view), up, around]. The first is for a tall picture, the second for a wide one. */
const CAMERAS = {
  home: [[5.0, -2.75, 0.5, 14.6, 0.42, 0.1], [5.6, -2.8, 1.3, 11.4, 0.4, 0.1]],
  garden: [[4.4, 5.6, 0.2, 12.6, 0.62, -0.04], [5.4, 5.6, 0.2, 9.4, 0.62, -0.04]],
  library: [[8.0, 6.8, 0.2, 11.4, 0.4, 0.05], [9.6, 6.8, 1.0, 8.6, 0.38, 0.05]],
  bridge: [[27.6, 1.6, 0.4, 11.6, 0.72, 0.06], [28.4, 1.6, 0.4, 9.0, 0.72, 0.06]],
  dinh: [[13.6, -4.0, 0.8, 18.6, 0.44, 0.1], [15.6, -4.0, 1.8, 14.4, 0.42, 0.1]],
  banyan: [[14.4, 6.2, 0.4, 14.6, 0.36, 0.0], [15.6, 6.2, 1.4, 11.4, 0.34, 0.0]],
  market: [[25.6, -4.9, 0.0, 15.2, 0.5, 0.0], [28.0, -5.0, 0.4, 10.4, 0.5, 0.0]],
  school: [[33.0, -4.6, 0.6, 16.6, 0.42, 0.1], [35.6, -4.7, 1.4, 12.6, 0.4, 0.1]],
  workshop: [[33.6, 6.4, 0.6, 12.6, 0.44, -0.08], [35.0, 6.4, 1.0, 9.8, 0.42, -0.08]],
  car: [[41.4, 6.2, 0.6, 10.6, 0.44, 0.0], [42.4, 5.8, 0.6, 8.0, 0.42, 0.0]],
  rong: [[45.4, 6.6, 2.4, 20.0, 0.36, -0.12], [47.2, 6.6, 3.6, 15.6, 0.34, -0.12]],
  field: [[45.4, -4.0, 2.4, 20.0, 0.42, 0.0], [47.4, -4.4, 3.2, 15.6, 0.4, 0.0]],
};
/** The houses in front of a place. They are not in its view, because they hide the place. */
const IN_FRONT = {
  library: ['home', 'garden', 'yard', 'banyan'], dinh: ['home', 'yard', 'library'], banyan: ['garden', 'yard', 'library'], market: ['home', 'yard', 'library', 'dinh', 'children', 'plantsNear', 'school'], school: ['home', 'yard', 'library', 'dinh', 'children', 'boats', 'plantsNear'],
  workshop: ['banyan', 'boats', 'library'], car: ['workshop', 'banyan', 'library'], rong: ['workshop', 'banyan', 'library'], field: ['library', 'school', 'dinh', 'boats'],
};
/** What the child repairs in a view: the groups of the first day, and the pieces. */
const REPAIRS = {
  home: { id: 'roof', good: ['home'], bad: ['homeBroken'], pieces: Object.keys(HOLES).map((id) => `roof-${id}`) },
  garden: { id: 'garden', good: ['garden'], bad: ['gardenBroken'], pieces: PLANTS.map((id) => `plant-${id}`), extra: WEEDS.map((_, n) => `weed-${n + 1}`) },
  bridge: { id: 'bridge', good: ['bridge', 'boats'], bad: ['bridgeBroken'], pieces: [1, 2, 3, 4, 5].map((n) => `plank-${n}`) },
};
const GOOD = ['home', 'garden', 'bridge', 'boats'];

/** The camera and the light of the room. The sun comes over the open side, so that the walls make no shadow on the floor. */
const roomLens = ([x, y, z] = [0, 0, 0]) => lens({ at: [x + 0.05, y + 0.92, z], high: 8.2, aspect: 1, up: 0.5, around: 0.72 });
const ROOM_LIGHT = { sun: [0.82, 1.1, 0.72], sunColor: '#ffe9c4', sunPower: 2.7, ground: '#e8b98a', skyPower: 2.7, fill: 1.35, center: [0, 1, 0], reach: 6.5, soft: 0.13, size: 2048 };
/** The size of the pictures around the room: [width, height], in sizes of the room. */
const OUTSIDE = { tall: [1.5, 3], wide: [3.5, 1.7] };
/** The place of the room in the village: a little behind the house, so that no bush and no sign stands in front of its floor. */
const HOME = [7.3, -3.5];

export const MOODS = ['happy', 'curious', 'thinking', 'sad', 'angry', 'scared', 'surprised', 'sleepy'];

export const scenes = {
  /** The faces of Sỏi, sitting. The box has the same shape as the old drawing (122 x 112). */
  async soi(moods = '') {
    const width = 366, height = 336, cam = lens({ at: [0, 0.92, 0], high: 2.06, aspect: width / height, up: 0.16, around: 0 });
    const out = (moods ? moods.split(',') : MOODS).map((mood) => [`soi-${mood}`, thing(mesh((b) => S.puppy(b, 0, 0, 0, 0.3, 1, { mood, turn: -0.14 })), { width, height, cam, shadow: 0.55 })]);
    // The closed eyes of a happy Sỏi, to put over the picture for a moment.
    if (moods.includes('happy')) {
      const one = (shut) => thing(mesh((b) => S.puppy(b, 0, 0, 0, 0.3, 1, { turn: -0.14, shut })), { width, height, cam, shadow: 0.55 });
      out.push(['soi-blink', difference(one(false), one(true))]);
    }
    return { pictures: out };
  },

  /** The title screen: the letters of the name, and Sỏi. data: the place of each letter in the word, in percent. */
  async title(what = 'letters') {
    const px = (n) => Math.round(n * quality.scale);
    if (what === 'soi') {
      const width = px(366), height = px(336), cam = lens({ at: [0, 0.92, 0], high: 2.06, aspect: 366 / 336, up: 0.16, around: 0 });
      return { pictures: Object.entries(TITLE_SOI).map(([id, o]) => [`soi-${id}`, thing(mesh((b) => S.puppy(b, 0, 0, 0, o.pose ? 1.05 : 0.3, 1, o)), { width, height, cam, shadow: 0.55 })]) };
    }
    const w = WORD + 0.6, h = 2.7, width = px(w * 150), height = px(h * 150), data = { ratio: Math.round((w / h) * 1000) / 1000 };
    const pictures = Object.keys(LETTERS).map((id) => {
      const all = thing(model((b) => letter(b, id)).mesh(rich()), { width, height, cam: lens({ at: [WORD / 2 - 0.02, 0.98, 0], high: h, aspect: w / h, up: 0.12, around: 0, fov: 4 }), frames: quality.frames + 8, light: { ...MORNING, sun: [-0.5, 1.0, 1.1], center: [WORD / 2, 1, 0], reach: 5, size: 2048, soft: 0.16 }, shadow: 0 });
      const box = boxOf(all), n = (v) => Math.round(v * 1000) / 10;
      data[id] = [n(box.x / width), n(box.y / height), n(box.w / width), n(box.h / height)];
      return [`title-${id}`, cutBox(all, box), 0.88];
    });
    // The whole word in one small file, for the first picture of the app (index.html).
    const small = 2.4, all = thing(model((b) => { for (const id of Object.keys(LETTERS)) letter(b, id); }).mesh(rich()), { width: Math.round(width / small), height: Math.round(height / small), cam: lens({ at: [WORD / 2 - 0.02, 0.98, 0], high: h, aspect: w / h, up: 0.12, around: 0, fov: 4 }), frames: quality.frames, light: { ...MORNING, sun: [-0.5, 1.0, 1.1], center: [WORD / 2, 1, 0], reach: 5, size: 2048, soft: 0.16 }, shadow: 0 });
    return { pictures: [...pictures, ['title-word', all, 0.8]], data };
  },

  /** The toys of the good deeds. */
  async deeds(ids = '') {
    const size = 256, cam = lens({ at: [0, 0.98, 0], high: 2.5, aspect: 1, up: 0.26, around: 0 });
    return { pictures: (ids ? ids.split(',') : Object.keys(DEED_ICONS)).map((id) => [`deed-${id}`, thing(mesh((b) => DEED_ICONS[id](b)), { width: size, height: size, cam, shadow: 0.55 })]) };
  },

  /** The pictures of the game buttons. */
  async games(ids = '') {
    const size = 256, cam = lens({ at: [0, 0.98, 0], high: 2.5, aspect: 1, up: 0.26, around: 0 });
    return { pictures: (ids ? ids.split(',') : Object.keys(ICONS)).map((id) => [`game-${id}`, thing(id === 'tet' || id === 'tao' ? model((b) => ICONS[id](b)).mesh(rich()) : mesh((b) => b.at(0, 0, 0, TURN[id] || 0, 1, () => ICONS[id](b))), { width: size, height: size, cam, shadow: 0.55 })]) };
  },

  /** The icon of the app: the face of Sỏi in front of the hills. Drawn large, and then made smaller for each file. */
  async icon() {
    const big = 1024, land = mesh((b) => {
      b.ball(9, '#a5cf6d', [-5.5, -8.1, -6], { seg: 60, rows: 40 }); b.ball(9, '#8fc05c', [6, -8.4, -4.6], { seg: 60, rows: 40 });
    });
    const soi = mesh((b) => S.puppy(b, 0, 0, 0, 0.12, 1, { mood: 'happy', turn: -0.06 }));
    // The maskable icon has more space around the face, because a phone cuts its edge.
    const one = (high, y) => draw({ cam: lens({ at: [0, y, 0], high, aspect: 1, up: 0.06 }), width: big, height: big, frames: 32, light: SMALL, back: '#bfe3ea', show: [land, soi] });
    return { pictures: [['icon', one(1.86, 1.12)], ['icon-maskable', one(2.3, 1.12)]], png: { icon: [512, 192], 'icon-maskable': [512, 180] } };
  },

  /** The map of the village (tall or wide), its first day, and its clouds. The data has the points of the places. */
  async map(layout) {
    const wide = layout === 'wide', [width, height] = sized(LAYOUTS[layout]);
    const village = makeVillage({ wide }), get = groupsOf(village);
    const cam = wide ? lens({ at: [-0.9, 1.2, 0.6], high: 42, aspect: width / height, up: 0.56, fov: 20 }) : lens({ at: [0, 1.6, -4.0], high: 43, aspect: width / height, up: 0.6, fov: 20 });
    const far = cam.position.distanceTo(V(0, 1.6, -4));
    const light = { ...DAY, center: [0, 0, wide ? 0 : -4], reach: wide ? 40 : 36 };
    const o = { cam, width, height, frames: quality.frames, light, fog: ['#dbeceb', far + 15, far + 62], back: '#dbeceb' };
    const base = draw({ ...o, show: get([...LAND, ...GOOD]) });
    const pictures = [[`map-${layout}`, base]], patches = {};
    for (const { id, good, bad } of Object.values(REPAIRS)) {
      const crop = areaOf(get([...good, ...bad]), cam, width, height, 0.03), more = id === 'garden' ? ['weeds'] : [];
      const now = draw({ ...o, crop, show: get([...LAND, ...GOOD.filter((n) => !good.includes(n)), ...bad, ...more]) });
      const { picture, box } = placed(difference(cutBox(base, crop), now), crop, width, height);
      pictures.push([`map-${layout}-${id}`, picture]); patches[id] = box;
    }
    const [clouds] = get(['clouds']);
    const cut = draw({ ...o, back: null, show: [clouds], hide: get([...LAND.filter((n) => n !== 'kites'), 'home', 'garden', 'bridgeBroken']) });
    const { picture, box } = placed(soften(cut, 9 * quality.scale), { x: 0, y: 0 }, width, height);
    pictures.push([`map-${layout}-clouds`, picture, 0.7]); patches.clouds = box;
    const point = (at, up = 0) => { const [u, v] = Array.isArray(at[0]) ? at[wide ? 1 : 0] : at; const [x, y, z] = village.spot(u, v); const p = V(x, Math.max(y, 0) + up, z).project(cam); return [percent((p.x + 1) / 2, 1), percent((1 - p.y) / 2, 1)]; };
    const stops = Object.fromEntries(Object.entries(STOPS).map(([id, at]) => { const [x, y] = point(at, id === 'bridge' ? 1.5 : 0), [, top] = point(at, id === 'bridge' ? 2.5 : 1); return [id, [x, y, Math.round((y - top) * 100) / 100]]; }));
    return { pictures, data: { size: LAYOUTS[layout], places: Object.fromEntries(Object.entries(PLACES).map(([id, at]) => [id, point(at)])), stops, ways: WAYS, patches } };
  },

  /** A close view of a place. If the child repairs it, also its first day and the pieces. */
  async view(id, layout) {
    const wide = layout === 'wide', [width, height] = sized(VIEWS[layout]), [u, v, y, high, up, around] = CAMERAS[id][wide ? 1 : 0];
    const village = makeVillage(), get = groupsOf(village), [cx, cy, cz] = village.spot(u, v);
    const cam = lens({ at: [cx, Math.max(0, cy) + y, cz], high, aspect: width / height, up, around, fov: 20 });
    const far = cam.position.distanceTo(V(cx, cy, cz));
    const light = { ...DAY, center: [cx, 0, cz - 3], reach: 20 };
    const o = { cam, width, height, frames: quality.frames, light, fog: ['#dbeceb', far + 12, far + 56], back: '#dbeceb' };
    const rest = GOOD.filter((n) => !REPAIRS[id]?.good.includes(n));
    const hidden = IN_FRONT[id] || [];
    const base = draw({ ...o, show: get([...LAND, ...GOOD].filter((n) => !hidden.includes(n))) });
    const pictures = [[`${id}-${layout}`, base]], data = { size: VIEWS[layout] };
    const repair = REPAIRS[id];
    if (repair) {
      const crop = areaOf(get([...repair.good, ...repair.bad]), cam, width, height, 0.03);
      const bad = draw({ ...o, crop, show: get([...LAND, ...rest, ...repair.bad]) });
      const first = placed(difference(cutBox(base, crop), bad), crop, width, height);
      pictures.push([`${id}-${layout}-first`, first.picture]); data.first = first.box; data.pieces = {};
      for (const name of [...repair.pieces, ...(repair.extra || [])]) {
        const area = areaOf(get([name]), cam, width, height, 0.01);
        const cut = draw({ ...o, back: null, crop: area, show: get([name]), hide: get(repair.bad) });
        const { picture, box } = placed(cut, area, width, height);
        pictures.push([`${name}-${layout}`, picture]); data.pieces[name] = box;
      }
    }
    return { pictures, data };
  },

  /** The child and Sỏi on the map: they stand, or they walk (two steps), to the viewer or away. Three pictures in a row. */
  async walk() {
    const w = 200, h = 230, cam = lens({ at: [0, 0.86, 0], high: 2.35, aspect: w / h, up: 0.5 });
    const kid = (b, ry, k) => K.kid(b, 0, 0, 0, ry, { top: '#f2b035', low: '#3f6f8c', style: 'bob', arms: [0.3, 0.3], front: [k * 0.75, -k * 0.75], walk: -k * 0.17, mood: 'open', s: 1.06 });
    const soi = (b, ry, k) => S.puppy(b, 0, 0, 0, ry, 0.94, { pose: 'stand', step: k });
    const row = (fn, ry) => sheetOf(w * 3, h, [0, 1, -1].map((k, i) => [thing(mesh((b) => fn(b, ry, k)), { width: w, height: h, cam, frames: 24, shadow: 0.6 }), i * w, 0]));
    return { pictures: [['kid-front', row(kid, 0.5)], ['kid-back', row(kid, Math.PI - 0.6)], ['soi-front', row(soi, 0.55)], ['soi-back', row(soi, Math.PI - 0.6)]] };
  },

  /**
   * The village around the room, for a tall or a wide screen. The room stands at the place of the house, with the same
   * camera as its own picture. So the app can put the sharp picture of the room on this one.
   */
  async outside(layout) {
    const size = Math.round(700 * quality.scale), [w, h] = OUTSIDE[layout].map((q) => Math.round(q * size));
    const village = makeVillage(), get = groupsOf(village), [ox, oy, oz] = village.spot(...HOME, PLINTH + 0.02);
    const cam = roomLens([ox, oy, oz]), far = cam.position.distanceTo(V(ox, oy, oz));
    const light = { ...ROOM_LIGHT, ground: DAY.ground, center: [ox - 2, 0, oz - 4], reach: layout === 'wide' ? 24 : 20, size: 4096 };
    const names = [...LAND, ...GOOD].filter((n) => n !== 'home');
    const inside = mesh((b) => b.at(ox, oy, oz, 0, 1, () => emptyRoom(b)), 21);
    const crop = { x: Math.round((size - w) / 2), y: Math.round((size - h) / 2), w, h };
    const picture = draw({ cam, width: size, height: size, crop, frames: quality.frames, light, exposure: 0.95, fog: ['#dbeceb', far + 12, far + 56], back: '#dbeceb', show: [...get(names), inside] });
    return { pictures: [[`room-out-${layout}`, picture, 0.78]] };
  },

  /** The room: with no name, the empty room and its floor and walls. With names, the things (with commas between them). */
  async room(names = '') {
    const size = Math.round(1200 * quality.scale), cam = roomLens();
    const light = ROOM_LIGHT, o = { cam, width: size, height: size, frames: quality.frames + 8, light, exposure: 0.95 };
    const at = (x, y, z) => { const p = V(x, y, z).project(cam); return [percent((p.x + 1) / 2, 1), percent((1 - p.y) / 2, 1)]; };
    if (!names) {
      const { x: X, z: Z } = ROOM, near = 0.4, open = 0.25, { back: [a, c], left: [d, e], low, top } = FREE_WALL;
      // The middle of a thing stays in these shapes. On the left wall, a larger number is nearer to the corner.
      const data = { floor: [at(-X + near, 0, -Z + near), at(X - open, 0, -Z + near), at(X - open, 0, Z - open), at(-X + near, 0, Z - open)], back: [at(a, top, -Z), at(c, top, -Z), at(c, low, -Z), at(a, low, -Z)], left: [at(-X, top, -d), at(-X, top, -e), at(-X, low, -e), at(-X, low, -d)] };
      // The ground, the grass, and the yard hide the lowest edge of the room, as in the picture of the village around it.
      const village = makeVillage(), spot = village.spot(...HOME, PLINTH + 0.02), inside = mesh((b) => b.at(...spot, 0, 1, () => emptyRoom(b)), 21);
      const lit = { ...light, center: [spot[0], spot[1] + 1, spot[2]] };
      return { pictures: [['room', draw({ ...o, cam: roomLens(spot), light: lit, show: [inside], hide: groupsOf(village)(['ground', 'grass', 'yard']) })]], data };
    }
    const floor = mesh((b) => b.box(40, 0.1, 40, '#e9e2d4', [0, -0.05, 0], { round: 0.001, seg: 1, vary: 0 }));
    const bare = draw({ ...o, show: [floor], frames: 12 }), pictures = [], data = {};
    for (const name of names.split(',')) {
      const wall = name in WALL, scale = wall ? WALL[name] : FLOOR[name];
      // A thing of the floor has two turns. A thing of the wall has one picture for each wall.
      for (const [turn, ry] of wall ? [['back', 0], ['left', Math.PI / 2]] : [['a', 0], ['b', Math.PI / 2]]) {
        const y = wall ? 1.2 : 0, solid = mesh((b) => b.at(0, y, 0, ry, scale, () => things[name](b)));
        const crop = areaOf([solid], cam, size, size, 0.1), part = { ...o, crop };
        const cut = draw({ ...part, show: [solid] });
        if (!wall) withShadow(cut, draw({ ...part, show: [floor], cast: [solid] }), cutBox(bare, crop), [70, 44, 34], 0.75);
        const { picture, box } = placed(cut, crop, size, size, 10), [ax, ay] = at(0, y, 0);
        pictures.push([`room-${name}-${turn}`, picture]);
        // The size of the picture in percent of the room, and the point of the thing in the picture (0 to 1).
        data[`${name}-${turn}`] = [box[2], box[3], Math.round(((ax - box[0]) / box[2]) * 1000) / 1000, Math.round(((ay - box[1]) / box[3]) * 1000) / 1000];
        if (name === 'frame') { const p = (x, q) => { const c = Math.cos(ry), s = Math.sin(ry), X = x * scale, Y = q * scale, Z = 0.06 * scale; const [px, py] = at(X * c + Z * s, y + Y, -X * s + Z * c); return [Math.round(((px - box[0]) / box[2]) * 1000) / 1000, Math.round(((py - box[1]) / box[3]) * 1000) / 1000]; }; data[`paper-${turn}`] = [p(-0.4, 0.31), p(0.4, 0.31), p(-0.4, -0.31)]; }
      }
    }
    return { pictures, data };
  },

  /**
   * The village at Tết. 'map' (tall or wide), 'street' (the flower street, with the lion), 'night' (the last evening of the year), or
   * 'sizes' (all the figures side by side).
   * Or the names of things (with commas between them).
   */
  async tet(what, layout = 'tall') {
    if (what === 'sizes') {
      const [width, height] = sized([1600, 700]), floor = mesh((b) => b.sheet(2, 60, (t, q) => { const a = clamp((q - 0.55) / 0.25), r = 3; return [(t - 0.5) * 70, q < 0.55 ? 0 : q > 0.8 ? r + (q - 0.8) * 60 : r - Math.cos(a * 1.5708) * r, q < 0.55 ? mix(8, -5, q / 0.55) : -5 - Math.sin(a * 1.5708) * r]; }, () => C('#dcd8c4'))); setFine(0.75);
      const row = SIZES.map(([id, x, ry, fn]) => model((b) => b.at(x, 0, 0, ry, scaleOf(id), () => fn(b))).mesh(rich()));
      return { pictures: [['tet-sizes', draw({ cam: lens({ at: [0.75, 1.32, 0], high: 5.2, aspect: width / height, up: 0.1 }), width, height, frames: quality.frames * 2, light: { ...SMALL, reach: 9, size: 4096, center: [0.75, 0.6, 0] }, exposure: 0.92, show: [floor, ...row], back: '#dcd8c4' }), 0.9]] };
    }
    const shot = TET_SHOTS[what];
    if (!shot) {
      const size = Number(layout) || Math.round(420 * quality.scale);
      return { pictures: what.split(',').map((id) => { const [fn, high, y, around = 0.3] = TET_THINGS[id]; return [`tet-${id}`, thing(model(fn).mesh(rich()), { width: size, height: size, frames: quality.frames + 8, cam: lens({ at: [0, y, 0], high, aspect: 1, up: 0.32, around }), light: { ...SMALL, reach: high * 1.4, center: [0, y, 0] }, shadow: 0.55 })]; }) };
    }
    const wide = layout === 'wide', map = what === 'map', [width, height] = sized((map ? LAYOUTS : VIEWS)[layout]);
    const people = villagers(K); if (!map) people.grandpa = () => {}; // Here the grandfather is with the family, and not under the banyan.
    const village = makeVillage({ wide: map && wide, people, sign: what !== 'night' }); village.night = what === 'night';
    Object.assign(village.make, tetGroups(village));
    const lamps = village.lamps[what] || [], night = what === 'night';
    // A group with the name of a light gives light. In a day picture it only has its color.
    const get = (names) => names.map((n) => { setFine(n.startsWith('figure') ? shot.fine : shot.fine * 0.7); if (!n.startsWith('light')) { const g = village.make[n](); return g.mesh(g.g ? rich() : paint()); } const m = village.make[n]().mesh(night ? shine({ lightSky: 1.6, lightFire: 0.95 }[n] || 1.05) : rich()); m.castShadow = !night; return m; });
    let cam, light = { ...DAY };
    if (map) {
      cam = wide ? lens({ at: [-0.9, 1.2, 0.6], high: 42, aspect: width / height, up: 0.56, fov: 20 }) : lens({ at: [0, 1.6, -4.0], high: 43, aspect: width / height, up: 0.6, fov: 20 });
      Object.assign(light, { center: [0, 0, wide ? 0 : -4], reach: wide ? 40 : 36 });
    } else {
      const [u, v, y, high, up, around] = shot[layout], [cx, cy, cz] = village.spot(u, v);
      cam = lens({ at: [cx, Math.max(0, cy) + y, cz], high, aspect: width / height, up, around, fov: shot.fov || 20 });
      Object.assign(light, night ? EVENING : {}, { center: [cx, 0, cz - 4], reach: shot.reach || 20 });
    }
    const far = cam.position.distanceTo(V(...light.center)), color = night ? '#27306b' : '#dbeceb';
    const picture = draw({ cam, width, height, frames: quality.frames * (window.quality ? 1 : 2), light, night, focus: shot.open ? { at: village.spot(...shot.sharp), open: shot.open } : null, exposure: night ? 1.12 : 0.98, glow: night ? 1.1 : 0, glowPoints: 480, fog: [color, far + (night ? 14 : 15), far + (night ? 95 : 62)], back: color, lamps, show: get([...shot.show([...LAND, ...GOOD]), ...village.casts[what]]) });
    return { pictures: [[`tet-${what}-${layout}`, picture, 0.88]] };
  },

  /**
   * The pictures of the game "Cây mai Tết". 'yard:tall' and 'yard:wide': the yard with no tree. 'tree:tall' and 'tree:wide': the bare
   * tree, with the places of its twigs as data. 'parts': the leaves, the buds, the flowers, and the hands. Or the names of things.
   */
  async mai(what, layout = 'tall') {
    if (what === 'tree') {
      const [w, h, y] = TREES[layout].view, height = Math.round((layout === 'wide' ? 960 : 1240) * quality.scale), width = Math.round((height * w) / h), cam = lens({ at: [0, y, 0], high: h, aspect: w / h, up: 0.09, around: 0 });
      let places; const solid = model((b) => { places = gameTree(b, layout); }, layout === 'wide' ? 12 : 7).mesh(rich());
      const at = (x, q, z) => { const p = V(x, q, z).project(cam); return [percent((p.x + 1) / 2, 1), percent((1 - p.y) / 2, 1)]; };
      // A place: x and y in percent of the picture, the turn of its twig in degrees, and how near it is (0 to 9).
      const spots = places.map(({ x, y: q, z, way: [a, c, d] }) => { const [x0, y0] = at(x, q, z), [x1, y1] = at(x + a * 0.1, q + c * 0.1, z + d * 0.1); return [x0, y0, Math.round((Math.atan2((x1 - x0) * w, (y0 - y1) * h) * 180) / Math.PI), Math.round(clamp((z + 0.42) / 0.92) * 9)]; });
      const light = { ...MORNING, center: [0, 1.4, 0], reach: 4.5, size: 4096 };
      // foot: the middle of the pot on the ground. unit: the length of 1 in the model, in percent of the height.
      return { pictures: [[`tet-tree-${layout}`, thing(solid, { width, height, cam, frames: quality.frames * 2, light, shadow: 0.7, fade: 0.14 }), 0.88]], data: { size: [w, h], foot: at(0, 0, 0), pot: at(0, TREES[layout].pot[1], 0), unit: Math.round(10000 / h) / 100, spots } };
    }
    if (what === 'yard') {
      const [width, height] = sized(layout === 'wide' ? [1600, 1000] : [1080, 1620]), [u, v, y, high, up, around] = YARD[layout];
      const people = villagers(K); people.grandpa = () => {};
      const village = makeVillage({ people, sign: false }); Object.assign(village.make, tetGroups(village));
      const get = (names) => names.map((n) => { setFine(0.5); return village.make[n]().mesh(paint()); }), [cx, cy, cz] = village.spot(u, v);
      const cam = lens({ at: [cx, Math.max(0, cy) + y, cz], high, aspect: width / height, up, around, fov: 20 }), far = cam.position.distanceTo(V(cx, cy, cz));
      const p = V(cx, Math.max(0, cy), cz).project(cam);
      const picture = draw({ cam, width, height, frames: quality.frames * (window.quality ? 1 : 4), light: { ...MORNING, center: [cx, 0, cz - 4], reach: 18, size: 4096 }, fog: ['#e3ebe6', far + 14, far + 60], focus: { at: [cx, cy + 1, cz], open: 0.26 }, show: get([...LAND.filter((n) => !['yard'].includes(n)), 'home', 'garden', 'bridge', 'tetLawn']) });
      // The sky: blue above, and warm at the ground.
      const { data } = picture, high0 = C('#a9d8ee'), low0 = C('#fbeed2'), sky = [0, 1, 2].map((k) => (row) => { const t = clamp(row / (height * 0.5)) ** 1.2, c = high0.clone().lerp(low0, t).convertLinearToSRGB(); return [c.r, c.g, c.b][k] * 255; });
      for (let i = 0; i < data.length; i += 4) { const a = data[i + 3] / 255; if (a < 1) { const row = Math.floor(i / 4 / width); for (let k = 0; k < 3; k++) data[i + k] = data[i + k] * a + sky[k](row) * (1 - a); data[i + 3] = 255; } }
      return { pictures: [[`tet-yard-${layout}`, picture, 0.8]], data: { size: [width, height], unit: Math.round(10000 / high) / 100, foot: [percent((p.x + 1) / 2, 1), percent((1 - p.y) / 2, 1)] } };
    }
    if (what === 'wall') {
      // The large calendar. The data tell where its empty page is, in percent of the picture.
      const { w, h, page } = WALL_CALENDAR, high = h + 0.24, wide = w + 0.24, width = Math.round(760 * quality.scale), height = Math.round((width * high) / wide), cam = lens({ at: [0, h / 2 + 0.02, 0], high, aspect: wide / high, up: 0.0, around: 0 });
      const at = (x, y) => { const p = V(x, y, 0.19).project(cam); return [percent((p.x + 1) / 2, 1), percent((1 - p.y) / 2, 1)]; }, [x0, y0] = at(page.x - page.w / 2, page.y + page.h / 2 - 0.055), [x1, y1] = at(page.x + page.w / 2, page.y - page.h / 2);
      return { pictures: [['tet-wall', thing(model(wallCalendar, 4).mesh(rich()), { width, height, cam, frames: quality.frames, light: { ...MORNING, center: [0, 1.1, 0], reach: 2.4, size: 4096 } }), 0.88]], data: { size: [width, height], page: [x0, y0, Math.round((x1 - x0) * 100) / 100, Math.round((y1 - y0) * 100) / 100] } };
    }
    const flat = ([fn, n, high, y], id, size) => Array.from({ length: n }, (_, k) => [`tet-${id}${n > 1 ? `-${k + 1}` : ''}`, draw({ cam: lens({ at: [0, y, 0], high, aspect: 1, up: 0.09, around: 0 }), width: size, height: size, frames: quality.frames * 2, light: { ...MORNING, center: [0, y, 0], reach: high, size: 2048, soft: 0.2, fill: 1.5 }, show: [model((b) => fn(b, k), 5 + k * 7).mesh(rich())] })]);
    const px = (n) => Math.round(n * quality.scale);
    if (what === 'parts' || what === 'things') return { pictures: Object.entries(TET_PARTS).filter(([id]) => HANG_IDS.includes(id) === (what === 'things')).flatMap(([id, part]) => flat(part, id, px(id === 'dipper' ? 360 : part[2] < 0.4 ? 110 : 260))) };
    if (what === 'hands') return { pictures: PLAYER_COLORS.flatMap((c, i) => [0, 1].map((closed) => flat([(b) => b.at(0.02, 0, 0, 0, 1, () => hand(b, i === 0 ? '#d9453a' : c, closed)), 1, 0.86, 0.0], `hand-${i + 1}-${closed ? 'b' : 'a'}`, px(220))[0])) };
    return { pictures: (what === 'all' ? Object.keys(TET_GAME) : what.split(',')).flatMap((id) => { const [fn, states, high, y, around] = TET_GAME[id], size = px(id === 'calendar' ? 260 : 300); return states.map((s) => [`tet-${id}${states.length > 1 ? `-${'abc'[s]}` : ''}`, thing(model((b) => fn(b, s)).mesh(rich()), { width: size, height: size, frames: quality.frames * 2, cam: lens({ at: [0, y, 0], high, aspect: 1, up: id === 'jar' ? 0.34 : 0.14, around }), light: { ...MORNING, center: [0, 0.5, 0], reach: 3 }, shadow: ['calendar', 'butterfly', 'dragonfly', 'sparrow', 'ladybug', 'mantis'].includes(id) ? 0 : 0.6, fade: 0.08 })]); }) };
  },

  /**
   * The pictures of the game "Ông Táo về trời". 'carp:0', 'carp:1', 'carp:2': one carp with its god, from 4 angles, with the tail at 3 places.
   * 'dragon:0' to 'dragon:2': the head from 4 angles, the body from 3 sides, and the god from 4 angles. 'sky': the things in the sky.
   * 'gate', 'king', 'palace:tall', 'palace:wide', 'start:tall', and 'start:wide'. For a test, 'carp:0:2b' draws only one picture.
   */
  async tao(what = 'sky', layout = '', only = '') {
    const px = (n) => Math.round(n * quality.scale), n = Number(layout) || 0, q = 0.86;
    /** One picture with a clear background. y: the middle of the view. */
    const one = (name, fn, high, y, [w, h] = [300, 300], o = {}) => { setFine(o.fine || 0.8); return [`tao-${name}`, draw({ cam: lens({ at: [o.x || 0, y, 0], high, aspect: w / h, up: o.up ?? 0.08, around: 0 }), width: px(w), height: px(h), frames: quality.frames * 2, light: { ...MORNING, sun: [-0.6, 1, 0.9], ground: '#e9dcc8', center: [0, y, 0], reach: high * Math.max(1, w / h) * 0.8, size: 2048, soft: 0.2, fill: 1.35, ...o.light }, show: [model(fn, o.seed || 5).mesh(rich())], ...o.more }), o.q || q]; };
    if (what === 'carp') return { pictures: YAWS.flatMap((yaw, k) => [-1, 0, 1].filter((swim) => !only || only === `${k}${'abc'[swim + 1]}`).map((swim) => one(`carp-${n + 1}-${k}${'abc'[swim + 1]}`, (b) => b.at(0, 0, 0, yaw, 1, () => b.at(0, 0, 0.42, 0, 1, () => carp(b, n, swim)), -0.32), 3.15, 0.36, [300, 300]))) };
    if (what === 'dragon') {
      return { pictures: [
        ...(only ? [YAWS[1]] : YAWS).map((yaw, k) => one(`head-${n + 1}-${k}`, (b) => b.at(0, 0, 0, yaw, 1, () => dragonHead(b, n), -0.1), 2.7, 0.2, [300, 300])),
        ...(only ? [] : YAWS).map((yaw, k) => one(`god-${n + 1}-${k}`, (b) => b.at(0, 0, 0, yaw, 1, () => god(b, n, { wave: true })), 2.15, 0.86, [220, 220])),
        ...[0, 0.5, 1].map((roll, k) => one(`body-${n + 1}-${k}`, (b) => dragonBody(b, n, roll), DRAGON.high, -0.3, [1200, Math.round((1200 * DRAGON.high) / DRAGON.long)], { up: 0, seed: 9 })),
      ] };
    }
    if (what === 'sky') {
      return { pictures: [
        one('lantern', skyLantern, 1.5, 0.6, [260, 260]), one('star', star, 1.24, 0, [150, 150], { up: 0 }), one('scroll', scroll, 1.9, 0, [560, 372], { up: 0 }),
        ...CLOUDS.map((_, k) => one(`cloud-${k + 1}`, (b) => cloud(b, k), 1.5, -0.02, [520, 260], { up: 0 })),
        ...[0, 1].map((f) => one(`stork-${f + 1}`, (b) => b.at(0, 0, 0, 0.35, 1, () => stork(b, f)), 2.0, 0.1, [300, 220], { up: 0.2 })),
      ] };
    }
    if (what === 'gate') return { pictures: [one('gate', skyGate, 7.2, 2.55, [1100, 850], { up: 0.02, fine: 0.5 })] };
    if (what === 'king') return { pictures: [0, 1].map((laugh) => one(`king-${laugh + 1}`, (b) => king(b, laugh), 3.1, 1.45, [560, 560], { up: 0.06, fine: 1 })) };
    if (what === 'start') {
      // The river with the bridge, on the morning when the carps leave. The sky has one color at the top, and the game goes on with this color.
      const [width, height] = sized(layout === 'wide' ? [1600, 1000] : [1080, 1620]), [u, v, y, high, up, around] = TAO_START[layout], people = villagers(K); people.grandpa = () => {};
      const village = makeVillage({ people, sign: false }), get = (names) => names.map((k) => { setFine(0.5); return village.make[k]().mesh(paint()); }), [cx, , cz] = village.spot(u, v);
      const cam = lens({ at: [cx, y, cz], high, aspect: width / height, up, around, fov: 22 }), far = cam.position.distanceTo(V(cx, 0, cz)), p = V(cx, 0.1, cz).project(cam);
      const picture = draw({ cam, width, height, frames: quality.frames * (window.quality ? 1 : 4), light: { ...MORNING, center: [cx, 0, cz - 5], reach: 20, size: 4096 }, fog: ['#e3ebe6', far + 14, far + 60], show: get([...LAND.filter((k) => !['banyan', 'children', 'rong', 'dinh', 'yard'].includes(k)), 'home', 'bridge']) });
      const { data } = picture, sky = [C('#7fc4e8'), C('#c9e6ea'), C('#fbeed2')], at = (t) => (t < 0.5 ? sky[0].clone().lerp(sky[1], t * 2) : sky[1].clone().lerp(sky[2], t * 2 - 1)).convertLinearToSRGB();
      for (let row = 0; row < height; row++) { const c = at(clamp((row / height - 0.03) / 0.5)), rgb = [c.r * 255, c.g * 255, c.b * 255]; for (let x = 0; x < width; x++) { const i = (row * width + x) * 4, a = data[i + 3] / 255; if (a < 1) { for (let k = 0; k < 3; k++) data[i + k] = data[i + k] * a + rgb[k] * (1 - a); data[i + 3] = 255; } } }
      return { pictures: [[`tao-start-${layout}`, picture, 0.8]], data: { size: [width, height], unit: Math.round(10000 / high) / 100, water: [percent((p.x + 1) / 2, 1), percent((1 - p.y) / 2, 1)] } };
    }
    const wide = layout === 'wide', [width, height] = sized(wide ? [1600, 1000] : [1080, 1620]), high = wide ? 6.0 : 9.0, y = wide ? 2.1 : 3.1; setFine(0.6);
    const cam = lens({ at: [0, y, 0], high, aspect: width / height, up: 0.05, around: 0 }), f = V(0, 0.7, -0.2).project(cam);
    return { pictures: [[`tao-palace-${layout}`, draw({ cam, width, height, frames: quality.frames * 2, light: { ...MORNING, center: [0, 2, 0], reach: 9, size: 4096, soft: 0.2, fill: 1.3 }, show: [model((b) => palace(b, wide), 5).mesh(rich())] }), 0.84]], data: { size: [width, height], unit: Math.round(10000 / high) / 100, king: [percent((f.x + 1) / 2, 1), percent((1 - f.y) / 2, 1)] } };
  },

  /**
   * The pictures of the game "Đường hoa Tết". 'street:tall' and 'street:wide': the street with no things, and where its places are. 'things': the
   * things of the boats. 'boat': the boat. 'people': the visitors. After the name: only these things or visitors (with commas between them).
   */
  async hoa(what = 'things', layout = '') {
    const px = (n) => Math.round(n * quality.scale), only = (ids) => (layout ? layout.split(',') : ids);
    if (what === 'street') {
      const [width, height] = sized(layout === 'wide' ? [2000, 1000] : [1080, 1620]), [u, v, y, high, up, around] = STREET_VIEW[layout], people = villagers(K); people.grandpa = () => {};
      const village = makeVillage({ people, sign: false }), { spot, make } = village, [cx, , cz] = spot(u, v);
      make.ground = ((old) => () => cutLand(old(), 24 - FRONT))(make.ground);
      make.front = () => model((b) => { landing(b); bricks(b, spot); }, 41); make.lawn = () => model((b) => streetLawn(b, spot, path, ground), 43);
      const cam = lens({ at: [cx, y, cz], high, aspect: width / height, up, around, fov: 20 }), far = cam.position.distanceTo(V(cx, 0, cz));
      const get = (names) => names.map((n) => { setFine(0.5); const g = make[n](); return g.mesh(g.g ? rich() : paint()); });
      const picture = draw({ cam, width, height, frames: quality.frames * (window.quality ? 1 : 4), light: { ...MORNING, center: [cx, 0, cz - 4], reach: 21, size: 4096 }, fog: ['#e3ebe6', far + 14, far + 60], back: '#cfe6ea', show: get([...LAND.filter((n) => !['children', 'grass', 'kites', 'yard', 'plantsNear'].includes(n)), 'front', 'lawn']) });
      // A place: x and y of its middle on the ground in percent, and the length of 1 in the model there, in percent of the height.
      const place = (pu, pv, dy = 0) => { const [x, q, z] = spot(pu, pv, dy), p = V(x, q, z).project(cam), t = V(x, q + 1, z).project(cam); return [percent((p.x + 1) / 2, 1), percent((1 - p.y) / 2, 1), Math.round(((t.y - p.y) / 2 / Math.cos(up)) * 10000) / 100]; };
      const list = (key) => STREET_PLACES[key].map(([pu, q]) => place(pu, middle(pu) + q)), dock = (dv) => { const [x, , z] = spot(DOCK, middle(DOCK) + dv), p = V(x, -0.42, z).project(cam), t = V(x, 0.58, z).project(cam); return [percent((p.x + 1) / 2, 1), percent((1 - p.y) / 2, 1), Math.round(((t.y - p.y) / 2 / Math.cos(up)) * 10000) / 100]; };
      const way = Array.from({ length: 13 }, (_, k) => { const pu = mix(23.5, 5.4, k / 12); return place(pu, middle(pu)); });
      return { pictures: [[`hoa-street-${layout}`, picture, 0.82]], data: { size: [width, height], over: list('over'), large: list('large'), small: list('small'), dock: dock(DOCK - middle(DOCK) + 0.02), way } };
    }
    const cam = ([w, h, y], up = 0.36) => lens({ at: [0, y, 0], high: h, aspect: w / h, up, around: 0 });
    const light = (h, y) => ({ ...MORNING, sun: [-0.7, 1.05, 0.85], center: [0, y, 0], reach: h, size: 2048, soft: 0.16 });
    const one = (name, view, unit, fn, o = {}) => { setFine(o.fine || 0.7); return [`hoa-${name}`, thing(model(fn, o.seed).mesh(rich()), { width: px(view[0] * unit), height: px(view[1] * unit), cam: cam(view), frames: quality.frames + 8, light: light(view[1], view[2]), shadow: o.shadow ?? 0.7, fade: 0.1 }), 0.86]; };
    if (what === 'boat') return { pictures: [one('boat', [6.2, 3.5, 1.0], 130, cargoBoat, { shadow: 0 }), one('hull', [6.2, 3.5, 1.0], 130, cargoHull, { shadow: 0 })] };
    if (what === 'people') return { pictures: only(Object.keys(VISITORS)).flatMap((id) => { const [size, fn] = VISITORS[id], k = scaleOf(size); return [0, 1, 2].map((s) => one(`${id}-${s}`, VISITOR_VIEW[size], ['kid', 'dog'].includes(size) ? 170 : 135, (b) => b.at(0, 0, 0, ['goat', 'kid', 'dog'].includes(size) ? 0.35 : 0, k, () => fn(s)(b)))); }) };
    return { pictures: only(Object.keys(STREET_THINGS)).map((id) => { const [kind, fn] = STREET_THINGS[id]; return one(id, VIEW_OF[kind], kind === 'over' ? 122 : 130, fn, { fine: 0.8 }); }) };
  },

  /** The game "Múa lân": the lion, Ông Địa, the drum, the luck, and the envelopes, or some of them ('lan:lion-0,lion-1'). The camera is the camera of the street. */
  /**
   * The pictures of the library. what: names, or nothing for all.
   * data: for each picture its width and height in units of the book, and the place of its foot in the picture (0 to 1).
   */
  async book(what = '') {
    const px = (n) => Math.round(n * quality.scale), ids = what ? what.split(',') : [...Object.keys(BOOK_PICTURES), ...Object.keys(GLASS)], data = {};
    const cut = (id, all, unit, fx, fy) => { const box = boxOf(all), k = unit * quality.scale, n = (v) => Math.round(v * 1000) / 1000; data[id] = [n(box.w / k), n(box.h / k), n((fx - box.x) / box.w), n((fy - box.y) / box.h)]; return [`book-${id}`, cutBox(all, box), 0.84]; };
    // The room behind the book. The book lies on its table, and the shelves are not sharp.
    if (what === 'room') return { pictures: [['book-room', draw({ cam: lens({ at: [0, -1 / Math.cos(BOOK_UP), 0], high: 24, aspect: 26 / 24, up: BOOK_UP, around: 0, fov: 4 }), width: px(1300), height: px(1200), frames: quality.frames * 2, light: { ...MORNING, center: [0, 1, -3], reach: 20, soft: 0.2, skyPower: 1.7 }, show: [mesh(readingRoom)], focus: { at: [0, 0, 1], open: 9 } }), 0.72]] };
    return { pictures: ids.map((id) => {
      if (GLASS[id]) {
        const { R, H } = GLASS[id], unit = 130, w = px((R * 2 + 1.4) * unit), h = px((H + 1.7) * unit), k = unit * quality.scale, fx = w / 2, fy = h - 0.8 * k, pixels = new Uint8ClampedArray(w * h * 4);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = [0, 0, 0, 0]; for (let i = 0; i < 9; i++) { const [r, g, b, a] = glassAt(GLASS[id], (x + (i % 3) / 3 + 1 / 6 - fx) / k, (fy - y - Math.floor(i / 3) / 3 - 1 / 6) / k); q[0] += r * a; q[1] += g * a; q[2] += b * a; q[3] += a; } if (q[3]) for (let c = 0; c < 4; c++) pixels[(y * w + x) * 4 + c] = 255 * (c < 3 ? q[c] / q[3] : q[3] / 9); }
        return cut(id, { width: w, height: h, data: pixels }, unit, fx, fy);
      }
      const [[w, h, y], unit, fn, shadow] = BOOK_PICTURES[id]; setFine(0.7);
      const all = thing(model(fn).mesh(rich()), { width: px(w * unit), height: px(h * unit), cam: lens({ at: [0, y, 0], high: h, aspect: w / h, up: BOOK_UP, around: 0, fov: 4 }), frames: quality.frames + 4, light: { ...MORNING, sun: [-0.7, 1.05, 0.85], center: [0, y, 0], reach: Math.max(w * 0.62, h), size: 2048, soft: 0.16 }, shadow, fade: 0.1 });
      return cut(id, all, unit, (w / 2) * unit * quality.scale, (h / 2 + y * Math.cos(BOOK_UP)) * unit * quality.scale);
    }), data };
  },
  async lan(what = 'things') {
    const px = (n) => Math.round(n * quality.scale), ids = what === 'things' ? Object.keys(LION_THINGS) : what.split(',');
    return { pictures: ids.map((id) => {
      const [[w, h, y], unit, fn, shadow] = LION_THINGS[id]; setFine(id.startsWith('lion') ? 0.62 : 0.75);
      return [`lan-${id}`, thing(model(fn).mesh(rich()), { width: px(w * unit), height: px(h * unit), cam: lens({ at: [0, y, 0], high: h, aspect: w / h, up: 0.36, around: 0 }), frames: quality.frames + 8, light: { ...MORNING, sun: [-0.7, 1.05, 0.85], center: [0, y, 0], reach: h, size: 2048, soft: 0.16 }, shadow, fade: 0.1 }), 0.86];
    }) };
  },

  /**
   * The game "Đêm giao thừa". 'land:tall' and 'land:wide': the evening with nobody at the fire, with the places as data. 'things' and
   * 'people': the parts that move, or some of them ('things:pot,lid').
   */
  async dem(what = 'things', layout = '') {
    const px = (n) => Math.round(n * quality.scale), only = (ids) => (layout ? layout.split(',') : ids), up = 0.12, seen = ([w, h, y]) => lens({ at: [0, y, 0], high: h, aspect: w / h, up, around: 0 });
    if (what === 'land') {
      const shot = TET_SHOTS.evening, [width, height] = sized(layout === 'wide' ? [2200, 1100] : [1300, 1950]), people = villagers(K); people.grandpa = () => {};
      const village = makeVillage({ people, sign: false }); village.night = true;
      Object.assign(village.make, tetGroups(village));
      const [u, v, y, high, , around] = shot[layout], [cx, cy, cz] = village.spot(u, v), cam = lens({ at: [cx, Math.max(0, cy) + y, cz], high, aspect: width / height, up, around, fov: 20 });
      const get = (names) => names.map((n) => { setFine(0.45); const light = n.startsWith('light'), g = village.make[n](), m = g.mesh(light ? shine(1.05) : g.g ? rich() : paint()); m.castShadow = !light; return m; });
      const light = { ...EVENING, center: [cx, 0, cz - 4], reach: shot.reach }, far = cam.position.distanceTo(V(...light.center));
      const picture = draw({ cam, width, height, frames: quality.frames * (window.quality ? 1 : 4), light, night: true, focus: { at: village.spot(...shot.sharp), open: shot.open }, exposure: 1.12, glow: 1.1, glowPoints: 480, fog: ['#27306b', far + 14, far + 95], back: '#27306b', lamps: village.lamps.evening, show: get(shot.show([...LAND, ...GOOD])) });
      // A place: x and y on the ground in percent, and the length of 1 in the model there, in percent of the height.
      const at = ([x, q, z]) => { const p = V(x, q, z).project(cam), t = V(x, q + 1, z).project(cam); return [percent((p.x + 1) / 2, 1), percent((1 - p.y) / 2, 1), Math.round(((t.y - p.y) / 2 / Math.cos(up)) * 10000) / 100]; };
      const P = EVENING_PLACES, [rx, ry, rz] = village.spot(...P.rack), places = Object.fromEntries(['ong', 'ba', 'pot', 'be', 'chi', 'soi', 'de', 'decon', 'logs'].map((id) => [id, at(village.spot(...P[id]))]));
      const hooks = HOOKS.map((x) => at([rx + x * P.rackSize * Math.cos(P.rackTurn), ry + 1.6 * P.rackSize, rz - x * P.rackSize * Math.sin(P.rackTurn)]));
      return { pictures: [[`dem-land-${layout}`, picture, 0.86]], data: { size: [width, height], ...places, hooks } };
    }
    const one = (name, view, fn, { power = 0, side = 0, shadow = 0 } = {}) => {
      setFine(0.75);
      const solid = model(fn).mesh(power ? shine(power) : rich()), o = { cam: seen(view), width: px(view[0] * NIGHT_UNIT), height: px(view[1] * NIGHT_UNIT), frames: quality.frames + 12, exposure: 1.12, night: true, light: { ...EVENING, center: [0, view[2], 0], reach: view[1] * 1.3, size: 2048 } };
      // The fire is beside the figures, and in front of them.
      const lamps = power ? [] : side ? [[[side * 1.5, 0.75, 1.0], '#ffa45a', 3.6, 6], [[side * 0.4, 1.6, 2.4], '#ffc48a', 2.6, 6]] : [[[0, 0.35, 1.4], '#ffa45a', 3.4, 5], [[-0.6, 1.6, 2.2], '#ffc48a', 2.6, 6]];
      return [`dem-${name}`, draw({ ...o, lamps, show: [solid], glow: power ? 0.5 : 0 }), 0.88];
    };
    if (what === 'people') return { pictures: only(Object.keys(FAMILY)).flatMap((id) => { const [size, view, ry, fn, side] = FAMILY[id], k = scaleOf(size); return [0, 1].map((pose) => one(`${id}-${pose}`, view, (b) => b.at(0, 0, 0, ry, k, () => fn(pose)(b)), { side })); }) };
    return { pictures: only(Object.keys(NIGHT_THINGS)).map((id) => { const [view, fn, power] = NIGHT_THINGS[id]; return one(id, view, fn, { power }); }) };
  },

  /** The snow island. 'globe-frame': the magic globe with an empty glass, and the snowflakes in it. 'land': the ground. 'more': the ball, the mittens, and the other small pictures. Or the names of friends, things, and blocks (with commas between them). */
  async snow(names = 'land') {
    const view = ([w, h, y]) => lens({ at: [0, y, 0], high: h, aspect: w / h, ...SNOW_VIEW }), COLD = [84, 74, 140];
    if (names === 'land') {
      const [w, h] = PICTURES.ground, width = Math.round(3200 * quality.scale), height = Math.round((width * h) / w), cam = view(PICTURES.ground);
      const light = { ...SNOW_LIGHT, center: [0, 0, 0], reach: 23, size: 4096 };
      return { pictures: [['snow-ground', foam(draw({ cam, width, height, frames: quality.frames, light, exposure: 0.94, show: [mesh(snowGround, 9)] }), 20 * quality.scale, [240, 214, 244], 0.7), 0.82]] };
    }
    if (names === 'more') {
      const size = Math.round(200 * quality.scale), o = { width: size, height: size, frames: quality.frames, light: SMALL };
      const front = (y, high, up = 0.12) => lens({ at: [0, y, 0], high, aspect: 1, up, around: 0 });
      return { pictures: [
        ['snow-ball', draw({ cam: view([2.06, 2.06, 0]), width: 320, height: 320, frames: quality.frames, light: SNOW_LIGHT, exposure: 0.95, show: [mesh(snowBall)] })],
        ...PLAYER_COLORS.map((c, i) => [`snow-mitten-${i + 1}`, draw({ ...o, cam: front(0.86, 1.72), show: [mesh((b) => b.at(0.12, 0, 0, -0.16, 1, () => mitten(b, i === 0 ? '#d9453a' : c)))] })]),
        ['snow-podium', draw({ ...o, width: size * 2, height: size * 2, cam: lens({ at: [0, 0.32, 0], high: 2.4, aspect: 1, up: LOOK_DOWN, around: 0 }), light: BLUE_LIGHT, show: [mesh(podium)] })],
        ['snow-cap', draw({ ...o, cam: front(0.05, 2.7), show: [mesh((b) => b.at(-0.14, 0, 0, 0, 1, () => snowCap(b)))] })],
        ['snow-lock', draw({ ...o, cam: front(0.58, 1.5), show: [mesh(lock)] })],
        ['snow-cliffs', draw({ ...o, width: Math.round(720 * quality.scale), height: Math.round(1000 * quality.scale), cam: lens({ at: [-0.75, 3.35, 0], high: 7.6, aspect: 0.72, up: 0.24, around: 0.25 }), light: { ...BLUE_LIGHT, reach: 6 }, show: [mesh(iceCliffs)] }), 0.8],
        ['snow-glow-light', glowLight(Math.round(160 * quality.scale)), 0.7],
      ] };
    }
    if (names === 'globe-frame') {
      // The app needs the place of the glass in this picture: GLASS in js/core/globe.js.
      const size = Math.round(900 * quality.scale), cam = lens({ at: [0, 1, 0], high: 2.28, aspect: 1, up: 0.1, around: 0 });
      return { pictures: [['snow-globe-frame', draw({ cam, width: size, height: size, frames: quality.frames, light: { ...SMALL, reach: 2 }, show: [mesh(openGlobe)] }), 0.82], ['snow-flakes', snowFlakes(512), 0.7]] };
    }
    const pictures = [];
    for (const id of names === 'all' ? SNOW_THINGS : names.split(',')) {
      const big = PICTURES[id], cam = view(big || PICTURES.thing), size = Math.round((big ? Math.min(id === 'cabin' ? 900 : 700, big[0] * 146) : 340) * quality.scale), still = THINGS[id]?.kind === 'block' || Boolean(RIM[id]);
      const o = { cam, width: size, height: size, frames: quality.frames + 4, light: big ? { ...SNOW_LIGHT, reach: big[0] } : SNOW_LIGHT, exposure: 0.96 };
      const floor = mesh((b) => b.box(30, 0.1, 30, '#e9eef4', [0, -0.05, 0], { round: 0.001, seg: 1, vary: 0 })), bare = draw({ ...o, show: [floor], frames: 12 });
      for (const turn of isLine(id) || RIM[id]?.turns ? TURNS : ['']) for (const state of still ? [''] : ['a', 'b', 'c']) {
        const solid = mesh((b) => snowThing(b, id, turn, state));
        const cut = withShadow(draw({ ...o, show: [solid] }), draw({ ...o, show: [floor], cast: [solid] }), bare, COLD, 0.55, 0.16);
        pictures.push([['snow', id, turn, state].filter(Boolean).join('-'), cut]);
      }
    }
    return { pictures };
  },
};
/** The soft light of a morning in January. */
const MORNING = { sun: [-0.7, 0.95, 0.75], sunColor: '#ffe6b8', sunPower: 3.2, ground: '#dcd9a0', skyPower: 2.2, fill: 1.0, soft: 0.13 };
/** The place of the tree in the yard and the camera: [u, v, y, the height of the view, up, around]. */
const YARD = { tall: [1.7, 1.5, 1.95, 5.0, 0.1, -0.12], wide: [1.7, 1.5, 1.24, 3.15, 0.1, -0.12] };
/** The river where the carps start: [u, v, y, the height of the view, up, around]. */
const TAO_START = { tall: [28.9, 4.1, 3.7, 11.6, 0.23, -0.1], wide: [28.8, 4.3, 1.9, 7.2, 0.23, -0.1] };
/** The light of the last evening of the year: a blue sky, and a moon at the left. The lanterns and the fire give the warm light. */
const EVENING = { sun: [-0.7, 0.9, 0.35], sunColor: '#8fa2ff', sunPower: 0.95, sky: '#5a68c8', ground: '#3a3f7a', skyPower: 0.78, fill: 0.7, skyTop: '#5f70d8', skyEdge: '#b58ad0' };
/** The light of a winter evening. The sun is low at the left, with a pink light, and the shadows are violet. */
const SNOW_LIGHT = { sun: [-0.3, 1.25, 1.1], sunColor: '#ffc9c4', sunPower: 2.75, sky: '#d3c3ff', ground: '#cfa6e6', skyPower: 1.95, fill: 1.5, center: [0, 0.6, 0], reach: 2.8, soft: 0.16, size: 1024 };
/** The blue light of the place of the presents. */
const BLUE_LIGHT = { ...SNOW_LIGHT, sunColor: '#dff0ff', sky: '#b9d4ff', ground: '#7f95e6' };
/** Snowflakes on a square with no background. Two squares, one over the other, make snow without an end. */
function snowFlakes(size) {
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let i = 3; i < data.length; i += 4) data[i] = 0;
  // Each flake has its own part of the tile, and it does not touch the edge.
  for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
    const at = (q) => 0.5 + 0.34 * Math.sin((row * 6 + col) * q), cx = ((col + at(12.9)) * size) / 6, cy = ((row + at(7.7)) * size) / 6, r = (0.011 + 0.006 * at(4.3)) * size;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const k = Math.min(1, Math.max(0, 1 - Math.hypot(x - cx, y - cy) / r) * 2.2);
      data[(y * size + x) * 4 + 3] = Math.max(data[(y * size + x) * 4 + 3], 255 * k);
    }
  }
  return { width: size, height: size, data };
}
/** Warm light around a lamp: strong in the middle, and nothing at the edge. */
function glowLight(size) {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2), k = Math.max(0, 1 - r) ** 1.8;
    data.set([255, 206 + 30 * k, 120 + 80 * k, 255 * k], (y * size + x) * 4);
  }
  return { width: size, height: size, data };
}
export { webp, smallPng, boxOf, cutBox, sheetOf, model, mesh, K, S, C };
