// Game: Fruit cards (Bài trái cây). The child and Sỏi put down cards in turns. A card goes on the
// middle card when it has the same fruit, or (from level 2) the same number. The first player with
// no cards wins. The child counts the fruits and learns to match.

import { t } from '../core/i18n.js';
import { speak, speakAll, stopSpeech } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, answer, wait, reloadGame } from '../core/ui.js';
import { picture } from '../core/images.js';
import { mascot, mascotMarkup, setExpression } from '../core/mascot.js';
import { gameLevel } from '../core/state.js';
import {
  FRUITS, KID, SOI, LEVELS, deal, canPlay, playable, play, draw, pass, soiMove, topCard, goodGame, bestFruit, stuck, newMiddle,
} from '../logic/cards.js';

// The places of the fruits on a card, in percent, for 1 to 5 fruits.
const SPOTS = {
  1: [[50, 52]],
  2: [[33, 32], [67, 72]],
  3: [[28, 26], [50, 52], [72, 78]],
  4: [[30, 30], [70, 30], [30, 74], [70, 74]],
  5: [[28, 26], [72, 26], [50, 52], [28, 78], [72, 78]],
};

const fruitWord = (fruit, n) => ({ key: `cards.fruit.${fruit}.${n === 1 ? '1' : 'n'}` });

function face(card) {
  if (card.wild) {
    return el('div', { class: 'cards-face is-wild', html: mascotMarkup('happy') });
  }
  const box = el('div', { class: `cards-face fruit-${card.fruit}` }, [el('span', { class: 'cards-num', text: String(card.n) })]);
  for (const [x, y] of SPOTS[card.n]) {
    const img = picture(card.fruit, `cards-fruit ${card.n === 1 ? 'is-big' : ''}`);
    img.style.left = `${x}%`;
    img.style.top = `${y}%`;
    box.append(img);
  }
  return box;
}

