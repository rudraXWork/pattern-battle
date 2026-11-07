import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { query, transaction } from './db.js';
import { authenticate, requireUser, requireMember, hashPassword, checkPassword, sessionFor, identity, guest } from './auth.js';
import * as data from './data.js';
import { battleRoutes, checkBattleSubmission } from './battles.js';
import { leaderboardRoutes } from './leaderboard.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));
  app.use('/api', rateLimit({ windowMs: 60000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many requests. Try again in a minute.' } }));
  app.get('/api/health', async (req, res) => {
    const { rows: [row] } = await query("SELECT EXISTS(SELECT 1 FROM judge_workers WHERE heartbeat_at>now()-interval '15 seconds') AS ready");
    res.json({ database: 'ready', judge: row.ready ? 'ready' : 'offline', languages: ['JAVA', 'PYTHON', 'CPP'], battles: true });
  });
  const authLimit = rateLimit({ windowMs: 900000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many sign-in attempts. Try again later.' } });
  const loginSchema = z.object({ email: z.email().max(254).transform((s) => s.toLowerCase()), password: z.string().min(1).max(128) });
  app.post('/api/auth/register', authLimit, async (req, res) => {
    const input = loginSchema.extend({ displayName: z.string().trim().min(2).max(60), password: z.string().min(8).max(128) }).parse(req.body);
    const password = await hashPassword(input.password);
    const result = await transaction(async (db) => {
      const id = randomUUID();
      const username = (input.displayName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'player') + '-' + id.slice(0, 8);
      const { rows: [user] } = await db.query('INSERT INTO users(id,email,password_hash,username,display_name) VALUES($1,$2,$3,$4,$5) RETURNING *', [id, input.email, password, username, input.displayName]);
      return sessionFor(user, db);
    });
    res.status(201).json(result);
  });
  // Use the same password work for unknown email addresses to avoid a timing shortcut.
  let dummyHash;
  app.post('/api/auth/login', authLimit, async (req, res) => {
    const input = loginSchema.parse(req.body);
    const { rows: [user] } = await query('SELECT * FROM users WHERE email=$1 AND NOT guest', [input.email]);
    dummyHash ??= await hashPassword(randomUUID());
    const ok = await checkPassword(input.password, user?.password_hash ?? dummyHash);
    if (!ok || !user) return res.status(401).json({ message: 'That email and password do not match.', field: 'password' });
    res.json(await sessionFor(user));
  });
  app.post('/api/auth/guest', authLimit, async (req, res) => res.status(201).json(await guest()));
  app.use('/api', authenticate);
  app.get('/api/auth/me', requireUser, (req, res) => res.json(identity(req.user)));
  app.post('/api/auth/logout', requireUser, async (req, res) => {
    await query('DELETE FROM sessions WHERE token_hash=$1', [req.tokenHash]);
    res.status(204).end();
  });
  app.get('/api/patterns', async (req, res) => res.json(await data.patterns(req.user?.id)));
  app.get('/api/patterns/:id/problems', async (req, res) => res.json((await data.problems(req.user?.id)).filter((p) => p.patternId === req.params.id)));
  app.get('/api/problems', async (req, res) => res.json(await data.problems(req.user?.id)));
  app.get('/api/problems/:id', async (req, res) => {
    const problem = (await data.problems(req.user?.id)).find((p) => p.id === req.params.id);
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
    const { rows: [problem] } = await query('SELECT data FROM problems WHERE id=$1', [req.params.id]);
    if (!problem || revealed > problem.data.hints.length) return res.status(404).json({ message: 'Hint not found.' });
    const { rows: [row] } = await query('INSERT INTO hints(user_id,problem_id,revealed) VALUES($1,$2,$3) ON CONFLICT(user_id,problem_id) DO UPDATE SET revealed=greatest(hints.revealed,excluded.revealed) RETURNING revealed', [req.user.id, req.params.id, revealed]);
    res.json(row);
  });
  app.post('/api/submissions', requireUser, async (req, res) => {
    const input = z.object({ problemId: z.string().min(1).max(100), sourceCode: z.string().min(1).max(65536), language: z.enum(['JAVA', 'PYTHON', 'CPP']), mode: z.enum(['SAMPLES','SUBMIT']).default('SUBMIT'), battleId: z.uuid().optional() }).parse(req.body);
    const { rows: [problem] } = await query('SELECT data FROM problems WHERE id=$1', [input.problemId]);
    if (!problem) return res.status(404).json({ message: 'This problem is not available.' });
    if (problem.data.source === 'DRAFT' && input.mode !== 'SAMPLES') return res.status(422).json({ message: 'Draft questions support sample runs only until their hidden tests are reviewed.' });
    const { rows: [ready] } = await query("SELECT EXISTS(SELECT 1 FROM judge_workers WHERE heartbeat_at>now()-interval '15 seconds') AS ready");
    if (!ready.ready) return res.status(503).json({ message: 'The judge is offline. Start the local worker and try again.' });
    const job = await transaction(async (db) => {
      // Serialize admissions so simultaneous players cannot overflow the local queue.
      await db.query('SELECT pg_advisory_xact_lock(7284102)');
      if (input.battleId) await checkBattleSubmission(db, input.battleId, req.user, input.problemId);
      await db.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [req.user.id]);
      const { rows: [count] } = await db.query("SELECT count(*)::int AS n FROM submissions WHERE user_id=$1 AND verdict IN ('PENDING','RUNNING')", [req.user.id]);
      if (count.n >= 3) throw Object.assign(new Error('Wait for your queued submissions to finish.'), { status: 429 });
      const { rows: [queued] } = await db.query("SELECT count(*)::int AS n FROM submissions WHERE verdict IN ('PENDING','RUNNING')");
      if (queued.n >= 8) throw Object.assign(new Error('The local judge queue is full. Wait for a result before trying again.'), { status: 429 });
      const id = randomUUID();
      const { rows: [row] } = await db.query(`WITH t AS MATERIALIZED (SELECT clock_timestamp() AS submitted_at)
        INSERT INTO submissions(id,user_id,problem_id,source_code,language,mode,battle_id,created_at)
        SELECT $1,$2,$3,$4,$5,$6,$7::uuid,t.submitted_at FROM t
        WHERE $7::uuid IS NULL OR EXISTS(SELECT 1 FROM battles b WHERE b.id=$7 AND b.finished_at IS NULL
          AND t.submitted_at>=b.starts_at AND t.submitted_at<b.ends_at)
        RETURNING *, (SELECT data->>'title' FROM problems WHERE id=$3) AS title`, [id, req.user.id, input.problemId, input.sourceCode, input.language, input.mode, input.battleId ?? null]);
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
      await db.query(`INSERT INTO notifications(id,user_id,data) SELECT $1,t.user_id,$2 FROM threads t JOIN users u ON u.id=t.user_id WHERE t.id=$3 AND t.user_id<>$4 AND (u.preferences->>'notifyAnswers')::boolean`, [randomUUID(), {kind:'ANSWER',title:'New answer on your question',body:req.user.display_name+' replied.',href:'/doubts/'+req.params.id},req.params.id,req.user.id]);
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
  app.post('/api/events', requireMember, async (req, res) => {
    const input = z.object({ title: z.string().trim().min(4).max(120), kind: z.enum(['CONTEST','HACKATHON','WORKSHOP','DSA_SESSION','COMPANY_CHALLENGE','MEETUP']), host: z.object({ name: z.string().min(2).max(120), type: z.enum(['CLUB','COMPANY','COMMUNITY']), initials: z.string().max(4) }), startsAt: z.iso.datetime({ offset: true }).refine((s) => Date.parse(s)>Date.now(), 'Choose a future start time.'), durationMin: z.number().int().min(5).max(1440), seats: z.number().int().min(1).max(10000), summary: z.string().min(10).max(2000), tags: z.array(z.string().max(30)).max(10), prize: z.string().max(120).optional() }).parse(req.body);
    const id = randomUUID();
    await transaction(async (db) => {
      await db.query('INSERT INTO events(id,user_id,data) VALUES($1,$2,$3)', [id, req.user.id, input]);
      await db.query('INSERT INTO registrations(user_id,event_id) VALUES($1,$2)', [req.user.id, id]);
    });
    res.status(201).json((await data.events(req.user.id)).find((e) => e.id === id));
  });
  app.put('/api/events/:id/registration', requireMember, async (req, res) => {
    z.uuid().parse(req.params.id);
    const { registered } = z.object({ registered: z.boolean() }).parse(req.body);
    await transaction(async (db) => {
      const { rows: [event] } = await db.query('SELECT * FROM events WHERE id=$1 FOR UPDATE', [req.params.id]);
      if (!event) throw Object.assign(new Error('Event not found.'), { status: 404 });
      if (registered) {
        const { rows: [count] } = await db.query('SELECT count(*)::int AS n FROM registrations WHERE event_id=$1 AND user_id<>$2', [event.id, req.user.id]);
        if (count.n >= event.data.seats) throw Object.assign(new Error('This event is full.'), { status: 409 });
        await db.query('INSERT INTO registrations(user_id,event_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [req.user.id, event.id]);
      } else await db.query('DELETE FROM registrations WHERE event_id=$1 AND user_id=$2', [event.id, req.user.id]);
      await db.query("DELETE FROM notifications WHERE user_id=$1 AND data->>'eventId'=$2", [req.user.id,event.id]);
      if (registered && req.user.preferences.notifyEvents) await db.query('INSERT INTO notifications(id,user_id,data) VALUES($1,$2,$3)', [randomUUID(),req.user.id,{kind:'EVENT',title:'You are registered',body:event.data.title,href:'/events',eventId:event.id}]);
    });
    res.json((await data.events(req.user.id)).find((e) => e.id === req.params.id));
  });
  app.get('/api/users/:username', async (req,res) => {
    const { rows: [user] } = await query("SELECT * FROM users WHERE username=$1 AND NOT guest AND (preferences->>'publicProfile')::boolean", [req.params.username]);
    if (!user) return res.status(404).json({message:'Profile not found.'});
    res.json(data.profile(user));
  });
  app.use('/api/battles', battleRoutes);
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
