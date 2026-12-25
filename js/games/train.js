// Move game: Tàu lửa (The train). The children run in place, and each step moves the train. The
// steps of all the children move the same train. At the end of the track a friend gets on the
// train. At level 2 the children stand still at a red light. At levels 3 and 4 the children stop
// the train at the station of a friend, or at the station with a number. With no camera, the child
// taps the two feet. The rules are in js/logic/train.js.

import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments } from '../core/sound.js';
import { el, alsoTap, answer, wait, iconButton, wobble } from '../core/ui.js';
import { groundUnder } from '../core/scenery.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { paperPicture, friendPicture, ENGINE, CAR, STATION, LIGHT, FOOT_ICON } from '../core/paper-art.js';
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
  let dropGround = () => {};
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

  /** The name of a text, also for a child that plays with touch: then the text tells what the fingers do. */
  const key = (name) => `train.${name}${mode === 'touch' ? 'Touch' : ''}`;

  function instruction() {
    const items = [];
    if (round.kind === 'lights') items.push(key('lights'), { pause: 200 });
    if (round.kind === 'pick') items.push({ key: key('pick'), params: { friend: friendName(round.friend) } }, { pause: 200 });
    if (round.kind === 'number') items.push({ key: key('number'), params: { n: { key: `num.${round.stations[round.target].n}` } } }, { pause: 200 });
    if (round.kind === 'ride') items.push({ key: 'train.ride', params: { friend: friendName(round.friend) } }, { pause: 200 });
    items.push(key('run'));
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
        : paperPicture(s.friend, 'tr-sign-pic');
      const node = el('div', { class: 'tr-station', html: STATION }, [el('div', { class: 'tr-sign' }, [sign])]);
      node.style.setProperty('--at', String(along(s.at)));
      if (s.end || round.kind === 'pick' || round.kind === 'number') {
        const waiting = friendPicture(s.friend, 'tr-waiting');
        node.append(waiting);
      }
      if (i === round.target || s.end) node.dataset.goal = '1';
      node.dataset.at = String(s.at);
      track.insertBefore(node, train);
      if (mode === 'touch') alsoTap(node, () => tapStation(s, node));
      stations.push({ ...s, node });
    });
    round.lights.forEach((at) => {
      const node = el('div', { class: 'tr-light', html: LIGHT });
      node.style.setProperty('--at', String(along(at)));
      track.insertBefore(node, train);
      lights.push({ at, node });
    });
  }

  /** Who waits at this station, or its number. */
  function tapStation(s, node) {
    sfx.tap();
    wobble(node);
    if (startedAt < Infinity) speakAll([round.kind === 'number' ? { key: `num.${s.n}` } : friendName(s.friend)]);
  }

  function setRider(id) {
    rider.replaceChildren(...(id ? [paperPicture(id, 'tr-rider-pic')] : []));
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
      intro.push(key('intro'), { pause: 300 });
    }
    // A child that plays with touch does not wait for the end of the words.
    const my = round;
    startedAt = Infinity;
    if (mode === 'touch') {
      lastAnyStep = performance.now();
      listening = true;
    }
    await speakAll([...intro, ...instruction()]);
    if (!alive || my !== round) return;
    startedAt = performance.now();
    saidAt = startedAt;
    if (mode === 'touch') return;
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
          speak(key('redStill'));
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
      speak(key('how'));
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
      const b = iconButton(FOOT_ICON(side === 'right'), `train.${side}`, () => step(performance.now()), `tr-foot tr-foot-${side}`);
      return b;
    };
    return [make('left'), make('right')];
  }

  stage.ready.then((m) => {
    if (!alive) return;
    mode = m;
    band.classList.toggle('is-touch', mode === 'touch');
    if (mode === 'touch') {
      feet.replaceChildren(...footButtons());
      // A touch on the train makes it go too.
      alsoTap(train, () => step(performance.now()));
    }
    // The rails lie on the ground.
    if (mode === 'touch') dropGround = groundUnder(band, 0.89);
    newRound();
  });

  return () => {
    alive = false;
    dropGround();
    listening = false;
    stage.stop();
  };
}
