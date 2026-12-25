// Game: Musical instruments (Nhạc cụ). Free play with Vietnamese instruments and band instruments,
// like a small music studio:
// - Each instrument records a track. While the child records a new track, the other tracks play,
//   so the child can build a song part by part (up to 4 tracks).
// - The studio screen shows the tracks. The child plays them together, mutes a track, or deletes it.
// - The beat maker has 4 rows of drums and 8 steps. The drum beat of each instrument plays this pattern.
// - The keyboard has all 88 keys of a piano, with black keys, and 4 sounds.
// - The violin and the đàn cò have a bow that goes with the finger. Their sound is computed (js/logic/bow.js).

import { t } from '../core/i18n.js';
import { speak } from '../core/speech.js';
import { SCALE, instruments, KEY_SOUNDS } from '../core/sound.js';
import { openFiddle, playFiddle } from '../core/fiddle.js';
import { el, onTap, langBadge, iconButton, holdButton } from '../core/ui.js';
import { icons } from '../core/icons.js';
import { gamePicture } from '../core/game-icons.js';
import { readData, writeData } from '../core/state.js';
import {
  INSTRUMENTS, MUSIC_SCREENS, NOTES, BAU_BASE, bendRatio, midiToFreq, TRANH, PIANO, CHORDS, CHORD_ORDER, PADS, stepMs,
  startTake, addToTake, WHITE_KEYS, MIDDLE_C, clampStart, keyView, noteIndex, NOTE_COLORS, MAX_TRACKS,
  normalizeTracks, addTrack, toggleMute, removeTrack, songLength, BEAT_ROWS, BEAT_STEPS, TEMPOS, normalizePattern,
  defaultPattern, toggleStep, padsAt,
} from '../logic/music.js';
import {
  PICTURES, PAD_PICTURES, BEAT_ICON, PLAY_ICON, SOUND_ICONS, ZOOM_ICON, MUTED_ICON, TEMPO_ICONS, NOTE_ICON, DRUM_TOP, VIOLIN_ART, VIOLIN_BOW, CO_ART, CO_BOW,
} from '../core/music-art.js';
import { PAPER } from '../core/paper.js';
import { FIDDLES, stringOf, fingerAt, bowSpeed } from '../logic/bow.js';

const LABEL_MODES = ['solfa', 'letter', 'none'];
const CHORD_COLORS = { C: PAPER.red, G: PAPER.deep, Am: PAPER.green, F: PAPER.orange };
// White letters are hard to read on yellow and orange.
const letters = (color) => ([PAPER.yellow, PAPER.orange].includes(color) ? PAPER.ink : PAPER.white);

// The sound of each kind of note. A recording plays with the same functions.
const SOUNDS = {
  trung: (i) => instruments.trung(SCALE[NOTES.trung[i]]),
  trong: (part) => (part === 'rim' ? instruments.rim() : instruments.drum()),
  sao: (i, ms = 400) => { const s = instruments.flute(SCALE[NOTES.sao[i]]); setTimeout(() => s.stop(), ms); },
  bau: (position) => instruments.bau(BAU_BASE).bend(bendRatio(position)),
  tranh: (i) => instruments.tranh(midiToFreq(TRANH[i])),
  // A key of the keyboard: {m, s} is the MIDI note and the sound. An old recording has a number.
  piano: (arg, ms = 450) => {
    const key = typeof arg === 'number' ? { m: PIANO[arg], s: 'piano' } : arg;
    const h = instruments.key(key.s, midiToFreq(key.m));
    setTimeout(() => h.stop(), ms);
  },
  drums: (pad) => instruments.kit(pad),
  guitar: ({ notes, gap }) => instruments.guitar(notes.map(midiToFreq), gap),
  // A note with the bow: {m, v} is the MIDI note and the speed of the bow; with p, a fingertip plucks it.
  violin: (arg, ms = 400) => playFiddle('violin', arg, ms),
  co: (arg, ms = 400) => playFiddle('co', arg, ms),
};

// The tracks of the studio and the pattern of the beat maker stay in the browser.
let tracks = null;
let pattern = null;
let tempo = 'mid';
function loadStudio() {
  if (tracks) return;
  tracks = normalizeTracks(readData('music-tracks', []));
  pattern = normalizePattern(readData('music-beat', null));
  tempo = TEMPOS[readData('music-tempo', 'mid')] ? readData('music-tempo', 'mid') : 'mid';
}
function saveTracks() {
  writeData('music-tracks', tracks);
}

/**
 * Play the tracks that are not muted. show(inst, arg, ms) shows a note on the screen.
 * @returns {() => void} a function that stops the music.
 */
function playTracks(list, show, onEnd) {
  const timers = [];
  for (const tr of list) {
    if (tr.muted) continue;
    for (const ev of tr.events) {
      timers.push(setTimeout(() => {
        SOUNDS[ev.inst]?.(ev.arg, ev.ms);
        show?.(ev.inst, ev.arg, ev.ms);
      }, ev.t));
    }
  }
  timers.push(setTimeout(() => onEnd?.(), songLength(list)));
  return () => timers.forEach(clearTimeout);
}

/** Play the pattern of the beat maker again and again. onStep(step) shows the step. Returns a stop function. */
function playBeat(onStep, level = 0.45) {
  let step = 0;
  const tick = () => {
    for (const pad of padsAt(pattern, step)) instruments.kit(pad, level);
    onStep?.(step % BEAT_STEPS);
    step += 1;
  };
  tick();
  const id = setInterval(tick, stepMs(TEMPOS[tempo]));
  return () => clearInterval(id);
}

