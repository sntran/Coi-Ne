// The picture of a child for the move games, in different shapes (SVG, viewBox 0 0 120 206).
// The arms out go past the sides: show the picture with the wider box FIGURE_WIDE_BOX.

export const INK = '#3b2a2a';
export const SKIN = '#f6c9a0';
export const FIGURE_BOX = '0 0 120 206';
export const FIGURE_WIDE_BOX = '-26 0 172 206';

// The arms of each shape: a path from each shoulder (40, 70) and (80, 70), and the place of each hand.
const ARMS = {
  down: { paths: ['M40 70 Q29 92 30 116', 'M80 70 Q91 92 90 116'], hands: [[30, 118], [90, 118]] },
  up: { paths: ['M40 70 Q30 44 24 14', 'M80 70 Q90 44 96 14'], hands: [[24, 12], [96, 12]] },
  out: { paths: ['M40 70 Q18 66 -4 62', 'M80 70 Q102 66 124 62'], hands: [[-6, 62], [126, 62]] },
  head: { paths: ['M40 70 Q6 44 46 12', 'M80 70 Q114 44 74 12'], hands: [[47, 11], [73, 11]] },
  hips: { paths: ['M40 70 Q12 92 38 112', 'M80 70 Q108 92 82 112'], hands: [[38, 113], [82, 113]] },
  oneUp: { paths: ['M40 70 Q30 44 24 14', 'M80 70 Q91 92 90 116'], hands: [[24, 12], [90, 118]] },
  knees: { paths: ['M40 70 Q34 116 47 152', 'M80 70 Q86 116 73 152'], hands: [[47, 154], [73, 154]] },
};

/**
 * The picture of a child.
 * @param {string} shape down, up, out, head, hips, oneUp, knees, or leg (one leg up, the arms out)
 * @returns {string} the SVG content
 */
export function childFigure(shape = 'down') {
  const arms = ARMS[shape] || (shape === 'leg' ? ARMS.out : ARMS.down);
  // On one leg, the right leg (on the right of the picture) is up, with the knee to the side.
  const legs = shape === 'leg'
    ? `<path d="M50 128 L48 186 M70 128 L88 150 L74 164" stroke="${SKIN}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <circle cx="48" cy="158" r="5.5" fill="#eab48a"/><circle cx="88" cy="150" r="5.5" fill="#eab48a"/>
    <ellipse cx="44" cy="192" rx="11" ry="6.5" fill="#e0463c" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="72" cy="168" rx="11" ry="6.5" fill="#e0463c" stroke="${INK}" stroke-width="2"/>`
    : `<path d="M50 128 L48 186 M70 128 L72 186" stroke="${SKIN}" stroke-width="12" stroke-linecap="round" fill="none"/>
    <circle cx="48" cy="158" r="5.5" fill="#eab48a"/><circle cx="72" cy="158" r="5.5" fill="#eab48a"/>
    <ellipse cx="44" cy="192" rx="11" ry="6.5" fill="#e0463c" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="76" cy="192" rx="11" ry="6.5" fill="#e0463c" stroke="${INK}" stroke-width="2"/>`;
  const armPaths = arms.paths.map((d) => `<path d="${d}" />`).join('');
  const hands = arms.hands.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.5"/>`).join('');
  const armGroup = `<g stroke="${SKIN}" stroke-width="10" stroke-linecap="round" fill="none">${armPaths}</g>`;
  const handGroup = `<g fill="${SKIN}" stroke="${INK}" stroke-width="1.5">${hands}</g>`;
  // Hands on the body go over the shirt. Arms to the head go behind the head, and the hands over it.
  const onBody = ['head', 'hips', 'knees'].includes(shape);
  const head = shape === 'head';
  return `<g class="bp-child">
    ${legs}
    <path d="M38 112 H82 L84 138 H65 L60 126 L55 138 H36 Z" fill="#3d6fd8" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    ${head ? '' : armGroup}${onBody ? '' : handGroup}
    <path d="M37 64 Q60 55 83 64 L85 116 H35 Z" fill="#ffb238" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="60" cy="98" r="2.2" fill="${INK}" opacity="0.5"/>
    ${head ? armGroup : ''}${onBody && !head ? handGroup : ''}
    <rect x="54" y="52" width="12" height="10" fill="${SKIN}"/>
    <circle cx="35" cy="39" r="6.5" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>
    <circle cx="85" cy="39" r="6.5" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>
    <circle cx="60" cy="36" r="24" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>
    <path d="M36 33 Q36 10 60 10 Q84 10 84 33 Q76 20 60 21 Q46 20 36 33 Z" fill="${INK}"/>
    <circle cx="51" cy="35" r="2.6" fill="${INK}"/><circle cx="69" cy="35" r="2.6" fill="${INK}"/>
    <path d="M58 39 q2 4 4 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <path d="M52 47 q8 6 16 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="45" cy="44" r="3.5" fill="#f5a3b5" opacity="0.7"/><circle cx="75" cy="44" r="3.5" fill="#f5a3b5" opacity="0.7"/>
    ${head ? handGroup : ''}
  </g>`;
}
