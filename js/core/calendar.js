// The calendar of the house (lịch bloc): one page for each day. It hangs on a post in the room, and nobody tells the child what it can do.
// When a page turns, the time goes: the mai tree beside it loses its leaves, its buds grow, and it blooms at Tết. The games of the
// season are awake on their days, and the child can play them there. The page that shows is the day of the village (js/core/clock.js).
//
// A finger turns the page: to the left or up for the next day, to the right or down for the day before. A tap on the right side turns
// one page, and a tap on the left side turns it back. The two pictures beside the calendar run to the next special day.

import { t } from './i18n.js';
import { stopSpeech } from './speech.js';
import { sfx, instruments, SCALE } from './sound.js';
import { el, onTap, iconButton } from './ui.js';
import { gamePicture } from './game-icons.js';
import { openGame } from './home.js';
import { getTet } from './state.js';
import { snowGlobe } from './globe.js';
import { tetView } from './tet-view.js';
import { worldData, worldScreen, worldFile, layoutNow, onLayout, bubble } from './scene.js';
import { realDay, today, travelTo } from './clock.js';
import { treeOf } from '../logic/tet.js';
import { addDays, inSeason, nextSpecial, onPages, runTo, specialOn, weekday } from '../logic/season.js';
import { lunarOf, animalOf } from '../logic/lunar.js';

/** The season games that show as a picture on their days. The newest game is the last one here, and its picture is the highest one. */
const IN_BUBBLES = ['hoa', 'tao', 'giaothua', 'lan'];
/** The number of pictures that have room beside the tree. */
const BUBBLES = 2;
/** The picture of a special day. */
const PICTURE = { snow: gamePicture('snow'), mai: worldFile('tet-leaf-1'), hoa: gamePicture('hoa'), tao: gamePicture('tao'), giaothua: gamePicture('giaothua'), lan: gamePicture('lan'), tet: worldFile('tet-flower'), trungthu: gamePicture('festival') };
/** A page turns when the finger goes this far (pixels). */
const TURN = 42;
/** Sỏi says the day when no page turns for this time. */
const QUIET_MS = 650;
const OFF_MS = 620;
/** The tree moves for this time after a page. Then the app does not draw it again. */
const LIVE_MS = 3500;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const parts = (day) => day.split('-').map(Number);
let greeted = false;

// ---- A page ----

/** The words for a day: "Thứ Sáu", "ngày 22", "tháng Một". */
export function dayText(day) {
  const [, m, d] = parts(day);
  return [`cal.week.${weekday(day)}`, { key: 'cal.day', params: { n: d } }, `cal.month.${m}`];
}

function page(day) {
  const fit = (text) => el('span', { text, style: { '--n': String(text.length) } });
  const [y, m, d] = parts(day), l = lunarOf(day), special = specialOn(day), sunday = weekday(day) === 0;
  const lunarDay = l.day === 15 ? t('calPage.full') : t(l.day <= 10 ? 'calPage.first' : 'calPage.other', { n: l.day });
  return el('div', { class: `cal-page${sunday ? ' is-sunday' : ''}${special ? ` is-special is-${special.id}` : ''}`, dataset: { day }, attrs: { 'aria-hidden': 'true' } }, [
    el('div', { class: 'cal-head' }, [el('span', { text: t(`cal.month.${m}`) }), el('span', { text: String(y) })]),
    el('div', { class: 'cal-day', text: String(d) }),
    el('div', { class: 'cal-week', text: t(`cal.week.${weekday(day)}`) }),
    el('div', { class: 'cal-moon' }, [fit(t('calPage.lunar', { d: lunarDay, m: t(`calPage.month.${l.month}`) })), el('small', { text: yearName(l.year) })]),
    special && el('img', { class: 'cal-picture', attrs: { src: PICTURE[special.id], alt: '' } }),
  ]);
}
/** The name of a lunar year: "Năm Đinh Mùi", or "Year of the goat". */
const yearName = (year) => t('calPage.year', { stem: t(`calPage.stem.${(year + 6) % 10}`), animal: t(`calPage.animal.${animalOf(year)}`) });

