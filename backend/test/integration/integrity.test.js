import { mailbox } from '../mailbox.js';
import test from 'node:test';
process.env.PATTERN_CATALOG = 'original';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../../src/app.js';
import { initialize, query, transaction, pool } from '../../src/db.js';

// Hints are only sent once revealed, and questions held for an unpublished event stay out of
// practice and new battles. Needs PostgreSQL only.
test('hint texts stay private and contest questions are locked until results are published', { timeout: 60000 }, async (t) => {
  await initialize();
  const mail = mailbox();
  const server = createApp({ ...mail, eventsEnabled: true }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const users = [];
  const workerId = `integrity-${randomUUID()}`;
  t.after(async () => {
    await new Promise((r) => server.close(r));
    await transaction(async (db) => {
      const ids = users.map((u) => u.user.id);
      await db.query('DELETE FROM registrations WHERE event_id IN (SELECT id FROM events WHERE user_id=ANY($1::uuid[]))', [ids]);
      for (const table of ['hints', 'notifications', 'registrations', 'submissions']) await db.query(`DELETE FROM ${table} WHERE user_id=ANY($1::uuid[])`, [ids]);
      await db.query('DELETE FROM events WHERE user_id=ANY($1::uuid[])', [ids]);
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
  for (let i = 0; i < 3; i++) users.push(await call('/auth/register', null, 'POST', await mail.registration(call, { displayName: `Integrity ${i}`, email: `int-${randomUUID()}@example.test`, password: 'test-only-password' }), 201));
  const [org, player, friend] = users;
  await query("INSERT INTO judge_workers(id,heartbeat_at) VALUES($1,now()+interval '1 hour')", [workerId]);

  // Practice hints: none sent until revealed, and only the revealed ones afterwards.
  const pid = 'trail-battery';
  const fresh = await call(`/problems/${pid}`, player);
  assert.deepEqual(fresh.hints, []);
  assert.equal(fresh.hintCount, 3);
  assert.deepEqual((await call(`/problems/${pid}`)).hints, [], 'anonymous visitors get no hint text');
  assert.ok((await call('/problems', player)).every((p) => p.hints.length === p.hintsRevealed), 'lists never carry unrevealed hints');
  const revealed = await call(`/problems/${pid}/hints`, player, 'POST', { revealed: 2 });
  assert.equal(revealed.revealed, 2);
  assert.equal(revealed.hints.length, 2);
  assert.equal((await call(`/problems/${pid}`, player)).hints.length, 2);

  // Battle rooms send only the hints revealed in that room, not practice hints.
  const room = await call('/battles', player, 'POST', { problemId: pid, durationMin: 5 }, 201);
  await call('/battles/join', friend, 'POST', { code: room.code });
  for (const u of [player, friend]) await call(`/battles/${room.id}/ready`, u, 'PUT', { ready: true });
  await call(`/battles/${room.id}/start`, player, 'POST');
  await query("UPDATE battles SET starts_at=now()-interval '10 seconds' WHERE id=$1", [room.id]);
  const inRoom = await call(`/battles/${room.id}/problem`, player);
  assert.deepEqual(inRoom.hints, [], 'practice reveals do not leak into the room');
  assert.equal(inRoom.hintCount, 3);
  await call(`/battles/${room.id}/hints`, friend, 'POST', { revealed: 1 });
  assert.equal((await call(`/battles/${room.id}/problem`, friend)).hints.length, 1);
  assert.deepEqual((await call(`/battles/${room.id}/problem`, player)).hints, [], "a friend's reveal is not yours");

  // A question in an upcoming event disappears from practice and new battles for everyone but the organizer.
  const locked = 'signal-towers';
  const draft = { title: 'Integrity contest', kind: 'CONTEST', host: { name: 'Test Club', type: 'CLUB', initials: 'TC' },
    startsAt: new Date(Date.now() + 86400000).toISOString(), durationMin: 30, seats: 10, summary: 'Checks question locking.', tags: [] };
  const ev = await call('/events', org, 'POST', { ...draft, problems: [{ id: locked }] }, 201);
  assert.ok(!(await call('/problems', player)).some((p) => p.id === locked));
  assert.ok(!(await call('/problems')).some((p) => p.id === locked), 'hidden from anonymous visitors too');
  assert.ok((await call('/problems', org)).some((p) => p.id === locked), 'the organizer still sees it');
  await call(`/problems/${locked}`, player, 'GET', undefined, 404);
  await call(`/problems/${locked}/hints`, player, 'POST', { revealed: 1 }, 404);
  await call('/submissions', player, 'POST', { problemId: locked, sourceCode: 'print(1)', language: 'PYTHON', mode: 'SAMPLES' }, 404);
  await call('/battles', player, 'POST', { problemId: locked, durationMin: 5 }, 422);
  const pattern = (await call('/patterns', player)).find((p) => p.id === 'p-stacks');
  assert.equal(pattern.total, 0, 'roadmap counts skip locked questions');

  // Cancelling an unstarted event releases its questions.
  await call(`/events/${ev.id}`, player, 'DELETE', undefined, 403);
  await call(`/events/${ev.id}`, org, 'DELETE', undefined, 204);
  await call(`/events/${ev.id}`, org, 'GET', undefined, 404);
  assert.ok((await call('/problems', player)).some((p) => p.id === locked));

  // A contest keeps its questions locked until results are published, then releases them.
  const ev2 = await call('/events', org, 'POST', { ...draft, problems: [{ id: locked }] }, 201);
  await call(`/events/${ev2.id}/registration`, player, 'PUT', { registered: true });
  await call(`/events/${ev2.id}/start`, org, 'POST');
  await call(`/events/${ev2.id}`, org, 'DELETE', undefined, 409);
  const statement = await call(`/events/${ev2.id}/problems/${locked}`, player);
  assert.equal(statement.title, 'Signal Towers');
  assert.deepEqual(statement.hints, []);
  await call(`/problems/${locked}`, player, 'GET', undefined, 404);
  await call(`/events/${ev2.id}/end`, org, 'POST');
  await call(`/events/${ev2.id}/confirm`, org, 'POST');
  await call(`/problems/${locked}`, player, 'GET', undefined, 404);
  await call(`/events/${ev2.id}/publish`, org, 'POST');
  assert.equal((await call(`/problems/${locked}`, player)).id, locked);

  // Abandoned events stop holding questions: never started a day after the scheduled time...
  const ev3 = await call('/events', org, 'POST', { ...draft, problems: [{ id: locked }] }, 201);
  await call(`/problems/${locked}`, player, 'GET', undefined, 404);
  await query("UPDATE events SET data=jsonb_set(data,'{startsAt}',to_jsonb((now()-interval '25 hours')::text)) WHERE id=$1", [ev3.id]);
  assert.equal((await call(`/problems/${locked}`, player)).id, locked);
  // ...or ended a week ago without publishing results.
  await query("UPDATE events SET started_at=now()-interval '1 hour',data=jsonb_set(data,'{startsAt}',to_jsonb(now()::text)) WHERE id=$1", [ev3.id]);
  await call(`/problems/${locked}`, player, 'GET', undefined, 404);
  await query("UPDATE events SET started_at=now()-interval '8 days',ended_at=now()-interval '8 days' WHERE id=$1", [ev3.id]);
  assert.equal((await call(`/problems/${locked}`, player)).id, locked);
});
