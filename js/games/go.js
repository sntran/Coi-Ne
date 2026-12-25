// Thinking game: Cờ vây (Go) with castles. A stone is a tower, and towers that touch make a fort.
// The empty places next to a fort are its roads. A fort with no road falls.
// The puzzles come from Tower Go (github.com/sntran/Go). See js/logic/go.js.
// Each level has steps from easy to hard. A puzzle that the child solved well is kept on the device,
// and the new puzzles come first. Each puzzle is turned or mirrored, so an old idea looks new.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, answer, tryAgain, wait, reloadGame } from '../core/ui.js';
import { PAPER, cut, crayon } from '../core/paper.js';
import { mascot } from '../core/mascot.js';
import { gameLevel, gameStep, readData, writeData } from '../core/state.js';
import {
  BLUE, RED, play, group, inDanger, isGoodMove, isReached, afterBlue, afterRed, redMove, punishLine,
  surroundRound, levelPuzzles, puzzleBoard, nextPuzzle, turnPuzzle, SURROUND_KINDS,
} from '../logic/go.js';

// The paper of a tower, and the crayon on it.
const COLORS = { b: ['deep', 'blue'], r: ['red', 'orange'] };
// After this many wrong moves on one puzzle, the answer place glows.
const HINT_AFTER = 2;
// A puzzle with not more than this many wrong moves was a good round, and the child solved it well.
const GOOD_WRONGS = 1;
// The ids of the puzzles that the child solved well.
const SOLVED = 'go-solved';
const solvedIds = () => {
  const list = readData(SOLVED, []);
  return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
};

let bankPromise = null;
function loadBank() {
  bankPromise ||= fetch('data/go-puzzles.json').then((r) => r.json());
  return bankPromise;
}

