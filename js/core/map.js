// The map of the village: the home screen of the app. The child taps a place, and the child and Sỏi walk there.

import { t } from './i18n.js';
import { speak, speakAll, stopSpeech } from './speech.js';
import { sfx } from './sound.js';
import { el, onTap, wait, iconButton } from './ui.js';
import { gamePicture } from './game-icons.js';
import { settingsButton } from './settings.js';
import { getWorld, saveWorld, getSettings, gameStars, treeWaits, taoWaits, boatWaits, nightWaits, lionWaits, sleepingGames } from './state.js';
import { presentWaits } from './globe.js';
import { calendarButton } from './calendar.js';
import { today, travels } from './clock.js';
import { worldData, layoutNow, onLayout, part, sceneBox, worldScreen, worldFile, loadEarly, pointStyle } from './scene.js';
import { PLACES, FAR, REPAIRS, isOpen, isRepaired, repairNow, needs, route, stopOf } from '../logic/world.js';
import { callOrder } from '../logic/season.js';

/** Does the game of a season wait for the child? */
const WAITS = { lan: lionWaits, giaothua: nightWaits, tao: taoWaits, tet: treeWaits, hoa: boatWaits, snow: presentWaits };

/** The picture in the bubble of a repair. */
const SIGN = { roof: 'roof-triangle', garden: 'plant-carrot', bridge: 'plank-1' };
// The figures are larger than in the real world, so that the child sees them.
const FIGURE = 1.75;
const FIGURE_HIGH = 2.35;
const SPEED = 21; // percent of the height of the map in one second
const LONGEST = 2.6; // seconds
const GAP = 5.4; // Sỏi walks behind the child
/** The snowflakes that come out of the house: how far to the side, how high, and how large. */
const SNOW = [[-1, 0.7, 1], [0.8, 1, 0.8], [-0.4, 1.2, 0.7], [1.2, 0.3, 1.1], [0.3, 1.1, 1], [-1.3, 0.2, 0.8], [1.1, 0.8, 0.7], [-0.7, 1.1, 1.1], [1, 0.6, 0.9], [-1.1, 0.5, 0.8]];

let greeted = false;
let bridgeIsNew = false;
/** The next map shows how the clouds go away. */
export const openTheFar = () => { bridgeIsNew = true; };

/** The child and Sỏi on the map. The points are in percent of the map. */
function walkers(scene, map, at) {
  const ratio = map.size[0] / map.size[1];
  const flat = ([x, y]) => [x * ratio, y];
  const figure = (name) => {
    const node = el('div', { class: 'w-figure', attrs: { 'aria-hidden': 'true' } });
    node.style.height = `${map.stops[at][2] * FIGURE_HIGH * FIGURE}%`;
    scene.append(node);
    let look = '';
    return ([x, y], dir, frame) => {
      const side = dir[1] < -Math.abs(dir[0]) * 0.35 ? 'back' : 'front';
      if (look !== side) { look = side; node.style.backgroundImage = `url(${worldFile(`${name}-${side}`)})`; }
      node.style.left = `${x / ratio}%`;
      node.style.top = `${y}%`;
      node.style.zIndex = String(Math.round(y * 10));
      node.style.backgroundPosition = `${frame * 50}% 0`;
      node.style.setProperty('--side', dir[0] < 0 ? -1 : 1);
    };
  };
  const kid = figure('kid'), soi = figure('soi');
  loadEarly('kid-front', 'kid-back', 'soi-front', 'soi-back');
  let place = at, raf = 0;
  const start = flat(map.stops[at]);
  let soiAt = [start[0] + GAP * 0.85, start[1] + 0.8];
  kid(start, [1, 1], 0);
  soi(soiAt, [-1, 1], 0);

  /** The point at a distance on a line of points, and the direction there. */
  const on = (line, far) => {
    let left = Math.max(0, far);
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]], d = [b[0] - a[0], b[1] - a[1]], long = Math.hypot(...d);
      if (left <= long || i + 2 === line.length) { const k = long ? Math.min(1, left / long) : 1; return { p: [a[0] + d[0] * k, a[1] + d[1] * k], d }; }
      left -= long;
    }
    return { p: line[0], d: [1, 1] };
  };
  const long = (line) => line.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);

  return {
    get place() { return place; },
    stop() { cancelAnimationFrame(raf); },
    /** Walk to a stop. The promise ends when the child is there. */
    go(to) {
      cancelAnimationFrame(raf);
      const line = route(map.stops, map.ways, place, to).map((id) => flat(map.stops[id]));
      const behind = [soiAt, ...line];
      const all = long(line), last = Math.max(0, long(behind) - GAP);
      place = to;
      if (all < 0.5) return Promise.resolve();
      const time = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.01 : Math.min(LONGEST, Math.max(0.5, all / SPEED));
      return new Promise((done) => {
        let begin = 0;
        const step = (now) => {
          begin ||= now;
          const k = Math.min(1, (now - begin) / 1000 / time), frame = k === 1 ? 0 : 1 + (Math.floor((now - begin) / 170) % 2);
          const a = on(line, k * all), b = on(behind, k * last);
          soiAt = b.p;
          kid(a.p, a.d, frame);
          soi(b.p, b.d, frame);
          if (k < 1) raf = requestAnimationFrame(step);
          else done();
        };
        raf = requestAnimationFrame(step);
      });
    },
  };
}

