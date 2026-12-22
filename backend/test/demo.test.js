import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildDemo } from '../../problems/demo.js';

const { patterns } = JSON.parse(await readFile(new URL('../../problems/catalog.json', import.meta.url), 'utf8'));
const demo = buildDemo(patterns);

test('one independently graded exercise per roadmap pattern', () => {
  assert.equal(demo.length, 15);
  assert.equal(new Set(demo.map(row => row.problem.id)).size, 15);
  assert.deepEqual(demo.map(row => row.problem.patternId).sort(), patterns.map(p => p.id).sort());
  for (const { problem, hidden } of demo) {
    assert.equal(problem.samples.length, 2);
    assert.ok(hidden.length >= 6);
    assert.ok(!('hidden' in problem));
    assert.match(problem.statementMd, /https:\/\/leetcode\.com\/problems\//);
    const tests = [...problem.samples, ...hidden];
    assert.equal(new Set(tests.map(t => t.input)).size, tests.length);
    for (const t of tests) assert.ok(t.input.trim() && t.expected.trim() && !/NaN|undefined/.test(t.expected));
  }
});

test('sample answers and boundary cases', () => {
  const expected = {
    121: ['6','0','0'], 344: ['arduR','edoc','x'], 125: ['true','false','true'],
    3: ['5','1','1'], 217: ['true','false','false'], 509: ['13','3','0'],
    876: ['2 6','3 9','5'], 20: ['true','false','false'], 933: ['1 2 3 3','1 1','1'],
    704: ['2','-1','0'], 912: ['-3 1 4 4','0 2 10','1'], 104: ['3','2','0'],
    215: ['8','0','-2'], 200: ['2','1','0'], 70: ['5','13','1']
  };
  for (const {problem, hidden} of demo) {
    assert.deepEqual([...problem.samples, hidden[0]].map(t=>t.expected.trim()), expected[problem.id.slice(5)]);
  }
});