export function mount(screen) {
  const level = gameLevel('cards');
  const L = LEVELS[Math.min(3, Math.max(1, level))];
  let alive = true;
  let busy = true;
  let telling = false;
  let state = null;
  let wrong = 0;
  let wrongInTurn = 0;
  let explained = false;
  let fresh = null;
  const soi = mascot('happy', 'cards-soi');
  const backs = el('div', { class: 'cards-backs', attrs: { 'aria-hidden': 'true' } });
  const deckBtn = el('button', { class: 'cards-deck', html: mascotMarkup('curious'), attrs: { type: 'button', 'aria-label': t('cards.deck') } });
  const pileBox = el('div', { class: 'cards-pile', attrs: { 'aria-label': t('cards.pile') } });
  const fruitMark = el('div', { class: 'cards-now', attrs: { 'aria-hidden': 'true' } });
  const hand = el('div', { class: 'cards-hand' });
  screen.stage.replaceChildren(el('div', { class: 'cards-layout' }, [
    el('div', { class: 'cards-top' }, [
      el('div', { class: 'cards-soi-row' }, [soi, backs]),
      el('div', { class: 'cards-table' }, [deckBtn, el('div', { class: 'cards-pile-wrap' }, [pileBox, fruitMark])]),
    ]),
    hand,
  ]));
  onTap(deckBtn, () => kidDraw());

  function render(glow = []) {
    backs.replaceChildren(...state.hands[SOI].map(() => el('span', { class: 'cards-back-small' })));
    const top = topCard(state);
    pileBox.replaceChildren(face(top));
    // What the middle card asks for, for the play-through test.
    pileBox.dataset.fruit = state.fruit;
    pileBox.dataset.n = top.wild ? '' : String(top.n);
    pileBox.dataset.turn = String(state.turn);
    pileBox.firstChild.classList.add('is-new');
    // After a Sỏi card, the picture of the new fruit shows next to the middle card.
    const changed = top.wild || top.fruit !== state.fruit;
    fruitMark.replaceChildren(...(changed ? [picture(state.fruit)] : []));
    fruitMark.hidden = !changed;
    hand.replaceChildren(...state.hands[KID].map((card) => {
      const b = el('button', { class: 'cards-card', attrs: { type: 'button', 'aria-label': t('cards.card') } }, [face(card)]);
      b.dataset.card = card.wild ? 'wild' : `${card.fruit}:${card.n}`;
      if (glow.includes(card.id)) b.classList.add('is-hint');
      if (card.id === fresh) b.classList.add('is-fresh');
      onTap(b, () => kidPlay(card, b));
      return b;
    }));
    hand.style.setProperty('--count', String(state.hands[KID].length));
    deckBtn.classList.remove('is-hint');
  }

  const rule = () => (state.level === 1 ? 'cards.ruleFruit' : 'cards.ruleBoth');

  function start() {
    state = deal(level);
    wrong = 0;
    fresh = null;
    setExpression(soi, 'happy');
    render();
    const words = explained ? [] : ['cards.intro', rule(), ...(L.wild ? ['cards.ruleWild'] : [])];
    explained = true;
    kidTurn(words);
  }

  /** The turn of the child. The child can play at once, also while Sỏi still tells the rules (`words`). */
  function kidTurn(words = []) {
    if (!alive) return;
    busy = false;
    wrongInTurn = 0;
    render();
    if (!playable(state, KID).length) {
      deckBtn.classList.add('is-hint');
      screen.setInstruction(['cards.mustDraw']);
      tell([...words, 'cards.mustDraw']);
      return;
    }
    screen.setInstruction(['cards.yourTurn', rule()]);
    tell([...words, 'cards.yourTurn']);
  }

  /** While Sỏi tells the rules, a card that does not match only moves. It does not stop the words, and it is not a mistake. */
  async function tell(items) {
    telling = items.length > 1;
    await speakAll(items);
    telling = false;
  }

  async function kidPlay(card, node) {
    if (busy || state.turn !== KID) return;
    if (!canPlay(state, card)) {
      sfx.tap();
      node.classList.remove('wiggle');
      void node.offsetWidth;
      node.classList.add('wiggle');
      if (telling) return;
      wrong += 1;
      wrongInTurn += 1;
      if (wrongInTurn >= 2) {
        // Show the cards that match.
        render(playable(state, KID).map((c) => c.id));
        speakAll(['cards.notMatch', rule()]);
      } else speak('cards.notMatch');
      return;
    }
    busy = true;
    stopSpeech();
    let fruit = null;
    if (card.wild) fruit = await chooseFruit();
    if (!alive) return;
    fresh = null;
    sfx.flip();
    state = play(state, KID, card.id, fruit);
    render();
    if (card.wild) await speak('cards.nowFruit', { o: fruitWord(fruit, 1) });
    else await speak('cards.played', { n: { key: `num.${card.n}` }, o: fruitWord(card.fruit, card.n) });
    if (!alive) return;
    if (state.winner !== null) return finish();
    if (state.hands[KID].length === 1) await speak('cards.oneLeft');
    await checkStuck();
    soiTurn();
  }

  async function kidDraw() {
    if (busy || state.turn !== KID) return;
    const can = playable(state, KID);
    if (can.length) {
      render(can.map((c) => c.id));
      speak('cards.youHaveOne');
      return;
    }
    busy = true;
    sfx.flip();
    const r = draw(state, KID);
    state = r.state;
    fresh = r.card ? r.card.id : null;
    render();
    if (r.card && canPlay(state, r.card)) {
      render([r.card.id]);
      await speak('cards.drawnYes');
      busy = false;
      return;
    }
    await speak('cards.drawnNo');
    if (!alive) return;
    state = pass(state, KID);
    await checkStuck();
    soiTurn();
  }

  function chooseFruit() {
    return new Promise((resolve) => {
      const fruits = FRUITS.slice(0, L.fruits);
      const layer = el('div', { class: 'overlay cards-pick-layer' });
      const card = el('div', { class: 'dialog-card cards-pick' }, fruits.map((f) => {
        const b = el('button', { class: `cards-pick-btn fruit-${f}`, attrs: { type: 'button', 'aria-label': t(`pic.${f}`) } }, [picture(f)]);
        onTap(b, () => {
          layer.remove();
          resolve(f);
        });
        return b;
      }));
      layer.append(card);
      document.body.append(layer);
      requestAnimationFrame(() => layer.classList.add('is-open'));
      speak('cards.chooseFruit');
    });
  }

  async function soiTurn() {
    if (!alive) return;
    busy = true;
    setExpression(soi, 'thinking');
    screen.setInstruction(['cards.soiTurn']);
    await speak('cards.soiTurn');
    await wait(700);
    if (!alive) return;
    let move = soiMove(state);
    if (move.type === 'draw') {
      sfx.flip();
      const r = draw(state, SOI);
      state = r.state;
      render();
      await speak('cards.soiDraws');
      if (!alive) return;
      // The new card can go down at once if it matches.
      if (r.card && canPlay(state, r.card)) {
        await wait(500);
        const rest = state.hands[SOI].filter((c) => c.id !== r.card.id);
        move = { type: 'play', card: r.card, fruit: r.card.wild ? bestFruit(rest, state.level) : null };
      }
    }
    if (move.type === 'play') {
      sfx.flip();
      state = play(state, SOI, move.card.id, move.fruit);
      render();
      setExpression(soi, 'happy');
      if (move.card.wild) await speak('cards.soiWild', { o: fruitWord(state.fruit, 1) });
      else await speak('cards.soiPlays', { n: { key: `num.${move.card.n}` }, o: fruitWord(move.card.fruit, move.card.n) });
    } else {
      state = pass(state, SOI);
      setExpression(soi, 'happy');
    }
    if (!alive) return;
    if (state.winner !== null) return finish();
    if (state.hands[SOI].length === 1) await speak('cards.soiOneLeft');
    await checkStuck();
    if (alive) kidTurn();
  }

  // No player could put down a card: a new middle card comes from the pile.
  async function checkStuck() {
    if (!alive || !stuck(state)) return;
    const before = topCard(state);
    state = newMiddle(state);
    sfx.flip();
    render();
    // With no card for the middle, only the fruit changes.
    if (topCard(state) === before) await speak('cards.newFruit', { o: fruitWord(state.fruit, 1) });
    else await speak('cards.newMiddle');
  }

  async function finish() {
    busy = true;
    if (state.winner === KID) {
      setExpression(soi, 'happy');
      const res = await answer('cards', true, pileBox, ['cards.kidWins'], goodGame(wrong));
      if (!alive) return;
      if (res.levelUp) return reloadGame();
    } else {
      setExpression(soi, 'happy');
      await speak('cards.soiWins');
      if (!alive) return;
    }
    await wait(600);
    if (alive) start();
  }

  start();
  return () => {
    alive = false;
    document.querySelectorAll('.cards-pick-layer').forEach((n) => n.remove());
  };
}
