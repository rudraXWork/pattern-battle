import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';

const accounts = JSON.parse(await readFile('/dev/stdin', 'utf8'));
assert.equal(accounts.length, 6, 'Use six dedicated verified player accounts');
assert.equal(new Set(accounts.map(a => a.email.toLowerCase())).size, 6);
const problemId = 'relay-pair-budget';
const solutions = await Promise.all(['py', 'java', 'cpp'].map(ext =>
  readFile(new URL('../../problems/two-pointers/easy/relay-pair-budget/solutions/optimal.' + ext, import.meta.url), 'utf8')));

async function api(path, player, body, method = body ? 'POST' : 'GET') {
  const res = await fetch('https://algoclash.dev/api' + path, {
    method, redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/json', ...(player && { Authorization: 'Bearer ' + player.token }) },
    body: JSON.stringify(body),
  });
  assert.ok(res.ok, method + ' ' + path + ' failed with HTTP ' + res.status);
  if (res.status !== 204) return res.json();
}

const health = await api('/health');
assert.equal(health.judge, 'ready');
const providers = await api('/auth/providers');
assert.ok(providers.google && providers.github && !providers.localMail, 'Check production login settings');
const players = [];
try {
  for (const { email, password } of accounts) {
    const player = await api('/auth/login', null, { email, password });
    players.push(player);
    assert.ok(player.user.canJudge, 'Verify and invite all six accounts first');
  }
  const rooms = await Promise.all([0, 2, 4].map(async i => {
    const pair = players.slice(i, i + 2);
    const room = await api('/battles', pair[0], { problemId, durationMin: 5 });
    const path = '/battles/' + room.id;
    await api('/battles/join', pair[1], { code: room.code });
    await Promise.all(pair.map(p => api(path + '/ready', p, { ready: true }, 'PUT')));
    return { pair, path, id: room.id };
  }));
  assert.equal(new Set(rooms.map(r => r.id)).size, 3);
  await Promise.all(rooms.map(r => api(r.path + '/start', r.pair[0], {})));
  await wait(5500);
  await Promise.all(players.map(async (p, i) => {
    const room = rooms[Math.floor(i / 2)];
    assert.equal((await api(room.path + '/problem', p)).id, problemId);
  }));
  const start = Date.now();
  await Promise.all(players.map(async (p, i) => {
    const battleId = rooms[Math.floor(i / 2)].id;
    const language = ['PYTHON', 'JAVA', 'CPP'][i % 3];
    let job = await api('/submissions', p, { problemId, battleId, language, sourceCode: solutions[i % 3] });
    while (['PENDING', 'RUNNING'].includes(job.verdict)) {
      assert.ok(Date.now() - start < 180000, 'Exceeded editor wait time');
      await wait(1500);
      job = await api('/submissions/' + job.id, p);
    }
    assert.equal(job.battleId, battleId);
    assert.equal(job.verdict, 'ACCEPTED');
    assert.ok(job.testsPassed > 0 && job.testsPassed === job.totalTests);
    assert.ok(Number.isFinite(job.executionTimeMs) && job.memoryKb > 0);
    console.log('Player', i + 1, language, 'end-to-end ms', Date.now() - start);
  }));
  for (const { path, pair } of rooms) {
    for (const player of pair) {
      const room = await api(path, player);
      assert.equal(room.state, 'FINISHED');
      assert.deepEqual(room.players.map(p => p.id).sort(), pair.map(p => p.user.id).sort());
      assert.ok(room.players.every(p => p.score === 100 && p.solvedCount === 1));
      assert.ok(room.winnerIds.length > 0);
    }
  }
  console.log('Three simultaneous rooms passed.');
} finally {
  await Promise.allSettled(players.map(p => api('/auth/logout', p, {})));
}
