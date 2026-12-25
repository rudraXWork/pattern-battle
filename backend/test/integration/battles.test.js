import { mailbox } from '../mailbox.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createApp } from '../../src/app.js';
import { initialize, query, transaction, pool } from '../../src/db.js';
import { command } from '../../../judge/src/sandbox.js';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

test('four-player private battles, isolated scores, deadlines, queue limits and worker recovery', { timeout: 240000 }, async (t) => {
  process.env.JUDGE_QUEUE_LIMIT = '8'; // exercise the global cap with a small value
  await initialize();
  const mail = mailbox();
  const server = createApp(mail).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const startWorker = () => spawn(process.execPath, ['judge/src/worker.js'], { stdio: ['ignore','ignore','inherit'] });
  let worker = startWorker();
  const users = [], deadWorkers = [];
  t.after(async () => {
    if (worker.exitCode === null && worker.signalCode === null) { worker.kill('SIGTERM'); await once(worker, 'exit'); }
    await new Promise((r) => server.close(r));
    await transaction(async (db) => {
      const ids = users.map((u) => u.user.id);
      for (const table of ['notifications','hints','bookmarks','solved','submissions']) await db.query(`DELETE FROM ${table} WHERE user_id=ANY($1::uuid[])`, [ids]);
      await db.query('DELETE FROM battles WHERE host_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM sessions WHERE user_id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM users WHERE id=ANY($1::uuid[])', [ids]);
      await db.query('DELETE FROM judge_workers WHERE id=ANY($1::text[])', [deadWorkers]);
    });
    await pool.end();
  });
  async function call(path, owner, method='GET', body, status=200) {
    const res = await fetch(base+path, { method, headers: { 'Content-Type':'application/json', ...(owner ? { Authorization:`Bearer ${owner.token}` } : {}) }, ...(body === undefined ? {} : { body:JSON.stringify(body) }) });
    const data = res.status === 204 ? null : await res.json();
    assert.equal(res.status, status, `${method} ${path}: ${JSON.stringify(data)}`);
    return data;
  }
  async function waitFor(fn, label, timeout=120000) {
    const end = Date.now()+timeout;
    while (Date.now() < end) { const res = await fn(); if (res) return res; await pause(2000); }
    assert.fail(`Timed out: ${label}`);
  }
  async function done(job, owner) {
    return waitFor(async () => {
      const row = await call(`/submissions/${job.id}`, owner);
      return ['PENDING','RUNNING'].includes(row.verdict) ? null : row;
    }, 'submission');
  }
  for (let i=0; i<5; i++) users.push(await call('/auth/register', null, 'POST', await mail.registration(call, { displayName:`Battle Player ${i}`, email:`battle-${randomUUID()}@example.test`, password:'test-only-password' }), 201));
  const guest = await call('/auth/guest', null, 'POST', {}, 201); users.push(guest);
  await waitFor(async () => (await call('/health')).judge === 'ready', 'worker ready');
  const host = users[0];
  const problemId = 'relay-pair-budget';
  const code = async (file) => readFile(new URL(`../../../problems/two-pointers/easy/relay-pair-budget/solutions/${file}`, import.meta.url), 'utf8');
  const java = await code('optimal.java'), python = await code('optimal.py'), cpp = await code('optimal.cpp');
  const submit = (owner, sourceCode, language='PYTHON', battleId, mode='SUBMIT', status=202) => call('/submissions', owner, 'POST', { problemId, sourceCode, language, battleId, mode }, status);

  await call('/battles', null, 'GET', undefined, 401);
  await call('/battles', guest, 'POST', { problemId, durationMin:5 }, 403);
  await call('/battles', host, 'POST', { problemId:'q1', durationMin:5 }, 422);
  await call('/battles', host, 'POST', { problemId, durationMin:0 }, 422);
  const room = await call('/battles', host, 'POST', { problemId, durationMin:5 }, 201);
  assert.equal(room.state, 'LOBBY');
  await call(`/battles/${room.id}`, users[1], 'GET', undefined, 404);
  await call(`/battles/${room.id}/start`, host, 'POST', {}, 409);
  await call(`/battles/${room.id}/problem`, host, 'GET', undefined, 409);
  await call('/battles/join', users[1], 'POST', { code:room.code.toLowerCase() });
  const duplicate = await call('/battles/join', users[1], 'POST', { code:room.code });
  assert.equal(duplicate.players.length, 2);
  const joined = await Promise.all(users.slice(2,5).map(async (user) => {
    const response = await fetch(base+'/battles/join', { method:'POST', headers:{'Content-Type':'application/json',Authorization:`Bearer ${user.token}`}, body:JSON.stringify({code:room.code}) });
    assert.ok([200,409].includes(response.status));
    return response.status === 200 ? user : null;
  }));
  const players = [host,users[1],...joined.filter(Boolean)];
  assert.equal(players.length,4);
  const outsider = users.slice(2,5).find((u) => !players.includes(u));
  await call(`/battles/${room.id}`, outsider, 'GET', undefined, 404);
  assert.equal((await call('/battles', outsider)).length,0);
  await call(`/battles/${room.id}/start`, players[1], 'POST', {}, 403);
  await call(`/battles/${room.id}/start`, host, 'POST', {}, 409);
  await Promise.all(players.map((p) => call(`/battles/${room.id}/ready`, p, 'PUT', {ready:true})));
  const started = await call(`/battles/${room.id}/start`, host, 'POST', {});
  assert.equal(started.state,'COUNTDOWN');
  const focus = `/battles/${room.id}/focus`;
  await call(focus,host,'POST',{reason:'away'},409);
  const otherView = await call(`/battles/${room.id}`, players[1]);
  assert.equal(otherView.startsAt,started.startsAt); assert.equal(otherView.endsAt,started.endsAt);
  await submit(host,python,'PYTHON',room.id,'SUBMIT',409);
  await query("UPDATE battles SET starts_at=clock_timestamp()-interval '1 second', ends_at=clock_timestamp()+interval '5 minutes' WHERE id=$1",[room.id]);
  const live = await call(`/battles/${room.id}`,host); assert.equal(live.state,'LIVE');
  await call(`/battles/${room.id}/ready`,host,'PUT',{ready:false},409);
  await call('/battles/join',outsider,'POST',{code:room.code},409);
  await call(focus,outsider,'POST',{reason:'away'},404);
  await call(focus,host,'POST',{reason:'away',userId:players[1].user.id},422);
  await call(focus,host,'POST',{reason:'fullscreen'},204);
  await call(focus,host,'POST',{reason:'away'},204);
  const view = await call(`/battles/${room.id}`,players[1]);
  const alert = view.players.find(p => p.id === host.user.id).focusAlert;
  assert.equal(alert.count,1);
  assert.equal(alert.reason,'fullscreen');
  assert.ok(Date.parse(alert.at));
  assert.ok(view.players.filter(p => p.id !== host.user.id).every(p => !p.focusAlert));
  const question = await call(`/battles/${room.id}/problem`,players[1]);
  assert.equal(question.id,problemId); assert.equal('hidden' in question,false);
  await submit(outsider,python,'PYTHON',room.id,'SUBMIT',404);
  await call('/submissions',host,'POST',{problemId:'q1',sourceCode:'print(1)',language:'PYTHON',battleId:room.id,mode:'SAMPLES'},422);
  t.diagnostic('Four-player room limit, authorization, shared countdown and assigned-question checks passed.');

  const practice = await done(await submit(host,python),host);
  assert.equal(practice.verdict,'ACCEPTED');
  assert.equal((await call(`/battles/${room.id}`,host)).players.every((p)=>p.score===0),true);
  const sample = await done(await submit(host,'print(6)','PYTHON',room.id,'SAMPLES'),host);
  assert.equal(sample.verdict,'ACCEPTED');
  assert.equal((await call(`/battles/${room.id}`,host)).players.every((p)=>p.score===0),true);
  const wrong = await done(await submit(host,'print(6)','PYTHON',room.id),host);
  assert.equal(wrong.verdict,'WRONG_ANSWER');
  const hint = await call(`/battles/${room.id}/hints`,host,'POST',{revealed:1});
  assert.equal(hint.players.find((p)=>p.isYou).hintsRevealed,1);
  assert.equal((await call(`/battles/${room.id}`,players[1])).players.find((p)=>p.id===host.user.id).hintsRevealed,undefined);
  const submissions = await Promise.all(players.map((p,i)=>submit(p,[java,cpp,python,python][i],['JAVA','CPP','PYTHON','PYTHON'][i],room.id)));
  const duplicateSolve = await submit(host,python,'PYTHON',room.id);
  await call(`/submissions/${submissions[0].id}`,players[1],'GET',undefined,404);
  const results = await Promise.all(submissions.map((job,i)=>done(job,players[i])));
  assert.equal((await done(duplicateSolve,host)).verdict,'ACCEPTED');
  assert.deepEqual(results.map((r)=>r.verdict),['ACCEPTED','ACCEPTED','ACCEPTED','ACCEPTED']);
  await call(focus,host,'POST',{reason:'away'},409);
  const finished = await call(`/battles/${room.id}`,host);
  assert.equal(finished.state,'FINISHED'); assert.equal(finished.pendingSubmissions,0);
  assert.equal(finished.players.find((p)=>p.id===host.user.id).score,90);
  assert.equal(finished.players.every((p)=>p.solvedCount===1),true);
  assert.equal(finished.players.filter((p)=>p.score===100).length,3);
  assert.ok(finished.winnerIds.length>0); assert.ok(!finished.winnerIds.includes(host.user.id));
  assert.equal('sourceCode' in finished.players[0],false);
  const ownHistory = await call(`/battles/${room.id}/submissions`,players[1]);
  assert.equal(ownHistory.length,1); assert.equal(ownHistory[0].sourceCode,cpp);
  const reconnected = await call(`/battles/${room.id}`,host);
  assert.deepEqual(reconnected.players,finished.players); assert.deepEqual(reconnected.winnerIds,finished.winnerIds);
  await submit(host,python,'PYTHON',room.id,'SUBMIT',409);
  t.diagnostic('Simultaneous Java/C++/Python judging, hints, private source, reconnect and automatic match finish passed.');

  const timed = await call('/battles',host,'POST',{problemId,durationMin:5},201);
  await call('/battles/join',players[1],'POST',{code:timed.code});
  for (const p of players.slice(0,2)) await call(`/battles/${timed.id}/ready`,p,'PUT',{ready:true});
  await call(`/battles/${timed.id}/start`,host,'POST',{});
  await query("UPDATE battles SET starts_at=clock_timestamp()-interval '1 second', ends_at=clock_timestamp()+interval '5 minutes' WHERE id=$1",[timed.id]);
  const inTime = await submit(host,python,'PYTHON',timed.id);
  await query("UPDATE battles SET ends_at=clock_timestamp()-interval '1 millisecond' WHERE id=$1",[timed.id]);
  const awaiting = await call(`/battles/${timed.id}`,host);
  assert.equal(awaiting.state,'FINISHED'); assert.equal(awaiting.pendingSubmissions,1); assert.deepEqual(awaiting.winnerIds,[]);
  await submit(players[1],python,'PYTHON',timed.id,'SUBMIT',409);
  assert.equal((await done(inTime,host)).verdict,'ACCEPTED');
  const afterDeadline = await call(`/battles/${timed.id}`,host);
  assert.deepEqual(afterDeadline.winnerIds,[host.user.id]);
  assert.equal(afterDeadline.players[0].score,100);
  t.diagnostic('The server rejects late submissions and counts on-time jobs that finish judging after the deadline.');

  {
    const friend = players[1];
    const draw = (problemCount, status=201) => call('/battles', host, 'POST', { patternId:'p-two-pointers', problemCount, durationMin:5, ranked:true }, status);
    await draw(4, 422);
    await call('/battles', host, 'POST', {patternId:'p-stacks', problemCount:3, durationMin:5}, 422);
    for (const count of [1,2]) {
      const lobby = await draw(count);
      assert.equal(lobby.problems.length, count);
      const path = '/battles/' + lobby.id;
      await call('/battles/join', friend, 'POST', { code:lobby.code });
      await call(path+'/close', friend, 'POST', {}, 403);
      await call(path+'/ready', host, 'PUT', { ready:true });
      await call(path+'/leave', friend, 'POST', {}, 204);
      assert.equal((await call(path, host)).players[0].ready, false);
      await call('/battles/join', friend, 'POST', { code:lobby.code });
      await call(path+'/close', host, 'POST', {}, 204);
      await call('/battles/join', friend, 'POST', { code:lobby.code }, 404);
    }
    const match = await draw(3);
    const path = '/battles/' + match.id;
    const otherView = await call('/battles/join', friend, 'POST', {code:match.code});
    assert.deepEqual(match.problems, otherView.problems);
    const ids = match.problems.map(p => p.id);
    assert.equal(new Set(ids).size, 3);
    for (const player of [host,friend]) await call(path+'/ready',player,'PUT',{ready:true});
    await call(path+'/start',host,'POST',{});
    await call(path+'/close',host,'POST',{},409);
    await call(path+'/leave',friend,'POST',{},409);
    await waitFor(async () => (await call(path,host)).state === 'LIVE', 'three-question start');
    await call(path+'/problem?problemId=signal-towers',host,'GET',undefined,422);
    await call(path+'/hints',host,'POST',{problemId:ids[1],revealed:1});
    assert.equal((await call(path+'/problem?problemId='+ids[1],host)).hints.length,1);
    assert.equal((await call(path+'/problem?problemId='+ids[0],host)).hints.length,0);
    assert.equal((await call(path+'/problem?problemId='+ids[1],friend)).hints.length,0);
    const solutions = {
      'relay-pair-budget': python,
      'demo-125': "s=''.join(c.lower() for c in input() if c.isalnum())\nprint(str(s==s[::-1]).lower())",
      'mirror-gates': "s=input()\ni,j=0,len(s)-1\nwhile i<j and s[i]==s[j]: i+=1; j-=1\na,b=s[i:j],s[i+1:j+1]\nprint('YES' if a==a[::-1] or b==b[::-1] else 'NO')",
      'dock-shuttles': "n,k=map(int,input().split())\na=list(map(int,input().split()))\ni,j=0,n-1\nwhile i<=j:\n if a[i]+a[j]<=k: i+=1\n j-=1\nprint(n-1-j)",
    };
    for (const [i,q] of ids.entries()) {
      await Promise.all([host,friend].map(async player => {
        const job = await call('/submissions',player,'POST',{problemId:q,sourceCode:solutions[q],language:'PYTHON',battleId:match.id,mode:'SUBMIT'},202);
        assert.equal((await done(job,player)).verdict,'ACCEPTED',q);
      }));
      const view = await call(path,host);
      assert.equal(view.state,i===2 ? 'FINISHED' : 'LIVE');
      assert.ok(view.players.every(p => p.solvedCount === i+1));
      assert.equal(view.problems.filter(p => p.solved).length,i+1);
      assert.equal(view.players.find(p => p.isYou).score,100*(i+1)-(i ? 10 : 0));
      if (i===2) {
        assert.deepEqual(view.winnerIds,[friend.user.id]);
        assert.equal(view.rated,true);
        assert.ok(view.players.find(p => p.id === friend.user.id).ratingChange > 0);
      }
    }
    t.diagnostic('Lobby exit, fixed draws, independent hints, scoring and three-question finish passed.');

  }
  const queued = [];
  for (let i=0;i<8;i++) queued.push({owner:players[Math.floor(i/3)],job:await submit(players[Math.floor(i/3)],'while True: pass','PYTHON',undefined,'SAMPLES')});
  await submit(players[0],'print(6)','PYTHON',undefined,'SAMPLES',429);
  await submit(players[3],'print(6)','PYTHON',undefined,'SAMPLES',429);
  const drained = await Promise.all(queued.map(({owner,job})=>done(job,owner)));
  assert.equal(drained.every((r)=>r.verdict==='TIME_LIMIT_EXCEEDED'),true);
  t.diagnostic('Per-player and global queue limits hold while eight jobs drain.');

  const interrupted = await submit(host,'while True: pass','PYTHON',undefined,'SAMPLES');
  const owner = await waitFor(async () => {
    const {rows:[row]}=await query("SELECT worker_id FROM submissions WHERE id=$1 AND verdict='RUNNING'",[interrupted.id]);
    if (!row) return null;
    const running=await command(['ps','-q','--filter',`label=pattern-battle-worker=${row.worker_id}`]);
    return running.stdout.length ? row.worker_id : null;
  },'running container');
  deadWorkers.push(owner);
  const stopped = once(worker,'exit'); worker.kill('SIGKILL'); await stopped;
  await query("UPDATE judge_workers SET heartbeat_at=clock_timestamp()-interval '1 minute' WHERE id=$1",[owner]);
  worker=startWorker();
  assert.equal((await done(interrupted,host)).verdict,'JUDGE_ERROR');
  await waitFor(async () => !(await command(['ps','-aq','--filter',`label=pattern-battle-worker=${owner}`])).stdout.length,'orphan cleanup');
  await waitFor(async () => (await call('/health')).judge==='ready','replacement worker');
  assert.equal((await done(await submit(host,'print(6)','PYTHON',undefined,'SAMPLES'),host)).verdict,'ACCEPTED');
  t.diagnostic('A killed worker is recovered, orphan containers are removed, and new submissions still run.');
});
