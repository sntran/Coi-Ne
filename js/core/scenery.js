// The landscapes behind the screens: a sky, a sun or a moon, clouds, hills, and trees at the sides.
// Each group of games has a landscape of its own. All of them are in cut paper and crayon.

import { LEARNING_GAMES, MOVE_GAMES, FOLK_GAMES, THINKING_GAMES, EXPLORE_GAMES } from './game-icons.js';
import { cut, disc, strip, crayon } from './paper.js';
import {
  put, sun, palm, roundTree, bush, flower, grass, bambooTree, hut, lotus, cloudPaper, ballPaper, lantern,
} from './paper-art.js';

const svg = (box, body, className, more = '') => `<svg viewBox="${box}" class="${className}" aria-hidden="true" focusable="false"${more}>${body}</svg>`;

// The ground is a picture of 1200 x 300, and a narrow screen shows its middle.
const BIG = { step: 11, rough: 1.8, high: -0.9 };
const ticks = (list, color) => crayon(list.map(([x, y]) => `M${x} ${y} l-4 -11 M${x + 6} ${y} l1 -15 M${x + 12} ${y} l6 -10`).join(' '), color, 3.4);
/** The ground of the move games: two hills with grass. */
const field = (back, front) => land(`${cut('M-20 130 C160 66 330 90 480 140 C640 80 860 70 1000 122 C1090 92 1160 96 1220 116 V330 H-20 Z', back, BIG)}${ticks([[380, 132], [560, 150], [760, 116], [900, 128], [200, 118]], front)}
    ${cut('M-20 206 C200 160 420 206 640 190 C860 172 1040 196 1220 208 V330 H-20 Z', front, BIG)}${ticks([[340, 238], [520, 258], [700, 226], [850, 254], [180, 250], [1010, 246]], back)}`);
const land = (body) => svg('0 0 1200 300', body, 'sc-hills', ' preserveAspectRatio="xMidYMax slice"');
const GROUND = {
  home: land(`${cut('M-20 118 C130 30 300 50 430 128 C560 60 760 30 900 104 C1010 50 1120 60 1220 104 V330 H-20 Z', 'leaf', BIG)}${ticks([[300, 118], [470, 160], [700, 90], [810, 112], [1010, 118], [180, 96]], 'green')}
    ${cut('M-20 190 C180 128 380 196 600 178 C820 156 1000 176 1220 198 V330 H-20 Z', 'green', BIG)}${ticks([[330, 214], [540, 236], [690, 208], [860, 232], [160, 232], [1040, 226], [610, 276], [420, 280]], 'leaf')}`),
  move: field('leaf', 'green'),
  learn: field('green', 'leaf'),
  folk: field('straw', 'leaf'),
  think: field('pale', 'purple'),
  night: field('sea', 'green'),
};
const wavy = (y, a, w = 120) => {
  let d = `M-20 ${y}`;
  for (let x = -20; x < 1240; x += w) d += ` q${w / 4} ${-a} ${w / 2} 0 t${w / 2} 0`;
  return `${d} V820 H-20 Z`;
};
const foam = (list) => crayon(list.map(([x, y]) => `M${x} ${y} q9 -8 18 0 t18 0 t18 0`).join(' '), 'white', 4);
/** The river of the floating market: three layers of water with crayon waves. */
const RIVER = svg('0 0 1200 800', `${cut(wavy(16, 14), 'blue', BIG)}${foam([[330, 90], [560, 60], [760, 120], [480, 190], [180, 150], [960, 80], [1080, 190], [690, 220]])}
  ${cut(wavy(300, 18, 150), 'sea', BIG)}${foam([[420, 380], [640, 350], [780, 440], [300, 470], [560, 500], [120, 390], [980, 400], [1090, 500]])}
  ${cut(wavy(610, 18, 170), 'sea', BIG)}${foam([[380, 690], [600, 670], [760, 740], [200, 720], [1000, 700]])}`, 'sc-river', ' preserveAspectRatio="xMidYMin slice"');
