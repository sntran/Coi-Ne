// Folk game 8: Ô ăn quan. The child plays against Sỏi.

import { kidFace } from '../core/puppet.js';
import { PAPER, cut, wax } from '../core/paper.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, svgEl, onTap, iconButton, answer, wait, burst, reloadGame } from '../core/ui.js';
import { roughPath } from '../logic/paper.js';
import { mascot, setExpression } from '../core/mascot.js';
import { playStory } from '../core/story.js';
import { gameLevel, gameStep } from '../core/state.js';
import {
  createGame, playMove, chooseMove, owner, isQuan, next, score, sideIsEmpty, LEVEL_RULES, soiSkill,
} from '../logic/oanquan.js';

const INK = PAPER.ink;
const STORY = [
  { scene: 'village', key: 'story.oanquan.1' },
  { scene: 'oanquan', key: 'story.oanquan.2' },
  { scene: 'soi', key: 'story.oanquan.3' },
];

// Places on the board in the horizontal layout (viewBox 0 0 720 320).
function cellBox(i) {
  if (i >= 1 && i <= 5) return { x: 110 + (i - 1) * 100, y: 60, w: 100, h: 100 };
  if (i >= 7 && i <= 11) return { x: 110 + (11 - i) * 100, y: 160, w: 100, h: 100 };
  return null;
}
function center(i) {
  if (i === 0) return { x: 62, y: 160 };
  if (i === 6) return { x: 658, y: 160 };
  const b = cellBox(i);
  return { x: b.x + 50, y: b.y + 50 };
}

// The board: a sheet of paper on the ground, the two half circles, and the lines of the squares in crayon.
const QUAN = ['M110 60 A100 100 0 0 0 110 260 Z', 'M610 60 A100 100 0 0 1 610 260 Z'];
const CHALK = `${roughPath('M110 60 L610 60 M110 160 L610 160 M110 260 L610 260 M110 60 L110 260 M210 60 L210 260 M310 60 L310 260 M410 60 L410 260 M510 60 L510 260 M610 60 L610 260', { size: 0.9, step: 14 })} M110 60 A100 100 0 0 0 110 260 M610 60 A100 100 0 0 1 610 260`;
const SHEET = cut('M110 48 L610 48 C684 52 722 104 722 160 C722 216 684 268 610 272 L110 272 C36 268 -2 216 -2 160 C-2 104 36 52 110 48 Z', 'cream', { step: 16, high: 2 });
function ground() {
  const g = svgEl('g');
  g.innerHTML = SHEET;
  return g;
}

const PEBBLE_COLORS = ['stone', 'tan', 'pale', 'brown', 'stone', 'sea'].map((name) => PAPER[name]);
function pebbles(i, count, fresh = false) {
  const c = center(i);
  const g = svgEl('g', { class: 'oaq-pebbles' });
  const spread = isQuan(i) ? 9 : 8.2;
  const offset = isQuan(i) ? 34 : 0;
  for (let k = 0; k < count; k++) {
    const r = spread * Math.sqrt(k + 0.6);
    const a = k * 2.39996 + i;
    const x = c.x + Math.cos(a) * Math.min(r, 40) + (i === 0 ? -10 : i === 6 ? 10 : 0);
    const y = c.y + Math.sin(a) * Math.min(r, 40) + (isQuan(i) ? offset * (k % 2 ? 1 : -1) * 0.5 : 0);
    // The pebble that just fell into the square pops.
    const isNew = fresh && k === count - 1;
    g.append(svgEl('ellipse', { cx: (x + 0.6).toFixed(1), cy: (y + 1.8).toFixed(1), rx: 7.5, ry: 6, fill: INK, opacity: 0.25 }), svgEl('ellipse', {
      cx: x.toFixed(1), cy: y.toFixed(1), rx: 7.5, ry: 6, fill: PEBBLE_COLORS[(k + i) % PEBBLE_COLORS.length],
      class: isNew ? 'oaq-new' : null,
    }));
  }
  return g;
}

