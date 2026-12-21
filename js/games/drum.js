// Move game: Trống lân (The lion drums). For the Mid-Autumn Festival (Tết Trung thu), the lion
// dances when the children play the drums. Each child has two drums, at the left and at the right
// of the body, and at level 4 a gong over the head. A hand that goes into a drum hits it. At level 1
// the children play as they like. At higher levels Sỏi plays a short beat, and the children play
// the same beat. With no camera, the child taps the drums. The rules are in js/logic/drum.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments } from '../core/sound.js';
import { el, answer, burst, wait, onTap } from '../core/ui.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { PLAYER_COLORS } from '../logic/body.js';
import { makeRound, drumSpots, hitStep, beatStep } from '../logic/drum.js';

// When nobody hits a drum for this time, Sỏi shows how (level 1), or plays the beat again.
const HELP_MS = 8000;
// The time between two hits of the beat that Sỏi plays.
const BEAT_MS = 700;
// After this many wrong hits in the round, Sỏi plays the beat again.
const WRONG_AGAIN = 3;
// Sỏi says "try again" not more often than this.
const TRY_TALK_MS = 5000;
// When one child plays the beat, the others have this time. Then the round ends.
const OTHERS_MS = 10000;

// A drum of the lion dance: a red body and a gold face. The gong is a round metal plate.
const DRUM = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <ellipse cx="50" cy="74" rx="42" ry="16" fill="#b8322a" stroke="#3b2a2a" stroke-width="3"/>
  <path d="M8 42 V72 Q50 92 92 72 V42" fill="var(--drum, #e0463c)" stroke="#3b2a2a" stroke-width="3"/>
  <g fill="#ffd166" stroke="#3b2a2a" stroke-width="1.5"><circle cx="18" cy="62" r="3"/><circle cx="34" cy="68" r="3"/><circle cx="50" cy="70" r="3"/><circle cx="66" cy="68" r="3"/><circle cx="82" cy="62" r="3"/></g>
  <ellipse class="dr-face" cx="50" cy="42" rx="42" ry="16" fill="#ffd166" stroke="#3b2a2a" stroke-width="3"/>
  <circle cx="50" cy="42" r="6" fill="var(--drum, #e0463c)"/>
</svg>`;
const GONG = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <path d="M30 6 L50 16 L70 6" fill="none" stroke="#8a6a4a" stroke-width="4" stroke-linecap="round"/>
  <circle class="dr-face" cx="50" cy="56" r="40" fill="#e3b54f" stroke="#3b2a2a" stroke-width="3"/>
  <circle cx="50" cy="56" r="28" fill="none" stroke="#b8862a" stroke-width="3"/>
  <circle cx="50" cy="56" r="12" fill="#f5d27a" stroke="#3b2a2a" stroke-width="2.5"/>
</svg>`;

// The head of the lion (lân): red and gold, with big eyes and a horn.
const LION = `<svg viewBox="0 0 160 150" aria-hidden="true">
  <g fill="#ffd166" stroke="#3b2a2a" stroke-width="2.5">
    <circle cx="80" cy="80" r="64"/>
  </g>
  <g fill="#2fb36b" stroke="#3b2a2a" stroke-width="2">
    <circle cx="22" cy="60" r="12"/><circle cx="138" cy="60" r="12"/><circle cx="18" cy="96" r="12"/><circle cx="142" cy="96" r="12"/>
    <circle cx="36" cy="128" r="12"/><circle cx="124" cy="128" r="12"/><circle cx="40" cy="28" r="12"/><circle cx="120" cy="28" r="12"/>
  </g>
  <path d="M80 4 L72 30 H88 Z" fill="#ffd166" stroke="#3b2a2a" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="80" cy="84" rx="50" ry="46" fill="#e0463c" stroke="#3b2a2a" stroke-width="3"/>
  <circle cx="80" cy="50" r="10" fill="#cfeaff" stroke="#3b2a2a" stroke-width="2.5"/>
  <path d="M42 62 Q58 50 72 60 M88 60 Q102 50 118 62" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
  <g class="dr-eyes">
    <ellipse cx="60" cy="76" rx="13" ry="12" fill="#fff" stroke="#3b2a2a" stroke-width="2.5"/>
    <ellipse cx="100" cy="76" rx="13" ry="12" fill="#fff" stroke="#3b2a2a" stroke-width="2.5"/>
    <circle cx="62" cy="78" r="6" fill="#3b2a2a"/><circle cx="98" cy="78" r="6" fill="#3b2a2a"/>
    <circle cx="64" cy="75" r="2" fill="#fff"/><circle cx="100" cy="75" r="2" fill="#fff"/>
  </g>
  <ellipse cx="80" cy="96" rx="13" ry="9" fill="#ffd166" stroke="#3b2a2a" stroke-width="2.5"/>
  <path class="dr-mouth" d="M52 108 Q80 132 108 108 Q80 118 52 108 Z" fill="#fff" stroke="#3b2a2a" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M60 128 Q80 146 100 128" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
</svg>`;

