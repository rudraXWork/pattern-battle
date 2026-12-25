import { mailbox } from '../mailbox.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../../src/app.js';
import { initialize, query, transaction, pool } from '../../src/db.js';

// The full organizer flow through the HTTP API. Verdicts are written the way the judge worker
// writes them, so this needs PostgreSQL but not Docker.
test('organizer-run contest: approval, clock control, freeze, disqualification, confirm, publish, export', { timeout: 60000 }, async (t) => {
  await initialize();
  const mail = mailbox();
  const server = createApp({ ...mail, eventsEnabled: true }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const users = [];
  const workerId = `events-test-${randomUUID()}`;
  t.after(async () => {
    await new Promise((r) => server.close(r));
    await transaction(async (db) => {
      const ids = users.map((u) => u.user.id);
      await db.query('DELETE FROM submissions WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM solved WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM notifications WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM registrations WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM registrations WHERE event_id IN (SELECT id FROM events WHERE user_id=ANY($1::uuid[]))', [ids]);
      await db.query('DELETE FROM events WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM sessions WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM users WHERE id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM judge_workers WHERE id=$1', [workerId]);
    });
    await pool.end();
  });
  async function call(path, owner, method = 'GET', body, status = 200) {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(owner ? { Authorization: `Bearer ${owner.token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const text = await res.text();
    const data = text && res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text;
    assert.equal(res.status, status, `${method} ${path}: ${text}`);
    return data;
  }
  for (let i = 0; i < 5; i++) users.push(await call('/auth/register', null, 'POST', await mail.registration(call, { displayName: `Contestant ${i}`, email: `event-${randomUUID()}@example.test`, password: 'test-only-password' }), 201));
  const [org, p1, p2, p3, late] = users;
  await query("INSERT INTO judge_workers(id,heartbeat_at) VALUES($1,now()+interval '1 hour')", [workerId]);
  const pid = 'relay-pair-budget';

  // Create a contest: one question, 10-minute freeze, approval required.
  const draft = { title: 'Fest Code Sprint', kind: 'CONTEST', host: { name: 'Coding Club', type: 'CLUB', initials: 'CC' },
    startsAt: new Date(Date.now() + 3600000).toISOString(), durationMin: 60, seats: 3, summary: 'A one-hour sprint for the fest.', tags: ['fest'] };
  await call('/events', org, 'POST', { ...draft, problems: [{ id: 'not-a-question' }] }, 422);
  await call('/events', org, 'POST', { ...draft, problems: [{ id: pid }], freezeMin: 60 }, 422);
  const ev = await call('/events', org, 'POST', { ...draft, problems: [{ id: pid }], freezeMin: 10, requireApproval: true }, 201);
  assert.equal(ev.isOrganizer, true);
  assert.equal(ev.registered, false, 'contest organizers are not registered as players');
  assert.equal(ev.contest.state, 'SCHEDULED');
  assert.deepEqual(ev.contest.problems.map((p) => [p.id, p.points]), [[pid, 100]]);
  const id = ev.id;

  // Participants register and wait for approval; questions stay hidden.
  await call(`/events/${id}/registration`, org, 'PUT', { registered: true }, 409);
  for (const p of [p1, p2, p3]) assert.equal((await call(`/events/${id}/registration`, p, 'PUT', { registered: true })).registrationStatus, 'PENDING');
  await call(`/events/${id}/registration`, late, 'PUT', { registered: true }, 409); // three seats
  const asP1 = await call(`/events/${id}`, p1);
  assert.equal(asP1.isOrganizer, false);
  assert.deepEqual(asP1.contest.problems, []);
  await call(`/events/${id}/participants`, p1, 'GET', undefined, 403);
  await call(`/events/${id}/start`, p1, 'POST', {}, 403);
  for (const p of [p1, p2, p3]) await call(`/events/${id}/participants/${p.user.id}`, org, 'PUT', { status: 'APPROVED' }, 204);
  await call(`/events/${id}/participants/${p3.user.id}`, org, 'PUT', { status: 'DISQUALIFIED', reason: 'too early' }, 409);
  await call(`/events/${id}/config`, org, 'PUT', { freezeMin: 15 });
  await call(`/events/${id}/problems/${pid}`, p1, 'GET', undefined, 403);

  // Start. Questions open to approved players, without hints.
  const started = await call(`/events/${id}/start`, org, 'POST');
  assert.equal(started.contest.state, 'LIVE');
  await call(`/events/${id}/config`, org, 'PUT', { freezeMin: 5 }, 409);
  await call(`/events/${id}/registration`, late, 'PUT', { registered: true }, 409);
  const statement = await call(`/events/${id}/problems/${pid}`, p1);
  assert.deepEqual(statement.hints, []);

  const submit = (u, status = 202) => call('/submissions', u, 'POST', { problemId: pid, sourceCode: 'print(1)', language: 'PYTHON', mode: 'SUBMIT', eventId: id }, status);
  const judge = (job, verdict) => query("UPDATE submissions SET verdict=$2,finished_at=now() WHERE id=$1", [job.id, verdict]);
  await submit(late, 403);
  await call('/submissions', p1, 'POST', { problemId: 'not-here', sourceCode: 'x', language: 'PYTHON', eventId: id }, 404);

  // Move the clock: 5 minutes in.
  await query("UPDATE events SET started_at=now()-interval '5 minutes' WHERE id=$1", [id]);
  const wrong = await submit(p1); await judge(wrong, 'WRONG_ANSWER');
  const ok1 = await submit(p1); await judge(ok1, 'ACCEPTED');
  assert.ok(Math.abs((await query('SELECT event_sec FROM submissions WHERE id=$1', [ok1.id])).rows[0].event_sec - 300) <= 2);

  // Pause stops submissions and the clock.
  await call(`/events/${id}/pause`, org, 'POST');
  await submit(p2, 409);
  const paused = await call(`/events/${id}`, p2);
  assert.equal(paused.contest.state, 'PAUSED');
  // Pretend the pause lasted two minutes: both the start and the pause moved back.
  await query("UPDATE events SET paused_at=paused_at-interval '2 minutes',started_at=started_at-interval '2 minutes' WHERE id=$1", [id]);
  const resumed = await call(`/events/${id}/resume`, org, 'POST');
  assert.equal(resumed.contest.state, 'LIVE');
  assert.ok(Math.abs(resumed.contest.elapsedSec - 300) <= 3, `paused time excluded: ${resumed.contest.elapsedSec}`);

  // Extend by 10 minutes: 70 total, freeze now starts at 55.
  const extended = await call(`/events/${id}/extend`, org, 'POST', { minutes: 10 });
  assert.equal(extended.contest.totalSec, 4200);
  assert.equal(extended.contest.freezeStartSec, 3300);

  // Jump into the freeze (about 58 minutes of contest time) and let p2 and p3 solve.
  await query("UPDATE events SET started_at=now()-interval '60 minutes' WHERE id=$1", [id]);
  const ok2 = await submit(p2); await judge(ok2, 'ACCEPTED');
  const ok3 = await submit(p3); await judge(ok3, 'ACCEPTED');
  const pending = await submit(p1); // still judging at the end

  const publicBoard = await call(`/events/${id}/standings`, p2);
  assert.equal(publicBoard.frozen, true);
  assert.deepEqual(publicBoard.rows.map((r) => [r.handle, r.rank, r.score]), [[p1.user.username, 1, 100], [p2.user.username, 2, 0], [p3.user.username, 2, 0]]);
  assert.equal(publicBoard.rows.find((r) => r.isYou).cells[0].frozen, 1);
  const orgBoard = await call(`/events/${id}/standings`, org);
  assert.equal(orgBoard.frozen, false);
  assert.equal(orgBoard.rows.filter((r) => r.score === 100).length, 3);
  const projector = await call(`/events/${id}/standings?view=public`, org);
  assert.equal(projector.frozen, true);
  assert.equal(projector.rows.filter((r) => r.score === 100).length, 1);

  // Disqualify p3 during the contest; the organizer sees the record and source.
  await call(`/events/${id}/participants/${p3.user.id}`, org, 'PUT', { status: 'DISQUALIFIED' }, 422);
  await call(`/events/${id}/participants/${p3.user.id}`, org, 'PUT', { status: 'DISQUALIFIED', reason: 'Shared code with another team' }, 204);
  await submit(p3, 403);
  const record = await call(`/events/${id}/participants/${p3.user.id}/submissions`, org);
  assert.equal(record[0].sourceCode, 'print(1)');
  await call(`/events/${id}/participants/${p3.user.id}/submissions`, p1, 'GET', undefined, 403);

  // End early. Confirmation waits for judging; results stay frozen for players until published.
  await call(`/events/${id}/end`, org, 'POST');
  await submit(p2, 409);
  await call(`/events/${id}/confirm`, org, 'POST', {}, 409);
  await judge(pending, 'WRONG_ANSWER');
  const confirmed = await call(`/events/${id}/confirm`, org, 'POST');
  assert.equal(confirmed.contest.state, 'CONFIRMED');
  await call(`/events/${id}/participants/${p3.user.id}`, org, 'PUT', { status: 'APPROVED' }, 409);
  const stillFrozen = await call(`/events/${id}/standings`, p1);
  assert.equal(stillFrozen.final, false);
  assert.equal(stillFrozen.frozen, true);
  assert.deepEqual(stillFrozen.winners, []);
  const orgFinal = await call(`/events/${id}/standings`, org);
  assert.equal(orgFinal.final, true);
  assert.deepEqual(orgFinal.winners, [p1.user.id, p2.user.id]);

  // Export.
  const csv = await call(`/events/${id}/export`, org);
  const lines = csv.trim().split('\r\n');
  assert.match(lines[0], /^Rank,Name,Username,Email,College,Status,Score,Solved,Last solve,Q1 Relay Pair Budget \(100\) solved at,Q1 attempts,Note$/);
  assert.match(lines[1], new RegExp(`^1,Contestant 1,${p1.user.username},${p1.user.email ?? '[^,]+@example\\.test'},,APPROVED,100,1,5:0\\d,5:0\\d,2,$`));
  const roster = await call(`/events/${id}/participants`, org);
  assert.ok(roster.every((p) => p.email.endsWith('@example.test')), 'organizer sees emails');
  assert.ok(orgBoard.rows.every((r) => !('email' in r)), 'standings never carry emails');
  assert.match(lines[3], /^DQ,Contestant 3,.*DISQUALIFIED.*Shared code with another team$/);
  await call(`/events/${id}/export`, p1, 'GET', undefined, 403);

  // Publish: everyone sees the final standings, players are notified.
  await call(`/events/${id}/publish`, p1, 'POST', {}, 403);
  const published = await call(`/events/${id}/publish`, org, 'POST');
  assert.equal(published.contest.state, 'PUBLISHED');
  const finalBoard = await call(`/events/${id}/standings`, p2);
  assert.equal(finalBoard.final, true);
  assert.equal(finalBoard.frozen, false);
  assert.deepEqual(finalBoard.rows.map((r) => [r.rank, r.disqualified]), [[1, false], [2, false], [null, true]]);
  assert.equal(finalBoard.rows[2].reason, undefined, 'disqualification reasons stay with the organizer');
  assert.deepEqual(finalBoard.winners, [p1.user.id, p2.user.id]);
  const { rows: [note] } = await query("SELECT data FROM notifications WHERE user_id=$1 AND data->>'title'='Results are out'", [p2.user.id]);
  assert.equal(note.data.href, `/events/${id}`);
  const listed = (await call('/events', p1)).find((e) => e.id === id);
  assert.equal(listed.contestState, 'PUBLISHED');
  assert.equal(listed.registrationStatus, 'APPROVED');

  // Plain events (no questions) behave as before: the host is registered, anyone can join and leave.
  const meetup = await call('/events', org, 'POST', { ...draft, title: 'Fest meetup', kind: 'MEETUP', seats: 2 }, 201);
  assert.equal(meetup.contest, null);
  assert.equal(meetup.registered, true);
  await call(`/events/${meetup.id}/registration`, p1, 'PUT', { registered: true });
  assert.equal((await call('/events', p1)).find((e) => e.id === meetup.id).seatsTaken, 2);
  await call(`/events/${meetup.id}/registration`, p2, 'PUT', { registered: true }, 409);
  await call(`/events/${meetup.id}/registration`, p1, 'PUT', { registered: false });
  assert.equal((await call('/events', p1)).find((e) => e.id === meetup.id).seatsTaken, 1);
});
