import { mailbox } from '../mailbox.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../../src/app.js';
import { initialize, query, transaction, pool } from '../../src/db.js';

test('phones can play casual rooms and practise, but not ranked rooms', { timeout: 60000 }, async (t) => {
  await initialize();
  const mail = mailbox();
  const server = createApp(mail).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const users = [];
  const workerId = `phones-test-${randomUUID()}`;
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
  const PHONE = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
  async function call(path, owner, method = 'GET', body, status = 200, agent = 'computer') {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', 'User-Agent': agent, ...(owner ? { Authorization: `Bearer ${owner.token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const data = res.status === 204 ? null : await res.json();
    assert.equal(res.status, status, `${method} ${path}: ${JSON.stringify(data)}`);
    return data;
  }
  for (let i = 0; i < 2; i++) users.push(await call('/auth/register', null, 'POST', await mail.registration(call, { displayName: `Phone Player ${i}`, email: `phone-${randomUUID()}@example.test`, password: 'test-only-password' }), 201));
  await query('INSERT INTO judge_workers(id,heartbeat_at) VALUES($1,now())', [workerId]);
  const [host, guest] = users;
  const settings = (ranked) => ({ problemId: 'relay-pair-budget', durationMin: 5, ranked });
  const code = (battleId) => ({ problemId: 'relay-pair-budget', sourceCode: 'print(1)', language: 'PYTHON', ...(battleId ? { battleId } : {}) });

  // Ranked: refused at every step on a phone, fine for the same players on a computer.
  const refused = await call('/battles', host, 'POST', settings(true), 403, PHONE);
  assert.match(refused.message, /need a computer/);
  const ranked = await call('/battles', host, 'POST', settings(true), 201);
  await call('/battles/join', guest, 'POST', { code: ranked.code }, 403, PHONE);
  await call('/battles/join', guest, 'POST', { code: ranked.code });
  await call(`/battles/${ranked.id}/ready`, guest, 'PUT', { ready: true }, 403, PHONE);
  for (const p of users) await call(`/battles/${ranked.id}/ready`, p, 'PUT', { ready: true });
  await call(`/battles/${ranked.id}/start`, host, 'POST');
  await query("UPDATE battles SET starts_at=now()-interval '1 minute' WHERE id=$1", [ranked.id]);
  await call('/submissions', guest, 'POST', code(ranked.id), 403, PHONE);
  await call('/submissions', guest, 'POST', code(ranked.id), 202);

  // Casual rooms and practice work from a phone all the way through.
  const casual = await call('/battles', host, 'POST', settings(false), 201, PHONE);
  await call('/battles/join', guest, 'POST', { code: casual.code }, 200, PHONE);
  for (const p of users) await call(`/battles/${casual.id}/ready`, p, 'PUT', { ready: true }, 200, PHONE);
  await call(`/battles/${casual.id}/start`, host, 'POST', undefined, 200, PHONE);
  await query("UPDATE battles SET starts_at=now()-interval '1 minute' WHERE id=$1", [casual.id]);
  await call('/submissions', host, 'POST', code(casual.id), 202, PHONE);
  await call('/submissions', host, 'POST', code(), 202, PHONE);
});
