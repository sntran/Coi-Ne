// The head of a child, for all the pictures of children: a round head, big bright eyes, and soft
// hair. One drawing for all the games, so that the children look the same everywhere.

export const LINE = '#5a3a42'; // the soft dark line around the pictures
export const HAIR = '#43303a';
export const SKIN = '#ffd9b8';
export const SKIN_SHADE = '#f0b48c';

const RIBBON = '#ff7fa8';

// The hair behind the head, and the hair on the head. The head has a radius of 20.
const HAIRS = {
  short: {
    back: '',
    front: `<path d="M-20.5 1 C-24.5 -20 -11 -26.5 1 -25.5 C14 -26.5 24 -18 20.5 1 C19 -6 16 -10.5 12 -12.5 C5 -7.5 -5 -8 -10 -13 C-14 -10.5 -18.5 -6 -20.5 1 Z" fill="${HAIR}"/>
      <path d="M-2 -25 Q0 -31 6 -30 Q3 -28 4 -24.5 Z" fill="${HAIR}"/>`,
  },
  bob: {
    back: `<path d="M-22 13 C-28 -10 -21 -27 0 -27 C21 -27 28 -10 22 13 C20 18 13 17 12 12 H-12 C-13 17 -20 18 -22 13 Z" fill="${HAIR}"/>`,
    front: `<path d="M-20 3 C-22 -18 -12 -25.5 0 -25.5 C12 -25.5 22 -18 20 3 C18.5 -4 17 -8 14.5 -10.5 Q0 -6 -14.5 -10.5 C-17 -8 -18.5 -4 -20 3 Z" fill="${HAIR}"/>
      <path d="M12 -19 l6 -4 l0.5 7 z M19 -16 l6 1 l-5 4.5 z" fill="${RIBBON}"/><circle cx="18" cy="-16" r="2" fill="#ffd166"/>`,
  },
  buns: {
    back: `<circle cx="-16" cy="-21" r="8.5" fill="${HAIR}"/><circle cx="16" cy="-21" r="8.5" fill="${HAIR}"/>
      <path d="M-20 -25 q3 -3 6 -2 M12 -25 q3 -3 6 -2" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.35"/>`,
    front: `<path d="M-20.5 1 C-23.5 -18 -12 -25.5 0 -25.5 C12 -25.5 23.5 -18 20.5 1 C19.5 -6 16 -11 0 -13.5 C-16 -11 -19.5 -6 -20.5 1 Z" fill="${HAIR}"/>
      <circle cx="-12.5" cy="-17.5" r="2.6" fill="${RIBBON}"/><circle cx="12.5" cy="-17.5" r="2.6" fill="${RIBBON}"/>`,
  },
  none: { back: '', front: '' },
};

const eye = (x, y = 3.5, k = 1) => `<g class="kid-eye"><ellipse cx="${x}" cy="${y}" rx="${3.3 * k}" ry="${4.3 * k}" fill="${HAIR}"/>
  <circle cx="${x - 1}" cy="${y - 1.6}" r="${1.4 * k}" fill="#fff"/><circle cx="${x + 1.2}" cy="${y + 1.8}" r="${0.7 * k}" fill="#fff"/></g>`;
