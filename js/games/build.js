// Game: Build a house (Xây nhà). The child taps groups of the same blocks, and the material goes to the building site.
// Each complete house stays in the village. The rules are in js/logic/build.js.

import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { t } from '../core/i18n.js';
import { el, onTap, answer, wait, reloadGame, langBadge, iconButton } from '../core/ui.js';
import { gameLevel, gameStep } from '../core/state.js';
import { groundUnder } from '../core/scenery.js';
import { blockMarkup, houseMarkup, piecesOf, VILLAGE_ICON, HAMMER_ICON } from '../core/village-art.js';
import { getVillage, saveVillage, villageView, guestOf, play } from '../core/village.js';
import { finishHouse, houseCount } from '../logic/village.js';
import {
  COLS, WIDE_COLS, BLOCKS, ruleFor, nextHouses, newSite, kindsFor, makeBoard, tapBlock, missing, partOf,
} from '../logic/build.js';

const blocks = (n, kind) => ({ key: 'build.count', params: { n, k: { key: `build.block.${kind}.${n === 1 ? '1' : 'n'}` } } });
// Up to this number, Sỏi tells how many houses the village has.
const LAST_COUNT = 20;
let introFor = 0;

export function mount(screen) {
  const level = gameLevel('build');
  let alive = true;
  let busy = false;
  let small = 0;
  let board = [];
  let kinds = [];
  let cols = COLS;
  let stopWatch = () => {};
  let dropGround = () => {};
  let fit = () => {};
  const rule = () => ruleFor(level, gameStep('build'));
  const site = () => getVillage().site;

  const visit = iconButton(VILLAGE_ICON, 'home.village', () => {
    if (busy) return;
    sfx.tap();
    showVillage();
  }, 'village-btn');
  screen.tools.append(visit);

  // 1. The child chooses a house.
  function choose() {
    stopWatch();
    dropGround();
    busy = false;
    visit.hidden = !houseCount(getVillage());
    const cards = nextHouses(getVillage().built).map((id) => {
      const card = el('button', { class: 'choice bd-plan', html: houseMarkup(id), dataset: { house: id }, attrs: { type: 'button', 'aria-label': t(`build.house.${id}`) } });
      onTap(card, async () => {
        if (busy) return;
        busy = true;
        sfx.pop();
        card.classList.add('is-chosen');
        saveVillage({ ...getVillage(), site: newSite(id, level, gameStep('build')) });
        await Promise.race([speak(`build.house.${id}`), wait(2200)]);
        if (alive) build();
      });
      return el('div', { class: 'bd-plan-box' }, [card, langBadge(`build.house.${id}`)]);
    });
    screen.stage.replaceChildren(el('div', { class: 'bd-choose' }, cards));
    screen.say(['build.choose']);
  }

  // 2. The child gets the material from the board.
  const house = el('div', { class: 'bd-house' });
  const needs = el('div', { class: 'bd-needs' });
  const field = el('div', { class: 'bd-board' });
  const nodes = new Map();

  const need = () => ['build.need', ...Object.keys(site().needs).filter((k) => missing(site(), k)).map((k) => blocks(missing(site(), k), k))];

  function drawSite() {
    const s = site();
    const on = piecesOf(s.house, (kind) => partOf(s, kind));
    house.querySelectorAll('.bd-piece').forEach((piece, i) => {
      if (on[i] && !piece.classList.contains('is-on')) piece.classList.add('is-on', 'is-new');
    });
    needs.replaceChildren(...Object.entries(s.needs).map(([kind, n]) => {
      const have = s.have[kind] || 0;
      return el('div', { class: `bd-need ${have >= n ? 'is-full' : ''}`, dataset: { kind } }, [
        el('span', { class: 'bd-need-pic', html: blockMarkup(kind) }),
        el('span', { class: 'bd-need-n big-digit', text: have >= n ? '✓' : String(n - have) }),
        el('span', { class: 'bd-pips' }, Array.from({ length: n }, (_, i) => el('i', { class: i < have ? 'is-on' : '' }))),
      ]);
    }));
  }

  function drawBoard(first = false) {
    const now = new Set(board.map((b) => b.id));
    for (const [id, node] of nodes) {
      if (now.has(id)) continue;
      nodes.delete(id);
      node.remove();
    }
    // The new blocks of a column wait above the board, and then they fall.
    const above = Array(cols).fill(0);
    for (let i = BLOCKS - 1; i >= 0; i--) {
      const { id, kind } = board[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      let node = nodes.get(id);
      if (!node) {
        node = el('button', { class: 'bd-block', html: blockMarkup(kind), dataset: { kind }, attrs: { type: 'button', 'aria-label': t(`build.kind.${kind}`) } });
        onTap(node, () => take(id));
        nodes.set(id, node);
        above[col] += 1;
        node.style.setProperty('--c', col);
        node.style.setProperty('--r', first ? row - BLOCKS / cols : -above[col]);
        field.append(node);
        void node.offsetWidth;
      } else if (node.dataset.kind !== kind) {
        // The rules changed this block, so that the child has a group to tap. The block turns over.
        node.innerHTML = blockMarkup(kind);
        node.dataset.kind = kind;
        node.setAttribute('aria-label', t(`build.kind.${kind}`));
        play(node, 'is-turned');
      }
      node.style.setProperty('--c', col);
      node.style.setProperty('--r', row);
    }
  }

  /** The blocks fly to the house, or they become small and go away. */
  function fly(ids, gain) {
    const to = house.getBoundingClientRect();
    ids.forEach((id, k) => {
      const node = nodes.get(id);
      const from = node.getBoundingClientRect();
      nodes.delete(id);
      node.disabled = true;
      node.classList.add('is-gone');
      const move = k < gain ? `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top + to.height / 2 - from.top - from.height / 2}px) scale(0.35)` : 'scale(0.2)';
      const own = getComputedStyle(node).transform;
      const run = node.animate([{ transform: own, opacity: 1 }, { transform: `${move} ${own === 'none' ? '' : own}`, opacity: k < gain ? 0.9 : 0 }], { duration: k < gain ? 480 : 260, delay: k < gain ? k * 40 : 0, easing: 'ease-in', fill: 'forwards' });
      run.finished.then(() => node.remove(), () => node.remove());
    });
  }

  async function take(id) {
    if (busy) return;
    const i = board.findIndex((b) => b.id === id);
    if (i < 0) return;
    const { group } = rule();
    const r = tapBlock(board, site(), i, kinds, group, Math.random, cols);
    if (r.event === 'small') {
      small += 1;
      sfx.tap();
      play(nodes.get(id), 'wiggle');
      speak(`build.small${group}`);
      return;
    }
    busy = true;
    sfx.pop();
    fly(r.gone, r.gain);
    board = r.board;
    saveVillage({ ...getVillage(), site: r.site });
    if (r.event === 'notNeeded') speak('build.notNeeded', { k: { key: `build.kind.${r.kind}` } });
    else if (r.event === 'full') speak('build.full', { k: { key: `build.kind.${r.kind}` } });
    else speakAll([blocks(r.gain, r.kind), ...(missing(r.site, r.kind) || r.built ? [] : [{ key: 'build.full', params: { k: { key: `build.kind.${r.kind}` } } }])]);
    await wait(r.gain ? 420 : 200);
    if (!alive) return;
    if (r.gain) drawSite();
    drawBoard();
    screen.setInstruction(r.built ? [] : need());
    if (r.built) return finish();
    await wait(260);
    busy = false;
    fit();
  }

  function build() {
    small = 0;
    kinds = kindsFor(site(), level, gameStep('build'));
    house.innerHTML = houseMarkup(site().house, (kind) => partOf(site(), kind));
    house.append(langBadge(`build.house.${site().house}`));
    drawSite();
    const card = el('div', { class: 'bd-site' }, [house, needs]);
    // With the last block, the house is complete, and there are no needs.
    onTap(needs, () => { if (site()) speakAll(need()); });
    const layout = el('div', { class: 'bd-layout' }, [card, field]);
    screen.stage.replaceChildren(layout);
    dropGround();
    dropGround = groundUnder(house, 0.8);
    visit.hidden = !houseCount(getVillage());
    const deal = () => {
      cols = screen.stage.clientWidth > screen.stage.clientHeight ? WIDE_COLS : COLS;
      board = makeBoard(site(), kinds, rule().group, Math.random, cols);
      layout.style.setProperty('--cols', cols);
      nodes.clear();
      field.replaceChildren();
      drawBoard(true);
    };
    deal();
    // When the child turns the phone, the board gets its other form. The material stays.
    fit = () => {
      if (!busy && cols !== (screen.stage.clientWidth > screen.stage.clientHeight ? WIDE_COLS : COLS)) deal();
    };
    const watch = new ResizeObserver(() => fit());
    watch.observe(screen.stage);
    stopWatch = () => watch.disconnect();
    busy = false;
    const intro = introFor === rule().group ? [] : [rule().group === 2 ? 'build.intro' : 'build.intro3'];
    introFor = rule().group;
    screen.say([...intro, ...need()]);
  }

  // 3. The house is complete: a friend comes, and the house stays in the village.
  async function finish() {
    const done = site().house;
    saveVillage(finishHouse(getVillage()));
    stopWatch();
    house.classList.add('is-done');
    await wait(700);
    if (!alive) return;
    // Many taps on single blocks: the next house stays at this step.
    const good = small <= 4 ? true : small <= 10 ? null : false;
    const res = await answer('build', true, house, [`build.house.${done}`], good);
    if (!alive) return;
    showVillage(done, res.levelUp);
  }

  function showVillage(newest = null, reload = false) {
    stopWatch();
    busy = false;
    visit.hidden = true;
    const next = iconButton(HAMMER_ICON, 'build.next', () => {
      if (busy) return;
      busy = true;
      sfx.tap();
      if (reload) reloadGame();
      else if (site()) build();
      else choose();
    }, 'vl-next');
    const view = villageView(newest);
    screen.stage.replaceChildren(view, next);
    dropGround();
    dropGround = groundUnder(view.querySelector('.vl-house'), 0.55);
    const n = houseCount(getVillage());
    screen.say([
      ...(newest ? [{ key: 'build.visit', params: { f: { key: `pic.${guestOf(newest)}` } } }] : ['home.village']),
      ...(n > 1 && n <= LAST_COUNT ? [{ key: 'build.total', params: { n } }] : []), 'build.next',
    ]);
  }

  if (site()) build();
  else choose();
  return () => {
    alive = false;
    stopWatch();
    dropGround();
  };
}
