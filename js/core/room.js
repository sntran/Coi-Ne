// The room of the child (Phòng của con). Each star and each repair gives a thing. The child puts the things
// in the room, moves them, and turns them. The rules are in js/logic/world.js.

import { t } from './i18n.js';
import { sfx } from './sound.js';
import { speak } from './speech.js';
import { el, burst, onTap } from './ui.js';
import { mascot } from './mascot.js';
import { draggable } from './drag.js';
import { svgText } from './images.js';
import { getWorld, saveWorld, giftCount, getGallery } from './state.js';
import { worldData, worldFile, part, worldScreen } from './scene.js';
import { calendarButton } from './calendar.js';
import { WALL_THINGS, thingFile, placeThing, turnThing, takeThing, thingsInBox, backToFront, keepInside } from '../logic/world.js';
import { findPicture } from '../logic/coloring.js';
import { makeOutline, fillOf } from '../games/outline.js';
import { loadCatalog } from '../games/coloring.js';

/** Where a thing goes when the child taps it in the box: the middle of the floor, or the middle of the wall. */
const FREE_SPOT = { floor: [53, 66], wall: [57, 28] };

/** The newest picture of the gallery, for the frame on the wall. */
async function galleryPicture() {
  const item = getGallery()[0];
  if (!item) return null;
  const host = el('div', { class: 'w-paper', attrs: { 'aria-hidden': 'true' } });
  try {
    const { svg, areas } = makeOutline(await svgText(findPicture(await loadCatalog(), item.picture).file), host);
    areas.forEach((a, i) => { if (item.fills[i]) a.setAttribute('fill', fillOf(svg, item.fills[i])); });
    return host;
  } catch {
    return null;
  }
}

