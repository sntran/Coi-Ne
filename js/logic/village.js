// The village of the child (Làng của con): the houses of Xây nhà and the farm of Nông trại. It stays from day to day.
// These functions do not use the DOM.

import { HOUSES, HOUSE_IDS, MATERIALS } from './build.js';
import { newFarm, normalizeFarm } from './farm.js';

export const newVillage = () => ({ built: {}, site: null, farm: newFarm() });

/** A good village from saved data. */
export function normalizeVillage(raw) {
  const x = raw && typeof raw === 'object' ? raw : {};
  const whole = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
  const built = {};
  for (const id of HOUSE_IDS) if (whole(x.built?.[id])) built[id] = whole(x.built[id]);
  let site = null;
  if (HOUSES[x.site?.house]) {
    const needs = Object.fromEntries(MATERIALS.filter((m) => whole(x.site.needs?.[m])).map((m) => [m, Math.min(20, whole(x.site.needs[m]))]));
    const have = Object.fromEntries(Object.keys(needs).filter((m) => whole(x.site.have?.[m])).map((m) => [m, Math.min(needs[m], whole(x.site.have[m]))]));
    if (Object.keys(needs).length) site = { house: x.site.house, needs, have };
  }
  return { built, site, farm: normalizeFarm(x.farm) };
}

/** Put the complete house into the village. The building site is empty again. */
export function finishHouse(village) {
  const { house } = village.site;
  return { ...village, site: null, built: { ...village.built, [house]: (village.built[house] || 0) + 1 } };
}

export const houseCount = (village) => Object.values(village.built).reduce((a, b) => a + b, 0);
