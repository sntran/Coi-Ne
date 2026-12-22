// The child of the move games: a paper puppet with joints (the rules are in js/logic/puppet.js).
// childFigure() gives a picture that does not move. puppet() gives a child that moves.

import { PAPER, cut, disc, strip, crayon, scribble } from './paper.js';
import { solve, joints, startState, springStep, idle, plant, poseAt, POSES } from '../logic/puppet.js';

export const FIGURE_BOX = '0 0 120 206';
export const FIGURE_WIDE_BOX = '-26 0 172 206';

const FLAT = { flat: true };

// Three children: Tí, Na, and Mi. Each has its own hair and clothes. The clothes go together: a child that runs and
// jumps has a T-shirt and shorts. The other people are for the picture stories. The checked scarf (khăn rằn) goes
// with long clothes only.
export const LOOKS = {
  ti: { hair: 'ti', shirt: 'yellow', trim: 'orange', pants: 'sea', shoe: 'red' },
  na: { hair: 'na', shirt: 'red', trim: 'pink', pants: 'purple', shoe: 'yellow' },
  mi: { hair: 'mi', shirt: 'green', trim: 'leaf', pants: 'orange', shoe: 'purple' },
  // The fourth friend at a table (Chia đều): the hair of Tí and other clothes.
  su: { hair: 'ti', shirt: 'deep', trim: 'blue', pants: 'brown', shoe: 'orange' },
  // New clothes for Tết: áo dài and long trousers.
  tiTet: { hair: 'ti', shirt: 'sea', trim: 'yellow', pants: 'white', shoe: 'brown', long: true, dress: true },
  naTet: { hair: 'na', shirt: 'red', trim: 'yellow', pants: 'white', shoe: 'brown', long: true, dress: true },
  // Grandmother (bà), and the old doctor (thầy thuốc) of Rồng rắn lên mây: áo bà ba and long trousers.
  ba: { hair: 'ba', shirt: 'purple', trim: 'pale', pants: 'ink', shoe: 'brown', long: true, buttons: true, scarf: 'red' },
  thay: { hair: 'thay', shirt: 'brown', trim: 'straw', pants: 'ink', shoe: 'wood', long: true, buttons: true },
};
export const KIDS = Object.freeze(['ti', 'na', 'mi']);
export const PEOPLE = Object.freeze(Object.keys(LOOKS));

const HAIR_BACK = {
  ti: '',
  na: '',
  mi: cut('M-29 20 C-33 -14 -22 -31 0 -31 C22 -31 33 -14 29 20 C22 25 14 24 10 20 L-10 20 C-14 24 -22 25 -29 20 Z', 'ink'),
  ba: disc(0, -31, 10, 'pale'),
  thay: '',
};
// The loose hair: [x, y, drawing]. It has its own joint, so it moves a little later than the head.
const bun = (side) => `${disc(side * 6, -5.5, 9.5, 'ink')}${disc(side * 0.5, -0.5, 3.4, 'yellow', FLAT)}`;
const HAIR_LOOSE = {
  ti: [[4, -27, cut('M-6 3 C-5 -8 3 -12 11 -9 C7 -8 5 -5 6 3 Z', 'ink')]],
  na: [[-15, -14, bun(-1)], [15, -14, bun(1)]],
};
const HAIR_FRONT = {
  ti: cut('M-27 -1 C-30 -20 -18 -31 -2 -30 L9 -29 C22 -26 30 -14 26.5 -1 C24 -7 21 -11 17 -13 C8 -8 -2 -9 -9 -15 C-13 -9 -21 -7 -27 -1 Z', 'ink', FLAT),
  na: cut('M-27 2 C-31 -18 -18 -30 0 -30 C18 -30 31 -18 27 2 C24 -8 18 -15 2 -17 C-10 -16 -22 -11 -27 2 Z', 'ink', FLAT),
  mi: cut('M-27 4 C-31 -18 -18 -30 0 -30 C18 -30 31 -18 27 4 C26 -3 24 -7 22 -9 L-22 -8 C-24 -6 -26 -2 -27 4 Z', 'ink', FLAT),
  ba: cut('M-27 3 C-31 -18 -18 -30 0 -30 C18 -30 31 -18 27 3 C24 -10 14 -17 0 -18 C-14 -17 -24 -10 -27 3 Z', 'pale', FLAT),
  thay: `${cut('M-27 4 C-29 -8 -25 -16 -20 -18 L-21 -4 Z M27 4 C29 -8 25 -16 20 -18 L21 -4 Z', 'white', FLAT)}${cut('M-46 -13 C-30 -20 -14 -34 0 -48 C14 -34 30 -20 46 -13 C22 -7 -22 -7 -46 -13 Z', 'straw')}${crayon('M0 -45 L-15 -12 M0 -45 L15 -12 M-22 -27 Q0 -21 22 -27', 'wood', 1.8)}`,
};

