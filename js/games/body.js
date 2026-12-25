// Body game: Đầu, vai, đầu gối (Head, shoulders, knees). Sỏi says a part of the body, and each child
// in front of the camera touches it. A picture of a child shows the part. With no camera, the child
// taps the part on the picture. The rules are in js/logic/bodyparts.js and js/logic/body.js.

import { t, getLang, otherLang } from '../core/i18n.js';
import { speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, alsoTap, answer, burst, wait, wobble } from '../core/ui.js';
import { ringAt } from '../core/lost.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { puppet, KIDS, SPOT_NAMES } from '../core/puppet.js';
import { doesPart } from '../logic/body.js';
import { makeRound, startProgress, stepProgress, finished, roundDone } from '../logic/bodyparts.js';

// When nobody did the part after this time, the picture shows and Sỏi says the part again.
const HELP_MS = 7000;
const LATE_HELP_MS = 4000;
const REPEAT_MS = 11000;
// When one child finished, the others have this time. Then the round ends.
const OTHERS_MS = 10000;

const TAP_FAR = 24;

/** A child that shows one part. With hits, each part of the child takes a tap. */
function partPicture(part, { hits = null, number = 0, look = 'ti' } = {}) {
  const child = puppet({ look });
  child.node.removeAttribute('aria-hidden');
  child.node.setAttribute('role', 'img');
  child.node.setAttribute('aria-label', t(`body.part.${part}`));
  if (!hits) {
    child.spots(part, 3, { class: 'bp-spot' });
    child.show(part);
  } else {
    // Each part has a place to tap that is bigger than its picture. On a low screen, these places are small and near to
    // each other. So a tap goes to the nearest place, up to TAP_FAR px from its edge.
    const places = [];
    for (const p of SPOT_NAMES) {
      if (p === 'up') continue;
      for (const c of child.spots(p, 5, { class: 'bp-hit', 'data-part': p, 'aria-label': t(`body.part.${p}`), role: 'button', 'data-pad': '' })) places.push([p, c]);
    }
    onTap(child.node, (e) => {
      const at = places.map(([p, c]) => {
        const r = c.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        return { p, c, far: Math.hypot(x, y) - r.width / 2 };
      }).sort((a, b) => a.far - b.far)[0];
      if (at?.far < TAP_FAR) hits(at.p, at.c);
      else { ringAt(e); wobble(child.node); }
    });
    delete child.node.dataset.pad;
    child.node.dataset.own = '';
  }
  const card = el('div', { class: 'bp-card', dataset: { part } }, [child.node]);
  card.child = child;
  if (number) card.append(el('span', { class: 'bp-number', text: String(number) }));
  return card;
}

