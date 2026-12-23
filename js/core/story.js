// The short picture story at the start of each folk game, in cut paper and crayon. Each scene shows what its
// text says: who sits, who holds a thing, and if it is day or night. Then the picture and the voice do not conflict.

import { speakAll, stopSpeech } from './speech.js';
import { el, iconButton, onTap } from './ui.js';
import { mascotMarkup } from './mascot.js';
import { PAPER, cut, disc, strip, crayon, scribble } from './paper.js';
import { put, sun, cloudPaper, hut, palm, bambooTree, bush, grass, flower, starPath } from './paper-art.js';
import { childFigure } from './puppet.js';
import { solve, joints } from '../logic/puppet.js';

const seen = new Set();
const FLAT = { flat: true };
const LAND = { step: 11, rough: 1.4, high: -0.8 };

/** A person that stands (or sits) on the ground at (x, y). flip: a mirror picture; on: more things on the person. */
const who = (look, pose, x, y, { k = 0.6, flip = false, on = '' } = {}) => (
  `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k}) translate(-60 -197)">${childFigure(pose, look)}${on}</g>`);
/** The place of a hand of a person from who(). */
function handOf(pose, side, x, y, { k = 0.6, flip = false } = {}) {
  const p = joints(solve(pose))[side];
  return [x + (p.x - 60) * k * (flip ? -1 : 1), y + (p.y + 5 - 197) * k];
}
const soi = (x, y, w) => `<g transform="translate(${x - w / 2} ${y - w * 0.9}) scale(${w / 122})">${mascotMarkup('happy').replace(/^\s*<svg[^>]*>|<\/svg>\s*$/g, '')}</g>`;
const sheet = (x, y, w, h, fill, turn = 0) => put(cut(`M${-w / 2} ${-h / 2} H${w / 2} V${h / 2} H${-w / 2} Z`, fill), x, y, 1, turn);
/** The hands of two games, in a box of 72 x 72. */
const HANDS = {
  oantuti: `${disc(18, 52, 17, 'stone', { ry: 14 })}${crayon('M9 50 q6 -7 13 -4', 'pale', 3.4)}${sheet(53, 50, 32, 34, 'white', 8)}${crayon('M42 44 L62 47 M41 52 L61 55 M40 60 L55 62', 'pale', 3)}${strip('M26 2 L46 24 M46 2 L26 24', 'purple', 5.4)}${strip('M18.5 30 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M43.5 30 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0', 'red', 4)}`,
  chichi: `${put(cut('M-20 42 V-4 C-20 -14 -9 -14 -9 -4 V8 V-14 C-9 -25 3 -25 3 -14 V8 V-12 C3 -22 14 -22 14 -12 V10 V-2 C14 -11 25 -11 25 -2 V24 C25 40 14 44 8 44 Z M-20 14 C-30 10 -36 20 -28 28 L-14 40 Z', 'skin'), 28, 24, 0.94)}${crayon('M20 52 q10 -10 20 -4', 'tan', 3)}${put(`${cut('M-13 -34 H13 V-14 H-13 Z', 'red')}${cut('M-9 -18 H9 V-6 C9 -1 5 1 4 1 V16 C4 22 -4 22 -4 16 V1 C-7 1 -9 -2 -9 -6 Z', 'tan')}`, 50, 34, 1, 38)}`,
};
/** A round paper above the people. It shows a thing larger. */
const inset = (id, x, y, r) => `${disc(x, y, r, 'white', { step: 10 })}${put(HANDS[id], x - r * 0.72, y - r * 0.72, (r * 1.44) / 72)}`;

/** The big banyan tree (cây đa) of the village, with roots that hang down. */
const banyan = (x, y, k) => put(`${cut('M-26 2 C-18 -8 -16 -30 -18 -52 L18 -52 C16 -30 18 -8 28 2 L12 0 L4 -8 L-4 0 L-12 -6 Z', 'brown')}${strip('M-34 -58 Q-36 -30 -33 -8 M36 -58 Q38 -34 35 -14 M-46 -62 Q-48 -46 -46 -34 M48 -62 Q50 -50 48 -40', 'wood', 2.6, FLAT)}
  ${cut('M-70 -58 C-86 -78 -70 -98 -52 -98 C-46 -122 -14 -130 2 -118 C22 -132 52 -120 54 -100 C76 -98 86 -76 70 -58 C54 -44 34 -50 24 -54 C6 -44 -10 -46 -24 -54 C-40 -44 -58 -46 -70 -58 Z', 'green')}
  ${scribble(-38, -78, 18, 12, 'leaf', { width: 4, gap: 6 })}${scribble(26, -88, 20, 13, 'leaf', { width: 4, gap: 6 })}`, x, y, k);