/** Crayon lines on the hair. */
const HAIR_LINES = {
  ti: crayon('M-19 -12 Q-16 -22 -6 -25 M-10 -17 Q-5 -23 4 -25', 'stone', 1.8, 0.3),
  na: crayon('M-20 -9 Q-14 -21 -3 -25 M20 -9 Q15 -20 7 -24', 'stone', 1.8, 0.3),
  mi: crayon('M-14 -12 V-24 M-5 -11 V-27 M5 -11 V-27 M14 -12 V-24', 'stone', 1.8, 0.3),
  ba: crayon('M-19 -10 Q-14 -21 -3 -25 M19 -10 Q14 -21 5 -25', 'white', 1.8, 0.3),
  thay: '',
};
/** The beard of the old doctor. */
const BEARD = { thay: cut('M-14 9 C-8 6 -4 7 0 8.6 C4 7 8 6 14 9 C13 22 7 34 0 38 C-7 34 -13 22 -14 9 Z', 'white') };

const eyes = `<g class="pp-eyes"><ellipse cx="-9.5" cy="2" rx="2.7" ry="3.5" fill="${PAPER.ink}"/><ellipse cx="9.5" cy="2" rx="2.7" ry="3.5" fill="${PAPER.ink}"/></g>`;
const MOUTHS = {
  smile: `<path d="M-6 11.5 Q0 17 6 11.5" fill="none" stroke="${PAPER.ink}" stroke-width="2.4" stroke-linecap="round"/>`,
  calm: `<path d="M-3.8 13 Q0 14.6 3.8 13" fill="none" stroke="${PAPER.ink}" stroke-width="2.4" stroke-linecap="round"/>`,
  sad: `<path d="M-5 14.5 Q0 10 5 14.5 M-14 -4.5 L-7.5 -7 M14 -4.5 L7.5 -7" fill="none" stroke="${PAPER.ink}" stroke-width="2.4" stroke-linecap="round"/>`,
  open: `<path d="M-6.5 10 Q0 11.6 6.5 10 Q6 18.6 0 18.6 Q-6 18.6 -6.5 10 Z" fill="${PAPER.ink}"/><path d="M-3.8 16.6 Q0 13.4 3.8 16.6 Q2 18.6 0 18.6 Q-2 18.6 -3.8 16.6 Z" fill="${PAPER.red}"/>`,
};

const headOf = (look, mood) => `${HAIR_BACK[look]}${disc(-26, 3, 5, 'skin')}${disc(26, 3, 5, 'skin')}
  ${cut('M-26 -2 C-26 -20 -14 -27 0 -27 C14 -27 26 -20 26 -2 C26 15 14 25 0 25 C-14 25 -26 15 -26 -2 Z', 'skin')}
  ${HAIR_FRONT[look]}${HAIR_LINES[look]}${scribble(-17, 10, 5, 3.6, 'tan', { width: 2, gap: 2.2 })}${scribble(17, 10, 5, 3.6, 'tan', { width: 2, gap: 2.2 })}
  <path d="M-1.8 6.8 Q0 8.6 1.8 6.8" fill="none" stroke="${PAPER.tan}" stroke-width="2" stroke-linecap="round"/>${BEARD[look] || ''}${eyes}<g class="pp-mouth">${MOUTHS[mood] || MOUTHS.smile}</g>`;

// Each part hangs down from its joint at (0, 0).
const torso = (c) => `${cut('M-13 -52 C-19 -51 -21 -46 -20.5 -38 L-18.5 1 C-18 5 18 5 18.5 1 L20.5 -38 C21 -46 19 -51 13 -52 C6 -49 -6 -49 -13 -52 Z', c.shirt)}
  ${c.long ? crayon(c.buttons ? 'M0 -44 V-2 M-3 -36 H3 M-3 -26 H3 M-3 -16 H3 M-3 -6 H3' : 'M0 -50 Q9 -44 15 -36', c.trim, 2.2, 0.3) : crayon('M-16 -12 H16.5 M-16.5 -21 H16.5', c.trim, 4.6, 0.5)}`;
