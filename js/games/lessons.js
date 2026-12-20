// Game: Piano lessons (Học đàn). A path of small lessons, as in a first piano book (see
// js/logic/lessons.js). Each level is a unit, and each step is a lesson. Four kinds of lessons:
// - echo: Sỏi plays a short melody, and the child plays it back by ear.
// - song: three plays. 1: Sỏi plays each part, and the child plays it with the next key lit.
//   2: the whole song with the lit keys. 3: the child reads the colored notes, with no lit keys.
// - find: find a note on the keyboard from the black keys, with no names on the keys.
// - rhythm: Sỏi plays a rhythm on the drum, and the child plays it back.
// After 3 good rounds, the next lesson comes (the steps of the game). A wrong key only plays its
// note: Sỏi plays the part again, or the right key shines. There is no "wrong" sound.

import { t } from '../core/i18n.js';
import { speak, speakAll, stopSpeech } from '../core/speech.js';
import { instruments } from '../core/sound.js';
import { el, iconButton, answer, wait, reloadGame } from '../core/ui.js';
import { mascot, setExpression } from '../core/mascot.js';
import { gameLevel, gameStep, goodRun } from '../core/state.js';
import { midiToFreq, NOTE_COLORS, noteIndex } from '../logic/music.js';
import {
  makeRound, check, beatMs, timesOf, goodRound, checkRhythm, LESSON_COUNTS, UNIT_COUNT, PITCH,
} from '../logic/lessons.js';

// The black keys between the white keys (after C, D, F, G, and A), for the look of a piano.
const BLACK_AFTER = new Set([0, 2, 5, 7, 9]);
const INK = '#3b2a2a';

const noteName = (m) => t(`music.note.${noteIndex(m)}`);

