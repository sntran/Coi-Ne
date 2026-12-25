// The list of the texts that a voice of the app must say. Usage: node tools/voices/texts.mjs [voice] > texts.json
//
// With the id of a voice (for example my-duyen), the list has only the texts for which this voice has no clip.
// Each entry: { name, say, group }. name is the clip name (js/logic/voicepack.js), say is the text with its
// marks (words from other languages as they sound), and group is the file of the pack.
//
// A text with a number or a name has one entry for each part between two marks, with each value that the games use.
// If this makes too many clips, the list has the short pieces, and the app joins them.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../site.js';
import { clipName, numberWords, planClips } from '../../js/logic/voicepack.js';
import { songWords } from '../../js/logic/nuna.js';
import { FRUITS as MARKET, BAG_FRUITS } from '../../js/logic/market.js';
import { THINGS } from '../../js/logic/numbers.js';
import { THINGS as SHARED } from '../../js/logic/share.js';
import { ANIMALS } from '../../js/logic/fish.js';
import { FRUITS as CARD_FRUITS } from '../../js/logic/cards.js';
import { PICTURES } from '../../js/logic/spot.js';
import { POOL } from '../../js/logic/seek.js';
import { FRUITS as CATCH } from '../../js/logic/fruit.js';
import { FRIENDS } from '../../js/logic/train.js';
import { STAR_COLORS } from '../../js/logic/kite.js';
import { FRIENDS as HELPED } from '../../js/logic/farm.js';
import { OLDER_BOOKS } from '../../js/logic/books.js';
import { valuesOfBooks } from './books.mjs';

const texts = JSON.parse(readFileSync(join(ROOT, 'lang/vi.json'), 'utf8'));
// The parents read these texts. The games do not speak them.
// The words on the pages of the calendar (calPage) are only to read.
// The cards on the title screen (loading, a new version) are for them too.
const SILENT = /^(settings|about|rec|dedication|camera|app|calPage|bookLabel)\.|^start\.(saving|loading|voice|ready|kept|updated)$/;
const ALSO = ['settings.holdHint', 'settings.rateSample', 'settings.speakerSample'];
// More letters than this for all the clips of one part: use the short pieces. (500 letters are about 40 seconds.)
const MAX_LETTERS = 500;
// A product ("bảy nhân ba bằng hai mươi mốt") is the lesson, so it gets natural clips up to this number of letters.
const FACT = /nhân .* bằng/, MAX_FACTS = 1600;
// A value with this many different texts or fewer keeps the words around it: "cho ba bạn nha".
const FEW = 12;

const under = (prefix, last = '') => Object.keys(texts).filter((k) => k.startsWith(prefix) && k.endsWith(last)).map((k) => texts[k]);
const pics = (ids) => ids.map((id) => texts[`pic.${id}`]);
const count = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => numberWords(from + i));
const things = THINGS.map((id) => texts[`thing.${id}.n`]);
const shared = [...SHARED, 'seedling'].map((id) => texts[`share.thing.${id}.n`]);
const market = Object.keys(MARKET).map((id) => texts[`market.fruit.${id}.n`]);
const cardFruits = CARD_FRUITS.map((id) => texts[`cards.fruit.${id}.n`]);
const sizes = [...under('color.'), ...under('shape.'), ...under('size.')].map((x) => x.split('.')[0]);
const tens = (step) => Array.from({ length: 100 / step }, (_, i) => numberWords((i + 1) * step));
const gifts = (...ids) => ids.map((id) => texts[`book.make.gifts.${id}`]);
const birds = ['wide', 'mid', 'tall'].map((id) => texts[`book.pour.birds.${id}`]);

