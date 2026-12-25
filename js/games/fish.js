// Game: Go fish (Câu cá). The child and Sỏi ask each other for animals and make pairs.
// When the other player does not have the animal: "Đi câu!" The player takes a card from the pond.
// The child learns to ask, to give, to tell the truth, and to count the pairs at the end.

import { t } from '../core/i18n.js';
import { speak, speakAll, stopSpeech } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, alsoTap, answer, wait, reloadGame } from '../core/ui.js';
import { picture } from '../core/images.js';
import { PAPER, cut, disc, strip, crayon } from '../core/paper.js';
import { mascot, setExpression } from '../core/mascot.js';
import { gameLevel } from '../core/state.js';
import { KID, SOI, deal, ask, goFish, isDone, mustFish, soiAsks, has, goodGame } from '../logic/fish.js';

/** A small fish in the pond. */
const swimmer = (x, y, paper, line) => `${cut(`M${x} ${y} C${x + 6} ${y - 10} ${x + 18} ${y - 10} ${x + 24} ${y - 1} L${x + 34} ${y - 8} L${x + 33} ${y + 9} L${x + 24} ${y + 2} C${x + 18} ${y + 10} ${x + 6} ${y + 10} ${x} ${y} Z`, paper, { step: 4, rough: 0.5 })}${crayon(`M${x + 13} ${y - 5} v10 M${x + 19} ${y - 4} v8`, line, 2, 0.2)}<circle cx="${x + 6.5}" cy="${y - 1}" r="1.6" fill="${PAPER.ink}"/>`;
const POND = `<svg viewBox="0 0 160 100" aria-hidden="true">
  ${disc(80, 57, 76, 'leaf', { ry: 40, step: 9 })}${disc(80, 57, 67, 'blue', { ry: 33, step: 8, flat: true })}
  ${crayon('M34 44 q6 -5 12 0 q6 5 12 0 M96 78 q6 -5 12 0 q6 5 12 0 M116 44 q5 -5 10 0', 'white', 2.8, 0.4)}
  ${swimmer(38, 62, 'orange', 'yellow')}${swimmer(84, 52, 'yellow', 'orange')}${disc(66, 80, 9, 'green', { ry: 5, flat: true })}
  ${strip('M136 6 L108 44', 'brown', 5)}<path d="M108 44 V66" stroke="${PAPER.ink}" stroke-width="1.6"/></svg>`;
const ROD = `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true">${strip('M8 58 L46 8', 'brown', 5.5)}
  <path d="M46 8 Q58 20 54 38" fill="none" stroke="${PAPER.ink}" stroke-width="2"/>${swimmer(37, 46, 'orange', 'yellow')}</svg>`;

const animal = (kind) => ({ key: `pic.${kind}` });

