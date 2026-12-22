// Sỏi, the pebble. An original SVG drawing with a few expressions.

const BODY = '#b4c3da';
const BODY_LIGHT = '#cfdaea';
const BODY_DARK = '#8595b3';
const LINE = '#5f6d8c';
const INK = '#3d2f3a';

const eye = (x, y, k = 1) => `<g class="soi-eye"><ellipse cx="${x}" cy="${y}" rx="${8.2 * k}" ry="${10 * k}" fill="${INK}"/>
  <ellipse cx="${x}" cy="${y + 4.6 * k}" rx="${5 * k}" ry="${3.6 * k}" fill="#6f5a78" opacity="0.8"/>
  <circle cx="${x - 2.6 * k}" cy="${y - 3.8 * k}" r="${3.3 * k}" fill="#fff"/><circle cx="${x + 3 * k}" cy="${y + 2.6 * k}" r="${1.6 * k}" fill="#fff"/></g>`;
const line = (d, w = 3.4, color = INK) => `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const smile = (y) => `<path d="M49 ${y} Q61 ${y + 4} 73 ${y} Q72 ${y + 15} 61 ${y + 15} Q50 ${y + 15} 49 ${y} Z" fill="#a83a48"/>
  <path d="M53.5 ${y + 11.4} Q61 ${y + 5.6} 68.5 ${y + 11.4} Q65.6 ${y + 15} 61 ${y + 15} Q56.4 ${y + 15} 53.5 ${y + 11.4} Z" fill="#ff9aa8"/>`;
const tear = (x, y) => `<path d="M${x} ${y} q-5 8 0 12 q5 -4 0 -12z" fill="#8ad6fb" stroke="#5fb3db" stroke-width="1.5"/>`;

const FACES = {
  happy: `${line('M36 61 q8 -11 16 0', 4.4)}${line('M70 61 q8 -11 16 0', 4.4)}${smile(68)}`,
  curious: `${line('M36 42 q7 -6 14 -2', 3)}${line('M71 38 q7 -5 14 1', 3)}${eye(44, 58)}${eye(78, 58)}
    <ellipse cx="61" cy="77" rx="4.8" ry="5.6" fill="#a83a48"/><ellipse cx="61" cy="79.6" rx="2.8" ry="2.4" fill="#ff9aa8"/>`,
  thinking: `${eye(45, 58, 0.9)}${eye(77, 58, 0.9)}${line('M50 78 q5 -4 10 0 t10 0', 3.4)}
    <circle cx="105" cy="24" r="4" fill="#fff" stroke="${BODY_DARK}" stroke-width="2"/>
    <circle cx="113" cy="11" r="6" fill="#fff" stroke="${BODY_DARK}" stroke-width="2"/>`,
  sad: `${line('M36 48 L50 43', 3)}${line('M72 43 L86 48', 3)}${eye(45, 61, 0.86)}${eye(77, 61, 0.86)}${line('M51 82 q10 -8 20 0', 3.8)}${tear(35, 69)}`,
  angry: `${line('M35 45 L52 52', 4.2)}${line('M87 45 L70 52', 4.2)}${eye(45, 61, 0.74)}${eye(77, 61, 0.74)}${line('M50 81 q11 -7 22 0', 4)}
    <ellipse cx="32" cy="72" rx="8" ry="5" fill="#ee5a52" opacity="0.5"/><ellipse cx="90" cy="72" rx="8" ry="5" fill="#ee5a52" opacity="0.5"/>`,
  scared: `${line('M36 41 q7 -7 14 -3', 3)}${line('M72 38 q7 -4 14 3', 3)}
    <ellipse cx="45" cy="58" rx="9" ry="10" fill="#fff" stroke="${INK}" stroke-width="2.5"/><ellipse cx="77" cy="58" rx="9" ry="10" fill="#fff" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="45" cy="59" r="3.2" fill="${INK}"/><circle cx="77" cy="59" r="3.2" fill="${INK}"/>${line('M48 80 q4 -5 8 0 t8 0 t8 0', 3)}${tear(100, 42)}`,
  surprised: `${line('M35 39 q8 -8 16 -3', 3)}${line('M71 36 q8 -5 16 3', 3)}${eye(44, 56, 0.98)}${eye(78, 56, 0.98)}
    <ellipse cx="61" cy="80" rx="7.4" ry="9" fill="#a83a48"/><ellipse cx="61" cy="85" rx="4.6" ry="3.4" fill="#ff9aa8"/>`,
  sleepy: `${line('M37 61 q7 6 14 0', 4)}${line('M71 61 q7 6 14 0', 4)}<ellipse cx="61" cy="78" rx="4.6" ry="3.8" fill="#a83a48"/>
    <path d="M90 32 h10 l-10 12 h10 M104 17 h8 l-8 10 h8" stroke="${LINE}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
};

