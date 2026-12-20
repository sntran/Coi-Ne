// Game: Piano lessons (Học đàn). Sỏi plays, the child listens, and then the child plays.
// Levels 1 to 3 are echo games in the Kodály order: Sol and Mi, then La, then the five notes
// Đô Rê Mi Sol La. Levels 4 and 5 are songs in the Suzuki way: the child learns a song part by
// part by ear, and the next key shines. At the end, Sỏi plays the whole song.
// A wrong key only plays its note. Sỏi plays the part again, and then the right key shines.

import { t } from '../core/i18n.js';
import { speak, speakAll, stopSpeech } from '../core/speech.js';
import { instruments } from '../core/sound.js';
import { el, iconButton, answer, wait, reloadGame } from '../core/ui.js';
import { mascot, setExpression } from '../core/mascot.js';
import { gameLevel } from '../core/state.js';
import { midiToFreq, NOTE_COLORS, noteIndex } from '../logic/music.js';
import { makeRound, check, beatMs, timesOf, goodRound, levelOf } from '../logic/lessons.js';

// The black keys between the white keys (after C, D, F, G, and A), only for the look of a piano.
const BLACK_AFTER = new Set([0, 2, 5, 7, 9]);

const noteName = (m) => t(`music.note.${noteIndex(m)}`);