/** The mai tree of Tết: brown branches with yellow flowers. */
const maiTree = (x, y, k) => put(`${strip('M0 0 Q-4 -26 2 -46 Q8 -72 2 -98 M1 -40 Q-22 -56 -34 -80 M4 -52 Q26 -62 38 -88 M-14 -56 Q-32 -56 -44 -66 M18 -62 Q34 -58 46 -64', 'brown', 6)}
  ${[[2, -100], [-34, -84], [38, -92], [-46, -68], [48, -66], [-18, -66], [20, -72], [4, -78], [-26, -98], [26, -106], [-10, -90], [-32, -58], [34, -72]].map(([a, b]) => `${[0, 72, 144, 216, 288].map((t) => `<g transform="translate(${a} ${b}) rotate(${t})">${disc(0, -4.4, 3.6, 'yellow', { flat: true, rough: 0 })}</g>`).join('')}${disc(a, b, 2, 'orange', { flat: true, rough: 0 })}`).join('')}`, x, y, k);

const DAY = `${cut('M-6 -6 H406 V190 H-6 Z', 'mist', FLAT)}${sun(342, 44, 22)}${cloudPaper(34, 10, 0.42)}${cloudPaper(226, 22, 0.36)}`;
const NIGHT = `${cut('M-6 -6 H406 V190 H-6 Z', 'purple', FLAT)}${disc(342, 46, 24, 'straw')}${disc(334, 40, 4, 'yellow', FLAT)}${disc(350, 54, 5, 'yellow', FLAT)}
  ${crayon([[40, 26], [112, 54], [176, 20], [246, 46], [292, 24], [74, 78], [22, 60]].map(([x, y]) => `M${x - 4} ${y} H${x + 4} M${x} ${y - 4} V${y + 4}`).join(' '), 'yellow', 2.4)}`;

/** A yard in the village. tree: 'da' (banyan), 'mai', or none. */
function village(extra = '', { night = false, tree = 'da' } = {}) {
  return `${night ? NIGHT : DAY}
    ${cut('M-6 150 C50 100 120 118 160 136 C220 96 300 112 330 132 C360 118 390 120 406 128 V200 H-6 Z', night ? 'sea' : 'leaf', LAND)}
    ${cut('M-6 172 C90 148 200 160 280 156 C330 152 380 158 406 164 V210 H-6 Z', 'green', LAND)}
    ${bambooTree(330, 180, 0.66)}${palm(380, 184, 1.05)}${tree === 'da' ? banyan(206, 184, 0.92) : ''}${tree === 'mai' ? maiTree(214, 186, 0.96) : ''}
    ${hut(74, 184, 0.96)}
    ${cut('M-6 186 C100 172 300 172 406 186 V266 H-6 Z', night ? 'stone' : 'straw', LAND)}${bush(12, 192, 0.5)}${grass(142, 190, 0.5)}${grass(280, 188, 0.5)}
    ${extra}`;
}

function river() {
  const waves = (list) => crayon(list.map(([x, y]) => `M${x} ${y} q6 -6 12 0 t12 0`).join(' '), 'white', 2.8);
  return `${cut('M-6 -6 H406 V190 H-6 Z', 'mist', FLAT)}${sun(58, 42, 22)}${cloudPaper(150, 14, 0.44)}${cloudPaper(300, 30, 0.36)}
    ${cut('M-6 126 C60 96 160 98 220 114 C300 94 360 98 406 110 V170 H-6 Z', 'leaf', LAND)}${palm(76, 134, 0.9)}${palm(152, 130, 0.7)}${palm(330, 134, 0.95)}${hut(236, 134, 0.56)}${grass(196, 134, 0.4)}
    ${cut('M-6 142 Q22 134 50 142 T106 142 T162 142 T218 142 T274 142 T330 142 T386 142 T442 142 V266 H-6 Z', 'blue', LAND)}${waves([[40, 166], [270, 168], [150, 176]])}
    ${cut('M-6 196 Q28 186 62 196 T130 196 T198 196 T266 196 T334 196 T402 196 T470 196 V266 H-6 Z', 'sea', LAND)}${waves([[90, 216], [330, 214], [210, 232], [40, 244]])}`;
}