export function mount(screen) {
  const lang = getLang();
  const stage = bodyStage(screen);
  const cards = el('div', { class: 'bp-cards' });
  const big = el('div', { class: 'bp-big' });
  stage.layer.append(cards, big);

  let alive = true;
  let mode = 'setup';
  let round = null;
  let last = '';
  let listening = false;
  let progress = new Map();
  let lastPose = new Map();
  let startedAt = 0;
  let firstDone = 0;
  let helped = false;
  let saidAt = 0;
  let touchIndex = 0;
  let touchWrongs = 0;
  let frame = null;

  const partKey = (p) => ({ key: `body.part.${p}`, lang: round.other ? otherLang(lang) : lang });

  function instruction() {
    const say = { lang: round.other ? otherLang(lang) : lang };
    const p = round.parts, touch = mode === 'touch' ? 'Touch' : '';
    // With touch, the child touches the child on the picture, and not the own body.
    if (p.length === 1) return [touch ? { key: 'body.say.oneTouch', params: { a: partKey(p[0]) }, ...say } : { key: `body.say.${p[0]}`, ...say }];
    const params = { a: partKey(p[0]), b: partKey(p[1]) };
    if (p.length === 3) params.c = partKey(p[2]);
    return [{ key: `body.say.${p.length === 3 ? 'three' : 'two'}${touch}`, params, ...say }];
  }

  /** The cards of the parts at the top of the screen. In the touch mode, one big picture to tap. */
  function drawCards(showNow) {
    cards.replaceChildren(...round.parts.map((p, i) => partPicture(p, { number: round.parts.length > 1 ? i + 1 : 0, look: KIDS[i % KIDS.length] })));
    // A touch on a small picture: Sỏi says the part, and the child on the big picture shows it.
    [...cards.children].forEach((card, i) => alsoTap(card, () => {
      const p = round.parts[i];
      speakAll([{ key: `body.part.${p}`, lang: round.other ? otherLang(lang) : lang }]);
      big.firstElementChild?.child.play(p);
    }));
    cards.classList.toggle('is-hidden', !showNow);
    big.replaceChildren();
    if (mode === 'touch') big.append(partPicture(round.parts[touchIndex] || round.parts[0], { hits: tapPart }));
  }

  function showHelp() {
    helped = true;
    cards.classList.remove('is-hidden');
    cards.classList.add('is-help');
    saidAt = performance.now();
    speakAll(['body.look', { pause: 200 }, ...instruction()]);
  }

  async function newRound() {
    if (!alive) return;
    const level = gameLevel('body');
    const step = gameStep('body');
    const present = frame?.players.filter((p) => p.present) || [];
    const legs = mode === 'touch' || (present.length > 0 && present.every((p) => p.legs));
    round = makeRound(level, step, Math.random, { legs, last, touch: mode === 'touch' });
    last = round.parts[0];
    progress = new Map();
    lastPose = new Map();
    firstDone = 0;
    helped = false;
    touchIndex = 0;
    touchWrongs = 0;
    drawCards(round.picture === 'now');
    cards.classList.remove('is-help');
    const intro = round.other ? [{ key: 'body.other', lang }, { pause: 300 }] : [];
    screen.setInstruction(instruction());
    listening = false;
    await speakAll([...intro, ...instruction()]);
    if (!alive) return;
    startedAt = performance.now();
    saidAt = startedAt;
    listening = true;
  }

  /** Praise in both languages: the part, then its word in the other language. */
  function praise() {
    const words = [];
    for (const p of round.parts) {
      words.push({ key: `body.part.${p}`, lang }, { pause: 150 }, { key: `body.part.${p}`, lang: otherLang(lang) }, { pause: 250 });
    }
    return words;
  }

  async function endRound(good) {
    listening = false;
    const res = await answer('body', true, cards, praise(), good);
    if (!alive) return;
    if (res.levelUp) sfx.happy();
    await wait(300);
    newRound();
  }

  /** A burst of stars over the head of a child. */
  function cheer(player) {
    const spot = el('div', { class: 'bp-cheer' });
    spot.style.transform = `translate(${player.top.x}px, ${player.top.y}px)`;
    stage.layer.append(spot);
    burst(spot);
    setTimeout(() => spot.remove(), 900);
  }

  stage.onFrame((f) => {
    frame = f;
    if (!listening || mode !== 'camera' || f.paused) return;
    const now = performance.now();
    const count = round.parts.length;
    for (const p of f.players) {
      if (!p.present || lastPose.get(p.id) === p.pose) continue;
      lastPose.set(p.id, p.pose);
      const before = progress.get(p.id) || startProgress();
      const part = round.parts[Math.min(before.index, count - 1)];
      const r = stepProgress(before, doesPart(p.pose, part), count);
      progress.set(p.id, r.progress);
      if (r.done) {
        sfx.pop();
        cheer(p);
        const card = cards.children[before.index];
        card?.classList.add('is-done');
        if (finished(r.progress, count)) {
          firstDone ||= now;
          sfx.happy();
        }
      }
    }
    const present = f.players.filter((p) => p.present).map((p) => p.id);
    if (roundDone(progress, present, count)) {
      endRound(!helped);
      return;
    }
    if (firstDone && now - firstDone > OTHERS_MS) {
      endRound(false);
      return;
    }
    const nobody = ![...progress.values()].some((p) => p.index > 0);
    const helpAfter = round.picture === 'late' ? LATE_HELP_MS : HELP_MS;
    if (nobody && !helped && now - startedAt > helpAfter) showHelp();
    else if (nobody && helped && now - saidAt > REPEAT_MS) {
      saidAt = now;
      speakAll(instruction());
    }
  });

  // With no camera: tap the parts on the picture, in order.
  async function tapPart(part, node) {
    if (!listening) {
      // Sỏi speaks: the child on the picture feels the touch, but it is no answer.
      sfx.tap();
      big.firstElementChild?.child.play(part);
      return;
    }
    const want = round.parts[touchIndex];
    if (part !== want) {
      touchWrongs++;
      listening = false;
      await answer('body', false, node);
      if (!alive) return;
      // After a wrong tap, the small picture shows the part.
      cards.classList.remove('is-hidden');
      listening = true;
      return;
    }
    sfx.pop();
    burst(node);
    // The child on the picture touches the part too.
    big.firstElementChild?.child.play(part);
    cards.children[touchIndex]?.classList.add('is-done');
    touchIndex++;
    if (touchIndex >= round.parts.length) {
      endRound(touchWrongs === 0);
      return;
    }
  }

  stage.ready.then((m) => {
    if (!alive) return;
    mode = m;
    newRound();
  });

  return () => {
    alive = false;
    listening = false;
    stage.stop();
  };
}
