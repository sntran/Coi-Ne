// The child of the move games: a paper puppet with joints (the rules are in js/logic/puppet.js).
// childFigure() gives a picture that does not move. puppet() gives a child that moves.

import { PAPER, cut, disc, crayon, scribble } from './paper.js';
import { solve, joints, startState, springStep, idle, plant, poseAt, POSES } from '../logic/puppet.js';

export const FIGURE_BOX = '0 0 120 206';
export const FIGURE_WIDE_BOX = '-26 0 172 206';

const FLAT = { flat: true };

// Three children: Tí, Na, and Mi. Each has its own hair and clothes.
const LOOKS = {
  ti: { shirt: 'yellow', trim: 'orange', pants: 'sea', shoe: 'red', scarf: 'red' },
  na: { shirt: 'red', trim: 'pink', pants: 'purple', shoe: 'yellow', scarf: 'sea' },
  mi: { shirt: 'green', trim: 'leaf', pants: 'orange', shoe: 'purple', scarf: 'red' },
};
export const KIDS = Object.freeze(Object.keys(LOOKS));

const HAIR_BACK = {
  ti: '',
  na: `${disc(-21, -19, 9.5, 'ink')}${disc(21, -20, 9.5, 'ink')}${disc(-15, -14, 3.4, 'yellow', FLAT)}${disc(15, -15, 3.4, 'yellow', FLAT)}`,
  mi: cut('M-29 20 C-33 -14 -22 -31 0 -31 C22 -31 33 -14 29 20 C22 25 14 24 10 20 L-10 20 C-14 24 -22 25 -29 20 Z', 'ink'),
};
const HAIR_FRONT = {
  ti: cut('M-27 -1 C-30 -20 -18 -31 -2 -30 C1 -36 8 -37 13 -34 C10 -33 9 -31 9 -29 C22 -26 30 -14 26.5 -1 C24 -7 21 -11 17 -13 C8 -8 -2 -9 -9 -15 C-13 -9 -21 -7 -27 -1 Z', 'ink', FLAT),
  na: cut('M-27 2 C-31 -18 -18 -30 0 -30 C18 -30 31 -18 27 2 C24 -8 18 -15 2 -17 C-10 -16 -22 -11 -27 2 Z', 'ink', FLAT),
  mi: cut('M-27 4 C-31 -18 -18 -30 0 -30 C18 -30 31 -18 27 4 C26 -3 24 -7 22 -9 L-22 -8 C-24 -6 -26 -2 -27 4 Z', 'ink', FLAT),
};

/** Crayon lines on the hair. */
const HAIR_LINES = {
  ti: crayon('M-19 -12 Q-16 -22 -6 -25 M-10 -17 Q-5 -23 4 -25', 'stone', 1.8, 0.3),
  na: crayon('M-20 -9 Q-14 -21 -3 -25 M20 -9 Q15 -20 7 -24', 'stone', 1.8, 0.3),
  mi: crayon('M-14 -12 V-24 M-5 -11 V-27 M5 -11 V-27 M14 -12 V-24', 'stone', 1.8, 0.3),
};

const eyes = `<g class="pp-eyes"><ellipse cx="-9.5" cy="2" rx="2.7" ry="3.5" fill="${PAPER.ink}"/><ellipse cx="9.5" cy="2" rx="2.7" ry="3.5" fill="${PAPER.ink}"/></g>`;
const MOUTHS = {
  smile: `<path d="M-6 11.5 Q0 17 6 11.5" fill="none" stroke="${PAPER.ink}" stroke-width="2.4" stroke-linecap="round"/>`,
  calm: `<path d="M-3.8 13 Q0 14.6 3.8 13" fill="none" stroke="${PAPER.ink}" stroke-width="2.4" stroke-linecap="round"/>`,
  sad: `<path d="M-5 14.5 Q0 10 5 14.5 M-14 -4.5 L-7.5 -7 M14 -4.5 L7.5 -7" fill="none" stroke="${PAPER.ink}" stroke-width="2.4" stroke-linecap="round"/>`,
  open: `<path d="M-6.5 10 Q0 11.6 6.5 10 Q6 18.6 0 18.6 Q-6 18.6 -6.5 10 Z" fill="${PAPER.ink}"/><path d="M-3.8 16.6 Q0 13.4 3.8 16.6 Q2 18.6 0 18.6 Q-2 18.6 -3.8 16.6 Z" fill="${PAPER.red}"/>`,
};

