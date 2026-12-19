// Game: Musical instruments (Nhạc cụ). Free play with four Vietnamese instruments and four band
// instruments. Each instrument has a small studio: record, play back, and a drum beat to play along.

import { t } from '../core/i18n.js';
import { speak } from '../core/speech.js';
import { SCALE, instruments } from '../core/sound.js';
import { el, onTap, langBadge, iconButton } from '../core/ui.js';
import { icons } from '../core/icons.js';
import {
  INSTRUMENTS, NOTES, BAU_BASE, bendRatio, midiToFreq, TRANH, PIANO, CHORDS, CHORD_ORDER, PADS, BEAT, stepMs,
  startTake, addToTake, takeLength,
} from '../logic/music.js';

const INK = '#3b2a2a';
const st = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const PICTURES = {
  trung: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M14 20 V100 M106 20 V100" ${st} fill="none"/>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="${18 + i * 4}" y="${24 + i * 16}" width="${84 - i * 8}" height="11" rx="5" fill="${i % 2 ? '#c9d97a' : '#a3c65c'}" ${st}/>`).join('')}</svg>`,
  trong: `<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="44" rx="42" ry="16" fill="#f5deb3" ${st}/>
    <path d="M18 44 V84 Q60 110 102 84 V44 Q60 70 18 44 Z" fill="#e0463c" ${st}/><path d="M30 60 L40 92 M60 70 V100 M90 60 L80 92" stroke="#ffd166" stroke-width="3"/>
    <path d="M86 10 L66 36 M100 20 L74 40" ${st}/></svg>`,
  sao: `<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="8" y="50" width="104" height="20" rx="10" fill="#d9b36a" ${st}/>
    ${[36, 52, 68, 84, 100].map((x) => `<circle cx="${x}" cy="60" r="4" fill="${INK}"/>`).join('')}<ellipse cx="18" cy="60" rx="4" ry="6" fill="${INK}"/></svg>`,
  bau: `<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="10" y="62" width="100" height="22" rx="8" fill="#c28b5c" ${st}/>
    <path d="M22 62 L30 22" ${st}/><circle cx="32" cy="28" r="9" fill="#ecc98f" ${st}/><path d="M30 26 L104 66" stroke="${INK}" stroke-width="2"/></svg>`,
  tranh: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M8 44 L112 30 L112 92 L8 82 Z" fill="#c28b5c" ${st}/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M14 ${50 + i * 5.5} L106 ${38 + i * 9}" stroke="#f3dca6" stroke-width="2"/><rect x="${44 + i * 6}" y="${45 + i * 7}" width="5" height="5" fill="#f5deb3" stroke="${INK}" stroke-width="1.5" transform="rotate(45 ${46 + i * 6} ${47 + i * 7})"/>`).join('')}</svg>`,
  piano: `<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="8" y="30" width="104" height="64" rx="8" fill="#fff" ${st}/>
    ${['#e0463c', '#f7923a', '#ffd166', '#7cb87a', '#3f6fd8', '#9b6bd6'].map((c, i) => `<rect x="${12 + i * 16.5}" y="34" width="14" height="56" rx="4" fill="${c}" stroke="${INK}" stroke-width="2"/>`).join('')}</svg>`,
  drums: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M70 20 L70 70" ${st}/><ellipse cx="70" cy="22" rx="30" ry="6" fill="#ffd166" ${st}/>
    <circle cx="44" cy="80" r="30" fill="#e0463c" ${st}/><circle cx="44" cy="80" r="20" fill="#f5deb3" ${st}/>
    <ellipse cx="94" cy="78" rx="18" ry="8" fill="#f5deb3" ${st}/><path d="M76 78 V98 Q94 108 112 98 V78" fill="#3f6fd8" ${st}/></svg>`,
  guitar: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M64 58 L104 18" stroke="#9c6b43" stroke-width="10" stroke-linecap="round"/>
    <path d="M40 46 C56 40 70 52 64 64 C78 70 76 92 60 98 C42 106 18 98 16 80 C14 64 30 60 40 46 Z" fill="#f7923a" ${st}/>
    <circle cx="44" cy="76" r="9" fill="${INK}"/><path d="M28 92 L102 20" stroke="#f3dca6" stroke-width="2"/></svg>`,
};
const PADS_ART = {
  kick: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="42" fill="#e0463c" ${st}/><circle cx="50" cy="52" r="30" fill="#f5deb3" ${st}/><circle cx="50" cy="52" r="8" fill="#e8c38f"/></svg>`,
  snare: `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="36" rx="40" ry="14" fill="#f5deb3" ${st}/><path d="M10 36 V66 Q50 86 90 66 V36 Q50 56 10 36 Z" fill="#c0c7d2" ${st}/><path d="M24 50 V72 M50 56 V80 M76 50 V72" stroke="${INK}" stroke-width="2"/></svg>`,
  hihat: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 30 V92" ${st}/><ellipse cx="50" cy="34" rx="40" ry="9" fill="#ffd166" ${st}/><ellipse cx="50" cy="46" rx="40" ry="9" fill="#ffd166" ${st}/></svg>`,
  crash: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 40 V94 M38 94 H62" ${st}/><ellipse cx="50" cy="34" rx="44" ry="12" fill="#ffd166" ${st}/><circle cx="50" cy="32" r="4" fill="${INK}"/><path d="M20 30 Q34 26 44 28" stroke="#fff" stroke-width="3" fill="none"/></svg>`,
  tomHigh: `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="40" rx="30" ry="11" fill="#f5deb3" ${st}/><path d="M20 40 V64 Q50 80 80 64 V40 Q50 56 20 40 Z" fill="#3f6fd8" ${st}/></svg>`,
  tomLow: `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="34" rx="40" ry="13" fill="#f5deb3" ${st}/><path d="M10 34 V70 Q50 92 90 70 V34 Q50 54 10 34 Z" fill="#7cb87a" ${st}/></svg>`,
};
const BEAT_ICON = `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><path d="M18 56 L26 10 H38 L46 56 Z" fill="#f5deb3" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M32 46 L44 18" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="18" r="5" fill="#e0463c" stroke="${INK}" stroke-width="3"/></svg>`;
const PLAY_ICON = `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><path d="M22 14 L50 32 L22 50 Z" fill="#7cb87a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></svg>`;
const KEY_COLORS = ['#e0463c', '#f7923a', '#ffd166', '#7cb87a', '#4fb3a9', '#3f6fd8', '#9b6bd6', '#e56b9a'];
const CHORD_COLORS = { C: '#e0463c', G: '#3f6fd8', Am: '#7cb87a', F: '#f7923a' };