// Stick notation for the rhythm signs, as children learn it in the Kodály way.
const SIGNS = {
  ta: `<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M20 6 V38" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></svg>`,
  'ti-ti': `<svg viewBox="0 0 56 44" aria-hidden="true"><path d="M14 38 V8 H42 V38" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  'ta-a': `<svg viewBox="0 0 56 44" aria-hidden="true"><ellipse cx="24" cy="32" rx="12" ry="8" fill="#fff" stroke="${INK}" stroke-width="5" transform="rotate(-20 24 32)"/><path d="M35 30 V4" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></svg>`,
  shh: `<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M16 6 L26 16 L16 26 L26 34 Q14 32 20 42" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
const SIGN_WORD = { ta: 'ta', 'ti-ti': 'titi', 'ta-a': 'taa', shh: 'shh' };

const DRUM = `<svg viewBox="0 0 200 200" aria-hidden="true">
  <circle cx="100" cy="100" r="94" fill="#e0463c" stroke="${INK}" stroke-width="6"/>
  ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<circle cx="${100 + Math.cos(a) * 82}" cy="${100 + Math.sin(a) * 82}" r="4" fill="#ffd166"/>`; }).join('')}
  <circle cx="100" cy="100" r="70" fill="#f5deb3" stroke="${INK}" stroke-width="5"/>
  <circle cx="100" cy="100" r="22" fill="#e8c38f"/></svg>`;

export function mount(screen) {
  const level = gameLevel('lessons');
  const step = gameStep('lessons');
  let alive = true;
  let round = null;
  let lastSong = null;
  let part = 0;
  let at = 0;
  let phase = 'wait';
  let mistakes = 0;
  let wrongInPart = 0;
  let hinting = false;
  let firstRound = true;
  // Each demo has a number. A new demo stops the demo before it.
  let demoId = 0;
  const held = new Map();
  let taps = [];
  let tapTimer = 0;

  const soi = mascot('happy', 'lessons-soi');
  const replay = iconButton('listen', 'lessons.replay', () => replayPart(), 'lessons-replay');
  const path = el('div', { class: 'lessons-path', attrs: { 'aria-hidden': 'true' } });
  const progress = el('div', { class: 'lessons-progress', attrs: { 'aria-hidden': 'true' } });
  const chips = el('div', { class: 'lessons-chips', attrs: { role: 'img', 'aria-label': t('lessons.notes') } });
  const keysBox = el('div', { class: 'lessons-keys', attrs: { role: 'group', 'aria-label': t('lessons.keys') } });
  const drum = el('button', { class: 'lessons-drum', html: DRUM, attrs: { type: 'button', 'aria-label': t('lessons.drum') } });
  const main = el('div', { class: 'lessons-main' });
  screen.stage.replaceChildren(el('div', { class: 'lessons-layout' }, [
    el('div', { class: 'lessons-top' }, [soi, el('div', { class: 'lessons-marks' }, [path, progress]), replay]),
    chips,
    main,
  ]));
  let keyNodes = new Map();

  // The lessons of the unit: done, now, and to come. The last unit shows a star at its end.
  path.replaceChildren(...Array.from({ length: LESSON_COUNTS[level - 1] }, (_, i) => el('span', {
    class: `lessons-lesson ${i < step - 1 ? 'is-done' : ''} ${i === step - 1 ? 'is-now' : ''}`,
  })));
  path.dataset.unit = `${level}/${UNIT_COUNT}`;

  function buildKeys(list, plain = false) {
    keyNodes = new Map();
    keysBox.replaceChildren();
    keysBox.classList.toggle('is-plain', plain);
    const n = list.length;
    keysBox.style.setProperty('--n', String(n));
    list.forEach((k, i) => {
      const b = el('button', { class: `lessons-key ${k.used === false ? 'is-unused' : ''}`, attrs: { type: 'button', 'aria-label': plain ? t('lessons.key') : noteName(k.m) } }, [
        el('span', { class: 'lessons-key-name', text: noteName(k.m) }),
      ]);
      b.style.setProperty('--key', NOTE_COLORS[noteIndex(k.m)]);
      b.dataset.midi = String(k.m);
      b.addEventListener('pointerdown', (e) => {
        b.setPointerCapture?.(e.pointerId);
        press(e.pointerId, k.m);
      });
      const up = (e) => release(e.pointerId);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', up);
      keysBox.append(b);
      keyNodes.set(k.m, b);
      // A black key after this white key, if the next white key is in the view.
      if (i < n - 1 && BLACK_AFTER.has(k.m % 12)) {
        const black = el('span', { class: 'lessons-black', attrs: { 'aria-hidden': 'true' } });
        black.style.left = `${((i + 1) / n) * 100}%`;
        keysBox.append(black);
      }
    });
    main.replaceChildren(keysBox);
  }

  function buildProgress(count) {
    progress.replaceChildren(...Array.from({ length: count }, (_, i) => el('span', { class: `lessons-step ${i < part ? 'is-done' : ''} ${i === part ? 'is-now' : ''}` })));
  }

  function noteChips(notes, show) {
    chips.replaceChildren(...notes.map((n) => {
      const c = el('span', { class: `lessons-chip ${n.len >= 4 ? 'is-whole' : n.len >= 2 ? 'is-long' : n.len < 1 ? 'is-short' : ''}` });
      c.style.setProperty('--key', NOTE_COLORS[noteIndex(n.m)]);
      if (show) {
        c.classList.add('is-shown');
        c.textContent = noteName(n.m);
      }
      return c;
    }));
  }

  function light(node, ms) {
    if (!node) return;
    node.classList.add('is-on');
    setTimeout(() => node.classList.remove('is-on'), ms);
  }

  function glow() {
    keyNodes.forEach((k) => k.classList.remove('is-next'));
    if (phase !== 'play') return;
    if (round.type === 'find') {
      if (hinting) round.views[part].targets.forEach((m) => keyNodes.get(m)?.classList.add('is-next'));
      return;
    }
    const n = round.parts?.[part]?.[at];
    if (!n) return;
    // With the lit keys, the next key always shines. Else only after a mistake.
    const lit = round.mode === 'learn' || round.mode === 'play';
    if (lit || hinting) keyNodes.get(n.m)?.classList.add('is-next');
  }

  function setPhase(p) {
    phase = p;
    keysBox.dataset.phase = p;
    drum.dataset.phase = p;
    let expect = '';
    if (p === 'play' && round.type === 'find') expect = round.views[part].targets.join(',');
    else if (p === 'play' && round.parts?.[part]?.[at]) expect = String(round.parts[part][at].m);
    keysBox.dataset.expect = expect;
    glow();
  }

  /** Sỏi plays the notes. Returns false when a new demo or the end of the game stops it. */
  async function demo(notes, onNote) {
    const id = ++demoId;
    const beat = beatMs(round.type);
    const { times, total } = timesOf(notes, beat);
    setExpression(soi, 'curious');
    const start = performance.now();
    for (let i = 0; i < notes.length; i++) {
      const delay = start + times[i] - performance.now();
      if (delay > 0) await wait(delay);
      if (!alive || id !== demoId) return false;
      const ms = Math.max(160, notes[i].len * beat * 0.9);
      const h = instruments.key('piano', midiToFreq(notes[i].m));
      setTimeout(() => h.stop(), ms);
      light(keyNodes.get(notes[i].m), ms);
      onNote?.(i);
    }
    await wait(Math.max(0, start + total - performance.now()));
    if (!alive || id !== demoId) return false;
    setExpression(soi, 'happy');
    return true;
  }

  const chipFlash = (i) => {
    const c = chips.children[i];
    c?.classList.add('is-playing');
    setTimeout(() => c?.classList.remove('is-playing'), 300);
  };

  // Echo and song lessons ------------------------------------------------------------------------

  /** Start a part. Sỏi plays it first in an echo and in the first play of a song. */
  async function playPart(words = [], again = false) {
    setPhase('listen');
    at = 0;
    if (!again) {
      wrongInPart = 0;
      hinting = false;
    }
    buildProgress(round.parts.length);
    noteChips(round.parts[part], round.type !== 'echo');
    if (words.length) await speakAll(words);
    if (!alive) return;
    const listen = round.mode === 'echo' || round.mode === 'learn' || again;
    if (listen && !(await demo(round.parts[part], chipFlash))) return;
    setPhase('play');
    screen.setInstruction([round.mode === 'read' ? 'lessons.modeRead' : round.type === 'echo' ? 'lessons.yourTurn' : 'lessons.shine']);
    if (part === 0 && firstRound && round.type === 'echo') speak('lessons.yourTurn');
  }

  async function tapKey(m) {
    const notes = round.parts[part];
    const r = check(notes, at, m);
    if (r === 'wrong') {
      // A wrong key only plays its note. No "wrong" sound.
      mistakes += 1;
      wrongInPart += 1;
      if (round.mode === 'echo') {
        // Listen again from the start of the melody. After the second mistake, the keys shine.
        setPhase('wait');
        hinting = wrongInPart >= 2;
        await wait(500);
        if (!alive) return;
        await speak('lessons.again');
        if (!alive) return;
        await playPart([], true);
      } else if (round.mode === 'read') {
        // Reading: the right key shines until the child plays it.
        hinting = true;
        glow();
      } else if (wrongInPart === 2) {
        speak('lessons.shine');
      }
      return;
    }
    const chip = chips.children[at];
    chip?.classList.add('is-shown', 'is-hit');
    if (chip) chip.textContent = noteName(m);
    at += 1;
    if (round.mode === 'read') hinting = false;
    if (r === 'right') {
      setPhase('play');
      return;
    }
    // The end of the part.
    setPhase('wait');
    part += 1;
    buildProgress(round.parts.length);
    if (part < round.parts.length) {
      await wait(round.mode === 'echo' || round.mode === 'learn' ? 450 : 250);
      if (!alive) return;
      // A kind word after each echo, and after every second part of a song that the child learns.
      const words = round.mode === 'echo' || (round.mode === 'learn' && part % 2 === 0) ? ['lessons.nice'] : [];
      await playPart(words);
      return;
    }
    await finish();
  }

  // Find lessons ---------------------------------------------------------------------------------

  async function showView(words = []) {
    setPhase('wait');
    wrongInPart = 0;
    hinting = false;
    const v = round.views[part];
    buildKeys(v.keys.map((m) => ({ m })), true);
    buildProgress(round.views.length);
    chips.replaceChildren();
    if (words.length) await speakAll(words);
    if (!alive) return;
    setPhase('play');
    screen.setInstruction([`lessons.find.${v.name}`]);
  }

  async function tapFind(m) {
    const v = round.views[part];
    if (m % 12 !== PITCH[v.name]) {
      mistakes += 1;
      wrongInPart += 1;
      if (wrongInPart === 2) {
        hinting = true;
        glow();
        speak(`lessons.find.${v.name}`);
      }
      return;
    }
    setPhase('wait');
    keyNodes.get(m)?.classList.add('is-found');
    await speak(`music.note.${noteIndex(m)}`);
    if (!alive) return;
    part += 1;
    if (part < round.views.length) {
      await wait(300);
      if (!alive) return;
      // A word only when the note to find changes.
      const next = round.views[part].name;
      await showView(next !== v.name ? [`lessons.where.${next}`] : []);
      return;
    }
    buildProgress(round.views.length);
    await finish();
  }

  // Rhythm lessons -------------------------------------------------------------------------------

  function rhythmChips(rh) {
    chips.replaceChildren(...rh.signs.map((s) => el('span', { class: `lessons-sign sign-${SIGN_WORD[s]}`, html: SIGNS[s] }, [
      el('span', { class: 'lessons-sign-word', text: t(`lessons.sym.${SIGN_WORD[s]}`) }),
    ])));
  }

  // The sign of each tap of a rhythm, to light the signs while the child plays.
  function tapSigns(rh) {
    const out = [];
    rh.signs.forEach((s, i) => { if (s === 'ti-ti') out.push(i, i); else if (s !== 'shh') out.push(i); });
    return out;
  }

  async function playRhythm(words = [], again = false) {
    setPhase('listen');
    clearTimeout(tapTimer);
    taps = [];
    if (!again) wrongInPart = 0;
    const rh = round.rhythms[part];
    buildProgress(round.rhythms.length);
    rhythmChips(rh);
    drum.dataset.rhythm = JSON.stringify(rh.onsets);
    drum.dataset.beat = String(beatMs('rhythm'));
    if (words.length) await speakAll(words);
    if (!alive) return;
    const id = ++demoId;
    const beat = beatMs('rhythm');
    const signOf = tapSigns(rh);
    setExpression(soi, 'curious');
    const start = performance.now();
    for (let i = 0; i < rh.onsets.length; i++) {
      const delay = start + rh.onsets[i] * beat - performance.now();
      if (delay > 0) await wait(delay);
      if (!alive || id !== demoId) return;
      instruments.drum();
      light(drum, 150);
      chipFlash(signOf[i]);
    }
    await wait(Math.max(0, start + rh.total * beat - performance.now()));
    if (!alive || id !== demoId) return;
    setExpression(soi, 'happy');
    setPhase('play');
    screen.setInstruction(['lessons.yourDrum']);
    if (part === 0 && firstRound) speak('lessons.yourDrum');
  }

  function tapDrum() {
    instruments.drum();
    light(drum, 150);
    if (phase !== 'play') return;
    const rh = round.rhythms[part];
    taps.push(performance.now());
    chips.children[tapSigns(rh)[taps.length - 1]]?.classList.add('is-hit');
    clearTimeout(tapTimer);
    // Check when the child played all the taps, or stopped for some time.
    if (taps.length >= rh.onsets.length) tapTimer = setTimeout(judgeRhythm, 250);
    else tapTimer = setTimeout(judgeRhythm, 2200);
  }

  async function judgeRhythm() {
    if (phase !== 'play' || !alive) return;
    const rh = round.rhythms[part];
    setPhase('wait');
    if (checkRhythm(rh.onsets, taps, beatMs('rhythm'))) {
      [...chips.children].forEach((c) => c.classList.add('is-good'));
      part += 1;
      if (part < round.rhythms.length) {
        await wait(400);
        if (alive) playRhythm(['lessons.nice']);
        return;
      }
      buildProgress(round.rhythms.length);
      await finish();
      return;
    }
    mistakes += 1;
    wrongInPart += 1;
    [...chips.children].forEach((c) => c.classList.remove('is-hit'));
    await wait(400);
    if (!alive) return;
    if (wrongInPart >= 3) {
      // Not again and again: the next rhythm comes.
      part += 1;
      if (part < round.rhythms.length) {
        playRhythm(['lessons.moveOn']);
        return;
      }
      await finish();
      return;
    }
    playRhythm(['lessons.again'], true);
  }

  drum.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    tapDrum();
  });

  // All lessons ----------------------------------------------------------------------------------

  async function replayPart() {
    if (!round || phase === 'wait') return;
    stopSpeech();
    if (round.type === 'rhythm') return playRhythm([], true);
    if (round.type === 'find') return speak(`lessons.find.${round.views[part].name}`);
    // In the reading play, the replay plays the part, and the child plays it after.
    await playPart([], true);
  }

  function press(id, m) {
    release(id);
    const h = instruments.key('piano', midiToFreq(m));
    keyNodes.get(m)?.classList.add('is-on');
    held.set(id, { h, m });
    // A key that the child holds stops after some time, as a piano note does.
    setTimeout(() => { if (held.get(id)?.h === h) release(id); }, 1500);
    if (phase !== 'play') return;
    if (round.type === 'find') tapFind(m);
    else tapKey(m);
  }

  function release(id) {
    const a = held.get(id);
    if (!a) return;
    held.delete(id);
    a.h.stop();
    if (![...held.values()].some((o) => o.m === a.m)) keyNodes.get(a.m)?.classList.remove('is-on');
  }

  async function finish() {
    setPhase('wait');
    setExpression(soi, 'happy');
    if (round.type === 'song' && round.mode === 'learn') {
      await wait(400);
      if (!alive) return;
      await speak('lessons.wholeSong');
      if (!alive) return;
      chips.replaceChildren();
      if (!(await demo(round.parts.flat()))) return;
    }
    if (!alive) return;
    const count = round.parts?.length || round.views?.length || round.rhythms.length;
    const res = await answer('lessons', true, main, [], goodRound(mistakes, count, round.mode));
    if (!alive) return;
    // A new lesson or a new unit: open the game again, so that the path shows it.
    if (res.levelUp || gameStep('lessons') !== step || gameLevel('lessons') !== level) return reloadGame();
    await wait(400);
    if (alive) start();
  }

  function start() {
    round = makeRound(level, step, Math.random, goodRun('lessons'), { last: lastSong });
    lastSong = round.song || null;
    part = 0;
    mistakes = 0;
    const intro = firstRound || goodRun('lessons') === 0;
    if (round.type === 'find') {
      chips.replaceChildren();
      showView(intro ? ['lessons.introFind', `lessons.find.${round.views[0].name}`] : [`lessons.where.${round.views[0].name}`])
        .then(() => { firstRound = false; });
      return;
    }
    if (round.type === 'rhythm') {
      main.replaceChildren(drum);
      const signs = round.rhythms.flatMap((r) => r.signs);
      const words = intro ? ['lessons.introRhythm', ...(signs.includes('ta-a') ? ['lessons.long'] : []), ...(signs.includes('shh') ? ['lessons.rest'] : [])] : [];
      playRhythm(words).then(() => { firstRound = false; });
      return;
    }
    buildKeys(round.keys);
    const words = [];
    if (round.type === 'echo') {
      if (intro) words.push('lessons.introEcho', `lessons.say.${round.lesson.say}`);
    } else {
      const song = { key: `lessons.song.${round.song}` };
      if (round.type === 'review') words.push({ key: 'lessons.review', params: { song } });
      else if (round.mode === 'learn') words.push({ key: 'lessons.introSong', params: { song } });
      if (round.mode === 'play') words.push('lessons.modePlay');
      if (round.mode === 'read') words.push('lessons.modeRead');
    }
    screen.setInstruction(words.length ? words : ['lessons.introEcho']);
    (async () => {
      if (round.mode === 'play') {
        // The second play: Sỏi plays the whole song first, and then the child plays all of it.
        buildProgress(round.parts.length);
        if (words.length) await speakAll(words);
        if (!alive) return;
        noteChips([], false);
        if (!(await demo(round.parts.flat()))) return;
        await playPart();
      } else {
        await playPart(words);
      }
      firstRound = false;
    })();
  }

  start();
  return () => {
    alive = false;
    demoId += 1;
    clearTimeout(tapTimer);
    for (const id of [...held.keys()]) release(id);
  };
}
