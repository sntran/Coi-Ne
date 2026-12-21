// Pictures for the game buttons on the home screen. The pictures have no text.

const INK = '#3b2a2a';
const w = (body) => `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">${body}</svg>`;
const st = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

const pebble = (x, y, r = 6, c = '#aab8cc') => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" fill="${c}" stroke="${INK}" stroke-width="2"/>`;

export const gameIcons = {
  coloring: w(`
    <path d="M20 70 C18 40 44 22 70 26 C96 30 104 52 96 64 C90 74 76 66 70 76 C64 88 80 96 66 100 C44 106 22 94 20 70Z" fill="#fff8ec" ${st}/>
    <circle cx="42" cy="48" r="8" fill="#e0463c" ${st}/><circle cx="64" cy="42" r="8" fill="#ffd166" ${st}/>
    <circle cx="84" cy="52" r="8" fill="#7cb87a" ${st}/><circle cx="40" cy="74" r="8" fill="#8fd3f4" ${st}/>
    <path d="M78 102 L104 30 L114 34 L90 106 Z" fill="#f7a8c4" ${st}/><path d="M104 30 L108 16 L114 34" fill="#fff" ${st}/>`),
  numbers: w(`
    <rect x="12" y="20" width="96" height="80" rx="16" fill="#fff8ec" ${st}/>
    ${pebble(34, 42, 9, '#e0463c')}${pebble(60, 42, 9, '#ffd166')}${pebble(86, 42, 9, '#7cb87a')}
    ${pebble(47, 72, 9, '#8fd3f4')}${pebble(73, 72, 9, '#f7a8c4')}`),
  share: w(`
    <ellipse cx="32" cy="80" rx="26" ry="14" fill="#fff" ${st}/><ellipse cx="88" cy="80" rx="26" ry="14" fill="#fff" ${st}/>
    <circle cx="23" cy="72" r="9" fill="#ffd166" ${st}/><circle cx="41" cy="72" r="9" fill="#ffd166" ${st}/>
    <circle cx="79" cy="72" r="9" fill="#ffd166" ${st}/><circle cx="97" cy="72" r="9" fill="#ffd166" ${st}/>
    <circle cx="32" cy="30" r="14" fill="#f2c7a5" ${st}/><circle cx="88" cy="30" r="14" fill="#f2c7a5" ${st}/>
    <path d="M26 33 q6 6 12 0 M82 33 q6 6 12 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M52 50 H68 M52 58 H68" stroke="#e0463c" stroke-width="5" stroke-linecap="round"/>`),
  patterns: w(`
    <circle cx="20" cy="60" r="12" fill="#e0463c" ${st}/><circle cx="48" cy="60" r="12" fill="#8fd3f4" ${st}/>
    <circle cx="76" cy="60" r="12" fill="#e0463c" ${st}/>
    <circle cx="104" cy="60" r="12" fill="#fff" stroke="${INK}" stroke-width="4" stroke-dasharray="6 6"/>`),
  shapes: w(`
    <path d="M22 58 L60 22 L98 58 Z" fill="#e0463c" ${st}/><rect x="30" y="58" width="60" height="44" fill="#ffd166" ${st}/>
    <rect x="52" y="74" width="16" height="28" fill="#8fd3f4" ${st}/><circle cx="96" cy="26" r="12" fill="#f7a8c4" ${st}/>`),
  sorting: w(`
    <path d="M10 70 H52 L48 106 H14 Z" fill="#e0463c" ${st}/><path d="M68 70 H110 L106 106 H72 Z" fill="#8fd3f4" ${st}/>
    <circle cx="31" cy="54" r="11" fill="#e0463c" ${st}/><rect x="78" y="42" width="22" height="22" fill="#8fd3f4" ${st}/>
    <path d="M52 34 L60 18 L68 34 Z" fill="#ffd166" ${st}/>`),
  letters: w(`
    <rect x="12" y="44" width="46" height="46" rx="8" fill="#e0463c" ${st}/><rect x="62" y="30" width="46" height="46" rx="8" fill="#7cb87a" ${st}/>
    <path d="M24 80 L35 54 L46 80 M28 71 H42" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M76 38 Q85 46 94 38" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <path d="M73 68 L85 44 L97 68 M77 60 H93" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`),
  memory: w(`
    <rect x="14" y="22" width="42" height="60" rx="8" fill="#f7a8c4" ${st} transform="rotate(-8 35 52)"/>
    <rect x="62" y="34" width="42" height="60" rx="8" fill="#fff8ec" ${st} transform="rotate(8 83 64)"/>
    <path d="M83 52 L88 62 L99 63 L91 70 L93 81 L83 76 L73 81 L75 70 L67 63 L78 62 Z" fill="#ffd166" stroke="${INK}" stroke-width="3" stroke-linejoin="round" transform="rotate(8 83 64)"/>
    <circle cx="35" cy="52" r="8" fill="#fff" stroke="${INK}" stroke-width="3" transform="rotate(-8 35 52)"/>`),
  oanquan: w(`
    <path d="M26 36 H94 V84 H26 Z M26 36 A24 24 0 0 0 26 84 M94 36 A24 24 0 0 1 94 84 M26 60 H94 M49 36 V84 M71 36 V84" fill="#e8c38f" ${st}/>
    <path d="M26 36 A24 24 0 0 0 26 84 Z" fill="#d9a86a" ${st}/><path d="M94 36 A24 24 0 0 1 94 84 Z" fill="#d9a86a" ${st}/>
    ${pebble(16, 60, 7, '#7d8ca3')}${pebble(104, 60, 7, '#7d8ca3')}
    ${pebble(37, 47, 4)}${pebble(60, 47, 4)}${pebble(82, 47, 4)}${pebble(37, 73, 4)}${pebble(60, 73, 4)}${pebble(82, 73, 4)}`),
  taptamvong: w(`
    <path d="M14 64 C14 44 26 36 40 36 C56 36 62 48 62 62 C62 80 50 88 38 88 C24 88 14 80 14 64Z" fill="#f2c7a5" ${st}/>
    <path d="M58 64 C58 44 70 36 84 36 C100 36 106 48 106 62 C106 80 94 88 82 88 C68 88 58 80 58 64Z" fill="#f2c7a5" ${st}/>
    <path d="M26 50 q7 -5 14 0 M70 50 q7 -5 14 0" fill="none" ${st}/>
    <path d="M60 14 l5 10 l11 1 l-8 8 l2 11 l-10 -6 l-10 6 l2 -11 l-8 -8 l11 -1z" fill="#ffd166" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`),
  oantuti: w(`
    <ellipse cx="30" cy="84" rx="22" ry="16" fill="#aab8cc" ${st}/>
    <path d="M18 80 q6 -6 12 -2" fill="none" stroke="#dfe6f0" stroke-width="4" stroke-linecap="round"/>
    <path d="M62 60 L104 52 L108 92 L66 100 Z" fill="#fff8ec" ${st}/>
    <path d="M72 70 L98 65 M74 80 L100 75 M76 90 L94 86" fill="none" stroke="#c9b9a6" stroke-width="3" stroke-linecap="round"/>
    <path d="M40 14 L66 44 M70 14 L44 44" fill="none" stroke="#9aa6b4" stroke-width="7" stroke-linecap="round"/>
    <circle cx="36" cy="50" r="9" fill="#fff" stroke="#e0463c" stroke-width="6"/>
    <circle cx="74" cy="50" r="9" fill="#fff" stroke="#e0463c" stroke-width="6"/>`),
  tones: w(`
    <path d="M14 70 H40" stroke="#7cb87a" stroke-width="10" stroke-linecap="round"/>
    <path d="M50 84 L76 40" stroke="#e0463c" stroke-width="10" stroke-linecap="round"/>
    <path d="M84 40 L106 76" stroke="#3f6fd8" stroke-width="10" stroke-linecap="round"/>
    <circle cx="60" cy="100" r="8" fill="#9c6b43"/>
    <path d="M40 40 Q52 18 66 28 Q74 36 62 42" fill="none" stroke="#9b6bd6" stroke-width="8" stroke-linecap="round"/>`),
  trace: w(`
    <rect x="16" y="14" width="88" height="92" rx="16" fill="#fff8ec" ${st}/>
    <path d="M42 90 L60 30 L78 90 M49 68 H71" fill="none" stroke="#efe5d6" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M42 90 L60 30 L70 62" fill="none" stroke="#e0463c" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M70 62 L84 98 L96 90 L100 102 L86 110 Z" fill="#f2c7a5" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`),
  dots: w(`
    <path d="M60 14 L74 44 L106 46 L82 66 L90 98 L60 80 L30 98" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M30 98 L38 66 L14 46 L46 44 Z" fill="none" stroke="#d8c3a8" stroke-width="4" stroke-dasharray="4 6"/>
    ${[[60, 14], [74, 44], [106, 46], [82, 66], [90, 98], [60, 80], [30, 98], [38, 66], [14, 46], [46, 44]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="6" fill="${i < 7 ? '#e0463c' : INK}"/>`).join('')}`),
  where: w(`
    <path d="M20 58 H100 L96 106 H24 Z" fill="#d9a86a" ${st}/>
    <path d="M40 58 C40 30 80 30 80 58" fill="#aab8cc" stroke="#7d8ca3" stroke-width="3"/>
    <circle cx="52" cy="48" r="4" fill="${INK}"/><circle cx="68" cy="48" r="4" fill="${INK}"/>
    <path d="M20 58 L8 44 M100 58 L112 44" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <path d="M86 22 q0 -12 10 -12 q10 0 10 10 q0 8 -10 10 v6" fill="none" stroke="#e0463c" stroke-width="4" stroke-linecap="round"/><circle cx="96" cy="42" r="3" fill="#e0463c"/>`),
  feelings: w(`
    <circle cx="38" cy="44" r="24" fill="#ffd166" ${st}/><path d="M28 50 q10 10 20 0" fill="none" ${st}/><circle cx="30" cy="38" r="3" fill="${INK}"/><circle cx="46" cy="38" r="3" fill="${INK}"/>
    <circle cx="82" cy="78" r="24" fill="#8fd3f4" ${st}/><path d="M72 88 q10 -9 20 0" fill="none" ${st}/><circle cx="74" cy="72" r="3" fill="${INK}"/><circle cx="90" cy="72" r="3" fill="${INK}"/>
    <path d="M70 80 q-3 6 0 8 q3 -2 0 -8z" fill="#fff"/>`),
  market: w(`
    <rect x="4" y="70" width="112" height="46" rx="10" fill="#7cc3e0"/>
    <path d="M86 78 V20" stroke="#9c6b43" stroke-width="5" stroke-linecap="round"/>
    <path d="M78 14 Q86 4 96 12 Q100 24 86 30 Q74 26 78 14Z" fill="#ffd166" ${st}/>
    <path d="M36 56 L46 36 L56 56 Z" fill="#ecc98f" ${st}/>
    <path d="M10 80 Q20 76 110 76 Q106 98 86 102 H34 Q16 100 10 80 Z" fill="#9c6b43" ${st}/>
    <circle cx="26" cy="88" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>`),
  music: w(`
    <ellipse cx="44" cy="40" rx="30" ry="11" fill="#f5deb3" ${st}/>
    <path d="M14 40 V70 Q44 88 74 70 V40 Q44 58 14 40 Z" fill="#e0463c" ${st}/>
    <rect x="70" y="80" width="44" height="12" rx="6" fill="#a3c65c" ${st}/><rect x="74" y="98" width="36" height="12" rx="6" fill="#c9d97a" ${st}/>
    <path d="M92 16 V52 M92 16 L108 12 V22 L92 26" fill="none" ${st}/><circle cx="86" cy="54" r="7" fill="#e56b9a" ${st}/>`),
  festival: w(`
    <path d="M60 10 V28" ${st}/>
    <path d="M60 28 L68 46 L88 46 L72 58 L78 78 L60 66 L42 78 L48 58 L32 46 L52 46 Z" fill="#e0463c" ${st}/>
    <path d="M52 78 L46 104 M68 78 L74 104" stroke="#ffd166" stroke-width="5" stroke-linecap="round"/>
    ${[[18, 86], [30, 70], [100, 84], [92, 100], [22, 104]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#ffd23f" stroke="${INK}" stroke-width="2.5"/>`).join('')}`),
  chichi: w(`
    <path d="M22 78 Q16 52 36 46 L84 44 Q104 50 98 76 Q88 100 60 100 Q30 100 22 78 Z" fill="#f2c7a5" ${st}/>
    <path d="M36 48 L28 26 M50 44 L46 18 M66 44 L68 18 M82 46 L92 24" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
    <path d="M36 48 L28 26 M50 44 L46 18 M66 44 L68 18 M82 46 L92 24" fill="none" stroke="#f2c7a5" stroke-width="6" stroke-linecap="round"/>
    <path d="M60 76 L60 50" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M60 76 L60 50" stroke="#ffd9a8" stroke-width="7" stroke-linecap="round"/>
    <circle cx="60" cy="80" r="5" fill="#e0463c"/>`),
  nuna: w(`
    <circle cx="36" cy="26" r="13" fill="#f2c7a5" ${st}/><circle cx="84" cy="26" r="13" fill="#f2c7a5" ${st}/>
    <rect x="22" y="40" width="28" height="22" rx="8" fill="#e0463c" ${st}/><rect x="70" y="40" width="28" height="22" rx="8" fill="#3fa35b" ${st}/>
    ${[24, 40, 72, 88].map((x, i) => `<rect x="${x - 6}" y="${i === 2 ? 62 : 62}" width="12" height="${i === 2 ? 20 : 40}" rx="6" fill="#3f6fd8" ${st}/>`).join('')}
    ${[24, 40, 88].map((x) => `<ellipse cx="${x}" cy="104" rx="8" ry="6" fill="#f2c7a5" ${st}/>`).join('')}
    <path d="M52 94 L60 86" stroke="#ffd166" stroke-width="5" stroke-linecap="round"/>`),
  loco: w(`
    <path d="M40 112 L46 84 H74 L80 112 Z M46 84 L50 64 H70 L74 84 M50 64 L54 46 H66 L70 64 M36 46 H84 L80 28 H40 Z M60 46 V28" fill="#fff8ec" ${st}/>
    <g font-family="sans-serif" font-weight="900" font-size="15" fill="${INK}" text-anchor="middle"><text x="60" y="104">1</text><text x="60" y="80">2</text><text x="60" y="60">3</text></g>
    <ellipse cx="50" cy="39" rx="7" ry="5" fill="#aab8cc" stroke="${INK}" stroke-width="3"/>
    <path d="M96 30 q10 -18 16 0 q-6 14 -16 0" fill="#e0463c" ${st}/>`),
  bitmat: w(`
    <circle cx="48" cy="56" r="30" fill="#f2c7a5" ${st}/>
    <path d="M18 50 Q18 22 48 22 Q78 22 78 50 Q64 34 48 36 Q32 34 18 50Z" fill="${INK}"/>
    <rect x="16" y="50" width="64" height="14" rx="5" fill="#e0463c" ${st}/><path d="M78 56 l14 10 l-2 -16 z" fill="#e0463c" ${st}/>
    <path d="M38 74 q10 8 20 0" fill="none" ${st}/>
    <path d="M86 88 q8 -8 16 0 q6 8 -2 14 h-12 q-8 -6 -2 -14z" fill="#fff" ${st}/><path d="M88 86 l-4 -8 M100 86 l4 -8" ${st}/>`),
  rongran: w(`
    ${[[98, '#e0463c'], [74, '#3fa35b'], [50, '#f58fb8'], [26, '#9b6bd6']].map(([x, c], i) => `<g transform="translate(${x} ${60 + Math.sin(i * 1.4) * 10})"><rect x="-10" y="4" width="20" height="26" rx="8" fill="${c}" ${st}/><circle cx="0" cy="-8" r="11" fill="#f2c7a5" ${st}/></g>`).join('')}
    <path d="M18 24 q10 -14 22 -4 q10 -12 22 0" fill="none" stroke="#8fd3f4" stroke-width="6" stroke-linecap="round"/>`),
  choichuyen: w(`
    <circle cx="60" cy="26" r="14" fill="#e0463c" ${st}/><path d="M52 18 q4 -4 9 -3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <path d="M18 96 L50 80 M30 104 L72 92 M56 102 L96 84 M78 106 L104 96 M40 90 L82 100" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
    <path d="M18 96 L50 80 M30 104 L72 92 M56 102 L96 84 M78 106 L104 96 M40 90 L82 100" fill="none" stroke="#d9b36a" stroke-width="4" stroke-linecap="round"/>
    <path d="M60 44 V62 M52 54 L60 62 L68 54" fill="none" ${st}/>`),
  go: w(`
    <rect x="10" y="10" width="100" height="100" rx="14" fill="#cfe8b0" ${st}/>
    <path d="M30 30 V90 M60 30 V90 M90 30 V90 M30 30 H90 M30 60 H90 M30 90 H90" stroke="#a7894f" stroke-width="4" stroke-linecap="round"/>
    <g transform="translate(60 60)"><rect x="-13" y="-8" width="26" height="22" rx="2" fill="#e0463c" ${st}/><path d="M-13 -8 v-7 h7 v7 M-3.5 -8 v-7 h7 v7 M6 -8 v-7 h7 v7" fill="#e0463c" ${st}/></g>
    <g transform="translate(30 60)"><rect x="-12" y="-7" width="24" height="20" rx="2" fill="#3f7fd8" ${st}/><path d="M-12 -7 v-6 h6 v6 M-3 -7 v-6 h6 v6 M6 -7 v-6 h6 v6" fill="#3f7fd8" ${st}/></g>
    <g transform="translate(60 30)"><rect x="-12" y="-7" width="24" height="20" rx="2" fill="#3f7fd8" ${st}/><path d="M-12 -7 v-6 h6 v6 M-3 -7 v-6 h6 v6 M6 -7 v-6 h6 v6" fill="#3f7fd8" ${st}/></g>
    <g transform="translate(60 90)"><rect x="-12" y="-7" width="24" height="20" rx="2" fill="#3f7fd8" ${st}/><path d="M-12 -7 v-6 h6 v6 M-3 -7 v-6 h6 v6 M6 -7 v-6 h6 v6" fill="#3f7fd8" ${st}/></g>
    <circle cx="90" cy="60" r="11" fill="none" stroke="${INK}" stroke-width="3.5" stroke-dasharray="5 4"/>`),
  chess: w(`
    <rect x="10" y="62" width="100" height="48" rx="10" fill="#f4e4c1" ${st}/>
    <path d="M35 62 V110 M60 62 V110 M85 62 V110" stroke="#d1b98a" stroke-width="3"/>
    <path d="M30 98 h40 l-4 -10 h-32 z M38 88 l4 -34 h16 l4 34 z" fill="#fff8ec" ${st}/>
    <path d="M36 54 v-14 h7 v6 h6 v-6 h6 v6 h6 v-6 h7 v14 z" fill="#fff8ec" ${st}/>
    <path d="M78 98 h28 l-3 -9 h-22 z M82 89 q-2 -16 6 -24 q-10 2 -12 -6 l12 -12 q10 -6 18 4 q6 12 -2 38 z" fill="#3b2a2a" ${st}/>
    <circle cx="90" cy="54" r="2.4" fill="#fff"/>
    <path d="M100 18 l3 7 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1 z" fill="#ffd166" ${st}/>`),
  flock: w(`
    <rect x="8" y="8" width="104" height="104" rx="20" fill="#8fd3f4"/>
    <path d="M8 76 Q40 62 60 70 Q86 80 112 66 V112 H8 Z" fill="#7cb87a"/>
    <path d="M34 112 Q50 86 62 76 Q72 68 92 62 L100 66 Q80 74 74 82 Q64 94 62 112 Z" fill="#aab8cc" ${st}/>
    <path d="M54 104 Q60 92 66 86 M74 78 Q80 73 86 70" fill="none" stroke="#fff8ec" stroke-width="3" stroke-linecap="round"/>
    ${[[40, 40, 1], [62, 28, 1.25], [84, 42, 1]].map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-14 2 L-6 -4 L0 2 L6 -4 L14 2 L6 0 L0 6 L-6 0 Z" fill="#ffd166" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`).join('')}`),
  smash: w(`
    <rect x="18" y="98" width="70" height="12" rx="3" fill="#d9b36a" ${st}/>
    <path d="M26 98 V58 L34 42 H52 L48 54 L62 50 L58 66 L72 62 V98 Z" fill="#aab8cc" ${st}/>
    <path d="M34 72 q8 -6 16 0 M40 84 h12" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M60 24 L92 56" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <path d="M60 24 L92 56" stroke="#e0463c" stroke-width="5" stroke-linecap="round"/>
    <rect x="80" y="14" width="30" height="18" rx="4" transform="rotate(45 95 23)" fill="#ffd166" ${st}/>
    ${pebble(84, 82, 5)}${pebble(98, 92, 4)}${pebble(90, 104, 4)}`),
  spot: w(`
    <rect x="8" y="26" width="50" height="68" rx="8" fill="#dff1fb" ${st}/><rect x="62" y="26" width="50" height="68" rx="8" fill="#dff1fb" ${st}/>
    <path d="M8 70 Q33 60 58 70 V86 Q58 94 50 94 H16 Q8 94 8 86 Z M62 70 Q87 60 112 70 V86 Q112 94 104 94 H70 Q62 94 62 86 Z" fill="#b9dc94"/>
    <circle cx="24" cy="48" r="8" fill="#ffd166" ${st}/><circle cx="78" cy="48" r="8" fill="#ffd166" ${st}/>
    <path d="M38 58 l6 -12 l6 12 z" fill="#e0463c" ${st}/><path d="M92 58 l6 -12 l6 12 z" fill="#3f6fd8" ${st}/>
    <circle cx="98" cy="52" r="15" fill="none" stroke="#e0463c" stroke-width="5"/>`),
  seek: w(`
    <circle cx="30" cy="84" r="14" fill="#e0463c" ${st}/><rect x="56" y="76" width="26" height="22" rx="4" fill="#ffd166" ${st} transform="rotate(-12 69 87)"/>
    <path d="M86 100 l10 -22 l10 22 z" fill="#7cb87a" ${st}/><circle cx="40" cy="104" r="8" fill="#8fd3f4" ${st}/>
    <circle cx="52" cy="44" r="26" fill="#fff8ec" stroke="${INK}" stroke-width="7"/>
    <path d="M42 40 l6 6 l14 -14" fill="none" stroke="#7cb87a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M71 63 L94 86" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>`),
  cards: w(`
    <rect x="14" y="28" width="46" height="66" rx="8" fill="#fff" stroke="#3f9b4f" stroke-width="5" transform="rotate(-16 37 61)"/>
    <rect x="62" y="28" width="46" height="66" rx="8" fill="#fff" stroke="#e0463c" stroke-width="5" transform="rotate(16 85 61)"/>
    <rect x="37" y="20" width="46" height="66" rx="8" fill="#fff" stroke="#e0a800" stroke-width="5"/>
    <path d="M48 46 Q52 72 76 66 Q60 62 58 44 Z" fill="#ffd166" ${st}/>
    <text x="42" y="36" font-size="14" font-weight="900" fill="#e0a800" font-family="sans-serif">1</text>`),
  fish: w(`
    <ellipse cx="60" cy="86" rx="52" ry="24" fill="#8fd3f4" ${st}/>
    <path d="M100 8 L66 62" stroke="#9c6b43" stroke-width="6" stroke-linecap="round"/><path d="M66 62 V74" stroke="${INK}" stroke-width="2.5"/>
    <rect x="44" y="30" width="34" height="46" rx="6" fill="#fff" ${st} transform="rotate(-10 61 53)"/>
    <path d="M48 54 q8 -10 18 0 q-10 10 -18 0 Z M66 54 l8 -6 v12 Z" fill="#f7923a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" transform="rotate(-10 61 53)"/>
    <path d="M24 90 q6 -6 12 0 M84 96 q6 -6 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`),
  lessons: w(`
    <rect x="10" y="44" width="100" height="62" rx="8" fill="#fff" ${st}/>
    ${['#e0463c', '#f7923a', '#ffd166', '#7cb87a', '#4fb3a9', '#3f6fd8'].map((c, i) => `<rect x="${14 + i * 15.5}" y="48" width="13" height="54" rx="3" fill="${i === 2 ? '#fff4c2' : '#fff'}" stroke="${INK}" stroke-width="2"/><rect x="${14 + i * 15.5}" y="92" width="13" height="10" rx="2" fill="${c}"/>`).join('')}
    ${[0, 1, 3, 4].map((i) => `<rect x="${24 + i * 15.5}" y="48" width="8" height="30" rx="2" fill="${INK}"/>`).join('')}
    <circle cx="51" cy="82" r="11" fill="none" stroke="#ffd166" stroke-width="5"/>
    <path d="M78 34 A6 6 0 1 1 78 33.9 Z M84 34 V8 L100 4 V12 L84 16" fill="#e56b9a" stroke="#e56b9a" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30 34 A5 5 0 1 1 30 33.9 Z M35 34 V14" fill="#3f6fd8" stroke="#3f6fd8" stroke-width="3"/>`),
  // A child touches the head, with a star over the head, and a camera.
  body: w(`
    <rect x="80" y="10" width="30" height="22" rx="6" fill="#8fd3f4" ${st}/><circle cx="95" cy="21" r="6" fill="#fff" ${st}/>
    <path d="M44 66 L40 104 M60 66 L64 104" stroke="#f6c9a0" stroke-width="10" stroke-linecap="round"/>
    <path d="M34 56 Q52 48 70 56 L72 82 H32 Z" fill="#ffb238" ${st}/>
    <path d="M36 60 Q20 46 36 26 M68 60 Q84 46 68 26" fill="none" stroke="#f6c9a0" stroke-width="9" stroke-linecap="round"/>
    <circle cx="52" cy="34" r="17" fill="#f6c9a0" ${st}/>
    <path d="M35 32 Q36 16 52 16 Q68 16 69 32 Q62 24 52 25 Q42 24 35 32Z" fill="${INK}"/>
    <circle cx="46" cy="35" r="2.6" fill="${INK}"/><circle cx="58" cy="35" r="2.6" fill="${INK}"/>
    <path d="M47 42 q5 4 10 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="36" cy="24" r="6" fill="#f6c9a0" ${st}/><circle cx="68" cy="24" r="6" fill="#f6c9a0" ${st}/>
    <path d="M40 108 h-8 M64 108 h8" stroke="#e0463c" stroke-width="7" stroke-linecap="round"/>`),
  // Bubbles, and a hand that pops one.
  bubbles: w(`
    <circle cx="36" cy="36" r="22" fill="#cfeefc" ${st}/><path d="M26 28 q6 -8 14 -6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    <circle cx="84" cy="30" r="14" fill="#ffd8e6" ${st}/><circle cx="92" cy="70" r="18" fill="#fff1b8" ${st}/>
    <path d="M86 62 q4 -6 10 -4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <path d="M40 108 V80 Q40 74 46 74 Q52 74 52 80 V66 Q52 60 58 60 Q64 60 64 66 V82 Q74 76 78 84 L66 108 Z" fill="#f6c9a0" ${st}/>
    <path d="M58 44 l4 -8 M68 50 l8 -4 M50 46 l-4 -8" stroke="#ffb238" stroke-width="4" stroke-linecap="round"/>`),
  // A child stands still on a stone base, as a statue, and a music note that stops.
  freeze: w(`
    <rect x="26" y="96" width="56" height="12" rx="3" fill="#c9ccd6" ${st}/><rect x="32" y="88" width="44" height="10" rx="2" fill="#dde0e8" ${st}/>
    <path d="M47 62 L45 88 M61 62 L63 88" stroke="#f6c9a0" stroke-width="9" stroke-linecap="round"/>
    <path d="M38 42 Q54 36 70 42 L72 66 H36 Z" fill="#ffb238" ${st}/>
    <path d="M40 46 Q26 40 14 30 M68 46 Q82 40 94 30" fill="none" stroke="#f6c9a0" stroke-width="8" stroke-linecap="round"/>
    <circle cx="54" cy="26" r="13" fill="#f6c9a0" ${st}/>
    <path d="M41 24 Q42 12 54 12 Q66 12 67 24 Q61 18 54 18 Q47 18 41 24Z" fill="${INK}"/>
    <circle cx="49" cy="27" r="2" fill="${INK}"/><circle cx="59" cy="27" r="2" fill="${INK}"/>
    <path d="M88 52 a5 4 0 1 1 0 -0.1 Z M92 52 V36 L102 33 V39 L92 42" fill="#3f6fd8" stroke="#3f6fd8" stroke-width="2.5"/>
    <path d="M84 60 L106 30" stroke="#e0463c" stroke-width="4" stroke-linecap="round"/>`),
  // A white stork on one leg in the rice field.
  stork: w(`
    <path d="M6 92 Q60 82 114 92 L114 112 L6 112 Z" fill="#8fd3f4"/>
    <g stroke="#4f8f5a" stroke-width="3" stroke-linecap="round"><path d="M16 96 V80 M16 86 L10 78 M16 86 L22 78"/><path d="M98 96 V78 M98 84 L92 76 M98 84 L104 76"/></g>
    <path d="M58 70 L56 100" stroke="#e0463c" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M64 70 L74 82 L62 86" stroke="#e0463c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M38 60 L24 74 L36 70 Z" fill="#2c2424"/>
    <ellipse cx="58" cy="58" rx="24" ry="14" fill="#fff" ${st} transform="rotate(-18 58 58)"/>
    <path d="M42 54 Q54 64 70 60 L50 70 Z" fill="#2c2424"/>
    <path d="M74 50 Q82 34 78 20" stroke="${INK}" stroke-width="11" stroke-linecap="round" fill="none"/>
    <path d="M74 50 Q82 34 78 20" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>
    <circle cx="80" cy="16" r="9" fill="#fff" ${st}/><circle cx="83" cy="14" r="2" fill="${INK}"/>
    <path d="M87 14 L110 20 L87 21 Z" fill="#ffb238" stroke="#c97a1a" stroke-width="1.5" stroke-linejoin="round"/>`),
  // A child jumps over a rope.
  rope: w(`
    <ellipse cx="60" cy="110" rx="30" ry="4" fill="#3b2a2a" opacity="0.15"/>
    <path d="M12 96 Q60 124 108 96" fill="none" stroke="#f2a516" stroke-width="6" stroke-linecap="round"/>
    <rect x="4" y="86" width="12" height="18" rx="4" fill="#e0463c" ${st}/><rect x="104" y="86" width="12" height="18" rx="4" fill="#e0463c" ${st}/>
    <path d="M52 72 L44 84 L54 90 M68 72 L76 82 L66 90" stroke="#f6c9a0" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M46 50 Q34 36 30 20 M74 50 Q86 36 90 20" stroke="#f6c9a0" stroke-width="8" stroke-linecap="round" fill="none"/>
    <path d="M44 46 Q60 40 76 46 L78 74 H42 Z" fill="#ffb238" ${st}/>
    <circle cx="60" cy="30" r="13" fill="#f6c9a0" ${st}/>
    <path d="M47 28 Q48 16 60 16 Q72 16 73 28 Q67 22 60 22 Q53 22 47 28Z" fill="${INK}"/>
    <circle cx="55" cy="31" r="2" fill="${INK}"/><circle cx="65" cy="31" r="2" fill="${INK}"/>
    <path d="M55 36 Q60 41 65 36" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`),
  // A small train on the rails, with smoke.
  train: w(`
    <g stroke="#8a6a4a" stroke-width="4" stroke-linecap="round"><path d="M6 106 H114"/><path d="M16 100 V110 M38 100 V110 M60 100 V110 M82 100 V110 M104 100 V110"/></g>
    <path d="M20 80 L8 96 H20 Z" fill="#ffd166" ${st}/>
    <rect x="20" y="58" width="50" height="36" rx="6" fill="#e0463c" ${st}/>
    <rect x="62" y="34" width="38" height="60" rx="6" fill="#3d8bfd" ${st}/>
    <rect x="70" y="42" width="22" height="18" rx="4" fill="#cfeaff" ${st}/>
    <rect x="28" y="40" width="12" height="18" fill="${INK}"/>
    <circle cx="36" cy="28" r="7" fill="#fff" ${st}/><circle cx="50" cy="16" r="9" fill="#fff" ${st}/>
    <g fill="${INK}"><circle cx="34" cy="96" r="9"/><circle cx="58" cy="96" r="9"/><circle cx="86" cy="96" r="9"/></g>
    <g fill="#ffd166"><circle cx="34" cy="96" r="3"/><circle cx="58" cy="96" r="3"/><circle cx="86" cy="96" r="3"/></g>`),
  // A red drum of the lion dance, with two drumsticks.
  drum: w(`
    <ellipse cx="60" cy="96" rx="40" ry="11" fill="#b8322a" ${st}/>
    <path d="M20 58 V94 Q60 112 100 94 V58" fill="#e0463c" ${st}/>
    <g fill="#ffd166" ${st} stroke-width="2"><circle cx="30" cy="74" r="3.5"/><circle cx="46" cy="80" r="3.5"/><circle cx="60" cy="82" r="3.5"/><circle cx="74" cy="80" r="3.5"/><circle cx="90" cy="74" r="3.5"/></g>
    <ellipse cx="60" cy="58" rx="40" ry="13" fill="#ffd166" ${st}/>
    <path d="M60 50 L62.5 56 L69 56 L64 60 L66 66 L60 62 L54 66 L56 60 L51 56 L57.5 56 Z" fill="#e0463c"/>
    <path d="M26 12 L50 48 M94 12 L70 48" stroke="#8a6a4a" stroke-width="6" stroke-linecap="round"/>
    <circle cx="50" cy="48" r="6" fill="#fff" ${st}/><circle cx="70" cy="48" r="6" fill="#fff" ${st}/>`),  // A basket under a mango and an apple that fall from the leaves.
  fruit: w(`
    <path d="M4 6 H116 V24 Q104 40 92 26 Q80 42 66 28 Q52 42 40 28 Q26 40 16 26 Q8 28 4 22 Z" fill="#5aa05f" ${st}/>
    <path d="M36 44 Q52 40 52 56 Q52 70 38 70 Q26 68 28 56 Q30 48 36 44 Z" fill="#ffb238" ${st}/><path d="M37 44 L40 36" stroke="#7a4a2a" stroke-width="3" stroke-linecap="round"/>
    <path d="M82 50 Q94 44 96 58 Q96 72 82 72 Q68 72 68 58 Q70 44 82 50 Z" fill="#e0463c" ${st}/><path d="M82 50 L84 42" stroke="#7a4a2a" stroke-width="3" stroke-linecap="round"/>
    <path d="M18 84 H102 L92 110 Q60 118 28 110 Z" fill="#d9a35b" ${st}/><path d="M24 96 Q60 104 96 96 M44 86 L48 113 M76 86 L72 113" fill="none" stroke="#a8743a" stroke-width="3"/>
    <rect x="12" y="78" width="96" height="12" rx="6" fill="#ff7a3d" ${st}/>`),
  // A kite with a smile, and a star.
  kite: w(`
    <path d="M52 78 Q40 90 54 98 Q68 104 58 114" fill="none" stroke="${INK}" stroke-width="2.5"/>
    <g fill="#3d8bfd" ${st}><path d="M47 91 L37 85 L39 98 Z M47 91 L57 86 L55 98 Z"/></g>
    <path d="M52 6 L98 40 L52 82 L8 40 Z" fill="#fff3dc" ${st}/>
    <path d="M52 6 L98 40 H52 Z M52 82 L8 40 H52 Z" fill="#ff7a3d"/>
    <path d="M52 6 V82 M8 40 H98 M52 6 L98 40 L52 82 L8 40 Z" fill="none" ${st}/>
    <circle cx="38" cy="33" r="3.5" fill="${INK}"/><circle cx="66" cy="33" r="3.5" fill="${INK}"/><path d="M40 48 Q52 60 64 48" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M96 72 L100.5 82 L111 83 L103 90 L105.5 101 L96 95.5 L86.5 101 L89 90 L81 83 L91.5 82 Z" fill="#ffd23f" ${st}/>`),
  // A shuttlecock with four feathers over a foot.
  cau: w(`
    <g ${st}><path d="M54 62 Q22 44 28 10 Q46 22 58 60 Z" fill="#e0463c"/><path d="M62 62 Q94 44 88 10 Q70 22 58 60 Z" fill="#3d8bfd"/><path d="M56 62 Q38 30 48 4 Q60 22 60 60 Z" fill="#ffd166"/><path d="M60 62 Q78 30 68 4 Q56 22 56 60 Z" fill="#2fb36b"/></g>
    <rect x="52" y="56" width="12" height="12" rx="2" fill="#fff" ${st}/><ellipse cx="58" cy="71" rx="18" ry="6" fill="#e0463c" ${st}/><ellipse cx="58" cy="77" rx="18" ry="6" fill="#ffb238" ${st}/>
    <path d="M6 104 L40 98 Q44 90 52 92 L88 96 Q98 98 96 106 Q94 112 84 112 H12 Z" fill="#e0463c" ${st}/><path d="M4 90 L32 86 L40 98 L6 104 Z" fill="#f6c9a0" ${st}/>
    <path d="M24 78 L16 70 M92 80 L100 72 M36 82 L32 72" stroke="#ffb238" stroke-width="4" stroke-linecap="round"/>`),
};

