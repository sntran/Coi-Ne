// Move game: Con cò bay (Fly like a stork). Each child flaps the arms as wings, and the stork of the
// child flies over the sky to the rice field. Then the child stands on one leg, as a stork does. At
// higher levels Sỏi says the number of flaps and counts them, and the child changes legs. With no
// camera, a tap on the stork is a flap. The rules are in js/logic/stork.js.

import { t } from '../core/i18n.js';
import { speak, speakAll } from '../core/speech.js';
import { sfx, instruments } from '../core/sound.js';
import { el, onTap, answer, burst, wait } from '../core/ui.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { PLAYER_COLORS, legsSeen, oneLegOf, holdStep } from '../logic/body.js';
import { makeRound, wingHeight, flapStep, nextPhase } from '../logic/stork.js';

// When nobody flaps after this time, Sỏi shows how.
const HELP_MS = 6000;
const REPEAT_MS = 12000;
// When one stork is home, the others have this time. Then the round ends.
const OTHERS_MS = 12000;
// Sỏi says the leg instruction again after this time.
const LEG_TALK_MS = 6000;

// A stork that flies to the right. The wing moves at each flap.
const FLY = `<svg viewBox="0 0 130 90" aria-hidden="true">
  <path d="M38 56 L10 65 M41 59 L14 72" stroke="#ff8a5c" stroke-width="4" stroke-linecap="round"/>
  <path d="M34 48 Q18 38 10 42 Q16 47 10 52 Q18 54 16 60 Q28 60 36 54 Z" fill="#4f3540"/>
  <path d="M78 48 Q90 32 98 32" stroke="#4f3540" stroke-width="14" stroke-linecap="round" fill="none"/>
  <ellipse cx="57" cy="51" rx="29" ry="15" fill="#fff" stroke="#4f3540" stroke-width="2"/><path d="M32 56 Q56 70 82 54 Q72 65 57 65 Q40 65 32 56 Z" fill="#dfe8f4"/>
  <path d="M76 49 Q90 32 98 32" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M81 45 Q86 39 90 36" stroke="var(--color, #ff7a3d)" stroke-width="11" stroke-linecap="butt" fill="none"/>
  <path d="M110 25 L129 32 L110 35 Z" fill="#ffb238" stroke="#4f3540" stroke-width="1.6" stroke-linejoin="round"/>
  <circle cx="102" cy="29" r="11" fill="#fff" stroke="#4f3540" stroke-width="2"/><path d="M97 19 q-2 -7 -8 -7 M101 18 q0 -7 -5 -9" fill="none" stroke="#4f3540" stroke-width="2.4" stroke-linecap="round"/>
  <ellipse cx="106" cy="28" rx="2.5" ry="3.2" fill="#4f3540"/><circle cx="105.2" cy="26.8" r="1.1" fill="#fff"/><ellipse cx="102" cy="33.5" rx="3" ry="1.9" fill="#ff8f9f" opacity="0.8"/>
  <g class="sk-wing"><path d="M42 48 Q34 18 56 3 Q78 18 72 48 Q58 56 42 48 Z" fill="#fff" stroke="#4f3540" stroke-width="2" stroke-linejoin="round"/>
  <path d="M56 3 Q42 13 40.5 27 Q46 22 49 27 Q53 20 57 26 Q62 19 65 25 Q69 21 73 25 Q71 12 56 3 Z" fill="#4f3540"/></g>
</svg>`;