/** The bay of the explore games: two layers of water. */
const BAY = land(`${cut(wavy(120, 12), 'blue', BIG)}${foam([[330, 176], [560, 160], [760, 184], [180, 190], [960, 170]])}
  ${cut(wavy(214, 14, 150), 'sea', BIG)}${foam([[420, 268], [640, 252], [820, 276], [240, 272], [1000, 262]])}`);
const BANK = svg('0 0 1200 160', `${cut('M-20 90 C120 20 300 40 440 84 C600 30 860 24 1000 74 C1090 50 1160 52 1220 70 V200 H-20 Z', 'leaf', BIG)}${ticks([[420, 100], [540, 80], [700, 70], [300, 74], [880, 80]], 'green')}`, 'sc-bank', ' preserveAspectRatio="xMidYMax slice"');

// The near ground is a wide hill. Its top is under a thing of the game (see groundUnder).
const near = (fill, line) => svg('0 0 1200 900', `${cut('M-20 14 C160 -6 380 10 600 2 C820 -6 1040 8 1220 0 V930 H-20 Z', fill, BIG)}${ticks([[120, 70], [330, 110], [470, 52], [560, 170], [700, 88], [840, 150], [1010, 64], [240, 230], [620, 290], [920, 260], [420, 340], [760, 400]], line)}`, 'sc-near', ' preserveAspectRatio="xMidYMin slice" hidden');
const NEAR = { move: near('leaf', 'green'), night: near('green', 'leaf'), home: near('leaf', 'green') };

/** A rock of the bay or of the mountains: steep sides, and crayon lines for the stone. */
const rock = (x, y, k, fill, line) => put(`${cut('M-46 2 C-52 -44 -36 -58 -32 -74 C-20 -102 2 -94 6 -84 C28 -82 28 -60 32 -52 C48 -34 46 -12 44 2 Z', fill, { step: 7 })}${crayon('M-26 -16 q-4 -24 4 -44 M-8 -12 q-2 -34 4 -58 M12 -14 q4 -22 -2 -42 M28 -10 q2 -14 -2 -26', line, 3.4)}`, x, y, k);
/** A rainbow that a child draws with six crayons. */
const rainbow = (x, y, k) => put(['red', 'orange', 'yellow', 'leaf', 'blue', 'purple'].map((c, i) => crayon(`M${-92 + i * 12} 0 A${92 - i * 12} ${92 - i * 12} 0 0 1 ${92 - i * 12} 0`, c, 10, 1.2)).join(''), x, y, k);
const mushroom = (x, y, k, fill = 'red') => put(`${cut('M-9 0 Q-6 -14 -8 -24 H8 Q6 -14 9 0 Z', 'cream')}${cut('M-25 -20 C-24 -48 24 -48 25 -20 C14 -14 -14 -14 -25 -20 Z', fill)}${disc(-10, -30, 4, 'white', { flat: true })}${disc(5, -36, 3.6, 'white', { flat: true })}${disc(13, -25, 3.2, 'white', { flat: true })}`, x, y, k);
/** A boat of the bay, with two sails. */
const junk = (x, y, k) => put(`${strip('M0 -4 V-80', 'brown', 4)}${cut('M5 -78 C40 -64 44 -34 40 -14 L5 -12 Z', 'red')}${cut('M-5 -66 C-30 -52 -34 -30 -31 -14 L-5 -12 Z', 'orange')}${crayon('M8 -56 L33 -48 M8 -36 L40 -32 M-8 -46 L-26 -38 M-8 -28 L-31 -26', 'yellow', 3)}
  ${cut('M-52 -9 C-20 0 24 0 54 -12 C50 12 40 19 28 19 H-28 C-42 19 -50 8 -52 -9 Z', 'brown')}${crayon('M-42 4 q42 9 84 -1', 'wood', 3)}`, x, y, k);

