// Move game: Hứng trái cây (Catch the fruit). A monkey in the tree lets fruit fall. Each child has a
// basket, and the basket goes with the child: the child steps to the left or to the right to be under
// the fruit. All the children fill the same list. With no camera, the arrow buttons move the basket.
// The rules are in js/logic/fruit.js.

import { speak, speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, answer, wait, iconButton } from '../core/ui.js';
import { picture } from '../core/images.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { smileFace } from '../core/cute.js';
import { PLAYER_COLORS } from '../logic/body.js';
import {
  makeRound, stillNeeds, nextFruit, catchFruit, dropPlace, laneX, laneAt, inBasket, nextFallMs, LANES, MISS_ROW,
} from '../logic/fruit.js';

// The monkey goes to the place first, and then it lets the fruit fall.
const MONKEY_MS = 750;
// After a fruit that is not on the list, Sỏi says its name, but not more often than this.
const WRONG_TALK_MS = 4500;

const ARROW = (flip) => `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"${flip ? ' style="transform: scaleX(-1)"' : ''}><path d="M10 32 L34 10 V24 H54 V40 H34 V54 Z" fill="#ffd166" stroke="#4f3540" stroke-width="4" stroke-linejoin="round"/></svg>`;

const BASKET = `<svg viewBox="0 0 120 70" preserveAspectRatio="none" aria-hidden="true">
  <path d="M7 12 H113 Q112 50 98 61 Q60 73 22 61 Q8 50 7 12 Z" fill="#eebb74" stroke="#4f3540" stroke-width="3" stroke-linejoin="round"/>
  <g stroke="#cf9448" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.75"><path d="M11 30 Q22 34 32 35 M88 35 Q98 34 109 30 M15 46 Q24 50 34 52 M86 52 Q96 50 105 46"/><path d="M22 20 L28 60 M98 20 L92 60"/></g>
  <path d="M14 22 Q15 40 22 52" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.5"/>
  ${smileFace(60, 35, 1.35)}
  <rect x="2" y="3" width="116" height="16" rx="8" fill="var(--color)" stroke="#4f3540" stroke-width="3"/>
  <path d="M10 8.5 H72" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity="0.6"/>
</svg>`;

const LEAVES = `<svg viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 0 H400 V34 Q384 58 360 40 Q340 66 312 44 Q290 68 262 46 Q238 70 210 46 Q184 68 158 46 Q132 70 106 44 Q84 64 58 42 Q36 62 16 44 Q6 46 0 36 Z" fill="#4fae5c"/>
  <path d="M0 0 H400 V26 Q380 46 356 30 Q334 52 306 34 Q284 56 256 36 Q232 58 204 36 Q178 56 152 36 Q126 58 100 34 Q78 52 52 32 Q30 50 12 34 Q4 34 0 28 Z" fill="#6fc76c"/>
  <path d="M0 0 H400 V12 Q370 32 340 16 Q300 36 260 18 Q220 38 180 18 Q140 36 100 16 Q60 34 30 16 Q12 22 0 12 Z" fill="#95df85"/>
  <circle cx="38" cy="40" r="4.5" fill="#fff"/><circle cx="38" cy="40" r="1.8" fill="#ffd166"/><circle cx="84" cy="30" r="4.5" fill="#fff"/><circle cx="84" cy="30" r="1.8" fill="#ffd166"/><circle cx="131" cy="46" r="4.5" fill="#fff"/><circle cx="131" cy="46" r="1.8" fill="#ffd166"/><circle cx="184" cy="34" r="4.5" fill="#fff"/><circle cx="184" cy="34" r="1.8" fill="#ffd166"/><circle cx="236" cy="48" r="4.5" fill="#fff"/><circle cx="236" cy="48" r="1.8" fill="#ffd166"/><circle cx="286" cy="32" r="4.5" fill="#fff"/><circle cx="286" cy="32" r="1.8" fill="#ffd166"/><circle cx="337" cy="46" r="4.5" fill="#fff"/><circle cx="337" cy="46" r="1.8" fill="#ffd166"/><circle cx="380" cy="30" r="4.5" fill="#fff"/><circle cx="380" cy="30" r="1.8" fill="#ffd166"/>
</svg>`;