// A stork that stands in the field. With is-leg, one leg is up.
const STAND = `<svg viewBox="0 0 130 90" aria-hidden="true">
  <g stroke="#ff8a5c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"><path class="sk-leg-a" d="M56 58 L55 86 H61"/>
  <path class="sk-leg-b" d="M66 58 L67 86 H73"/>
  <path class="sk-leg-up" d="M66 58 L77 70 L65 75"/></g>
  <path d="M42 50 Q30 54 26 64 Q34 62 34 68 Q42 62 46 56 Z" fill="#4f3540"/>
  <path d="M73 42 Q80 30 77 20" stroke="#4f3540" stroke-width="14" stroke-linecap="round" fill="none"/>
  <ellipse cx="59" cy="49" rx="24" ry="15" fill="#fff" stroke="#4f3540" stroke-width="2" transform="rotate(-18 59 49)"/>
  <path d="M42 51 Q54 38 70 44 Q68 56 52 60 Q44 58 42 51 Z" fill="#fff" stroke="#4f3540" stroke-width="1.8"/><path d="M42 51 Q46 62 58 58.5 Q50 58 51 53 Q45 55 42 51 Z" fill="#4f3540"/>
  <path d="M72 43 Q80 30 77 20" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M74 38 Q78 32 78 27" stroke="var(--color, #ff7a3d)" stroke-width="11" stroke-linecap="butt" fill="none"/>
  <path d="M88 10 L107 17 L88 20 Z" fill="#ffb238" stroke="#4f3540" stroke-width="1.6" stroke-linejoin="round"/>
  <circle cx="80" cy="14" r="11" fill="#fff" stroke="#4f3540" stroke-width="2"/><path d="M75 4 q-2 -7 -8 -7 M79 3 q0 -7 -5 -9" fill="none" stroke="#4f3540" stroke-width="2.4" stroke-linecap="round"/>
  <ellipse cx="84" cy="13" rx="2.5" ry="3.2" fill="#4f3540"/><circle cx="83.2" cy="11.8" r="1.1" fill="#fff"/><ellipse cx="80" cy="18.5" rx="3" ry="1.9" fill="#ff8f9f" opacity="0.8"/>
</svg>`;

// The rice field at the end of the sky.
const FIELD = `<svg viewBox="0 0 100 70" aria-hidden="true">
  <path d="M2 48 Q2 36 16 37 Q50 28 84 37 Q98 36 98 48 V60 Q98 68 90 68 H10 Q2 68 2 60 Z" fill="#8ad6fb"/>
  <path d="M5 52 Q5 43 16 43 Q50 36 84 43 Q95 43 95 52 V58 Q95 65 87 65 H13 Q5 65 5 58 Z" fill="#8ddb7e"/><path d="M8 58 Q50 50 92 58" fill="none" stroke="#6cc06a" stroke-width="3" stroke-linecap="round"/>
  <g stroke="#4fae5c" stroke-width="3" stroke-linecap="round">
    <path d="M14 52 V37 M14 44 L8 35 M14 44 L20 35"/><path d="M34 50 V33 M34 40 L28 31 M34 40 L40 31"/>
    <path d="M56 50 V33 M56 40 L50 31 M56 40 L62 31"/><path d="M78 52 V37 M78 44 L72 35 M78 44 L84 35"/>
  </g>
  <g fill="#ffd166"><circle cx="8" cy="33" r="3"/><circle cx="20" cy="33" r="3"/><circle cx="28" cy="29" r="3"/><circle cx="40" cy="29" r="3"/><circle cx="50" cy="29" r="3"/><circle cx="62" cy="29" r="3"/><circle cx="72" cy="33" r="3"/><circle cx="84" cy="33" r="3"/></g>
</svg>`;

let saidIntro = false;

export function mount(screen) {
  const stage = bodyStage(screen);
  const sky = el('div', { class: 'sk-sky' });
  const marks = el('div', { class: 'mv-marks', attrs: { 'aria-hidden': 'true' } });
  stage.layer.append(sky, marks);

  let alive = true;
  let mode = 'setup';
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
    const bird = el('div', { class: 'sk-stork', html: FLY });
    bird.style.setProperty('--color', color);
    const clouds = [];
    if (round.count) {
      for (let i = 1; i <= round.flaps; i++) {
        const c = el('span', { class: 'sk-cloud', text: String(i) });
        c.style.setProperty('--at', String(i / round.flaps));
        clouds.push(c);
      }
    }
    const lane = el('div', { class: clouds.length ? 'sk-lane has-clouds' : 'sk-lane' }, [el('div', { class: 'sk-path' }), ...clouds, el('div', { class: 'sk-field', html: FIELD }), bird]);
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
    s.bird.innerHTML = STAND;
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
    await speakAll([...intro, ...instruction()]);
    if (!alive) return;
    startedAt = performance.now();
    saidAt = startedAt;
    listening = true;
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
    newRound();
  });

  return () => {
    alive = false;
    listening = false;
    stage.stop();
  };
}
