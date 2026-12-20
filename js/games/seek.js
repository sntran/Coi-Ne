// Game: Find it (Tìm đồ). A pile of pictures fills the scene. The list shows the pictures to find.
// A tap on another picture says its name, so the child learns words too.
// At level 4, Sỏi hides in the pile, and only a part of Sỏi shows.

import { t } from '../core/i18n.js';
import { speak, speakAll, stopSpeech } from '../core/speech.js';
import { sfx } from '../core/sound.js';
import { el, onTap, answer, wait, reloadGame } from '../core/ui.js';
import { picture } from '../core/images.js';
import { mascotMarkup } from '../core/mascot.js';
import { gameLevel } from '../core/state.js';
import { makeRound, itemAt, goodRound, SOI } from '../logic/seek.js';

const name = (pic) => (pic === SOI ? { key: 'soi.name' } : { key: `pic.${pic}` });

export function mount(screen) {
  const level = gameLevel('seek');
  let alive = true;
  let busy = false;
  let round = null;
  let found = [];
  let misses = 0;
  let missesSinceFind = 0;
  let scene = null;
  let nodes = [];
  let slots = [];
  let first = true;

  function place(node, it) {
    node.style.left = `${((it.x - it.size / 2) / round.w) * 100}%`;
    node.style.top = `${((it.y - it.size / 2) / round.h) * 100}%`;
    node.style.width = `${(it.size / round.w) * 100}%`;
    node.style.height = `${(it.size / round.h) * 100}%`;
    if (it.turn) node.style.transform = `rotate(${it.turn}deg)`;
  }

  function start() {
    const box = screen.stage.getBoundingClientRect();
    round = makeRound(level, Math.random, box.height > box.width);
    found = [];
    misses = 0;
    missesSinceFind = 0;
    busy = false;
    scene = el('button', { class: 'seek-scene', attrs: { type: 'button', 'aria-label': t('seek.scene') } });
    scene.style.setProperty('--ar', String(round.w / round.h));
    nodes = round.items.map((it) => {
      const node = it.pic === SOI
        ? el('div', { class: 'seek-item seek-soi', html: mascotMarkup('curious') })
        : picture(it.pic, 'seek-item');
      place(node, it);
      scene.append(node);
      return node;
    });
    scene.addEventListener('pointerdown', tap);
    // The places to find, for the play-through test.
    scene.dataset.targets = JSON.stringify(round.targets.map((i) => [round.items[i].x / round.w, round.items[i].y / round.h]));
    slots = round.targets.map((i) => {
      const it = round.items[i];
      const slot = el('button', {
        class: 'seek-slot',
        html: it.pic === SOI ? mascotMarkup('curious') : '',
        attrs: { type: 'button', 'aria-label': t(name(it.pic).key) },
      });
      if (it.pic !== SOI) slot.append(picture(it.pic));
      onTap(slot, () => speak('seek.find', { o: name(it.pic) }));
      return slot;
    });
    const list = el('div', { class: 'seek-list', attrs: { 'aria-label': t('seek.list') } }, slots);
    screen.stage.replaceChildren(el('div', { class: 'seek-layout' }, [list, scene]));
    const findAll = round.level === 4 ? ['seek.soiIntro'] : [...(first ? ['seek.intro'] : []), ...round.targets.map((i) => ({ key: 'seek.find', params: { o: name(round.items[i].pic) } }))];
    screen.say(findAll);
    first = false;
  }

  async function tap(e) {
    if (busy) return;
    const r = scene.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * round.w;
    const y = ((e.clientY - r.top) / r.height) * round.h;
    const i = itemAt(round, x, y);
    const slot = round.targets.indexOf(i);
    if (i < 0 || slot < 0 || found.includes(i)) {
      misses += 1;
      missesSinceFind += 1;
      sfx.tap();
      if (i >= 0 && !found.includes(i)) {
        // Another picture: say its name.
        const node = nodes[i];
        node.classList.remove('wiggle');
        void node.offsetWidth;
        node.classList.add('wiggle');
        speak('seek.notThis', { o: name(round.items[i].pic) });
      }
      if (missesSinceFind === 3) hint();
      return;
    }
    found.push(i);
    missesSinceFind = 0;
    sfx.pop();
    scene.querySelectorAll('.is-hint').forEach((n) => n.classList.remove('is-hint'));
    nodes[i].classList.add('is-found');
    if (round.items[i].pic === SOI) nodes[i].innerHTML = mascotMarkup('happy');
    slots[slot].classList.add('is-found');
    stopSpeech();
    const done = found.length === round.targets.length;
    const praise = round.level === 4 ? 'seek.soiFound' : 'seek.found';
    if (!done) {
      speak(praise, { o: name(round.items[i].pic) });
      return;
    }
    busy = true;
    await speakAll([{ key: praise, params: { o: name(round.items[i].pic) } }]);
    if (!alive) return;
    const res = await answer('seek', true, slots[slot], round.level === 4 ? [] : ['seek.allFound'], goodRound(misses, round.level));
    if (!alive) return;
    if (res.levelUp) return reloadGame();
    await wait(500);
    if (alive) start();
  }

  function hint() {
    const i = round.targets.find((k) => !found.includes(k));
    if (i === undefined) return;
    nodes[i].classList.add('is-hint');
    speak('seek.hint');
  }

  start();
  return () => { alive = false; };
}
