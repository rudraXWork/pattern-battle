import { mailbox } from '../mailbox.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../../src/app.js';
import { initialize, query, transaction, pool } from '../../src/db.js';
import { pointsFor } from '../../src/points.js';

// Solves are written the way the judge worker writes them, so no Docker is needed.
test('global ranking orders players by points, then by who got there first', { timeout: 60000 }, async (t) => {
  await initialize();
  const mail = mailbox();
  const server = createApp(mail).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const users = [];
  const hard = `points-test-${randomUUID()}`;
  t.after(async () => {
    await new Promise((r) => server.close(r));
    await transaction(async (db) => {
      const ids = users.map((u) => u.user.id);
      for (const table of ['solved', 'hints', 'submissions', 'sessions']) await db.query(`DELETE FROM ${table} WHERE user_id=ANY($1::uuid[])`, [ids]);
      await db.query('DELETE FROM users WHERE id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM problems WHERE id=$1', [hard]);
    });
    await pool.end();
  });
  async function call(path, owner, method = 'GET', body, status = 200) {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(owner ? { Authorization: `Bearer ${owner.token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const data = res.status === 204 ? null : await res.json();
    assert.equal(res.status, status, `${method} ${path}: ${JSON.stringify(data)}`);
    return data;
  }
  for (let i = 0; i < 4; i++) users.push(await call('/auth/register', null, 'POST', await mail.registration(call, { displayName: `Points Player ${i}`, email: `points-${randomUUID()}@example.test`, password: 'test-only-password' }), 201));
  // The catalog has no hard question yet.
  await query(`INSERT INTO problems(id,pattern_id,data) SELECT $1,pattern_id,data||'{"difficulty":"HARD"}' FROM problems WHERE id='relay-pair-budget'`, [hard]);
  async function solve(u, problemId, minutesAgo, hintsUsed = 0) {
    const id = randomUUID();
    await query(`INSERT INTO submissions(id,user_id,problem_id,source_code,language,mode,verdict,created_at,finished_at)
      VALUES($1,$2,$3,'x','PYTHON','SUBMIT','ACCEPTED',now()-$4*interval '1 minute',now())`, [id, u.user.id, problemId, minutesAgo]);
    await query('INSERT INTO solved(user_id,problem_id,submission_id,hints_used) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING', [u.user.id, problemId, id, hintsUsed]);
  }
  const [easyPair, oneHard, late, idle] = users;
  await solve(easyPair, 'relay-pair-budget', 50);
  await solve(easyPair, 'trail-battery', 40);
  await solve(easyPair, 'trail-battery', 1);
  await solve(oneHard, hard, 30);
  await solve(late, hard, 20);

  const mine = async (viewer) => (await call('/leaderboard/global?limit=100', viewer)).players.filter((p) => users.some((u) => u.user.id === p.id));
  let board = await mine(idle);
  assert.deepEqual(board.map((p) => [p.id, p.points, p.solved]), [
    [oneHard.user.id, 50, 1], [late.user.id, 50, 1], [easyPair.user.id, 20, 2]], 'one hard beats two easy, and a repeat solve adds nothing');
  assert.ok(board[0].rank < board[1].rank, 'earlier solve is ahead on equal points');

  // Players without a solve are not ranked; stats agree with the ladder.
  assert.equal((await call('/leaderboard/global', idle)).me, null);
  const idleStats = await call('/stats', idle);
  assert.deepEqual([idleStats.points, idleStats.rank], [0, 0]);
  const stats = await call('/stats', oneHard);
  assert.deepEqual([stats.points, stats.rank], [50, board[0].rank]);

  // Your own row is returned even when it is off the page.
  const short = await call('/leaderboard/global?limit=1', easyPair);
  assert.equal(short.players.length, 1);
  assert.equal(short.me.id, easyPair.user.id);

  // Hints seen before solving cost points, matching the JavaScript rule. Later reveals do not.
  for (const h of [0, 1, 2, 3, 9]) {
    await query('UPDATE solved SET hints_used=$2 WHERE user_id=$1', [late.user.id, h]);
    assert.equal((await call('/stats', late)).points, pointsFor('HARD', h));
  }
  await call(`/problems/${hard}/hints`, oneHard, 'POST', { revealed: 2 });
  assert.equal((await call('/stats', oneHard)).points, 50);

  // Solves from before this feature pick up the hints on record.
  await query('UPDATE solved SET hints_used=NULL WHERE user_id=$1', [oneHard.user.id]);
  await initialize();
  assert.equal((await call('/stats', oneHard)).points, 40);

  // Private players keep their place but not their name, except to themselves.
  await call('/account/preferences', oneHard, 'PATCH', { publicProfile: false });
  const seen = (await mine(idle)).find((p) => p.id === oneHard.user.id);
  assert.deepEqual([seen.name, seen.handle], ['Private player', '']);
  assert.equal((await call('/leaderboard/global', oneHard)).me.name, 'Points Player 1');

  // Points never touch battle ratings.
  const { rows } = await query('SELECT rating,rated_games FROM users WHERE id=ANY($1::uuid[])', [users.map((u) => u.user.id)]);
  assert.ok(rows.every((r) => r.rating === 1500 && r.rated_games === 0));
});
