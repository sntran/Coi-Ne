// Game: Floating market (Chợ nổi). The child buys fruit from the boats.

import { kidHead } from '../core/kids.js';
import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, answer, wait, reloadGame, langBadge, burst } from '../core/ui.js';
import { picture, imageFile } from '../core/images.js';
import { gameLevel, gameStep } from '../core/state.js';
import { FRUITS, makeOrder, addFruit, bagCounts, needOf } from '../logic/market.js';

const INK = '#4f3540';
const fruitName = (fruit, n) => ({ key: `market.fruit.${fruit}.${n === 1 ? '1' : 'n'}` });
let introDone = false;

/** A boat (ghe) with painted eyes, a seller in a nón lá, and a tall pole (cây bẹo) with the fruit on top. */
function boatMarkup(fruit) {
  const file = imageFile(FRUITS[fruit]);
  return `<svg viewBox="0 0 160 140" aria-hidden="true">
    <ellipse cx="80" cy="123" rx="66" ry="7" fill="#fff" opacity="0.45"/>
    <path d="M118 104 V14" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/><path d="M118 104 V14" stroke="#c98a55" stroke-width="4" stroke-linecap="round"/>
    <image href="${file}" x="98" y="0" width="40" height="40"/>
    <path d="M46 98 V84 Q46 72 60 72 Q74 72 74 84 V98 Z" fill="#ff8fb5" stroke="${INK}" stroke-width="2.5"/>
    ${kidHead({ x: 60, y: 62, r: 14.5, hair: 'bob' })}
    <path d="M36 57 Q50 46 60 34 Q70 46 84 57 Q60 64 36 57 Z" fill="#f6d59a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M47 54 Q56 46 60 38" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>
    <image href="${file}" x="76" y="72" width="24" height="24"/><image href="${file}" x="93" y="75" width="24" height="24"/>
    <path d="M6 92 Q22 97 80 97 Q138 97 154 88 Q152 124 118 126 H42 Q10 124 6 92 Z" fill="#c98a55" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M9 97 Q30 103 80 103 Q132 103 151 95" fill="none" stroke="#ff7a72" stroke-width="5"/><path d="M40 120 H112" stroke="#a9683a" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
    <ellipse cx="28" cy="111" rx="8" ry="6.5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="29.5" cy="111" r="3.6" fill="${INK}"/><circle cx="28.3" cy="109.6" r="1.2" fill="#fff"/>
  </svg>`;
}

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
          el('span', { class: `market-slot ${i < inBag ? 'is-full' : ''}` }, [i < inBag ? picture(FRUITS[item.fruit]) : null])
        ))));
        return el('div', { class: 'market-need' }, [
          el('div', { class: 'market-need-pic' }, [picture(FRUITS[item.fruit]), langBadge(`market.fruit.${item.fruit}.1`)]),
          el('div', { class: 'market-bags' }, bags),
        ]);
      }
      const slots = Array.from({ length: item.n }, (_, i) => el('span', { class: `market-slot ${i < have ? 'is-full' : ''}` }, [i < have ? picture(FRUITS[item.fruit]) : null]));
      return el('div', { class: 'market-need' }, [
        el('div', { class: 'market-need-pic' }, [picture(FRUITS[item.fruit]), langBadge(`market.fruit.${item.fruit}.1`)]),
        el('span', { class: 'market-count big-digit', text: String(item.n) }),
        el('div', { class: 'market-slots' }, slots),
      ]);
    }));
    onTap(card, () => speakAll(prompt()));
  }

  function openBoat(fruit, boat) {
    river.querySelectorAll('.is-open').forEach((n) => n.classList.remove('is-open'));
    boat.classList.add('is-open');
    sfx.tap();
    fillTray(fruit);
    speakAll([{ key: `market.fruit.${fruit}.1` }]);
  }

  /** The boat gives 6 fruit, or more when the order needs more. The rest comes when the tray is empty. */
  function fillTray(fruit) {
    const count = Math.min(MAX_TRAY, Math.max(6, needOf(order, fruit) - (order.basket[fruit] || 0)));
    const fruits = Array.from({ length: count }, () => {
      const b = el('button', { class: 'choice market-fruit', attrs: { type: 'button', 'aria-label': t(`market.fruit.${fruit}.1`) } }, [picture(FRUITS[fruit])]);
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
    river.replaceChildren(...order.boats.map((fruit) => {
      const boat = el('button', { class: 'market-boat', html: boatMarkup(fruit), attrs: { type: 'button', 'aria-label': t('market.boat', { f: fruitName(fruit, 2) }) } });
      onTap(boat, () => openBoat(fruit, boat));
      return boat;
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