export const EXPRESSIONS = Object.keys(FACES);

export function mascotMarkup(expression = 'happy') {
  const face = FACES[expression] || FACES.happy;
  return `<svg viewBox="0 0 122 112" class="soi soi-${expression}" aria-hidden="true" focusable="false">
    <ellipse cx="61" cy="106.5" rx="43" ry="4.8" fill="#4a3550" opacity="0.13"/>
    <g class="soi-body">
      <ellipse cx="40" cy="101" rx="12" ry="6.4" fill="${BODY_DARK}" stroke="${LINE}" stroke-width="2.4"/>
      <ellipse cx="82" cy="101" rx="12" ry="6.4" fill="${BODY_DARK}" stroke="${LINE}" stroke-width="2.4"/>
      <g class="soi-leaf">
        <path d="M61 20 Q60 13 62 9" stroke="#5a9a52" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <path d="M62 11 Q50 13 45 4 Q57 -1.5 62 11 Z" fill="#8ed17c" stroke="#5a9a52" stroke-width="2" stroke-linejoin="round"/>
        <path d="M62 11 Q66 -1 79 2.5 Q76 13.5 62 11 Z" fill="#a9e093" stroke="#5a9a52" stroke-width="2" stroke-linejoin="round"/>
      </g>
      <path d="M62 18 C95 17 113 38 112.5 65 C112 90 92 102 61 102 C30 102 10 91 9.5 67 C9 39 30 18.5 62 18 Z" fill="${BODY}"/>
      <path d="M112.4 62 C113 90 92 102 61 102 C30 102 10 91 9.5 67 C16 86 36 93 62 92.5 C90 92 107 82 112.4 62 Z" fill="${BODY_DARK}" opacity="0.5"/>
      <path d="M20 58 C20 38 38 25 60 25 C76 25 88 31 95 40 C82 33 68 32 54 35 C38 39 27 47 20 58 Z" fill="${BODY_LIGHT}"/>
      <path d="M29 42 C35 34 43 30 51 28.5" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="61" cy="27.5" r="2.8" fill="#fff"/>
      <path d="M62 18 C95 17 113 38 112.5 65 C112 90 92 102 61 102 C30 102 10 91 9.5 67 C9 39 30 18.5 62 18 Z" fill="none" stroke="${LINE}" stroke-width="3"/>
      <circle cx="96" cy="84" r="2.4" fill="${LINE}" opacity="0.4"/><circle cx="90" cy="91" r="1.7" fill="${LINE}" opacity="0.4"/><circle cx="25" cy="84" r="2" fill="${LINE}" opacity="0.4"/>
      <ellipse cx="31" cy="73" rx="8" ry="5" fill="#ff8fa8" opacity="0.65"/><ellipse cx="91" cy="73" rx="8" ry="5" fill="#ff8fa8" opacity="0.65"/>
      ${face}
    </g>
  </svg>`;
}

/** Make an element that shows Sỏi. */
export function mascot(expression = 'happy', className = '') {
  const wrap = document.createElement('div');
  wrap.className = `soi-wrap ${className}`;
  wrap.innerHTML = mascotMarkup(expression);
  return wrap;
}

export function setExpression(wrap, expression) {
  wrap.innerHTML = mascotMarkup(expression);
}

/** A hand of Sỏi. A closed hand is a fist. */
export function handMarkup(open = false) {
  if (open) {
    return `<svg viewBox="0 0 80 80" aria-hidden="true">
      <path d="M16 44 C10 30 22 24 28 36 L30 16 C30 8 40 8 40 16 L41 12 C42 4 52 5 51 13 L52 16 C54 9 63 10 62 18 L60 48 C60 64 50 72 38 72 C26 72 20 60 16 44Z"
        fill="${BODY}" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/></svg>`;
  }
  return `<svg viewBox="0 0 80 80" aria-hidden="true">
    <path d="M14 40 C14 22 26 14 42 14 C58 14 68 24 68 40 C68 58 56 68 40 68 C24 68 14 58 14 40Z"
      fill="${BODY}" stroke="${LINE}" stroke-width="3"/>
    <path d="M26 30 q8 -6 16 0 M42 30 q8 -6 16 0" stroke="${BODY_DARK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M22 44 q6 4 12 2" stroke="${BODY_DARK}" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
}
