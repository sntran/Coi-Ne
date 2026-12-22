// Rules of Nông trại (Farm). These functions do not use the DOM.
//
// A friend asks for some vegetables or fruit. The child puts seeds into the beds, the cloud gives rain, the sun shines,
// and the plants grow. The child picks them and gives them to the friend. For the help, a new animal or a new bed comes
// to the farm, and it stays there.
//
// Level 1: one kind, 1 to 4 things. One plant gives one thing.
// Level 2: two kinds. A friend can also ask for eggs, when the hen lives on the farm.
// Level 3: one plant gives two things. The child thinks how many plants are enough.
// Level 4: two kinds, and one plant gives two or three things.
// Nothing dies and nothing is late. What is too much stays in the basket for the next friend.

import { randInt, sample, shuffle } from './random.js';

export const CROPS = Object.freeze(['carrot', 'tomato', 'corn', 'eggplant', 'strawberry', 'watermelon', 'pineapple', 'chili', 'sunflower']);
export const FRIENDS = Object.freeze(['cat', 'dog', 'rabbit', 'monkey', 'elephant', 'bear', 'frog', 'turtle']);
export const START_BEDS = 4;
export const MAX_BEDS = 6;
export const MAX_IN_BASKET = 12;
const EGG = 'egg';

export const FARM_RULES = Object.freeze([
  [{ kinds: 1, count: [1, 2], gives: [1] }, { kinds: 1, count: [2, 4], gives: [1] }],
  [{ kinds: 2, count: [1, 2], gives: [1] }, { kinds: 2, count: [2, 3], gives: [1] }],
  [{ kinds: 1, count: [2, 4], gives: [2], even: true }, { kinds: 1, count: [3, 8], gives: [2] }],
  [{ kinds: 2, count: [2, 4], gives: [2] }, { kinds: 2, count: [2, 6], gives: [2, 3] }],
]);
export const FARM_STEPS = Object.freeze(FARM_RULES.map((steps) => steps.length));

// What comes to the farm after a number of friends got their things.
export const GIFTS = Object.freeze([
  { after: 1, id: 'hen' }, { after: 2, id: 'bed' }, { after: 4, id: 'duck' }, { after: 6, id: 'bed' }, { after: 8, id: 'pig' },
  { after: 10, id: 'scarecrow' }, { after: 13, id: 'cow' }, { after: 16, id: 'rooster' }, { after: 20, id: 'contrau' }, { after: 25, id: 'dog' },
]);
export const ANIMALS = Object.freeze(GIFTS.map((g) => g.id).filter((id) => id !== 'bed'));

const at = (list, n) => list[Math.min(list.length, Math.max(1, n)) - 1];
export const ruleFor = (level, step) => at(at(FARM_RULES, level), step);

export const newFarm = () => ({ helped: 0, beds: [], basket: {}, order: null });

/** The number of beds of a farm, with the beds that came as a gift. */
export const bedCount = (farm) => Math.min(MAX_BEDS, START_BEDS + GIFTS.filter((g) => g.id === 'bed' && g.after <= farm.helped).length);
/** The animals (and the scarecrow) that live on the farm. */
export const livesHere = (farm) => GIFTS.filter((g) => g.id !== 'bed' && g.after <= farm.helped).map((g) => g.id);
/** What comes to the farm now, or null. */
export const giftNow = (farm) => GIFTS.find((g) => g.after === farm.helped)?.id || null;

/** A good farm from saved data. */
export function normalizeFarm(raw) {
  const x = raw && typeof raw === 'object' ? raw : {};
  const whole = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
  const farm = { ...newFarm(), helped: whole(x.helped) };
  const stages = ['seed', 'sprout', 'ripe'];
  farm.beds = Array.from({ length: bedCount(farm) }, (_, i) => {
    const b = Array.isArray(x.beds) ? x.beds[i] : null;
    return b && CROPS.includes(b.crop) && stages.includes(b.stage) ? { crop: b.crop, stage: b.stage, gives: Math.min(3, whole(b.gives) || 1) } : null;
  });
  for (const id of [...CROPS, EGG]) if (whole(x.basket?.[id])) farm.basket[id] = Math.min(MAX_IN_BASKET, whole(x.basket[id]));
  const o = x.order;
  if (o && FRIENDS.includes(o.friend) && Array.isArray(o.items) && o.items.length && o.items.every((i) => (CROPS.includes(i?.crop) || i?.crop === EGG) && whole(i.n)) && Array.isArray(o.seeds) && o.seeds.length && o.seeds.every((s) => CROPS.includes(s))) {
    farm.order = { friend: o.friend, items: o.items.map(({ crop, n }) => ({ crop, n: Math.min(MAX_IN_BASKET, n) })), seeds: [...o.seeds] };
  }
  return farm;
}

