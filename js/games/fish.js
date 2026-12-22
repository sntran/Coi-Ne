// Game: Go fish (Câu cá). The child and Sỏi ask each other for animals and make pairs.
// When the other player does not have the animal: "Đi câu!" The player takes a card from the pond.
// The child learns to ask, to give, to tell the truth, and to count the pairs at the end.

import { t } from '../core/i18n.js';
import { speak, speakAll, stopSpeech } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, answer, wait, reloadGame } from '../core/ui.js';
import { picture } from '../core/images.js';
import { mascot, setExpression } from '../core/mascot.js';
import { gameLevel } from '../core/state.js';
import { KID, SOI, deal, ask, goFish, isDone, mustFish, soiAsks, has, goodGame } from '../logic/fish.js';

const INK = '#4f3540';
const POND = `<svg viewBox="0 0 160 100" aria-hidden="true">
  <ellipse cx="80" cy="56" rx="76" ry="40" fill="#8ad6fb" stroke="${INK}" stroke-width="4"/>
  <ellipse cx="80" cy="60" rx="58" ry="26" fill="#6cc0e8"/>
  <path d="M40 58 q10 -10 20 0 q-10 10 -20 0 Z M60 58 l8 -6 v12 Z" fill="#f7923a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M96 66 q10 -10 20 0 q-10 10 -20 0 Z M116 66 l8 -6 v12 Z" fill="#ffd166" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M84 46 q6 -6 12 0 M30 44 q6 -6 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  <path d="M132 6 L104 54" stroke="#ab7850" stroke-width="5" stroke-linecap="round"/><path d="M104 54 V70" stroke="${INK}" stroke-width="2"/></svg>`;
const ROD = `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><path d="M8 58 L46 8" stroke="#ab7850" stroke-width="6" stroke-linecap="round"/>
  <path d="M46 8 Q58 20 54 40" fill="none" stroke="${INK}" stroke-width="2.5"/><path d="M48 44 q6 -6 12 0 q-6 6 -12 0 Z" fill="#f7923a" stroke="${INK}" stroke-width="2.5"/></svg>`;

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
    return list.map((kind) => el('span', { class: 'fish-pair' }, [picture(kind), picture(kind)]));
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
    speakAll(words).then(() => alive && kidTurn());
  }

  async function kidTurn() {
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
    speak('fish.yourTurn');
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
      speak('fish.askFirst');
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
