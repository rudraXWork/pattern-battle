import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function oracle(a, budget) {
  let n = 0;
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] + a[j] <= budget) n++;
  return n;
}

export function countPairs(a, budget) {
  let left = 0, right = a.length - 1, count = 0;
  while (left < right) {
    if (a[left] + a[right] <= budget) { count += right - left; left++; }
    else right--;
  }
  return count;
}

export function makeCases() {
  let seed = 72841;
  const random = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % n; };
  const cases = [ [[0,0],0], [[1,2],2], [[1,2],3], [[1,1,1,1,2,2],3], [[0,1,2,3,4,9],5], [[500000,500000,1000000],1000000] ];
  for (let i = 0; i < 6; i++) {
    const a = Array.from({ length: 20 + random(40) }, () => random(30)).sort((a,b) => a-b);
    cases.push([a, random(60)]);
  }
  const result = cases.map(([a,b]) => ({ input: `${a.length} ${b}\n${a.join(' ')}\n`, expected: `${oracle(a,b)}\n` }));
  result.push({ input: `100000 2\n${Array(100000).fill(1).join(' ')}\n`, expected: '4999950000\n' });
  result.push({ input: `100000 100000\n${Array.from({ length: 100000 }, (_, i) => i).join(' ')}\n`, expected: '2500049999\n' });
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await writeFile(new URL('../tests/hidden.json', import.meta.url), JSON.stringify(makeCases(), null, 2) + '\n');
}