export function renderRoom(container) {
  const data = worldData(), areas = data.room;
  const screen = worldScreen(container, { name: 'room', label: 'room.name', back: '#/place/home' });
  // Around the room is the village. This picture is larger than the room and covers the screen (see css/world.css).
  const outside = el('picture', { class: 'w-room-out' }, [
    el('source', { attrs: { media: '(orientation: landscape)', srcset: worldFile('room-out-wide') } }),
    el('img', { attrs: { src: worldFile('room-out-tall'), alt: '', draggable: 'false' } }),
  ]);
  // The calendar of the house hangs on a post. Nobody tells the child what it can do (js/core/calendar.js).
  const room = el('div', { class: 'w-room' }, [outside, part('room'), calendarButton('cal-post')]);
  const box = el('div', { class: 'w-box', attrs: { 'aria-label': t('room.box') } });
  const soi = mascot('happy', 'w-room-soi');
  onTap(soi, () => { soi.classList.remove('bounce'); void soi.offsetWidth; soi.classList.add('bounce'); speak('room.say'); });
  screen.root.append(el('div', { class: 'w-room-row' }, [room]), el('div', { class: 'w-shelf' }, [soi, box]));
  let paper = null;

  const pointIn = (x, y) => { const r = room.getBoundingClientRect(); return [((x - r.left) / r.width) * 100, ((y - r.top) / r.height) * 100]; };
  const isOver = (node, x, y) => { const r = node.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };

  /** The picture of a thing at its point in the room. */
  const fit = (node, { id, x, y, turn }) => {
    const [w, h, ax, ay] = data.things[`${id}-${turn}`];
    Object.assign(node.style, { left: `${x - ax * w}%`, top: `${y - ay * h}%`, width: `${w}%`, height: `${h}%` });
    const img = node.querySelector('img');
    if (img.dataset.turn !== turn) { img.dataset.turn = turn; img.src = thingFile(id, turn); }
    if (id === 'frame' && paper) hang(node, turn);
  };
  /** Put the picture of the child on the paper of the frame. Three corners of the paper give the change of the shape. */
  const hang = (node, turn) => {
    if (paper.parentNode !== node) node.append(paper);
    const [a, b, c] = data.things[`paper-${turn}`], r = { width: node.offsetWidth, height: node.offsetHeight };
    const W = 100, H = 77.5, px = ([u, v]) => [u * r.width, v * r.height];
    const [p, q, s] = [a, b, c].map(px);
    paper.style.transform = `matrix(${(q[0] - p[0]) / W}, ${(q[1] - p[1]) / W}, ${(s[0] - p[0]) / H}, ${(s[1] - p[1]) / H}, ${p[0]}, ${p[1]})`;
  };

  const nodes = new Map();
  const draw = () => {
    const list = backToFront(keepInside(getWorld().room, areas));
    for (const [id, node] of nodes) if (!list.some((n) => n.id === id)) { node.remove(); nodes.delete(id); }
    list.forEach((thing, i) => {
      if (!nodes.has(thing.id)) { const node = roomThing(thing.id); nodes.set(thing.id, node); room.append(node); }
      const node = nodes.get(thing.id);
      node.style.setProperty('--z', String(i + 1));
      fit(node, thing);
    });
    const things = thingsInBox(getWorld(), giftCount());
    box.replaceChildren(...things.map(boxThing));
    box.classList.toggle('is-empty', !things.length);
  };
  const save = (world) => { saveWorld(world); draw(); };

  function roomThing(id) {
    const node = el('div', { class: `w-thing w-thing-${id}`, attrs: { role: 'button', tabindex: '0', 'aria-label': t(`room.thing.${id}`) } }, [
      el('img', { attrs: { alt: '', draggable: 'false' } }),
      // The parts that take the touch (see css/world.css). The D-pad of a controller goes to the part on the picture.
      el('span', { class: 'w-thing-near' }),
      el('span', { class: 'w-thing-touch', dataset: { pad: '' } }),
    ]);
    const tap = () => {
      sfx.flip();
      save(turnThing(getWorld(), id));
      node.classList.remove('is-new');
      void node.offsetWidth;
      node.classList.add('is-new');
      speak(`room.thing.${id}`);
    };
    let from = null;
    node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
    draggable(node, {
      onTap: tap,
      onStart: (x, y) => { sfx.pebble(); const now = keepInside(getWorld().room, areas).find((n) => n.id === id), p = pointIn(x, y); from = [now.x - p[0], now.y - p[1]]; },
      onMove: (x, y) => {
        const p = pointIn(x, y), moved = placeThing(getWorld(), areas, id, p[0] + from[0], p[1] + from[1]).room.at(-1);
        fit(node, moved);
        node.classList.toggle('is-out', isOver(box, x, y));
      },
      onEnd: (x, y, e, cancelled) => {
        node.classList.remove('is-out');
        if (cancelled) return draw();
        sfx.snap();
        if (isOver(box, x, y)) return save(takeThing(getWorld(), id));
        const p = pointIn(x, y);
        return save(placeThing(getWorld(), areas, id, p[0] + from[0], p[1] + from[1]));
      },
    });
    return node;
  }

  function boxThing(id) {
    const node = el('button', { class: 'w-box-thing', dataset: { thing: id }, attrs: { type: 'button', 'aria-label': t(`room.thing.${id}`) } }, [
      el('img', { attrs: { src: thingFile(id), alt: '', draggable: 'false' } }),
    ]);
    const add = ([x, y]) => {
      sfx.snap();
      save(placeThing(getWorld(), areas, id, x, y));
      const placed = nodes.get(id);
      placed.classList.add('is-new');
      burst(placed);
      speak(`room.thing.${id}`);
    };
    const tap = () => add(FREE_SPOT[WALL_THINGS.includes(id) ? 'wall' : 'floor']);
    // The box can scroll, and it hides what is outside. So a copy of the thing goes with the finger.
    let ghost = null;
    node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
    draggable(node, {
      onTap: tap,
      onStart: () => {
        sfx.pebble();
        ghost = el('img', { class: 'w-ghost', attrs: { src: thingFile(id), alt: '' } });
        screen.root.append(ghost);
      },
      onMove: (x, y) => { ghost.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; },
      onEnd: (x, y, e, cancelled) => {
        ghost.remove();
        if (!cancelled && isOver(room, x, y)) add(pointIn(x, y));
      },
    });
    return node;
  }

  draw();
  galleryPicture().then((node) => { paper = node; if (paper) draw(); });
  const again = () => draw();
  addEventListener('resize', again);
  screen.say(thingsInBox(getWorld(), giftCount()).length ? 'room.say' : ['room.say', 'room.more']);
  return () => removeEventListener('resize', again);
}
