// The landscapes behind the screens: a sky, a sun or a moon, clouds, hills, and trees at the sides.
// Each group of games has a landscape of its own. The pictures are original SVG drawings. The start
// screen, the home screen, the move games, and the floating market are in cut paper and crayon.

import { LEARNING_GAMES, MOVE_GAMES, FOLK_GAMES, THINKING_GAMES, EXPLORE_GAMES } from './game-icons.js';
import { cut, disc, crayon } from './paper.js';
import {
  sun, palm as paperPalm, roundTree as paperTree, bush as paperBush, flower as paperFlower, grass, bambooTree, hut as paperHut,
  lotus, cloudPaper, ballPaper, lantern as paperLantern,
} from './paper-art.js';

const svg = (box, body, className, more = '') => `<svg viewBox="${box}" class="${className}" aria-hidden="true" focusable="false"${more}>${body}</svg>`;

const SUN = svg('0 0 120 120', `<g class="sc-rays" stroke="#ffdc7a" stroke-width="7" stroke-linecap="round">
    ${Array.from({ length: 10 }, (_, i) => `<path d="M60 13 V5" transform="rotate(${i * 36} 60 60)"/>`).join('')}</g>
  <circle cx="60" cy="60" r="36" fill="#ffd35c"/><circle cx="54" cy="54" r="27" fill="#ffe389"/>
  <circle cx="48" cy="58" r="3.4" fill="#a8651d"/><circle cx="72" cy="58" r="3.4" fill="#a8651d"/>
  <path d="M52 66 Q60 75 68 66" fill="none" stroke="#a8651d" stroke-width="3.4" stroke-linecap="round"/>
  <circle cx="41" cy="67" r="5" fill="#ffab7a" opacity="0.75"/><circle cx="79" cy="67" r="5" fill="#ffab7a" opacity="0.75"/>`, 'sc-sun');
const MOON = svg('0 0 120 120', `<circle cx="60" cy="60" r="52" fill="#fff6cf" opacity="0.35"/><circle cx="60" cy="60" r="38" fill="#fff0b0"/><circle cx="54" cy="54" r="29" fill="#fff8d8"/>
  <path d="M43 60 q5 5 10 0 M67 60 q5 5 10 0" fill="none" stroke="#a88a4a" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M54 70 Q60 75 66 70" fill="none" stroke="#a88a4a" stroke-width="3.2" stroke-linecap="round"/>
  <circle cx="42" cy="69" r="5" fill="#ffb7a0" opacity="0.6"/><circle cx="78" cy="69" r="5" fill="#ffb7a0" opacity="0.6"/>`, 'sc-sun sc-moon');
const cloudShape = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M34 72 C8 72 6 42 30 40 C30 18 60 10 74 28 C92 10 124 20 122 42 C148 42 152 72 126 72 Z" fill="#fff"/>
  <path d="M34 72 C20 72 12 63 13 54 C32 64 118 66 143 56 C143 65 137 72 126 72 Z" fill="#dcebfa" opacity="0.8"/></g>`;
const cloud = (n) => svg('0 0 160 80', cloudShape(0, 0, 1), `sc-cloud sc-cloud-${n}`);

const trunk = (d, w, color = '#a9764c') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
const flower = (x, y, color, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0 V16" stroke="#58a85a" stroke-width="3" stroke-linecap="round"/>
  ${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-6" r="5" fill="${color}" transform="rotate(${a})"/>`).join('')}<circle r="4.2" fill="#ffd35c"/></g>`;
const bush = (x, y, k, dark = '#6cbc66', light = '#8bd47f') => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-40 20 C-48 -4 -24 -14 -16 -8 C-10 -28 16 -28 20 -10 C36 -16 48 2 40 20 Z" fill="${dark}"/>
  <path d="M-30 4 C-26 -6 -16 -6 -12 0 C-8 -18 8 -20 14 -8" fill="none" stroke="${light}" stroke-width="7" stroke-linecap="round"/></g>`;

