import { mailbox } from '../mailbox.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createApp } from '../../src/app.js';
import { initialize, query, transaction, pool } from '../../src/db.js';
import { loadCatalog } from '../../../problems/catalog.js';

test('accounts, owned jobs, real judging, persistent progress and community writes', { timeout: 180000 }, async (t) => {
  await initialize();
  const mail = mailbox();
  const server = createApp({ ...mail, eventsEnabled: true }).listen(0,'127.0.0.1');
  await once(server,'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const worker = spawn(process.execPath,['judge/src/worker.js'],{ stdio: ['ignore','ignore','inherit'] });
  const users = [];
  t.after(async () => {
    worker.kill('SIGTERM');
    if (worker.exitCode === null) await once(worker,'exit');
    await new Promise((resolve) => server.close(resolve));
    await transaction(async (db) => {
      for (const sql of [
        'DELETE FROM votes WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM reports WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM answers WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM threads WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM registrations WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM events WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM notifications WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM bookmarks WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM hints WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM solved WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM submissions WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM sessions WHERE user_id=ANY($1::uuid[])',
        'DELETE FROM users WHERE id=ANY($1::uuid[])',
      ]) await db.query(sql,[users]);
    });
    await pool.end();
  });
  async function call(path, token, method='GET', payload, status=200) {
    const response=await fetch(base+path,{ method, headers: { 'Content-Type':'application/json', ...(token ? { Authorization:`Bearer ${token}` } : {}) }, ...(payload === undefined ? {} : {body:JSON.stringify(payload)}) });
    const data=response.status===204 ? null : await response.json();
    assert.equal(response.status,status,`${method} ${path}: ${JSON.stringify(data)}`);
    return data;
  }
  const email = `test-${randomUUID()}@example.test`;
  const credentials={ displayName:'Integration Tester', email, password:'test-only-password' };
  const a=await call('/auth/register', null, 'POST', await mail.registration(call, credentials), 201); users.push(a.user.id);
  const b=await call('/auth/register', null, 'POST', await mail.registration(call, {...credentials,email:`other-${email}`}), 201); users.push(b.user.id);
  const guest=await call('/auth/guest',null,'POST',{},201); users.push(guest.user.id);
  await call('/auth/register',null,'POST',credentials,422);
  await call('/auth/login',null,'POST',{email,password:'wrong-password'},401);
  await call('/auth/me',null,'GET',undefined,401);
  const token=a.token;
  delete process.env.PATTERN_CATALOG;
  const demo = await call('/problems',token);
  assert.equal(demo.length, 15);
  assert.ok(demo.every(p => p.id.startsWith('demo-') && p.source === 'OWN' && !('hidden' in p)));
  assert.ok((await call('/patterns',token)).every(p => p.total === 1));
  assert.equal((await call('/stats',token)).totalProblems,15);
  process.env.PATTERN_CATALOG = 'original';
  const roadmap=await call('/patterns',token);
  assert.equal(roadmap.length,15);
  for (const id of ['p-trees','p-graphs','p-dp']) assert.ok(roadmap.some((p)=>p.id===id && p.total===0));
  const available=await call('/problems',token);
  const catalog=await loadCatalog();
  assert.equal(available.length,catalog.packages.length+catalog.drafts.length);
  const draft=available.find((p)=>p.id==='q1');
  assert.equal(draft.source,'DRAFT');
  assert.equal(draft.samples.length,2);
  const problem=available.find((p)=>p.id==='relay-pair-budget');
  assert.equal(problem.id,'relay-pair-budget');
  assert.equal(problem.source,'OWN');
  assert.equal(problem.solvedByMe,false);
  assert.equal('hidden' in problem,false);
  const code=await readFile(new URL('../../../problems/two-pointers/easy/relay-pair-budget/solutions/optimal.java',import.meta.url),'utf8');
  for (let i=0;i<50;i++) {
    if ((await call('/health')).judge==='ready') break;
    await new Promise((r)=>setTimeout(r,200));
  }
  assert.equal((await call('/health')).judge,'ready');
  async function submit(code,mode='SUBMIT',owner=token,language='JAVA',problemId=problem.id) {
    let job=await call('/submissions',owner,'POST',{ problemId,sourceCode:code,language,mode },202);
    const deadline=Date.now()+60000;
    while (['PENDING','RUNNING'].includes(job.verdict)) {
      assert.ok(Date.now()<deadline,'submission timed out');
      await new Promise((r)=>setTimeout(r,750));
      job=await call(`/submissions/${job.id}`,owner);
    }
    return job;
  }
  await call('/submissions',token,'POST',{problemId:problem.id,sourceCode:'x',language:'JAVASCRIPT'},422);
  const reverse = await submit('print(input()[::-1])','SUBMIT',guest.token,'PYTHON','demo-344');
  assert.equal(reverse.verdict,'ACCEPTED');
  assert.equal(reverse.totalTests,8);
  const draftCode='import sys\na=list(map(int,sys.stdin.read().split()))\ns=0\nfor x in a[1:1+a[0]]:\n s+=x\n print(s,end=" ")';
  await call('/submissions',token,'POST',{problemId:draft.id,sourceCode:draftCode,language:'PYTHON',mode:'SUBMIT'},422);
  const draftRun=await submit(draftCode,'SAMPLES',token,'PYTHON',draft.id);
  assert.equal(draftRun.verdict,'ACCEPTED'); assert.equal(draftRun.language,'PYTHON');
  assert.equal((await call('/stats',token)).solved,0);
  assert.equal((await call('/stats',token)).totalProblems,catalog.packages.length);
  assert.equal((await call('/submissions',token)).length,0);
  const sample=await submit(code,'SAMPLES'); assert.equal(sample.verdict,'ACCEPTED');
  assert.equal(sample.language,'JAVA');
  const python=await submit('print(6)','SAMPLES',token,'PYTHON');
  assert.equal(python.verdict,'ACCEPTED'); assert.equal(python.language,'PYTHON');
  const cpp=await submit('#include <iostream>\nint main(){std::cout << 6 << "\\n";}','SAMPLES',token,'CPP');
  assert.equal(cpp.verdict,'ACCEPTED'); assert.equal(cpp.language,'CPP');
  assert.equal((await call('/stats',token)).solved,0);
  assert.equal((await call('/submissions',token)).length,0);
  const accepted=await submit(code); assert.equal(accepted.verdict,'ACCEPTED');
  const hidden=JSON.parse(await readFile(new URL('../../../problems/two-pointers/easy/relay-pair-budget/tests/hidden.json',import.meta.url),'utf8'));
  assert.equal(accepted.testsPassed,problem.samples.length+hidden.length);
  assert.ok(accepted.memoryKb > 0);
  assert.ok(accepted.executionTimeMs > 0);
  assert.equal(accepted.memoryKb, Math.max(...accepted.results.map((r)=>r.memoryKb)));
  assert.equal(accepted.sourceCode,code);
  assert.equal(accepted.results.some((r)=>r.hidden),true);
  for (const r of accepted.results) { assert.equal('input' in r,false); assert.equal('expected' in r,false); }
  await call(`/submissions/${accepted.id}`,b.token,'GET',undefined,404);
  let stats=await call('/stats',token); assert.equal(stats.solved,1); assert.equal(stats.xp,40);
  assert.equal((await call('/patterns',token)).find((p)=>p.id==='p-two-pointers').status,'IN_PROGRESS');
  const wrong=await submit('public class Main { public static void main(String[] a) { System.out.println(123); } }');
  assert.equal(wrong.verdict,'WRONG_ANSWER');
  const memory=await submit('public class Main { public static void main(String[] a) { var list=new java.util.ArrayList<byte[]>(); while(true) list.add(new byte[1000000]); } }');
  assert.equal(memory.verdict,'MEMORY_LIMIT_EXCEEDED');
  assert.ok(memory.memoryKb > 0);
  const again=await submit(code); assert.equal(again.verdict,'ACCEPTED');
  stats=await call('/stats',token); assert.equal(stats.solved,1); assert.equal(stats.xp,40);
  const guestResult=await submit(code,'SUBMIT',guest.token); assert.equal(guestResult.verdict,'ACCEPTED');
  assert.equal((await call('/stats',guest.token)).solved,0);
  assert.equal((await call('/stats',b.token)).solved,0);
  await call(`/problems/${problem.id}/bookmark`,token,'PUT',{bookmarked:true});
  await call(`/problems/${problem.id}/hints`,token,'POST',{revealed:2});
  assert.equal((await call('/stats',token)).xp,30);
  await call('/account/preferences',token,'PATCH',{editorFontSize:16});
  await call('/account/profile',token,'PATCH',{displayName:'Updated Tester',bio:'Saved on the server.'});
  const login=await call('/auth/login',null,'POST',{email,password:credentials.password});
  const account=await call('/account',login.token);
  assert.equal(account.preferences.editorFontSize,16); assert.equal(account.profile.bio,'Saved on the server.');
  await call(`/users/${a.user.username}`);
  await call('/account/preferences',token,'PATCH',{publicProfile:false});
  await call(`/users/${a.user.username}`,null,'GET',undefined,404);
  assert.equal((await call(`/problems/${problem.id}`,login.token)).bookmarked,true);
  assert.equal((await call(`/problems/${problem.id}`,login.token)).hintsRevealed,2);
  const thread=await call('/threads',token,'POST',{title:'Why does this pair count need a long?',body:'The large duplicate-cost example exceeds an int. What is the safe type?',tags:['java']},201);
  await call('/threads',guest.token,'POST',{title:'Guest question attempt',body:'This should not create a public community question.',tags:[]},403);
  const answered=await call(`/threads/${thread.id}/answers`,b.token,'POST',{body:'Use a long because n times n minus one divided by two can exceed an int.'},201);
  const answer=answered.answers[0];
  assert.equal((await call('/account',token)).notifications.some((n)=>n.kind==='ANSWER'),true);
  await call(`/threads/${thread.id}/answers/${answer.id}/accept`,b.token,'POST',{},403);
  await call(`/threads/${thread.id}/answers/${answer.id}/accept`,token,'POST',{});
  await call(`/threads/${thread.id}/vote`,b.token,'PUT',{value:1},204);
  const saved=(await call('/threads',b.token)).find((r)=>r.id===thread.id);
  assert.equal(saved.votes,1); assert.equal(saved.myVote,1); assert.equal(saved.answers[0].accepted,true);
  await call(`/threads/${thread.id}/reports`,token,'POST',{reason:'Test report for the local review queue.'},201);
  const event=await call('/events',token,'POST',{title:'Local practice workshop',kind:'WORKSHOP',host:{name:'Test Club',type:'CLUB',initials:'TC'},startsAt:new Date(Date.now()+86400000).toISOString(),durationMin:60,seats:2,summary:'A local test event about counting sorted station pairs.',tags:['two-pointers']},201);
  await call(`/events/${event.id}/registration`,b.token,'PUT',{registered:true});
  assert.equal((await call('/account',b.token)).notifications.some((n)=>n.eventId===event.id),true);
  assert.equal((await call('/events',b.token)).find((e)=>e.id===event.id).seatsTaken,2);
  await call(`/events/${event.id}/registration`,b.token,'PUT',{registered:false});
  assert.equal((await call('/account',b.token)).notifications.some((n)=>n.eventId===event.id),false);
  await call('/notifications/read',token,'PATCH',{});
  assert.equal((await call('/account',token)).notifications.every((n)=>n.read),true);
  await call('/auth/logout',token,'POST',{},204);
  await call('/auth/me',token,'GET',undefined,401);
});