export function mount(screen) {
  const level = gameLevel('oanquan');
  const rules = LEVEL_RULES[level];
  let game = createGame(rules);
  let view = structuredClone(game);
  let busy = false;
  let selected = null;
  let alive = true;
  const vertical = matchMedia('(max-width: 600px) and (orientation: portrait)');

  const soi = mascot('happy', 'oaq-soi');
  const soiPocket = el('div', { class: 'oaq-pocket' });
  const kidPocket = el('div', { class: 'oaq-pocket' });
  const board = svgEl('svg', { class: 'oaq-board', role: 'img' });
  // The board is drawn again after each change. The hand is in its own layer, so it can move.
  const cellsG = svgEl('g');
  const handText = svgEl('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 24, 'font-weight': 900, fill: INK });
  const handFace = svgEl('g', {}, [handText]);
  const handG = svgEl('g', { class: 'oaq-hand', transform: 'translate(360 160)' }, [
    svgEl('circle', { r: 30, class: 'oaq-hand-ring' }),
    svgEl('circle', { r: 24, fill: PAPER.white }),
    svgEl('ellipse', { cx: 0, cy: 16, rx: 9, ry: 7, fill: PAPER.stone }),
    handFace,
  ]);
  const rootG = svgEl('g', {}, [cellsG, handG]);
  board.append(rootG);
  // What changed in the last move: 'picked', 'sown', or 'taken' for each place.
  const trail = new Map();
  let fresh = null;
  let soiChoice = null;
  let inHand = 0;
  let explained = false;
  const soiRow = el('div', { class: 'oaq-row oaq-row-soi' }, [soi, soiPocket]);
  const kidRow = el('div', { class: 'oaq-row oaq-row-kid' }, [el('div', { class: 'oaq-kid', html: kidIcon() }), kidPocket]);
  const layout = el('div', { class: 'oaq-layout' }, [soiRow, el('div', { class: 'oaq-board-wrap' }, [board]), kidRow]);
  if (rules.sowOnly) soiRow.classList.add('is-quiet');

  screen.tools.replaceChildren(iconButton('again', 'ui.again', () => restart(), 'tool-btn'));

  function kidIcon() {
    return kidFace('na');
  }

  function pocket(node, player) {
    const c = view.captured[player];
    const stones = Array.from({ length: c.stones }, () => el('span', { class: 'oaq-stone' }));
    node.replaceChildren(
      el('span', { class: 'oaq-pebble-icon' }),
      el('span', { class: 'oaq-count', text: String(c.pebbles) }),
      ...stones,
    );
  }

  function render() {
    const isV = vertical.matches;
    board.setAttribute('viewBox', isV ? '0 0 320 720' : '0 0 720 320');
    rootG.setAttribute('transform', isV ? 'translate(320 0) rotate(90)' : '');
    handFace.setAttribute('transform', isV ? 'rotate(-90)' : '');
    const g = cellsG;
    g.replaceChildren();
    // The board is drawn on the ground.
    const mark = (i) => (trail.has(i) ? ` is-${trail.get(i)}` : '');
    g.append(ground(), svgEl('path', { d: QUAN[0], class: `oaq-quan${mark(0)}`, fill: PAPER.straw }), svgEl('path', { d: QUAN[1], class: `oaq-quan${mark(6)}`, fill: PAPER.straw }));
    for (let i = 0; i < 12; i++) {
      if (isQuan(i)) continue;
      const b = cellBox(i);
      const mine = owner(i) === 0;
      const pick = soiChoice && soiChoice.pos === i ? ' is-soi-pick' : '';
      const cell = svgEl('g', { class: `oaq-cell ${mine ? 'is-mine' : ''} ${selected === i ? 'is-selected' : ''}${mark(i)}${pick}`, 'data-pos': i });
      cell.append(svgEl('rect', { x: b.x, y: b.y, width: b.w, height: b.h, class: 'oaq-square', fill: PAPER.straw }));
      g.append(cell);
    }
    g.append(svgEl('path', { d: CHALK, class: 'oaq-chalk', fill: 'none', stroke: wax('brown'), 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    for (let i = 0; i < 12; i++) {
      const c = center(i);
      if (isQuan(i) && view.stones[i]) {
        g.append(svgEl('ellipse', { cx: c.x + (i === 0 ? -7 : 9), cy: c.y + 4, rx: 26, ry: 20, fill: INK, opacity: 0.25, class: 'oaq-big' }));
        g.append(svgEl('ellipse', { cx: c.x + (i === 0 ? -8 : 8), cy: c.y, rx: 26, ry: 20, fill: PAPER.sea, class: 'oaq-big' }));
      }
      g.append(pebbles(i, view.cells[i], fresh === i));
      const n = view.cells[i];
      if (!isQuan(i) || n > 0) {
        const bx = isQuan(i) ? c.x + (i === 0 ? -30 : 30) : cellBox(i).x + 86;
        const by = isQuan(i) ? c.y - 58 : cellBox(i).y + 14;
        const badge = svgEl('g', { class: 'oaq-num', transform: `translate(${bx} ${by})${isV ? ' rotate(-90)' : ''}` });
        badge.append(svgEl('circle', { r: 14.5, fill: PAPER.white }));
        const tx = svgEl('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 17, 'font-weight': 800, fill: INK });
        tx.textContent = String(n);
        badge.append(tx);
        g.append(badge);
      }
    }
    if (soiChoice) {
      // Sỏi shows the square and the way before Sỏi moves.
      const from = center(soiChoice.pos);
      const to = center(next(soiChoice.pos, soiChoice.dir));
      const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
      const arrow = svgEl('g', { class: 'oaq-arrow is-soi', transform: `translate(${to.x} ${to.y}) rotate(${angle})` });
      const pulse = svgEl('g', { class: 'oaq-arrow-pulse' });
      pulse.append(svgEl('circle', { r: 40, fill: PAPER.stone, stroke: PAPER.white, 'stroke-width': 5 }));
      pulse.append(svgEl('path', { d: 'M-18 0 H16 M4 -14 L18 0 L4 14', fill: 'none', stroke: PAPER.white, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      arrow.append(pulse);
      g.append(arrow);
    }
    if (selected != null && !busy) {
      for (const dir of [1, -1]) {
        const from = center(selected);
        const to = center(next(selected, dir));
        const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
        const arrow = svgEl('g', { class: 'oaq-arrow', transform: `translate(${to.x} ${to.y}) rotate(${angle})` });
        const pulse = svgEl('g', { class: 'oaq-arrow-pulse' });
        pulse.append(svgEl('circle', { r: 44, fill: PAPER.green, stroke: PAPER.white, 'stroke-width': 5 }));
        pulse.append(svgEl('path', { d: 'M-18 0 H16 M4 -14 L18 0 L4 14', fill: 'none', stroke: PAPER.white, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        arrow.append(pulse);
        onTap(arrow, () => chooseDir(dir));
        g.append(arrow);
      }
    }
    pocket(soiPocket, 1);
    pocket(kidPocket, 0);
  }

  board.addEventListener('pointerup', (e) => {
    if (e.target.closest('.oaq-arrow')) return;
    const cell = e.target.closest('.oaq-cell');
    if (!cell || busy || game.over || game.turn !== 0) return;
    const pos = Number(cell.dataset.pos);
    if (owner(pos) !== 0) {
      speak('oanquan.notYours');
      return;
    }
    if (game.cells[pos] === 0) {
      speak('oanquan.emptySquare');
      return;
    }
    sfx.tap();
    selected = pos;
    render();
    screen.say('oanquan.chooseDir');
  });

  // Sỏi plays a little slower, so the child can see each pebble.
  const pace = (player) => (rules.sowOnly ? 750 : player === 1 ? 750 : 600);

  /** The hand holds the pebbles and moves above the squares. The number shows the pebbles in the hand. */
  function moveHand(pos, player) {
    const c = center(pos);
    handG.style.transform = `translate(${c.x}px, ${c.y - 30}px)`;
    handG.classList.add('is-on');
    handG.classList.toggle('is-soi', player === 1);
    handText.textContent = String(inHand);
  }

  function hideHand() {
    handG.classList.remove('is-on');
  }

  async function animate(events, player) {
    let picks = 0;
    for (const ev of events) {
      if (!alive) return;
      if (ev.type === 'pick') {
        inHand = ev.count;
        view.cells[ev.pos] = 0;
        selected = null;
        soiChoice = null;
        fresh = null;
        trail.set(ev.pos, 'picked');
        render();
        moveHand(ev.pos, player);
        sfx.tap();
        picks += 1;
        // The player picks up the pebbles of the next square and goes on. The count starts again.
        if (picks > 1) await speak('oanquan.continue');
        await wait(500);
      } else if (ev.type === 'drop') {
        inHand -= 1;
        moveHand(ev.pos, player);
        await wait(260);
        if (!alive) return;
        view.cells[ev.pos] += 1;
        fresh = ev.pos;
        trail.set(ev.pos, 'sown');
        render();
        sfx.pebble();
        if (inHand === 0) hideHand();
        await Promise.all([Promise.race([speak(`num.${ev.count}`), wait(1100)]), wait(pace(player))]);
      } else if (ev.type === 'capture') {
        hideHand();
        fresh = null;
        // The square shines first, and then the pebbles go to the player.
        trail.set(ev.pos, 'taken');
        render();
        await wait(600);
        if (!alive) return;
        view.cells[ev.pos] = 0;
        if (ev.stone) view.stones[ev.pos] = false;
        view.captured[player].pebbles += ev.pebbles;
        if (ev.stone) view.captured[player].stones += 1;
        render();
        sfx.happy();
        burst(player === 0 ? kidPocket : soiPocket);
        const key = player === 0 ? (ev.stone ? 'oanquan.captureQuan' : 'oanquan.capture') : (ev.stone ? 'oanquan.soiCaptureQuan' : 'oanquan.soiCapture');
        await speak(key);
      } else if (ev.type === 'stop') {
        hideHand();
        if (ev.reason === 'quan') await speak('oanquan.stopQuan');
        else if (ev.reason === 'empty') await speak('oanquan.stopEmpty');
      } else if (ev.type === 'refill') {
        await speak(ev.borrowed ? 'oanquan.refillBorrow' : 'oanquan.refill');
      }
    }
  }

  async function chooseDir(dir) {
    if (busy || selected == null) return;
    const pos = selected;
    busy = true;
    sfx.tap();
    trail.clear();
    const result = playMove(game, pos, dir);
    await animate(result.events, 0);
    hideHand();
    fresh = null;
    game = result.state;
    view = structuredClone(game);
    render();
    if (!alive) return;
    if (rules.sowOnly) {
      const r = await answer('oanquan', true, board);
      if (r.levelUp) return restart();
      if (sideIsEmpty(game, 0)) {
        await speak('oanquan.practiceAgain');
        game = createGame(rules);
        view = structuredClone(game);
        render();
      }
      busy = false;
      screen.say('oanquan.practice');
      return;
    }
    await afterTurn();
  }

  async function afterTurn() {
    if (game.over) return finish();
    if (game.turn === 1) return soiTurn();
    busy = false;
    screen.say('oanquan.yourTurn');
  }

  async function soiTurn() {
    busy = true;
    setExpression(soi, 'thinking');
    await speak('oanquan.soiTurn');
    await wait(900);
    if (!alive) return;
    const move = chooseMove(game, Math.random, soiSkill(level, gameStep('oanquan')));
    if (!move) return finish();
    // Show the square and the way that Sỏi chooses.
    trail.clear();
    soiChoice = move;
    render();
    await speak('oanquan.soiPicks');
    await wait(700);
    if (!alive) return;
    setExpression(soi, 'curious');
    const result = playMove(game, move.pos, move.dir);
    await animate(result.events, 1);
    hideHand();
    fresh = null;
    soiChoice = null;
    game = result.state;
    view = structuredClone(game);
    setExpression(soi, 'happy');
    render();
    if (!alive) return;
    if (!explained && !game.over) {
      // The bright squares stay until the child moves.
      explained = true;
      await speak('oanquan.soiDone');
    }
    await afterTurn();
  }

  async function countAloud(n) {
    // Count by tens, then one by one.
    const items = [];
    let k = 0;
    while (k + 10 <= n) {
      k += 10;
      items.push({ key: `num.${k}` });
    }
    while (k < n) {
      k += 1;
      items.push({ key: `num.${k}` });
    }
    await speakAll(items);
  }

  async function finish() {
    busy = true;
    const kid = score(game, 0);
    const other = score(game, 1);
    await speak('oanquan.end');
    const pile = (n) => {
      const box = el('div', { class: 'oaq-pile' });
      for (let i = 0; i < n; i++) box.append(el('span', { class: `oaq-dot ${i % 10 === 9 ? 'is-ten' : ''}` }));
      return box;
    };
    const kidPile = pile(kid);
    const soiPile = pile(other);
    const result = el('div', { class: 'oaq-result' }, [
      el('div', { class: 'oaq-result-row' }, [mascot('happy', 'oaq-result-soi'), soiPile]),
      el('div', { class: 'oaq-result-row' }, [el('div', { class: 'oaq-kid', html: kidIcon() }), kidPile]),
    ]);
    screen.stage.replaceChildren(result);
    if (!alive) return;
    await speak('oanquan.stoneNote');
    kidPile.classList.add('is-counting');
    await countAloud(kid);
    await speak('oanquan.countKid', { n: kid });
    kidPile.classList.remove('is-counting');
    soiPile.classList.add('is-counting');
    await countAloud(other);
    await speak('oanquan.countSoi', { n: other });
    soiPile.classList.remove('is-counting');
    if (!alive) return;
    const key = kid > other ? 'oanquan.resultKidWins' : kid < other ? 'oanquan.resultSoiWins' : 'oanquan.resultTie';
    screen.setInstruction([key]);
    await speak(key);
    // A game that the child wins, or plays to a tie, was a good game.
    const r = await answer('oanquan', true, result, [], kid >= other);
    const again = iconButton('again', 'ui.again', () => restart(), 'big-again');
    result.append(again);
    if (r.levelUp) restart();
  }

  function restart() {
    const lvl = gameLevel('oanquan');
    if (lvl !== level) {
      alive = false;
      reloadGame();
      return;
    }
    game = createGame(rules);
    view = structuredClone(game);
    selected = null;
    soiChoice = null;
    fresh = null;
    trail.clear();
    hideHand();
    busy = false;
    screen.stage.replaceChildren(layout);
    setExpression(soi, 'happy');
    render();
    screen.say(rules.sowOnly ? 'oanquan.practice' : 'oanquan.yourTurn');
  }

  const onResize = () => render();
  vertical.addEventListener('change', onResize);
  screen.stage.replaceChildren(layout);
  render();
  playStory(screen, 'oanquan', STORY).then(() => {
    if (!alive) return;
    render();
    screen.say(rules.sowOnly ? 'oanquan.practice' : 'oanquan.yourTurn');
  });
  return () => {
    alive = false;
    vertical.removeEventListener('change', onResize);
  };
}
