// Runs every graded question's reference solutions through the real sandbox.
// Each optimal.{java,py,cpp} must be Accepted on samples + hidden tests; brute.java, when present,
// must exceed the time limit (that is what makes the question require the intended technique).
// Usage: npm run test:questions [-- <question-id>]   (needs Docker and npm run setup:local)
import { readFile, access } from 'node:fs/promises';
import { loadCatalog } from '../problems/catalog.js';
import { judge } from '../judge/src/sandbox.js';

const only = process.argv[2];
const { packages } = await loadCatalog();
let failed = 0;
for (const { path, problem } of packages.filter((p) => !only || p.problem.id === only)) {
  const dir = new URL(`../problems/${path}/`, import.meta.url);
  const hidden = JSON.parse(await readFile(new URL('tests/hidden.json', dir), 'utf8'));
  const tests = [...problem.samples.map((t) => ({ ...t, hidden: false })), ...hidden.map((t) => ({ ...t, hidden: true }))];
  for (const [file, language, want] of [['optimal.java', 'JAVA', 'ACCEPTED'], ['optimal.py', 'PYTHON', 'ACCEPTED'], ['optimal.cpp', 'CPP', 'ACCEPTED'], ['brute.java', 'JAVA', 'TIME_LIMIT_EXCEEDED']]) {
    const file$ = new URL(`solutions/${file}`, dir);
    if (!(await access(file$).then(() => true, () => false))) { console.log(`skip ${problem.id} ${file} (missing)`); continue; }
    const r = await judge(await readFile(file$, 'utf8'), tests, { timeLimitMs: problem.timeLimitMs, memoryLimitMb: problem.memoryLimitMb, language });
    const ok = r.verdict === want;
    if (!ok) failed++;
    const slowest = Math.max(0, ...r.results.filter((x) => x.passed).map((x) => x.timeMs));
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${problem.id} ${file}: ${r.verdict} ${r.testsPassed}/${r.totalTests}, slowest passing test ${slowest} ms of ${problem.timeLimitMs}${ok ? '' : ` (expected ${want})`}`);
  }
}
if (failed) { console.error(`${failed} check(s) failed`); process.exit(1); }
