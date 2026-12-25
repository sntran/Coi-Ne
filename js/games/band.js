// Move game: Ban nhạc tí hon (The little band). The children pretend to play instruments, and the instruments sound. In
// front of the camera, each child gets an instrument on the body: a violin, a đàn cò, a t'rưng, a guitar, or drums. One
// hand moves the bow, and the other hand sets the note. A hand in the ring over the head brings the next instrument.
// With no camera, a paper child plays, and the finger on the screen moves its hands. Animals come to listen.
// At level 1 the children play as they like. At higher levels Sỏi asks for fast or slow, and for high or low music.
// The rules are in js/logic/band.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments } from '../core/sound.js';
import { el, answer, wait, onTap } from '../core/ui.js';
import { groundUnder } from '../core/scenery.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { openFiddle } from '../core/fiddle.js';
import { puppet, FIGURE_WIDE_BOX } from '../core/puppet.js';
import { PAPER } from '../core/paper.js';
import { DRUM, friendPicture, paperPicture } from '../core/paper-art.js';
import { BODY_ART, BOW_ART, NOTE_PAPER, fingerSpot, kindIcon } from '../core/band-art.js';
import { PLAYER_COLORS, holdStep } from '../logic/body.js';
import { drumSpots, hitStep } from '../logic/drum.js';
import { RIG } from '../logic/puppet.js';
import { midiToFreq } from '../logic/music.js';
import {
  BOWED, HIT, BAND_NOTES, BAND_CHORDS, TRUNG, SWAP, SWAP_S, TASK_ANIMALS, GROOVE, GROOVE_MS, makeRound, taskName, firstKind, nextKind,
  handMove, fast, bowHand, airBow, noteAt, noteHeight, zone, holdAt, bowLine, strumStep, forceOf, trungStep, bowMean, bowPlay, hitPlay, earn,
  shareOf, demoOf,
} from '../logic/band.js';

// When nobody plays for this time, Sỏi shows how.
const HELP_MS = 9000;
// After this many seconds of music that is not what Sỏi asked for, Sỏi says it again, but not more often than SAY_MS.
const WRONG_S = 2.4;
const SAY_MS = 7000;
// The soft beat goes on for this time after the last sound.
const GROOVE_REST_MS = 1600;
// The bow and the instrument follow the hands in this time, in seconds.
const FOLLOW_S = 0.06;
// How loud each child is when 1, 2, or 3 children play. So the sum of the sounds stays clean.
const LOUD = [1, 1, 0.62, 0.46];
// The most notes that fly on the screen.
const MAX_FLY = 14;