/** A castle tower. The picture is the same for both colors. */
export function towerSvg(color) {
  const [paper, wax] = COLORS[color];
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    ${cut('M19 89 L21 38 L19 36 L19 18 L32 18 L32 29 L44 29 L44 18 L56 18 L56 29 L68 29 L68 18 L81 18 L81 36 L79 38 L81 89 Z', paper, { step: 9, high: 1.8 })}
    ${crayon('M26 42 H74 M27 56 H36 M64 54 H74 M27 72 H35 M66 72 H74', wax, 4, 0.5)}
    ${cut('M39 89 L39 70 C40 58 60 58 61 70 L61 89 Z', 'brown', { flat: true })}</svg>`;
}

export function mount(screen) {
  const level = gameLevel('go');
  let alive = true;
  let busy = true;
  /** Sỏi tells the goal now. The child can play already. A touch at a wrong place does not stop the words. */
  let telling = false;
  let board = null;
  let goal = null;
  let left = 0;
  let puzzle = null;
  let wrongs = 0;
  let firstMove = true;
  let lastRed = -1;
  let lastId = null;
  let introDone = false;

  const grid = el('div', { class: 'go-grid', attrs: { role: 'group', 'aria-label': t('go.board') } });
  const lines = el('div', { class: 'go-lines', attrs: { 'aria-hidden': 'true' } });
  const boardBox = el('div', { class: 'go-board' }, [lines, grid]);
  const soi = mascot('happy', 'go-soi');
  screen.stage.replaceChildren(el('div', { class: 'go-layout' }, [boardBox, soi]));

  function drawLines(n) {
    // The roads of the board go through the middle of each place.
    const step = 100 / n;
    const a = step / 2;
    const b = 100 - step / 2;
    let path = '';
    for (let i = 0; i < n; i++) {
      const x = a + i * step;
      path += `M${x} ${a} V${b} M${a} ${x} H${b} `;
    }
    lines.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" stroke="${PAPER.white}" stroke-width="1.1" stroke-linecap="round" fill="none"/></svg>`;
  }

  function buildGrid(n) {
    boardBox.style.setProperty('--n', n);
    boardBox.classList.toggle('is-large', n > 5);
    drawLines(n);
    grid.replaceChildren(...Array.from({ length: n * n }, (_, p) => {
      const spot = el('button', { class: 'go-spot', attrs: { type: 'button', 'aria-label': t('go.spot') }, dataset: { p: String(p) } });
      onTap(spot, () => tapSpot(p, spot));
      return spot;
    }));
  }

  /** The roads that show as rings: the roads of the target fort. */
  function roads() {
    // In some nets of level 6, the child counts the roads without the rings.
    if (!board || !goal || puzzle?.hideRoads) return [];
    const g = group(board, goal.target);
    return g ? g.libs : [];
  }

  function draw({ falling = [] } = {}) {
    const ring = new Set(roads());
    const shaking = new Set(inDanger(board));
    const glow = wrongs >= HINT_AFTER && firstMove && puzzle ? puzzle.answer : -1;
    [...grid.children].forEach((spot, p) => {
      const c = board.s[p];
      spot.classList.toggle('is-road', !c && ring.has(p));
      spot.classList.toggle('is-hint', p === glow);
      spot.classList.toggle('is-danger', Boolean(c) && shaking.has(p));
      spot.classList.toggle('is-new', p === lastRed);
      spot.dataset.color = c || '';
      const had = spot.dataset.drawn || '';
      if (had !== c) {
        spot.dataset.drawn = c;
        spot.innerHTML = c ? `<span class="go-tower">${towerSvg(c)}</span>` : '';
      }
    });
    for (const { p, color } of falling) {
      const spot = grid.children[p];
      const ghost = el('span', { class: 'go-tower is-falling', html: towerSvg(color) });
      spot.append(ghost);
      setTimeout(() => ghost.remove(), 900);
    }
  }

  function instruction() {
    if (goal.type === 'surround') return !introDone ? ['go.intro'] : ['go.surround'];
    // On the first puzzle of a large board, Sỏi tells about the board.
    const first = !introDone && board.n > 5 ? ['go.bigBoard'] : [];
    const hidden = puzzle?.hideRoads ? ['go.noRings'] : [];
    if (goal.moves === 1) return [...first, goal.type === 'capture' ? 'go.catch' : 'go.save', ...hidden];
    return [...first, goal.type === 'capture' ? { key: 'go.catchMore', params: { n: goal.moves } } : 'go.saveMore', ...hidden];
  }

  function sayInstruction() {
    const items = instruction();
    introDone = true;
    return screen.say(items);
  }

  async function newRound() {
    busy = true;
    wrongs = 0;
    firstMove = true;
    lastRed = -1;
    const step = gameStep('go');
    if (level <= 1) {
      const r = surroundRound(5, Math.random, SURROUND_KINDS[step - 1]);
      puzzle = null;
      board = r.board;
      goal = r.goal;
      left = Infinity;
    } else {
      const bank = await loadBank();
      if (!alive) return;
      const base = nextPuzzle(levelPuzzles(bank, level, step), solvedIds(), Math.random, lastId);
      lastId = base.id;
      puzzle = turnPuzzle(base, Math.floor(Math.random() * 8));
      board = puzzleBoard(puzzle);
      goal = puzzle.goal;
      left = goal.moves;
    }
    boardBox.dataset.left = String(left);
    if (grid.children.length !== board.n * board.n) buildGrid(board.n);
    // The goal is on the board for the browser checks (tools/browser/play.mjs).
    boardBox.dataset.goal = `${goal.type}:${goal.target}`;
    boardBox.dataset.puzzle = puzzle ? puzzle.id : '';
    draw();
    busy = false;
    telling = true;
    await sayInstruction();
    telling = false;
  }

  async function tapSpot(p, spot) {
    if (busy || !alive) return;
    if (board.s[p]) {
      nudge(spot);
      if (!telling) speak('go.full');
      return;
    }
    if (goal.type === 'surround') return surroundTap(p, spot);
    const before = board;
    const r = play(board, BLUE, p);
    if (!r.ok) {
      nudge(spot);
      if (!telling) speak(r.why === 'ko' ? 'go.ko' : 'go.noRoad');
      return;
    }
    busy = true;
    sfx.pebble();
    lastRed = -1;
    board = r.board;
    draw({ falling: r.captured.map((q) => ({ p: q, color: RED })) });
    if (r.captured.length) sfx.pop();
    // Let the new tower show before the check, which can take a short time.
    await wait(120);
    if (!alive) return;
    const good = isGoodMove(goal, before, left, p);
    const nextLeft = afterBlue(goal, left);
    if (good && isReached(goal, board, nextLeft)) return win(spot);
    if (good) {
      firstMove = false;
      left = nextLeft;
      await wait(500);
      if (!alive) return;
      const red = redMove(goal, board, left);
      if (red !== 'pass') await redPlays(red);
      left = afterRed(goal, left);
      boardBox.dataset.left = String(left);
      if (!alive) return;
      busy = false;
      speak('go.yourTurn');
      return;
    }
    await punish(before, nextLeft, spot);
  }

  async function redPlays(move) {
    const r = play(board, RED, move);
    board = r.board;
    lastRed = move;
    sfx.tap();
    draw({ falling: r.captured.map((q) => ({ p: q, color: BLUE })) });
    if (r.captured.length) sfx.down();
    await wait(r.captured.length ? 900 : 600);
  }

  /** Show why the move was wrong, then go back to the board before the move. */
  async function punish(before, nextLeft, spot) {
    const line = punishLine(goal, board, nextLeft);
    for (const step of line) {
      if (!alive) return;
      await wait(300);
      if (step.color === RED) await redPlays(step.move);
      else {
        board = play(board, BLUE, step.move).board;
        lastRed = -1;
        sfx.pebble();
        draw();
        await wait(500);
      }
    }
    if (!alive) return;
    const fell = goal.type === 'escape' && board.s[goal.target] !== BLUE;
    await speak(goal.type === 'capture' ? 'go.escaped' : fell ? 'go.lost' : 'go.danger');
    if (!alive) return;
    // A wrong move is not a lost round. The round ends when the child solves the puzzle.
    wrongs += 1;
    await tryAgain(spot);
    if (!alive) return;
    board = before;
    lastRed = -1;
    draw();
    if (wrongs >= HINT_AFTER) await speak(goal.type === 'capture' ? 'go.hintCatch' : 'go.hintSave');
    if (alive) busy = false;
  }

  function surroundTap(p, spot) {
    if (!roads().includes(p)) {
      nudge(spot);
      if (telling) return;
      wrongs += 1;
      speak('go.notRoad');
      return;
    }
    sfx.pebble();
    const r = play(board, BLUE, p);
    board = r.board;
    draw({ falling: r.captured.map((q) => ({ p: q, color: RED })) });
    if (r.captured.length) return win(spot);
    const n = roads().length;
    speak(n === 1 ? 'go.oneRoad' : 'go.roadsLeft', { n });
  }

  function nudge(spot) {
    sfx.tap();
    spot.classList.remove('wiggle');
    void spot.offsetWidth;
    spot.classList.add('wiggle');
  }

  async function win(spot) {
    busy = true;
    sfx.pop();
    await wait(700);
    if (!alive) return;
    // Few wrong moves: a good round, and the puzzle is kept as solved. Else it comes again later.
    const good = wrongs <= GOOD_WRONGS;
    if (good && puzzle) {
      const solved = solvedIds();
      if (!solved.includes(puzzle.id)) writeData(SOLVED, [...solved, puzzle.id]);
    }
    const res = await answer('go', true, spot, [goal.type === 'escape' ? 'go.saved' : 'go.fell'], good);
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
