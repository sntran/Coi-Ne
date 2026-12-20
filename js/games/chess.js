// Thinking game: Cờ vua (chess) puzzles. The child learns how each piece moves.
// Levels 1 to 3: one piece picks up stars. Level 4: which piece can take the black pawn?
// See js/logic/chess.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, answer, wait, reloadGame, burst } from '../core/ui.js';
import { mascot } from '../core/mascot.js';
import { gameLevel } from '../core/state.js';
import { starRound, takeRound, startState, stepTo, moves, canTake } from '../logic/chess.js';

const INK = '#3b2a2a';

const SHAPES = {
  pawn: '<circle cx="50" cy="31" r="12"/><path d="M38 78 Q40 56 44 45 H56 Q60 56 62 78 Z"/><path d="M37 47 H63" fill="none"/>',
  rook: '<path d="M34 78 L37 43 H63 L66 78 Z"/><path d="M30 43 V20 H39 V28 H46 V20 H54 V28 H61 V20 H70 V43 Z"/>',
  bishop: '<circle cx="50" cy="15" r="5"/><path d="M50 21 C34 33 34 51 42 59 H58 C66 51 66 33 50 21 Z"/><path d="M55 31 L46 44" fill="none"/><path d="M40 59 L35 78 H65 L60 59 Z"/>',
  queen: '<path d="M27 30 L36 60 H64 L73 30 L61 45 L50 23 L39 45 Z"/><circle cx="27" cy="27" r="5"/><circle cx="50" cy="19" r="5"/><circle cx="73" cy="27" r="5"/><path d="M36 60 L32 78 H68 L64 60 Z"/>',
  king: '<path d="M50 6 V22 M43 13 H57" fill="none"/><path d="M31 37 Q50 16 69 37 L62 58 H38 Z"/><path d="M38 58 L33 78 H67 L62 58 Z"/>',
  knight: '<path d="M33 78 C31 62 38 54 46 47 C40 49 32 53 26 51 C21 47 23 41 29 36 L43 24 L45 13 L54 21 C67 23 75 38 73 52 C71 64 68 72 68 78 Z"/><circle cx="47" cy="32" r="3.2" class="eye"/><path d="M58 24 C64 32 66 44 64 56" fill="none"/>',
};