const roundTree = (x, y, k, fruit = true) => `<g transform="translate(${x} ${y}) scale(${k})">${trunk('M0 0 Q3 -30 0 -58', 13)}${trunk('M1 -34 Q14 -46 20 -56', 7)}
  <circle cx="-26" cy="-80" r="28" fill="#6cbc66"/><circle cx="26" cy="-78" r="29" fill="#6cbc66"/><circle cx="0" cy="-104" r="34" fill="#7fcb74"/>
  <circle cx="-10" cy="-112" r="18" fill="#a0e08f" opacity="0.8"/><circle cx="-32" cy="-86" r="10" fill="#8bd47f"/>
  ${(fruit ? [[-24, -72], [22, -86], [4, -92], [34, -66]] : []).map(([a, b]) => `<circle cx="${a}" cy="${b}" r="6.5" fill="#ff8a5c"/><circle cx="${a - 2}" cy="${b - 2}" r="2" fill="#ffd2b8"/>`).join('')}</g>`;
const palm = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${trunk('M0 0 Q-14 -70 6 -132', 12)}
  <path d="M-5 -20 h9 M-7 -42 h9 M-6 -64 h9 M-4 -86 h9 M0 -108 h8" stroke="#8a5c3a" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
  <g fill="#5db863"><path d="M6 -134 Q-28 -160 -58 -130 Q-26 -140 6 -126 Z"/><path d="M6 -134 Q44 -160 68 -126 Q38 -138 6 -126 Z"/></g>
  <g fill="#7fd07a"><path d="M6 -134 Q-20 -178 -54 -168 Q-22 -160 4 -128 Z"/><path d="M6 -134 Q28 -180 60 -168 Q32 -160 10 -128 Z"/><path d="M6 -134 Q0 -176 14 -190 Q26 -162 10 -130 Z"/></g>
  <circle cx="0" cy="-124" r="7" fill="#b97a48"/><circle cx="13" cy="-122" r="7" fill="#a9683a"/></g>`;
const bamboo = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">
  ${[[-22, -150, '#6cbf62'], [0, -186, '#86d077'], [24, -138, '#6cbf62']].map(([a, h, c]) => `<path d="M${a * 0.6} 0 Q${a} ${h / 2} ${a * 1.5} ${h}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>
    ${[0.2, 0.42, 0.64, 0.86].map((f) => `<path d="M${a * (0.6 + 0.9 * f) - 5} ${h * f} h10" stroke="#4a9a58" stroke-width="3" stroke-linecap="round"/>`).join('')}`).join('')}
  <g fill="#59b45f"><path d="M-32 -146 q-30 -8 -44 12 q28 8 44 -12 z"/><path d="M0 -182 q-32 -14 -50 6 q30 12 50 -6 z"/><path d="M36 -134 q28 -14 46 4 q-26 14 -46 -4 z"/><path d="M2 -140 q26 -18 46 -4 q-22 18 -46 4 z"/></g>
  <g fill="#9ade88"><path d="M-30 -120 q-24 6 -30 26 q24 -4 30 -26 z"/><path d="M1 -184 q28 -18 48 -2 q-24 16 -48 2 z"/><path d="M34 -110 q24 2 32 22 q-26 -2 -32 -22 z"/></g></g>`;
const hut = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">
  <rect x="-46" y="-48" width="92" height="50" rx="5" fill="#fff1d6"/><path d="M-46 -48 h92 v12 h-92 z" fill="#e8c99a" opacity="0.7"/>
  <path d="M-12 2 v-26 q0 -10 12 -10 q12 0 12 10 v26 z" fill="#b97a48"/><circle cx="6" cy="-12" r="2" fill="#ffd35c"/>
  <rect x="-38" y="-30" width="17" height="15" rx="3" fill="#8ad6fb"/><rect x="22" y="-30" width="17" height="15" rx="3" fill="#8ad6fb"/>
  <path d="M-66 -40 Q-42 -56 -26 -88 Q0 -96 26 -88 Q42 -56 66 -40 Q0 -54 -66 -40 Z" fill="#e2a85c"/>
  <path d="M-44 -53 Q-28 -66 -18 -86 M-14 -56 Q-8 -70 -4 -90 M18 -56 Q14 -72 10 -90 M46 -52 Q32 -66 22 -86" fill="none" stroke="#c4853c" stroke-width="3" stroke-linecap="round" opacity="0.7"/></g>`;
const pond = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="0" rx="84" ry="20" fill="#7fd0f2"/><ellipse cx="-8" cy="-3" rx="66" ry="13" fill="#a5e2fa"/>
  <ellipse cx="-34" cy="2" rx="17" ry="6" fill="#58b063"/><ellipse cx="30" cy="5" rx="20" ry="7" fill="#6cbf62"/>
  <g transform="translate(-2 -4)"><path d="M0 0 Q-24 -4 -24 -20 Q-10 -18 0 0 Q-18 -16 -10 -32 Q2 -20 0 0 Q8 -22 10 -32 Q20 -16 0 0 Q10 -18 24 -20 Q24 -4 0 0 Z" fill="#ff9cc0"/><path d="M0 0 Q-9 -20 0 -36 Q9 -20 0 0 Z" fill="#ffc4da"/></g></g>`;