const line = (d, w = 2.2) => `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const OPEN_MOUTH = '<path d="M-4.8 8.6 Q0 10 4.8 8.6 Q4.2 15 0 15 Q-4.2 15 -4.8 8.6 Z" fill="#a83a48"/><path d="M-2.8 13.4 Q0 11 2.8 13.4 Q1.6 15 0 15 Q-1.6 15 -2.8 13.4 Z" fill="#ff9aa8"/>';

const FACES = {
  smile: `${eye(-7.8)}${eye(7.8)}${OPEN_MOUTH}`,
  calm: `${eye(-7.8)}${eye(7.8)}${line('M-4 10.5 Q0 13.5 4 10.5')}`,
  happy: `${line('M-11 4.5 q3.2 -5 6.4 0', 2.6)}${line('M4.6 4.5 q3.2 -5 6.4 0', 2.6)}${OPEN_MOUTH}`,
  wait: `${eye(-7.8)}${eye(7.8)}${line('M-3.4 11.5 H3.4')}`,
  sad: `${eye(-7.8, 4.5, 0.92)}${eye(7.8, 4.5, 0.92)}${line('M-4 13 Q0 9.5 4 13')}${line('M-12 -2.5 L-6.5 -4.5')}${line('M12 -2.5 L6.5 -4.5')}
    <path d="M-12.5 8 q-3 5 0 7 q3 -2 0 -7 z" fill="#8ad6fb"/>`,
  blind: OPEN_MOUTH,
};

/**
 * The head of a child, as SVG content.
 * @param {{x?: number, y?: number, r?: number, hair?: 'short'|'bob'|'buns'|'none', mood?: string}} options
 *   x, y: the middle of the head; r: its radius; mood: smile, calm, happy, wait, sad, or blind (no eyes)
 */
export function kidHead({ x = 0, y = 0, r = 20, hair = 'short', mood = 'smile' } = {}) {
  const h = HAIRS[hair] || HAIRS.short;
  return `<g transform="translate(${x} ${y}) scale(${r / 20})" class="kid-head">
    ${h.back}
    <circle cx="-19.5" cy="4" r="4.6" fill="${SKIN}" stroke="${LINE}" stroke-width="2"/><circle cx="19.5" cy="4" r="4.6" fill="${SKIN}" stroke="${LINE}" stroke-width="2"/>
    <ellipse cx="0" cy="0" rx="20" ry="18.8" fill="${SKIN}" stroke="${LINE}" stroke-width="2.2"/>
    <path d="M-15 11 Q0 24 15 11 Q9 18.2 0 18.2 Q-9 18.2 -15 11 Z" fill="${SKIN_SHADE}" opacity="0.45"/>
    <ellipse cx="-13" cy="8.6" rx="3.9" ry="2.5" fill="#ff8f9f" opacity="0.6"/><ellipse cx="13" cy="8.6" rx="3.9" ry="2.5" fill="#ff8f9f" opacity="0.6"/>
    ${h.front}
    ${hair === 'none' ? '' : '<path d="M-12 -17.5 Q-5 -22.5 4 -21.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.35"/>'}
    ${FACES[mood] || FACES.smile}
  </g>`;
}

/** The head and the shoulders of a child, as an SVG picture. */
export const kidBust = ({ shirt, hair, mood = 'smile' }) => `<svg viewBox="-30 -39 60 79" aria-hidden="true">
    <path d="M-26 40 Q-26 20 0 20 Q26 20 26 40 Z" fill="${shirt}" stroke="${LINE}" stroke-width="3"/>
    ${kidHead({ x: 0, y: -4, r: 22, hair, mood })}
  </svg>`;
/** The children that play against the child. Sỏi is a pebble with no hands, so a game with hands is with them. */
export const TI = Object.freeze({ shirt: '#f2a93b', hair: 'short' });
export const NA = Object.freeze({ shirt: '#ee5a52', hair: 'buns' });

/** A hand of a child. A closed hand is a fist. */
export function handMarkup(open = false) {
  const shape = open
    ? 'M16 46 C8 30 20 22 28 36 L29 16 C29 6 40 6 41 16 L42 12 C43 3 53 4 52 14 L53 17 C55 8 64 10 63 19 L61 49 C61 66 51 74 38 74 C25 74 20 62 16 46 Z'
    : 'M12 40 C12 22 24 12 42 12 C58 12 70 24 70 40 C70 60 57 70 40 70 C23 70 12 58 12 40 Z';
  const folds = open ? 'M29 38 Q38 44 50 40' : 'M26 30 q8 -7 16 0 M43 30 q8 -7 15 1 M22 45 q6 4 13 1';
  return `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="${shape}" fill="${SKIN}" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
    <path d="${folds}" fill="none" stroke="${SKIN_SHADE}" stroke-width="3.4" stroke-linecap="round"/></svg>`;
}