let saidIntro = false;

export function mount(screen) {
  const stage = bodyStage(screen);
  const jar = el('div', { class: 'bubble-jar fr-list', attrs: { 'aria-hidden': 'true' } });
  screen.tools.append(jar);
  const scene = el('div', { class: 'fr-scene' });
  const tree = el('div', { class: 'fr-tree', html: LEAVES });
  const monkey = el('div', { class: 'fr-monkey' }, [picture('monkey', 'fr-monkey-pic')]);
  const field = el('div', { class: 'fr-field' });
  const baskets = el('div', { class: 'fr-field' });
  const buttons = el('div', { class: 'fr-buttons' });
  scene.append(el('div', { class: 'fr-grass' }), field, baskets, tree, monkey, buttons);
  stage.layer.append(scene);

  let alive = true;
  let mode = 'setup';
  let round = null;
  let lastFirst = '';
  let got = {};
  let past = [];
  let falling = [];
  let listening = false;
  let fallMs = 0;
  let nextAt = 0;
  let drop = null;
  let turn = 0;
  let lane = 2;
  let wrongs = 0;
  let missRow = 0;
  let helped = false;
  let wrongAt = 0;
  let size = null;
  let nextId = 1;
  const kids = new Map();

  const name = (id) => ({ key: `pic.${id}` });
  const num = (n) => ({ key: `num.${n}` });

  function instruction() {
    const touch = mode === 'touch';
    if (round.kind === 'any') return [touch ? 'fruit.anyTouch' : 'fruit.any'];
    if (round.kind === 'one') return [{ key: 'fruit.one', params: { f: name(round.list[0].id) } }];
    if (round.kind === 'count') return [{ key: 'fruit.count', params: { n: num(round.list[0].n), f: name(round.list[0].id) } }];
    return ['fruit.list', ...round.list.flatMap((x) => [{ key: 'fruit.item', params: { n: num(x.n), f: name(x.id) } }, { pause: 150 }])];
  }

  /** The list at the top: one place for each fruit. A place fills when the fruit is in a basket. */
  function drawList() {
    const caught = round.kind === 'any' ? past.filter((x) => x.caught).map((x) => x.id) : [];
    const slots = round.kind === 'any'
      ? Array.from({ length: round.goal }, (_, i) => ({ id: caught[i], full: i < caught.length }))
      : round.list.flatMap((x) => Array.from({ length: x.n }, (_, i) => ({ id: x.id, full: i < (got[x.id] || 0) })));
    jar.replaceChildren(...slots.map((s) => el('span', { class: `jar-slot fr-slot${s.full ? ' is-full' : ''}` }, s.id ? [picture(s.id, 'fr-slot-pic')] : [])));
  }

  function kidOf(id) {
    let k = kids.get(id);
    if (!k) {
      const node = el('div', { class: 'fr-basket', html: BASKET });
      node.style.setProperty('--color', PLAYER_COLORS[id] || PLAYER_COLORS[0]);
      baskets.append(node);
      k = { id, node, x: null, present: false };
      kids.set(id, k);
    }
    return k;
  }

  /** The sizes on the stage: the fruit, the baskets, the ground, and the part where fruit can fall. */
  function measure(f) {
    const min = Math.min(f.W, f.H);
    const r = Math.min(58, Math.max(28, min * 0.082));
    const bodies = f.players.filter((p) => p.present);
    const body = bodies.length ? Math.max(...bodies.map((p) => p.size)) : min * 0.3;
    const wide = f.safe.x1 - f.safe.x0;
    const w = mode === 'touch' ? Math.min(180, Math.max(100, (wide / LANES) * 1.25)) : Math.min(wide * 0.36, Math.max(100, body * 1.3));
    const m = w / 2 + 4;
    // With touch, the basket is over the arrow buttons.
    const y = mode === 'touch' ? buttons.offsetTop - 10 - (w * 70) / 120 : f.H * 0.8 - w * 0.2;
    return { r, w, y, ground: Math.min(f.H - r, y + w * 0.5), box: { x0: f.safe.x0 + m, x1: f.safe.x1 - m }, top: Math.max(r, monkey.offsetTop + monkey.offsetHeight * 0.7) };
  }

  /** The monkey goes to the place of the next fruit. */
  function planDrop(now) {
    // The fruit in the air is as good as caught: so there is never too much of one kind.
    let soon = got;
    for (const x of falling) if (x.state === 'fall' && x.needed) soon = catchFruit(round, soon, x.id).got;
    if (Object.values(soon).reduce((a, n) => a + n, 0) >= round.goal) return;
    const id = nextFruit(round, soon, past.map((x) => x.id), Math.random);
    const here = [...kids.values()].filter((k) => k.present && k.x !== null);
    if (!here.length) return;
    let x;
    if (mode === 'touch') {
      // Not the lane of the basket, so that the child moves it.
      const lanes = Array.from({ length: LANES }, (_, i) => i).filter((i) => i !== lane);
      x = laneX(lanes[Math.floor(Math.random() * lanes.length)], size.box);
    } else {
      const k = here[turn++ % here.length];
      x = dropPlace({ x: k.x, size: k.size }, size.box, Math.random);
    }
    drop = { id, x, needed: stillNeeds(round, soon, id) > 0, at: now + MONKEY_MS };
    monkey.style.left = `${x}px`;
    monkey.classList.remove('is-throw');
    nextAt = now + MONKEY_MS + (fallMs * round.gap) / here.length;
  }

  function letFall() {
    const { needed } = drop;
    const node = el('div', { class: 'fr-fruit' }, [picture(drop.id, 'fr-fruit-pic')]);
    node.dataset.fruit = drop.id;
    node.dataset.x = String(Math.round(drop.x));
    node.dataset.needed = needed ? '1' : '0';
    node.dataset.state = 'fall';
    field.append(node);
    const entry = { id: drop.id, caught: false };
    past.push(entry);
    falling.push({ key: nextId++, id: drop.id, needed, node, entry, x: drop.x, y: size.top, r: size.r, state: 'fall', vx: 0, vy: 0, at: 0 });
    monkey.classList.add('is-throw');
    drop = null;
  }

  function setState(x, state, now) {
    x.state = state;
    x.node.dataset.state = state;
    x.at = now;
  }

  function caught(x, k, now) {
    k.node.classList.remove('is-catch', 'is-no');
    void k.node.offsetWidth;
    const r = catchFruit(round, got, x.id);
    if (!r.good) {
      // The fruit jumps out of the basket. This is not bad: Sỏi says what it is.
      wrongs++;
      setState(x, 'out', now);
      x.vx = (x.x < (size.box.x0 + size.box.x1) / 2 ? 1 : -1) * size.w * 1.1;
      x.vy = -size.w * 3.4;
      k.node.classList.add('is-no');
      sfx.flip();
      if (now - wrongAt > WRONG_TALK_MS) {
        wrongAt = now;
        const want = round.list.find((y) => stillNeeds(round, got, y.id) > 0);
        speakAll([round.kind === 'list' || !want
          ? { key: 'fruit.noNeed', params: { f: name(x.id) } }
          : { key: 'fruit.wrong', params: { f: name(x.id), g: name(want.id) } }]);
      }
      return;
    }
    got = r.got;
    x.entry.caught = true;
    missRow = 0;
    fallMs = nextFallMs(fallMs, round.fallMs, 0);
    setState(x, 'in', now);
    k.node.classList.add('is-catch');
    sfx.pop();
    drawList();
    if (r.done) {
      endRound(k);
      return;
    }
    if (round.kind === 'any') speak(`pic.${x.id}`);
    else if (round.kind === 'count') speak(`num.${got[x.id]}`);
  }

  function missed(x) {
    if (!x.needed || !listening) return;
    missRow++;
    fallMs = nextFallMs(fallMs, round.fallMs, missRow);
    if (missRow % MISS_ROW === 0) {
      helped = true;
      speak(mode === 'touch' ? 'fruit.tipTouch' : 'fruit.tip');
    }
  }

  async function newRound() {
    if (!alive) return;
    round = makeRound(gameLevel('fruit'), gameStep('fruit'), Math.random, { last: lastFirst });
    lastFirst = round.list[0]?.id || '';
    got = {};
    past = [];
    for (const x of falling) x.node.remove();
    falling = [];
    drop = null;
    wrongs = 0;
    missRow = 0;
    helped = false;
    fallMs = round.fallMs;
    listening = false;
    drawList();
    screen.setInstruction(instruction());
    const items = [];
    if (!saidIntro) {
      saidIntro = true;
      items.push('fruit.intro', { pause: 250 });
    }
    await speakAll([...items, ...instruction()]);
    if (!alive) return;
    nextAt = 0;
    listening = true;
  }

  async function endRound(k) {
    listening = false;
    drop = null;
    for (const x of falling) if (x.state === 'fall') setState(x, 'rest', performance.now());
    const res = await answer('fruit', true, k.node, ['fruit.good'], wrongs <= 2 && !helped);
    if (!alive) return;
    if (res.levelUp) sfx.happy();
    await wait(300);
    newRound();
  }

  function moveFruit(f, now) {
    for (const x of [...falling]) {
      if (x.state === 'fall') {
        const y0 = x.y;
        x.y += ((size.ground - size.top) / (fallMs / 1000)) * f.dt;
        const k = listening ? [...kids.values()].find((b) => b.present && b.x !== null && inBasket(x, y0, x.y, { x: b.x, y: size.y, w: size.w })) : null;
        if (k) caught(x, k, now);
        else if (x.y >= size.ground) {
          x.y = size.ground;
          setState(x, 'rest', now);
          missed(x);
        }
      } else if (x.state === 'out') {
        x.vy += size.w * 9 * f.dt;
        x.x += x.vx * f.dt;
        x.y += x.vy * f.dt;
        if (x.vy > 0 && x.y >= size.ground) {
          x.y = size.ground;
          setState(x, 'rest', now);
        }
      } else if (now - x.at > (x.state === 'in' ? 260 : 1100)) {
        x.node.remove();
        falling = falling.filter((z) => z !== x);
        continue;
      }
      x.node.style.width = `${x.r * 2}px`;
      x.node.style.transform = `translate(${x.x - x.r}px, ${x.y - x.r}px)`;
    }
  }

  function moveBaskets(f) {
    if (mode === 'touch') {
      const k = kidOf(0);
      k.present = true;
      const to = laneX(lane, size.box);
      k.x = k.x === null ? to : k.x + (to - k.x) * Math.min(1, f.dt * 14);
    } else {
      const here = new Set();
      for (const p of f.players) {
        if (!p.present) continue;
        here.add(p.id);
        const k = kidOf(p.id);
        k.x = Math.min(size.box.x1, Math.max(size.box.x0, p.neck.x));
        k.size = p.size;
      }
      for (const k of kids.values()) k.present = here.has(k.id);
    }
    for (const k of kids.values()) {
      k.node.classList.toggle('is-hidden', !k.present);
      if (k.x === null) continue;
      k.node.style.width = `${size.w}px`;
      k.node.style.transform = `translate(${k.x - size.w / 2}px, ${size.y}px)`;
    }
  }

  function moveLane(d) {
    lane = Math.min(LANES - 1, Math.max(0, lane + d));
    sfx.tap();
  }

  function touchButtons() {
    buttons.replaceChildren(
      iconButton(ARROW(false), 'fruit.left', () => moveLane(-1), 'fr-btn fr-left'),
      iconButton(ARROW(true), 'fruit.right', () => moveLane(1), 'fr-btn fr-right'),
    );
    // A tap in the garden also calls the basket.
    scene.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || !size) return;
      lane = laneAt(e.clientX - scene.getBoundingClientRect().left, size.box);
    });
  }

  stage.onFrame((f) => {
    if (!round || !alive) return;
    const now = performance.now();
    size = measure(f);
    moveBaskets(f);
    scene.dataset.on = listening && !f.paused ? '1' : '0';
    scene.dataset.lane = String(lane);
    if (f.paused) return;
    if (listening) {
      if (drop && now >= drop.at) letFall();
      else if (!drop && now >= nextAt) planDrop(now);
    }
    moveFruit(f, now);
  });

  stage.ready.then((m) => {
    if (!alive) return;
    mode = m;
    scene.classList.toggle('is-touch', mode === 'touch');
    if (mode === 'touch') touchButtons();
    newRound();
  });

  return () => {
    alive = false;
    listening = false;
    stage.stop();
  };
}
