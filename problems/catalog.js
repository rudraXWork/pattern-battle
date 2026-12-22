import { buildDemo } from './demo.js';
import { readFile } from 'node:fs/promises';

export async function loadCatalog() {
  const catalog = JSON.parse(await readFile(new URL('./catalog.json', import.meta.url), 'utf8'));
  const drafts = JSON.parse(await readFile(new URL('./drafts.json', import.meta.url), 'utf8'));
  const packages = await Promise.all(catalog.packages.map(async (path) => {
    const problem = JSON.parse(await readFile(new URL(`./${path}/public.json`, import.meta.url), 'utf8'));
    if (!catalog.patterns.some((p) => p.id === problem.patternId)) throw new Error(`Unknown pattern for ${problem.id}`);
    if (!Number.isInteger(problem.timeLimitMs) || problem.timeLimitMs <= 0 || !Number.isInteger(problem.memoryLimitMb) || problem.memoryLimitMb < 128) throw new Error(`Invalid sandbox limits for ${problem.id}; use positive milliseconds and at least 128 MB`);
    return { path, problem };
  }));
  if (new Set(packages.map((p) => p.problem.id)).size !== packages.length) throw new Error('Duplicate problem id in catalog');
  const ids = new Set(packages.map((p) => p.problem.id));
  for (const draft of drafts) {
    if (ids.has(draft.id) || !catalog.patterns.some((p) => p.id === draft.patternId) || !draft.samples?.length) throw new Error(`Invalid draft problem: ${draft.id}`);
    ids.add(draft.id);
  }
  return { patterns: catalog.patterns, packages, drafts, demo: buildDemo(catalog.patterns) };
}