const RING = '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" class="mv-ring-back"/><circle cx="32" cy="32" r="27" class="mv-ring" pathLength="100"/></svg>';
const SOUNDS = { left: 'tomLow', right: 'tomHigh', gong: 'crash' };


let saidIntro = false;
let saidGong = false;

export function mount(screen) {
  const stage = bodyStage(screen);
  const scene = el('div', { class: 'dr-scene' });
  const lion = el('div', { class: 'dr-lion', html: LION });
  const lionRing = el('div', { class: 'dr-lion-ring', html: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" class="mv-ring-back"/><circle cx="32" cy="32" r="30" class="mv-ring" pathLength="100"/></svg>' });
  const head = el('div', { class: 'dr-head' }, [lionRing, lion]);
  const beatRow = el('div', { class: 'dr-beat' });
  const top = el('div', { class: 'dr-top' }, [head, beatRow]);
  const kits = el('div', { class: 'dr-kits' });
  const pads = el('div', { class: 'dr-pads' });
  const marks = el('div', { class: 'mv-marks', attrs: { 'aria-hidden': 'true' } });
  scene.append(top, kits, pads);
  stage.layer.append(scene, marks);

  let alive = true;
  let mode = 'setup';
  let round = null;
  let lastBeat = [];
  let listening = false;
  let phase = 'idle';
  let hits = 0;
  let wrongs = 0;
  let helped = false;
  let firstDone = 0;
  let lastHit = 0;
  let triedSaid = 0;
  let token = 0;
  let frame = null;
  const kids = new Map();

  function drumNode(pad, className, tag = 'div') {
    const node = el(tag, { class: `dr-drum dr-${pad} ${className}`, html: pad === 'gong' ? GONG : DRUM });
    node.dataset.drum = pad;
    return node;
  }

  /** The drums and the ring of a child (camera), or of the child that taps (touch, id 0). */
  function kidOf(id) {
    let k = kids.get(id);
    if (!k) {
      const kit = el('div', { class: 'dr-kit' });
      const drums = {};
      for (const pad of ['left', 'right', 'gong']) {
        drums[pad] = drumNode(pad, 'dr-on-body');
        kit.append(drums[pad]);
      }
      const ring = el('div', { class: `mv-mark dr-mark${mode === 'touch' ? ' is-hidden' : ''}`, html: RING });
      ring.style.setProperty('--color', PLAYER_COLORS[id] || PLAYER_COLORS[0]);
      kits.append(kit);
      marks.append(ring);
      k = { id, kit, drums, ring, inside: { left: null, right: null }, done: 0, end: false };
      kids.set(id, k);
    }
    return k;
  }

  function resetKids() {
    for (const k of kids.values()) {
      k.done = 0;
      k.end = false;
      k.ring.classList.remove('is-done');
      k.ring.style.setProperty('--p', '0');
    }
  }

  function playing() {
    if (mode === 'touch') return [0];
    return (frame?.players || []).filter((p) => p.present).map((p) => p.id);
  }

  /** The sound of a pad, the lion moves, and the drums of this pad shake. */
  function sound(pad, nodes) {
    instruments.kit(SOUNDS[pad], pad === 'gong' ? 0.7 : 0.95);
    lion.classList.remove('is-left', 'is-right', 'is-gong');
    void lion.offsetWidth;
    lion.classList.add(`is-${pad}`);
    for (const n of nodes) {
      n.classList.remove('is-hit');
      void n.offsetWidth;
      n.classList.add('is-hit');
    }
  }

  function beatIcons() {
    beatRow.replaceChildren(...round.beat.map((pad) => drumNode(pad, 'dr-icon')));
  }

  /** Show the progress of one child in the beat row (one child, or touch). */
  function showDone(done) {
    [...beatRow.children].forEach((n, i) => n.classList.toggle('is-done', i < done));
  }

  /** Sỏi plays the beat: the icons light, and the drums of each child shake. */
  async function demo(first = []) {
    const my = ++token;
    phase = 'demo';
    listening = false;
    showDone(0);
    resetKids();
    await speakAll([...first, 'drum.listen']);
    for (let i = 0; i < round.beat.length; i++) {
      if (!alive || my !== token) return;
      const pad = round.beat[i];
      const icon = beatRow.children[i];
      icon.classList.add('is-play');
      sound(pad, [...kids.values()].map((k) => k.drums[pad]).concat(padNode(pad) || []));
      await wait(BEAT_MS);
      icon.classList.remove('is-play');
    }
    if (!alive || my !== token) return;
    await wait(250);
    screen.setInstruction(['drum.turn']);
    await speakAll(['drum.turn']);
    if (!alive || my !== token) return;
    phase = 'play';
    lastHit = performance.now();
    listening = true;
  }

  function padNode(pad) {
    return pads.querySelector(`.dr-${pad}`);
  }

  async function newRound() {
    if (!alive) return;
    const level = gameLevel('drum');
    round = makeRound(level, gameStep('drum'), Math.random, { last: lastBeat });
    lastBeat = round.beat;
    hits = 0;
    wrongs = 0;
    helped = false;
    firstDone = 0;
    listening = false;
    phase = 'intro';
    resetKids();
    lionRing.style.setProperty('--p', '0');
    lion.classList.remove('is-dance');
    beatIcons();
    scene.classList.toggle('is-free', !round.beat.length);
    scene.classList.toggle('has-gong', round.gong);
    if (mode === 'touch') touchPads();
    const items = [];
    if (!saidIntro) {
      saidIntro = true;
      items.push('drum.intro', { pause: 300 });
    }
    if (round.gong && !saidGong) {
      saidGong = true;
      items.push(mode === 'touch' ? 'drum.gongTouch' : 'drum.gong', { pause: 300 });
    }
    if (!round.beat.length) {
      const say = mode === 'touch' ? 'drum.freeTouch' : 'drum.free';
      screen.setInstruction([say]);
      await speakAll([...items, say]);
      if (!alive) return;
      phase = 'play';
      lastHit = performance.now();
      listening = true;
      return;
    }
    screen.setInstruction(['drum.turn']);
    if (items.length) await speakAll(items);
    if (!alive) return;
    await demo();
  }

  async function endRound(good) {
    listening = false;
    phase = 'end';
    token++;
    lion.classList.add('is-dance');
    const res = await answer('drum', true, lion, ['drum.good'], good);
    if (!alive) return;
    if (res.levelUp) sfx.happy();
    await wait(300);
    newRound();
  }

  /** A child hits a pad. */
  function hit(k, pad, node) {
    if (!listening || phase !== 'play') return;
    if (pad === 'gong' && !round.gong) return;
    const now = performance.now();
    lastHit = now;
    sound(pad, [node]);
    if (!round.beat.length) {
      // Level 1: all the hits of all the children make the lion dance.
      hits++;
      lionRing.style.setProperty('--p', String(Math.round((hits / round.hits) * 100)));
      if (hits >= round.hits) endRound(!helped);
      return;
    }
    if (k.end) return;
    const r = beatStep(k.done, round.beat, pad);
    k.done = r.done;
    k.ring.style.setProperty('--p', String(Math.round((k.done / round.beat.length) * 100)));
    if (playing().length <= 1) showDone(k.done);
    if (r.wrong) {
      wrongs++;
      k.ring.classList.remove('is-miss');
      void k.ring.offsetWidth;
      k.ring.classList.add('is-miss');
      if (wrongs >= WRONG_AGAIN) {
        wrongs = 0;
        helped = true;
        demo(['drum.again']);
        return;
      }
      if (now - triedSaid > TRY_TALK_MS) {
        triedSaid = now;
        speak('praise.tryAgain');
      }
      return;
    }
    if (r.end) {
      k.end = true;
      k.ring.classList.add('is-done');
      sfx.pop();
      const spot = el('div', { class: 'bp-cheer' });
      const box = k.ring.getBoundingClientRect();
      const base = scene.getBoundingClientRect();
      spot.style.transform = `translate(${box.left - base.left + box.width / 2}px, ${box.top - base.top + box.height}px)`;
      scene.append(spot);
      burst(spot);
      setTimeout(() => spot.remove(), 900);
      firstDone ||= now;
    }
  }

  function touchPads() {
    const list = ['left', 'right'].concat(round.gong ? ['gong'] : []).map((pad) => {
      const node = drumNode(pad, 'dr-pad', 'button');
      node.type = 'button';
      node.setAttribute('aria-label', t(pad === 'gong' ? 'drum.gongPad' : `drum.${pad}`));
      onTap(node, () => hit(kidOf(0), pad, node));
      return node;
    });
    pads.replaceChildren(...list);
  }

  stage.onFrame((f) => {
    frame = f;
    if (!round || !alive) return;
    const now = performance.now();
    if (mode === 'camera') {
      const ids = new Set(f.players.map((p) => p.id));
      for (const [id, k] of kids) {
        if (!ids.has(id)) {
          k.kit.classList.add('is-hidden');
          k.ring.classList.add('is-hidden');
        }
      }
      for (const p of f.players) {
        const k = kidOf(p.id);
        k.kit.classList.toggle('is-hidden', !p.present);
        k.ring.classList.toggle('is-hidden', !p.present || !round.beat.length);
        k.ring.style.transform = `translate(${p.top.x - 32}px, ${Math.max(0, p.top.y - 64)}px)`;
        const spots = drumSpots(p.neck, p.size, { W: f.W, H: f.H, gong: round.gong });
        for (const pad of ['left', 'right', 'gong']) {
          const s = spots[pad];
          const node = k.drums[pad];
          node.classList.toggle('is-off', !s);
          if (!s) continue;
          node.style.width = `${s.r * 2}px`;
          node.style.transform = `translate(${s.x - s.r}px, ${s.y - s.r}px)`;
        }
        if (!p.present) continue;
        const r = hitStep(k.inside, p.hands, spots);
        k.inside = r.inside;
        for (const pad of r.hits) hit(k, pad, k.drums[pad]);
      }
    }
    scene.dataset.on = listening && phase === 'play' && !f.paused ? '1' : '0';
    scene.dataset.beat = round.beat.join(',');
    if (!listening || f.paused || phase !== 'play') return;
    const ids = playing();
    if (round.beat.length) {
      if (ids.length && ids.every((id) => kidOf(id).end)) {
        endRound(!helped);
        return;
      }
      if (firstDone && now - firstDone > OTHERS_MS) {
        endRound(false);
        return;
      }
    }
    if (now - lastHit > HELP_MS) {
      lastHit = now;
      helped = true;
      if (round.beat.length) {
        demo(['drum.again']);
      } else {
        speak(mode === 'touch' ? 'drum.freeTouch' : 'drum.how');
        scene.classList.remove('is-help');
        void scene.offsetWidth;
        scene.classList.add('is-help');
      }
    }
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
    token++;
    stage.stop();
  };
}
