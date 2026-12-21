// Move game: Tàu lửa (The train). The children run in place, and each step moves the train. The
// steps of all the children move the same train. At the end of the track a friend gets on the
// train. At level 2 the children stand still at a red light. At levels 3 and 4 the children stop
// the train at the station of a friend, or at the station with a number. With no camera, the child
// taps the two feet. The rules are in js/logic/train.js.

import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments } from '../core/sound.js';
import { el, answer, wait, iconButton } from '../core/ui.js';
import { picture } from '../core/images.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { runSide, runStep } from '../logic/body.js';
import { makeRound, addStep, moveToward, stationAt, redAhead, allStopped, STOP_MS, RED_MS } from '../logic/train.js';

// When nobody runs for this time at the start, Sỏi shows how.
const HELP_MS = 7000;
const REPEAT_MS = 12000;
// At a red light, Sỏi says "stand still" again after this time, and the light turns green after
// LONG_RED_MS also when the children do not stand still.
const RED_TALK_MS = 6000;
const LONG_RED_MS = 15000;
// The most puffs of smoke on the screen.
const MAX_PUFFS = 6;

const ENGINE = `<svg viewBox="0 0 100 70" aria-hidden="true">
  <path d="M4 50 L0 62 H12 Z" fill="#ffd166" stroke="#3b2a2a" stroke-width="2.5" stroke-linejoin="round"/>
  <rect x="8" y="30" width="52" height="28" rx="5" fill="#e0463c" stroke="#3b2a2a" stroke-width="2.5"/>
  <rect x="54" y="10" width="38" height="48" rx="5" fill="#3d8bfd" stroke="#3b2a2a" stroke-width="2.5"/>
  <rect x="62" y="17" width="22" height="16" rx="3" fill="#cfeaff" stroke="#3b2a2a" stroke-width="2.5"/>
  <rect x="16" y="14" width="11" height="16" fill="#3b2a2a"/>
  <circle cx="10" cy="42" r="4" fill="#ffd166" stroke="#3b2a2a" stroke-width="2"/>
  <g class="tr-wheel"><circle cx="24" cy="60" r="8" fill="#3b2a2a"/><path d="M24 53 V67 M17 60 H31" stroke="#ffd166" stroke-width="2"/></g>
  <g class="tr-wheel"><circle cx="46" cy="60" r="8" fill="#3b2a2a"/><path d="M46 53 V67 M39 60 H53" stroke="#ffd166" stroke-width="2"/></g>
  <g class="tr-wheel"><circle cx="76" cy="60" r="8" fill="#3b2a2a"/><path d="M76 53 V67 M69 60 H83" stroke="#ffd166" stroke-width="2"/></g>
</svg>`;

const CAR = `<svg viewBox="0 0 90 70" aria-hidden="true">
  <rect x="4" y="12" width="82" height="46" rx="6" fill="#7cb87a" stroke="#3b2a2a" stroke-width="2.5"/>
  <rect x="14" y="18" width="62" height="28" rx="4" fill="#fff8ec" stroke="#3b2a2a" stroke-width="2.5"/>
  <path d="M0 50 H4 M86 50 H90" stroke="#3b2a2a" stroke-width="4"/>
  <g class="tr-wheel"><circle cx="22" cy="60" r="8" fill="#3b2a2a"/><path d="M22 53 V67 M15 60 H29" stroke="#ffd166" stroke-width="2"/></g>
  <g class="tr-wheel"><circle cx="68" cy="60" r="8" fill="#3b2a2a"/><path d="M68 53 V67 M61 60 H75" stroke="#ffd166" stroke-width="2"/></g>
</svg>`;