/** A chess piece. Black is the color of the pawn in level 4. */
export function pieceSvg(piece, black = false) {
  const fill = black ? '#3b2a2a' : '#fff8ec';
  const line = black ? '#120c0c' : INK;
  const eye = black ? '#fff8ec' : INK;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="90" rx="30" ry="5" fill="rgb(59 42 42 / 0.2)"/>
    <g fill="${fill}" stroke="${line}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" style="--eye:${eye}">
      ${SHAPES[piece]}<path d="M24 88 H76 L72 78 H28 Z"/>
    </g>
  </svg>`;
}

const STAR = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8 L61 36 L91 37 L67 56 L76 86 L50 69 L24 86 L33 56 L9 37 L39 36 Z" fill="#ffd166" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></svg>`;
const ROCK = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 78 C8 60 20 34 42 28 C60 22 82 30 88 52 C94 70 84 84 62 86 C42 88 20 88 14 78 Z" fill="#9aa3ad" stroke="${INK}" stroke-width="4"/><path d="M34 46 q10 -8 22 -6 M62 60 q8 2 12 10" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="4" stroke-linecap="round"/></svg>`;

export function mount(screen) {
  const level = gameLevel('chess');
  let alive = true;
  let busy = true;
  let round = null;
  let state = null;
  let chosen = -1;
  let lastPiece = '';
  let introDone = false;

  const squares = el('div', { class: 'chess-squares', attrs: { role: 'group', 'aria-label': t('chess.board') } });
  const pieces = el('div', { class: 'chess-pieces', attrs: { 'aria-hidden': 'true' } });
  const boardBox = el('div', { class: 'chess-board' }, [squares, pieces]);
  const steps = el('div', { class: 'chess-steps', attrs: { 'aria-hidden': 'true' } });
  const soi = mascot('happy', 'chess-soi');
  const side = el('div', { class: 'chess-side' }, [steps, soi]);
  screen.stage.replaceChildren(el('div', { class: 'chess-layout' }, [boardBox, side]));

  function build(n) {
    boardBox.style.setProperty('--n', n);
    squares.replaceChildren(...Array.from({ length: n * n }, (_, sq) => {
      const dark = (Math.floor(sq / n) + (sq % n)) % 2 === 1;
      const b = el('button', { class: `chess-sq ${dark ? 'is-dark' : ''}`, attrs: { type: 'button', 'aria-label': t('chess.square') }, dataset: { sq: String(sq) } });
      onTap(b, () => tapSquare(sq, b));
      return b;
    }));
  }

  function pieceNode(piece, sq, black = false) {
    const node = el('div', { class: `chess-piece ${black ? 'is-black' : ''}`, html: pieceSvg(piece, black), dataset: { piece } });
    place(node, sq);
    return node;
  }

  function place(node, sq) {
    const n = round.n;
    node.style.setProperty('--r', Math.floor(sq / n));
    node.style.setProperty('--c', sq % n);
    node.dataset.sq = String(sq);
  }

  function shake(node) {
    if (!node) return;
    node.classList.remove('wiggle');
    void node.offsetWidth;
    node.classList.add('wiggle');
  }

  // Draw the stars, the rocks, and the dots of the squares that the piece can go to.
  function drawStars() {
    const dots = new Set(moves(state.piece, state.at, { n: state.n, blocked: new Set(state.rocks) }));
    [...squares.children].forEach((b, sq) => {
      const star = state.stars.includes(sq) && !state.picked.includes(sq);
      const rock = state.rocks.includes(sq);
      b.classList.toggle('is-dot', dots.has(sq));
      b.classList.toggle('has-star', star);
      b.innerHTML = star ? `<span class="chess-thing chess-star">${STAR}</span>` : rock ? `<span class="chess-thing chess-rock">${ROCK}</span>` : '';
      b.setAttribute('aria-label', rock ? t('chess.rock') : t('chess.square'));
    });
    if (state.limit !== null) {
      const leftMoves = state.limit - state.used;
      steps.replaceChildren(...Array.from({ length: state.limit }, (_, i) => el('span', { class: `chess-step ${i < leftMoves ? 'is-left' : ''}` })));
    } else steps.replaceChildren();
  }

  function drawTake() {
    const white = chosen >= 0 ? round.whites[chosen] : null;
    const blocked = new Set(round.whites.filter((w) => w !== white).map((w) => w.at));
    const dots = white ? new Set(moves(white.piece, white.at, { n: round.n, blocked, stops: new Set([round.pawn]) })) : new Set();
    [...squares.children].forEach((b, sq) => {
      b.classList.toggle('is-dot', dots.has(sq) && sq !== round.pawn);
      b.classList.toggle('is-target', dots.has(sq) && sq === round.pawn);
      b.classList.toggle('is-chosen', Boolean(white) && white.at === sq);
      b.innerHTML = '';
      const w = round.whites.find((x) => x.at === sq);
      b.setAttribute('aria-label', sq === round.pawn ? t('chess.pawn') : w ? t(`chess.piece.${w.piece}`) : t('chess.square'));
    });
    steps.replaceChildren();
  }

  async function newRound() {
    busy = true;
    chosen = -1;
    round = level >= 4 ? takeRound() : starRound(level);
    if (squares.children.length !== round.n * round.n) build(round.n);
    if (level >= 4) {
      pieces.replaceChildren(
        ...round.whites.map((w, i) => {
          const node = pieceNode(w.piece, w.at);
          node.dataset.white = String(i);
          return node;
        }),
        pieceNode('pawn', round.pawn, true),
      );
      drawTake();
      if (!introDone) {
        introDone = true;
        await speak('chess.introTake');
        if (!alive) return;
      }
      await screen.say(['chess.take']);
    } else {
      state = startState(round);
      pieces.replaceChildren(pieceNode(round.piece, round.start));
      drawStars();
      const goal = round.limit !== null ? { key: 'chess.limit', params: { n: round.limit } } : 'chess.stars';
      screen.setInstruction([`chess.how.${round.piece}`, goal]);
      if (!introDone) {
        // The first time: Sỏi shows the board, and the piece shows how it moves.
        introDone = true;
        lastPiece = round.piece;
        await speak('chess.intro');
        if (!alive) return;
        await Promise.all([speak(`chess.how.${round.piece}`), showMoves()]);
        if (!alive) return;
        await screen.say([goal]);
        screen.setInstruction([`chess.how.${round.piece}`, goal]);
      } else {
        const how = round.piece !== lastPiece ? [`chess.how.${round.piece}`] : [];
        lastPiece = round.piece;
        await screen.say([...how, goal]);
      }
    }
    if (alive) busy = false;
  }

  /** The piece goes to two of its squares and comes back. It picks up no star. */
  async function showMoves() {
    const pieceEl = pieces.firstChild;
    const free = moves(state.piece, state.at, { n: state.n, blocked: new Set(state.rocks) }).filter((sq) => !state.stars.includes(sq));
    // The squares far from the start show the move best.
    const far = (sq) => Math.abs(Math.floor(sq / state.n) - Math.floor(state.at / state.n)) + Math.abs((sq % state.n) - (state.at % state.n));
    const show = free.sort((a, b) => far(b) - far(a)).slice(0, 2);
    pieceEl.classList.add('is-demo');
    pieceEl.classList.toggle('is-jump', state.piece === 'knight');
    for (const sq of show) {
      await wait(500);
      if (!alive) return;
      squares.children[sq].classList.add('is-shown');
      place(pieceEl, sq);
      sfx.pebble();
      await wait(800);
      if (!alive) return;
      place(pieceEl, state.at);
      squares.children[sq].classList.remove('is-shown');
    }
    await wait(400);
    pieceEl.classList.remove('is-demo');
  }

  function tapSquare(sq, b) {
    if (busy || !alive) return;
    if (level >= 4) takeTap(sq, b);
    else starTap(sq, b);
  }

  async function starTap(sq, b) {
    const pieceEl = pieces.firstChild;
    if (sq === state.at) {
      speak(`chess.how.${state.piece}`);
      shake(pieceEl);
      return;
    }
    const r = stepTo(state, sq);
    if (!r.ok) {
      shake(pieceEl);
      speak(state.rocks.includes(sq) ? 'chess.noGo' : `chess.how.${state.piece}`);
      return;
    }
    busy = true;
    state = r.state;
    sfx.pebble();
    pieceEl.classList.toggle('is-jump', state.piece === 'knight');
    place(pieceEl, sq);
    await wait(380);
    if (!alive) return;
    drawStars();
    if (r.got) {
      sfx.pop();
      burst(b);
    }
    if (r.done) {
      const res = await answer('chess', true, b, ['chess.star']);
      if (!alive) return;
      if (res.levelUp) return reloadGame();
      await wait(300);
      if (alive) newRound();
      return;
    }
    if (r.out) {
      await speak('chess.out');
      if (!alive) return;
      const res = await answer('chess', false, pieceEl);
      if (!alive) return;
      if (res.levelUp) return reloadGame();
      state = startState(round);
      place(pieceEl, state.at);
      await wait(380);
      drawStars();
    } else if (r.got) {
      await speak('chess.star');
    }
    if (alive) busy = false;
  }

  async function takeTap(sq, b) {
    const i = round.whites.findIndex((w) => w.at === sq);
    if (i >= 0) {
      chosen = i;
      sfx.tap();
      drawTake();
      speak(`chess.how.${round.whites[i].piece}`);
      return;
    }
    if (sq !== round.pawn) {
      speak(chosen >= 0 ? 'chess.take' : 'chess.pickFirst');
      return;
    }
    if (chosen < 0) {
      speak('chess.pickFirst');
      return;
    }
    const white = round.whites[chosen];
    const node = pieces.querySelector(`[data-white="${chosen}"]`);
    if (!canTake(white, round.pawn, round.whites, round.n)) {
      busy = true;
      shake(node);
      await speak('chess.cannot');
      if (!alive) return;
      const res = await answer('chess', false, node);
      if (!alive) return;
      // After some hard rounds in a row, the game goes back to an easier level.
      if (res.levelUp) return reloadGame();
      chosen = -1;
      drawTake();
      busy = false;
      return;
    }
    busy = true;
    sfx.pebble();
    const pawn = pieces.querySelector('.chess-piece.is-black');
    node.classList.toggle('is-jump', white.piece === 'knight');
    place(node, round.pawn);
    await wait(320);
    pawn.classList.add('is-taken');
    sfx.pop();
    await wait(400);
    if (!alive) return;
    const res = await answer('chess', true, b, ['chess.taken']);
    if (!alive) return;
    if (res.levelUp) return reloadGame();
    await wait(300);
    if (alive) newRound();
  }

  newRound();
  return () => {
    alive = false;
  };
}
