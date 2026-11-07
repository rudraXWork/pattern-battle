import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Independent O(n^2) oracle straight from the definition (checkpoints are 1-based).
export function oracle(t) {
  let n = 0;
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) if (t[j] - t[i] === j - i) n++;
  return n;
}

export function steadyPairs(t) {
  const seen = new Map();
  let pairs = 0;
  t.forEach((v, i) => {
    const key = v - i;
    const before = seen.get(key) ?? 0;
    pairs += before;
    seen.set(key, before + 1);
  });
  return pairs;
}

const fmt = (t) => `${t.length}\n${t.join(' ')}\n`;

export function makeCases() {
  let seed = 90417;
  const random = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % n; };
  const small = [[7], [3, 4], [4, 3], [5, 5], [0, 1, 2, 3, 4], [10, 9, 8, 7], [1, 3, 3, 4, 7, 6], [0, 2, 2, 4, 4, 6]];
  for (let i = 0; i < 10; i++) {
    const base = random(6);
    small.push(Array.from({ length: 5 + random(70) }, (_, k) => k + base + random(4) - random(4)));
  }
  const cases = small.map((t) => {
    const want = oracle(t);
    if (want !== steadyPairs(t)) throw new Error('oracle mismatch');
    return { input: fmt(t), expected: `${want}\n` };
  });
  // Every pair is steady: 100000 * 99999 / 2 needs 64 bits.
  cases.push({ input: fmt(Array.from({ length: 100000 }, (_, i) => i + 1000)), expected: '4999950000\n' });
  // Large values, no two keys equal.
  const apart = Array.from({ length: 100000 }, (_, i) => 1000000000 - i * 7);
  cases.push({ input: fmt(apart), expected: '0\n' });
  // Large mixed case: a few hundred distinct drifts.
  const mixed = Array.from({ length: 100000 }, (_, i) => i + 500000 + random(300) * 1000);
  cases.push({ input: fmt(mixed), expected: `${steadyPairs(mixed)}\n` });
  return cases;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await writeFile(new URL('../tests/hidden.json', import.meta.url), JSON.stringify(makeCases(), null, 2) + '\n');
}