const rainbow = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke-width="11" opacity="0.85">
  ${['#ff9a94', '#ffc27a', '#ffe389', '#a6e29a', '#9adcfb', '#c9b0f6'].map((c, i) => `<path d="M${-96 + i * 11} 0 A${96 - i * 11} ${96 - i * 11} 0 0 1 ${96 - i * 11} 0" stroke="${c}"/>`).join('')}</g>`;
const mushroom = (x, y, k, color = '#ff7a72') => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-9 0 Q-7 -14 -8 -22 H8 Q7 -14 9 0 Z" fill="#fff1d6"/>
  <path d="M-24 -20 Q-22 -46 0 -46 Q22 -46 24 -20 Q0 -12 -24 -20 Z" fill="${color}"/><circle cx="-10" cy="-30" r="4.5" fill="#fff"/><circle cx="6" cy="-36" r="4" fill="#fff"/><circle cx="12" cy="-24" r="3.4" fill="#fff"/></g>`;
const island = (x, y, k, dark = '#79b98f', light = '#97d3a5') => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-46 0 Q-52 -46 -32 -72 Q-16 -100 4 -88 Q26 -84 30 -54 Q48 -34 44 0 Z" fill="${dark}"/>
  <path d="M-32 -14 Q-34 -50 -18 -70 Q-8 -82 2 -76 Q-14 -50 -10 -16 Z" fill="${light}" opacity="0.85"/><ellipse cx="0" cy="1" rx="54" ry="5" fill="#fff" opacity="0.5"/></g>`;
const junk = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -4 V-78" stroke="#8a5c3a" stroke-width="4"/>
  <path d="M4 -78 Q44 -60 40 -14 Q20 -20 4 -14 Z" fill="#ff8a5c"/><path d="M4 -58 Q26 -56 40 -42 M4 -36 Q26 -38 41 -28" fill="none" stroke="#d9633a" stroke-width="3"/>
  <path d="M-4 -66 Q-32 -50 -30 -14 Q-16 -18 -4 -14 Z" fill="#ffb27a"/>
  <path d="M-50 -8 Q0 4 52 -10 Q46 16 28 18 H-28 Q-46 14 -50 -8 Z" fill="#a9683a"/><path d="M-46 0 Q0 10 48 -2" fill="none" stroke="#e2a85c" stroke-width="4"/></g>`;
