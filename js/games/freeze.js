// Move game: Bé làm tượng (Freeze like a statue). The music plays and the children dance. When the
// music stops, each child stands still like a statue. A ring over each child fills while the child
// stands still. At higher levels Sỏi asks for a shape, for example both hands up. With no camera, the
// pictures dance, and the child taps the picture with the shape. The rules are in js/logic/freeze.js.

import { t, getLang, otherLang } from '../core/i18n.js';
import { speak, speakAll, stopSpeech } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, answer, burst, wait } from '../core/ui.js';
import { mascot, setExpression } from '../core/mascot.js';
import { gameLevel, gameStep } from '../core/state.js';
import { bodyStage } from '../core/bodystage.js';
import { puppet, KIDS, FIGURE_WIDE_BOX } from '../core/puppet.js';
import { startDance } from '../core/dance.js';
import { legsSeen, motionOf, holdStep } from '../logic/body.js';
import { makeRound, touchChoices, doesShape, allStill, STILL, MOVING } from '../logic/freeze.js';

// When nobody is a statue after this time, the picture shows and Sỏi says the shape again.
const HELP_MS = 6000;
// When nobody is a statue after this time, the music plays again for the same statue.
const AGAIN_MS = 20000;
// When one child is a statue, the others have this time. Then the round ends.
const OTHERS_MS = 8000;
// Sỏi asks a child that moves to stand still, but not more often than this.
const STILL_TALK_MS = 4000;
// The time between two poses that give the speed of a body.
const LOOK_MS = 60;
// With touch, the music plays for a shorter time.
const TOUCH_DANCE_MS = 4000;

let saidIntro = false;

/** A card with a child in a statue shape. */
function shapeCard(shape, className = 'fz-card', look = 'ti') {
  const child = puppet({ look, box: FIGURE_WIDE_BOX, pose: shape || 'down' });
  child.to(shape || 'down', true);
  const card = el('div', { class: `bp-card ${className}`, dataset: { shape: shape || '' } }, [child.node]);
  card.child = child;
  return card;
}