// Apps in their own folder (see APPS in tools/site.js). The home screen opens the folder, and
// ?home=../ gives the app a Home button that comes back here. ?lang= gives the language of Coi Nè.
export const APP_LINKS = { flock: 'flock-ahead/', smash: 'smashterpiece/' };

export const LEARNING_GAMES = ['coloring', 'numbers', 'share', 'patterns', 'shapes', 'sorting', 'letters', 'tones', 'trace', 'dots', 'memory', 'where', 'spot', 'seek', 'feelings', 'lessons'];
export const FOLK_GAMES = ['oanquan', 'taptamvong', 'oantuti', 'choichuyen', 'chichi', 'nuna', 'loco', 'bitmat', 'rongran'];
export const EXPLORE_GAMES = ['market', 'music', 'festival'];
export const EXPLORE_APPS = ['flock', 'smash'];
export const THINKING_GAMES = ['go', 'chess', 'cards', 'fish'];
// Games with the whole body, in front of the camera (Trò chơi vận động).
export const MOVE_GAMES = ['body', 'bubbles', 'freeze', 'stork', 'rope', 'train', 'drum', 'fruit', 'kite', 'cau'];
export const ALL_GAMES = [...LEARNING_GAMES, ...MOVE_GAMES, ...FOLK_GAMES, ...THINKING_GAMES, ...EXPLORE_GAMES];
