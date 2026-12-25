// Move game: Con cò bay (Fly like a stork). Each child flaps the arms as wings, and the stork of the
// child flies over the sky to the rice field. Then the child stands on one leg, as a stork does. At
// higher levels Sỏi says the number of flaps and counts them, and the child changes legs. With no
// camera, a tap on the stork is a flap. The rules are in js/logic/stork.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments } from '../core/sound.js';
import { el, onTap, alsoTap, answer, burst, wait } from '../core/ui.js';
import { groundUnder } from '../core/scenery.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { STORK_FLY, STORK_STAND, RICE } from '../core/paper-art.js';
import { PLAYER_COLORS, legsSeen, oneLegOf, holdStep } from '../logic/body.js';
import { makeRound, wingHeight, flapStep, nextPhase } from '../logic/stork.js';

// When nobody flaps after this time, Sỏi shows how.
const HELP_MS = 6000;
const REPEAT_MS = 12000;
// When one stork is home, the others have this time. Then the round ends.
const OTHERS_MS = 12000;
// Sỏi says the leg instruction again after this time.
const LEG_TALK_MS = 6000;

let saidIntro = false;

export function mount(screen) {
  const stage = bodyStage(screen);
  const sky = el('div', { class: 'sk-sky' });
  const marks = el('div', { class: 'mv-marks', attrs: { 'aria-hidden': 'true' } });
  stage.layer.append(sky, marks);

  let alive = true;
  let mode = 'setup';
  let dropGround = () => {};
  let round = null;
  let lastFlaps = 0;
  let listening = false;
  let startedAt = 0;
  let saidAt = 0;
  let helped = false;
  let firstDone = 0;
  let legSaid = 0;
  let swapSaid = false;
  let frame = null;
  // The stork of each child: {lane, node, bird, phase, flaps, wing, held, side, first, mark, pose, at}.
  const storks = new Map();

  function instruction() {
    const items = [];
    if (round.count) items.push({ key: 'stork.count', params: { n: { key: `num.${round.flaps}` } } }, { pause: 200 });
    items.push(mode === 'touch' ? 'stork.flyTouch' : 'stork.fly');
    return items;
  }

  /** The lane of a child: the path, the clouds with numbers, the rice field, and the stork. */
  function laneOf(id) {
    let s = storks.get(id);
    if (s) return s;
    const color = PLAYER_COLORS[id] || PLAYER_COLORS[0];
    const bird = el('div', { class: 'sk-stork', html: STORK_FLY });
    bird.style.setProperty('--color', color);
    const clouds = [];
    if (round.count) {
      for (let i = 1; i <= round.flaps; i++) {
        const c = el('span', { class: 'sk-cloud', text: String(i) });
        c.style.setProperty('--at', String(i / round.flaps));
        clouds.push(c);
      }
    }
    const lane = el('div', { class: clouds.length ? 'sk-lane has-clouds' : 'sk-lane' }, [el('div', { class: 'sk-path' }), ...clouds, el('div', { class: 'sk-field', html: RICE }), bird]);
    lane.style.setProperty('--t', '0');
    lane.style.setProperty('--n', String(Math.max(1, clouds.length)));
    lane.style.setProperty('--color', color);
    // Keep the lanes in the order of the colors.
    const after = [...storks.entries()].filter(([other]) => other > id).sort((a, b) => a[0] - b[0])[0];
    sky.insertBefore(lane, after ? after[1].lane : null);
    const mark = el('div', { class: 'mv-mark is-hidden', html: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" class="mv-ring-back"/><circle cx="32" cy="32" r="27" class="mv-ring" pathLength="100"/></svg>' });
    mark.style.setProperty('--color', color);
    marks.append(mark);
    s = { id, lane, bird, clouds, mark, phase: 'fly', flaps: 0, wing: '', held: 0, side: null, first: null, pose: null, at: 0 };
    storks.set(id, s);
    if (mode === 'touch') {
      bird.setAttribute('role', 'button');
      bird.setAttribute('aria-label', t('stork.bird'));
      onTap(bird, () => { if (listening) flap(s); });
      // The stork is small and it moves. A touch near it, on the clouds or on the field, is for the stork too.
      alsoTap(lane, (e) => { if (listening && !bird.contains(e.target)) flap(s); });
    }
    return s;
  }

  function clearLanes() {
    for (const s of storks.values()) {
      s.lane.remove();
      s.mark.remove();
    }
    storks.clear();
  }

  /** A flap: the stork moves on to the next cloud. */
  function flap(s) {
    if (s.phase !== 'fly') return;
    s.flaps++;
    s.lane.style.setProperty('--t', String(Math.min(1, s.flaps / round.flaps)));
    s.bird.classList.remove('is-flap');
    void s.bird.offsetWidth;
    s.bird.classList.add('is-flap');
    s.clouds[s.flaps - 1]?.classList.add('is-passed');
    if (round.count) {
      // One child: Sỏi counts. More children: a note that goes up with each flap.
      if (storks.size === 1) speak(`num.${s.flaps}`);
      else instruments.piano(440 * 2 ** ((s.flaps * 2 - 9) / 12));
    } else sfx.flip();
    const phase = nextPhase(s, round);
    if (phase !== s.phase) land(s, phase);
  }

  /** The stork comes to the rice field. */
  function land(s, phase) {
    s.phase = phase;
    s.held = 0;
    s.bird.innerHTML = STORK_STAND;
    s.bird.classList.add('is-home');
    s.lane.classList.add('is-home');
    sfx.happy();
    burst(s.bird);
    if (phase === 'leg') {
      const now = performance.now();
      if (now - legSaid > LEG_TALK_MS) {
        legSaid = now;
        speak('stork.leg');
      }
    } else if (phase === 'done') {
      firstDone ||= performance.now();
    }
  }

  async function newRound() {
    if (!alive) return;
    const level = gameLevel('stork');
    const step = gameStep('stork');
    const present = frame?.players.filter((p) => p.present) || [];
    const legs = present.length > 0 && present.every((p) => legsSeen(p.pose));
    round = makeRound(level, step, Math.random, { legs, touch: mode === 'touch', last: lastFlaps });
    lastFlaps = round.flaps;
    listening = false;
    helped = false;
    firstDone = 0;
    legSaid = 0;
    swapSaid = false;
    clearLanes();
    if (mode === 'touch') laneOf(0);
    else for (const p of present) laneOf(p.id);
    screen.setInstruction(instruction());
    const intro = [];
    if (!saidIntro) {
      saidIntro = true;
      intro.push('stork.intro', { pause: 300 });
    }
    // A child that plays with touch does not wait for the end of the words.
    const my = round;
    startedAt = Infinity;
    if (mode === 'touch') listening = true;
    await speakAll([...intro, ...instruction()]);
    if (!alive || my !== round) return;
    startedAt = performance.now();
    saidAt = startedAt;
    if (mode !== 'touch') listening = true;
  }

  async function endRound(good) {
    listening = false;
    const res = await answer('stork', true, sky, ['stork.home'], good);
    if (!alive) return;
    if (res.levelUp) sfx.happy();
    await wait(300);
    newRound();
  }

  stage.onFrame((f) => {
    frame = f;
    if (!round || !alive || !listening || f.paused) return;
    const now = performance.now();
    if (mode === 'camera') {
      for (const p of f.players) {
        if (!p.present) continue;
        const s = laneOf(p.id);
        s.mark.classList.toggle('is-hidden', s.phase !== 'leg' && s.phase !== 'swap');
        s.mark.style.transform = `translate(${p.top.x - 32}px, ${Math.max(0, p.top.y - 64)}px)`;
        if (s.pose === p.pose) continue;
        const seconds = s.pose ? Math.min(0.5, (now - s.at) / 1000) : 0;
        s.pose = p.pose;
        s.at = now;
        if (s.phase === 'fly') {
          const r = flapStep(s.wing, wingHeight(p.pose));
          s.wing = r.wing;
          if (r.flap) flap(s);
        } else if (s.phase === 'leg' || s.phase === 'swap') {
          const side = oneLegOf(p.pose);
          const doing = Boolean(side) && (s.phase === 'leg' || side !== s.first);
          s.bird.classList.toggle('is-leg', doing);
          if (doing) s.side = side;
          const r = holdStep(s.held, doing, seconds, round.leg);
          s.held = r.held;
          s.mark.style.setProperty('--p', String(Math.round((s.held / round.leg) * 100)));
          if (r.done) {
            const phase = nextPhase(s, round);
            if (phase === 'swap') {
              s.first = s.side;
              s.held = 0;
              s.phase = 'swap';
              s.bird.classList.remove('is-leg');
              sfx.pop();
              if (!swapSaid) {
                swapSaid = true;
                speak('stork.swap');
              }
            } else {
              s.phase = 'done';
              s.mark.classList.add('is-hidden');
              s.bird.classList.add('is-leg');
              sfx.pop();
              burst(s.bird);
              firstDone ||= now;
            }
          } else if (s.phase === 'leg' && !doing && now - legSaid > LEG_TALK_MS * 1.5) {
            legSaid = now;
            speak('stork.leg');
          }
        }
      }
    }
    const present = mode === 'touch' ? [0] : f.players.filter((p) => p.present).map((p) => p.id);
    const done = [...storks.values()].filter((s) => s.phase === 'done').map((s) => s.id);
    if (done.length && present.every((id) => done.includes(id))) {
      endRound(!helped);
      return;
    }
    if (firstDone && now - firstDone > OTHERS_MS) {
      endRound(false);
      return;
    }
    const moving = [...storks.values()].some((s) => s.flaps > 0);
    if (!moving && !helped && now - startedAt > HELP_MS) {
      helped = true;
      saidAt = now;
      speakAll([mode === 'touch' ? 'stork.flyTouch' : 'stork.how']);
    } else if (!moving && helped && now - saidAt > REPEAT_MS) {
      saidAt = now;
      speakAll(instruction());
    }
  });

  stage.ready.then((m) => {
    if (!alive) return;
    mode = m;
    // The rice field lies on the ground.
    if (mode === 'touch') dropGround = groundUnder(sky, 0.9);
    newRound();
  });

  return () => {
    alive = false;
    dropGround();
    listening = false;
    stage.stop();
  };
}