export function mount(screen) {
  const level = gameLevel('fish');
  let alive = true;
  let busy = true;
  let state = null;
  // phase: 'ask' (the child asks), 'fish' (the child takes a card from the pond),
  // 'answer' (Sỏi asks, the child answers), or 'wait' (Sỏi plays).
  let phase = 'wait';
  let wanted = null;
  let asking = null;
  let telling = false;
  let mistakes = 0;
  let wrongAnswers = 0;
  let explained = false;
  let fresh = null;

  const soi = mascot('happy', 'fish-soi');
  const soiBacks = el('div', { class: 'fish-backs', attrs: { 'aria-hidden': 'true' } });
  const soiPairs = el('div', { class: 'fish-pairs' });
  const bubble = el('div', { class: 'fish-bubble', attrs: { 'aria-hidden': 'true' } });
  const pond = el('button', { class: 'fish-pond', html: POND, attrs: { type: 'button', 'aria-label': t('fish.pond') } });
  const pondCount = el('span', { class: 'fish-count' });
  pond.append(pondCount);
  const noBtn = el('button', { class: 'fish-no', html: ROD, attrs: { type: 'button', 'aria-label': t('fish.noButton') } }, [el('span', { text: t('fish.noButton') })]);
  const hand = el('div', { class: 'fish-hand' });
  const kidPairs = el('div', { class: 'fish-pairs' });
  screen.stage.replaceChildren(el('div', { class: 'fish-layout' }, [
    el('div', { class: 'fish-top' }, [
      el('div', { class: 'fish-soi-row' }, [soi, soiBacks, soiPairs]),
      el('div', { class: 'fish-table' }, [pond, bubble, noBtn]),
    ]),
    el('div', { class: 'fish-bottom' }, [hand, kidPairs]),
  ]));
  onTap(pond, () => kidFish());
  onTap(noBtn, () => kidSaysNo());

  function pairsView(list) {
    return list.map((kind) => alsoTap(el('span', { class: 'fish-pair' }, [picture(kind), picture(kind)]), () => { if (!busy) speak(`pic.${kind}`); }));
  }

  function render(glow = null) {
    soiBacks.replaceChildren(...state.hands[SOI].map(() => el('span', { class: 'cards-back-small' })));
    soiPairs.replaceChildren(...pairsView(state.pairs[SOI]));
    kidPairs.replaceChildren(...pairsView(state.pairs[KID]));
    pondCount.textContent = String(state.pond.length);
    pond.classList.toggle('is-empty', !state.pond.length);
    hand.replaceChildren(...state.hands[KID].map((card) => {
      const b = el('button', { class: 'fish-card', attrs: { type: 'button', 'aria-label': t(`pic.${card.kind}`) } }, [picture(card.kind)]);
      b.dataset.kind = card.kind;
      if (card.id === fresh) b.classList.add('is-fresh');
      if (glow === card.kind) b.classList.add('is-hint');
      onTap(b, () => kidCard(card, b));
      return b;
    }));
    noBtn.hidden = phase !== 'answer';
    pond.classList.toggle('is-hint', phase === 'fish');
    // The state, for the play-through test.
    hand.dataset.phase = phase;
    hand.dataset.asking = asking || '';
  }

  function showBubble(kind, who) {
    bubble.replaceChildren(picture(kind));
    bubble.className = `fish-bubble is-on from-${who === KID ? 'kid' : 'soi'}`;
  }
  function hideBubble() {
    bubble.className = 'fish-bubble';
  }

  function start() {
    state = deal(level);
    mistakes = 0;
    fresh = null;
    phase = 'wait';
    setExpression(soi, 'happy');
    hideBubble();
    render();
    const words = explained ? [] : ['fish.intro', 'fish.how'];
    explained = true;
    kidTurn(words);
  }

  /** The turn of the child. The child can play at once, also while Sỏi still tells the rules (`words`). */
  async function kidTurn(words = []) {
    if (!alive) return;
    if (isDone(state)) return finish();
    hideBubble();
    if (!state.hands[KID].length && !state.pond.length) return soiTurn();
    if (mustFish(state, KID)) {
      phase = 'fish';
      wanted = null;
      render();
      busy = false;
      screen.setInstruction(['fish.emptyHand']);
      speak('fish.emptyHand');
      return;
    }
    phase = 'ask';
    render();
    busy = false;
    screen.setInstruction(['fish.yourTurn']);
    telling = words.length > 0;
    speakAll([...words, 'fish.yourTurn']).then(() => { telling = false; });
  }

  async function kidCard(card, node) {
    if (busy) return;
    if (phase === 'ask') return kidAsk(card.kind);
    if (phase === 'answer') return kidGive(card, node);
    if (phase === 'fish') speak('fish.goFishFirst');
  }

  async function kidAsk(kind) {
    busy = true;
    phase = 'wait';
    stopSpeech();
    showBubble(kind, KID);
    render();
    await speak('fish.kidAsks', { o: animal(kind) });
    if (!alive) return;
    setExpression(soi, 'thinking');
    await wait(600);
    const r = ask(state, KID, kind);
    state = r.state;
    if (r.got) {
      setExpression(soi, 'happy');
      sfx.flip();
      render();
      sfx.happy();
      await speakAll(['fish.soiHas', { key: 'fish.pairOf', params: { o: animal(kind) } }]);
      return kidTurn();
    }
    setExpression(soi, 'happy');
    wanted = kind;
    phase = 'fish';
    render();
    busy = false;
    screen.setInstruction(['fish.goFish']);
    speak('fish.goFish');
  }

  async function kidFish() {
    if (busy) return;
    if (phase === 'ask') {
      if (!telling) speak('fish.askFirst');
      return;
    }
    if (phase !== 'fish') return;
    busy = true;
    phase = 'wait';
    stopSpeech();
    sfx.up();
    const before = state.pairs[KID].length;
    const r = goFish(state, KID, wanted);
    state = r.state;
    fresh = r.card ? r.card.id : null;
    render();
    if (!r.card) return soiTurn();
    if (r.lucky) {
      sfx.happy();
      await speakAll([{ key: 'fish.lucky', params: { o: animal(r.card.kind) } }]);
      return kidTurn();
    }
    if (state.pairs[KID].length > before) {
      sfx.happy();
      await speak('fish.caughtPair', { o: animal(r.card.kind) });
    } else await speak('fish.caught', { o: animal(r.card.kind) });
    if (!alive) return;
    if (isDone(state)) return finish();
    soiTurn();
  }

  async function soiTurn() {
    if (!alive) return;
    if (isDone(state)) return finish();
    busy = true;
    phase = 'wait';
    hideBubble();
    render();
    setExpression(soi, 'thinking');
    await speak('fish.soiTurn');
    await wait(500);
    if (!alive) return;
    if (!state.hands[SOI].length) {
      if (!state.pond.length) return kidTurn();
      // Sỏi has no cards: Sỏi takes one from the pond.
      const r = goFish(state, SOI, null);
      state = r.state;
      setExpression(soi, 'happy');
      render();
      await speak('fish.soiFishes');
      return kidTurn();
    }
    asking = soiAsks(state);
    wrongAnswers = 0;
    showBubble(asking, SOI);
    setExpression(soi, 'curious');
    phase = 'answer';
    render();
    busy = false;
    screen.setInstruction([{ key: 'fish.soiAsks', params: { o: animal(asking) } }]);
    speak('fish.soiAsks', { o: animal(asking) });
  }

  async function kidGive(card, node) {
    if (card.kind !== asking) {
      mistakes += 1;
      wrongAnswers += 1;
      node.classList.remove('wiggle');
      void node.offsetWidth;
      node.classList.add('wiggle');
      speak('fish.notThat', { o: animal(card.kind), k: animal(asking) });
      if (wrongAnswers >= 2) render(asking);
      return;
    }
    busy = true;
    phase = 'wait';
    sfx.flip();
    const r = ask(state, SOI, asking);
    state = r.state;
    setExpression(soi, 'happy');
    render();
    await speakAll(['fish.thanks', { key: 'fish.soiPair', params: { o: animal(asking) } }]);
    asking = null;
    if (!alive) return;
    soiTurn();
  }

  async function kidSaysNo() {
    if (busy || phase !== 'answer') return;
    if (has(state, KID, asking)) {
      // The child has the animal. Sỏi asks the child to look again, kindly.
      mistakes += 1;
      wrongAnswers += 1;
      speak('fish.lookAgain', { o: animal(asking) });
      if (wrongAnswers >= 2) render(asking);
      return;
    }
    busy = true;
    phase = 'wait';
    render();
    await speak('fish.soiGoesFishing');
    if (!alive) return;
    sfx.up();
    const r = goFish(state, SOI, asking);
    state = r.state;
    render();
    if (r.lucky) {
      setExpression(soi, 'happy');
      await speak('fish.soiLucky', { o: animal(asking) });
      asking = null;
      return soiTurn();
    }
    asking = null;
    setExpression(soi, 'happy');
    kidTurn();
  }

  async function finish() {
    busy = true;
    phase = 'wait';
    hideBubble();
    render();
    const kid = state.pairs[KID].length;
    const other = state.pairs[SOI].length;
    await speakAll([{ key: 'fish.countKid', params: { n: { key: `num.${kid}` } } }, { key: 'fish.countSoi', params: { n: { key: `num.${other}` } } }]);
    if (!alive) return;
    const res = await answer('fish', true, kidPairs, ['fish.done'], goodGame(mistakes));
    if (!alive) return;
    if (res.levelUp) return reloadGame();
    await wait(600);
    if (alive) start();
  }

  start();
  return () => { alive = false; };
}
