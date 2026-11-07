import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Independent O(n^2) oracle: try every start, extend while the charge lasts.
export function oracle(d, energy) {
  let best = 0;
  for (let i = 0; i < d.length; i++) {
    let used = 0n;
    for (let j = i; j < d.length; j++) {
      used += BigInt(d[j]);
      if (used > energy) break;
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}

export function longest(d, energy) {
  let left = 0, used = 0n, best = 0;
  for (let right = 0; right < d.length; right++) {
    used += BigInt(d[right]);
    while (used > energy) used -= BigInt(d[left++]);
    best = Math.max(best, right - left + 1);
  }
  return best;
}

const fmt = (d, e) => `${d.length} ${e}\n${d.join(' ')}\n`;

export function makeCases() {
  let seed = 51731;
  const random = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % n; };
  const small = [
    [[5], 4n], [[5], 5n], [[0], 0n], [[0, 0, 0], 0n], [[3, 9, 1, 1, 1, 8], 3n],
    [[10, 10, 10], 9n], [[1, 2, 3, 4, 5], 15n], [[1000000000, 1000000000], 1999999999n],
  ];
  for (let i = 0; i < 10; i++) {
    const d = Array.from({ length: 5 + random(60) }, () => (random(4) === 0 ? 0 : random(25)));
    small.push([d, BigInt(random(80))]);
  }
  const cases = small.map(([d, e]) => {
    const want = oracle(d, e);
    if (want !== longest(d, e)) throw new Error('oracle mismatch');
    return { input: fmt(d, e), expected: `${want}\n` };
  });
  // 64-bit totals: 100000 segments of 1e9 sum to 1e14; a 32-bit accumulator overflows.
  const heavy = Array(100000).fill(1000000000);
  cases.push({ input: fmt(heavy, 100000000000000n), expected: '100000\n' });
  cases.push({ input: fmt(heavy, 99999999999999n), expected: '99999\n' });
  // Performance: everything fits, so a quadratic scan never breaks early.
  const light = Array.from({ length: 100000 }, () => random(3));
  cases.push({ input: fmt(light, 1000000n), expected: `${longest(light, 1000000n)}\n` });
  const mixed = Array.from({ length: 100000 }, () => random(10) === 0 ? 900000 + random(100000) : random(1000));
  cases.push({ input: fmt(mixed, 3000000n), expected: `${longest(mixed, 3000000n)}\n` });
  return cases;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await writeFile(new URL('../tests/hidden.json', import.meta.url), JSON.stringify(makeCases(), null, 2) + '\n');
}