const STATION = `<svg viewBox="0 0 80 70" aria-hidden="true">
  <rect x="4" y="60" width="72" height="8" rx="2" fill="#c9ccd6" stroke="#3b2a2a" stroke-width="2"/>
  <rect x="12" y="30" width="56" height="30" fill="#fff3dc" stroke="#3b2a2a" stroke-width="2.5"/>
  <path d="M4 32 L40 8 L76 32 Z" fill="#e0463c" stroke="#3b2a2a" stroke-width="2.5" stroke-linejoin="round"/>
  <rect x="32" y="40" width="16" height="20" fill="#b07a4a" stroke="#3b2a2a" stroke-width="2"/>
</svg>`;

const LIGHT = `<svg viewBox="0 0 30 80" aria-hidden="true">
  <rect x="13" y="34" width="4" height="46" fill="#5b5f6b"/>
  <rect x="3" y="2" width="24" height="40" rx="6" fill="#3b2a2a"/>
  <circle class="tr-lamp-red" cx="15" cy="13" r="7"/>
  <circle class="tr-lamp-green" cx="15" cy="31" r="7"/>
</svg>`;

const FOOT = (flip) => `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"${flip ? ' style="transform: scaleX(-1)"' : ''}>
  <path d="M30 58 C18 58 16 46 18 36 C20 26 22 18 30 18 C38 18 42 26 42 36 C42 48 40 58 30 58 Z" fill="#f6c9a0" stroke="#3b2a2a" stroke-width="3"/>
  <g fill="#f6c9a0" stroke="#3b2a2a" stroke-width="2.5"><circle cx="22" cy="12" r="4"/><circle cx="30" cy="8" r="4.5"/><circle cx="38" cy="10" r="4"/><circle cx="44" cy="15" r="3.5"/></g>
</svg>`;

let saidIntro = false;

