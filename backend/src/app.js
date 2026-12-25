import { deletionRoutes } from './delete-account.js';
import express from 'express';
import { emailRoutes } from './verification.js';
import { socialRoutes } from './social.js';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { query, transaction } from './db.js';
import { authenticate, requireUser, requireJudge, requireMember, hashPassword, checkPassword, sessionFor, identity, guest } from './auth.js';
import * as data from './data.js';
import { battleRoutes, checkBattleSubmission } from './battles.js';
import { eventRoutes, checkEventSubmission } from './events.js';

// Submissions waiting or running across all players. Queued rows are cheap; this only stops runaway
// backlogs. Raise it together with judge capacity (JUDGE_CONCURRENCY, more workers).
const queueLimit = () => Number(process.env.JUDGE_QUEUE_LIMIT) || 100;
import { leaderboardRoutes } from './leaderboard.js';

export function createApp({ deliver, profile, eventsEnabled = false } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));
  // Behind a reverse proxy (Caddy, Nginx, a tunnel), set TRUST_PROXY=1 so limits see real client
  // addresses instead of the proxy's.
  if (process.env.TRUST_PROXY) app.set('trust proxy', /^\d+$/.test(process.env.TRUST_PROXY) ? Number(process.env.TRUST_PROXY) : process.env.TRUST_PROXY);
  const limiter = (windowMs, limit, message, keyGenerator) => rateLimit({ windowMs, limit, keyGenerator, standardHeaders: 'draft-8', legacyHeaders: false, message: { message } });
  // A whole campus can share one public address, so the per-address limit only stops floods.
  // Real per-person limits are applied after sign-in, below.
  app.use('/api', limiter(60000, Number(process.env.RATE_LIMIT_PER_ADDRESS) || 6000, 'Too many requests from this network. Try again in a minute.'));
  app.get('/api/health', async (req, res) => {
    const { rows: [row] } = await query("SELECT EXISTS(SELECT 1 FROM judge_workers WHERE heartbeat_at>now()-interval '15 seconds') AS ready");
    res.json({ database: 'ready', judge: row.ready ? 'ready' : 'offline', languages: ['JAVA', 'PYTHON', 'CPP'], battles: true });
  });
  // Password guessing is limited per account; registrations and guest sessions per address, high
  // enough for a fest where everyone signs up from the same network.
  const loginLimit = limiter(900000, 10, 'Too many sign-in attempts for this account. Try again later.', (req) => `email:${String(req.body?.email ?? '').trim().toLowerCase()}`);
  const signupLimit = limiter(3600000, Number(process.env.SIGNUP_LIMIT_PER_ADDRESS) || 500, 'Too many new accounts from this network. Try again later.');
  const loginSchema = z.object({ email: z.email().max(254).transform((s) => s.toLowerCase()), password: z.string().min(1).max(128) });
  const authLimit = limiter(900000, 60, 'Too many verification requests. Try again later.');
  const emailLimit = limiter(3600000, 6, 'Too many codes requested. Try again later.', req => String(req.body?.email ?? '').trim().toLowerCase());
  app.use('/api/auth/code', emailLimit);
  app.use('/api/auth', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  emailRoutes(app, authLimit, deliver);
  socialRoutes(app, authLimit, deliver, profile);
  // Use the same password work for unknown email addresses to avoid a timing shortcut.
  let dummyHash;
  app.post('/api/auth/login', loginLimit, async (req, res) => {
    const input = loginSchema.parse(req.body);
    const { rows: [user] } = await query('SELECT * FROM users WHERE email=$1 AND NOT guest', [input.email]);
    dummyHash ??= await hashPassword(randomUUID());
    const ok = await checkPassword(input.password, user?.password_hash ?? dummyHash);
    if (!ok || !user?.password_hash) return res.status(401).json({ message: 'That email and password do not match.', field: 'password' });
    res.json(await sessionFor(user));
  });
  app.post('/api/auth/guest', signupLimit, async (req, res) => res.status(201).json(await guest()));
  app.use('/api', authenticate);
  // Per person: signed-in users by account, everyone else by address.
  app.use('/api', limiter(60000, Number(process.env.RATE_LIMIT_PER_USER) || 300, 'Too many requests. Try again in a minute.', (req) => req.user ? `user:${req.user.id}` : ipKeyGenerator(req.ip)));
  deletionRoutes(app, authLimit, deliver);
  if (!eventsEnabled) app.use('/api/events', (req, res) => {
    if (req.method === 'GET' && req.path === '/') return res.json([]);
    res.status(403).json({ message: 'Events are coming soon.' });
  });
  app.get('/api/auth/me', requireUser, (req, res) => res.json(identity(req.user)));
  app.post('/api/auth/logout', requireUser, async (req, res) => {
    await query('DELETE FROM sessions WHERE token_hash=$1', [req.tokenHash]);
    res.status(204).end();
  });
  app.get('/api/patterns', async (req, res) => res.json(await data.patterns(req.user?.id)));
  app.get('/api/patterns/:id/problems', async (req, res) => res.json((await data.problems(req.user?.id)).filter((p) => p.patternId === req.params.id)));
  app.get('/api/problems', async (req, res) => res.json(await data.problems(req.user?.id)));
  app.get('/api/problems/:id', async (req, res) => {
    const problem = await data.problem(req.user?.id, req.params.id);
    if (!problem) return res.status(404).json({ message: 'This problem is not available.' });
    res.json(problem);
  });
  app.put('/api/problems/:id/bookmark', requireUser, async (req, res) => {
    const { bookmarked } = z.object({ bookmarked: z.boolean() }).parse(req.body);
    if (bookmarked) await query('INSERT INTO bookmarks(user_id,problem_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [req.user.id, req.params.id]);
    else await query('DELETE FROM bookmarks WHERE user_id=$1 AND problem_id=$2', [req.user.id, req.params.id]);
    res.json({ bookmarked });
  });
  app.post('/api/problems/:id/hints', requireUser, async (req, res) => {
    const { revealed } = z.object({ revealed: z.number().int().min(1).max(3) }).parse(req.body);
    const { rows: [problem] } = await query(`SELECT data FROM problems p WHERE id=$2 AND NOT ${data.LOCKED}`, [req.user.id, req.params.id]);
    if (!problem || revealed > problem.data.hints.length) return res.status(404).json({ message: 'Hint not found.' });
    const { rows: [row] } = await query('INSERT INTO hints(user_id,problem_id,revealed) VALUES($1,$2,$3) ON CONFLICT(user_id,problem_id) DO UPDATE SET revealed=greatest(hints.revealed,excluded.revealed) RETURNING revealed', [req.user.id, req.params.id, revealed]);
    // The texts are sent only now that they are revealed.
    res.json({ revealed: row.revealed, hints: problem.data.hints.slice(0, row.revealed) });
  });
  app.post('/api/submissions', requireUser, requireJudge, async (req, res) => {
    const input = z.object({ problemId: z.string().min(1).max(100), sourceCode: z.string().min(1).max(65536), language: z.enum(['JAVA', 'PYTHON', 'CPP']), mode: z.enum(['SAMPLES','SUBMIT']).default('SUBMIT'), battleId: z.uuid().optional(), eventId: z.uuid().optional() }).refine((v) => !(v.battleId && v.eventId), 'Submit to a battle or an event, not both.').parse(req.body);
    if (input.eventId && !eventsEnabled) return res.status(403).json({ message: 'Events are coming soon.' });
    // Practice cannot reach a question held for an unpublished event; battles and events check access themselves.
    const { rows: [problem] } = await query(`SELECT data FROM problems p WHERE id=$2 AND ($3 OR NOT ${data.LOCKED})`, [req.user.id, input.problemId, !!(input.battleId || input.eventId)]);
    if (!problem) return res.status(404).json({ message: 'This problem is not available.' });
    if (problem.data.source === 'DRAFT' && input.mode !== 'SAMPLES') return res.status(422).json({ message: 'Draft questions support sample runs only until their hidden tests are reviewed.' });
    const { rows: [ready] } = await query("SELECT EXISTS(SELECT 1 FROM judge_workers WHERE heartbeat_at>now()-interval '15 seconds') AS ready");
    if (!ready.ready) return res.status(503).json({ message: 'The judge is offline. Please try again shortly.' });
    const job = await transaction(async (db) => {
      // Serialize admissions so simultaneous players cannot overflow the local queue.
      await db.query('SELECT pg_advisory_xact_lock(7284102)');
      if (input.battleId) await checkBattleSubmission(db, input.battleId, req.user, input.problemId);
      const eventSec = input.eventId ? await checkEventSubmission(db, input.eventId, req.user, input.problemId) : null;
      await db.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [req.user.id]);
      const { rows: [count] } = await db.query("SELECT count(*)::int AS n FROM submissions WHERE user_id=$1 AND verdict IN ('PENDING','RUNNING')", [req.user.id]);
      if (count.n >= 3) throw Object.assign(new Error('Wait for your queued submissions to finish.'), { status: 429 });
      const { rows: [queued] } = await db.query("SELECT count(*)::int AS n FROM submissions WHERE verdict IN ('PENDING','RUNNING')");
      if (queued.n >= queueLimit()) throw Object.assign(new Error('The judge queue is full. Wait for a result before trying again.'), { status: 429 });
      const id = randomUUID();
      const { rows: [row] } = await db.query(`WITH t AS MATERIALIZED (SELECT clock_timestamp() AS submitted_at)
        INSERT INTO submissions(id,user_id,problem_id,source_code,language,mode,battle_id,event_id,event_sec,created_at)
        SELECT $1,$2,$3,$4,$5,$6,$7::uuid,$8::uuid,$9::int,t.submitted_at FROM t
        WHERE $7::uuid IS NULL OR EXISTS(SELECT 1 FROM battles b WHERE b.id=$7 AND b.finished_at IS NULL
          AND t.submitted_at>=b.starts_at AND t.submitted_at<b.ends_at)
        RETURNING *, (SELECT data->>'title' FROM problems WHERE id=$3) AS title`, [id, req.user.id, input.problemId, input.sourceCode, input.language, input.mode, input.battleId ?? null, input.eventId ?? null, eventSec]);
      if (!row) throw Object.assign(new Error('This battle has finished.'), { status: 409 });
      return data.submission(row);
    });
    res.status(202).json(job);
  });
  app.get('/api/submissions', requireUser, async (req, res) => {
    const { rows } = await query("SELECT s.*,p.data->>'title' AS title FROM submissions s JOIN problems p ON p.id=s.problem_id WHERE s.user_id=$1 AND s.mode='SUBMIT' ORDER BY s.created_at DESC LIMIT 100", [req.user.id]);
    res.json(rows.map(data.submission));
  });
  app.get('/api/submissions/:id', requireUser, async (req, res) => {
    z.uuid().parse(req.params.id);
    const { rows: [row] } = await query("SELECT s.*,p.data->>'title' AS title FROM submissions s JOIN problems p ON p.id=s.problem_id WHERE s.id=$1 AND s.user_id=$2", [req.params.id, req.user.id]);
    if (!row) return res.status(404).json({ message: 'Submission not found.' });
    res.json(data.submission(row));
  });
  app.get('/api/stats', async (req, res) => res.json(await data.stats(req.user)));
  app.get('/api/activity', async (req, res) => {
    const { rows } = await query("SELECT s.problem_id,s.solved_at,p.data->>'title' AS title,(p.data->>'xp')::int AS xp FROM solved s JOIN problems p ON p.id=s.problem_id WHERE s.user_id=$1 ORDER BY s.solved_at DESC LIMIT 30", [req.user?.id ?? null]);
    res.json(rows.map((r) => ({ id: r.problem_id, kind: 'SOLVED', label: r.title, detail: 'Accepted', at: r.solved_at, xp: r.xp })));
  });
  app.get('/api/achievements', async (req, res) => {
    const { rows: [row] } = await query('SELECT min(solved_at) AS earned FROM solved WHERE user_id=$1', [req.user?.id ?? null]);
    res.json([{ id: 'first-solve', name: 'First solve', description: 'Pass every test on your first original problem.', ...(row.earned ? { earnedAt: row.earned } : {}) }]);
  });
  app.get('/api/account', requireUser, async (req, res) => res.json({ profile: data.profile(req.user), preferences: req.user.preferences, notifications: await data.notifications(req.user.id) }));
  app.patch('/api/account/profile', requireUser, async (req, res) => {
    const patch = z.object({ displayName: z.string().trim().min(2).max(60).optional(), bio: z.string().max(500).optional(), college: z.string().max(120).optional(), githubHandle: z.string().max(39).optional() }).strict().parse(req.body);
    const { displayName, ...extra } = patch;
    const { rows: [user] } = await query('UPDATE users SET display_name=coalesce($2,display_name),profile=profile || $3::jsonb WHERE id=$1 RETURNING *', [req.user.id, displayName ?? null, extra]);
    res.json(data.profile(user));
  });
  app.patch('/api/account/preferences', requireUser, async (req, res) => {
    const patch = z.object({ editorFontSize: z.number().min(10).max(24).optional(), editorTabSize: z.union([z.literal(2),z.literal(4),z.literal(8)]).optional(), editorMinimap: z.boolean().optional(), notifyBattleInvites: z.boolean().optional(), notifyAnswers: z.boolean().optional(), notifyEvents: z.boolean().optional(), publicProfile: z.boolean().optional() }).strict().parse(req.body);
    const { rows: [row] } = await query('UPDATE users SET preferences=preferences || $2::jsonb WHERE id=$1 RETURNING preferences', [req.user.id, patch]);
    res.json(row.preferences);
  });
  app.patch('/api/notifications/read', requireUser, async (req, res) => {
    const { id } = z.object({ id: z.uuid().optional() }).parse(req.body);
    await query('UPDATE notifications SET read=true WHERE user_id=$1 AND ($2::uuid IS NULL OR id=$2)', [req.user.id, id ?? null]);
    res.json(await data.notifications(req.user.id));
  });
  app.get('/api/threads', async (req, res) => res.json(await data.threads(req.user?.id)));
  app.post('/api/threads', requireMember, async (req, res) => {
    const input = z.object({ title: z.string().trim().min(8).max(160), body: z.string().trim().min(20).max(10000), tags: z.array(z.string().trim().min(1).max(30)).max(5) }).parse(req.body);
    const id = randomUUID();
    await query('INSERT INTO threads(id,user_id,title,body,tags) VALUES($1,$2,$3,$4,$5)', [id, req.user.id, input.title, input.body, JSON.stringify(input.tags)]);
    res.status(201).json((await data.threads()).find((t) => t.id === id));
  });
  app.post('/api/threads/:id/answers', requireMember, async (req, res) => {
    z.uuid().parse(req.params.id);
    const { body } = z.object({ body: z.string().trim().min(20).max(10000) }).parse(req.body);
    await transaction(async (db) => {
      await db.query('INSERT INTO answers(id,thread_id,user_id,body) VALUES($1,$2,$3,$4)', [randomUUID(), req.params.id, req.user.id, body]);
      await db.query(`INSERT INTO notifications(id,user_id,data) SELECT $1,t.user_id,$2 FROM threads t JOIN users u ON u.id=t.user_id WHERE t.id=$3 AND t.user_id<>$4 AND (u.preferences->>'notifyAnswers')::boolean`, [randomUUID(), {kind:'ANSWER',actorId:req.user.id,title:'New answer on your question',body:req.user.display_name+' replied.',href:'/doubts/'+req.params.id},req.params.id,req.user.id]);
    });
    res.status(201).json((await data.threads()).find((t) => t.id === req.params.id));
  });
  app.post('/api/threads/:id/answers/:answerId/accept', requireMember, async (req, res) => {
    z.uuid().parse(req.params.id); z.uuid().parse(req.params.answerId);
    await transaction(async (db) => {
      const { rows: [thread] } = await db.query('SELECT * FROM threads WHERE id=$1 FOR UPDATE', [req.params.id]);
      if (!thread) throw Object.assign(new Error('Question not found.'), { status: 404 });
      if (thread.user_id !== req.user.id) throw Object.assign(new Error('Only the question author can accept an answer.'), { status: 403 });
      const { rowCount } = await db.query('SELECT id FROM answers WHERE id=$1 AND thread_id=$2', [req.params.answerId, thread.id]);
      if (!rowCount) throw Object.assign(new Error('Answer not found.'), { status: 404 });
      await db.query('UPDATE answers SET accepted=false WHERE thread_id=$1', [thread.id]);
      await db.query('UPDATE answers SET accepted=true WHERE id=$1', [req.params.answerId]);
    });
    res.json((await data.threads()).find((t) => t.id === req.params.id));
  });
  app.get('/api/events', async (req, res) => res.json(await data.events(req.user?.id)));
  for (const [route,column] of [['threads','thread_id'],['answers','answer_id']]) {
    app.put(`/api/${route}/:id/vote`, requireMember, async (req,res) => {
      z.uuid().parse(req.params.id);
      const { value } = z.object({ value: z.union([z.literal(-1),z.literal(0),z.literal(1)]) }).parse(req.body);
      if (value) await query(`INSERT INTO votes(user_id,${column},value) VALUES($1,$2,$3) ON CONFLICT(user_id,${column}) DO UPDATE SET value=excluded.value`, [req.user.id,req.params.id,value]);
      else await query(`DELETE FROM votes WHERE user_id=$1 AND ${column}=$2`, [req.user.id,req.params.id]);
      res.status(204).end();
    });
  }
  app.post('/api/threads/:id/reports', requireMember, async (req,res) => {
    z.uuid().parse(req.params.id);
    const { reason } = z.object({ reason: z.string().trim().min(5).max(120) }).parse(req.body);
    await query('INSERT INTO reports(user_id,thread_id,reason) VALUES($1,$2,$3) ON CONFLICT(user_id,thread_id) DO UPDATE SET reason=excluded.reason', [req.user.id,req.params.id,reason]);
    res.status(201).json({ message: 'Report saved.' });
  });
  app.get('/api/users/:username', async (req,res) => {
    const { rows: [user] } = await query("SELECT * FROM users WHERE username=$1 AND NOT guest AND (preferences->>'publicProfile')::boolean", [req.params.username]);
    if (!user) return res.status(404).json({message:'Profile not found.'});
    res.json(data.profile(user));
  });
  app.use('/api/battles', battleRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api', leaderboardRoutes);
  app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint not found.' }));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof z.ZodError) return res.status(422).json({ message: err.issues[0].message, field: err.issues[0].path[0] });
    if (err.code === '23505') return res.status(409).json({ message: 'That email is already registered.', field: 'email' });
    if (err.code === '23503') return res.status(404).json({ message: 'The requested item no longer exists.' });
    if (err.status) return res.status(err.status).json({ message: err.status === 413 ? 'The request is too large.' : err.message });
    console.error(err);
    res.status(500).json({ message: 'Something went wrong on the server. Try again.' });
  });
  return app;
}