const head = (look, mood) => `${HAIR_BACK[look]}${disc(-26, 3, 5, 'skin')}${disc(26, 3, 5, 'skin')}
  ${cut('M-26 -2 C-26 -20 -14 -27 0 -27 C14 -27 26 -20 26 -2 C26 15 14 25 0 25 C-14 25 -26 15 -26 -2 Z', 'skin')}
  ${HAIR_FRONT[look]}${HAIR_LINES[look]}${scribble(-17, 10, 5, 3.6, 'tan', { width: 2, gap: 2.2 })}${scribble(17, 10, 5, 3.6, 'tan', { width: 2, gap: 2.2 })}
  <path d="M-1.8 6.8 Q0 8.6 1.8 6.8" fill="none" stroke="${PAPER.tan}" stroke-width="2" stroke-linecap="round"/>${eyes}<g class="pp-mouth">${MOUTHS[mood] || MOUTHS.smile}</g>`;

// Each part hangs down from its joint at (0, 0).
const torso = (c) => `${cut('M-13 -52 C-19 -51 -21 -46 -20.5 -38 L-18.5 1 C-18 5 18 5 18.5 1 L20.5 -38 C21 -46 19 -51 13 -52 C6 -49 -6 -49 -13 -52 Z', c.shirt)}
  ${crayon('M-16 -12 H16.5 M-16.5 -21 H16.5', c.trim, 4.6, 0.5)}`;
const pelvis = (c) => cut('M-18 -6 L18 -6 L19 8 C10 12 -10 12 -19 8 Z', c.pants);
const thigh = (c) => `${cut('M-6.6 -3 C-7 10 -6 20 -5.2 27 C-3.5 31 3.5 31 5.2 27 C6 20 7 10 6.6 -3 Z', 'skin')}${cut('M-9.4 -4 C-10 4 -9.6 10 -9 15 L9 14 C9.6 9 10 4 9.4 -4 Z', c.pants, FLAT)}`;
const shin = () => cut('M-5.2 -2 C-6.4 6 -5.6 15 -4 25 L4 25 C5.6 15 6.4 6 5.2 -2 C3 -5 -3 -5 -5.2 -2 Z', 'skin', FLAT);
const foot = (c, side) => cut(side < 0 ? 'M5 -6 C6 0 6 4 4 6 L-13 6 C-17 5 -16 -1 -11 -2 C-8 -3 -6 -5 -5 -7 Z' : 'M-5 -6 C-6 0 -6 4 -4 6 L13 6 C17 5 16 -1 11 -2 C8 -3 6 -5 5 -7 Z', c.shoe);
const arm = (c) => `${cut('M-5.4 -2 C-5.8 10 -5 20 -4.4 27 C-3 30.5 3 30.5 4.4 27 C5 20 5.8 10 5.4 -2 Z', 'skin')}${cut('M-7.4 -3 C-8.6 4 -8.2 9 -7.6 14 L7.6 13 C8.2 8 8.6 4 7.4 -3 C5 -8 -5 -8 -7.4 -3 Z', c.shirt, FLAT)}`;
const forearm = () => cut('M-4.4 -1.5 C-5.4 6 -4.6 16 -3.4 27 L3.4 27 C4.6 16 5.4 6 4.4 -1.5 C3 -4.6 -3 -4.6 -4.4 -1.5 Z', 'skin', FLAT);
const hand = (side) => cut(side < 0 ? 'M-3.6 -3 C-6.4 1 -6.6 8 -3 11.4 C1 13.6 5 10.6 5.4 5.6 C8 6 9.4 3.4 7.8 1.6 C6.4 0 5 -1.6 3.6 -3 Z' : 'M3.6 -3 C6.4 1 6.6 8 3 11.4 C-1 13.6 -5 10.6 -5.4 5.6 C-8 6 -9.4 3.4 -7.8 1.6 C-6.4 0 -5 -1.6 -3.6 -3 Z', 'skin');
/** The lines of the checked scarf (khăn rằn). */
const lines = (d, color) => crayon(d, color, 1.9, 0.2);
const scarf = (c) => `${cut('M-13 -5 C-6 1 6 1 13 -5 L15 2 C7 9 -7 9 -15 2 Z', 'white')}${lines('M-9 -2 L-10.5 4 M-3 0 L-3.6 6 M3 0 L3.6 6 M9 -2 L10.5 4 M-13 -1.4 Q0 7 13 -1.4', c.scarf)}`;
const tail = (c) => `${cut('M-3.6 -2 L-4.6 22 L4.6 23 L3.6 -2 Z', 'white')}${lines('M-4 5 L4 5.6 M-4.3 11 L4.2 11.6 M-4.5 17 L4.4 17.6', c.scarf)}`;

