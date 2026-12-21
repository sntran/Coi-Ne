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
  <path d="M40 54 L10 64 M42 56 L14 70" stroke="#e0463c" stroke-width="3" stroke-linecap="round"/>
  <path d="M34 46 L16 40 L20 50 L14 56 Z" fill="#2c2424"/>
  <ellipse cx="58" cy="50" rx="28" ry="12" fill="#fff" stroke="#3b2a2a" stroke-width="2"/>
  <path d="M80 46 Q92 30 100 30" stroke="#3b2a2a" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M80 46 Q92 30 100 30" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>
  <path d="M82 42 Q87 37 90 35" stroke="var(--color, #ff7a3d)" stroke-width="7" stroke-linecap="round" fill="none"/>
  <circle cx="102" cy="29" r="8" fill="#fff" stroke="#3b2a2a" stroke-width="2"/>
  <circle cx="104" cy="27" r="1.8" fill="#3b2a2a"/>
  <path d="M108 27 L128 32 L108 33 Z" fill="#ffb238" stroke="#c97a1a" stroke-width="1.2" stroke-linejoin="round"/>
  <g class="sk-wing"><path d="M44 46 Q40 18 60 4 Q74 20 70 46 Z" fill="#fff" stroke="#3b2a2a" stroke-width="2" stroke-linejoin="round"/>
  <path d="M60 4 Q52 12 50 22 L58 20 L56 30 L64 24 Q66 12 60 4 Z" fill="#2c2424"/></g>
</svg>`;

// A stork that stands in the field. With is-leg, one leg is up.
const STAND = `<svg viewBox="0 0 130 90" aria-hidden="true">
  <path class="sk-leg-a" d="M58 58 L56 88" stroke="#e0463c" stroke-width="3" stroke-linecap="round"/>
  <path class="sk-leg-b" d="M66 58 L68 88" stroke="#e0463c" stroke-width="3" stroke-linecap="round"/>
  <path class="sk-leg-up" d="M66 58 L76 70 L64 74" stroke="#e0463c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M42 50 L30 62 L40 58 Z" fill="#2c2424"/>
  <ellipse cx="60" cy="48" rx="22" ry="13" fill="#fff" stroke="#3b2a2a" stroke-width="2" transform="rotate(-18 60 48)"/>
  <path d="M46 44 Q56 52 70 50 L52 58 Z" fill="#2c2424"/>
  <path d="M74 40 Q80 26 78 14" stroke="#3b2a2a" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M74 40 Q80 26 78 14" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>
  <path d="M76 36 Q79 31 80 27" stroke="var(--color, #ff7a3d)" stroke-width="7" stroke-linecap="round" fill="none"/>
  <circle cx="80" cy="12" r="8" fill="#fff" stroke="#3b2a2a" stroke-width="2"/>
  <circle cx="83" cy="10" r="1.8" fill="#3b2a2a"/>
  <path d="M86 10 L106 15 L86 16 Z" fill="#ffb238" stroke="#c97a1a" stroke-width="1.2" stroke-linejoin="round"/>
</svg>`;

// The rice field at the end of the sky.
const FIELD = `<svg viewBox="0 0 100 70" aria-hidden="true">
  <path d="M2 40 Q50 30 98 40 L98 68 L2 68 Z" fill="#8fd3f4"/>
  <path d="M4 46 Q50 36 96 46 L96 66 L4 66 Z" fill="#7cb87a" stroke="#4f8f5a" stroke-width="2"/>
  <g stroke="#4f8f5a" stroke-width="2.5" stroke-linecap="round">
    <path d="M14 50 V36 M14 42 L8 34 M14 42 L20 34"/><path d="M34 48 V32 M34 38 L28 30 M34 38 L40 30"/>
    <path d="M56 48 V32 M56 38 L50 30 M56 38 L62 30"/><path d="M78 50 V36 M78 42 L72 34 M78 42 L84 34"/>
  </g>
  <g fill="#ffd166"><circle cx="8" cy="33" r="2"/><circle cx="40" cy="29" r="2"/><circle cx="62" cy="29" r="2"/><circle cx="84" cy="33" r="2"/></g>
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