/** Backgrounds for the sticker book. */
export const backdrops = {
  village: () => village(),
  night: () => village('', { night: true }),
  river,
};

const pebble = (x, y, r = 3.4, fill = 'stone') => disc(x, y, r, fill, { ry: r * 0.76, rough: 0.3 });
/** The fists of the child that hides a pebble. */
const FISTS = [[36, 111], [84, 111]].map(([x, y]) => `${disc(x, y, 11, 'skin')}${crayon(`M${x - 5} ${y - 3} v7 M${x} ${y - 4} v7 M${x + 5} ${y - 3} v7`, 'tan', 1.8, 0.3)}`).join('');
const headAt = (pose) => joints(solve(pose)).head;
/** The cloth over the eyes. */
const blindfold = (pose) => put(`${cut('M-28 -6 L28 -6 V9 L-28 8 Z', 'purple')}${cut('M27 -5 L42 -13 L39 0 L44 10 L27 7 Z', 'purple')}${crayon('M-20 1.4 H20', 'pale', 2.4)}`, headAt(pose).x, headAt(pose).y);
/** Crayon lines for a voice, at the left (-1) or the right (1) of a mouth. */
const voice = (x, y, side) => crayon(`M${x} ${y - 6} q${5 * side} 6 0 12 M${x + 7 * side} ${y - 10} q${8 * side} 10 0 20`, 'orange', 3);
const note = (x, y, color) => `${crayon(`M${x + 4} ${y} V${y - 17} l9 -4`, color, 3)}${disc(x, y, 4.6, color, { ry: 3.6 })}`;

/** The board of Ô ăn quan on the ground: 10 squares and a half circle at each end. */
const BOARD = `${crayon('M136 212 H264 M136 244 H264 M136 228 H264 M136 212 V244 M161.6 212 V244 M187.2 212 V244 M212.8 212 V244 M238.4 212 V244 M264 212 V244 M136 212 C112 212 112 244 136 244 M264 212 C288 212 288 244 264 244', 'brown', 2.8, 0.4)}
  ${[0, 1, 2, 3, 4].map((i) => [220, 236].map((y) => pebble(145 + i * 25.6, y - 2) + pebble(153 + i * 25.6, y + 1) + pebble(146 + i * 25.6, y + 3.4)).join('')).join('')}${pebble(127, 228, 6.4)}${pebble(273, 228, 6.4)}`;
/** The squares of Lò cò, drawn with chalk on the yard. */
const SQUARES = `${cut('M58 206 L318 202 L346 250 L30 254 Z', 'stone')}
  ${crayon('M62 220 L332 216 M48 242 L342 238 M62 220 L48 242 M110 219.4 L99 241.4 M158 218.6 L151 240.6 M206 218 L203 240 M260 217 L262 239.4 M332 216 L342 238 M206 229 L261 228.4 M154.6 229.6 L154.6 229.8', 'white', 3, 0.4)}`;
const SEAT_MAT = `${cut('M58 192 L342 192 L372 256 L28 256 Z', 'orange')}${crayon('M52 206 H348 M46 220 H354 M40 234 H360 M34 247 H366', 'yellow', 3)}`;
const sitters = () => ['na', 'ti', 'mi'].map((look, i) => who(look, 'lap', 110 + i * 90, 252, { k: 0.56 })).join('');
/** The dragon: each child holds the child in front. The first child is drawn first, so the arms lie on the backs. */
const line = (from) => ['mi', 'ti', 'na', 'ti'].map((look, i) => who(look, i === 3 ? 'down' : 'give', from + i * 38, 246 - (i % 2) * 2, { k: 0.56 })).reverse().join('');

