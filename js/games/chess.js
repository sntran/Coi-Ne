// Thinking game: Cờ vua (chess) puzzles. The child learns chess one idea at a time:
// how each piece moves (levels 1 to 3), which piece can take (4), take all the pawns (5),
// keep the king safe (6), check (7), and checkmate in one move (8). Each level has 3 steps
// from easy to hard, and the progress stays on the device. See js/logic/chess.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, answer, tryAgain, wait, reloadGame, burst } from '../core/ui.js';
import { mascot } from '../core/mascot.js';
import { gameLevel, gameStep } from '../core/state.js';
import {
  makeRound, startState, stepTo, stateMoves, moves, canTake, dangerOf, legalMoves, judgeMove, goodWhiteMoves,
} from '../logic/chess.js';

const INK = '#4f3540';

const SHAPES = {
  pawn: '<circle cx="50" cy="31" r="12"/><path d="M38 78 Q40 56 44 45 H56 Q60 56 62 78 Z"/><path d="M37 47 H63" fill="none"/>',
  rook: '<path d="M34 78 L37 43 H63 L66 78 Z"/><path d="M30 43 V20 H39 V28 H46 V20 H54 V28 H61 V20 H70 V43 Z"/>',
  bishop: '<circle cx="50" cy="15" r="5"/><path d="M50 21 C34 33 34 51 42 59 H58 C66 51 66 33 50 21 Z"/><path d="M55 31 L46 44" fill="none"/><path d="M40 59 L35 78 H65 L60 59 Z"/>',
  queen: '<path d="M27 30 L36 60 H64 L73 30 L61 45 L50 23 L39 45 Z"/><circle cx="27" cy="27" r="5"/><circle cx="50" cy="19" r="5"/><circle cx="73" cy="27" r="5"/><path d="M36 60 L32 78 H68 L64 60 Z"/>',
  king: '<path d="M50 6 V22 M43 13 H57" fill="none"/><path d="M31 37 Q50 16 69 37 L62 58 H38 Z"/><path d="M38 58 L33 78 H67 L62 58 Z"/>',
  knight: '<path d="M33 78 C31 62 38 54 46 47 C40 49 32 53 26 51 C21 47 23 41 29 36 L43 24 L45 13 L54 21 C67 23 75 38 73 52 C71 64 68 72 68 78 Z"/><circle cx="47" cy="32" r="3.2" class="eye"/><path d="M58 24 C64 32 66 44 64 56" fill="none"/>',
};

