// Game: Farm (Nông trại). A friend asks for vegetables. The child puts seeds into the beds, the cloud gives rain, the sun
// shines, and the child picks what grows. New beds and animals come to the farm, and they stay.
// The rules are in js/logic/farm.js. Nothing dies, and nothing is late.

import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { t } from '../core/i18n.js';
import { el, onTap, answer, wait, reloadGame, langBadge, burst } from '../core/ui.js';
import { picture } from '../core/images.js';
import { friendPicture, sun } from '../core/paper-art.js';
import { groundUnder } from '../core/scenery.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bedMarkup, growth, RAIN_CLOUD, SCARECROW } from '../core/village-art.js';
import { getVillage, saveVillage, animalButton, play } from '../core/village.js';
import {
  ruleFor, givesFor, makeOrder, plant, rain, shine, pick, layEgg, give, growAway, livesHere, inBasket, stillNeeded, canGive, nextTask, shouldPlant,
} from '../logic/farm.js';

const SUN = `<svg viewBox="0 0 120 120" aria-hidden="true">${sun(60, 60, 38)}</svg>`;
const things = (n, crop) => ({ key: 'farm.count', params: { n, c: { key: `farm.crop.${crop}.${n === 1 ? '1' : 'n'}` } } });
const HINTS = { plant: 'farm.plant', rain: 'farm.rain', sun: 'farm.sun', pick: 'farm.pick', give: 'farm.give', egg: 'farm.egg' };
let introDone = false;