export function renderMap(container) {
  const layout = layoutNow(), map = worldData().map[layout];
  const world = getWorld(), all = getSettings().allOpen;
  const farIsOpen = isOpen(world, FAR[0], all);
  const screen = worldScreen(container, { name: 'map', label: 'home.village' });
  const showClouds = !farIsOpen || bridgeIsNew;
  const clouds = showClouds ? part(`map-${layout}-clouds`, map.patches.clouds, 'w-clouds') : null;
  const broken = Object.keys(REPAIRS).filter((id) => !all && !isRepaired(world, id)).map((id) => part(`map-${layout}-${id}`, map.patches[id]));
  const { scene, ready } = sceneBox(map.size, [part(`map-${layout}`), ...broken, clouds]);
  screen.root.prepend(scene);
  const team = walkers(scene, map, map.stops[world.at] && (farIsOpen || !FAR.some((p) => stopOf(p) === world.at)) ? world.at : 'start');

  let going = '';
  const go = async (place, hash, nameKey) => {
    // A second tap on the same place goes there now.
    if (going === place) { location.hash = hash; return; }
    going = place;
    const mine = () => going === place && screen.root.isConnected;
    sfx.tap();
    stopSpeech();
    if (PLACES.includes(place)) loadEarly(`${place}-${layout}`, ...(repairNow(world, place, all) ? [`${place}-${layout}-first`] : []));
    const name = Promise.race([speak(nameKey), wait(2500)]);
    await team.go(stopOf(place));
    if (!mine()) return;
    await name;
    if (!mine()) return;
    saveWorld({ ...getWorld(), at: stopOf(place) });
    location.hash = hash;
  };

  const asks = needs(world, gameStars, { all, day: Math.floor(Date.now() / 864e5), call: callOrder(today()).filter((g) => WAITS[g]()), asleep: sleepingGames() });
  // On a small screen the places are near to each other. A tap goes to the nearest one, and a tap on a bubble goes to
  // the place of the bubble.
  const spots = [];
  const nearest = (e, own) => {
    if (!e.clientX || !own.at || e.target.closest?.('.w-need')) return own;
    const r = scene.getBoundingClientRect();
    const far = ({ at: [x, y] }) => Math.hypot(r.left + (x * r.width) / 100 - e.clientX, r.top + (y * r.height) / 100 - e.clientY);
    return spots.reduce((a, b) => (far(b) < far(a) ? b : a), own);
  };
  const spot = (id, at, label, fn, className = '') => {
    const b = el('button', { class: `w-spot ${className}`, dataset: { place: id }, attrs: { type: 'button', 'aria-label': label } });
    Object.assign(b.style, pointStyle(...at));
    const own = { at: className === 'is-cloud' ? null : at, fn };
    if (own.at) spots.push(own);
    onTap(b, (e) => nearest(e, own).fn());
    scene.append(b);
    return b;
  };
  for (const id of PLACES.filter((p) => isOpen(world, p, all))) {
    const b = spot(id, map.places[id], t(`place.${id}.name`), () => go(id, `#/place/${id}`, `place.${id}.name`));
    const need = asks.find((n) => n.place === id);
    if (!need) continue;
    b.classList.add('has-need');
    const sign = el('img', { attrs: { src: need.repair ? worldFile(`${SIGN[need.repair]}-tall`) : gamePicture(need.game), alt: '' } });
    // A present waits on the snow island, or the mai tree waits: snow or petals come out of the house.
    const snow = need.calls && el('span', { class: 'w-snow', attrs: { 'aria-hidden': 'true' } }, SNOW.map(([x, y, s], i) => el('i', { style: { '--x': `${x}`, '--y': `${y}`, '--s': `${s}`, '--n': `${i}` } })));
    b.append(el('span', { class: `w-need${need.repair ? ' is-repair' : ''}${need.calls ? ` is-call is-${need.game}` : ''}` }, [snow, sign]));
  }
  // On a wide screen the signpost is too near to the garden. There the button in the bar opens the list.
  if (layout === 'tall') spot('sign', map.places.sign, t('world.list'), () => go('sign', '#/list', 'world.list'), 'is-small');
  if (!farIsOpen) {
    const [x, y, w, h] = map.patches.clouds;
    spot('far', [x + w / 2, y + h / 2], t('world.far'), () => { sfx.flip(); speak('world.far'); }, 'is-cloud');
  }

  const book = iconButton('stickers', 'game.stickers.name', async () => {
    sfx.tap();
    await Promise.race([speak('game.stickers.name'), wait(2500)]);
    location.hash = '#/play/stickers';
  }, 'sticker-btn');
  const list = iconButton('list', 'world.list', async () => {
    sfx.tap();
    await Promise.race([speak('world.list'), wait(2500)]);
    location.hash = '#/list';
  }, 'list-btn');
  screen.tools.append(book, list, settingsButton());
  // The child is at a different day of the calendar: the calendar shows it here, and a tap goes back to its pages.
  if (travels()) screen.root.append(calendarButton('cal-trip'));

  const call = asks.find((n) => n.calls)?.game, hello = asks.some((n) => n.repair) ? 'world.first' : call ? `world.${call}` : 'world.hello';
  if (bridgeIsNew && farIsOpen) {
    bridgeIsNew = false;
    ready.then(() => wait(500)).then(() => {
      clouds.classList.add('is-going');
      sfx.up();
      if (screen.root.isConnected) screen.say('world.open');
    });
    wait(5000).then(() => clouds.remove());
  } else if (!greeted) screen.say(['soi.look', hello]);
  else screen.say([hello]);
  greeted = true;

  const stopLayout = onLayout(() => renderAgain());
  let inner = null;
  const renderAgain = () => { team.stop(); stopLayout(); inner = renderMap(container); };
  return () => { team.stop(); stopLayout(); inner?.(); };
}