function floatNote(x, y) {
  const n = el('span', { class: 'music-note', html: NOTE_ICON });
  n.style.left = `${x}px`;
  n.style.top = `${y}px`;
  document.body.append(n);
  setTimeout(() => n.remove(), 1200);
}

function flash(node, cls = 'is-hit') {
  if (!node) return;
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}

function go(path) {
  location.hash = `#/play/music${path ? `/${path}` : ''}`;
}

/**
 * Pointer input over a list of rows (strings or keys): a tap plays one row, and a slide plays each
 * row that the finger crosses.
 * @param {HTMLElement} area
 * @param {(x: number, y: number) => number} rowAt the row at a point, or -1
 * @param {(row: number, e: PointerEvent) => void} play
 */
function slideToPlay(area, rowAt, play) {
  let pointer = null;
  let last = -1;
  area.style.touchAction = 'none';
  area.dataset.own = '';
  area.addEventListener('pointerdown', (e) => {
    if (pointer !== null) return;
    pointer = e.pointerId;
    area.setPointerCapture?.(e.pointerId);
    last = rowAt(e.clientX, e.clientY);
    if (last >= 0) play(last, e);
  });
  area.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    const row = rowAt(e.clientX, e.clientY);
    if (row < 0 || row === last) return;
    if (last < 0) {
      play(row, e);
    } else {
      // Play each row between the last row and this row, as a finger crosses all the strings.
      const dir = Math.sign(row - last);
      for (let r = last + dir; r !== row + dir; r += dir) play(r, e);
    }
    last = row;
  });
  const end = (e) => { if (e.pointerId === pointer) { pointer = null; last = -1; } };
  area.addEventListener('pointerup', end);
  area.addEventListener('pointercancel', end);
}

