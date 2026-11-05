import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { initialize, query, transaction, pool } from '../../backend/src/db.js';
import { judge, command } from './sandbox.js';
import { loadCatalog } from '../../problems/catalog.js';

await initialize();
const catalog = await loadCatalog();
const problemPaths = new Map(catalog.packages.map(({ path, problem }) => [problem.id, path]));
const image = process.env.JUDGE_IMAGE ?? 'pattern-battle-runner:local';
const probe = await command(['image','inspect',image]);
if (probe.code !== 0) throw new Error('Build the sandbox first: npm run setup:local');
const id = randomUUID();
let stopping = false;
const heartbeat = () => query('INSERT INTO judge_workers(id,heartbeat_at) VALUES($1,now()) ON CONFLICT(id) DO UPDATE SET heartbeat_at=now()', [id]);
await heartbeat();
const timer = setInterval(() => { void heartbeat().catch(console.error); }, 3000);
process.on('SIGINT', () => { stopping = true; });
process.on('SIGTERM', () => { stopping = true; });
console.log('Judge ready for Java, Python, and C++. Waiting for submissions.');
try {
  while (!stopping) {
    await query("UPDATE submissions SET verdict='JUDGE_ERROR',finished_at=now(),result=$1 WHERE verdict='RUNNING' AND claimed_at<now()-interval '2 minutes'", [{ runtimeError: 'The worker stopped while judging. Please resubmit.' }]);
    const job = await transaction(async (db) => {
      const { rows: [row] } = await db.query("SELECT s.*,p.data FROM submissions s JOIN problems p ON p.id=s.problem_id WHERE s.verdict='PENDING' ORDER BY s.created_at FOR UPDATE OF s SKIP LOCKED LIMIT 1");
      if (!row) return null;
      await db.query("UPDATE submissions SET verdict='RUNNING',claimed_at=now(),worker_id=$2 WHERE id=$1", [row.id,id]);
      return row;
    });
    if (!job) { await new Promise((r) => setTimeout(r, 300)); continue; }
    const samples = job.data.samples.map((t) => ({ ...t, hidden: false }));
    // Paths come from the vetted problem package, never from submitted code.
    const path = problemPaths.get(job.problem_id);
    const hidden = job.mode === 'SUBMIT' ? JSON.parse(await readFile(new URL(`../../problems/${path}/tests/hidden.json`, import.meta.url), 'utf8')).map((t) => ({ ...t, hidden: true })) : [];
    const result = await judge(job.source_code, [...samples, ...hidden], { ...job.data, language: job.language });
    await transaction(async (db) => {
      const { rowCount } = await db.query("UPDATE submissions SET verdict=$2,result=$3,finished_at=now() WHERE id=$1 AND verdict='RUNNING' AND worker_id=$4", [job.id,result.verdict,result,id]);
      if (!rowCount) return;
      if (result.verdict === 'ACCEPTED' && job.mode === 'SUBMIT') {
        await db.query('INSERT INTO solved(user_id,problem_id,submission_id) SELECT id,$2,$3 FROM users WHERE id=$1 AND NOT guest ON CONFLICT DO NOTHING', [job.user_id, job.problem_id, job.id]);
      }
      await db.query('INSERT INTO notifications(id,user_id,data) VALUES($1,$2,$3)', [randomUUID(),job.user_id,{ kind: 'VERDICT', title: `${result.verdict.replaceAll('_',' ')}: ${job.data.title}`, body: `${result.testsPassed}/${result.totalTests} tests passed`, href: `/questions/${job.problem_id}` }]);
    });
    console.log(`${job.id}: ${result.verdict}`);
  }
} finally {
  clearInterval(timer);
  await query('DELETE FROM judge_workers WHERE id=$1', [id]);
  await pool.end();
}