/** How many things one plant gives. */
export function givesFor(crop, level, step) {
  const { gives } = ruleFor(level, step);
  return gives[CROPS.indexOf(crop) % gives.length];
}

/** A new friend with an order. The three seeds are the crops of the order and others. */
export function makeOrder(farm, level = 1, step = 1, rand = Math.random) {
  const rule = ruleFor(level, step);
  const last = farm.order;
  const crops = sample(rand, CROPS.filter((c) => !last?.items.some((i) => i.crop === c)), rule.kinds);
  // The hen helps too.
  if (rule.kinds > 1 && livesHere(farm).includes('hen') && rand() < 0.4) crops[1] = EGG;
  const items = crops.map((crop) => {
    let n = randInt(rand, rule.count[0], rule.count[1]);
    if (rule.even && n % 2) n += 1;
    return { crop, n };
  });
  const wanted = crops.filter((c) => c !== EGG);
  const seeds = shuffle(rand, [...wanted, ...sample(rand, CROPS.filter((c) => !crops.includes(c)), 3 - wanted.length)]);
  const friends = FRIENDS.filter((f) => f !== last?.friend);
  return { friend: friends[randInt(rand, 0, friends.length - 1)], items, seeds };
}

export const inBasket = (farm, crop) => farm.basket[crop] || 0;
/** How many things of a kind the friend still needs, after the things in the basket. */
export const stillNeeded = (farm, crop) => Math.max(0, (farm.order?.items.find((i) => i.crop === crop)?.n || 0) - inBasket(farm, crop));
export const canGive = (farm) => Boolean(farm.order) && farm.order.items.every((i) => !stillNeeded(farm, i.crop));

const withBed = (farm, i, bed) => ({ ...farm, beds: farm.beds.map((b, k) => (k === i ? bed : b)) });
const put = (farm, crop, n) => ({ ...farm, basket: { ...farm.basket, [crop]: Math.min(MAX_IN_BASKET, inBasket(farm, crop) + n) } });

/** Put a seed into an empty bed. */
export function plant(farm, i, crop, gives = 1) {
  return farm.beds[i] === null && CROPS.includes(crop) ? withBed(farm, i, { crop, stage: 'seed', gives }) : farm;
}

const grow = (farm, from, to) => {
  const changed = farm.beds.flatMap((b, i) => (b?.stage === from ? [i] : []));
  return { changed, farm: changed.length ? { ...farm, beds: farm.beds.map((b) => (b?.stage === from ? { ...b, stage: to } : b)) } : farm };
};
/** The rain makes a small plant from each seed. */
export const rain = (farm) => grow(farm, 'seed', 'sprout');
/** The sun makes each small plant big, with fruit. */
export const shine = (farm) => grow(farm, 'sprout', 'ripe');

/** Each plant grows one time more while the child is away. */
export function growAway(farm) {
  return { ...farm, beds: farm.beds.map((b) => (b && b.stage !== 'ripe' ? { ...b, stage: b.stage === 'seed' ? 'sprout' : 'ripe' } : b)) };
}

/** Pick a ripe plant. The bed is empty again. */
export function pick(farm, i) {
  const bed = farm.beds[i];
  if (bed?.stage !== 'ripe') return { farm, crop: null, n: 0 };
  return { farm: put(withBed(farm, i, null), bed.crop, bed.gives), crop: bed.crop, n: bed.gives };
}

/** The hen lays one egg, if there is place in the basket. */
export const layEgg = (farm) => put(farm, EGG, 1);

/** Give the friend all the things. A new bed is empty. */
export function give(farm) {
  if (!canGive(farm)) return { farm, gift: null };
  const basket = { ...farm.basket };
  for (const { crop, n } of farm.order.items) {
    basket[crop] -= n;
    if (!basket[crop]) delete basket[crop];
  }
  const next = { ...farm, basket, helped: farm.helped + 1 };
  while (next.beds.length < bedCount(next)) next.beds = [...next.beds, null];
  return { farm: next, gift: giftNow(next) };
}

/** What the farm needs now. It is the hint of Sỏi: give, pick, sun, rain, egg, or plant. */
export function nextTask(farm) {
  if (canGive(farm)) return 'give';
  const has = (stage) => farm.beds.some((b) => b?.stage === stage);
  if (has('ripe')) return 'pick';
  if (has('sprout')) return 'sun';
  if (has('seed') && !shouldPlant(farm)) return 'rain';
  if (shouldPlant(farm)) return 'plant';
  return 'egg';
}

/** True when there are not enough plants for the order (or for one crop of the order), and a bed is empty. */
export function shouldPlant(farm, only = null) {
  if (!farm.beds.includes(null)) return false;
  return farm.order.items.some(({ crop }) => crop !== EGG && (!only || crop === only) && stillNeeded(farm, crop) > farm.beds.reduce((n, b) => n + (b?.crop === crop ? b.gives : 0), 0));
}