export function mount(screen, { path }) {
  loadStudio();
  const which = MUSIC_SCREENS.includes(path) ? path : null;
  const cleanups = [];

  if (!which) {
    const grid = el('div', { class: 'choice-grid music-choices' }, MUSIC_SCREENS.map((id) => {
      const key = screenName(id);
      const b = el('button', { class: 'choice music-choice', html: PICTURES[id], attrs: { type: 'button', 'aria-label': t(key) } });
      b.append(langBadge(key));
      onTap(b, async () => {
        await speak(key);
        go(id);
      });
      return b;
    }));
    // The move game with the same instruments: the child plays them in the air, in front of the camera.
    const air = el('button', { class: 'choice music-choice music-air', attrs: { type: 'button', 'aria-label': t('game.band.name') } }, [el('img', { attrs: { src: gamePicture('band'), alt: '' } })]);
    air.append(langBadge('game.band.name'));
    onTap(air, async () => {
      await speak('game.band.name');
      location.hash = '#/play/band';
    });
    grid.prepend(air);
    screen.stage.replaceChildren(el('div', { class: 'scroll-area' }, [grid]));
    screen.say(['music.choose']);
    return () => {};
  }

  screen.tools.replaceChildren(iconButton('pictures', 'music.other', () => go(''), 'tool-btn'));
  const name = langBadge(screenName(which));
  name.classList.add('inline');
  screen.tools.append(name);
  if (which === 'beat') return beatMaker(screen);
  if (which === 'studio') return studioScreen(screen);

  const area = el('div', { class: `music-area music-${which}` });

  // What a note looks like on this screen, for each kind of note. A recording uses it too.
  const visuals = {};
  const show = (inst, arg, ms) => visuals[inst]?.(arg, ms);
  // The child plays a note: sound, picture, and the recording.
  let recording = null;
  function note(inst, arg, e, ms) {
    SOUNDS[inst](arg);
    visuals[inst]?.(arg);
    if (e) floatNote(e.clientX, e.clientY);
    if (recording) {
      const r = addToTake(recording, performance.now(), { inst, arg, ...(ms ? { ms } : {}) });
      recording = r.take;
      if (r.full) stopRecording();
    }
  }
  // A held note (flute, keyboard) goes into the recording when it ends, with its time.
  function heldNote(inst, arg, since) {
    if (!recording) return;
    const r = addToTake(recording, since, { inst, arg, ms: Math.max(60, Math.round(performance.now() - since)) });
    recording = r.take;
    if (r.full) stopRecording();
  }

  // The studio bar: record a new track, play all the tracks, and the drum beat.
  const recordBtn = iconButton('record', 'music.record', () => (recording ? stopRecording() : startRecording()), 'studio-btn studio-record');
  const playBtn = iconButton(PLAY_ICON, 'music.playBack', () => (stopSong ? stopPlaying() : playBack()), 'studio-btn studio-play');
  const beatBtn = iconButton(BEAT_ICON, 'music.beat', () => (stopDrums ? stopBeat() : startBeat()), 'studio-btn studio-beat');
  const count = el('span', { class: 'studio-count', attrs: { 'aria-hidden': 'true' } });
  const studioBtn = iconButton(PICTURES.studio.replace('<svg ', '<svg class="icon" '), 'music.studio', () => go('studio'), 'studio-btn studio-open');
  studioBtn.append(count);
  const studioBar = el('div', { class: 'music-studio' }, [recordBtn, playBtn, beatBtn, studioBtn]);
  screen.stage.replaceChildren(el('div', { class: 'music-wrap' }, [studioBar, area]));
  const showCount = () => { count.textContent = String(tracks.length); count.hidden = !tracks.length; };
  showCount();

  let stopSong = null;
  function startRecording() {
    if (tracks.length >= MAX_TRACKS) {
      speak('music.tracksFull');
      return;
    }
    stopPlaying();
    recording = startTake(performance.now());
    recordBtn.classList.add('is-recording');
    recordBtn.innerHTML = icons.stop;
    // The other tracks play while the child records, so that the parts fit together.
    if (tracks.some((tr) => !tr.muted)) {
      speak('music.recordingOver');
      stopSong = playTracks(tracks, show, () => { stopSong = null; });
    } else speak('music.recording');
  }
  function stopRecording() {
    if (!recording) return;
    const take = recording;
    recording = null;
    stopPlaying();
    recordBtn.classList.remove('is-recording');
    recordBtn.innerHTML = icons.record;
    if (!take.events.length) {
      speak('music.empty');
      return;
    }
    tracks = addTrack(tracks, take);
    saveTracks();
    showCount();
    flash(studioBtn);
    speak('music.recorded');
  }
  function stopPlaying() {
    stopSong?.();
    stopSong = null;
    playBtn.classList.remove('is-on');
  }
  function playBack() {
    if (recording) stopRecording();
    if (!tracks.some((tr) => !tr.muted)) {
      speak('music.noTake');
      return;
    }
    playBtn.classList.add('is-on');
    stopSong = playTracks(tracks, show, stopPlaying);
  }
  let stopDrums = null;
  function startBeat() {
    stopDrums = playBeat();
    beatBtn.classList.add('is-on');
    speak('music.beatOn');
  }
  function stopBeat() {
    stopDrums?.();
    stopDrums = null;
    beatBtn.classList.remove('is-on');
  }
  cleanups.push(() => { stopBeat(); stopPlaying(); recording = null; });

  if (which === 'trung') {
    const tubes = NOTES.trung.map((_, i) => {
      const tube = el('button', { class: 'trung-tube', attrs: { type: 'button', 'aria-label': t('music.trung') } });
      tube.style.setProperty('--size', `${100 - i * 8}%`);
      tube.addEventListener('pointerdown', (e) => note('trung', i, e));
      area.append(tube);
      return tube;
    });
    visuals.trung = (i) => flash(tubes[i]);
  } else if (which === 'trong') {
    area.innerHTML = `<svg viewBox="0 0 300 300" class="drum-svg" role="img">${DRUM_TOP}</svg>`;
    visuals.trong = () => flash(area);
    area.querySelector('.drum-skin').addEventListener('pointerdown', (e) => { e.stopPropagation(); note('trong', 'skin', e); });
    area.querySelector('.drum-rim').addEventListener('pointerdown', (e) => { e.stopPropagation(); note('trong', 'rim', e); });
  } else if (which === 'sao') {
    const flute = el('div', { class: 'flute' });
    const holes = NOTES.sao.map((_, i) => {
      const hole = el('button', { class: 'flute-hole', attrs: { type: 'button', 'aria-label': t('music.sao') } });
      let sound = null;
      let since = 0;
      const stop = () => {
        if (!sound) return;
        sound.stop();
        sound = null;
        hole.classList.remove('is-on');
        heldNote('sao', i, since);
      };
      hole.addEventListener('pointerdown', (e) => {
        hole.setPointerCapture?.(e.pointerId);
        stop();
        sound = instruments.flute(SCALE[NOTES.sao[i]]);
        since = performance.now();
        hole.classList.add('is-on');
        floatNote(e.clientX, e.clientY);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => hole.addEventListener(ev, stop));
      cleanups.push(stop);
      flute.append(hole);
      return hole;
    });
    visuals.sao = (i, ms = 400) => {
      holes[i].classList.add('is-on');
      setTimeout(() => holes[i].classList.remove('is-on'), ms);
    };
    area.append(flute);
  } else if (which === 'bau') {
    // Đàn bầu: pluck the string. Move the lever to change the pitch.
    const lever = el('div', { class: 'bau-lever', attrs: { role: 'slider', 'aria-label': t('music.lever'), 'data-pad': '' } });
    const string = el('button', { class: 'bau-string', attrs: { type: 'button', 'aria-label': t('music.bau') } }, [el('span', { class: 'bau-line' })]);
    const board = el('div', { class: 'bau-board' }, [el('div', { class: 'bau-gourd' }), lever, string]);
    area.append(board);
    let sound = null;
    let position = 0;
    visuals.bau = () => flash(string);
    string.addEventListener('pointerdown', (e) => {
      sound = instruments.bau(BAU_BASE);
      sound.bend(bendRatio(position));
      visuals.bau();
      floatNote(e.clientX, e.clientY);
      if (recording) recording = addToTake(recording, performance.now(), { inst: 'bau', arg: position }).take;
    });
    let drag = null;
    lever.addEventListener('pointerdown', (e) => {
      drag = { y: e.clientY, start: position };
      lever.setPointerCapture?.(e.pointerId);
    });
    lever.addEventListener('pointermove', (e) => {
      if (!drag) return;
      position = Math.min(1, Math.max(0, drag.start + (drag.y - e.clientY) / 160));
      lever.style.setProperty('--bend', String(position));
      sound?.bend(bendRatio(position));
    });
    const end = () => { drag = null; };
    lever.addEventListener('pointerup', end);
    lever.addEventListener('pointercancel', end);
  } else if (which === 'tranh') {
    // Đàn tranh: 16 strings. The low strings are at the bottom. A slide across the strings plays
    // each string, the famous sound of the đàn tranh.
    const board = el('div', { class: 'tranh-board', attrs: { role: 'application', 'aria-label': t('music.string') } });
    const strings = TRANH.map((_, i) => {
      const s = el('div', { class: 'tranh-string', attrs: { 'data-pad': '' } }, [el('span', { class: 'tranh-bridge' })]);
      s.style.setProperty('--i', String(i));
      board.append(s);
      return s;
    });
    area.append(board);
    visuals.tranh = (i) => flash(strings[i], 'is-on');
    slideToPlay(board, (x, y) => {
      const r = board.getBoundingClientRect();
      if (y < r.top || y > r.bottom) return -1;
      // The strings stand from the bottom (low) to the top (high).
      return Math.min(TRANH.length - 1, Math.max(0, Math.floor(((r.bottom - y) / r.height) * TRANH.length)));
    }, (i, e) => note('tranh', i, e));
  } else if (which === 'piano') {
    cleanups.push(keyboard(area, visuals, heldNote));
  } else if (which === 'drums') {
    const pads = Object.fromEntries(PADS.map((pad) => {
      const b = el('button', { class: `drum-pad pad-${pad}`, html: PAD_PICTURES[pad], attrs: { type: 'button', 'aria-label': t(`music.pad.${pad}`) } });
      b.addEventListener('pointerdown', (e) => note('drums', pad, e));
      area.append(b);
      return [pad, b];
    }));
    visuals.drums = (pad) => flash(pads[pad]);
  } else if (which === 'guitar') {
    // The guitar: tap a chord to strum it. A slide across the strings plays the strings of the chord.
    let chord = CHORD_ORDER[0];
    const chordRow = el('div', { class: 'guitar-chords' });
    const buttons = Object.fromEntries(CHORD_ORDER.map((c) => {
      const b = el('button', { class: 'guitar-chord', text: t(`music.chord.${c}`), attrs: { type: 'button', 'aria-label': t(`music.chord.${c}`) } });
      b.style.setProperty('--chord', CHORD_COLORS[c]);
      b.style.color = letters(CHORD_COLORS[c]);
      b.addEventListener('pointerdown', (e) => {
        chord = c;
        Object.values(buttons).forEach((x) => x.classList.toggle('is-on', x === b));
        note('guitar', { notes: CHORDS[c].filter((n) => n != null), gap: 0.028, chord: c }, e);
      });
      chordRow.append(b);
      return [c, b];
    }));
    buttons[chord].classList.add('is-on');
    const neck = el('div', { class: 'guitar-strings', attrs: { role: 'application', 'aria-label': t('music.string') } });
    const strings = CHORDS.C.map((_, i) => {
      const s = el('div', { class: 'guitar-string', attrs: { 'data-pad': '' } });
      s.style.setProperty('--i', String(i));
      neck.append(s);
      return s;
    });
    area.append(chordRow, neck);
    visuals.guitar = (arg) => {
      if (arg.string != null) flash(strings[arg.string], 'is-on');
      else strings.forEach((s, i) => setTimeout(() => flash(s, 'is-on'), i * 28));
      if (arg.chord) flash(buttons[arg.chord]);
    };
    slideToPlay(neck, (x, y) => {
      const r = neck.getBoundingClientRect();
      if (y < r.top || y > r.bottom) return -1;
      // The low string is at the bottom.
      return Math.min(5, Math.max(0, Math.floor(((r.bottom - y) / r.height) * 6)));
    }, (i, e) => {
      const n = CHORDS[chord][i];
      if (n != null) note('guitar', { notes: [n], gap: 0, string: i }, e);
    });
  } else if (FIDDLES[which]) {
    cleanups.push(fiddle(which, area, visuals, heldNote));
  }
  screen.say([`music.${which}`, `music.how.${which}`]);
  return () => cleanups.forEach((fn) => fn());
}

/** The text key of the name of a screen. */
function screenName(id) {
  if (id === 'beat') return 'music.beatMaker';
  if (id === 'studio') return 'music.studio';
  return `music.${id}`;
}

// The picture of each instrument: the nut and the bridge, how far the strings are from each other there, and how much
// the bow leans for each string. The hair of the bow of a đàn cò is always between its two strings.
const FIDDLE_LOOKS = {
  violin: { art: VIOLIN_ART, bow: VIOLIN_BOW, nut: 22, bridge: 252, gaps: [8, 18], lean: 5, wide: 4.2 },
  co: { art: CO_ART, bow: CO_BOW, nut: 90, bridge: 292, gaps: [12, 12], lean: 7, wide: 3.6, between: true },
};

/**
 * The violin or the đàn cò. The child slides a finger to the left and to the right, and the bow goes with it. A note
 * button puts the finger on the string. When the bow does not move, the button also plucks the string, so each touch
 * has a sound.
 * @returns {() => void} the cleanup
 */
function fiddle(which, area, visuals, heldNote) {
  const { notes, strings } = FIDDLES[which];
  const look = FIDDLE_LOOKS[which];
  const { nut, bridge } = look;
  const middle = (strings.length - 1) / 2;
  const stringX = (i, y) => 170 + (i - middle) * (look.gaps[0] + ((look.gaps[1] - look.gaps[0]) * (y - nut)) / (bridge - nut));
  let levels = strings.map(() => 0);
  const sound = openFiddle(which, (l) => { levels = l; });
  const board = el('div', { class: `vio-board is-${which} is-idle`, attrs: { role: 'application', 'aria-label': t('music.bow'), 'data-pad': '' } });
  const string = (_, i) => `<path class="vio-string" fill="none" stroke="${PAPER.white}" stroke-width="${look.wide - i * 0.6}" stroke-linecap="round"/>`;
  const all = strings.map(string);
  const front = look.between ? all.splice(1) : [];
  board.innerHTML = `<svg viewBox="0 0 340 346" aria-hidden="true">${look.art}${all.join('')}
    <g class="vio-bow"><g class="vio-slide">${look.bow}</g></g>${front.join('')}<circle class="vio-finger" r="11" stroke="${PAPER.white}" stroke-width="4"/></svg>`;
  const lines = [...board.querySelectorAll('.vio-string')];
  const finger = board.querySelector('.vio-finger');
  const bow = board.querySelector('.vio-bow');
  const slide = board.querySelector('.vio-slide');
  const keys = el('div', { class: 'vio-notes' });
  keys.style.setProperty('--count', notes.length / 2);
  const buttons = notes.map((m) => {
    const i = noteIndex(m);
    const b = el('button', { class: 'vio-note', text: t(`music.note.${i}`), attrs: { type: 'button', 'aria-label': t(`music.note.${i}`) } });
    b.style.setProperty('--note', NOTE_COLORS[i]);
    b.style.color = letters(NOTE_COLORS[i]);
    keys.append(b);
    return b;
  });
  area.append(board, keys);

  let midi = 69;
  let way = 0;
  function showNote(m) {
    midi = m;
    const s = stringOf(m, which);
    const at = fingerAt(m, which);
    const y = nut + (bridge - nut) * at;
    finger.style.transform = `translate(${stringX(s, y)}px, ${y}px)`;
    finger.setAttribute('fill', NOTE_COLORS[noteIndex(m)] || PAPER.white);
    finger.classList.toggle('is-off', at < 0.01);
    // The bow leans to the string that it plays.
    bow.style.transform = `rotate(${(s - middle) * look.lean}deg)`;
    buttons.forEach((b, k) => b.classList.toggle('is-on', notes[k] === m));
  }
  const drawStrings = (time) => lines.forEach((line, i) => {
    // The shake is slower than the real one, so that the eyes can see it.
    const wide = Math.min(1, levels[i] * 0.8) * 5 * Math.sin(time / 9 + i);
    const mid = (nut + bridge) / 2;
    line.setAttribute('d', `M${stringX(i, nut)} ${nut} Q${stringX(i, mid) + wide * 2} ${mid} ${stringX(i, bridge)} ${bridge}`);
  });

  // The bow: each finger movement becomes a speed in meters each second.
  let hand = null;
  let shift = 0;
  let speed = 0;
  let moved = 0;
  let last = 0;
  let frame = 0;
  // The note that the bow plays now, for the recording.
  let playing = null;
  function endNote() {
    if (!playing) return;
    heldNote(which, { m: playing.m, v: Number(Math.min(0.5, playing.sum / playing.n).toFixed(2)) }, playing.since);
    playing = null;
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.1, Math.max(0.004, (now - last) / 1000));
    last = now;
    speed = bowSpeed(speed, moved, dt);
    moved = 0;
    if (!hand && !speed && way === 0) {
      if (levels.some((l) => l > 0.002)) drawStrings(now);
      return;
    }
    sound.bow(speed);
    drawStrings(now);
    if (speed) {
      if (Math.sign(speed) !== way) {
        way = Math.sign(speed);
        if (hand) floatNote(hand.x, hand.y);
      }
      if (playing && playing.m !== midi) endNote();
      if (!playing) playing = { m: midi, since: now, sum: 0, n: 0 };
      playing.sum += Math.abs(speed);
      playing.n += 1;
    } else {
      way = 0;
      endNote();
    }
  }
  board.dataset.own = '';
  board.addEventListener('pointerdown', (e) => {
    if (hand) return;
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY };
    board.setPointerCapture?.(e.pointerId);
    board.classList.remove('is-idle');
  });
  board.addEventListener('pointermove', (e) => {
    if (e.pointerId !== hand?.id) return;
    const { width } = board.getBoundingClientRect();
    moved += (e.clientX - hand.x) / width;
    shift = Math.max(-105, Math.min(105, shift + ((e.clientX - hand.x) / width) * 340));
    slide.style.transform = `translateX(${shift}px)`;
    hand.x = e.clientX;
    hand.y = e.clientY;
  });
  const lift = (e) => { if (e.pointerId === hand?.id) hand = null; };
  board.addEventListener('pointerup', lift);
  board.addEventListener('pointercancel', lift);

  buttons.forEach((b, k) => b.addEventListener('pointerdown', (e) => {
    const m = notes[k];
    showNote(m);
    board.classList.remove('is-idle');
    flash(b);
    if (speed) {
      sound.finger(m);
      return;
    }
    sound.pluck(m);
    floatNote(e.clientX, e.clientY);
    heldNote(which, { m, p: true }, performance.now());
  }));
  // A recording shows its notes, but it does not move the finger of the child.
  visuals[which] = ({ m }) => flash(buttons[notes.indexOf(m)]);

  showNote(midi);
  drawStrings(0);
  sound.finger(midi);
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    sound.close();
  };
}