// The values of each text with a variable. A text that is not here uses the values of its group.
const VALUES = {
  'oanquan.countKid': { n: count(0, 70) }, 'oanquan.countSoi': { n: count(0, 70) },
  numbers: { n: count(1, 20), a: count(1, 10), b: count(1, 10), t: things, t1: things, ta: things, tb: things },
  oantuti: { h: under('oantuti.hand.') },
  choichuyen: { n: count(1, 10) },
  letters: { w: under('abc.vi.', '.word'), s: under('abc.vi.', '.sound') },
  shapes: { d: under('shapes.design.') },
  sorting: { a: sizes, b: sizes },
  dots: { n: count(1, 30) },
  where: { p: under('where.pos.'), o: under('where.obj.') },
  'market.order1': { n: count(1, 7), f: market },
  market: { n: count(1, 7), n1: count(1, 7), n2: count(1, 7), b: count(1, 6), p: count(1, 6), f: market, f1: market, f2: market },
  'market.bagsResult': { n: count(1, 36), b: count(1, 6), p: count(1, 6), f: BAG_FRUITS.map((id) => texts[`market.fruit.${id}.n`]) },
  fest: { n: count(1, 10) },
  'share.howMany': { t: shared },
  share: { n: count(1, 20), f: count(1, 6), e: count(1, 10), r: count(1, 6), c: count(1, 6), t: shared.slice(0, -1), t1: shared.slice(0, -1), te: shared.slice(0, -1) },
  loco: { n: count(1, 10) }, dongdao: { n: count(1, 10) }, go: { n: count(1, 12) }, chess: { n: count(1, 12) },
  spot: { n: count(1, 9), o: pics(PICTURES), a: pics(PICTURES), b: pics(PICTURES) },
  seek: { o: [...pics(POOL), texts['soi.name']] },
  cards: { n: count(1, 5), o: cardFruits },
  fish: { n: count(0, 9), o: pics(ANIMALS), k: pics(ANIMALS) },
  lessons: { song: under('lessons.song.') },
  body: { n: count(1, 4), a: under('body.part.'), b: under('body.part.'), c: under('body.part.') },
  'bubbles.color': { c: STAR_COLORS.map((id) => texts[`color.${id}`]) },
  bubbles: { n: count(1, 20), s: under('abc.vi.', '.sound') },
  stork: { n: count(1, 10) },
  train: { n: count(1, 12), friend: pics(FRIENDS) },
  fruit: { n: count(1, 10), f: pics(CATCH), g: pics(CATCH) },
  kite: { n: count(1, 10), ...Object.fromEntries(['a', 'b', 'c'].map((v) => [v, STAR_COLORS.map((id) => texts[`color.${id}`])])) },
  cau: { n: count(1, 12), p: under('cau.part.') },
  'build.count': { n: count(1, 12), k: under('build.block.', '.n') },
  build: { n: count(2, 20), k: under('build.kind.'), f: pics(HELPED) },
  snow: { n: count(3, 20) },
  tet: { n: count(2, 15) },
  cal: { n: count(1, 31) },
  'book.magic.nhap.count': { n: tens(10) }, 'book.magic.nhap.done': { n: [numberWords(100)] }, 'book.magic.xuat.count': { n: tens(20) },
  'book.jar.sink.sink': { t: under('book.thing.') }, 'book.jar.sink.float': { t: under('book.thing.') },
  'book.pour.birds.few': { n: count(1, 3), who: birds }, 'book.pour.birds.none': { who: birds }, 'book.span.bag.have': { n: count(1, 6) },
  book: { n: count(1, 12), g: count(3, 5), a: gifts('elephant', 'rooster', 'horse'), p: gifts('tusk', 'spur', 'mane') },
  farm: { n: count(1, 8), c: under('farm.crop.', '.n'), f: pics(HELPED) },
};

// The problems of the books for older children: the values that come together, from the rules of the problems.
const REAL = Object.fromEntries(Object.entries(valuesOfBooks(OLDER_BOOKS)).map(([key, list]) => [key, list.map((some) => Object.fromEntries(Object.entries(some).map(([v, x]) => [v, typeof x === 'number' ? numberWords(x) : texts[x.key]])))]));

// Words from other languages. The voice says them as a Vietnamese person does.
const SOUNDS_LIKE = { 'yo-yo': 'dô dô', tulip: 'tu líp', "t'rưng": 'tơ rưng' };
const spoken = (text) => Object.entries(SOUNDS_LIKE).reduce((all, [word, sound]) => all.replaceAll(word, sound), text);

const list = new Map();
function add(say, group) {
  const clean = say.replace(/\s+/g, ' ').trim();
  const name = clipName(clean);
  if (name && !list.has(name)) list.set(name, { name, say: spoken(clean), group });
}

/** A text with real values: natural clips for each part that has few of them, and the words around the numbers for the other parts. */
function addReal(key, text, group) {
  for (const [, part, mark] of text.matchAll(/([^.,:;!?]+)([.,:;!?]*)/g)) {
    if (!part.includes('{')) { add(part + (mark[0] || ''), group); continue; }
    const all = [...new Set(REAL[key].map((some) => part.replace(/\{(\w+)\}/g, (m, v) => some[v])))];
    if (all.join('').length <= (FACT.test(part) ? MAX_FACTS : MAX_LETTERS)) for (const x of all) add(x + (mark[0] || ''), group);
    else for (const words of part.split(/\{\w+\}/)) if (words.trim()) add(words, group);
  }
}

