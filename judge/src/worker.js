import { randomUUID } from 'node:crypto';
import { availableParallelism } from 'node:os';
import { readFile } from 'node:fs/promises';
import { initialize, query, transaction, pool } from '../../backend/src/db.js';
import { judge, command } from './sandbox.js';
import { loadCatalog } from '../../problems/catalog.js';

await initialize();
const catalog = await loadCatalog();
const demoTests = new Map(catalog.demo.map(({problem, hidden}) => [problem.id, hidden]));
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

// Submissions judged at the same time by this worker. Each sandbox is capped at one CPU, so leave
// a core for the database, API and Docker; more parallel jobs than cores makes timings unfair.
const concurrency = Math.max(1, Number(process.env.JUDGE_CONCURRENCY) || Math.min(4, availableParallelism() - 1));

// Jobs left RUNNING by a worker that stopped heartbeating become infrastructure errors.
async function recoverAbandoned() {
  const { rows: abandoned } = await query("UPDATE submissions s SET verdict='JUDGE_ERROR',finished_at=now(),result=$1 WHERE verdict='RUNNING' AND NOT EXISTS(SELECT 1 FROM judge_workers w WHERE w.id=s.worker_id AND w.heartbeat_at>now()-interval '15 seconds') RETURNING worker_id", [{ runtimeError: 'The worker stopped while judging. Please resubmit.' }]);
  for (const owner of new Set(abandoned.map((r) => r.worker_id).filter(Boolean))) {
    const found = await command(['ps', '-aq', '--filter', `label=pattern-battle-worker=${owner}`]);
    const containers = found.stdout.toString().trim().split(/\s+/).filter((s) => /^[a-f0-9]{12,64}$/.test(s));
    if (containers.length) await command(['rm', '-f', ...containers]);
  }
}
const recovery = setInterval(() => { void recoverAbandoned().catch(console.error); }, 5000);
await recoverAbandoned();
console.log(`Judge ready for Java, Python, and C++ (${concurrency} at a time). Waiting for submissions.`);

async function loop() {
  while (!stopping) {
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
    let result;
    try {
      const hidden = job.mode === 'SUBMIT' ? (demoTests.get(job.problem_id) ?? JSON.parse(await readFile(new URL(`../../problems/${path}/tests/hidden.json`, import.meta.url), 'utf8'))).map((t) => ({ ...t, hidden: true })) : [];
      result = await judge(job.source_code, [...samples, ...hidden], { ...job.data, language: job.language, owner: id });
    } catch (err) {
      console.error('Could not prepare submission:', err.message);
      result = { verdict: 'JUDGE_ERROR', runtimeError: 'This question could not be loaded. Please contact the room host.' };
    }
    await transaction(async (db) => {
      if (job.battle_id) await db.query('SELECT id FROM battles WHERE id=$1 FOR UPDATE', [job.battle_id]);
      const { rowCount } = await db.query("UPDATE submissions SET verdict=$2,result=$3,finished_at=now() WHERE id=$1 AND verdict='RUNNING' AND worker_id=$4", [job.id,result.verdict,result,id]);
      if (!rowCount) return;
      if (result.verdict === 'ACCEPTED' && job.mode === 'SUBMIT') {
        await db.query(`INSERT INTO solved(user_id,problem_id,submission_id,hints_used) SELECT u.id,$2,$3,greatest(
          coalesce((SELECT revealed FROM hints WHERE user_id=u.id AND problem_id=$2),0),
          coalesce((SELECT CASE WHEN b.problem_id=$2 THEN bp.hints_revealed ELSE coalesce((bp.extra_hints->>$2)::int,0) END
            FROM battles b JOIN battle_players bp ON bp.battle_id=b.id AND bp.user_id=u.id WHERE b.id=$4),0))
          FROM users u WHERE u.id=$1 AND NOT u.guest ON CONFLICT DO NOTHING`, [job.user_id, job.problem_id, job.id, job.battle_id ?? null]);
      }
      if (job.battle_id) {
        await db.query(`UPDATE battles b SET finished_at=clock_timestamp() WHERE b.id=$1 AND b.finished_at IS NULL
          AND NOT EXISTS(SELECT 1 FROM battle_players bp
            CROSS JOIN unnest(array_prepend(b.problem_id,b.extra_problem_ids)) q(problem_id)
            WHERE bp.battle_id=b.id AND NOT EXISTS(
            SELECT 1 FROM submissions s WHERE s.battle_id=b.id AND s.problem_id=q.problem_id AND s.user_id=bp.user_id AND s.mode='SUBMIT' AND s.verdict='ACCEPTED'))`, [job.battle_id]);
      }
      // Notify only for practice submissions. Sample runs, battles and events show their verdicts on screen.
      if (job.mode === 'SUBMIT' && !job.battle_id && !job.event_id) await db.query('INSERT INTO notifications(id,user_id,data) VALUES($1,$2,$3)', [randomUUID(),job.user_id,{ kind: 'VERDICT', title: `${result.verdict.replaceAll('_',' ')}: ${job.data.title}`, body: `${result.testsPassed}/${result.totalTests} tests passed`, href: `/questions/${job.problem_id}` }]);
    });
    console.log(`${job.id}: ${result.verdict}`);
  }
}

try {
  await Promise.all(Array.from({ length: concurrency }, loop));
} finally {
  clearInterval(timer);
  clearInterval(recovery);
  await query('DELETE FROM judge_workers WHERE id=$1', [id]);
  await pool.end();
}
