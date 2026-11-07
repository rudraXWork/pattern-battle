import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Independent O(n^2) oracle: scan east from every tower.
export function oracle(h) {
  let lost = 0, total = 0;
  for (let i = 0; i < h.length; i++) {
    let j = i + 1;
    while (j < h.length && h[j] <= h[i]) j++;
    if (j === h.length) lost++; else total += j - i;
  }
  return `${lost} ${total}`;
}

export function signals(h) {
  const stack = [];
  let lost = 0, total = 0;
  for (let i = h.length - 1; i >= 0; i--) {
    while (stack.length && h[stack[stack.length - 1]] <= h[i]) stack.pop();
    if (stack.length) total += stack[stack.length - 1] - i; else lost++;
    stack.push(i);
  }
  return `${lost} ${total}`;
}

const fmt = (h) => `${h.length}\n${h.join(' ')}\n`;

export function makeCases() {
  let seed = 33871;
  const random = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % n; };
  const small = [[5], [1, 2], [2, 1], [3, 3], [1, 2, 3, 4], [4, 3, 2, 1], [2, 1, 2, 1, 3], [5, 1, 1, 1, 1, 6]];
  for (let i = 0; i < 10; i++) small.push(Array.from({ length: 5 + random(70) }, () => 1 + random(i < 5 ? 6 : 1000)));
  const cases = small.map((h) => {
    const want = oracle(h);
    if (want !== signals(h)) throw new Error('oracle mismatch');
    return { input: fmt(h), expected: `${want}\n` };
  });
  // Strictly falling skyline: nobody is ever heard and a naive scan walks to the end every time.
  cases.push({ input: fmt(Array.from({ length: 200000 }, (_, i) => 1000000000 - i)), expected: '200000 0\n' });
  // One giant at the far east, everything else equal: equal heights do not receive; the sum needs 64 bits.
  const plateau = [...Array(199999).fill(7), 8];
  cases.push({ input: fmt(plateau), expected: `${signals(plateau)}\n` });
  const mixed = Array.from({ length: 200000 }, () => 1 + random(1000000000));
  cases.push({ input: fmt(mixed), expected: `${signals(mixed)}\n` });
  return cases;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await writeFile(new URL('../tests/hidden.json', import.meta.url), JSON.stringify(makeCases(), null, 2) + '\n');
}