/** The shorts or the trousers. An áo dài has two long panels over them. */
const pelvis = (c) => (c.dress ? cut('M-18.5 -6 L18.5 -6 L22 36 C10 40 -10 40 -22 36 Z', c.shirt) : cut('M-18 -6 L18 -6 L19 8 C10 12 -10 12 -19 8 Z', c.pants));
const thigh = (c) => (c.long ? cut('M-9 -4 C-9.6 8 -9 20 -8 28 C-5 32 5 32 8 28 C9 20 9.6 8 9 -4 Z', c.pants)
  : `${cut('M-6.6 -3 C-7 10 -6 20 -5.2 27 C-3.5 31 3.5 31 5.2 27 C6 20 7 10 6.6 -3 Z', 'skin')}${cut('M-9.4 -4 C-10 4 -9.6 10 -9 15 L9 14 C9.6 9 10 4 9.4 -4 Z', c.pants, FLAT)}`);
const shin = (c) => (c.long ? cut('M-8 -2 C-8.6 6 -8.4 14 -8 22 L8 22 C8.4 14 8.6 6 8 -2 C5 -6 -5 -6 -8 -2 Z', c.pants, FLAT)
  : cut('M-5.2 -2 C-6.4 6 -5.6 15 -4 25 L4 25 C5.6 15 6.4 6 5.2 -2 C3 -5 -3 -5 -5.2 -2 Z', 'skin', FLAT));
const foot = (c, side) => cut(side < 0 ? 'M5 -6 C6 0 6 4 4 6 L-13 6 C-17 5 -16 -1 -11 -2 C-8 -3 -6 -5 -5 -7 Z' : 'M-5 -6 C-6 0 -6 4 -4 6 L13 6 C17 5 16 -1 11 -2 C8 -3 6 -5 5 -7 Z', c.shoe);
const arm = (c) => (c.long ? cut('M-7 -3 C-8 8 -7 20 -6 28 C-4 32 4 32 6 28 C7 20 8 8 7 -3 C5 -8 -5 -8 -7 -3 Z', c.shirt)
  : `${cut('M-5.4 -2 C-5.8 10 -5 20 -4.4 27 C-3 30.5 3 30.5 4.4 27 C5 20 5.8 10 5.4 -2 Z', 'skin')}${cut('M-7.4 -3 C-8.6 4 -8.2 9 -7.6 14 L7.6 13 C8.2 8 8.6 4 7.4 -3 C5 -8 -5 -8 -7.4 -3 Z', c.shirt, FLAT)}`);
const forearm = (c) => `${cut('M-4.4 -1.5 C-5.4 6 -4.6 16 -3.4 27 L3.4 27 C4.6 16 5.4 6 4.4 -1.5 C3 -4.6 -3 -4.6 -4.4 -1.5 Z', 'skin', FLAT)}${c.long ? cut('M-6 -1.5 C-6.6 6 -6.6 14 -6.8 21 L6.8 21 C6.6 14 6.6 6 6 -1.5 C4 -5.4 -4 -5.4 -6 -1.5 Z', c.shirt, FLAT) : ''}`;
const hand = (side) => cut(side < 0 ? 'M-3.6 -3 C-6.4 1 -6.6 8 -3 11.4 C1 13.6 5 10.6 5.4 5.6 C8 6 9.4 3.4 7.8 1.6 C6.4 0 5 -1.6 3.6 -3 Z' : 'M3.6 -3 C6.4 1 6.6 8 3 11.4 C-1 13.6 -5 10.6 -5.4 5.6 C-8 6 -9.4 3.4 -7.8 1.6 C-6.4 0 -5 -1.6 -3.6 -3 Z', 'skin');
/** The neck and the collar, or the checked scarf (khăn rằn) of a person with long clothes. */
const neck = (c) => (c.scarf
  ? `${cut('M-13 -5 C-6 1 6 1 13 -5 L15 2 C7 9 -7 9 -15 2 Z', 'white')}${cut('M4 3 L3.4 27 L12.6 28 L11.6 2 Z', 'white')}${crayon('M-9 -2 L-10.5 4 M-3 0 L-3.6 6 M3 0 L3.6 6 M9 -2 L10.5 4 M-13 -1.4 Q0 7 13 -1.4 M4 10 L12.2 10.6 M3.7 16 L12.4 16.6 M3.5 22 L12.6 22.6', c.scarf, 1.9, 0.2)}`
  : `${cut('M-6 -8 L6 -8 L8.4 3 C4 8.6 -4 8.6 -8.4 3 Z', 'skin', FLAT)}${crayon('M-10.4 0.6 Q-7 8 0 8.4 Q7 8 10.4 0.6', c.trim, 3.4, 0.3)}`);