/** A star lantern or a carp lantern on a stick that a hand holds. */
function lantern(kind, [x, y], side) {
  const [tx, ty] = [x + 14 * side, y - 40];
  const body = kind === 'star'
    ? `${cut(starPath(0, 22, 19, 0.5), 'red')}${cut(starPath(0, 22, 10, 0.5), 'yellow', FLAT)}`
    : `${cut(`M-16 20 C-10 8 10 8 16 18 L28 9 L26 32 L16 24 C10 33 -10 33 -16 20 Z`, 'orange')}${crayon('M-2 13 q5 7 0 15 M6 13 q5 7 0 14', 'yellow', 2.4)}${disc(-9, 18, 2, 'ink', FLAT)}`;
  return `${strip(`M${x - 3 * side} ${y + 12} L${tx} ${ty}`, 'wood', 3.4)}<circle cx="${tx + 6 * side}" cy="${ty + 24}" r="34" fill="${PAPER.yellow}" opacity="0.22"/>${strip(`M${tx} ${ty} L${tx + 6 * side} ${ty + 8}`, 'straw', 1.8, FLAT)}${put(body, tx + 6 * side, ty + 4, 0.95)}`;
}

/** The pictures for the stories. */
export const scenes = {
  village: () => village(`${who('na', 'up', 142, 238)}${who('ti', 'danceA', 212, 246)}${who('mi', 'up', 284, 238)}`),
  oanquan: () => village(`${BOARD}${who('na', 'sitPlay', 82, 246)}${who('ti', 'sitPlay', 318, 246, { flip: true })}`),
  taptamvong: () => village(`${who('na', 'fists', 142, 244, { k: 0.66, on: FISTS })}${who('ti', 'give', 268, 244, { k: 0.66, flip: true })}
    ${disc(316, 84, 26, 'white')}${crayon('M307 76 q1 -10 10 -10 q10 1 9 10 q-1 6 -9 9 v6 M317 101 v0.6', 'purple', 5)}`),
  oantuti: () => village(`${who('ti', 'give', 132, 244, { k: 0.66 })}${who('na', 'give', 268, 244, { k: 0.66, flip: true })}${inset('oantuti', 200, 72, 44)}`),
  // The porch of a house: two girls sit on the floor of wood.
  choichuyen: () => `${cut('M-6 -6 H406 V200 H-6 Z', 'straw', FLAT)}${cut('M150 62 H250 V190 H150 Z', 'brown')}${crayon('M200 66 V188', 'wood', 3)}${cut('M56 78 H112 V130 H56 Z M288 78 H344 V130 H288 Z', 'sea')}${crayon('M84 80 V128 M58 104 H110 M316 80 V128 M290 104 H342', 'white', 3)}
    ${cut('M-6 -6 H406 V38 C300 48 100 48 -6 38 Z', 'wood')}${crayon('M20 4 V36 M70 4 V40 M120 4 V42 M170 4 V43 M220 4 V43 M270 4 V42 M320 4 V40 M370 4 V37', 'brown', 3)}
    ${cut('M-6 184 H406 V266 H-6 Z', 'wood', { step: 14 })}${crayon('M0 204 H400 M0 226 H400 M0 248 H400', 'brown', 2.6)}${cut('M14 36 H28 V214 H14 Z M372 36 H386 V214 H372 Z', 'brown')}
    ${who('na', 'sitThrow', 124, 244, { k: 0.72 })}${who('mi', 'sitPlay', 288, 246, { k: 0.72, flip: true })}
    ${disc(172, 92, 11, 'red')}${crayon('M163 90 q9 6 18 0', 'white', 2.6)}${crayon('M160 116 q-3 -5 0 -10 M184 116 q3 -5 0 -10', 'white', 3)}
    ${[[176, 236, 214, 226], [184, 246, 226, 240], [196, 228, 236, 236], [204, 250, 240, 246], [180, 254, 212, 252]].map(([a, b, x, y]) => strip(`M${a} ${b} L${x} ${y}`, 'straw', 4.4)).join('')}`,
  // Tết: the yellow mai tree, new clothes, and lucky money from Grandmother. Bánh tét is on the small table.
  tet: () => village(`${cut('M14 226 H76 V233 H14 Z M20 232 H27 V250 H20 Z M63 232 H70 V250 H63 Z', 'brown')}${[[32, 218], [56, 218], [44, 207]].map(([x, y]) => `${cut(`M${x - 13} ${y - 6} H${x + 13} V${y + 7} H${x - 13} Z`, 'green')}${crayon(`M${x - 6} ${y - 5} V${y + 6} M${x + 1} ${y - 5} V${y + 6} M${x + 8} ${y - 5} V${y + 6}`, 'straw', 1.8, 0.2)}`).join('')}
    ${who('ba', 'give', 146, 246, { k: 0.72 })}${who('naTet', 'give', 252, 246, { k: 0.6, flip: true })}${who('tiTet', 'down', 312, 242, { k: 0.6 })}
    ${cut('M192 170 L206 167 L210 188 L196 191 Z', 'red')}${disc(201, 179, 4, 'yellow', FLAT)}`, { tree: 'mai' }),
  // Trung Thu: the full moon, and each child holds a lantern on a stick.
  trungthu: () => village(`${who('na', 'oneUp', 156, 246, { k: 0.66 })}${who('ti', 'otherUp', 262, 246, { k: 0.66 })}
    ${lantern('star', handOf('oneUp', 'handL', 156, 246, { k: 0.66 }), -1)}${lantern('carp', handOf('otherUp', 'handR', 262, 246, { k: 0.66 }), 1)}`, { night: true }),
  chichi: () => village(`${who('mi', 'sit', 200, 226)}${who('ti', 'sitGive', 116, 248)}${who('na', 'sitGive', 284, 248, { flip: true })}${inset('chichi', 200, 62, 42)}`),
  // The children sit on a mat with the legs to the front.
  nuna: () => village(`${SEAT_MAT}${sitters()}`),
  nunaSing: () => village(`${SEAT_MAT}${sitters()}${crayon('M192 208 q-9 22 0 42 q9 6 14 0 q7 -22 0 -42 q-7 -6 -14 0', 'purple', 4)}${note(150, 128, 'red')}${note(248, 122, 'purple')}`),
  loco: () => village(`${SQUARES}${pebble(127, 230, 6, 'ink')}${who('na', 'leg', 180, 234)}${who('ti', 'down', 352, 236, { k: 0.56 })}`),
  bitmat: () => village(`${who('na', 'up', 82, 240)}${who('mi', 'up', 326, 240)}${who('ti', 'out', 204, 250, { k: 0.66, on: blindfold('out') })}`),
  bitmatCall: () => village(`${who('na', 'up', 82, 240)}${who('mi', 'up', 326, 240)}${who('ti', 'out', 204, 250, { k: 0.66, on: blindfold('out') })}${voice(110, 160, 1)}${voice(298, 160, -1)}`),
  rongran: () => village(line(130)),
  rongranDoctor: () => village(`${line(64)}${who('thay', 'give', 318, 246, { k: 0.72, flip: true })}`),
  rongranSoi: () => village(`${line(64)}${soi(236, 246, 58)}`),
  soi: () => village(`${soi(176, 244, 124)}${who('na', 'up', 294, 244, { k: 0.66 })}`),
};

