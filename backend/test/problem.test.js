import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { oracle, countPairs, makeCases } from '../../problems/two-pointers/easy/relay-pair-budget/generator/generate.js';
import { loadCatalog } from '../../problems/catalog.js';

test('all frontend drafts are available for sample-only practice', async () => {
  const catalog = await loadCatalog();
  const source = await readFile(new URL('../../frontend/src/data/bank.ts', import.meta.url), 'utf8');
  const frontendBank = JSON.parse(source.split('export const bank: BankProblem[] = ')[1].trim().replace(/;$/, ''));
  assert.deepEqual(catalog.drafts, frontendBank);
  assert.equal(catalog.drafts.length, 75);
  assert.ok(catalog.drafts.every((draft) => draft.samples.length > 0));
});

test('pair boundaries and duplicate stations agree with the brute-force oracle', () => {
  for (let n=2; n<30; n++) {
    const a = Array.from({length:n}, (_,i) => Math.floor(i/3));
    for (let budget=0; budget<20; budget++) assert.equal(countPairs(a,budget),oracle(a,budget));
  }
  assert.equal(countPairs(Array(100000).fill(1),2),4999950000);
  assert.equal(countPairs(Array.from({length:100000},(_,i)=>i),100000),2500049999);
});
test('samples and stored hidden cases are reproducible', async () => {
  const dir = new URL('../../problems/two-pointers/easy/relay-pair-budget/',import.meta.url);
  const problem = JSON.parse(await readFile(new URL('public.json',dir),'utf8'));
  for (const t of problem.samples) {
    const [n,budget,...a] = t.input.trim().split(/\s+/).map(Number);
    assert.equal(n,a.length);
    assert.equal(oracle(a,budget),Number(t.expected));
  }
  const stored = JSON.parse(await readFile(new URL('tests/hidden.json',dir),'utf8'));
  assert.deepEqual(stored,makeCases());
});

test('graded questions include reference time and extra space', async () => {
  const { packages } = await loadCatalog();
  for (const { problem } of packages) {
    assert.match(problem.referenceComplexity.time, /^O\(/);
    assert.match(problem.referenceComplexity.space, /^O\(/);
  }
});
