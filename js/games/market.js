// Game: Floating market (Chợ nổi). The child buys fruit from the boats.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, answer, wait, reloadGame, langBadge, burst } from '../core/ui.js';
import { paperPicture, boat } from '../core/paper-art.js';
import { crayon } from '../core/paper.js';
import { gameLevel, gameStep } from '../core/state.js';
import { FRUITS, makeOrder, addFruit, bagCounts, needOf } from '../logic/market.js';

const fruitName = (fruit, n) => ({ key: `market.fruit.${fruit}.${n === 1 ? '1' : 'n'}` });
let introDone = false;

// The sellers are different people.
const SELLERS = [{ shirt: 'purple' }, { shirt: 'green', hat: false, flip: true }, { shirt: 'red' }, { shirt: 'yellow', hat: false, flip: true }];

/** A boat (ghe) of the market, with crayon waves around it. */
const boatMarkup = (fruit, i) => `<svg viewBox="0 0 160 140" aria-hidden="true">${boat(FRUITS[fruit], SELLERS[i % SELLERS.length])}
  ${crayon('M10 133 q7 -6 14 0 t14 0 t14 0 M66 138 q7 -6 14 0 t14 0 M108 133 q7 -6 14 0 t14 0 t14 0', 'white', 3.4)}</svg>`;

// More fruit than this do not fit on a small phone.
const MAX_TRAY = 9;

export function mount(screen) {
  const level = gameLevel('market');
  let alive = true;
  let order = null;
  let busy = false;
  let mistakes = 0;

  const card = el('div', { class: 'market-order' });
  const river = el('div', { class: 'market-river' });
  const tray = el('div', { class: 'market-tray' });
  screen.stage.replaceChildren(el('div', { class: 'market-layout' }, [card, river, tray]));

  function prompt() {
    const [a, b] = order.items;
    if (a.bags) return [{ key: 'market.orderBags', params: { b: a.bags, f: fruitName(a.fruit, 2), p: a.per } }];
    if (!b) return [{ key: 'market.order1', params: { n: a.n, f: fruitName(a.fruit, a.n) } }];
    return [{ key: 'market.order2', params: { n1: a.n, f1: fruitName(a.fruit, a.n), n2: b.n, f2: fruitName(b.fruit, b.n) } }];
  }

  function drawCard() {
    card.replaceChildren(...order.items.map((item) => {
      const have = order.basket[item.fruit] || 0;
      if (item.bags) {
        const bags = bagCounts(item, have).map((inBag) => el('div', { class: 'market-bag' }, Array.from({ length: item.per }, (_, i) => (
          el('span', { class: `market-slot ${i < inBag ? 'is-full' : ''}` }, [i < inBag ? paperPicture(FRUITS[item.fruit]) : null])
        ))));
        return el('div', { class: 'market-need' }, [
          el('div', { class: 'market-need-pic' }, [paperPicture(FRUITS[item.fruit]), langBadge(`market.fruit.${item.fruit}.1`)]),
          el('div', { class: 'market-bags' }, bags),
        ]);
      }
      const slots = Array.from({ length: item.n }, (_, i) => el('span', { class: `market-slot ${i < have ? 'is-full' : ''}` }, [i < have ? paperPicture(FRUITS[item.fruit]) : null]));
      return el('div', { class: 'market-need' }, [
        el('div', { class: 'market-need-pic' }, [paperPicture(FRUITS[item.fruit]), langBadge(`market.fruit.${item.fruit}.1`)]),
        el('span', { class: 'market-count big-digit', text: String(item.n) }),
        el('div', { class: 'market-slots' }, slots),
      ]);
    }));
    onTap(card, () => speakAll(prompt()));
  }

  function openBoat(fruit, node) {
    river.querySelectorAll('.is-open').forEach((n) => n.classList.remove('is-open'));
    node.classList.add('is-open');
    sfx.tap();
    fillTray(fruit);
    speakAll([{ key: `market.fruit.${fruit}.1` }]);
  }

  /** The boat gives 6 fruit, or more when the order needs more. The rest comes when the tray is empty. */
  function fillTray(fruit) {
    const count = Math.min(MAX_TRAY, Math.max(6, needOf(order, fruit) - (order.basket[fruit] || 0)));
    const fruits = Array.from({ length: count }, () => {
      const b = el('button', { class: 'choice market-fruit', attrs: { type: 'button', 'aria-label': t(`market.fruit.${fruit}.1`) } }, [paperPicture(FRUITS[fruit])]);
      onTap(b, () => take(fruit, b));
      return b;
    });
    tray.replaceChildren(...fruits);
  }

  async function take(fruit, button) {
    if (busy) return;
    const r = addFruit(order, fruit);
    if (r.event === 'notNeeded' || r.event === 'enough') mistakes += 1;
    if (r.event === 'notNeeded') {
      speak('market.notNeeded', { f: fruitName(fruit, 2) });
      return;
    }
    if (r.event === 'enough') {
      speak('market.enough', { f: fruitName(fruit, 2) });
      return;
    }
    order = r.order;
    button.classList.add('is-taken');
    button.disabled = true;
    sfx.pop();
    drawCard();
    const item = order.items[0];
    // In a bag, count from one again: the child sees the bags as groups.
    const have = order.basket[fruit];
    speak(`num.${item.bags ? ((have - 1) % item.per) + 1 : have}`);
    if (!r.done) {
      if (!tray.querySelector('.market-fruit:not(.is-taken)')) {
        await wait(400);
        if (alive && !busy && !tray.querySelector('.market-fruit:not(.is-taken)')) fillTray(fruit);
      }
      return;
    }
    busy = true;
    burst(card);
    await wait(700);
    const extra = item.bags ? await countBags(item) : [];
    if (!alive) return;
    const res = await answer('market', true, card, [...extra, 'market.thanks'], mistakes <= 1);
    if (!alive) return;
    if (res.levelUp) return reloadGame();
    await wait(500);
    if (alive) start();
  }

  /** Count by bags: 2, 4, 6. */
  async function countBags(item) {
    const bags = [...card.querySelectorAll('.market-bag')];
    for (let i = 0; i < bags.length; i++) {
      if (!alive) return [];
      bags[i].classList.add('is-counted');
      bags[i].dataset.count = String((i + 1) * item.per);
      sfx.pop();
      await speak(`num.${(i + 1) * item.per}`);
      await wait(150);
    }
    return [{ key: 'market.bagsResult', params: { b: item.bags, p: item.per, n: item.n, f: fruitName(item.fruit, item.n) } }];
  }

  function start() {
    busy = false;
    mistakes = 0;
    order = makeOrder(level, Math.random, gameStep('market'));
    drawCard();
    tray.replaceChildren();
    river.replaceChildren(...order.boats.map((fruit, i) => {
      const node = el('button', { class: 'market-boat', html: boatMarkup(fruit, i), dataset: { pic: FRUITS[fruit] }, attrs: { type: 'button', 'aria-label': t('market.boat', { f: fruitName(fruit, 2) }) } });
      onTap(node, () => openBoat(fruit, node));
      return node;
    }));
    const intro = introDone ? [] : ['market.intro'];
    introDone = true;
    screen.say([...intro, ...prompt(), 'market.pick']);
  }

  start();
  return () => {
    alive = false;
  };
}