export function mount(screen) {
  const lang = getLang();
  const stage = bodyStage(screen);
  const cards = el('div', { class: 'bp-cards fz-cards is-hidden' });
  const choices = el('div', { class: 'fz-choices' });
  const marks = el('div', { class: 'mv-marks fz-marks', attrs: { 'aria-hidden': 'true' } });
  const center = el('div', { class: 'fz-center' });
  const soi = mascot('happy', 'fz-soi');
  stage.layer.append(cards, choices, marks, center, soi);

  let alive = true;
  let mode = 'setup';
  let round = null;
  let last = '';
  let phase = 'idle';
  let music = null;
  let tune = 0;
  let danceLeft = 0;
  let freezeAt = 0;
  let firstDone = 0;
  let helped = false;
  let stillSaid = 0;
  let wrongs = 0;
  let frame = null;
  const kids = new Map();

  const sayLang = () => (round?.other ? otherLang(lang) : lang);

  function instruction() {
    if (!round.shape) return [{ key: 'freeze.stop' }];
    const items = [{ key: `freeze.shape.${round.shape}`, lang: sayLang() }];
    if (mode === 'touch') items.push({ pause: 250 }, 'freeze.tap');
    return items;
  }

  function startMusic() {
    music?.stop();
    music = startDance(tune);
    soi.classList.add('is-dancing');
    setExpression(soi, 'happy');
    choices.classList.add('is-dancing');
    for (const card of choices.children) card.child.dance(true);
  }

  function stopMusic() {
    music?.stop();
    music = null;
    soi.classList.remove('is-dancing');
    choices.classList.remove('is-dancing');
    // The music stops: each child in the pictures becomes a statue.
    for (const card of choices.children) card.child.to(card.dataset.shape, true);
  }

  /** The ring and the music note over a child. */
  function markOf(id, color) {
    let k = kids.get(id);
    if (!k) {
      const node = el('div', { class: 'mv-mark', html: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" class="mv-ring-back"/><circle cx="32" cy="32" r="27" class="mv-ring" pathLength="100"/><path class="mv-note" d="M26 44 a6 5 0 1 1 0 -0.1 Z M31 44 V20 L44 16 V24 L31 28"/></svg>' });
      node.style.setProperty('--color', color);
      marks.append(node);
      k = { node, pose: null, at: 0, speed: 0, held: 0, done: false };
      kids.set(id, k);
    }
    return k;
  }

  function resetKids() {
    for (const k of kids.values()) {
      k.held = 0;
      k.done = false;
      k.node.classList.remove('is-done');
      k.node.style.setProperty('--p', '0');
    }
  }

  /** A burst of stars over the head of a child. */
  function cheer(player) {
    const spot = el('div', { class: 'bp-cheer' });
    spot.style.transform = `translate(${player.top.x}px, ${player.top.y}px)`;
    stage.layer.append(spot);
    burst(spot);
    setTimeout(() => spot.remove(), 900);
  }

  async function newRound() {
    if (!alive) return;
    const level = gameLevel('freeze');
    const step = gameStep('freeze');
    const present = frame?.players.filter((p) => p.present) || [];
    const legs = present.length > 0 && present.every((p) => legsSeen(p.pose));
    round = makeRound(level, step, Math.random, { legs, last, touch: mode === 'touch' });
    last = round.shape || '';
    tune = (tune + 1) % 3;
    helped = false;
    wrongs = 0;
    firstDone = 0;
    resetKids();
    cards.replaceChildren(...(round.shape ? [shapeCard(round.shape)] : []));
    cards.classList.add('is-hidden');
    if (mode === 'touch') {
      choices.replaceChildren(...touchChoices(level, round.shape, Math.random).map((s, i) => {
        const card = shapeCard(s, 'fz-choice', KIDS[i % KIDS.length]);
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', t(`freeze.name.${s}`));
        onTap(card, () => tapChoice(s, card));
        return card;
      }));
    }
    const how = mode === 'touch' ? 'freeze.introTouch' : 'freeze.intro';
    screen.setInstruction([how]);
    phase = 'intro';
    const intro = [];
    if (!saidIntro) {
      saidIntro = true;
      intro.push(how, { pause: 300 });
    }
    if (round.other) intro.push({ key: 'body.other', lang }, { pause: 300 });
    intro.push('freeze.dance');
    await speakAll(intro);
    if (!alive) return;
    dance(mode === 'touch' ? Math.min(round.danceMs, TOUCH_DANCE_MS) : round.danceMs);
  }

  function dance(ms) {
    phase = 'dance';
    danceLeft = ms;
    startMusic();
  }

  async function freeze() {
    stopMusic();
    phase = 'freeze';
    freezeAt = performance.now();
    stillSaid = freezeAt;
    setExpression(soi, 'surprised');
    sfx.down();
    // With touch, the card is not necessary: the child chooses from the pictures.
    if (round.picture === 'now' && round.shape && mode === 'camera') cards.classList.remove('is-hidden');
    screen.setInstruction(instruction());
    await speakAll(instruction());
  }

  /** Praise: the shape in both languages, as in the body game. */
  function praise() {
    if (!round.shape) return ['freeze.good'];
    return ['freeze.good', { pause: 250 }, { key: `freeze.name.${round.shape}`, lang }, { pause: 150 },
      { key: `freeze.name.${round.shape}`, lang: otherLang(lang) }];
  }

  async function endRound(good, at = null) {
    phase = 'end';
    setExpression(soi, 'happy');
    const anchor = at || (round.shape && !cards.classList.contains('is-hidden') ? cards : center);
    const res = await answer('freeze', true, anchor, praise(), good);
    if (!alive) return;
    if (res.levelUp) sfx.happy();
    await wait(300);
    newRound();
  }

  /** With touch: the right picture moves to call the child, and Sỏi says the shape again. */
  function choiceHelp() {
    helped = true;
    choices.querySelector(`.fz-choice[data-shape="${round.shape}"]`)?.classList.add('is-help');
    speakAll(['body.look', { pause: 200 }, ...instruction()]);
  }

  // With touch: tap the picture with the shape, after the music stops.
  async function tapChoice(shape, node) {
    if (phase !== 'freeze') return;
    if (shape !== round.shape) {
      wrongs++;
      phase = 'wait';
      await answer('freeze', false, node);
      if (!alive) return;
      phase = 'freeze';
      if (wrongs >= 2 && !helped) choiceHelp();
      return;
    }
    node.classList.add('is-right');
    node.child.play('cheer');
    endRound(wrongs === 0 && !helped, node);
  }

  stage.onFrame((f) => {
    frame = f;
    if (!round || !alive) return;
    // While the game waits for the children, the music waits too.
    if (f.paused) {
      if (music) stopMusic();
      return;
    }
    if (phase === 'dance') {
      if (!music) startMusic();
      danceLeft -= f.dt * 1000;
      if (danceLeft <= 0) freeze();
    }
    if (mode !== 'camera') {
      if (phase === 'freeze' && !helped && performance.now() - freezeAt > HELP_MS) choiceHelp();
      return;
    }
    const now = performance.now();
    const present = f.players.filter((p) => p.present);
    const ids = new Set(f.players.map((p) => p.id));
    for (const [id, k] of kids) if (!ids.has(id)) k.node.classList.add('is-hidden');
    for (const p of f.players) {
      const k = markOf(p.id, p.color);
      k.node.classList.toggle('is-hidden', !p.present);
      k.node.style.transform = `translate(${p.top.x - 32}px, ${Math.max(0, p.top.y - 64)}px)`;
      // The speed of the body needs a short time between two poses.
      if (!p.present || k.pose === p.pose || (k.pose && now - k.at < LOOK_MS)) continue;
      const seconds = k.pose ? Math.min(0.5, (now - k.at) / 1000) : 0;
      const speed = motionOf(k.pose, p.pose, seconds);
      k.speed = k.pose ? k.speed * 0.5 + speed * 0.5 : 0;
      k.pose = p.pose;
      k.at = now;
      k.node.classList.toggle('is-dance', phase === 'dance' && k.speed > 0.8);
      k.node.classList.toggle('is-freeze', phase === 'freeze' || phase === 'end');
      if (phase !== 'freeze' || k.done) continue;
      const doing = k.speed < STILL && (!round.shape || doesShape(p.pose, round.shape));
      const r = holdStep(k.held, doing, seconds, round.hold);
      k.held = r.held;
      k.node.style.setProperty('--p', String(Math.round((k.held / round.hold) * 100)));
      if (r.done) {
        k.done = true;
        k.node.classList.add('is-done');
        sfx.pop();
        cheer(p);
        firstDone ||= now;
      } else if (k.speed > MOVING && now - stillSaid > STILL_TALK_MS) {
        stillSaid = now;
        speak('freeze.still');
      }
    }
    if (phase !== 'freeze') return;
    const done = new Set([...kids.entries()].filter(([, k]) => k.done).map(([id]) => id));
    if (allStill(done, present.map((p) => p.id))) {
      endRound(!helped);
      return;
    }
    if (firstDone && now - firstDone > OTHERS_MS) {
      endRound(false);
      return;
    }
    if (!firstDone && !helped && round.shape && now - freezeAt > HELP_MS) {
      helped = true;
      cards.classList.remove('is-hidden');
      cards.classList.add('is-help');
      speakAll(['body.look', { pause: 200 }, ...instruction()]);
    }
    if (!firstDone && now - freezeAt > AGAIN_MS) {
      // Nobody could stand still: dance again, and then try the same statue.
      resetKids();
      cards.classList.add('is-hidden');
      phase = 'intro';
      stopSpeech();
      speak('freeze.again').then(() => { if (alive && phase === 'intro') dance(round.danceMs); });
    }
  });

  stage.ready.then((m) => {
    if (!alive) return;
    mode = m;
    choices.classList.toggle('is-shown', mode === 'touch');
    newRound();
  });

  return () => {
    alive = false;
    stopMusic();
    stage.stop();
  };
}