const lantern = (x, y, k, color) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -40 V-20" stroke="#a9683a" stroke-width="2.6"/><rect x="-9" y="-23" width="18" height="6" rx="2" fill="#ffd35c"/>
  <ellipse cx="0" cy="0" rx="22" ry="19" fill="${color}"/><path d="M-9 -17 Q-16 0 -9 17 M9 -17 Q16 0 9 17 M0 -19 V19" fill="none" stroke="#fff" stroke-width="2.4" opacity="0.5"/>
  <rect x="-9" y="17" width="18" height="6" rx="2" fill="#ffd35c"/><path d="M-4 23 v12 M0 23 v15 M4 23 v12" stroke="#ff7a72" stroke-width="2.4" stroke-linecap="round"/></g>`;

// left and right: the pictures at the bottom corners, 240 x 220 each. The ground is at y = 200.
const LEFT = {
  learn: `${roundTree(66, 208, 1.1)}${flower(130, 198, '#ff9cc0', 1.1)}${flower(158, 204, '#9adcfb')}${flower(186, 200, '#ffc27a', 1.1)}`,
  folk: `${bamboo(56, 212, 1)}${hut(150, 208, 1)}`,
  think: `${island(60, 206, 1.3, '#8f86cf', '#b0a8ea')}${island(150, 206, 0.8, '#9d95da', '#bdb6f0')}`,
  explore: `${island(56, 204, 1.35)}${island(150, 202, 0.8, '#8cc9a4', '#aadfb8')}`,
};
const RIGHT = {
  learn: `${rainbow(140, 204, 1.05)}${mushroom(86, 206, 1)}${mushroom(196, 210, 1.2, '#ffa94d')}${bush(142, 206, 0.7)}`,
  folk: `${lantern(70, 60, 1, '#ff7a72')}${lantern(128, 76, 0.8, '#ffc04d')}${palm(196, 210, 0.9)}${pond(100, 206, 0.9)}`,
  think: `${island(190, 206, 1.15, '#8f86cf', '#b0a8ea')}${pond(92, 204, 0.9)}`,
  explore: `${island(196, 202, 0.9, '#8cc9a4', '#aadfb8')}${junk(106, 196, 1.1)}`,
};

const hills = (a, b, c) => svg('0 0 400 120', `<path d="M0 52 Q56 8 120 40 Q190 2 262 38 Q330 6 400 44 V121 H0 Z" fill="${a}"/>
  <path d="M0 78 Q70 38 150 68 Q250 32 400 74 V121 H0 Z" fill="${b}"/><path d="M0 100 Q110 72 220 94 Q310 78 400 96 V121 H0 Z" fill="${c}"/>`, 'sc-hills', ' preserveAspectRatio="none"');
const water = () => svg('0 0 400 120', `<path d="M0 60 H400 V121 H0 Z" fill="#8fdcf5"/><path d="M0 78 Q50 70 100 78 T200 78 T300 78 T400 78 V121 H0 Z" fill="#74cdee"/>
  <path d="M0 100 Q50 92 100 100 T200 100 T300 100 T400 100 V121 H0 Z" fill="#5dbde4"/>`, 'sc-hills', ' preserveAspectRatio="none"');

const GROUND = {
  learn: hills('#d8f3b8', '#b6e79a', '#94d984'),
  folk: hills('#ffe0a6', '#d9e08a', '#a9d57a'),
  think: hills('#cfc6f6', '#b8adee', '#a094e2'),
  explore: water(),
};

// The landscapes in cut paper. The ground is a picture of 1200 x 300, and a narrow screen shows its middle.
const BIG = { step: 11, rough: 1.8, high: -0.9 };
const ticks = (list, color) => crayon(list.map(([x, y]) => `M${x} ${y} l-4 -11 M${x + 6} ${y} l1 -15 M${x + 12} ${y} l6 -10`).join(' '), color, 3.4);
/** The ground of the move games: two hills with grass. */
const field = (back, front) => paperGround(`${cut('M-20 130 C160 66 330 90 480 140 C640 80 860 70 1000 122 C1090 92 1160 96 1220 116 V330 H-20 Z', back, BIG)}${ticks([[380, 132], [560, 150], [760, 116], [900, 128], [200, 118]], front)}
    ${cut('M-20 206 C200 160 420 206 640 190 C860 172 1040 196 1220 208 V330 H-20 Z', front, BIG)}${ticks([[340, 238], [520, 258], [700, 226], [850, 254], [180, 250], [1010, 246]], back)}`);
const paperGround = (body) => svg('0 0 1200 300', body, 'sc-hills', ' preserveAspectRatio="xMidYMax slice"');
const PAPER_GROUND = {
  home: paperGround(`${cut('M-20 118 C130 30 300 50 430 128 C560 60 760 30 900 104 C1010 50 1120 60 1220 104 V330 H-20 Z', 'leaf', BIG)}${ticks([[300, 118], [470, 160], [700, 90], [810, 112], [1010, 118], [180, 96]], 'green')}
    ${cut('M-20 190 C180 128 380 196 600 178 C820 156 1000 176 1220 198 V330 H-20 Z', 'green', BIG)}${ticks([[330, 214], [540, 236], [690, 208], [860, 232], [160, 232], [1040, 226], [610, 276], [420, 280]], 'leaf')}`),
  move: field('leaf', 'green'),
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
  ${cut(wavy(610, 18, 170), '#276f8a', BIG)}${foam([[380, 690], [600, 670], [760, 740], [200, 720], [1000, 700]])}`, 'sc-river', ' preserveAspectRatio="xMidYMin slice"');