const open = [];
for (const [key, text] of Object.entries(texts)) {
  if (SILENT.test(key) && !ALSO.includes(key)) continue;
  const group = key.split('.')[0];
  if (/\{/.test(text)) open.push([key, text, group]);
  else add(text, group);
}
// The đồng dao Nu na nu nống speaks each word with a tap.
for (const word of songWords(under('dongdao.nuna.'))) add(word, 'nunaWords');
for (let n = 0; n <= 100; n++) add(numberWords(n), 'num');

for (const [key, text, group] of open) {
  if (REAL[key]) { addReal(key, text, group); continue; }
  const values = VALUES[key] || VALUES[group];
  for (const [, part, mark] of text.matchAll(/([^.,:;!?]+)([.,:;!?]*)/g)) {
    const names = [...part.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    for (const v of names) if (!values?.[v]) throw new Error(`tools/voices/texts.mjs has no values for {${v}} in ${key}`);
    const fill = (some) => part.replace(/\{(\w+)\}/g, (m, v) => some[v]);
    const vars = [...new Set(names)];
    const combos = vars.reduce((n, v) => n * values[v].length, 1);
    const letters = combos * (part.replace(/\{\w+\}/g, '').length + vars.reduce((n, v) => n + values[v].join('').length / values[v].length, 0));
    if (letters <= MAX_LETTERS) {
      let all = [{}];
      for (const v of vars) all = all.flatMap((some) => values[v].map((x) => ({ ...some, [v]: x })));
      for (const some of all) add(fill(some) + (mark[0] || ''), group);
      continue;
    }
    // The pieces: a number together with its thing, a value with the words around it, and the words between.
    const tokens = part.split(/(\{\w+\} \{\w+\}|\{\w+\})/).filter((x) => x.trim());
    const fillAll = (token) => {
      const inside = [...token.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      return inside.reduce((all, v) => all.flatMap((x) => values[v].map((y) => x.replace(`{${v}}`, y))), [token]);
    };
    for (let i = 0; i < tokens.length; i++) {
      if (!tokens[i].includes('{') || fillAll(tokens[i]).length > FEW) continue;
      if (i && !tokens[i - 1].includes('{')) tokens.splice(i - 1, 2, tokens[i - 1] + tokens[i]) && i--;
      if (tokens[i + 1] && !tokens[i + 1].includes('{')) tokens.splice(i, 2, tokens[i] + tokens[i + 1]);
    }
    for (const token of tokens) {
      const all = fillAll(token);
      if (all.length <= 170) for (const x of all) add(x, group);
      else for (const v of token.matchAll(/\{(\w+)\}/g)) for (const x of values[v[1]]) add(x, group);
    }
  }
}

export const VOICE_TEXTS = [...list.values()];

/** Each spoken text with a variable, with some of its values, to test that the clips can join. */
export function sentences(perText = 40) {
  return open.flatMap(([key, text, group]) => {
    if (REAL[key]) return REAL[key].map((some) => text.replace(/\{(\w+)\}/g, (m, v) => some[v]));
    const values = VALUES[key] || VALUES[group];
    return Array.from({ length: perText }, (_, i) => text.replace(/\{(\w+)\}/g, (m, v) => values[v][(i * 7 + v.charCodeAt(0) + (v.charCodeAt(1) || 0) * 3) % values[v].length]));
  });
}

if (process.argv[1]?.endsWith('texts.mjs')) {
  const file = process.argv[2] && join(ROOT, 'data/voices', `${process.argv[2]}.json`);
  const have = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).clips : {};
  const wanted = VOICE_TEXTS.filter((x) => !have[x.name]);
  console.log(JSON.stringify(wanted, null, 1));
  const names = new Set(VOICE_TEXTS.map((x) => x.name));
  const bad = sentences().filter((s) => !planClips(s, (n) => names.has(n)));
  console.error(`${wanted.length} of ${VOICE_TEXTS.length} clips to make, ${wanted.reduce((n, x) => n + x.say.length, 0)} letters. Sentences that do not join: ${bad.length}`, bad.slice(0, 5));
}
