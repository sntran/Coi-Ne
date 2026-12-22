// The village of the child: the saved state, and the picture of the whole village.
// The games Xây nhà and Nông trại use it. The rules are in js/logic/village.js.

import { t } from './i18n.js';
import { speak } from './speech.js';
import { sfx } from './sound.js';
import { el, onTap } from './ui.js';
import { picture } from './images.js';
import { friendPicture } from './paper-art.js';
import { houseMarkup, SCARECROW } from './village-art.js';
import { readData, writeData } from './state.js';
import { HOUSE_IDS } from '../logic/build.js';
import { FRIENDS, livesHere } from '../logic/farm.js';
import { normalizeVillage } from '../logic/village.js';

let village = null;

export function getVillage() {
  village ||= normalizeVillage(readData('village', null));
  return village;
}

export function saveVillage(next) {
  village = next;
  writeData('village', next);
  return village;
}

/** The friend who comes to a house. */
export const guestOf = (house) => FRIENDS[HOUSE_IDS.indexOf(house) % FRIENDS.length];

/** Start a short CSS animation again. */
export function play(node, className) {
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
}

/** An animal of the farm (or the scarecrow). A tap speaks its sound, or does what onTouch does. */
export function animalButton(id, onTouch = null) {
  const b = el('button', { class: `vl-animal is-${id}`, dataset: { animal: id }, attrs: { type: 'button', 'aria-label': t(id === 'scarecrow' ? 'farm.scarecrow' : `pic.${id}`) } });
  if (id === 'scarecrow') b.innerHTML = SCARECROW;
  else b.append(picture(id));
  onTap(b, () => {
    play(b, 'is-hop');
    if (onTouch?.()) return;
    sfx.tap();
    speak(`farm.say.${id}`);
  });
  return b;
}

/**
 * The whole village: each house with its friend, and the animals of the farm.
 * @param {string|null} newest the house that is new: it comes up from the ground
 */
export function villageView(newest = null) {
  const { built, farm } = getVillage();
  const houses = HOUSE_IDS.filter((id) => built[id]).map((id) => {
    const b = el('button', { class: `vl-house ${id === newest ? 'is-new' : ''}`, html: houseMarkup(id), attrs: { type: 'button', 'aria-label': t(`build.house.${id}`) } }, [
      friendPicture(guestOf(id), 'vl-guest'),
      built[id] > 1 ? el('span', { class: 'vl-count', text: String(built[id]) }) : null,
    ]);
    onTap(b, () => {
      sfx.pop();
      play(b, 'is-hop');
      speak(`build.house.${id}`);
    });
    return b;
  });
  const animals = livesHere(farm).map((id) => animalButton(id));
  return el('div', { class: `vl-view has-${houses.length > 6 ? 'many' : 'few'}` }, [
    el('div', { class: 'vl-houses' }, houses),
    animals.length ? el('div', { class: 'vl-animals' }, animals) : null,
  ]);
}