const BANK = svg('0 0 1200 160', `${cut('M-20 90 C120 20 300 40 440 84 C600 30 860 24 1000 74 C1090 50 1160 52 1220 70 V200 H-20 Z', 'leaf', BIG)}${ticks([[420, 100], [540, 80], [700, 70], [300, 74], [880, 80]], 'green')}`, 'sc-bank', ' preserveAspectRatio="xMidYMax slice"');

// The near ground is a wide hill. Its top is under a thing of the game (see groundUnder).
const near = (fill, line) => svg('0 0 1200 900', `${cut('M-20 14 C160 -6 380 10 600 2 C820 -6 1040 8 1220 0 V930 H-20 Z', fill, BIG)}${ticks([[120, 70], [330, 110], [470, 52], [560, 170], [700, 88], [840, 150], [1010, 64], [240, 230], [620, 290], [920, 260], [420, 340], [760, 400]], line)}`, 'sc-near', ' preserveAspectRatio="xMidYMin slice" hidden');
const PAPER_NEAR = { move: near('leaf', 'green'), night: near('green', 'leaf') };

const PAPER_LEFT = {
  // Trung Thu night: a star lantern and a round lantern hang on the trees.
  night: `${paperPalm(58, 214, 1.6)}${paperLantern(133, 96, 'star')}${paperBush(140, 214, 0.9)}`,
  home: `${paperHut(150, 204, 0.92)}${paperPalm(52, 212, 1.5)}${paperFlower(214, 214, 1)}${grass(98, 214, 0.9, 'leaf')}`,
  move: `${paperPalm(58, 214, 1.6)}${paperBush(140, 214, 0.9, 'leaf')}${paperFlower(200, 214, 1.1)}${paperFlower(222, 218, 0.8, 'pink')}`,
  market: `${paperHut(96, 210, 1)}${paperPalm(24, 214, 1.1)}${grass(178, 212, 0.8)}`,
};
const PAPER_RIGHT = {
  night: `${paperTree(168, 214, 1.3, null)}${paperLantern(136, 152, 'round')}${paperBush(84, 216, 0.8)}`,
  home: `${bambooTree(196, 214, 0.86)}${lotus(92, 206, 0.9)}`,
  move: `${ballPaper(44, 200, 15)}${paperTree(178, 214, 1.1)}${paperBush(100, 216, 0.8, 'leaf')}`,
  market: `${paperPalm(150, 212, 1.5)}${paperPalm(206, 214, 1.1)}${paperBush(84, 214, 0.7)}`,
};
export const PAPER_SCENES = Object.freeze(Object.keys(PAPER_LEFT));

const PAPER_MOON = svg('0 0 120 120', `${disc(60, 60, 40, 'straw', { step: 9 })}${disc(46, 50, 7, 'yellow', { flat: true })}${disc(72, 70, 9, 'yellow', { flat: true })}${disc(70, 44, 4.5, 'yellow', { flat: true })}`, 'sc-sun sc-moon');
const PAPER_STARS = svg('0 0 400 200', crayon([[24, 40], [70, 96], [118, 26], [168, 74], [214, 30], [262, 92], [306, 44], [352, 110], [384, 30], [40, 150], [330, 160]].map(([x, y]) => `M${x - 4} ${y} H${x + 4} M${x} ${y - 4} V${y + 4}`).join(' '), 'yellow', 2.2), 'sc-stars', ' preserveAspectRatio="xMidYMin slice"');
const PAPER_SUN = svg('0 0 120 120', sun(60, 60, 36), 'sc-sun');
const paperCloud = (n) => svg('0 0 160 80', cloudPaper(0, 0), `sc-cloud sc-cloud-${n}`);