export function mount(screen) {
  const stage = bodyStage(screen);
  const band = el('div', { class: 'tr-band' });
  const track = el('div', { class: 'tr-track' }, [el('div', { class: 'tr-rail' })]);
  const rider = el('div', { class: 'tr-rider' });
  const car = el('div', { class: 'tr-car', html: CAR }, [rider]);
  const engine = el('div', { class: 'tr-engine', html: ENGINE });
  const train = el('div', { class: 'tr-train' }, [car, engine]);
  track.append(train);
  band.append(track);
  const feet = el('div', { class: 'tr-feet' });
  stage.layer.append(band, feet);

  let alive = true;
  let mode = 'setup';
  let round = null;
  let lastFriend = '';
  let listening = false;
  let pos = 0;
  let goal = 0;
  let startedAt = 0;
  let saidAt = 0;
  let helped = false;
  let moved = false;
  let red = -1;
  let redAt = 0;
  let redSaid = 0;
  let passed = new Set();
  let visited = -1;
  let near = -1;
  let lastAnyStep = 0;
  let frame = null;
  let stations = [];
  let lights = [];
  const kids = new Map();

  const friendName = (id) => ({ key: `pic.${id}` });

  function instruction() {
    const items = [];
    if (round.kind === 'lights') items.push('train.lights', { pause: 200 });
    if (round.kind === 'pick') items.push({ key: 'train.pick', params: { friend: friendName(round.friend) } }, { pause: 200 });
    if (round.kind === 'number') items.push({ key: 'train.number', params: { n: { key: `num.${round.stations[round.target].n}` } } }, { pause: 200 });
    if (round.kind === 'ride') items.push({ key: 'train.ride', params: { friend: friendName(round.friend) } }, { pause: 200 });
    items.push(mode === 'touch' ? 'train.runTouch' : 'train.run');
    return items;
  }

  /** The place of a thing on the track, from 0 (left) to 1 (right), as for the middle of the train. */
  const along = (steps) => Math.max(0, Math.min(1, steps / round.length));

  function buildTrack() {
    for (const n of [...stations, ...lights]) n.node.remove();
    stations = [];
    lights = [];
    const list = round.stations.length ? round.stations : [{ at: round.length, friend: round.friend, n: 0, end: true }];
    list.forEach((s, i) => {
      const sign = round.kind === 'number'
        ? el('span', { class: 'tr-number', text: String(s.n) })
        : picture(s.friend, 'tr-sign-pic');
      const node = el('div', { class: 'tr-station', html: STATION }, [el('div', { class: 'tr-sign' }, [sign])]);
      node.style.setProperty('--at', String(along(s.at)));
      if (s.end || round.kind === 'pick' || round.kind === 'number') {
        const waiting = picture(s.friend, 'tr-waiting');
        node.append(waiting);
      }
      if (i === round.target || s.end) node.dataset.goal = '1';
      node.dataset.at = String(s.at);
      track.insertBefore(node, train);
      stations.push({ ...s, node });
    });
    round.lights.forEach((at) => {
      const node = el('div', { class: 'tr-light', html: LIGHT });
      node.style.setProperty('--at', String(along(at)));
      track.insertBefore(node, train);
      lights.push({ at, node });
    });
  }

  function setRider(id) {
    rider.replaceChildren(...(id ? [picture(id, 'tr-rider-pic')] : []));
  }

  /** A puff of smoke over the engine at each step. */
  function puff() {
    if (band.querySelectorAll('.tr-puff').length >= MAX_PUFFS) return;
    const p = el('span', { class: 'tr-puff' });
    engine.append(p);
    setTimeout(() => p.remove(), 1100);
  }

  /** A step of a child (or a tap on a foot). */
  function step(now) {
    if (!listening) return;
    lastAnyStep = now;
    moved = true;
    instruments.kit('hihat', 0.3);
    puff();
    // At a red light the train waits, and the steps do not count.
    goal = Math.max(goal, addStep(pos, goal, red >= 0 ? lights[red].at - 0.4 : Infinity));
  }

  function setRed(i, on) {
    lights[i].node.classList.toggle('is-red', on);
    band.dataset.light = on ? 'red' : '';
  }

  async function newRound() {
    if (!alive) return;
    const level = gameLevel('train');
    const stepNo = gameStep('train');
    const players = mode === 'touch' ? 1 : Math.max(1, (frame?.players || []).filter((p) => p.present).length);
    round = makeRound(level, stepNo, Math.random, { players, last: lastFriend });
    lastFriend = round.friend;
    pos = 0;
    goal = 0;
    red = -1;
    passed = new Set();
    visited = -1;
    near = -1;
    helped = false;
    moved = false;
    listening = false;
    setRider('');
    band.dataset.light = '';
    band.dataset.kind = round.kind;
    buildTrack();
    screen.setInstruction(instruction());
    const intro = [];
    if (!saidIntro) {
      saidIntro = true;
      intro.push('train.intro', { pause: 300 });
    }
    await speakAll([...intro, ...instruction()]);
    if (!alive) return;
    startedAt = performance.now();
    saidAt = startedAt;
    lastAnyStep = startedAt;
    for (const k of kids.values()) k.lastStep = startedAt - STOP_MS;
    listening = true;
  }

  async function endRound() {
    listening = false;
    sfx.up();
    const res = await answer('train', true, train, [{ key: 'train.board', params: { friend: friendName(round.friend) } }], !helped);
    if (!alive) return;
    if (res.levelUp) sfx.happy();
    await wait(300);
    newRound();
  }

  /** The train is at the station of the friend: the friend gets on. */
  function board(s) {
    s.node.querySelector('.tr-waiting')?.remove();
    s.node.classList.add('is-done');
    setRider(s.friend);
    endRound();
  }

  /** The train stops at a station: is it the right one? */
  function stopAt(i) {
    visited = i;
    const s = stations[i];
    if (i === round.target) {
      board(s);
      return;
    }
    s.node.classList.remove('is-wrong');
    void s.node.offsetWidth;
    s.node.classList.add('is-wrong');
    helped = true;
    speakAll(round.kind === 'number'
      ? [{ key: 'train.wrongNumber', params: { n: { key: `num.${s.n}` } } }]
      : [{ key: 'train.wrong', params: { friend: friendName(s.friend) } }]);
  }

  function update(f, now) {
    // The children run in place.
    const ids = [];
    if (mode === 'camera') {
      for (const p of f.players) {
        if (!p.present) continue;
        ids.push(p.id);
        let k = kids.get(p.id);
        if (!k) {
          k = { side: null, pose: null, lastStep: now - STOP_MS };
          kids.set(p.id, k);
        }
        if (k.pose === p.pose) continue;
        k.pose = p.pose;
        const r = runStep(k.side, runSide(p.pose));
        k.side = r.last;
        if (r.step) {
          k.lastStep = now;
          step(now);
        }
      }
    }
    pos = moveToward(pos, goal, f.dt);
    train.classList.toggle('is-moving', goal - pos > 0.05);
    // Red lights.
    if (round.kind === 'lights') {
      if (red < 0) {
        const i = redAhead(pos, round.lights, passed);
        if (i >= 0) {
          red = i;
          redAt = now;
          redSaid = now;
          goal = Math.min(goal, lights[i].at - 0.4);
          setRed(i, true);
          sfx.down();
          speak('train.red');
        }
      } else {
        const stopped = now - lastAnyStep >= RED_MS && now - redAt >= RED_MS;
        if (stopped || now - redAt > LONG_RED_MS) {
          if (!stopped) helped = true;
          passed.add(red);
          setRed(red, false);
          red = -1;
          sfx.happy();
          speak('train.green');
        } else if (now - redSaid > RED_TALK_MS && now - lastAnyStep < 600) {
          redSaid = now;
          speak('train.redStill');
        }
      }
    }
    // The end of the track, or a stop at a station.
    if (round.kind === 'ride' || round.kind === 'lights') {
      if (pos >= round.length - 0.05) {
        board(stations[0]);
        return;
      }
    } else {
      const at = stationAt(pos, round.stations);
      if (at !== near) {
        // The train comes to a station (a bell), or goes away from it.
        near = at;
        for (const [i, s] of stations.entries()) s.node.classList.toggle('is-near', i === at);
        if (at >= 0) sfx.snap();
        else visited = -1;
      }
      const ready = mode === 'touch' ? now - lastAnyStep >= STOP_MS : allStopped(ids.map((id) => kids.get(id).lastStep), now);
      if (at >= 0 && at !== visited && ready && goal - pos < 0.05 && moved) {
        stopAt(at);
        return;
      }
      // Past the last station: the train goes around one more time.
      if (pos >= round.length) {
        pos -= round.length;
        goal -= round.length;
        visited = -1;
        speak('train.again');
      }
    }
    // Help when nobody runs at the start.
    if (!moved && now - startedAt > HELP_MS && now - saidAt > (helped ? REPEAT_MS : 0)) {
      helped = true;
      saidAt = now;
      speak(mode === 'touch' ? 'train.howTouch' : 'train.how');
    }
  }

  function draw() {
    if (!round) return;
    train.style.setProperty('--at', String(along(pos)));
    band.dataset.pos = pos.toFixed(2);
    band.dataset.on = listening ? '1' : '0';
  }

  stage.onFrame((f) => {
    frame = f;
    if (!round || !alive) return;
    if (listening && !f.paused) update(f, performance.now());
    draw();
  });

  function footButtons() {
    const make = (side) => {
      const b = iconButton(FOOT(side === 'right'), `train.${side}`, () => step(performance.now()), `tr-foot tr-foot-${side}`);
      return b;
    };
    return [make('left'), make('right')];
  }

  stage.ready.then((m) => {
    if (!alive) return;
    mode = m;
    band.classList.toggle('is-touch', mode === 'touch');
    if (mode === 'touch') feet.replaceChildren(...footButtons());
    newRound();
  });

  return () => {
    alive = false;
    listening = false;
    stage.stop();
  };
}
