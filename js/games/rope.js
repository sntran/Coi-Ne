// Move game: Nhảy dây (Jump the rope). Sỏi and a coconut tree hold a long rope. The rope turns,
// and when it comes down to the ground, the children jump over it. At level 1 the rope stays on
// the ground, and each jump is good. At level 4 the rope also comes high, at the head: then the
// children sit down, and the rope goes over them. With no camera, the child taps the jump button
// (and the sit button). The rules are in js/logic/rope.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments } from '../core/sound.js';
import { el, svgEl, answer, burst, wait, iconButton } from '../core/ui.js';
import { mascot } from '../core/mascot.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { childFigure, FIGURE_BOX } from '../core/figure.js';
import { PLAYER_COLORS, bounceStep } from '../logic/body.js';
import { makeRound, ropeKind, cleared, nextTurnMs, maxTurns, ropeAt } from '../logic/rope.js';

// After this many turns in a row in which nobody gets over the rope, Sỏi gives a tip.
const TIP_TURNS = 2;
const TIP_GAP_MS = 9000;
// When one child has all the jumps, the others have this time. Then the round ends.
const OTHERS_MS = 10000;
// At level 1, when nobody jumps for this time, Sỏi says the instruction again.
const WAIT_TALK_MS = 9000;
// With touch, a jump is in the air for this time, and the child sits for this time.
const TOUCH_AIR_MS = 500;
const TOUCH_DOWN_MS = 900;
// At level 1 the rope turns one time quickly over a child that jumps.
const FLIP_MS = 550;

const RING = '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" class="mv-ring-back"/><circle cx="32" cy="32" r="27" class="mv-ring" pathLength="100"/><text x="32" y="41" class="mv-count"></text></svg>';
const UP_ICON = '<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><path d="M32 10 L54 34 H40 V54 H24 V34 H10 Z" fill="#ffd166" stroke="#4f3540" stroke-width="4" stroke-linejoin="round"/></svg>';
const DOWN_ICON = '<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><path d="M32 54 L54 30 H40 V10 H24 V30 H10 Z" fill="#b9a5f0" stroke="#4f3540" stroke-width="4" stroke-linejoin="round"/></svg>';

// A narrow coconut tree at the right side. The rope is on the trunk.
const TREE = `<svg viewBox="0 0 80 320" aria-hidden="true">
  <path d="M44 318 Q36 200 50 72" stroke="#4f3540" stroke-width="21" fill="none" stroke-linecap="round"/>
  <path d="M44 318 Q36 200 50 72" stroke="#c98a55" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M39 310 Q32 200 46 82" stroke="#e3ad78" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  <g stroke="#a0683a" stroke-width="3" stroke-linecap="round"><path d="M38 290 q6 5 12 0 M36 250 q6 5 12 0 M37 210 q6 5 12 0 M39 170 q6 5 12 0 M42 130 q6 5 11 0 M46 98 q5 4 9 0"/></g>
  <g fill="#4fae5c"><path d="M50 72 Q20 44 -4 80 Q24 64 50 78 Z"/><path d="M50 72 Q82 44 88 88 Q70 66 50 78 Z"/></g>
  <g fill="#6fc76c"><path d="M50 72 Q28 24 0 34 Q30 42 48 76 Z"/><path d="M50 72 Q68 20 88 30 Q66 44 52 76 Z"/></g>
  <path d="M50 74 Q40 30 46 4 Q66 34 54 74 Z" fill="#95df85"/>
  <g fill="#b97a48" stroke="#4f3540" stroke-width="2"><circle cx="43" cy="82" r="7.5"/><circle cx="58" cy="84" r="7.5"/></g><circle cx="40.5" cy="79.5" r="2" fill="#fff" opacity="0.7"/><circle cx="55.5" cy="81.5" r="2" fill="#fff" opacity="0.7"/>
</svg>`;

let saidIntro = false;