/**
 * The keyboard: all 88 keys of a piano. The view shows some keys; the map and the arrows move
 * the view. More than one finger can play at the same time (chords), and a finger can slide.
 * In a tall view the keys lie one above the other, with the low keys at the bottom.
 * @returns {() => void} the cleanup
 */
function keyboard(area, visuals, heldNote) {
  const saved = readData('music-piano', {});
  const prefs = {
    sound: KEY_SOUNDS.includes(saved.sound) ? saved.sound : 'piano',
    labels: LABEL_MODES.includes(saved.labels) ? saved.labels : 'solfa',
    zoom: Boolean(saved.zoom),
    start: Number.isFinite(saved.start) ? saved.start : MIDDLE_C,
  };
  const save = () => writeData('music-piano', prefs);
  const board = el('div', { class: 'kb', attrs: { role: 'application', 'aria-label': t('music.keyboard') } });
  const windowBox = el('span', { class: 'kb-window' });
  const map = el('div', { class: 'kb-map', attrs: { role: 'slider', 'aria-label': t('music.map'), 'data-pad': '' } }, [el('span', { class: 'kb-map-c' }), windowBox]);
  map.querySelector('.kb-map-c').style.left = `${((MIDDLE_C + 0.5) / WHITE_KEYS.length) * 100}%`;
  const lower = iconButton('left', 'music.lower', () => move(-7), 'kb-btn');
  const higher = iconButton('right', 'music.higher', () => move(7), 'kb-btn');
  const soundBtn = iconButton(SOUND_ICONS[prefs.sound], 'music.soundButton', () => {
    prefs.sound = KEY_SOUNDS[(KEY_SOUNDS.indexOf(prefs.sound) + 1) % KEY_SOUNDS.length];
    soundBtn.innerHTML = SOUND_ICONS[prefs.sound];
    save();
    speak(`music.sound.${prefs.sound}`);
    const h = instruments.key(prefs.sound, midiToFreq(60));
    setTimeout(() => h.stop(), 500);
  }, 'kb-btn');
  const labelBtn = el('button', { class: 'icon-btn kb-btn kb-label-btn', attrs: { type: 'button', 'aria-label': t('music.labelsButton') } });
  const showLabelBtn = () => { labelBtn.textContent = t(`music.labels.${prefs.labels}`); };
  showLabelBtn();
  onTap(labelBtn, () => {
    prefs.labels = LABEL_MODES[(LABEL_MODES.indexOf(prefs.labels) + 1) % LABEL_MODES.length];
    showLabelBtn();
    save();
    draw();
  });
  const zoomBtn = iconButton(ZOOM_ICON, 'music.zoomButton', () => {
    prefs.zoom = !prefs.zoom;
    zoomBtn.classList.toggle('is-on', prefs.zoom);
    save();
    layout();
  }, 'kb-btn');
  zoomBtn.classList.toggle('is-on', prefs.zoom);
  const nav = el('div', { class: 'kb-nav' }, [lower, map, higher]);
  const opts = el('div', { class: 'kb-opts' }, [soundBtn, labelBtn, zoomBtn]);
  area.append(el('div', { class: 'kb-bar' }, [nav, opts]), board);

  let count = 8;
  let tall = false;
  let view = keyView(prefs.start, count);
  const nodes = new Map();

  function layout() {
    const r = board.getBoundingClientRect();
    if (!r.width || !r.height) return;
    tall = r.height > r.width * 1.05;
    const along = tall ? r.height : r.width;
    const size = prefs.zoom ? 46 : (tall ? 64 : 70);
    count = Math.max(5, Math.min(tall ? 18 : 30, Math.floor(along / size)));
    draw();
  }

  function draw() {
    prefs.start = clampStart(prefs.start, count);
    view = keyView(prefs.start, count);
    board.classList.toggle('is-tall', tall);
    board.replaceChildren();
    nodes.clear();
    const step = 100 / count;
    view.whites.forEach((m, i) => {
      const k = el('div', { class: 'kb-white', attrs: { 'data-pad': '' } });
      const ni = noteIndex(m);
      k.style.setProperty('--key', NOTE_COLORS[ni]);
      k.style.setProperty(tall ? 'bottom' : 'left', `${i * step}%`);
      k.style.setProperty(tall ? 'height' : 'width', `${step}%`);
      if (prefs.labels !== 'none') k.append(el('span', { class: 'kb-name', text: t(`music.${prefs.labels === 'solfa' ? 'note' : 'letter'}.${ni}`) }));
      if (m === 60) k.classList.add('is-middle');
      board.append(k);
      nodes.set(m, k);
    });
    for (const b of view.blacks) {
      const k = el('div', { class: 'kb-black', attrs: { 'data-pad': '' } });
      k.style.setProperty(tall ? 'bottom' : 'left', `${(b.after + 1) * step - step * 0.31}%`);
      k.style.setProperty(tall ? 'height' : 'width', `${step * 0.62}%`);
      board.append(k);
      nodes.set(b.midi, k);
    }
    windowBox.style.left = `${(prefs.start / WHITE_KEYS.length) * 100}%`;
    windowBox.style.width = `${(count / WHITE_KEYS.length) * 100}%`;
    lower.disabled = prefs.start <= 0;
    higher.disabled = prefs.start >= WHITE_KEYS.length - count;
  }

  function move(by) {
    prefs.start = clampStart(prefs.start + by, count);
    save();
    draw();
  }

  // The map: tap or slide to move the view.
  let mapPointer = null;
  const mapTo = (e) => {
    const r = map.getBoundingClientRect();
    const at = ((e.clientX - r.left) / r.width) * WHITE_KEYS.length;
    prefs.start = clampStart(at - count / 2, count);
    draw();
  };
  map.style.touchAction = 'none';
  map.dataset.own = '';
  map.addEventListener('pointerdown', (e) => { mapPointer = e.pointerId; map.setPointerCapture?.(e.pointerId); mapTo(e); });
  map.addEventListener('pointermove', (e) => { if (e.pointerId === mapPointer) mapTo(e); });
  const mapEnd = (e) => { if (e.pointerId === mapPointer) { mapPointer = null; save(); } };
  map.addEventListener('pointerup', mapEnd);
  map.addEventListener('pointercancel', mapEnd);

  /** The key at a point: a black key first, because it lies on the white keys. */
  function keyAt(x, y) {
    const r = board.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    const along = tall ? (r.bottom - y) / r.height : (x - r.left) / r.width;
    const across = tall ? (x - r.left) / r.width : (y - r.top) / r.height;
    const pos = along * count;
    if (across < 0.62) {
      const b = view.blacks.find((k) => Math.abs(pos - (k.after + 1)) < 0.31);
      if (b) return b.midi;
    }
    return view.whites[Math.min(count - 1, Math.max(0, Math.floor(pos)))] ?? null;
  }

  const active = new Map();
  function press(id, m, e) {
    const h = instruments.key(prefs.sound, midiToFreq(m));
    active.set(id, { m, h, since: performance.now() });
    nodes.get(m)?.classList.add('is-on');
    if (e) floatNote(e.clientX, e.clientY);
  }
  function release(id) {
    const a = active.get(id);
    if (!a) return;
    active.delete(id);
    a.h.stop();
    if (![...active.values()].some((o) => o.m === a.m)) nodes.get(a.m)?.classList.remove('is-on');
    heldNote('piano', { m: a.m, s: prefs.sound }, a.since);
  }
  board.style.touchAction = 'none';
  board.dataset.own = '';
  board.addEventListener('pointerdown', (e) => {
    board.setPointerCapture?.(e.pointerId);
    const m = keyAt(e.clientX, e.clientY);
    if (m != null) press(e.pointerId, m, e);
  });
  board.addEventListener('pointermove', (e) => {
    const a = active.get(e.pointerId);
    if (!a) return;
    const m = keyAt(e.clientX, e.clientY);
    if (m === a.m) return;
    release(e.pointerId);
    if (m != null) press(e.pointerId, m, null);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => board.addEventListener(ev, (e) => release(e.pointerId)));

  // A recording shows its keys when they are in the view.
  visuals.piano = (arg, ms = 400) => {
    const m = typeof arg === 'number' ? PIANO[arg] : arg.m;
    const k = nodes.get(m);
    if (!k) return;
    k.classList.add('is-on');
    setTimeout(() => k.classList.remove('is-on'), ms);
  };

  const ro = new ResizeObserver(() => layout());
  ro.observe(board);
  requestAnimationFrame(layout);
  return () => {
    ro.disconnect();
    for (const id of [...active.keys()]) release(id);
  };
}

/** The beat maker: 4 rows of drums and 8 steps. Tap a square to turn a drum on or off. */
function beatMaker(screen) {
  let stop = null;
  let current = -1;
  const cells = [];
  const grid = el('div', { class: 'beat-grid', attrs: { role: 'group', 'aria-label': t('music.beatMaker') } });
  BEAT_ROWS.forEach((pad, r) => {
    const head = el('button', { class: 'beat-head', html: PAD_PICTURES[pad], attrs: { type: 'button', 'aria-label': t(`music.pad.${pad}`) } });
    head.style.setProperty('--r', String(r));
    head.addEventListener('pointerdown', () => { instruments.kit(pad); flash(head); });
    grid.append(head);
    cells[r] = [];
    for (let s = 0; s < BEAT_STEPS; s++) {
      const c = el('button', { class: `beat-cell row-${pad}`, attrs: { type: 'button', 'aria-label': t('music.cell') } });
      c.style.setProperty('--r', String(r));
      c.style.setProperty('--s', String(s));
      if (s % 2 === 0) c.classList.add('is-beat');
      c.addEventListener('pointerdown', () => {
        pattern = toggleStep(pattern, r, s);
        writeData('music-beat', pattern);
        paint();
        if (pattern[r][s]) instruments.kit(pad, 0.7);
      });
      grid.append(c);
      cells[r][s] = c;
    }
  });
  function paint() {
    cells.forEach((row, r) => row.forEach((c, s) => {
      c.classList.toggle('is-on', pattern[r][s]);
      c.classList.toggle('is-now', s === current);
    }));
  }
  const playBtn = iconButton(PLAY_ICON, 'music.playBack', () => (stop ? halt() : start()), 'studio-btn studio-play');
  const tempoBtn = el('button', { class: 'icon-btn studio-btn beat-tempo', attrs: { type: 'button', 'aria-label': t('music.tempoButton') } });
  const showTempo = () => { tempoBtn.innerHTML = TEMPO_ICONS[tempo]; };
  showTempo();
  onTap(tempoBtn, () => {
    const order = Object.keys(TEMPOS);
    tempo = order[(order.indexOf(tempo) + 1) % order.length];
    writeData('music-tempo', tempo);
    showTempo();
    speak(`music.tempo.${tempo}`);
    if (stop) { halt(); start(); }
  });
  const resetBtn = holdButton('again', 'music.resetBeat', () => {
    pattern = defaultPattern();
    writeData('music-beat', pattern);
    paint();
  }, 'studio-btn', 1200);
  const clearBtn = holdButton('clear', 'music.clearBeat', () => {
    pattern = pattern.map((row) => row.map(() => false));
    writeData('music-beat', pattern);
    paint();
  }, 'studio-btn', 1200);
  function start() {
    playBtn.classList.add('is-on');
    stop = playBeat((s) => { current = s; paint(); }, 0.8);
  }
  function halt() {
    stop?.();
    stop = null;
    current = -1;
    playBtn.classList.remove('is-on');
    paint();
  }
  paint();
  screen.stage.replaceChildren(el('div', { class: 'music-wrap beat-wrap' }, [
    el('div', { class: 'music-studio' }, [playBtn, tempoBtn, resetBtn, clearBtn]),
    el('div', { class: 'music-area music-beat' }, [grid]),
  ]));
  screen.say(['music.beatMaker', 'music.how.beat']);
  return () => halt();
}

/** The studio: the tracks of the song. Play them together, mute a track, or delete a track. */
function studioScreen(screen) {
  let stop = null;
  let drums = null;
  let started = 0;
  let raf = 0;
  const lanes = el('div', { class: 'studio-lanes' });
  function render() {
    const total = Math.max(4000, songLength(tracks.map((tr) => ({ ...tr, muted: false }))));
    lanes.replaceChildren(...tracks.map((tr, i) => {
      const line = el('div', { class: 'studio-line' }, [el('span', { class: 'studio-head' })]);
      for (const ev of tr.events) {
        const dot = el('span', { class: `studio-dot dot-${tr.inst}` });
        dot.style.left = `${(ev.t / total) * 100}%`;
        if (ev.ms) dot.style.width = `max(10px, ${(ev.ms / total) * 100}%)`;
        line.append(dot);
      }
      const pic = el('div', { class: 'studio-inst', html: PICTURES[tr.inst] });
      const mute = el('button', { class: `icon-btn studio-mute ${tr.muted ? 'is-muted' : ''}`, html: tr.muted ? MUTED_ICON : icons.speaker, attrs: { type: 'button', 'aria-label': t(tr.muted ? 'music.unmute' : 'music.mute') } });
      onTap(mute, () => {
        tracks = toggleMute(tracks, i);
        saveTracks();
        render();
      });
      const del = holdButton('clear', 'music.deleteTrack', () => {
        halt();
        tracks = removeTrack(tracks, i);
        saveTracks();
        render();
        speak('music.trackDeleted');
      }, 'studio-del', 1200);
      return el('div', { class: `studio-lane ${tr.muted ? 'is-muted' : ''}` }, [pic, line, mute, del]);
    }));
    for (let k = tracks.length; k < MAX_TRACKS; k++) lanes.append(el('div', { class: 'studio-lane is-empty' }, [el('div', { class: 'studio-line' })]));
  }
  const playBtn = iconButton(PLAY_ICON, 'music.playBack', () => (stop ? halt() : start()), 'studio-btn studio-play');
  const beatBtn = iconButton(BEAT_ICON, 'music.beat', () => {
    if (drums) { drums(); drums = null; beatBtn.classList.remove('is-on'); return; }
    drums = playBeat();
    beatBtn.classList.add('is-on');
  }, 'studio-btn studio-beat');
  function start() {
    if (!tracks.some((tr) => !tr.muted)) {
      speak(tracks.length ? 'music.allMuted' : 'music.studioEmpty');
      return;
    }
    playBtn.classList.add('is-on');
    const total = Math.max(4000, songLength(tracks.map((tr) => ({ ...tr, muted: false }))));
    stop = playTracks(tracks, null, halt);
    started = performance.now();
    lanes.classList.add('is-playing');
    const tick = () => {
      lanes.style.setProperty('--at', `${Math.min(100, ((performance.now() - started) / total) * 100)}%`);
      raf = requestAnimationFrame(tick);
    };
    tick();
  }
  function halt() {
    stop?.();
    stop = null;
    cancelAnimationFrame(raf);
    lanes.classList.remove('is-playing');
    playBtn.classList.remove('is-on');
  }
  render();
  screen.stage.replaceChildren(el('div', { class: 'music-wrap' }, [
    el('div', { class: 'music-studio' }, [playBtn, beatBtn]),
    el('div', { class: 'music-area music-studio-area' }, [lanes]),
  ]));
  screen.say(['music.studio', tracks.length ? 'music.how.studio' : 'music.studioEmpty']);
  return () => {
    halt();
    drums?.();
  };
}