function paperScene(name) {
  const sides = `${svg('0 0 240 220', PAPER_LEFT[name], 'sc-side sc-left')}${svg('0 0 240 220', PAPER_RIGHT[name], 'sc-side sc-right')}`;
  const ground = name === 'market' ? `<div class="sc-shore">${BANK}${sides}</div>${RIVER}` : `${PAPER_GROUND[name]}${PAPER_NEAR[name] || ''}${sides}`;
  if (name === 'night') return `${PAPER_STARS}${PAPER_MOON}${ground}`;
  return `${PAPER_SUN}${paperCloud(1)}${paperCloud(2)}${name === 'home' ? paperCloud(3) : ''}${ground}`;
}

/** The landscape at the top of the home screen. It lies on the page, and its lower edge is cut by hand. */
export const homeLand = () => `${PAPER_SUN}${paperCloud(1)}${paperCloud(2)}${paperGround(`${cut('M-20 118 C130 30 300 50 430 128 C560 60 760 30 900 104 C1010 50 1120 60 1220 104 V250 H-20 Z', 'leaf', BIG)}${ticks([[300, 118], [470, 160], [700, 90], [810, 112], [1010, 118], [180, 96]], 'green')}
  ${cut('M-20 180 C180 118 380 186 600 168 C820 146 1000 166 1220 188 V276 C1060 292 900 266 720 280 C560 292 420 268 260 282 C140 290 60 276 -20 284 Z', 'green', { ...BIG, high: 2.4 })}${ticks([[330, 214], [860, 226], [160, 232], [1040, 226], [470, 246], [740, 250]], 'leaf')}`)}
  ${svg('0 0 240 220', `${paperPalm(76, 210, 1.6)}${grass(126, 212, 0.9, 'leaf')}${paperFlower(152, 214, 1)}`, 'sc-side sc-left')}${svg('0 0 240 220', `${paperHut(158, 208, 0.96)}${paperFlower(78, 214, 0.9, 'pink')}${grass(98, 214, 0.8, 'leaf')}`, 'sc-side sc-right')}`;

const SCENE_OF = Object.fromEntries([
  [LEARNING_GAMES, 'learn'], [MOVE_GAMES, 'move'], [FOLK_GAMES, 'folk'], [THINKING_GAMES, 'think'], [EXPLORE_GAMES, 'explore'],
].flatMap(([ids, scene]) => ids.map((id) => [id, scene])));
SCENE_OF.market = 'market';
// The lion dance is at Trung Thu, in the evening.
SCENE_OF.drum = 'night';

// The color at the top of the sky, for the status bar of the phone: on the home screen and in a game.
const TOP = {
  home: ['#cfe6e4', '#cfe6e4'], market: ['#cfe6e4', '#cfe6e4'], learn: ['#a9e0ff', '#c1e9ff'], move: ['#cfe6e4', '#cfe6e4'],
  night: ['#6b5897', '#6b5897'], folk: ['#ffd9a0', '#ffe4bb'], think: ['#b7a8f4', '#cbc0f7'], explore: ['#8fdcf7', '#aee6f9'],
};

/** The name of the landscape for a game, or for the home screen (no id). */
export const sceneOf = (id) => SCENE_OF[id] || 'home';

/**
 * Put the near ground under a thing of a move game, so that the thing does not hang in the air.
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

/** The parts of a landscape, as HTML. */
export function sceneMarkup(name) {
  if (PAPER_SCENES.includes(name)) return paperScene(name);
  const sky = name === 'think' ? MOON : SUN;
  return `${sky}${cloud(1)}${cloud(2)}${cloud(3)}${GROUND[name]}${svg('0 0 240 220', LEFT[name], 'sc-side sc-left')}${svg('0 0 240 220', RIGHT[name], 'sc-side sc-right')}`;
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
  const day = sceneOf(id);
  // The night in cut paper, or the night in the soft style (the landscape of the thinking games).
  const name = !night ? day : PAPER_SCENES.includes(day) ? 'night' : 'think';
  // The colors and the shapes of the cards and buttons on these screens (see .is-paper in css/paper.css).
  document.documentElement.classList.toggle('is-paper', PAPER_SCENES.includes(name));
  document.documentElement.classList.toggle('is-night', name === 'night');
  layer.className = `scenery scene-${name}${id ? ' is-game' : ''}${night ? ' no-moon' : ''}`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', TOP[name][id ? 1 : 0]);
  if (layer.dataset.scene === name) return;
  layer.dataset.scene = name;
  layer.innerHTML = sceneMarkup(name);
}