export function mount(screen) {
  const stage = bodyStage(screen);
  const scene = el('div', { class: 'rp-scene' });
  const ground = el('div', { class: 'rp-ground' });
  const svg = svgEl('svg', { class: 'rp-rope', 'aria-hidden': 'true' });
  const shadow = svgEl('ellipse', { class: 'rp-shadow', rx: 0, ry: 0 });
  const line = svgEl('path', { class: 'rp-line' });
  svg.append(shadow, line);
  const soi = mascot('happy', 'rp-soi');
  const tree = el('div', { class: 'rp-tree', html: TREE });
  const kid = el('div', { class: 'rp-kid', html: `<svg viewBox="${FIGURE_BOX}" class="bp-figure" aria-hidden="true">${childFigure('down')}</svg>` });
  const buttons = el('div', { class: 'rp-buttons' });
  const marks = el('div', { class: 'mv-marks', attrs: { 'aria-hidden': 'true' } });
  const center = el('div', { class: 'fz-center' });
  scene.append(ground, tree, kid, svg, soi, buttons, center);
  stage.layer.append(scene, marks);

  let alive = true;
  let mode = 'setup';
  let round = null;
  let listening = false;
  let phase = 0.5;
  let turnMs = 0;
  let kind = 'low';
  let past = [];
  let judge = null;
  let turns = 0;
  let missRow = 0;
  let tipAt = 0;
  let talkAt = 0;
  let firstDone = 0;
  let helped = false;
  let flipLeft = 0;
  let frame = null;
  const kids = new Map();

  function instruction() {
    const touch = mode === 'touch';
    if (!round.turnMs) return [touch ? 'rope.waitTouch' : 'rope.wait'];
    if (round.kinds !== 'low') return [touch ? 'rope.highTouch' : 'rope.high'];
    return [touch ? 'rope.goTouch' : 'rope.go'];
  }

  /** The ring over a child: it fills with the good jumps. */
  function kidOf(id) {
    let k = kids.get(id);
    if (!k) {
      const node = el('div', { class: 'mv-mark rp-mark', html: RING });
      node.style.setProperty('--color', PLAYER_COLORS[id] || PLAYER_COLORS[0]);
      marks.append(node);
      k = { id, node, state: null, pose: null, at: 0, lastUp: -Infinity, lastDown: -Infinity, good: 0, done: false };
      kids.set(id, k);
    }
    return k;
  }

  function resetKids() {
    for (const k of kids.values()) {
      k.good = 0;
      k.done = false;
      k.lastUp = -Infinity;
      k.lastDown = -Infinity;
      k.node.classList.remove('is-done');
      k.node.style.setProperty('--p', '0');
      k.node.querySelector('.mv-count').textContent = '';
    }
  }

  /** The ids of the children that play now. */
  function playing() {
    if (mode === 'touch') return [0];
    return (frame?.players || []).filter((p) => p.present).map((p) => p.id);
  }

  /** A burst of stars over a child. */
  function cheer(k) {
    const spot = el('div', { class: 'bp-cheer' });
    const box = k.node.getBoundingClientRect();
    const base = scene.getBoundingClientRect();
    spot.style.transform = `translate(${box.left - base.left + box.width / 2}px, ${box.top - base.top + box.height}px)`;
    scene.append(spot);
    burst(spot);
    setTimeout(() => spot.remove(), 900);
  }

  /** A good jump (or a good sit) of a child. */
  function good(k) {
    if (k.done) return;
    k.good++;
    k.node.style.setProperty('--p', String(Math.round((k.good / round.jumps) * 100)));
    k.node.querySelector('.mv-count').textContent = String(k.good);
    if (round.count) {
      // One child: Sỏi counts. More children: a note that goes up with each jump.
      if (playing().length <= 1) speak(`num.${k.good}`);
      else instruments.piano(440 * 2 ** ((k.good * 2 - 7) / 12));
    } else sfx.pop();
    cheer(k);
    if (k.good >= round.jumps) {
      k.done = true;
      k.node.classList.add('is-done');
      firstDone ||= performance.now();
    }
  }

  /** The rope comes to the ground (or to the head): who got over it? */
  function decide(j) {
    turns++;
    let any = false;
    for (const id of playing()) {
      const k = kidOf(id);
      if (k.done) {
        any = true;
        continue;
      }
      if (cleared(j.kind, j.lowAt, k.lastUp, k.lastDown, round.window)) {
        any = true;
        good(k);
      } else {
        k.node.classList.remove('is-miss');
        void k.node.offsetWidth;
        k.node.classList.add('is-miss');
      }
    }
    turnMs = nextTurnMs(turnMs, round.turnMs, any);
    missRow = any ? 0 : missRow + 1;
    past.push(j.kind);
    kind = ropeKind(round.kinds, past, Math.random);
    const now = performance.now();
    if (missRow >= TIP_TURNS && now - tipAt > TIP_GAP_MS) {
      tipAt = now;
      helped = true;
      speak(j.kind === 'high' ? 'rope.tipHigh' : mode === 'touch' ? 'rope.tipTouch' : 'rope.tip');
    } else if (round.kinds !== 'low') speak(kind === 'low' ? 'rope.jump' : 'rope.duck');
  }

  function checkEnd(now) {
    const ids = playing();
    if (ids.length && ids.every((id) => kidOf(id).done)) endRound(!helped);
    else if (firstDone && now - firstDone > OTHERS_MS) endRound(false);
    else if (round.turnMs && turns >= maxTurns(round)) endRound(false);
  }

  async function newRound() {
    if (!alive) return;
    round = makeRound(gameLevel('rope'), gameStep('rope'));
    turnMs = round.turnMs;
    // A turning rope starts at the top, so the first jump comes after half a turn.
    phase = round.turnMs ? 0 : 0.5;
    past = [];
    kind = ropeKind(round.kinds, past, Math.random);
    judge = null;
    turns = 0;
    missRow = 0;
    firstDone = 0;
    helped = false;
    listening = false;
    resetKids();
    buttons.replaceChildren(...touchButtons());
    screen.setInstruction(instruction());
    const items = [];
    if (!saidIntro) {
      saidIntro = true;
      items.push('rope.intro', { pause: 300 });
    }
    items.push(...instruction());
    if (round.kinds !== 'low') items.push({ pause: 300 }, kind === 'low' ? 'rope.jump' : 'rope.duck');
    await speakAll(items);
    if (!alive) return;
    talkAt = performance.now();
    listening = true;
  }

  async function endRound(isGood) {
    if (!listening) return;
    listening = false;
    judge = null;
    const res = await answer('rope', true, center, ['rope.good'], isGood);
    if (!alive) return;
    if (res.levelUp) sfx.happy();
    await wait(300);
    newRound();
  }

  // With touch: the child on the screen jumps or sits.
  function showKid(move, ms) {
    kid.querySelector('svg').innerHTML = childFigure(move === 'jump' ? 'up' : move === 'duck' ? 'knees' : 'down');
    kid.classList.remove('is-jump', 'is-duck');
    void kid.offsetWidth;
    kid.classList.add(move === 'jump' ? 'is-jump' : 'is-duck');
    clearTimeout(showKid.timer);
    showKid.timer = setTimeout(() => {
      kid.classList.remove('is-jump', 'is-duck');
      kid.querySelector('svg').innerHTML = childFigure('down');
    }, ms);
  }

  function touchJump() {
    if (!listening) return;
    const k = kidOf(0);
    k.lastUp = performance.now() + TOUCH_AIR_MS;
    showKid('jump', TOUCH_AIR_MS);
    sfx.up();
    if (!round.turnMs) {
      flipLeft = FLIP_MS;
      good(k);
    }
  }

  function touchDuck() {
    if (!listening) return;
    kidOf(0).lastDown = performance.now() + TOUCH_DOWN_MS;
    showKid('duck', TOUCH_DOWN_MS);
    sfx.down();
  }

  function touchButtons() {
    if (mode !== 'touch' || !round) return [];
    const list = [];
    if (round.kinds !== 'low') {
      const duck = iconButton(DOWN_ICON, 'rope.duckButton', touchDuck, 'rp-btn rp-duck');
      duck.append(el('span', { text: t('rope.duckButton') }));
      list.push(duck);
    }
    const jump = iconButton(UP_ICON, 'rope.jumpButton', touchJump, 'rp-btn rp-jump');
    jump.append(el('span', { text: t('rope.jumpButton') }));
    list.push(jump);
    return list;
  }

  /** The ends of the rope: the hand of Sỏi, and the trunk of the tree. */
  function ends() {
    return {
      a: { x: soi.offsetLeft + soi.offsetWidth * 0.86, y: soi.offsetTop + soi.offsetHeight * 0.5 },
      b: { x: tree.offsetLeft + tree.offsetWidth * 0.52, y: tree.offsetTop + tree.offsetHeight * 0.52 },
    };
  }

  /** The height of the heads of the children, for a high rope. */
  function headY(f) {
    if (mode === 'touch') return kid.offsetTop + kid.offsetHeight * 0.3;
    const necks = f.players.filter((p) => p.present).map((p) => p.neck.y);
    return necks.length ? necks.reduce((a, b) => a + b, 0) / necks.length : f.H * 0.4;
  }

  function draw(f, now) {
    const { a, b } = ends();
    const { height, front } = ropeAt(phase);
    const top = Math.max(10, f.H * 0.05);
    const floor = f.H * 0.95;
    const low = kind === 'high' ? headY(f) : floor;
    const mid = (a.y + b.y) / 2;
    const y = height >= 0 ? mid + (top - mid) * height : mid + (low - mid) * -height;
    const cx = (a.x + b.x) / 2;
    svg.setAttribute('viewBox', `0 0 ${f.W} ${f.H}`);
    line.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx.toFixed(1)} ${(2 * y - mid).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
    // Behind the children, the rope is thin and pale, and it goes behind the child on the screen.
    svg.classList.toggle('is-back', !front);
    line.classList.toggle('is-high', kind === 'high');
    // The shadow on the ground grows when a low rope comes near.
    const near = kind === 'low' && front ? Math.max(0, -height) : 0;
    shadow.setAttribute('cx', cx.toFixed(1));
    shadow.setAttribute('cy', floor.toFixed(1));
    shadow.setAttribute('rx', ((b.x - a.x) * 0.32 * near).toFixed(1));
    shadow.setAttribute('ry', (10 * near).toFixed(1));
    // For the test: the time when the rope comes down next.
    if (round?.turnMs) svg.dataset.next = String(Math.round(now + (((0.5 - phase) % 1 + 1) % 1) * turnMs));
    svg.dataset.kind = kind;
    svg.dataset.on = listening && !f.paused ? '1' : '0';
    if (mode === 'touch') {
      const k = kidOf(0);
      k.node.classList.remove('is-hidden');
      k.node.style.transform = `translate(${kid.offsetLeft + kid.offsetWidth / 2 - 32}px, ${Math.max(0, kid.offsetTop - 70)}px)`;
    }
  }

  stage.onFrame((f) => {
    frame = f;
    const now = performance.now();
    if (!round || !alive) return;
    if (mode === 'camera') {
      const ids = new Set(f.players.map((p) => p.id));
      for (const [id, k] of kids) if (!ids.has(id)) k.node.classList.add('is-hidden');
      for (const p of f.players) {
        const k = kidOf(p.id);
        k.node.classList.toggle('is-hidden', !p.present);
        k.node.style.transform = `translate(${p.top.x - 32}px, ${Math.max(0, p.top.y - 64)}px)`;
        if (!p.present || k.pose === p.pose) continue;
        const seconds = k.pose ? Math.min(0.5, (now - k.at) / 1000) : 0;
        k.pose = p.pose;
        k.at = now;
        const r = bounceStep(k.state, p.pose, seconds);
        k.state = r.state;
        if (r.state.air) k.lastUp = now;
        if (r.state.low) k.lastDown = now;
        if (r.jump && listening && !f.paused && !round.turnMs) {
          flipLeft = FLIP_MS;
          good(k);
        }
      }
    }
    if (listening && !f.paused) {
      if (!round.turnMs) {
        flipLeft = Math.max(0, flipLeft - f.dt * 1000);
        phase = flipLeft > 0 ? (0.5 + (1 - flipLeft / FLIP_MS)) % 1 : 0.5;
        const anyGood = [...kids.values()].some((k) => k.good > 0);
        if (now - talkAt > WAIT_TALK_MS && !anyGood) {
          talkAt = now;
          helped = true;
          speakAll(instruction());
        }
      } else {
        const before = phase;
        phase = (phase + (f.dt * 1000) / turnMs) % 1;
        if (before < 0.5 && phase >= 0.5) {
          judge = { at: now + round.window[1], lowAt: now, kind };
          if (kind === 'low') sfx.flip();
        }
        if (judge && now >= judge.at) {
          const j = judge;
          judge = null;
          decide(j);
        }
      }
      checkEnd(now);
    }
    draw(f, now);
  });

  stage.ready.then((m) => {
    if (!alive) return;
    mode = m;
    scene.classList.toggle('is-touch', mode === 'touch');
    newRound();
  });

  return () => {
    alive = false;
    listening = false;
    clearTimeout(showKid.timer);
    stage.stop();
  };
}
