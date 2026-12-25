import { mailbox } from '../mailbox.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createApp } from '../../src/app.js';
import { initialize, query, transaction, pool } from '../../src/db.js';

// Real code, real judge worker, inside an organizer-run contest. Needs Docker and the
// sandbox image (npm run setup:local).
test('event submissions are judged by the real sandbox and scored on the leaderboard', { timeout: 300000 }, async (t) => {
  await initialize();
  const mail = mailbox();
  const server = createApp({ ...mail, eventsEnabled: true }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const worker = spawn(process.execPath, ['judge/src/worker.js'], { stdio: ['ignore', 'ignore', 'inherit'] });
  const users = [];
  t.after(async () => {
    if (worker.exitCode === null && worker.signalCode === null) { worker.kill('SIGTERM'); await once(worker, 'exit'); }
    await new Promise((r) => server.close(r));
    await transaction(async (db) => {
      const ids = users.map((u) => u.user.id);
      for (const table of ['solved', 'submissions', 'hints', 'notifications', 'registrations']) await db.query(`DELETE FROM ${table} WHERE user_id=ANY($1::uuid[])`, [ids]);
      await db.query('DELETE FROM registrations WHERE event_id IN (SELECT id FROM events WHERE user_id=ANY($1::uuid[]))', [ids]);
      await db.query('DELETE FROM events WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM sessions WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM users WHERE id=ANY($1::uuid[])', [ids]);
    });
    await pool.end();
  });
  async function call(path, owner, method = 'GET', body, status = 200) {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(owner ? { Authorization: `Bearer ${owner.token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const data = res.status === 204 ? null : await res.json();
    assert.equal(res.status, status, `${method} ${path}: ${JSON.stringify(data)}`);
    return data;
  }
  async function waitFor(fn, label, timeout = 150000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) { const r = await fn(); if (r) return r; await new Promise((ok) => setTimeout(ok, 1500)); }
    assert.fail(`Timed out: ${label}`);
  }
  for (let i = 0; i < 4; i++) users.push(await call('/auth/register', null, 'POST', await mail.registration(call, { displayName: `Judge Player ${i}`, email: `ej-${randomUUID()}@example.test`, password: 'test-only-password' }), 201));
  const [org, java, python, wrong] = users;
  await waitFor(async () => (await call('/health')).judge === 'ready', 'worker ready');

  const pid = 'relay-pair-budget';
  const ev = await call('/events', org, 'POST', { title: 'Judge check contest', kind: 'CONTEST', host: { name: 'Test Club', type: 'CLUB', initials: 'TC' },
    startsAt: new Date(Date.now() + 3600000).toISOString(), durationMin: 30, seats: 10, summary: 'Checks real judging in events.', tags: [], problems: [{ id: pid }] }, 201);
  for (const p of [java, python, wrong]) await call(`/events/${ev.id}/registration`, p, 'PUT', { registered: true });
  await call(`/events/${ev.id}/start`, org, 'POST');

  const source = (file) => readFile(new URL(`../../../problems/two-pointers/easy/relay-pair-budget/solutions/${file}`, import.meta.url), 'utf8');
  const submit = (u, sourceCode, language, mode = 'SUBMIT') => call('/submissions', u, 'POST', { problemId: pid, sourceCode, language, mode, eventId: ev.id }, 202);
  const done = (job, u) => waitFor(async () => { const s = await call(`/submissions/${job.id}`, u); return ['PENDING', 'RUNNING'].includes(s.verdict) ? null : s; }, 'verdict');

  const jobs = [
    [java, await submit(java, await source('optimal.java'), 'JAVA')],
    [python, await submit(python, await source('optimal.py'), 'PYTHON')],
    [wrong, await submit(wrong, 'print(0)', 'PYTHON')],
  ];
  const results = await Promise.all(jobs.map(([u, job]) => done(job, u)));
  assert.deepEqual(results.map((r) => r.verdict), ['ACCEPTED', 'ACCEPTED', 'WRONG_ANSWER']);
  assert.ok(results[0].totalTests > 3 && results[0].testsPassed === results[0].totalTests, 'hidden tests ran');
  assert.ok(results.every((r) => r.eventId === ev.id));
  const { rows: [noise] } = await query("SELECT count(*)::int AS n FROM notifications WHERE user_id=ANY($1::uuid[]) AND data->>'kind'='VERDICT'", [[java.user.id, python.user.id, wrong.user.id]]);
  assert.equal(noise.n, 0, 'contest verdicts do not create notifications');

  // Sample runs never score in events.
  const sample = await done(await submit(wrong, await source('optimal.cpp'), 'CPP', 'SAMPLES'), wrong);
  assert.equal(sample.verdict, 'ACCEPTED');

  const board = await call(`/events/${ev.id}/standings`, org);
  const row = (u) => board.rows.find((r) => r.id === u.user.id);
  assert.equal(row(java).score, 100);
  assert.equal(row(python).score, 100);
  assert.equal(row(wrong).score, 0);
  assert.equal(row(wrong).cells[0].attempts, 1);
  assert.ok([row(java).rank, row(python).rank].every((r) => r === 1 || r === 2));
  assert.equal(row(wrong).rank, 3);
});