/**
 * Show a picture story, one panel after the other. Each panel has a picture and a text key.
 * @param {object} screen the game screen
 * @param {string} id the game id; the story plays one time each visit
 * @param {Array<{scene: string, key: string}>} panels
 * @param {{force?: boolean}} [opts]
 */
export function playStory(screen, id, panels, { force = false } = {}) {
  if (seen.has(id) && !force) return Promise.resolve();
  seen.add(id);
  return new Promise((resolve) => {
    let index = 0;
    let done = false;
    const pic = el('div', { class: 'story-picture' });
    const dots = el('div', { class: 'story-dots' }, panels.map(() => el('span')));
    const nextBtn = iconButton('next', 'ui.next', () => show(index + 1), 'story-next');
    const skipBtn = iconButton('play', 'ui.play', finish, 'story-skip');
    const view = el('div', { class: 'story' }, [pic, el('div', { class: 'story-actions' }, [dots, nextBtn, skipBtn])]);
    const old = [...screen.stage.childNodes];
    screen.stage.replaceChildren(view);
    onTap(pic, () => show(index + 1));
    function finish() {
      if (done) return;
      done = true;
      stopSpeech();
      screen.stage.replaceChildren(...old);
      resolve();
    }
    async function show(i) {
      if (done) return;
      if (i >= panels.length) return finish();
      index = i;
      const p = panels[i];
      pic.innerHTML = `<svg viewBox="0 0 400 260" role="img">${scenes[p.scene]()}</svg>`;
      [...dots.children].forEach((d, k) => d.classList.toggle('is-on', k === i));
      nextBtn.hidden = i === panels.length - 1;
      screen.setInstruction([p.key]);
      const finished = await speakAll([p.key]);
      if (finished && !done && index === i && i < panels.length - 1) setTimeout(() => { if (index === i) show(i + 1); }, 900);
    }
    show(0);
  });
}