export function mount(screen) {
  const level = gameLevel('farm');
  let alive = true;
  let busy = false;
  let mistakes = 0;
  let farm = growAway(getVillage().farm);
  const save = (next) => {
    farm = next;
    saveVillage({ ...getVillage(), farm: next });
  };

  const card = el('div', { class: 'fm-order' });
  const beds = el('div', { class: 'fm-beds' });
  const seeds = el('div', { class: 'fm-seeds' });
  const animals = el('div', { class: 'fm-animals' });
  const cloud = el('button', { class: 'fm-sky fm-cloud', html: RAIN_CLOUD, attrs: { type: 'button', 'aria-label': t('farm.cloud') } });
  const sunny = el('button', { class: 'fm-sky fm-sun', html: SUN, attrs: { type: 'button', 'aria-label': t('farm.sunny') } });
  onTap(cloud, () => weather('rain'));
  onTap(sunny, () => weather('sun'));
  onTap(card, () => {
    if (canGive(farm)) handOver();
    else speakAll(order());
  });
  screen.stage.replaceChildren(el('div', { class: 'fm-layout' }, [card, el('div', { class: 'fm-air' }, [cloud, animals, sunny]), beds, seeds]));
  const dropGround = groundUnder(beds, 0.05);

  const order = () => [{ key: 'farm.wants', params: { f: { key: `pic.${farm.order.friend}` } } }, ...farm.order.items.map((i) => things(i.n, i.crop))];
  const hint = () => HINTS[nextTask(farm)];

  function drawCard() {
    const { friend, items } = farm.order;
    card.replaceChildren(
      el('div', { class: 'fm-friend' }, [friendPicture(friend), langBadge(`pic.${friend}`)]),
      el('div', { class: 'fm-needs' }, items.map(({ crop, n }) => el('div', { class: 'fm-need', dataset: { crop, n } }, [
        el('span', { class: 'fm-need-n big-digit', text: String(n) }),
        el('span', { class: `fm-slots ${n > 5 ? 'is-many' : ''}` }, Array.from({ length: n }, (_, i) => el('span', { class: `fm-slot ${i < inBasket(farm, crop) ? 'is-full' : ''}` }, [picture(crop)]))),
      ]))),
    );
  }

  function bedNode(bed, i) {
    const b = el('button', { class: `fm-bed ${bed ? `is-${bed.stage}` : 'is-empty'}`, html: bedMarkup(bed?.stage || 'empty', bed?.crop, bed?.gives), dataset: { crop: bed?.crop || '' }, attrs: { type: 'button', 'aria-label': t(bed ? `farm.crop.${bed.crop}.1` : 'farm.bed') } });
    if (bed?.stage === 'ripe' && growth(bed.crop) !== 'root') b.append(el('span', { class: `fm-fruit has-${bed.gives} is-${growth(bed.crop)}` }, Array.from({ length: bed.gives }, () => picture(bed.crop))));
    else if (bed && bed.stage !== 'ripe') b.append(el('span', { class: 'fm-sign' }, [picture(bed.crop)]));
    onTap(b, () => touchBed(i, b));
    return b;
  }
  const drawBeds = () => {
    beds.dataset.n = farm.beds.length;
    beds.replaceChildren(...farm.beds.map(bedNode));
  };
  const drawBed = (i) => beds.children[i].replaceWith(bedNode(farm.beds[i], i));

  function drawSeeds() {
    seeds.replaceChildren(...farm.order.seeds.map((crop) => {
      const b = el('button', { class: 'choice fm-seed', dataset: { crop }, attrs: { type: 'button', 'aria-label': t(`farm.crop.${crop}.1`) } }, [picture(crop)]);
      onTap(b, () => sow(crop, b));
      return b;
    }));
  }

  /** The animals that have room between the cloud and the sun. The hen is always there, and the newest come first. */
  function drawAnimals() {
    const all = livesHere(farm);
    const room = Math.max(1, Math.floor(animals.clientWidth / 76));
    const some = [...all.slice(0, 1), ...all.slice(1).slice(-(room - 1) || all.length)].slice(0, room);
    animals.replaceChildren(...some.map((id) => animalButton(id, id === 'hen' ? askEgg : null)));
  }

  /** Show what the farm needs now: the thing moves a little. */
  function showNext() {
    const task = nextTask(farm);
    card.classList.toggle('is-next', task === 'give');
    cloud.classList.toggle('is-next', task === 'rain');
    sunny.classList.toggle('is-next', task === 'sun');
    animals.querySelector('.is-hen')?.classList.toggle('is-next', task === 'egg');
    [...beds.children].forEach((b) => b.classList.toggle('is-next', task === 'pick' && b.classList.contains('is-ripe')));
    for (const b of seeds.children) b.classList.toggle('is-next', task === 'plant' && shouldPlant(farm, b.dataset.crop));
    screen.setInstruction([...order(), hint()]);
  }

  function sow(crop, node) {
    if (busy) return;
    const i = farm.beds.indexOf(null);
    if (i < 0) {
      play(node, 'wiggle');
      speakAll(['farm.noBed', hint()]);
      return;
    }
    if (!stillNeeded(farm, crop)) mistakes += 1;
    save(plant(farm, i, crop, givesFor(crop, level, gameStep('farm'))));
    sfx.pop();
    drawBed(i);
    play(beds.children[i], 'is-hop');
    const n = farm.beds.filter((b) => b?.crop === crop).length;
    speakAll([`num.${n}`, ...(shouldPlant(farm) ? [] : [hint()])]);
    showNext();
  }

  async function weather(kind) {
    if (busy) return;
    const { changed, farm: next } = (kind === 'rain' ? rain : shine)(farm);
    const node = kind === 'rain' ? cloud : sunny;
    play(node, 'is-on');
    if (!changed.length) {
      sfx.tap();
      speak(hint());
      return;
    }
    busy = true;
    beds.classList.add(`is-${kind}`);
    sfx.pop();
    await wait(800);
    if (!alive) return;
    beds.classList.remove(`is-${kind}`);
    save(next);
    for (const i of changed) {
      drawBed(i);
      play(beds.children[i], 'is-grow');
    }
    showNext();
    busy = false;
    speak(hint());
  }

  function touchBed(i, node) {
    if (busy) return;
    const r = pick(farm, i);
    if (!r.n) {
      sfx.tap();
      play(node, 'is-hop');
      speak(hint());
      return;
    }
    got(r.farm, r.crop);
    drawBed(i);
  }

  /** The hen gives an egg when the friend wants one. */
  function askEgg() {
    if (busy || !stillNeeded(farm, 'egg')) return false;
    got(layEgg(farm), 'egg');
    return true;
  }

  function got(next, crop) {
    save(next);
    sfx.pop();
    drawCard();
    const wanted = farm.order.items.find((i) => i.crop === crop);
    const n = Math.min(inBasket(farm, crop), wanted?.n || Infinity);
    const said = `num.${n}`;
    speakAll(canGive(farm) ? [said, 'farm.give'] : wanted && !stillNeeded(farm, crop) ? [said, hint()] : [said]);
    // The new picture of the bed comes after this function.
    queueMicrotask(showNext);
  }

  async function handOver() {
    if (busy) return;
    busy = true;
    const last = farm.order;
    const r = give(farm);
    save({ ...r.farm, order: null });
    card.classList.remove('is-next');
    card.classList.add('is-given');
    await wait(500);
    if (!alive) return;
    const res = await answer('farm', true, card, ['farm.thanks'], mistakes <= 2 ? true : null);
    if (!alive) return;
    if (r.gift) await showGift(r.gift);
    if (!alive) return;
    if (res.levelUp) return reloadGame();
    await wait(300);
    if (alive) start(last);
  }

  /** Something new comes to the farm, and it stays. */
  async function showGift(id) {
    const pic = id === 'bed' ? el('div', { html: bedMarkup('sprout') }) : id === 'scarecrow' ? el('div', { html: SCARECROW }) : el('div', {}, [picture(id)]);
    pic.className = 'fm-gift-pic';
    const layer = el('div', { class: 'fm-gift' }, [pic]);
    screen.stage.append(layer);
    burst(pic);
    await Promise.all([speakAll([`farm.new.${id}`]), wait(1800)]);
    layer.remove();
  }

  function start(last = null) {
    busy = false;
    mistakes = 0;
    const step = gameStep('farm');
    if (!farm.order) save({ ...farm, order: makeOrder({ ...farm, order: last }, level, step) });
    card.classList.remove('is-given');
    drawCard();
    drawBeds();
    drawSeeds();
    drawAnimals();
    showNext();
    const intro = introDone ? [] : ['farm.intro'];
    introDone = true;
    const { gives } = ruleFor(level, step);
    const more = gives.at(-1) > 1 ? ['farm.gives'] : [];
    screen.say([...intro, ...order(), ...more, hint()]);
    screen.setInstruction([...order(), hint()]);
  }

  start();
  return () => {
    alive = false;
    dropGround();
  };
}