const LEFT = {
  // Trung Thu night: a star lantern and a round lantern hang on the trees.
  night: `${palm(58, 214, 1.6)}${lantern(133, 96, 'star')}${bush(140, 214, 0.9)}`,
  home: `${hut(150, 204, 0.92)}${palm(52, 212, 1.5)}${flower(214, 214, 1)}${grass(98, 214, 0.9, 'leaf')}`,
  move: `${palm(58, 214, 1.6)}${bush(140, 214, 0.9, 'leaf')}${flower(200, 214, 1.1)}${flower(222, 218, 0.8, 'pink')}`,
  learn: `${roundTree(62, 214, 1.25)}${flower(132, 214, 1.1)}${flower(158, 218, 0.9, 'yellow')}${flower(182, 214, 1, 'purple')}`,
  folk: `${bambooTree(42, 216, 0.92)}${hut(146, 212, 0.92)}`,
  think: `${rock(56, 214, 1.4, 'pale', 'stone')}${rock(144, 214, 0.84, 'stone', 'pale')}`,
  explore: `${rock(52, 208, 1.36, 'green', 'leaf')}${rock(142, 210, 0.8, 'leaf', 'green')}`,
  market: `${hut(96, 210, 1)}${palm(24, 214, 1.1)}${grass(178, 212, 0.8)}`,
};
const RIGHT = {
  night: `${roundTree(168, 214, 1.3, null)}${lantern(136, 152, 'round')}${bush(84, 216, 0.8)}`,
  home: `${bambooTree(196, 214, 0.86)}${lotus(92, 206, 0.9)}`,
  move: `${ballPaper(44, 200, 15)}${roundTree(178, 214, 1.1)}${bush(100, 216, 0.8, 'leaf')}`,
  learn: `${rainbow(142, 210, 0.96)}${mushroom(92, 216, 1.1)}${mushroom(196, 218, 1.3, 'orange')}${bush(148, 218, 0.7)}`,
  folk: `${palm(176, 214, 1.4)}${lotus(92, 208, 1)}`,
  think: `${rock(188, 214, 1.2, 'stone', 'pale')}${lotus(92, 210, 0.94)}`,
  explore: `${rock(196, 208, 0.94, 'leaf', 'green')}${junk(106, 200, 0.94)}`,
  market: `${palm(150, 212, 1.5)}${palm(206, 214, 1.1)}${bush(84, 214, 0.7)}`,
};
/** The names of the landscapes. */
export const SCENES = Object.freeze(Object.keys(LEFT));
/** The landscapes with a moon in place of a sun. */
export const NIGHTS = Object.freeze(['night', 'think']);

const MOON = svg('0 0 120 120', `${disc(60, 60, 40, 'straw', { step: 9 })}${disc(46, 50, 7, 'yellow', { flat: true })}${disc(72, 70, 9, 'yellow', { flat: true })}${disc(70, 44, 4.5, 'yellow', { flat: true })}`, 'sc-sun sc-moon');
const STARS = svg('0 0 400 200', crayon([[24, 40], [70, 96], [118, 26], [168, 74], [214, 30], [262, 92], [306, 44], [352, 110], [384, 30], [40, 150], [330, 160]].map(([x, y]) => `M${x - 4} ${y} H${x + 4} M${x} ${y - 4} V${y + 4}`).join(' '), 'yellow', 2.2), 'sc-stars', ' preserveAspectRatio="xMidYMin slice"');
const SUN = svg('0 0 120 120', sun(60, 60, 36), 'sc-sun');
const cloud = (n) => svg('0 0 160 80', cloudPaper(0, 0), `sc-cloud sc-cloud-${n}`);

/** The parts of a landscape, as HTML. */
export function sceneMarkup(name) {
  const sides = `${svg('0 0 240 220', LEFT[name], 'sc-side sc-left')}${svg('0 0 240 220', RIGHT[name], 'sc-side sc-right')}`;
  const bay = name === 'explore' ? `${sides}${BAY}` : '';
  const ground = bay || (name === 'market' ? `<div class="sc-shore">${BANK}${sides}</div>${RIVER}` : `${GROUND[name]}${NEAR[name] || ''}${sides}`);
  if (NIGHTS.includes(name)) return `${STARS}${MOON}${ground}`;
  return `${SUN}${cloud(1)}${cloud(2)}${name === 'home' ? cloud(3) : ''}${ground}`;
}

