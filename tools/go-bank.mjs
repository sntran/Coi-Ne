// Make data/go-puzzles.json from the puzzle bank of Tower Go (github.com/sntran/Go).
// The bank is the file priv/puzzles/bank.etf in the Erlang external term format.
//
//   node tools/go-bank.mjs ../Go/priv/puzzles/bank.etf
//
// The tool keeps the puzzles of 5 x 5 and 7 x 7 places. A larger board is too small to touch on a phone.
// It keeps the board, the goal, the answer, and hideRoads (the game does not show the roads).
// Coi Nè has its own texts for the puzzles.

import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';
import { ROOT } from './site.js';

export function decodeTerm(buf) {
  if (buf[0] !== 131) throw new Error('This is not an Erlang term file.');
  let b = buf;
  let i = 1;
  if (b[1] === 80) {
    b = Buffer.concat([Buffer.from([131]), inflateSync(b.subarray(6))]);
  }
  const atom = (s) => ({ true: true, false: false, nil: null }[s] ?? `:${s}`);
  const read = () => {
    const tag = b[i++];
    switch (tag) {
      case 97: return b[i++];
      case 98: { const v = b.readInt32BE(i); i += 4; return v; }
      case 70: { const v = b.readDoubleBE(i); i += 8; return v; }
      case 100: case 118: { const n = b.readUInt16BE(i); const s = b.toString('utf8', i + 2, i + 2 + n); i += 2 + n; return atom(s); }
      case 115: case 119: { const n = b[i]; const s = b.toString('utf8', i + 1, i + 1 + n); i += 1 + n; return atom(s); }
      case 104: { const n = b[i++]; return { tuple: Array.from({ length: n }, read) }; }
      case 105: { const n = b.readUInt32BE(i); i += 4; return { tuple: Array.from({ length: n }, read) }; }
      case 106: return [];
      case 107: { const n = b.readUInt16BE(i); const v = [...b.subarray(i + 2, i + 2 + n)]; i += 2 + n; return v; }
      case 108: {
        const n = b.readUInt32BE(i); i += 4;
        const out = Array.from({ length: n }, read);
        read();
        return out;
      }
      case 109: { const n = b.readUInt32BE(i); const s = b.subarray(i + 4, i + 4 + n); i += 4 + n; return s; }
      case 110: case 111: {
        let n;
        if (tag === 110) n = b[i++]; else { n = b.readUInt32BE(i); i += 4; }
        const sign = b[i++];
        let v = 0n;
        for (let k = n - 1; k >= 0; k--) v = (v << 8n) + BigInt(b[i + k]);
        i += n;
        return Number(sign ? -v : v);
      }
      case 116: {
        const n = b.readUInt32BE(i); i += 4;
        const map = new Map();
        for (let k = 0; k < n; k++) { const key = read(); map.set(key, read()); }
        return map;
      }
      default: throw new Error(`Unknown term tag ${tag} at ${i - 1}.`);
    }
  };
  return read();
}

const get = (map, key) => map.get(`:${key}`);
// A name can be an atom (":name") or a binary.
const name = (v) => (Buffer.isBuffer(v) ? v.toString('utf8') : String(v).replace(/^:/, ''));
const pt = (n, t) => t.tuple[0] * n + t.tuple[1];

export function convert(bank) {
  const out = [];
  for (const p of get(bank, 'puzzles')) {
    const n = get(p, 'size');
    if (n !== 5 && n !== 7) continue;
    const goal = get(p, 'goal');
    out.push({
      id: name(get(p, 'id')),
      size: n,
      template: name(get(p, 'template')),
      blue: get(p, 'blue').map((t) => pt(n, t)).sort((a, b) => a - b),
      red: get(p, 'red').map((t) => pt(n, t)).sort((a, b) => a - b),
      goal: { type: name(get(goal, 'type')), target: pt(n, get(goal, 'target')), moves: get(goal, 'moves') },
      answer: pt(n, get(p, 'answer')),
      ...(get(p, 'hide_roads') ? { hideRoads: true } : {}),
    });
  }
  return out.sort((a, b) => a.size - b.size || a.goal.moves - b.goal.moves || a.goal.type.localeCompare(b.goal.type) || a.id.localeCompare(b.id));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) {
    console.error('Give the path of bank.etf from Tower Go.');
    process.exit(1);
  }
  const puzzles = convert(decodeTerm(readFileSync(file)));
  const lines = puzzles.map((p) => `  ${JSON.stringify(p)}`).join(',\n');
  writeFileSync(join(ROOT, 'data', 'go-puzzles.json'), `[\n${lines}\n]\n`);
  console.log(`data/go-puzzles.json: ${puzzles.length} puzzles`);
}