export function mount(screen) {
  const level = levelOf(gameLevel('lessons'));
  let alive = true;
  let round = null;
  let lastSong = null;
  let part = 0;
  let at = 0;
  let phase = 'listen';
  let mistakes = 0;
  let wrongInPart = 0;
  let hinting = false;
  let firstRound = true;
  // Each demo has a number. A new demo stops the demo before it.
  let demoId = 0;
  const held = new Map();

  const soi = mascot('happy', 'lessons-soi');
  const replay = iconButton('listen', 'lessons.replay', () => replayPart(), 'lessons-replay');
  const progress = el('div', { class: 'lessons-progress', attrs: { 'aria-hidden': 'true' } });
  const chips = el('div', { class: 'lessons-chips', attrs: { role: 'img', 'aria-label': t('lessons.notes') } });
  const keysBox = el('div', { class: 'lessons-keys', attrs: { role: 'group', 'aria-label': t('lessons.keys') } });
  screen.stage.replaceChildren(el('div', { class: 'lessons-layout' }, [
    el('div', { class: 'lessons-top' }, [soi, progress, replay]),
    chips,
    keysBox,
  ]));
  let keyNodes = new Map();

  function buildKeys() {
    keyNodes = new Map();
    keysBox.replaceChildren();
    const n = round.keys.length;
    keysBox.style.setProperty('--n', String(n));
    round.keys.forEach((k, i) => {
      const ni = noteIndex(k.m);
      const b = el('button', { class: `lessons-key ${k.used ? '' : 'is-unused'}`, attrs: { type: 'button', 'aria-label': noteName(k.m) } }, [
        el('span', { class: 'lessons-key-name', text: noteName(k.m) }),
      ]);
      b.style.setProperty('--key', NOTE_COLORS[ni]);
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
  }

  function buildProgress() {
    progress.replaceChildren(...round.parts.map((_, i) => el('span', { class: `lessons-step ${i < part ? 'is-done' : ''} ${i === part ? 'is-now' : ''}` })));
  }

  function buildChips(show) {
    chips.replaceChildren(...round.parts[part].map((n) => {
      const c = el('span', { class: `lessons-chip ${n.len >= 4 ? 'is-whole' : n.len >= 2 ? 'is-long' : n.len < 1 ? 'is-short' : ''}` });
      c.style.setProperty('--key', NOTE_COLORS[noteIndex(n.m)]);
      if (show) {
        c.classList.add('is-shown');
        c.textContent = noteName(n.m);
      }
      return c;
    }));
  }

  function light(m, ms) {
    const k = keyNodes.get(m);
    if (!k) return;
    k.classList.add('is-on');
    setTimeout(() => k.classList.remove('is-on'), ms);
  }

  function glow() {
    keyNodes.forEach((k) => k.classList.remove('is-next'));
    const n = round.parts[part]?.[at];
    if (phase !== 'play' || !n) return;
    // In a song the next key always shines. In an echo game, only after a mistake.
    if (round.type === 'song' || hinting) keyNodes.get(n.m)?.classList.add('is-next');
  }

  function setPhase(p) {
    phase = p;
    keysBox.dataset.phase = p;
    const n = round.parts[part]?.[at];
    keysBox.dataset.expect = p === 'play' && n ? String(n.m) : '';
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
      light(notes[i].m, ms);
      onNote?.(i);
    }
    await wait(Math.max(0, start + total - performance.now()));
    if (!alive || id !== demoId) return false;
    setExpression(soi, 'happy');
    return true;
  }

  /** Sỏi plays the part, and then the child plays it. again keeps the mistakes of the part. */
  async function playPart(words = [], again = false) {
    setPhase('listen');
    at = 0;
    if (!again) {
      wrongInPart = 0;
      hinting = false;
    }
    buildProgress();
    buildChips(round.type === 'song');
    if (words.length) await speakAll(words);
    if (!alive) return;
    const notes = round.parts[part];
    const ok = await demo(notes, (i) => {
      const c = chips.children[i];
      c?.classList.add('is-playing');
      setTimeout(() => c?.classList.remove('is-playing'), 300);
    });
    if (!ok) return;
    setPhase('play');
    screen.setInstruction([round.type === 'song' ? 'lessons.shine' : 'lessons.yourTurn']);
    if (part === 0 && firstRound) speak('lessons.yourTurn');
  }

  async function replayPart() {
    if (!round) return;
    stopSpeech();
    await playPart([], true);
  }

  function press(id, m) {
    release(id);
    const h = instruments.key('piano', midiToFreq(m));
    const k = keyNodes.get(m);
    k?.classList.add('is-on');
    held.set(id, { h, m });
    // A key that the child holds stops after some time, as a piano note does.
    setTimeout(() => { if (held.get(id)?.h === h) release(id); }, 1500);
    if (phase === 'play') tap(m);
  }

  function release(id) {
    const a = held.get(id);
    if (!a) return;
    held.delete(id);
    a.h.stop();
    if (![...held.values()].some((o) => o.m === a.m)) keyNodes.get(a.m)?.classList.remove('is-on');
  }

  async function tap(m) {
    const notes = round.parts[part];
    const r = check(notes, at, m);
    if (r === 'wrong') {
      // A wrong key only plays its note. No "wrong" sound.
      mistakes += 1;
      wrongInPart += 1;
      if (round.type === 'echo') {
        // Listen again from the start of the pattern. After the second mistake, the keys shine.
        setPhase('wait');
        hinting = wrongInPart >= 2;
        await wait(500);
        if (!alive) return;
        await speak('lessons.again');
        if (!alive) return;
        await playPart([], true);
      } else if (wrongInPart === 2) {
        speak('lessons.shine');
      }
      return;
    }
    const chip = chips.children[at];
    chip?.classList.add('is-shown', 'is-hit');
    if (chip) chip.textContent = noteName(m);
    at += 1;
    if (r === 'right') {
      setPhase('play');
      return;
    }
    // The end of the part.
    setPhase('wait');
    part += 1;
    buildProgress();
    if (part < round.parts.length) {
      await wait(450);
      if (!alive) return;
      // A kind word after each echo, and after every second part of a song.
      const words = round.type === 'echo' || part % 2 === 0 ? ['lessons.nice'] : [];
      await playPart(words);
      return;
    }
    await finish();
  }

  async function finish() {
    setExpression(soi, 'happy');
    if (round.type === 'song') {
      await wait(400);
      if (!alive) return;
      await speak('lessons.wholeSong');
      if (!alive) return;
      chips.replaceChildren();
      if (!(await demo(round.parts.flat()))) return;
    }
    if (!alive) return;
    const res = await answer('lessons', true, keysBox, [], goodRound(mistakes, round.parts.length));
    if (!alive) return;
    if (res.levelUp) return reloadGame();
    await wait(400);
    if (alive) start();
  }

  function start() {
    round = makeRound(level, Math.random, lastSong);
    lastSong = round.song;
    part = 0;
    mistakes = 0;
    buildKeys();
    const words = [];
    if (round.type === 'echo') {
      if (firstRound) words.push('lessons.introEcho', `lessons.level${level}`);
    } else {
      words.push({ key: 'lessons.introSong', params: { song: { key: `lessons.song.${round.song}` } } });
    }
    screen.setInstruction(words.length ? words : ['lessons.introEcho']);
    playPart(words).then(() => { firstRound = false; });
  }

  start();
  return () => {
    alive = false;
    demoId += 1;
    for (const id of [...held.keys()]) release(id);
  };
}
