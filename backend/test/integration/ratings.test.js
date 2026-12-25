import { mailbox } from '../mailbox.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../../src/app.js';
import { initialize, query, transaction, pool } from '../../src/db.js';
import { rateFinishedBattles } from '../../src/battles.js';

// Exercises rating application without the Docker judge: verdicts are written the way
// the worker writes them, so this runs anywhere PostgreSQL is available.
test('ranked rooms apply Glicko-2 once, unranked rooms never move ratings', { timeout: 60000 }, async (t) => {
  await initialize();
  const mail = mailbox();
  const server = createApp(mail).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const users = [];
  const workerId = `ratings-test-${randomUUID()}`;
  t.after(async () => {
    await new Promise((r) => server.close(r));
    await transaction(async (db) => {
      const ids = users.map((u) => u.user.id);
      await db.query('DELETE FROM submissions WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM battles WHERE host_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM sessions WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM users WHERE id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM judge_workers WHERE id=$1', [workerId]);
    });
    await pool.end();
  });
  async function call(path, owner, method = 'GET', body, status = 200) {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(owner ? { Authorization: `Bearer ${owner.token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const data = res.status === 204 ? null : await res.json();
    assert.equal(res.status, status, `${method} ${path}: ${JSON.stringify(data)}`);
    return data;
  }
  for (let i = 0; i < 4; i++) users.push(await call('/auth/register', null, 'POST', await mail.registration(call, { displayName: `Rated Player ${i}`, email: `rated-${randomUUID()}@example.test`, password: 'test-only-password' }), 201));
  await query('INSERT INTO judge_workers(id,heartbeat_at) VALUES($1,now())', [workerId]);
  const ratingOf = async (u) => (await query('SELECT rating,rating_rd,rated_games FROM users WHERE id=$1', [u.user.id])).rows[0];

  // Open a room, start it, and move the clock past the countdown.
  async function play(players, { ranked, solves }) {
    const [host, ...rest] = players;
    const room = await call('/battles', host, 'POST', { problemId: 'relay-pair-budget', durationMin: 5, ranked }, 201);
    assert.equal(room.ranked, ranked);
    for (const p of rest) await call('/battles/join', p, 'POST', { code: room.code });
    for (const p of players) await call(`/battles/${room.id}/ready`, p, 'PUT', { ready: true });
    await call(`/battles/${room.id}/start`, host, 'POST');
    await query("UPDATE battles SET starts_at=now()-interval '2 minutes', ends_at=now()+interval '3 minutes' WHERE id=$1", [room.id]);
    // solves: [player, seconds after start]
    for (const [p, sec] of solves) {
      await query(`INSERT INTO submissions(id,user_id,problem_id,source_code,language,mode,battle_id,verdict,created_at,finished_at)
        SELECT $1,$2,'relay-pair-budget','print(1)','PYTHON','SUBMIT',$3,'ACCEPTED',b.starts_at+$4*interval '1 second',now() FROM battles b WHERE b.id=$3`,
      [randomUUID(), p.user.id, room.id, sec]);
    }
    return room;
  }
  const finish = (room) => query('UPDATE battles SET finished_at=now() WHERE id=$1', [room.id]);

  const [a, b, c, d] = users;

  // Unranked: nothing moves.
  const casual = await play([a, b], { ranked: false, solves: [[a, 30]] });
  await finish(casual);
  const casualView = await call(`/battles/${casual.id}`, a);
  assert.equal(casualView.rated, false);
  assert.equal((await ratingOf(a)).rated_games, 0);
  assert.equal(casualView.players[0].ratingChange, null);

  // Ranked, still live: not rated yet even though someone solved.
  const duel = await play([a, b], { ranked: true, solves: [[b, 40], [a, 90]] });
  assert.equal((await call(`/battles/${duel.id}`, a)).rated, false);

  // A submission still being judged holds the result back.
  await query(`INSERT INTO submissions(id,user_id,problem_id,source_code,language,mode,battle_id,verdict) VALUES($1,$2,'relay-pair-budget','x','PYTHON','SUBMIT',$3,'PENDING')`, [randomUUID(), a.user.id, duel.id]);
  await finish(duel);
  assert.equal((await call(`/battles/${duel.id}`, a)).rated, false);
  await query("UPDATE submissions SET verdict='WRONG_ANSWER',finished_at=now() WHERE battle_id=$1 AND verdict='PENDING'", [duel.id]);

  // Settled: B solved first, so B gains and A loses the same amount (both were new).
  const view = await call(`/battles/${duel.id}`, a);
  assert.equal(view.rated, true);
  const pa = view.players.find((p) => p.id === a.user.id), pb = view.players.find((p) => p.id === b.user.id);
  assert.ok(pb.ratingChange > 100 && pa.ratingChange < -100, JSON.stringify(view.players));
  assert.equal(pb.ratingChange, -pa.ratingChange);
  assert.equal(pb.rating, 1500 + pb.ratingChange);
  assert.equal(pb.ratingProvisional, true);

  // Viewing again, from either side or via the sweep, never applies it twice.
  await call(`/battles/${duel.id}`, b);
  await rateFinishedBattles();
  assert.equal((await ratingOf(a)).rated_games, 1);
  assert.equal((await ratingOf(b)).rated_games, 1);

  // Four players: places 1-4, last two never solved and tie for last.
  const before = await Promise.all(users.map(ratingOf));
  const four = await play([c, a, b, d], { ranked: true, solves: [[c, 20], [a, 50]] });
  await finish(four);
  await rateFinishedBattles();
  const after = await Promise.all(users.map(ratingOf));
  assert.ok(after[2].rating > before[2].rating, 'C won');
  assert.ok(after[3].rating < before[3].rating, 'D finished last');
  assert.ok(after.every((r, i) => r.rated_games === before[i].rated_games + 1));
  assert.ok(after.every((r, i) => r.rating_rd < before[i].rating_rd), 'every player becomes more certain');

  // Ranked room where nobody solved: closed unrated.
  const dud = await play([c, d], { ranked: true, solves: [] });
  await finish(dud);
  const dudView = await call(`/battles/${dud.id}`, c);
  assert.equal(dudView.rated, true);
  assert.equal(dudView.players[0].ratingChange, null);
  assert.equal((await ratingOf(c)).rated_games, after[2].rated_games);

  // Ladder, history and stats agree.
  const ladder = await call('/leaderboard?limit=100', a);
  const mine = ladder.players.filter((p) => users.some((u) => u.user.id === p.id));
  assert.equal(mine.length, 4);
  assert.ok(ladder.me && ladder.me.id === a.user.id);
  const sorted = [...mine].sort((x, y) => y.rating - x.rating);
  assert.deepEqual(mine.map((p) => p.id), sorted.map((p) => p.id));
  const history = await call('/ratings/history', a);
  assert.equal(history.length, 2);
  assert.equal(history[1].battleId, duel.id);
  assert.equal(history[1].place, 2);
  assert.equal(history[0].ratingBefore, history[1].ratingAfter);
  const stats = await call('/stats', a);
  assert.equal(stats.rating, history[0].ratingAfter);
  assert.equal(stats.ratedGames, 2);
  assert.ok(stats.ratingRank >= 1);
  await call('/ratings/history', null, 'GET', undefined, 401);
});