/** The landscape at the top of the home screen. It lies on the page, and its lower edge is cut by hand. */
export const homeLand = () => `${SUN}${cloud(1)}${cloud(2)}${land(`${cut('M-20 118 C130 30 300 50 430 128 C560 60 760 30 900 104 C1010 50 1120 60 1220 104 V250 H-20 Z', 'leaf', BIG)}${ticks([[300, 118], [470, 160], [700, 90], [810, 112], [1010, 118], [180, 96]], 'green')}
  ${cut('M-20 180 C180 118 380 186 600 168 C820 146 1000 166 1220 188 V276 C1060 292 900 266 720 280 C560 292 420 268 260 282 C140 290 60 276 -20 284 Z', 'green', { ...BIG, high: 2.4 })}${ticks([[330, 214], [860, 226], [160, 232], [1040, 226], [470, 246], [740, 250]], 'leaf')}`)}
  ${svg('0 0 240 220', `${palm(76, 210, 1.6)}${grass(126, 212, 0.9, 'leaf')}${flower(152, 214, 1)}`, 'sc-side sc-left')}${svg('0 0 240 220', `${hut(158, 208, 0.96)}${flower(78, 214, 0.9, 'pink')}${grass(98, 214, 0.8, 'leaf')}`, 'sc-side sc-right')}`;

const SCENE_OF = Object.fromEntries([
  [LEARNING_GAMES, 'learn'], [MOVE_GAMES, 'move'], [FOLK_GAMES, 'folk'], [THINKING_GAMES, 'think'], [EXPLORE_GAMES, 'explore'],
].flatMap(([ids, scene]) => ids.map((id) => [id, scene])));
SCENE_OF.market = 'market';
// The lion dance is at Trung Thu, in the evening.
SCENE_OF.drum = 'night';

/** The color of the sky, also for the status bar of the phone. css/paper.css has the same colors. */
export const SKY = Object.freeze({
  home: '#cfe6e4', learn: '#cfe6e4', move: '#cfe6e4', market: '#cfe6e4', explore: '#cfe6e4', folk: '#f8ecd6', think: '#6b5897', night: '#6b5897',
});

/** The name of the landscape for a game, or for the home screen (no id). */
export const sceneOf = (id) => SCENE_OF[id] || 'home';

/**
 * Put the near ground under a thing of a move game or of the village, so that the thing does not hang in the air.
 * The ground goes over the full width of the screen.
 * @param {HTMLElement} node the thing
 * @param {number} part the place of the ground: 0 is the top of the thing, 1 is its bottom
 * @returns {() => void} stop
 */
export function groundUnder(node, part = 1) {
  const place = () => {
    const ground = document.querySelector('#scenery .sc-near');
    if (!ground) return;
    const box = node.getBoundingClientRect();
    ground.toggleAttribute('hidden', !box.height);
    ground.style.height = `${Math.round(Math.max(0, window.innerHeight - box.top - box.height * part))}px`;
  };
  const watch = new ResizeObserver(place);
  watch.observe(node);
  watch.observe(document.documentElement);
  return () => {
    watch.disconnect();
    document.querySelector('#scenery .sc-near')?.setAttribute('hidden', '');
  };
}

/**
 * Show the landscape of a game (or of the home screen) behind the page.
 * @param {string} id the game, or nothing for the home screen
 * @param {boolean} night the game has a moon of its own, so the landscape is the night, with no other moon
 */
export function setScenery(id = '', night = false) {
  let layer = document.getElementById('scenery');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'scenery';
    layer.setAttribute('aria-hidden', 'true');
    document.body.prepend(layer);
  }
  const name = night ? 'night' : sceneOf(id);
  // Light letters on the dark sky (see .is-night in css/paper.css).
  document.documentElement.classList.toggle('is-night', NIGHTS.includes(name));
  layer.className = `scenery scene-${name}${id ? ' is-game' : ''}${night ? ' no-moon' : ''}`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', SKY[name]);
  if (layer.dataset.scene === name) return;
  layer.dataset.scene = name;
  layer.innerHTML = sceneMarkup(name);
}