// The sound of each kind of note. A recording plays with the same functions.
const SOUNDS = {
  trung: (i) => instruments.trung(SCALE[NOTES.trung[i]]),
  trong: (part) => (part === 'rim' ? instruments.rim() : instruments.drum()),
  sao: (i, ms = 400) => { const s = instruments.flute(SCALE[NOTES.sao[i]]); setTimeout(() => s.stop(), ms); },
  bau: (position) => instruments.bau(BAU_BASE).bend(bendRatio(position)),
  tranh: (i) => instruments.tranh(midiToFreq(TRANH[i])),
  piano: (i) => instruments.piano(midiToFreq(PIANO[i])),
  drums: (pad) => instruments.kit(pad),
  guitar: ({ notes, gap }) => instruments.guitar(notes.map(midiToFreq), gap),
};

// The recording stays while the app is open, so the child can play it on another instrument.
let take = null;

function floatNote(x, y) {
  const n = el('span', { class: 'music-note', html: `<svg viewBox="0 0 24 24"><path d="M9 18 A3 3 0 1 1 9 17.9 Z M12 18 V4 L20 2 V6 L12 8" fill="#e56b9a" stroke="#e56b9a" stroke-width="2" stroke-linejoin="round"/></svg>` });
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
  const which = INSTRUMENTS.includes(path) ? path : null;
  const cleanups = [];

  if (!which) {
    const grid = el('div', { class: 'choice-grid music-choices' }, INSTRUMENTS.map((id) => {
      const b = el('button', { class: 'choice music-choice', html: PICTURES[id], attrs: { type: 'button', 'aria-label': t(`music.${id}`) } });
      b.append(langBadge(`music.${id}`));
      onTap(b, async () => {
        await speak(`music.${id}`);
        go(id);
      });
      return b;
    }));
    screen.stage.replaceChildren(el('div', { class: 'scroll-area' }, [grid]));
    screen.say(['music.choose']);
    return () => {};
  }

  screen.tools.replaceChildren(iconButton('pictures', 'music.other', () => go(''), 'tool-btn'));
  const name = langBadge(`music.${which}`);
  name.classList.add('inline');
  screen.tools.append(name);
  const area = el('div', { class: `music-area music-${which}` });

  // What a note looks like on this screen, for each kind of note. A recording uses it too.
  const visuals = {};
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

  // The studio: record, play back, and the drum beat.
  const recordBtn = iconButton('record', 'music.record', () => (recording ? stopRecording() : startRecording()), 'studio-btn studio-record');
  const playBtn = iconButton(PLAY_ICON, 'music.playBack', () => (playing.length ? stopPlaying() : playBack()), 'studio-btn studio-play');
  const beatBtn = iconButton(BEAT_ICON, 'music.beat', () => (beat ? stopBeat() : startBeat()), 'studio-btn studio-beat');
  const studioBar = el('div', { class: 'music-studio' }, [recordBtn, playBtn, beatBtn]);
  screen.stage.replaceChildren(el('div', { class: 'music-wrap' }, [studioBar, area]));

  function startRecording() {
    stopPlaying();
    recording = startTake(performance.now());
    recordBtn.classList.add('is-recording');
    recordBtn.innerHTML = icons.stop;
    speak('music.recording');
  }
  function stopRecording() {
    if (!recording) return;
    const played = recording.events.length > 0;
    if (played) take = recording;
    recording = null;
    recordBtn.classList.remove('is-recording');
    recordBtn.innerHTML = icons.record;
    speak(played ? 'music.recorded' : 'music.empty');
  }
  let playing = [];
  function stopPlaying() {
    playing.forEach(clearTimeout);
    playing = [];
    playBtn.classList.remove('is-on');
  }
  function playBack() {
    if (recording) stopRecording();
    if (!take) {
      speak('music.noTake');
      return;
    }
    playBtn.classList.add('is-on');
    playing = take.events.map((ev) => setTimeout(() => {
      SOUNDS[ev.inst](ev.arg, ev.ms);
      visuals[ev.inst]?.(ev.arg, ev.ms);
    }, ev.t));
    playing.push(setTimeout(stopPlaying, takeLength(take)));
  }
  let beat = 0;
  function startBeat() {
    let step = 0;
    const tick = () => {
      for (const pad of BEAT[step % BEAT.length]) instruments.kit(pad, 0.45);
      step += 1;
    };
    tick();
    beat = setInterval(tick, stepMs());
    beatBtn.classList.add('is-on');
    speak('music.beatOn');
  }
  function stopBeat() {
    clearInterval(beat);
    beat = 0;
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
    area.innerHTML = `<svg viewBox="0 0 300 300" class="drum-svg" role="img">
      <circle cx="150" cy="150" r="144" class="drum-rim" fill="#e0463c" stroke="${INK}" stroke-width="5"/>
      ${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `<circle cx="${150 + Math.cos(a) * 126}" cy="${150 + Math.sin(a) * 126}" r="5" fill="#ffd166" pointer-events="none"/>`; }).join('')}
      <circle cx="150" cy="150" r="104" class="drum-skin" fill="#f5deb3" stroke="${INK}" stroke-width="5"/>
      <circle cx="150" cy="150" r="30" fill="#e8c38f" pointer-events="none"/></svg>`;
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
        // The flute note goes into the recording when it ends, with its time.
        if (recording) {
          const r = addToTake(recording, since, { inst: 'sao', arg: i, ms: Math.round(performance.now() - since) });
          recording = r.take;
        }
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
    const lever = el('div', { class: 'bau-lever', attrs: { role: 'slider', 'aria-label': t('music.lever') } });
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
      const s = el('div', { class: 'tranh-string' }, [el('span', { class: 'tranh-bridge' })]);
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
    // The keyboard: eight colored keys. In portrait the low key is at the bottom.
    const keys = PIANO.map((_, i) => {
      const k = el('div', { class: 'piano-key', attrs: { role: 'button', 'aria-label': t('music.piano') } });
      k.style.setProperty('--key', KEY_COLORS[i]);
      area.append(k);
      return k;
    });
    visuals.piano = (i) => flash(keys[i], 'is-on');
    slideToPlay(area, (x, y) => keys.findIndex((k) => {
      const r = k.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }), (i, e) => note('piano', i, e));
  } else if (which === 'drums') {
    const pads = Object.fromEntries(PADS.map((pad) => {
      const b = el('button', { class: `drum-pad pad-${pad}`, html: PADS_ART[pad], attrs: { type: 'button', 'aria-label': t(`music.pad.${pad}`) } });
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
      const s = el('div', { class: 'guitar-string' });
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
  }
  screen.say([`music.${which}`, `music.how.${which}`]);
  return () => cleanups.forEach((fn) => fn());
}
