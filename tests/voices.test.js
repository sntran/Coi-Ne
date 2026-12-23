import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, cachedFiles, voiceFiles } from '../tools/site.js';
import { sentences, VOICE_TEXTS } from '../tools/voices/texts.mjs';
import {
  clipName, clipRate, DEFAULT_SPEAKER, downloadOrder, joinSounds, normalizeSpeaker, NORMAL_RATE, numberWords,
  PART_GAP, partsOf, PIECE_GAP, planClips, SPEAKERS, trimSound, wavBytes,
} from '../js/logic/voicepack.js';
import { readJson, readText } from './helpers.js';

const vi = readJson('lang/vi.json');
const VOICES = SPEAKERS.filter((s) => s !== 'device');
const has = (...names) => (n) => names.includes(n);

test('the words of a number are the same as in the texts', () => {
  for (let n = 0; n <= 100; n++) if (vi[`num.${n}`]) assert.equal(numberWords(n), vi[`num.${n}`], String(n));
  assert.equal(numberWords(21), 'hai mươi mốt');
  assert.equal(numberWords(55), 'năm mươi lăm');
});

test('the name of a clip has no marks at the ends, and numbers are words', () => {
  assert.equal(clipName('Coi nè!'), 'coi nè');
  assert.equal(clipName('  Con lên 3,\n rồi 15. '), 'con lên ba, rồi mười lăm');
  assert.equal(clipName('Bạn Tí có 2024 viên.'), 'bạn tí có 2024 viên');
  assert.deepEqual(partsOf('Đều rồi! Mỗi bạn có 2 viên kẹo.'), ['đều rồi', 'mỗi bạn có hai viên kẹo']);
  assert.equal(clipName('!?'), '');
});

test('a text uses its own clip first, and then the smallest number of clips', () => {
  assert.deepEqual(planClips('Má dặn con.', has('má dặn con', 'má', 'dặn con')), [['má dặn con']]);
  assert.deepEqual(planClips('Mua 3 trái dừa nha!', has('mua', 'ba', 'trái dừa', 'ba trái dừa', 'nha')), [['mua', 'ba trái dừa', 'nha']]);
  assert.deepEqual(planClips('Chỗ này: con cá đổi màu!', has('chỗ này', 'con cá', 'đổi màu')), [['chỗ này'], ['con cá', 'đổi màu']]);
  // One word has no clip: the voice does not say the text at all.
  assert.equal(planClips('Mua 3 trái cóc nha!', has('mua', 'ba', 'nha')), null);
  assert.equal(planClips('...', has('')), null);
  // Too many short clips sound like a list of words.
  assert.equal(planClips('a b c d e f g h', has(...'abcdefgh')), null);
});

test('a bad voice setting becomes the first voice of the app', () => {
  assert.equal(normalizeSpeaker('device'), 'device');
  assert.equal(normalizeSpeaker('robot'), DEFAULT_SPEAKER);
  assert.equal(normalizeSpeaker(undefined), DEFAULT_SPEAKER);
  for (const s of SPEAKERS) assert.ok(vi[`settings.speaker.${s}`], s);
});

test('the speed of a clip follows the speed in the settings', () => {
  assert.equal(clipRate(NORMAL_RATE), 1);
  assert.ok(clipRate(0.5) < 0.6 && clipRate(0.5) >= 0.5);
  assert.ok(clipRate(1.3) > 1.4 && clipRate(1.3) <= 1.5);
});

test('joined sounds have no quiet ends, and a short pause between them', () => {
  const sound = Float32Array.from([0, 0.001, 0.5, -0.5, 0, 0.25, 0.002, 0]);
  assert.deepEqual([...trimSound(sound)], [0.5, -0.5, 0, 0.25]);
  assert.equal(trimSound(new Float32Array(9)).length, 0);
  const out = joinSounds([[sound, sound], [sound]], 1000);
  assert.equal(out.length, 12 + PIECE_GAP * 1000 + PART_GAP * 1000);
  assert.equal(out[0], 0.5);
  assert.equal(out[4 + PIECE_GAP * 1000], 0.5);
  assert.equal(out[8 + (PIECE_GAP + PART_GAP) * 1000 + 3], 0.25);
});