/** A chess piece. The black pieces are the pieces of the other side. */
export function pieceSvg(piece, black = false) {
  const fill = black ? '#4f3540' : '#fff8ec';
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
// After this many wrong moves in a round, Sỏi shows a hint.
const HINT_AFTER = 2;
// A round with not more than this many wrong moves was a good round.
const GOOD_WRONGS = 1;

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
  let wrongs = 0;
  // The squares in danger that show now (safe rounds), and the square that shines as a hint.
  let showDanger = new Set();
  let hintSq = -1;

  const squares = el('div', { class: 'chess-squares', attrs: { role: 'group', 'aria-label': t('chess.board') } });
  const pieces = el('div', { class: 'chess-pieces', attrs: { 'aria-hidden': 'true' } });
  const boardBox = el('div', { class: 'chess-board' }, [squares, pieces]);
  const steps = el('div', { class: 'chess-steps', attrs: { 'aria-hidden': 'true' } });
  const soi = mascot('happy', 'chess-soi');
  const side = el('div', { class: 'chess-side' }, [steps, soi]);
  screen.stage.replaceChildren(el('div', { class: 'chess-layout' }, [boardBox, side]));

  const starMode = () => ['stars', 'pawns', 'safe'].includes(round.mode);
  const moveMode = () => round.mode === 'check' || round.mode === 'mate';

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

  // The round and the place of the piece are on the board for the browser checks (tools/browser/play.mjs).
  function mark() {
    boardBox.dataset.mode = round.mode;
    boardBox.dataset.round = JSON.stringify(round);
    boardBox.dataset.at = state ? String(state.at) : '';
    boardBox.dataset.picked = state ? state.picked.join(',') : '';
  }

  // Star rounds -----------------------------------------------------------------------------------

  // Draw the stars, the rocks, the danger squares, and the dots of the squares that the piece can go to.
  function drawStars() {
    const dots = new Set(stateMoves(state));
    const guards = new Set(state.guards.map((g) => g.at));
    const pawns = state.mode === 'pawns';
    [...squares.children].forEach((b, sq) => {
      const left = state.stars.includes(sq) && !state.picked.includes(sq);
      const star = left && !pawns;
      const rock = state.rocks.includes(sq);
      b.classList.toggle('is-dot', dots.has(sq));
      b.classList.toggle('has-star', star);
      b.classList.toggle('has-pawn', left && pawns);
      b.classList.toggle('is-danger', showDanger.has(sq));
      b.classList.remove('is-hint', 'is-chosen', 'is-target');
      b.innerHTML = star ? `<span class="chess-thing chess-star">${STAR}</span>` : rock ? `<span class="chess-thing chess-rock">${ROCK}</span>` : '';
      let label = 'chess.square';
      if (rock) label = 'chess.rock';
      else if (left && pawns) label = 'chess.pawn';
      else if (guards.has(sq)) label = 'chess.blackPiece';
      b.setAttribute('aria-label', t(label));
    });
    if (state.limit !== null) {
      const leftMoves = state.limit - state.used;
      steps.replaceChildren(...Array.from({ length: state.limit }, (_, i) => el('span', { class: `chess-step ${i < leftMoves ? 'is-left' : ''}` })));
    } else steps.replaceChildren();
    mark();
  }

  function starPieces() {
    const list = [pieceNode(round.piece, round.start)];
    list[0].dataset.me = '1';
    if (round.mode === 'pawns') {
      for (const sq of round.stars) {
        const p = pieceNode('pawn', sq, true);
        p.dataset.pawn = String(sq);
        list.push(p);
      }
    }
    for (const g of round.guards) list.push(pieceNode(g.piece, g.at, true));
    pieces.replaceChildren(...list);
  }

  const me = () => pieces.querySelector('[data-me]');

  // Take and move rounds ------------------------------------------------------------------------

  function drawPick() {
    const white = chosen >= 0 ? round.whites[chosen] : null;
    let dots = new Set();
    let target = -1;
    if (white && round.mode === 'take') {
      const blocked = new Set(round.whites.filter((w) => w !== white).map((w) => w.at));
      dots = new Set(moves(white.piece, white.at, { n: round.n, blocked, stops: new Set([round.pawn]) }));
      target = round.pawn;
    } else if (white) {
      dots = new Set(legalMoves(round, chosen));
    }
    const rocks = round.rocks || [];
    [...squares.children].forEach((b, sq) => {
      b.classList.toggle('is-dot', dots.has(sq) && sq !== target);
      b.classList.toggle('is-target', dots.has(sq) && sq === target);
      b.classList.toggle('is-chosen', Boolean(white) && white.at === sq);
      b.classList.toggle('is-hint', sq === hintSq && chosen < 0);
      b.classList.remove('has-star', 'has-pawn', 'is-danger');
      b.innerHTML = rocks.includes(sq) ? `<span class="chess-thing chess-rock">${ROCK}</span>` : '';
      const w = round.whites.find((x) => x.at === sq);
      let label = w ? t(`chess.piece.${w.piece}`) : t('chess.square');
      if (sq === round.pawn) label = t('chess.pawn');
      if (sq === round.king) label = t('chess.blackKing');
      if (rocks.includes(sq)) label = t('chess.rock');
      b.setAttribute('aria-label', label);
    });
    steps.replaceChildren();
    mark();
  }

  function pickPieces() {
    const list = round.whites.map((w, i) => {
      const node = pieceNode(w.piece, w.at);
      node.dataset.white = String(i);
      return node;
    });
    if (round.mode === 'take') list.push(pieceNode('pawn', round.pawn, true));
    else {
      const k = pieceNode('king', round.king, true);
      k.dataset.king = '1';
      list.push(k);
    }
    pieces.replaceChildren(...list);
  }

  // Rounds --------------------------------------------------------------------------------------

  const INTRO = { pawns: 'chess.introPawns', safe: 'chess.introSafe', take: 'chess.introTake', check: 'chess.introCheck', mate: 'chess.introMate' };

  function goalWords() {
    if (round.mode === 'take') return ['chess.take'];
    if (round.mode === 'check') return ['chess.check'];
    if (round.mode === 'mate') return ['chess.mate'];
    if (round.mode === 'pawns') return [{ key: 'chess.pawns', params: { n: round.limit } }];
    // In step 1 the red squares show from the start, so that the child sees the idea first.
    if (round.mode === 'safe') return [{ key: 'chess.safe', params: { n: round.limit } }, ...(round.step === 1 ? ['chess.dangerShow'] : [])];
    return [round.limit !== null ? { key: 'chess.limit', params: { n: round.limit } } : 'chess.stars'];
  }

  async function newRound() {
    busy = true;
    chosen = -1;
    wrongs = 0;
    hintSq = -1;
    showDanger = new Set();
    round = makeRound(level, gameStep('chess'));
    if (squares.children.length !== round.n * round.n) build(round.n);
    const goal = goalWords();
    if (!starMode()) {
      state = null;
      pickPieces();
      drawPick();
      screen.setInstruction(goal);
      const intro = !introDone ? [INTRO[round.mode]] : [];
      introDone = true;
      await screen.say([...intro, ...goal]);
      if (alive) busy = false;
      return;
    }
    state = startState(round);
    if (round.mode === 'safe' && round.step === 1) showDanger = new Set(dangerOf(state).keys());
    starPieces();
    drawStars();
    const how = round.mode === 'safe' ? [] : [`chess.how.${round.piece}`];
    screen.setInstruction([...how, ...goal]);
    if (!introDone) {
      // The first time: Sỏi tells the idea of the level, and the piece shows how it moves.
      introDone = true;
      lastPiece = round.piece;
      await speak(INTRO[round.mode] || 'chess.intro');
      if (!alive) return;
      if (round.mode === 'stars') await Promise.all([speak(`chess.how.${round.piece}`), showMoves()]);
      if (!alive) return;
      await screen.say(round.mode === 'pawns' ? [`chess.how.${round.piece}`, ...goal] : goal);
      screen.setInstruction([...how, ...goal]);
    } else {
      const fresh = round.piece !== lastPiece ? how : [];
      lastPiece = round.piece;
      await screen.say([...fresh, ...goal]);
    }
    if (alive) busy = false;
  }

  /** The piece goes to two of its squares and comes back. It picks up no star. */
  async function showMoves() {
    const pieceEl = me();
    const free = stateMoves(state).filter((sq) => !state.stars.includes(sq));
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
    if (starMode()) starTap(sq, b);
    else pickTap(sq, b);
  }

  /** One more wrong move. After some wrong moves, Sỏi shows a hint. */
  function wrongMove() {
    wrongs += 1;
    if (wrongs < HINT_AFTER) return false;
    if (round.mode === 'safe') showDanger = new Set(dangerOf(state).keys());
    if (round.mode === 'take') hintSq = round.whites[round.taker].at;
    if (moveMode()) hintSq = round.whites[goodWhiteMoves(round)[0].i].at;
    return true;
  }

  /** The round is done. Few wrong moves make a good round, and then the step can go up. */
  async function solved(anchor, words) {
    const res = await answer('chess', true, anchor, words, wrongs <= GOOD_WRONGS);
    if (!alive) return;
    if (res.levelUp) return reloadGame();
    await wait(300);
    if (alive) newRound();
  }

  async function starTap(sq, b) {
    const pieceEl = me();
    if (sq === state.at) {
      speak(`chess.how.${state.piece}`);
      shake(pieceEl);
      return;
    }
    const r = stepTo(state, sq);
    if (!r.ok) {
      shake(pieceEl);
      if (r.guard !== undefined) {
        // A square in danger: the black piece that can take the king there shakes, and the squares
        // that it can take show for a short time.
        busy = true;
        const hint = wrongMove();
        const g = state.guards[r.guard];
        const line = new Set([...dangerOf({ ...state, guards: [g] }).keys()]);
        const before = showDanger;
        showDanger = new Set([...before, ...line]);
        drawStars();
        shake(pieces.querySelector(`.chess-piece.is-black[data-sq="${g.at}"]`));
        await speak('chess.guarded');
        if (!alive) return;
        showDanger = hint ? new Set(dangerOf(state).keys()) : before;
        drawStars();
        if (hint) await speak('chess.dangerShow');
        if (alive) busy = false;
        return;
      }
      const blockedSq = state.rocks.includes(sq) || state.guards.some((g) => g.at === sq);
      speak(blockedSq ? 'chess.noGo' : `chess.how.${state.piece}`);
      return;
    }
    busy = true;
    state = r.state;
    sfx.pebble();
    pieceEl.classList.toggle('is-jump', state.piece === 'knight');
    place(pieceEl, sq);
    await wait(380);
    if (!alive) return;
    if (r.got && state.mode === 'pawns') pieces.querySelector(`[data-pawn="${sq}"]`)?.classList.add('is-taken');
    drawStars();
    if (r.got) {
      sfx.pop();
      burst(b);
    }
    if (r.done) return solved(b, [state.mode === 'pawns' ? 'chess.allTaken' : 'chess.star']);
    if (r.out) {
      await speak('chess.out');
      if (!alive) return;
      wrongMove();
      await tryAgain(pieceEl);
      if (!alive) return;
      state = startState(round);
      starPieces();
      await wait(100);
      drawStars();
    } else if (r.got) {
      await speak(state.mode === 'pawns' ? 'chess.taken1' : 'chess.star');
    }
    if (alive) busy = false;
  }

  async function pickTap(sq, b) {
    const i = round.whites.findIndex((w) => w.at === sq);
    if (i >= 0) {
      chosen = i;
      sfx.tap();
      drawPick();
      speak(`chess.how.${round.whites[i].piece}`);
      return;
    }
    if (round.mode === 'take') return takeTap(sq, b);
    if (chosen < 0) {
      speak(sq === round.king ? goalWords()[0] : 'chess.pickFirst');
      return;
    }
    const white = round.whites[chosen];
    const node = pieces.querySelector(`[data-white="${chosen}"]`);
    if (!legalMoves(round, chosen).includes(sq)) {
      shake(node);
      const kingNear = white.piece === 'king' && moves('king', white.at, { n: round.n }).includes(sq) && sq !== round.king;
      speak(kingNear ? 'chess.kingNear' : sq === round.king ? 'chess.noTakeKing' : `chess.how.${white.piece}`);
      return;
    }
    busy = true;
    const result = judgeMove(round, chosen, sq);
    sfx.pebble();
    node.classList.toggle('is-jump', white.piece === 'knight');
    place(node, sq);
    await wait(400);
    if (!alive) return;
    const kingNode = pieces.querySelector('[data-king]');
    const goal = round.mode === 'check' ? result.check : result.mate;
    if (goal) {
      kingNode.classList.add('is-check');
      sfx.pop();
      return solved(b, [round.mode === 'check' ? 'chess.checked' : 'chess.mated']);
    }
    if (round.mode === 'check') {
      await speak('chess.noCheck');
    } else if (result.stalemate) {
      await speak('chess.stalemate');
    } else {
      // The black king goes to a safe square, and maybe takes a white piece there.
      if (result.check) kingNode.classList.add('is-check');
      await wait(300);
      if (!alive) return;
      const taken = pieces.querySelector(`[data-white][data-sq="${result.escape}"]`);
      kingNode.classList.remove('is-check');
      place(kingNode, result.escape);
      sfx.tap();
      await wait(380);
      taken?.classList.add('is-taken');
      await speak('chess.escaped');
    }
    if (!alive) return;
    const hint = wrongMove();
    // Back to the start of the round.
    chosen = -1;
    pickPieces();
    drawPick();
    if (hint) await speak('chess.hintPiece');
    if (alive) busy = false;
  }

  async function takeTap(sq, b) {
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
      const hint = wrongMove();
      chosen = -1;
      drawPick();
      if (hint) await speak('chess.hintPiece');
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
    return solved(b, ['chess.taken']);
  }

  newRound();
  return () => {
    alive = false;
  };
}
