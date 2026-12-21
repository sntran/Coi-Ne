// Body game: Đầu, vai, đầu gối (Head, shoulders, knees). Sỏi says a part of the body, and each child
// in front of the camera touches it. A picture of a child shows the part. With no camera, the child
// taps the part on the picture. The rules are in js/logic/bodyparts.js and js/logic/body.js.

import { t, getLang, otherLang } from '../core/i18n.js';
import { speakAll } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, svgEl, onTap, answer, burst, wait } from '../core/ui.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { doesPart } from '../logic/body.js';
import { makeRound, startProgress, stepProgress, finished, roundDone } from '../logic/bodyparts.js';

const INK = '#3b2a2a';
const SKIN = '#f6c9a0';
// When nobody did the part after this time, the picture shows and Sỏi says the part again.
const HELP_MS = 7000;
const LATE_HELP_MS = 4000;
const REPEAT_MS = 11000;
// When one child finished, the others have this time. Then the round ends.
const OTHERS_MS = 10000;

// The places of the parts on the picture of the child (viewBox 0 0 120 206).
const SPOTS = {
  head: [[60, 16, 15]],
  ears: [[35, 38, 8], [85, 38, 8]],
  nose: [[60, 41, 7]],
  shoulders: [[38, 68, 10], [82, 68, 10]],
  tummy: [[60, 98, 14]],
  knees: [[48, 158, 10], [72, 158, 10]],
  toes: [[44, 193, 10], [76, 193, 10]],
  up: [[24, 12, 11], [96, 12, 11]],
};

/** The picture of a child. With arms up, the child has both hands over the head. */
function figure(armsUp = false) {
  const arms = armsUp
    ? `<path d="M40 70 Q30 44 24 14" /><path d="M80 70 Q90 44 96 14" />`
    : `<path d="M40 70 Q29 92 30 116" /><path d="M80 70 Q91 92 90 116" />`;
  const hands = armsUp ? '<circle cx="24" cy="12" r="6.5"/><circle cx="96" cy="12" r="6.5"/>' : '<circle cx="30" cy="118" r="6.5"/><circle cx="90" cy="118" r="6.5"/>';
  return `<g class="bp-child">
    <path d="M50 128 L48 186 M70 128 L72 186" stroke="${SKIN}" stroke-width="12" stroke-linecap="round" fill="none"/>
    <circle cx="48" cy="158" r="5.5" fill="#eab48a"/><circle cx="72" cy="158" r="5.5" fill="#eab48a"/>
    <ellipse cx="44" cy="192" rx="11" ry="6.5" fill="#e0463c" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="76" cy="192" rx="11" ry="6.5" fill="#e0463c" stroke="${INK}" stroke-width="2"/>
    <path d="M38 112 H82 L84 138 H65 L60 126 L55 138 H36 Z" fill="#3d6fd8" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <g stroke="${SKIN}" stroke-width="10" stroke-linecap="round" fill="none">${arms}</g>
    <g fill="${SKIN}" stroke="${INK}" stroke-width="1.5">${hands}</g>
    <path d="M37 64 Q60 55 83 64 L85 116 H35 Z" fill="#ffb238" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="60" cy="98" r="2.2" fill="${INK}" opacity="0.5"/>
    <rect x="54" y="52" width="12" height="10" fill="${SKIN}"/>
    <circle cx="35" cy="39" r="6.5" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>
    <circle cx="85" cy="39" r="6.5" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>
    <circle cx="60" cy="36" r="24" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>
    <path d="M36 33 Q36 10 60 10 Q84 10 84 33 Q76 20 60 21 Q46 20 36 33 Z" fill="${INK}"/>
    <circle cx="51" cy="35" r="2.6" fill="${INK}"/><circle cx="69" cy="35" r="2.6" fill="${INK}"/>
    <path d="M58 39 q2 4 4 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <path d="M52 47 q8 6 16 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="45" cy="44" r="3.5" fill="#f5a3b5" opacity="0.7"/><circle cx="75" cy="44" r="3.5" fill="#f5a3b5" opacity="0.7"/>
  </g>`;
}

/** A picture of a child with one part that shines. With hits, each part takes a tap. */
function partPicture(part, { hits = null, number = 0 } = {}) {
  const svg = svgEl('svg', { viewBox: '0 0 120 206', class: 'bp-figure', role: 'img', 'aria-label': t(`body.part.${part}`) });
  svg.innerHTML = figure(part === 'up');
  if (!hits) {
    for (const [x, y, r] of SPOTS[part]) svg.append(svgEl('circle', { cx: x, cy: y, r: r + 3, class: 'bp-spot' }));
  } else {
    // Each part has a place to tap that is bigger than its picture.
    for (const [p, spots] of Object.entries(SPOTS)) {
      if (p === 'up') continue;
      for (const [x, y, r] of spots) {
        const c = svgEl('circle', { cx: x, cy: y, r: r + 5, class: 'bp-hit', 'data-part': p, 'aria-label': t(`body.part.${p}`), role: 'button' });
        onTap(c, () => hits(p, c));
        svg.append(c);
      }
    }
  }
  const card = el('div', { class: 'bp-card', dataset: { part } }, [svg]);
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
    const p = round.parts;
    if (p.length === 1) return [{ key: `body.say.${p[0]}`, ...say }];
    const params = { a: partKey(p[0]), b: partKey(p[1]) };
    if (p.length === 3) params.c = partKey(p[2]);
    return [{ key: p.length === 3 ? 'body.say.three' : 'body.say.two', params, ...say }];
  }

  /** The cards of the parts at the top of the screen. In the touch mode, one big picture to tap. */
  function drawCards(showNow) {
    cards.replaceChildren(...round.parts.map((p, i) => partPicture(p, { number: round.parts.length > 1 ? i + 1 : 0 })));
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
    if (!listening) return;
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
    cards.children[touchIndex]?.classList.add('is-done');
    touchIndex++;
    if (touchIndex >= round.parts.length) {
      endRound(touchWrongs === 0);
      return;
    }
    big.replaceChildren(partPicture(round.parts[touchIndex], { hits: tapPart }));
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
