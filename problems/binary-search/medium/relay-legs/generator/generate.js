import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Independent oracle: exact DP over (legs used, runners used). O(n^2 k), small cases only.
export function oracle(legs, k) {
  const n = legs.length;
  const prefix = [0];
  for (const l of legs) prefix.push(prefix.at(-1) + l);
  const INF = Number.MAX_SAFE_INTEGER;
  let prev = Array(n + 1).fill(INF);
  prev[0] = 0;
  for (let r = 1; r <= k; r++) {
    const cur = Array(n + 1).fill(INF);
    for (let i = 1; i <= n; i++) {
      for (let j = r - 1; j < i; j++) {
        if (prev[j] === INF) continue;
        cur[i] = Math.min(cur[i], Math.max(prev[j], prefix[i] - prefix[j]));
      }
    }
    prev = cur;
  }
  return prev[n];
}

const runnersNeeded = (legs, limit) => {
  let runners = 1, current = 0;
  for (const l of legs) {
    if (current + l > limit) { runners++; current = 0; }
    current += l;
  }
  return runners;
};

export function longestRun(legs, k) {
  let lo = Math.max(...legs), hi = legs.reduce((a, b) => a + b, 0);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (runnersNeeded(legs, mid) <= k) hi = mid; else lo = mid + 1;
  }
  return lo;
}

const fmt = (legs, k) => `${legs.length} ${k}\n${legs.join(' ')}\n`;

export function makeCases() {
  let seed = 64223;
  const random = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % n; };
  const small = [[[9], 1], [[3, 3, 3], 3], [[3, 3, 3], 1], [[1, 1, 10, 1, 1], 2], [[10, 1, 1, 1, 1], 5], [[2, 4, 6, 8], 2], [[5, 5, 5, 5, 5, 5], 4]];
  for (let i = 0; i < 10; i++) {
    const legs = Array.from({ length: 4 + random(30) }, () => 1 + random(i < 5 ? 9 : 10000));
    small.push([legs, 1 + random(legs.length)]);
  }
  const cases = small.map(([legs, k]) => {
    const want = oracle(legs, k);
    if (want !== longestRun(legs, k)) throw new Error('oracle mismatch');
    return { input: fmt(legs, k), expected: `${want}\n` };
  });
  // One runner covers everything: 100000 legs of 10000 km is 1e9, still exact in 32-bit but close.
  cases.push({ input: fmt(Array(100000).fill(10000), 1), expected: '1000000000\n' });
  // Large uneven relays. The answer comes from the checked binary search above.
  for (const k of [2, 37, 5000]) {
    const legs = Array.from({ length: 100000 }, () => 1 + random(10000));
    cases.push({ input: fmt(legs, k), expected: `${longestRun(legs, k)}\n` });
  }
  // Every runner takes exactly one leg.
  const singles = Array.from({ length: 100000 }, () => 1 + random(10000));
  cases.push({ input: fmt(singles, 100000), expected: `${Math.max(...singles)}\n` });
  return cases;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await writeFile(new URL('../tests/hidden.json', import.meta.url), JSON.stringify(makeCases(), null, 2) + '\n');
}