test('the joined sound is a correct WAV file', () => {
  const v = new DataView(wavBytes(Float32Array.from([0, 1, -1, 2]), 24000));
  const word = (at) => String.fromCharCode(...[0, 1, 2, 3].map((i) => v.getUint8(at + i)));
  assert.equal(word(0) + word(8) + word(12) + word(36), 'RIFFWAVEfmt data');
  assert.equal(v.getUint32(24, true), 24000);
  assert.equal(v.getUint32(40, true), 8);
  assert.equal(v.byteLength, 52);
  assert.deepEqual([0, 1, 2, 3].map((i) => v.getInt16(44 + i * 2, true)), [0, 32767, -32767, 32767]);
});

test('the sounds of the start come first in the download', () => {
  assert.deepEqual(downloadOrder(['abc', 'praise', 'where', 'soi']), ['soi', 'praise', 'abc', 'where']);
});

test('each text with a number or a name joins from the clips in the list', () => {
  const names = new Set(VOICE_TEXTS.map((x) => x.name));
  for (const text of sentences()) assert.ok(planClips(text, (n) => names.has(n)), text);
  for (const { say } of VOICE_TEXTS) assert.doesNotMatch(say, /[{}]/);
});

for (const voice of VOICES) {
  const { files, clips } = readJson(`data/voices/${voice}.json`);
  const names = Object.keys(files);

  test(`${voice}: the files are complete, and each clip is a sound of its own`, () => {
    const packs = names.map((name) => {
      const bytes = readFileSync(join(ROOT, 'voices', voice, `${name}.mp3`));
      assert.equal(bytes.length, files[name][1], name);
      assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0, 8), files[name][0], name);
      return bytes;
    });
    assert.deepEqual(voiceFiles().filter((f) => f.startsWith(`voices/${voice}/`)), names.map((n) => `voices/${voice}/${n}.mp3`).sort());
    const ends = names.map(() => 0);
    for (const [name, [file, at, length]] of Object.entries(clips)) {
      assert.equal(at, ends[file], name);
      ends[file] += length;
      // An MP3 frame starts with 11 set bits. Speech has 4 to 25 letters in a second, and the file has 5,000 bytes.
      assert.equal(packs[file][at], 0xff, name);
      assert.ok(length > 1000 && length < 5000 * (1.5 + name.length / 4), `${name}: ${length} bytes`);
    }
    assert.deepEqual(ends, names.map((n) => files[n][1]));
  });

  // A new text has no clip until somebody runs the tools in tools/voices. Until then, the device speaks it.
  test(`${voice}: the voice can say almost all the texts`, () => {
    const missing = VOICE_TEXTS.filter((x) => !(x.name in clips));
    assert.ok(missing.length <= VOICE_TEXTS.length * 0.05, `${missing.length} texts have no clip. See "Voices of the app" in README.md.`);
    const mute = sentences().filter((text) => !planClips(text, (n) => n in clips));
    assert.ok(mute.length <= 40, `for example: ${mute[0]}`);
  });
}

test('the service worker keeps the lists of the voices, but not the sounds', () => {
  const cached = cachedFiles();
  for (const voice of VOICES) assert.ok(cached.includes(`data/voices/${voice}.json`), voice);
  assert.equal(cached.some((f) => f.startsWith('voices/')), false);
  const sw = readText('sw.js');
  assert.match(sw, /const VOICE_CACHE = 'coine-voices';/);
  assert.match(readText('js/core/voicepack.js'), /VOICE_CACHE = 'coine-voices'/);
  assert.match(sw, /\[CACHE, LAZY_CACHE, VOICE_CACHE\]\.includes\(n\)/);
});