/** The small calendar on the post in the room. On the map, it shows that the child is at a different day. */
export function calendarButton(className = '') {
  const day = today(), [, m, d] = parts(day);
  const b = el('button', { class: `cal-small ${className}`, attrs: { type: 'button', 'aria-label': t('cal.name') } }, [
    el('img', { attrs: { src: worldFile('tet-wall'), alt: '', draggable: 'false' } }),
    el('span', { class: `cal-small-page${weekday(day) === 0 ? ' is-sunday' : ''}`, attrs: { 'aria-hidden': 'true' } }, [el('small', { text: String(m) }), el('b', { text: String(d) })]),
  ]);
  const [x, y, w, h] = worldData().tet.wall.page;
  Object.assign(b.lastChild.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
  onTap(b, () => { sfx.flip(); location.hash = '#/calendar'; });
  return b;
}

// ---- The screen ----

export function renderCalendar(container) {
  const real = realDay();
  let day = onPages(today(), real), alive = true, running = null, quiet = 0, raf = 0, liveTo = 0, lastFrame = 0, spoken = false;
  const screen = worldScreen(container, { name: 'calendar', label: 'cal.name', back: '#/room' });

  // The yard with the tree and the globe.
  const yard = el('img', { class: 'cal-yard', attrs: { alt: '', draggable: 'false' } });
  const canvas = el('canvas', { attrs: { 'aria-hidden': 'true' } });
  const tree = el('button', { class: 'cal-tree', attrs: { type: 'button', 'aria-label': t('game.tet.name') } }, [canvas]);
  const globe = el('button', { class: 'cal-globe', attrs: { type: 'button', 'aria-label': t('game.snow.name') } }, [snowGlobe()]);
  const games = el('div', { class: 'cal-games' });
  onTap(tree, () => { if (inSeason('tet', day)) play('tet', tree); else rustle(); });
  onTap(globe, () => play('snow', globe));

  // The calendar.
  const data = worldData().tet.wall, pages = el('div', { class: 'cal-pages' });
  // The two sides of the page, for a controller and a keyboard. A finger on them is a finger on the page.
  const sides = [[-1, 'cal.back', 'is-left'], [1, 'cal.turn', 'is-right']].map(([way, label, name]) => {
    const side = el('span', { class: `cal-side ${name}`, dataset: { pad: '' }, attrs: { role: 'button', tabindex: '0', 'aria-label': t(label) } });
    side.addEventListener('keydown', (e) => {
      const go = { Enter: way, ' ': way, ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!go) return;
      e.preventDefault();
      turn(go);
    });
    return side;
  });
  const [px, py, pw, ph] = data.page;
  Object.assign(pages.style, { left: `${px}%`, top: `${py}%`, width: `${pw}%`, height: `${ph}%` });
  const block = el('div', { class: 'cal-block', style: { '--ratio': String(data.size[0] / data.size[1]) } }, [el('img', { attrs: { src: worldFile('tet-wall'), alt: '', draggable: 'false' } }), pages]);
  const before = bubble(el('img', { attrs: { alt: '' } }), '', () => runToSpecial(-1), 'cal-jump is-before');
  const after = bubble(el('img', { attrs: { alt: '' } }), '', () => runToSpecial(1), 'cal-jump is-after');
  for (const b of [before, after]) b.append(el('span', { class: 'cal-when', attrs: { 'aria-hidden': 'true' } }), el('span', { class: 'cal-arrow', attrs: { 'aria-hidden': 'true' } }));
  const home = iconButton('today', 'cal.today', () => { if (day !== real) run(real); }, 'cal-today');
  screen.tools.append(home);
  screen.root.prepend(yard, tree, globe, games, el('div', { class: 'cal-stand' }, [before, block, after]));

  const view = tetView(canvas, { small: true });
  let sheet = page(day), under = null;
  pages.append(sheet, ...sides);

  // ---- The tree ----

  /** The tree of this day. On the real day it is the tree of the child. */
  const treeNow = () => treeOf(getTet(), day, day !== real);
  function frame(now) {
    raf = 0;
    if (!alive) return;
    view.frame({ now, dt: Math.min(0.05, (now - lastFrame) / 1000 || 0.016), state: treeNow(), jar: false });
    lastFrame = now;
    if (now < liveTo) raf = requestAnimationFrame(frame);
  }
  function live(ms = LIVE_MS) {
    liveTo = Math.max(liveTo, performance.now() + ms);
    if (!raf && alive) { lastFrame = performance.now(); raf = requestAnimationFrame(frame); }
  }
  function rustle() {
    sfx.tap();
    view.shake(0.7);
    live(2200);
    [3, 5, 4].forEach((n, i) => setTimeout(() => { if (alive) instruments.key('musicbox', SCALE[n]); }, i * 140));
  }
  function measure() {
    const layout = layoutNow(), size = Math.round(tree.clientWidth * Math.min(2, devicePixelRatio || 1));
    const file = worldFile(`tet-yard-${layout}`);
    if (!yard.src.endsWith(file)) yard.src = file;
    if (size && view.size(size, size)) live(400);
  }

  // ---- The pages ----

  function setDay(next, way, ms) {
    const old = sheet;
    day = next;
    under?.remove();
    under = null;
    sheet = page(day);
    if (way > 0) {
      // The old page goes off the block, and the new page was under it.
      pages.prepend(sheet);
      old.style.setProperty('--ms', `${ms}ms`);
      old.classList.add('is-off');
      setTimeout(() => old.remove(), ms);
    } else {
      // An old page comes back to the block.
      sheet.style.setProperty('--ms', `${ms}ms`);
      sheet.classList.add('is-back');
      sides[0].before(sheet);
      setTimeout(() => old.remove(), ms);
    }
    live();
  }
  /** One page. */
  function turn(way) {
    if (running) return;
    const next = onPages(addDays(day, way), real);
    if (next === day) { drop(); return; }
    sfx.flip();
    setDay(next, way, calm() ? 1 : OFF_MS);
    arrive();
  }
  /** Many pages, one after the other. */
  async function run(to) {
    if (running || to === day) return;
    const mine = {}, way = to > day ? 1 : -1, list = calm() ? [{ day: to, ms: 1 }] : runTo(day, to);
    running = mine;
    clearTimeout(quiet);
    stopSpeech();
    block.classList.add('is-running');
    for (let n = 0; n < list.length; n++) {
      if (!alive || running !== mine) return;
      setDay(list[n].day, way, Math.max(260, Math.min(OFF_MS, list[n].ms * 3)));
      if (n % 2 === 0) { sfx.flip(); instruments.key('musicbox', SCALE[way > 0 ? Math.floor((n / list.length) * 9) : 9 - Math.floor((n / list.length) * 9)], 0.4); }
      await new Promise((r) => setTimeout(r, list[n].ms));
    }
    if (!alive) return;
    running = null;
    block.classList.remove('is-running');
    arrive();
  }
  function runToSpecial(way) {
    const special = nextSpecial(day, way);
    if (special && onPages(special.day, real) === special.day) run(special.day);
  }

  /** The time stands at this day now. */
  function arrive() {
    travelTo(day);
    const special = specialOn(day);
    draw();
    clearTimeout(quiet);
    quiet = setTimeout(() => {
      if (!alive) return;
      if (special) { sfx.star(); if (special.id === 'tet') bloom(); }
      spoken = true;
      screen.say([...dayText(day), ...(special ? [{ pause: 150 }, `cal.special.${special.id}`] : day === real ? ['cal.isToday'] : [])]);
    }, special ? 250 : QUIET_MS);
  }
  function bloom() {
    view.shake(1);
    for (let n = 0; n < 5; n++) setTimeout(() => { if (alive) { const c = view.crown(); view.petals(c.x, c.y, 8, 1); live(); } }, n * 450);
  }
  function draw() {
    const special = specialOn(day), snow = inSeason('snow', day), tet = inSeason('tet', day);
    screen.root.dataset.day = day;
    home.classList.toggle('is-hidden', day === real);
    globe.classList.toggle('is-hidden', !snow);
    globe.classList.toggle('is-day', special?.id === 'snow');
    tree.classList.toggle('is-open', tet);
    tree.classList.toggle('is-day', special?.game === 'tet');
    for (const [b, way] of [[before, -1], [after, 1]]) {
      const next = nextSpecial(day, way), on = Boolean(next) && onPages(next.day, real) === next.day;
      b.classList.toggle('is-hidden', !on);
      if (!on) continue;
      const [, m, d] = parts(next.day);
      b.setAttribute('aria-label', t(`cal.go.${next.id}`));
      b.querySelector('img').src = PICTURE[next.id];
      b.querySelector('.cal-when').textContent = `${d}/${m}`;
    }
    // The tree and the globe are in the yard. The other games of the season have no place there, so their pictures come on their days.
    const shown = [...IN_BUBBLES.filter((g) => inSeason(g, day)).map((g) => ({ id: g, game: g })), ...(special?.game.includes('/') ? [special] : [])].slice(-BUBBLES), key = shown.map((s) => s.id).join();
    if (games.dataset.game !== key) {
      games.dataset.game = key;
      games.replaceChildren(...shown.map(({ id, game }) => bubble(el('img', { attrs: { src: PICTURE[id], alt: '' } }), t(id === game ? `game.${game}.name` : `cal.go.${id}`), (b) => play(game, b), 'w-game')));
    }
  }
  function play(game, button) {
    if (running) return;
    clearTimeout(quiet);
    travelTo(day);
    if (game.includes('/')) { sfx.tap(); location.hash = `#/play/${game}`; } else openGame(game, button);
  }

  // ---- The finger on the page ----

  let hold = null;
  const drop = () => { sheet.style.transform = ''; sheet.classList.remove('is-held'); under?.remove(); under = null; };
  pages.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || running) return;
    pages.setPointerCapture?.(e.pointerId);
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  pages.addEventListener('pointermove', (e) => {
    if (!hold || hold.id !== e.pointerId) return;
    const dx = e.clientX - hold.x, dy = e.clientY - hold.y;
    if (Math.hypot(dx, dy) < 8 && !under) return;
    if (!under) { under = page(onPages(addDays(day, 1), real)); pages.prepend(under); }
    const way = dx + dy < 0 ? 1 : 0.25;
    sheet.classList.add('is-held');
    sheet.style.transform = `translate(${dx * way}px, ${dy * way}px) rotate(${(dx * way) / 14}deg)`;
  });
  const lift = (e) => {
    if (!hold || hold.id !== e.pointerId) return;
    const dx = e.clientX - hold.x, dy = e.clientY - hold.y, far = Math.hypot(dx, dy), r = pages.getBoundingClientRect();
    hold = null;
    if (e.type === 'pointercancel') { drop(); return; }
    if (far < 12) { drop(); turn(e.clientX < r.left + r.width * 0.3 ? -1 : 1); return; }
    if (far < TURN) { drop(); return; }
    const main = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (main > 0) drop();
    turn(main < 0 ? 1 : -1);
  };
  pages.addEventListener('pointerup', lift);
  pages.addEventListener('pointercancel', lift);

  // ---- Start ----

  measure();
  draw();
  view.load().then(() => live(600));
  live(600);
  const onSize = () => measure();
  addEventListener('resize', onSize);
  const stopLayout = onLayout(measure);
  quiet = setTimeout(() => { if (alive && !spoken) screen.say(greeted ? [...dayText(day), 'cal.how'] : ['cal.hello', 'cal.how']); greeted = true; }, 350);

  return () => {
    alive = false;
    clearTimeout(quiet);
    cancelAnimationFrame(raf);
    removeEventListener('resize', onSize);
    stopLayout();
    if (running) travelTo(day);
  };
}
