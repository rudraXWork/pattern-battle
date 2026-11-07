import { Router } from 'express';
import { randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { query, transaction } from './db.js';
import { requireUser } from './auth.js';
import * as data from './data.js';

function fail(status, message) { throw Object.assign(new Error(message), { status }); }

export async function room(db, id, userId, lock = false) {
  const { rows: [row] } = await db.query(`SELECT b.*, p.data, clock_timestamp() AS server_now
    FROM battles b JOIN problems p ON p.id=b.problem_id
    JOIN battle_players me ON me.battle_id=b.id AND me.user_id=$2
    WHERE b.id=$1 ${lock ? 'FOR UPDATE OF b' : ''}`, [id, userId]);
  if (!row) fail(404, 'Room not found. Join with its invitation code first.');
  if (lock) {
    const { rows: [clock] } = await db.query('SELECT clock_timestamp() AS now');
    row.server_now = clock.now;
  }
  return row;
}

function live(row) {
  if (!row.starts_at || row.server_now < row.starts_at) fail(409, 'The battle has not started yet.');
  if (row.finished_at || row.server_now >= row.ends_at) fail(409, 'This battle has finished.');
}

export async function checkBattleSubmission(db, id, user, problemId) {
  if (user.guest) fail(403, 'Sign in with an account to play friend battles.');
  const row = await room(db, id, user.id, true);
  live(row);
  if (row.problem_id !== problemId) fail(422, 'Submit the question assigned to this room.');
}

async function snapshot(id, userId) {
  return transaction(async (db) => {
    await db.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const row = await room(db, id, userId);
    const { rows } = await db.query(`SELECT u.id,u.display_name,u.username,bp.ready,bp.hints_revealed,
      (SELECT min(s.created_at) FROM submissions s WHERE s.battle_id=bp.battle_id AND s.user_id=u.id
        AND s.mode='SUBMIT' AND s.verdict='ACCEPTED') AS solved_at,
      (SELECT s.verdict FROM submissions s WHERE s.battle_id=bp.battle_id AND s.user_id=u.id
        AND s.mode='SUBMIT' ORDER BY s.created_at DESC,s.id DESC LIMIT 1) AS last_verdict
      FROM battle_players bp JOIN users u ON u.id=bp.user_id WHERE bp.battle_id=$1 ORDER BY bp.joined_at,u.id`, [id]);
    const state = !row.starts_at ? 'LOBBY' : row.finished_at || row.server_now >= row.ends_at ? 'FINISHED' : row.server_now < row.starts_at ? 'COUNTDOWN' : 'LIVE';
    const players = rows.map((p) => ({ id: p.id, name: p.display_name, handle: p.username, reputation: 0,
      ready: p.ready, isYou: p.id === userId, solvedCount: p.solved_at ? 1 : 0,
      score: p.solved_at ? 100 - p.hints_revealed * 10 : 0,
      elapsedSec: p.solved_at ? Math.max(0, Math.floor((p.solved_at - row.starts_at) / 1000)) : null,
      hintsRevealed: p.id === userId ? p.hints_revealed : undefined, lastVerdict: p.last_verdict ?? undefined,
    })).sort((a,b) => b.score-a.score || (a.elapsedSec ?? Infinity)-(b.elapsedSec ?? Infinity));
    const { rows: [pending] } = await db.query("SELECT count(*)::int AS n FROM submissions WHERE battle_id=$1 AND verdict IN ('PENDING','RUNNING')", [id]);
    const best = players[0];
    const winnerIds = state === 'FINISHED' && pending.n === 0 && best?.solvedCount ? players.filter((p) => p.score === best.score && p.elapsedSec === best.elapsedSec).map((p) => p.id) : [];
    return { id: row.id, code: row.code, hostId: row.host_id, state, patternId: row.data.patternId,
      patternName: row.data.patternName, difficulty: row.data.difficulty, problemCount: 1, durationMin: row.duration_min,
      serverNow: row.server_now.toISOString(), startsAt: row.starts_at?.toISOString() ?? null,
      endsAt: row.ends_at?.toISOString() ?? null, startsInSec: row.starts_at ? Math.max(0, Math.ceil((row.starts_at-row.server_now)/1000)) : 0,
      remainingSec: state === 'FINISHED' ? 0 : row.ends_at ? Math.max(0, Math.ceil((row.ends_at-row.server_now)/1000)) : 0,
      pendingSubmissions: pending.n, winnerIds, players,
      problems: [{ id: row.problem_id, title: row.data.title, difficulty: row.data.difficulty }],
    };
  });
}

export const battleRoutes = Router();
battleRoutes.use(requireUser, (req, res, next) => {
  if (req.user.guest) return res.status(403).json({ message: 'Sign in with an account to play friend battles.' });
  next();
});
battleRoutes.get('/', async (req, res) => {
  const { rows } = await query('SELECT b.id FROM battles b JOIN battle_players bp ON bp.battle_id=b.id WHERE bp.user_id=$1 ORDER BY b.created_at DESC LIMIT 20', [req.user.id]);
  res.json(await Promise.all(rows.map((r) => snapshot(r.id, req.user.id))));
});
battleRoutes.post('/', async (req, res) => {
  const input = z.object({ problemId: z.string().min(1).max(100), durationMin: z.number().int().min(5).max(60) }).parse(req.body);
  const id = randomUUID();
  await transaction(async (db) => {
    const { rows: [problem] } = await db.query(`SELECT id FROM problems p WHERE id=$2 AND coalesce(data->>'source','OWN')='OWN' AND NOT ${data.LOCKED}`, [req.user.id, input.problemId]);
    if (!problem) fail(422, 'Choose a graded Pattern Battle question. Drafts and LeetCode links cannot be used in rooms.');
    await db.query('INSERT INTO battles(id,code,host_id,problem_id,duration_min) VALUES($1,$2,$3,$4,$5)', [id, randomBytes(5).toString('hex').toUpperCase(), req.user.id, input.problemId, input.durationMin]);
    await db.query('INSERT INTO battle_players(battle_id,user_id) VALUES($1,$2)', [id, req.user.id]);
  });
  res.status(201).json(await snapshot(id, req.user.id));
});
battleRoutes.post('/join', async (req, res) => {
  const { code } = z.object({ code: z.string().trim().regex(/^[a-fA-F0-9]{10}$/, 'Enter the 10-character room code.').transform((s) => s.toUpperCase()) }).parse(req.body);
  const id = await transaction(async (db) => {
    const { rows: [row] } = await db.query('SELECT * FROM battles WHERE code=$1 FOR UPDATE', [code]);
    if (!row) fail(404, 'No room has that code.');
    const { rows } = await db.query('SELECT user_id FROM battle_players WHERE battle_id=$1', [row.id]);
    if (rows.some((p) => p.user_id === req.user.id)) return row.id;
    if (row.starts_at) fail(409, 'This room has already started.');
    if (rows.length >= 4) fail(409, 'This room is full (four players).');
    await db.query('INSERT INTO battle_players(battle_id,user_id) VALUES($1,$2)', [row.id, req.user.id]);
    // A late arrival must be seen by everyone before the host starts.
    await db.query('UPDATE battle_players SET ready=false WHERE battle_id=$1', [row.id]);
    return row.id;
  });
  res.json(await snapshot(id, req.user.id));
});
battleRoutes.param('id', (req, res, next, id) => { z.uuid().parse(id); next(); });
battleRoutes.get('/:id', async (req, res) => res.json(await snapshot(req.params.id, req.user.id)));
battleRoutes.put('/:id/ready', async (req, res) => {
  const { ready } = z.object({ ready: z.boolean() }).parse(req.body);
  await transaction(async (db) => {
    const row = await room(db, req.params.id, req.user.id, true);
    if (row.starts_at) fail(409, 'The lobby is closed.');
    await db.query('UPDATE battle_players SET ready=$3 WHERE battle_id=$1 AND user_id=$2', [row.id, req.user.id, ready]);
  });
  res.json(await snapshot(req.params.id, req.user.id));
});
battleRoutes.post('/:id/start', async (req, res) => {
  await transaction(async (db) => {
    const row = await room(db, req.params.id, req.user.id, true);
    if (row.host_id !== req.user.id) fail(403, 'Only the host can start this room.');
    if (row.starts_at) return;
    const { rows } = await db.query('SELECT ready FROM battle_players WHERE battle_id=$1', [row.id]);
    if (rows.length < 2 || rows.some((p) => !p.ready)) fail(409, 'At least two players must join, and everyone must be ready.');
    const { rows: [worker] } = await db.query("SELECT EXISTS(SELECT 1 FROM judge_workers WHERE heartbeat_at>clock_timestamp()-interval '15 seconds') AS ready");
    if (!worker.ready) fail(503, 'The judge is offline. Start the local worker before the battle.');
    await db.query("WITH t AS (SELECT clock_timestamp()+interval '5 seconds' AS start) UPDATE battles SET starts_at=t.start,ends_at=t.start+duration_min*interval '1 minute' FROM t WHERE id=$1", [row.id]);
  });
  res.json(await snapshot(req.params.id, req.user.id));
});
battleRoutes.get('/:id/problem', async (req, res) => {
  const row = await room({ query }, req.params.id, req.user.id);
  if (!row.starts_at || row.server_now < row.starts_at) fail(409, 'The question opens when the countdown ends.');
  const { rows: [me] } = await query('SELECT hints_revealed FROM battle_players WHERE battle_id=$1 AND user_id=$2', [row.id, req.user.id]);
  const problem = await data.problem(req.user.id, row.problem_id, { includeLocked: true });
  // Room hints are separate from practice hints: send only the ones revealed in this room.
  res.json(data.withHints({ ...problem, hints: row.data.hints }, me.hints_revealed));
});
battleRoutes.get('/:id/submissions', async (req, res) => {
  await room({ query }, req.params.id, req.user.id);
  const { rows } = await query("SELECT s.*,p.data->>'title' AS title FROM submissions s JOIN problems p ON p.id=s.problem_id WHERE s.battle_id=$1 AND s.user_id=$2 ORDER BY s.created_at DESC LIMIT 100", [req.params.id, req.user.id]);
  res.json(rows.map(data.submission));
});
battleRoutes.post('/:id/hints', async (req, res) => {
  const { revealed } = z.object({ revealed: z.number().int().min(1).max(3) }).parse(req.body);
  await transaction(async (db) => {
    const row = await room(db, req.params.id, req.user.id, true);
    live(row);
    if (revealed > row.data.hints.length) fail(404, 'Hint not found.');
    await db.query('UPDATE battle_players SET hints_revealed=greatest(hints_revealed,$3) WHERE battle_id=$1 AND user_id=$2', [row.id, req.user.id, revealed]);
  });
  res.json(await snapshot(req.params.id, req.user.id));
});