// From the back to the front. The hands are last, so that they can lie on the head and on the body.
const ORDER = ['thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'pelvis', 'torso', 'armL', 'armR', 'foreL', 'foreR', 'scarf', 'tail', 'head', 'handL', 'handR'];

const DRAW = {
  thighL: thigh, thighR: thigh, shinL: shin, shinR: shin, footL: (c) => foot(c, -1), footR: (c) => foot(c, 1),
  pelvis, torso, armL: arm, armR: arm, foreL: forearm, foreR: forearm, scarf, tail, handL: () => hand(-1), handR: () => hand(1),
};

/** The place of each part, as the text of a transform. */
function places(s, air = false) {
  const j = joints(s);
  const put = (p, turn, size = '') => `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${turn.toFixed(2)})${size}`;
  const low = { x: j.neck.x, y: j.neck.y + 1 };
  // The feet stand flat. In the air, the toes point down.
  const toe = air ? 26 : 0;
  return {
    pelvis: put(j.hip, s.lean), torso: put(j.hip, s.lean, ` scale(${(1 + 0.12 * s.fold).toFixed(3)} ${j.k.toFixed(3)})`),
    scarf: put(low, s.lean), tail: put({ x: low.x + 8, y: low.y + 3 }, s.lean + s.tail),
    head: put(j.head, s.lean + s.head),
    armL: put(j.shoulderL, s.armL), armR: put(j.shoulderR, s.armR), foreL: put(j.elbowL, s.foreL), foreR: put(j.elbowR, s.foreR),
    handL: put(j.handL, s.foreL + s.palmL), handR: put(j.handR, s.foreR - s.palmR),
    thighL: put(j.hipL, s.thighL), thighR: put(j.hipR, s.thighR), shinL: put(j.kneeL, s.shinL), shinR: put(j.kneeR, s.shinR),
    footL: put(j.footL, toe), footR: put(j.footR, -toe),
  };
}

/** The picture of a child from the angles of its joints, as SVG content. */
export function stateFigure(state, look = 'ti', mood = 'smile') {
  const c = LOOKS[look] || LOOKS.ti;
  const at = places(state);
  return `<g class="bp-child">${ORDER.map((part) => `<g data-part-of="${part}" transform="${at[part]}">${part === 'head' ? head(look, mood) : DRAW[part](c)}</g>`).join('')}</g>`;
}

/**
 * The picture of a child in a pose, as SVG content.
 * @param {string} pose a name from POSES: down, up, out, head, hips, oneUp, knees, leg, ...
 * @param {'ti'|'na'} look which child
 */
export const childFigure = (pose = 'down', look = 'ti') => stateFigure({ ...solve(pose), tail: 0 }, look, POSES[pose]?.mood);

/** The head of a child, for small pictures. (x, y): the middle of the head; r: half of its width. */
export const childHead = ({ x = 0, y = 0, r = 26, look = 'ti', mood = 'smile', turn = 0 } = {}) => (
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${(r / 26).toFixed(3)})">${head(look, mood)}</g>`);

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
 *   to(pose, still): go to a pose and stay in it, still: like a statue;
 *   play(move): make a move from MOVES (or go to a pose for a short time), then come back;
 *   show(pose): go to the pose and back, again and again, to show a child what to do;
 *   dance(on): dance until dance(false);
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
    const at = places(state.now, air);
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
    setMood(POSES[name]?.mood || 'smile');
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