// From the back to the front. The hands are last, so that they can lie on the head and on the body.
const ORDER = ['thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'pelvis', 'torso', 'armL', 'armR', 'foreL', 'foreR', 'neck', 'hairL', 'hairR', 'head', 'handL', 'handR'];

const loose = (i) => (c) => HAIR_LOOSE[c.hair]?.[i]?.[2] || '';
const DRAW = {
  thighL: thigh, thighR: thigh, shinL: shin, shinR: shin, footL: (c) => foot(c, -1), footR: (c) => foot(c, 1),
  pelvis, torso, armL: arm, armR: arm, foreL: forearm, foreR: forearm, neck, hairL: loose(0), hairR: loose(1), handL: () => hand(-1), handR: () => hand(1),
};

/** The place of each part, as the text of a transform. */
function places(s, look, air = false) {
  const j = joints(s);
  const put = (p, turn, size = '') => `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${turn.toFixed(2)})${size}`;
  const head = put(j.head, s.lean + s.head);
  // The loose hair goes with the head, and it turns a little more.
  const hair = (i) => {
    const at = HAIR_LOOSE[LOOKS[look].hair]?.[i];
    return at ? `${head} translate(${at[0]} ${at[1]}) rotate(${(s.tail * 0.5).toFixed(2)})` : head;
  };
  // The feet stand flat. In the air, the toes point down.
  const toe = air ? 26 : 0;
  return {
    pelvis: put(j.hip, s.lean), torso: put(j.hip, s.lean, ` scale(${(1 + 0.12 * s.fold).toFixed(3)} ${j.k.toFixed(3)})`),
    neck: put({ x: j.neck.x, y: j.neck.y + 1 }, s.lean), head, hairL: hair(0), hairR: hair(1),
    armL: put(j.shoulderL, s.armL), armR: put(j.shoulderR, s.armR), foreL: put(j.elbowL, s.foreL), foreR: put(j.elbowR, s.foreR),
    handL: put(j.handL, s.foreL + s.palmL), handR: put(j.handR, s.foreR - s.palmR),
    thighL: put(j.hipL, s.thighL), thighR: put(j.hipR, s.thighR), shinL: put(j.kneeL, s.shinL), shinR: put(j.kneeR, s.shinR),
    footL: put(j.footL, toe), footR: put(j.footR, -toe),
  };
}

/** The picture of a child from the angles of its joints, as SVG content. */
export function stateFigure(state, look = 'ti', mood = 'smile') {
  const c = LOOKS[look];
  const at = places(state, look);
  return `<g class="bp-child">${ORDER.map((part) => `<g data-part-of="${part}" transform="${at[part]}">${part === 'head' ? headOf(c.hair, mood) : DRAW[part](c)}</g>`).join('')}</g>`;
}

/**
 * The picture of a child in a pose, as SVG content.
 * @param {string} pose a name from POSES: down, up, out, head, hips, oneUp, knees, leg, ...
 * @param {string} look a name from PEOPLE
 */
export const childFigure = (pose = 'down', look = 'ti') => stateFigure({ ...solve(pose), tail: 0 }, look, POSES[pose]?.mood);

/** The head of a child, for small pictures. (x, y): the middle of the head; r: half of its width. */
export const childHead = ({ x = 0, y = 0, r = 26, look = 'ti', mood = 'smile', turn = 0 } = {}) => (
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${(r / 26).toFixed(3)})">${(HAIR_LOOSE[LOOKS[look].hair] || []).map(([hx, hy, body]) => `<g transform="translate(${hx} ${hy})">${body}</g>`).join('')}${headOf(LOOKS[look].hair, mood)}</g>`);

/** The head and the shoulders of a child, as an SVG picture. */
export const kidFace = (look = 'ti', mood = 'smile') => `<svg viewBox="-34 -42 68 84" aria-hidden="true">
  ${cut('M-27 43 C-28 27 -17 20 0 20 C17 20 28 27 27 43 Z', LOOKS[look].shirt)}${crayon('M-9 22 Q0 31 9 22', LOOKS[look].trim, 3, 0.3)}
  ${childHead({ x: 0, y: -1, r: 26, look, mood })}</svg>`;

/** A small child that stands, for a game with many children: a large head and a short body. An SVG picture. */
export function kidSmall(look = 'ti', mood = 'smile') {
  const c = LOOKS[look];
  const leg = (x) => (c.long ? cut(`M${x - 7} 36 L${x + 7} 36 L${x + 6} 60 L${x - 6} 60 Z`, c.pants)
    : `${cut(`M${x - 4} 40 L${x + 4} 40 L${x + 3.5} 60 L${x - 3.5} 60 Z`, 'skin')}${cut(`M${x - 7.5} 34 L${x + 7.5} 34 L${x + 7} 47 L${x - 7} 47 Z`, c.pants, { flat: true })}`);
  return `<svg viewBox="-38 -48 76 116" aria-hidden="true">
    ${strip('M-14 21 L-28 33', c.long ? c.shirt : 'skin', c.long ? 10 : 7.5)}${strip('M14 21 L28 33', c.long ? c.shirt : 'skin', c.long ? 10 : 7.5)}
    ${leg(-8.5)}${leg(8.5)}${disc(-11, 62, 8, c.shoe, { ry: 4.6 })}${disc(11, 62, 8, c.shoe, { ry: 4.6 })}
    ${cut('M-14 12 L14 12 L18 42 L-18 42 Z', c.shirt)}${crayon(c.buttons ? 'M0 18 V40 M-3 24 H3 M-3 33 H3' : 'M-13 33 H13', c.trim, 3.4, 0.4)}
    ${childHead({ x: 0, y: -8, r: 24, look, mood })}</svg>`;
}

/** A hand of a child, open or closed, as an SVG picture. */
export const kidHand = (open = false) => `<svg viewBox="0 0 80 80" aria-hidden="true">${open
  ? `${cut('M16 48 C6 32 18 22 28 37 L28 17 C28 6 40 6 41 17 L42 13 C43 3 54 4 53 15 L54 19 C56 9 66 11 64 21 L62 50 C61 67 51 75 38 75 C25 75 20 63 16 48 Z', 'skin')}${crayon('M41 22 V34 M53 21 L52 34 M29 42 Q38 47 50 43', 'tan', 2.4, 0.4)}`
  : `${cut('M12 41 C11 23 24 12 42 12 C59 12 71 24 70 41 C70 61 57 71 40 71 C23 71 12 59 12 41 Z', 'skin')}${crayon('M26 32 q8 -7 16 0 M43 32 q8 -7 15 1 M20 46 q8 5 17 1 q6 -4 2 -9', 'tan', 2.8, 0.4)}`}</svg>`;

// The places of the parts of the body that the child names: [part of the puppet, x, y, radius].
const SPOTS = {
  head: [['head', 0, -20, 15]],
  ears: [['head', -27, 3, 8], ['head', 27, 3, 8]],
  nose: [['head', 0, 7, 7]],
  shoulders: [['torso', -17, -46, 10], ['torso', 17, -46, 10]],
  tummy: [['torso', 0, -22, 14]],
  knees: [['shinL', 0, 0, 10], ['shinR', 0, 0, 10]],
  toes: [['footL', -5, 1, 10], ['footR', 5, 1, 10]],
  up: [['handL', 0, 4, 11], ['handR', 0, 4, 11]],
};
export const SPOT_NAMES = Object.freeze(Object.keys(SPOTS));

const quiet = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// A child with joints slower than this (in degrees each second) stands and only breathes.
const CALM = 20;

/**
 * A child that moves. It moves only while it is on the page and in the view.
 * @param {{look?: 'ti'|'na', box?: string, pose?: string}} options
 * @returns {{node: SVGElement, to: Function, play: Function, show: Function, dance: Function, spots: Function}}
 *   to(pose, still): go to a pose and stay in it, still: like a statue. The pose is a name, or an object as in POSES;
 *   play(move): make a move from MOVES (or go to a pose for a short time), then come back;
 *   show(pose): go to the pose and back, again and again, to show a child what to do;
 *   dance(on): dance until dance(false);
 *   hands(): the places of the two hands now, in the box of the picture;
 *   spots(name, grow, attributes): circles on a part of the body, which move with it
 */
export function puppet({ look = 'ti', box = FIGURE_BOX, pose = 'down' } = {}) {
  const holder = document.createElement('div');
  holder.innerHTML = `<svg viewBox="${box}" class="bp-figure" aria-hidden="true">${childFigure(pose, look)}</svg>`;
  const node = holder.firstElementChild;
  const parts = Object.fromEntries(ORDER.map((name) => [name, node.querySelector(`[data-part-of="${name}"]`)]));
  const mouth = node.querySelector('.pp-mouth');
  const eyesNode = node.querySelector('.pp-eyes');
  const state = startState(pose);
  let base = pose;
  let move = null;
  let moveAt = 0;
  let dancing = false;
  let still = false;
  let showing = '';
  let showAt = 0;
  const marks = [];
  let mood = '';
  let last = 0;
  let shown = false;
  // Two children do not breathe and blink at the same time.
  const offset = Math.random() * 6;
  let blinkAt = 1 + Math.random() * 3;
  let blinks = false;

  let drawnAt = 0;
  const drawn = {};
  function draw(air) {
    const at = places(state.now, look, air);
    for (const name of ORDER) {
      if (drawn[name] === at[name]) continue;
      drawn[name] = at[name];
      parts[name].setAttribute('transform', at[name]);
    }
    for (const m of marks) m.node.setAttribute('transform', at[m.part]);
  }

  function setMood(next) {
    if (next === mood) return;
    mood = next;
    mouth.innerHTML = MOUTHS[next] || MOUTHS.smile;
  }

  function step(ms) {
    // The movement ends when the child leaves the page.
    if (shown && !node.isConnected) return;
    requestAnimationFrame(step);
    if (!node.isConnected) return;
    shown = true;
    const now = ms / 1000;
    const seconds = last ? Math.min(0.1, now - last) : 0;
    last = now;
    let name = base;
    if (move) {
      const r = poseAt(move, now - moveAt);
      name = r.done ? base : r.pose;
      if (r.done) move = null;
    } else if (dancing) name = Math.floor(now / 0.5) % 2 ? 'danceA' : 'danceB';
    else if (showing) name = (now - showAt) % 2.6 < 1.7 ? showing : 'down';
    let target = solve(name);
    // On each beat of the dance, the body goes down and up.
    if (dancing && !move) target = plant({ ...target, y: target.y + 5 * Math.abs(Math.sin(now * Math.PI * 2)) }, name);
    else target = plant(idle(target, now + offset, still ? 0.12 : move ? 0.3 : 1), name);
    const air = name === 'jump' || name === 'bump';
    if (air) Object.assign(target, solve(name));
    springStep(state, target, seconds);
    // The breath is slow: 20 pictures each second are sufficient for it. The camera tracker needs the time.
    const calm = !air && Object.values(state.speed).every((v) => Math.abs(v) < CALM);
    if (!calm || now - drawnAt > 0.045) {
      drawnAt = now;
      draw(air);
    }
    setMood((POSES[name] || name).mood || 'smile');
    const t = now + offset;
    if (t > blinkAt + 0.13) blinkAt = t + 2 + Math.random() * 3.5;
    if ((t > blinkAt) !== blinks) {
      blinks = !blinks;
      eyesNode.setAttribute('transform', blinks ? 'translate(0 1.8) scale(1 0.12)' : '');
    }
  }

  setMood(POSES[pose]?.mood || 'smile');
  if (!quiet()) requestAnimationFrame(step);

  /** With less motion, the child goes to the pose at once. */
  const jumpTo = (name) => {
    Object.assign(state.now, solve(name));
    draw(false);
    setMood(POSES[name]?.mood || 'smile');
  };
  let timer = 0;
  return {
    node,
    to(name, statue = false) {
      base = name;
      move = null;
      showing = '';
      dancing = false;
      still = statue;
      if (quiet()) jumpTo(name);
    },
    play(name) {
      move = name;
      moveAt = performance.now() / 1000;
      if (!quiet()) return;
      jumpTo({ jump: 'up', duck: 'duck', kick: 'kick', bump: 'up', hitLeft: 'oneUp', hitRight: 'otherUp', cheer: 'up' }[name] || name);
      clearTimeout(timer);
      timer = setTimeout(() => jumpTo(base), 500);
    },
    show(name) {
      showing = name;
      showAt = performance.now() / 1000;
      if (quiet()) jumpTo(name);
    },
    dance(on) {
      dancing = on;
    },
    hands() {
      const j = joints(state.now);
      return [j.handL, j.handR];
    },
    spots(name, grow, attributes) {
      return SPOTS[name].map(([part, x, y, r]) => {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        for (const [key, value] of Object.entries({ cx: x, cy: y, r: r + grow, ...attributes })) circle.setAttribute(key, String(value));
        g.append(circle);
        node.append(g);
        marks.push({ part, node: g });
        draw(false);
        return circle;
      });
    },
  };
}