const EAR = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 27 C16 11 26 5 34 5 C46 5 53 14 52 25 C51 36 42 38 40 47 C38 57 24 62 18 51" fill="${PAPER.skin}" stroke="${PAPER.ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 27 C26 18 31 14 35 14 C41 14 44 19 43 25 C42 31 35 31 34 38" fill="none" stroke="${PAPER.brown}" stroke-width="4" stroke-linecap="round"/></svg>`;
const RING = '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" class="mv-ring-back"/><circle cx="32" cy="32" r="29" class="mv-ring" pathLength="100"/></svg>';
const NOTE = '<svg viewBox="0 0 24 28" aria-hidden="true"><g stroke="#fffaf0" stroke-width="3" paint-order="stroke" stroke-linejoin="round" fill="var(--color)"><path d="M10.4 20 V3 L21.5 0.5 V8 L13.6 9.8 V21 Z"/><ellipse cx="8.4" cy="21.5" rx="6" ry="4.6" transform="rotate(-18 8.4 21.5)"/></g></svg>';

// The figure of the paper child: the neck, and the width of the shoulders for the arms of the puppet.
const FIGURE = { neck: { x: 60, y: RIG.hipY - RIG.neck + 4 }, size: 33, x0: -26, wide: 172, tall: 206, foot: 176 };

// The instruments stay the same when the child opens the game again.
const chosen = new Map();
const saidHow = new Set();
let saidIntro = false;
let saidSwap = false;

export function mount(screen) {
  const stage = bodyStage(screen);
  const scene = el('div', { class: 'bn-scene' });
  const card = el('div', { class: 'bn-card' });
  const ring = el('div', { class: 'bn-card-ring', html: RING });
  const crowd = el('div', { class: 'bn-crowd', attrs: { 'aria-hidden': 'true' } });
  const actor = el('div', { class: 'bn-actor' });
  const kits = el('div', { class: 'bn-kits' });
  const marks = el('div', { class: 'mv-marks', attrs: { 'aria-hidden': 'true' } });
  const swapButton = el('button', { class: 'bn-swap-btn', attrs: { type: 'button', 'aria-label': t('band.swapButton') } });
  scene.append(crowd, actor, kits, el('div', { class: 'bn-top' }, [ring, card]), swapButton);
  stage.layer.append(scene, marks);

  let alive = true;
  let mode = 'setup';
  let frame = null;
  let round = null;
  let task = null;
  let taskNo = 0;
  // intro: Sỏi speaks. play: the music counts. demo: Sỏi plays, and the instruments of the children wait. end: the end.
  let phase = 'intro';
  let got = 0;
  let wrong = 0;
  let helped = false;
  let came = 0;
  let lastSound = 0;
  let saidAt = 0;
  let token = 0;
  let flying = 0;
  let loud = 1;
  let groove = null;
  let dropGround = () => {};
  const kids = new Map();

  // The children and their instruments -------------------------------------------------------------

  /** The state of a child, or of the paper child (touch, id 0). */
  function kidOf(id) {
    let k = kids.get(id);
    if (k) return k;
    const kit = el('div', { class: 'bn-kit' });
    const swap = el('div', { class: `mv-mark bn-swap${mode === 'touch' ? ' is-hidden' : ''}`, html: RING });
    const icon = el('div', { class: 'bn-swap-icon' });
    swap.append(icon);
    swap.style.setProperty('--color', PLAYER_COLORS[id] || PLAYER_COLORS[0]);
    kits.append(kit);
    marks.append(swap);
    k = { id, kit, swap, icon, held: 0, wait: false, left: null, right: null, hand: null, unit: 0 };
    kids.set(id, k);
    take(k, chosen.get(id) || firstKind(id));
    return k;
  }

  /** Give a child an instrument. */
  function take(k, kind) {
    k.fiddle?.close();
    chosen.set(k.id, kind);
    Object.assign(k, {
      kind, fiddle: BOWED.includes(kind) ? openFiddle(kind) : null, note: 2, bow: 0, arm: null, mean: 0, angle: null, turn: null, strum: null,
      inside: { left: null, right: null }, over: { left: null, right: null }, hitAt: -Infinity, wayAt: 0, parts: {},
    });
    k.fiddle?.loud(loud);
    k.kit.className = `bn-kit is-${kind}`;
    k.kit.dataset.kind = kind;
    k.kit.replaceChildren();
    const part = (name, html, more = '') => {
      const node = el('div', { class: `bn-part bn-${name} ${more}`, html });
      k.kit.append(node);
      k.parts[name] = node;
      return node;
    };
    if (kind === 'drums') {
      for (const side of ['left', 'right']) part(side, DRUM, 'bn-drum').setAttribute('data-pad', '');
    } else {
      const body = part('body', BODY_ART[kind]);
      if (BOWED.includes(kind)) part('bow', BOW_ART[kind]);
      if (mode === 'touch' && !HIT.includes(kind)) body.setAttribute('data-pad', '');
      k.finger = body.querySelector('.bn-finger');
      k.tubes = [...body.querySelectorAll('.bn-tube')];
    }
    k.unit = 0;
    const next = kindIcon(nextKind(kind));
    k.icon.innerHTML = next;
    if (mode === 'touch') swapButton.innerHTML = next;
    setNote(k, k.note);
  }

  const howKey = (kind) => `band.${mode === 'touch' ? 'touch' : 'how'}.${kind}`;

  /** The child takes the next instrument, and Sỏi says its name and how to play it. */
  async function swapKind(k) {
    take(k, nextKind(k.kind));
    sfx.pop();
    lastSound = performance.now();
    if (phase === 'demo') return;
    const items = [`band.kind.${k.kind}`, { pause: 200 }];
    if (!saidHow.has(howKey(k.kind))) items.push(howKey(k.kind));
    saidHow.add(howKey(k.kind));
    saidAt = lastSound;
    await speakAll(items);
  }

  function setNote(k, note) {
    k.note = note;
    k.fiddle?.finger(BAND_NOTES[note]);
    if (!k.finger) return;
    const at = fingerSpot(k.kind, note);
    k.finger.style.transform = `translate(${at.x}px, ${at.y}px)`;
    k.finger.setAttribute('fill', PAPER[NOTE_PAPER[note]]);
  }

  // The music ---------------------------------------------------------------------------------------

  /** True when the instruments of the children sound. Sỏi plays alone. */
  const open = () => alive && phase !== 'demo' && !frame?.paused;
  const playing = () => (mode === 'touch' ? [kidOf(0)] : (frame?.players || []).filter((p) => p.present).map((p) => kidOf(p.id)));

  /** A small note flies up from a place on the stage. */
  function fly(x, y, note) {
    if (flying >= MAX_FLY) return;
    flying++;
    const n = el('span', { class: 'bn-note', html: NOTE });
    n.style.left = `${x}px`;
    n.style.top = `${y}px`;
    n.style.setProperty('--color', PAPER[NOTE_PAPER[note]]);
    n.style.setProperty('--way', `${Math.round((Math.random() - 0.5) * 90)}px`);
    marks.append(n);
    setTimeout(() => { n.remove(); flying--; }, 1300);
  }

  function shake(node) {
    if (!node) return;
    node.classList.remove('is-hit');
    void node.offsetWidth;
    node.classList.add('is-hit');
  }

  /** One hit or one strum of a child. */
  function hit(k, note, { force = 0.7, down = true, x = 0, y = 0 }) {
    if (!open()) return;
    const now = performance.now();
    if (k.kind === 'guitar') instruments.guitar((down ? BAND_CHORDS[note] : [...BAND_CHORDS[note]].reverse()).map(midiToFreq), 0.034 - force * 0.022, force * loud);
    else if (k.kind === 'trung') instruments.trung(midiToFreq(BAND_NOTES[note]), (0.6 + force * 0.8) * loud);
    else instruments.kit(note ? 'tomHigh' : 'tomLow', force * loud);
    shake(k.kind === 'trung' ? k.tubes[note] : k.kind === 'drums' ? k.parts[note ? 'right' : 'left'] : k.parts.body);
    fly(x, y, note);
    const gap = (now - k.hitAt) / 1000;
    k.hitAt = now;
    music(hitPlay(gap, note));
  }

  /** The children make music: the animals dance, and the music that Sỏi asked for counts. */
  function music(play) {
    lastSound = performance.now();
    if (round && task && !task.pace && !task.pitch) startGroove();
    if (phase !== 'play') return;
    const r = earn(task, play);
    got += r.good * shareOf(playing().length);
    wrong = Math.max(0, wrong + r.wrong - r.good * 2);
    ring.style.setProperty('--p', String(Math.min(100, Math.round((got / task.need) * 100))));
    if (round.tasks.length === 1) {
      const n = Math.min(round.friends.length, Math.floor((got / task.need) * round.friends.length + 0.01));
      while (came < n) friendComes();
    }
    if (got >= task.need) endTask();
  }

  function startGroove() {
    if (groove) return;
    let step = 0;
    const play = () => {
      if (performance.now() - lastSound > GROOVE_REST_MS || !open()) { stopGroove(); return; }
      const [pads, low] = GROOVE[step % GROOVE.length];
      for (const pad of pads) instruments.kit(pad, pad === 'hihat' ? 0.16 : 0.3);
      if (low !== null) instruments.guitar([midiToFreq(low)], 0, 0.55);
      step++;
    };
    groove = setInterval(play, GROOVE_MS);
    play();
  }
  function stopGroove() {
    clearInterval(groove);
    groove = null;
  }

  // The animals ---------------------------------------------------------------------------------------

  /** The places of the animals: from the sides to the middle, so that they do not cover the child. */
  const SPOTS = [0.1, 0.9, 0.27, 0.73, 0.5];
  function friendComes() {
    const id = round.friends[came];
    const node = el('div', { class: 'bn-friend' });
    node.style.setProperty('--x', String(SPOTS[came % SPOTS.length]));
    node.style.setProperty('--late', `${-(came % 3) * 0.17}s`);
    node.append(friendPicture(id));
    crowd.append(node);
    came++;
    sfx.pop();
  }

  function showCard() {
    ring.style.setProperty('--p', '0');
    card.replaceChildren();
    card.classList.toggle('is-two', Boolean(task.pace && task.pitch));
    const name = taskName(task);
    scene.classList.toggle('is-free', name === 'free');
    if (name === 'free') return;
    if (task.listen) card.innerHTML = EAR;
    else for (const key of [task.pace, task.pitch].filter(Boolean)) card.append(paperPicture(TASK_ANIMALS[key]));
  }

  // The round -----------------------------------------------------------------------------------------

  /** Sỏi plays the task on the t'rưng. */
  async function demo(first = []) {
    const my = ++token;
    const gone = () => !alive || my !== token;
    phase = 'demo';
    for (const k of kids.values()) k.fiddle?.bow(0);
    await speakAll([...first, 'band.listen']);
    for (const [note, seconds] of demoOf(task)) {
      if (gone()) return;
      instruments.trung(midiToFreq(BAND_NOTES[note]), 1.2);
      const r = card.getBoundingClientRect();
      const base = scene.getBoundingClientRect();
      fly(r.left - base.left + r.width / 2, r.bottom - base.top, note);
      await wait(seconds * 1000);
    }
    await wait(300);
    if (gone()) return;
    phase = 'play';
    lastSound = performance.now();
    saidAt = lastSound;
    await speakAll(['band.same']);
  }

  const taskText = () => (task.listen ? 'band.same' : `band.${taskName(task)}`);

  async function startTask(first = []) {
    const my = ++token;
    task = round.tasks[taskNo];
    got = 0;
    wrong = 0;
    showCard();
    screen.setInstruction([taskText()]);
    if (task.listen) {
      await demo(first);
      return;
    }
    // At level 1, the children do not wait for the end of the words.
    phase = taskName(task) === 'free' ? 'play' : 'intro';
    await speakAll([...first, taskText()]);
    if (!alive || my !== token) return;
    phase = 'play';
    lastSound = performance.now();
    saidAt = lastSound;
  }

  async function endTask() {
    phase = 'end';
    const my = ++token;
    ring.style.setProperty('--p', '100');
    if (round.tasks.length > 1) {
      friendComes();
      sfx.happy();
      card.classList.add('is-good');
      if (task.listen) for (const [i, key] of [task.pace, task.pitch].entries()) { if (!i) card.replaceChildren(); card.append(paperPicture(TASK_ANIMALS[key])); }
      await wait(1100);
      card.classList.remove('is-good');
      if (!alive || my !== token) return;
      taskNo++;
      if (taskNo < round.tasks.length) {
        startTask();
        return;
      }
    }
    scene.classList.add('is-party');
    const level = round.tasks.length === 1;
    const res = await answer('band', true, crowd.lastElementChild || card, ['band.good'], level || !helped);
    if (!alive) return;
    if (res.levelUp) sfx.happy();
    await wait(300);
    newRound();
  }

  function newRound() {
    if (!alive) return;
    round = makeRound(gameLevel('band'), gameStep('band'), Math.random);
    taskNo = 0;
    came = 0;
    helped = false;
    crowd.replaceChildren();
    scene.classList.remove('is-party');
    const first = [];
    if (!saidIntro) {
      saidIntro = true;
      first.push('band.intro', { pause: 300 });
    }
    const [k] = playing();
    if (k && !saidHow.has(howKey(k.kind))) {
      saidHow.add(howKey(k.kind));
      first.push(`band.kind.${k.kind}`, { pause: 150 }, howKey(k.kind), { pause: 300 });
    }
    if (!saidSwap) {
      saidSwap = true;
      first.push(mode === 'touch' ? 'band.swapTouch' : 'band.swap', { pause: 300 });
    }
    startTask(first);
  }

  // The instruments follow the hands -----------------------------------------------------------------

  const setPart = (node, x, y, turn = '') => { node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)${turn}`; };

  /** The size of the pictures changes in steps, because a new size is slow to draw. */
  function setUnit(k, size, wide = 1) {
    if (Math.abs(size / k.unit - 1) < 0.05 && k.wide === wide) return;
    k.unit = size;
    k.wide = wide;
    for (const node of Object.values(k.parts)) if (k.kind !== 'drums') node.style.width = `${size}px`;
  }

  /** The angle that goes softly to the next one, on the short way. */
  function turnTo(last, next, dt) {
    if (last === null) return next;
    const d = ((next - last + 540) % 360) - 180;
    return last + d * (1 - Math.exp(-dt / FOLLOW_S));
  }

  /**
   * Draw a violin, a đàn cò, or a guitar on a child.
   * @param {{neck, size, note: {x, y}, bow: {x, y}, side: string}} at the places on the stage: the hand that sets the note, and the hand with the bow
   */
  function draw(k, at, dt, H) {
    const hold = holdAt(k.kind, at.neck, at.size, at.side, at.note, H);
    setUnit(k, at.size);
    k.turn = turnTo(k.turn, hold.angle, dt);
    setPart(k.parts.body, hold.x, hold.y, ` rotate(${k.turn.toFixed(1)}deg)${hold.flip ? (k.kind === 'co' ? ' scaleX(-1)' : ' scaleY(-1)') : ''}`);
    if (k.parts.bow) {
      const line = bowLine(at.bow, hold.play, at.size, k.angle);
      k.angle = turnTo(k.angle, line.angle, dt);
      const left = Math.abs((((k.angle % 360) + 540) % 360) - 180) > 90;
      setPart(k.parts.bow, line.x, line.y, ` rotate(${k.angle.toFixed(1)}deg)${left ? ' scaleY(-1)' : ''}`);
    }
    k.play = hold.play;
  }

  /** The bow of a child sounds as fast as the hand moves. */
  function bowSound(k, move, dt) {
    k.arm = airBow(k.arm, move, dt, mode === 'touch' ? 'touch' : 'air');
    const speed = open() ? k.arm?.speed || 0 : 0;
    if (speed !== k.bow || speed) k.fiddle.bow(speed);
    k.kit.classList.toggle('is-ringing', Boolean(speed));
    if (speed) {
      k.mean = bowMean(k.mean, speed, dt);
      const now = performance.now();
      if (Math.sign(speed) !== Math.sign(k.bow) && now - k.wayAt > 260) {
        k.wayAt = now;
        fly(k.play.x, k.play.y, k.note);
      }
      music(bowPlay(k.mean, k.note, dt));
    } else if (performance.now() - k.wayAt > 900) k.mean = 0;
    k.bow = speed;
  }

  /** One look at a child in front of the camera. */
  function playAir(k, p, f) {
    const { neck, size } = p;
    const at = {};
    for (const h of p.hands) {
      at[h.side] = h;
      const place = h.seen && p.present ? { x: (h.x - neck.x) / size, y: (h.y - neck.y) / size } : null;
      k[h.side] = handMove(k[h.side], place, f.dt);
    }
    if (HIT.includes(k.kind)) {
      if (k.kind === 'drums') {
        const { gong, ...spots } = drumSpots(neck, size, { W: f.W, H: f.H });
        for (const side of ['left', 'right']) {
          const s = spots[side];
          k.parts[side].style.width = `${(s.r * 2).toFixed(0)}px`;
          setPart(k.parts[side], s.x - s.r, s.y - s.r);
        }
        if (!p.present) return;
        const r = hitStep(k.inside, p.hands, spots);
        k.inside = r.inside;
        for (const pad of r.hits) {
          const by = Math.max(fast(k.left), fast(k.right));
          hit(k, pad === 'right' ? 5 : 0, { force: forceOf(by), x: spots[pad].x, y: spots[pad].y - spots[pad].r });
        }
        return;
      }
      setUnit(k, size);
      setPart(k.parts.body, neck.x, neck.y);
      for (const side of ['left', 'right']) {
        const h = at[side];
        const r = trungStep(k.over[side], h?.seen && p.present ? { x: (h.x - neck.x) / size, y: (h.y - neck.y) / size } : null);
        k.over[side] = r.state;
        // A fast hand hits the first tubes a moment before the last one: it sounds like a slide.
        r.tubes.forEach((i) => hit(k, i, { force: forceOf(fast(k[side])), x: h.x, y: neck.y + TRUNG.top * size }));
      }
      return;
    }
    k.hand = bowHand(k.hand, fast(k.left), fast(k.right), f.dt);
    const { side } = k.hand;
    const other = side === 'right' ? 'left' : 'right';
    if (k.side !== side) { k.side = side; k.angle = null; k.turn = null; }
    if (at[other]?.seen) {
      const note = noteAt(k.kind, (at[other].y - neck.y) / size, k.note);
      if (note !== k.note) setNote(k, note);
    }
    draw(k, { neck, size, side, note: at[other], bow: at[side] }, f.dt, f.H);
    if (k.fiddle) bowSound(k, p.present ? k[side] : null, f.dt);
    else {
      const r = strumStep(k.strum, p.present ? k[side] : null, f.dt);
      k.strum = r.state;
      if (r.strum) hit(k, k.note, { ...r.strum, x: k.play.x, y: k.play.y });
    }
  }

  /** The ring over the head: a hand that stays in it brings the next instrument. */
  function swapRing(k, p, f) {
    const r = SWAP.r * p.size;
    const x = Math.min(f.W - r, Math.max(f.safe.x0 + r, p.neck.x + SWAP.x * p.size));
    const y = Math.max(f.safe.y0 + r + 4, p.neck.y + SWAP.y * p.size);
    k.swap.style.width = k.swap.style.height = `${(r * 2).toFixed(0)}px`;
    setPart(k.swap, x - r, y - r);
    const inside = p.present && p.hands.some((h) => h.seen && Math.hypot(h.x - x, h.y - y) < r * 1.1);
    // After a change, the hand must go out of the ring one time.
    if (!inside) k.wait = false;
    const step = holdStep(k.held, inside && !k.wait && phase !== 'demo', f.dt, SWAP_S);
    k.held = step.done ? 0 : step.held;
    k.swap.style.setProperty('--p', String(Math.round((k.held / SWAP_S) * 100)));
    if (!step.done) return;
    k.wait = true;
    swapKind(k);
  }

  // The paper child (touch) ----------------------------------------------------------------------------

  let doll = null;
  let box = null;
  let finger = null;
  const down = new Map();

  /** The place of the paper child on the stage. All of it is over the animals. */
  function layout(f) {
    const { W, H } = f;
    if (box && box.W === W && box.H === H) return;
    const wide = W > H * 1.1;
    const high = H * (wide ? 0.95 : 0.84);
    const q = Math.min(high / FIGURE.foot, W / (TRUNG.wide * FIGURE.size * 1.04));
    const x = W / 2 - FIGURE.neck.x * q;
    const y = Math.max(H * 0.02, (high - FIGURE.foot * q) * (wide ? 0.5 : 0.75));
    box = {
      W, H, q, x, y, size: FIGURE.size * q, neck: { x: W / 2, y: y + FIGURE.neck.y * q },
      // The tubes are wider than the child, so that a small finger finds them.
      stretch: Math.min(1.7, (Math.min(W * 0.94, 560)) / (TRUNG.wide * FIGURE.size * q)),
    };
    doll.node.style.width = `${FIGURE.wide * q}px`;
    setPart(doll.node, x + FIGURE.x0 * q, y);
    scene.style.setProperty('--foot', `${(y + 197 * q).toFixed(0)}px`);
  }

  const inFigure = ({ x, y }) => [(x - box.x) / box.q, (y - box.y) / box.q];
  const onStage = ({ x, y }) => ({ x: box.x + x * box.q, y: box.y + y * box.q });

  /** The places where the paper child hits the drums or the t'rưng. */
  function drumsOf(f) {
    const { gong, ...spots } = drumSpots(box.neck, box.size, { W: f.W, H: f.H });
    return spots;
  }

  /** A finger comes down on the drums or on the t'rưng, or slides over the t'rưng. */
  function touchHit(k, p, first) {
    if (k.kind === 'drums') {
      if (!first) return;
      const spots = drumsOf(frame);
      const side = Object.keys(spots).find((s) => Math.hypot(p.x - spots[s].x, p.y - spots[s].y) < spots[s].r * 1.25);
      if (!side) return;
      k.reach = { ...k.reach, [side]: { x: spots[side].x, y: spots[side].y - spots[side].r * 0.3 } };
      k.reachAt = performance.now();
      hit(k, side === 'right' ? 5 : 0, { force: 0.85, x: p.x, y: p.y - 30 });
      return;
    }
    const size = box.size;
    const at = { x: (p.x - box.neck.x) / size / box.stretch, y: Math.max(TRUNG.top, Math.min(TRUNG.end, (p.y - box.neck.y) / size)) };
    const r = trungStep(first ? { x: at.x, y: 0, tube: -1 } : p.over, at);
    p.over = r.state;
    for (const i of r.tubes) hit(k, i, { force: 0.8, x: p.x, y: p.y - 30 });
    if (!r.tubes.length) return;
    k.reach = { ...k.reach, [at.x < 0 ? 'left' : 'right']: { x: p.x, y: Math.min(p.y, box.neck.y + 1.3 * size) } };
    k.reachAt = performance.now();
  }

  /** One look at the paper child. */
  function playTouch(f) {
    layout(f);
    const k = kidOf(0);
    const { neck, size, W, H } = box;
    const now = performance.now();
    if (HIT.includes(k.kind)) {
      const spots = k.kind === 'drums' ? drumsOf(f) : null;
      if (spots) {
        for (const side of ['left', 'right']) {
          const s = spots[side];
          k.parts[side].style.width = `${(s.r * 2).toFixed(0)}px`;
          setPart(k.parts[side], s.x - s.r, s.y - s.r);
        }
      } else {
        setUnit(k, size, box.stretch);
        setPart(k.parts.body, neck.x, neck.y, ` scaleX(${box.stretch.toFixed(3)})`);
      }
      // The hands wait over the instrument, and go down for a hit.
      const rest = (way) => ({ x: neck.x + way * size * (spots ? 1.35 : 0.95), y: neck.y + size * (spots ? -0.1 : 0.25) });
      const hot = now - (k.reachAt || 0) < 170;
      if (!hot) k.reach = null;
      doll.to({ hands: [inFigure(k.reach?.left || rest(-1)), inFigure(k.reach?.right || rest(1))], mood: hot ? 'open' : 'smile' });
      return;
    }
    // The bow: the place of the finger from the left to the right. The unit is a part of the screen, so the speed is
    // the same for a small picture and for a large one.
    const unit = Math.min(W, H) * 0.5;
    k.right = handMove(k.right, { x: (finger?.x ?? k.fx ?? W / 2) / unit, y: (finger?.y ?? k.fy ?? H / 2) / unit }, f.dt);
    if (finger) {
      k.fx = finger.x;
      k.fy = finger.y;
      const part = k.kind === 'guitar' ? finger.x / W : k.kind === 'co' ? (finger.y / H - 0.12) / 0.76 : 1 - (finger.y / H - 0.12) / 0.76;
      const note = zone(part, BAND_NOTES.length, finger.fresh ? null : k.note);
      finger.fresh = false;
      if (note !== k.note) setNote(k, note);
    }
    // The violin of the paper child turns only a little with the note.
    const way = { x: neck.x - size * 1.5, y: neck.y + noteHeight(k.kind, k.note) * size * (k.kind === 'violin' ? 0.45 : 1) };
    const hands = doll.hands().map(onStage);
    draw(k, { neck, size, side: 'right', note: way, bow: hands[1] }, f.dt, H + size);
    // The left hand is at the finger dot on the string. The right hand holds the bow, or hits the strings.
    const spot = fingerSpot(k.kind, k.note);
    const turn = (k.turn * Math.PI) / 180;
    const body = holdAt(k.kind, neck, size, 'right', way, H + size);
    const left = k.kind === 'co' ? { x: body.x, y: body.y + (spot.y * size) / 100 }
      : { x: body.x + (Math.cos(turn) * spot.x * size) / 100, y: body.y + (Math.sin(turn) * spot.x * size) / 100 };
    const along = (k.fx ?? W / 2) / W;
    const right = k.kind === 'guitar' ? { x: k.play.x + size * 0.1, y: k.play.y + ((k.fy ?? H / 2) / H - 0.5) * size * 0.9 }
      : { x: k.play.x + size * (k.kind === 'co' ? 0.25 + along * 1.15 : 0.12 + along * 0.8), y: k.play.y + size * (k.kind === 'co' ? 0.05 : 0.2 + along * 0.95) };
    doll.to({ hands: [inFigure(left), inFigure(right)], mood: k.bow ? 'open' : 'smile' });
    if (k.fiddle) {
      // A new finger does not move the bow from its old place to the new one.
      if (finger?.jump) { finger.jump = false; k.right = { ...k.right, vx: 0, vy: 0 }; }
      bowSound(k, finger ? k.right : null, f.dt);
    } else {
      if (finger?.jump) { finger.jump = false; k.right = { ...k.right, vx: 0, vy: 0 }; }
      const r = strumStep(k.strum, finger ? { ...k.right, vx: 0 } : null, f.dt);
      k.strum = r.state;
      if (r.strum) hit(k, k.note, { ...r.strum, x: k.play.x, y: k.play.y });
    }
  }

  function startTouch() {
    scene.classList.add('is-touch');
    scene.setAttribute('role', 'application');
    scene.setAttribute('aria-label', t('band.play'));
    doll = puppet({ look: 'na', box: FIGURE_WIDE_BOX });
    actor.append(doll.node);
    dropGround = groundUnder(actor, 0.94);
    const place = (e) => {
      const r = scene.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    scene.dataset.own = '';
    scene.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || !box) return;
      const k = kidOf(0);
      const p = place(e);
      scene.setPointerCapture?.(e.pointerId);
      if (HIT.includes(k.kind)) {
        down.set(e.pointerId, p);
        touchHit(k, p, true);
        return;
      }
      if (finger) return;
      finger = { ...p, id: e.pointerId, fresh: true, jump: true, x0: p.x, y0: p.y, at: performance.now() };
      k.right = null;
    });
    scene.addEventListener('pointermove', (e) => {
      const p = place(e);
      if (finger?.id === e.pointerId) {
        finger.x = p.x;
        finger.y = p.y;
      } else if (down.has(e.pointerId)) {
        const d = down.get(e.pointerId);
        d.x = p.x;
        d.y = p.y;
        touchHit(kidOf(0), d, false);
      }
    });
    const up = (e) => {
      down.delete(e.pointerId);
      if (finger?.id !== e.pointerId) return;
      const k = kidOf(0);
      const tap = Math.hypot(finger.x - finger.x0, finger.y - finger.y0) < 14;
      finger = null;
      // A tap plucks the string, so each touch has a sound.
      if (!tap || !open() || !k.play) return;
      if (k.fiddle) {
        k.fiddle.pluck(BAND_NOTES[k.note]);
        shake(k.parts.body);
        fly(k.play.x, k.play.y, k.note);
        const now = performance.now();
        music(hitPlay((now - k.hitAt) / 1000, k.note));
        k.hitAt = now;
      } else hit(k, k.note, { force: 0.7, x: k.play.x, y: k.play.y });
    };
    scene.addEventListener('pointerup', up);
    scene.addEventListener('pointercancel', up);
    onTap(swapButton, () => { finger = null; down.clear(); swapKind(kidOf(0)); });
  }

  // The frames ------------------------------------------------------------------------------------------

  stage.onFrame((f) => {
    frame = f;
    if (!round || !alive) return;
    const now = performance.now();
    if (mode === 'camera') {
      const ids = new Set(f.players.map((p) => p.id));
      for (const [id, k] of kids) if (!ids.has(id)) quietKid(k);
      if (loud !== LOUD[ids.size] && ids.size) {
        loud = LOUD[ids.size] || LOUD[3];
        for (const k of kids.values()) k.fiddle?.loud(loud);
      }
      for (const p of f.players) {
        const k = kidOf(p.id);
        k.kit.classList.toggle('is-hidden', !p.present);
        k.swap.classList.toggle('is-hidden', !p.present);
        playAir(k, p, f);
        swapRing(k, p, f);
      }
    } else if (mode === 'touch') playTouch(f);
    scene.classList.toggle('is-music', now - lastSound < 700 && open());
    scene.dataset.on = phase === 'play' && !f.paused ? '1' : '0';
    scene.dataset.task = task ? taskName(task) : '';
    scene.dataset.got = task ? String(Math.round((got / task.need) * 100)) : '';
    if (phase !== 'play' || f.paused) return;
    if (wrong > WRONG_S && now - saidAt > SAY_MS) {
      wrong = 0;
      helped = true;
      saidAt = now;
      if (task.listen) demo();
      else speakAll(['praise.tryAgain', taskText()]);
      return;
    }
    if (now - lastSound > HELP_MS && now - saidAt > HELP_MS) {
      saidAt = now;
      helped = true;
      const [k] = playing();
      if (k) speak(howKey(k.kind));
    }
  });

  function quietKid(k) {
    k.kit.classList.add('is-hidden');
    k.swap.classList.add('is-hidden');
    if (k.bow) { k.bow = 0; k.fiddle?.bow(0); }
    k.arm = null;
    k.left = null;
    k.right = null;
  }

  stage.ready.then((m) => {
    if (!alive) return;
    mode = m;
    if (mode === 'touch') startTouch();
    newRound();
  });

  return () => {
    alive = false;
    token++;
    stopGroove();
    dropGround();
    for (const k of kids.values()) k.fiddle?.close();
    stage.stop();
  };
}
