import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../../src/app.js';
import { initialize, query, pool } from '../../src/db.js';
import { sessionFor } from '../../src/auth.js';

test('coming soon and verified deletion with optional email-only retention', async t => {
  await initialize();
  const inbox = new Map();
  const server = createApp({ deliver: async (email, purpose, code) => {
    assert.equal(purpose, 'delete');
    inbox.set(email, code);
  }}).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const users = [];
  t.after(async () => {
    server.close();
    await query('DELETE FROM marketing_emails WHERE email=ANY($1)', [users.map(u => u.email)]);
    await pool.end();
  });
  async function call(token, path, method, body, expected) {
    const r = await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path, {
      method, headers: { 'Content-Type':'application/json', ...(token && {Authorization:'Bearer '+token}) }, body:JSON.stringify(body)
    });
    assert.equal(r.status, expected, path+' '+await r.text());
  }
  for (let i=0;i<2;i++) {
    const id = randomUUID();
    const {rows:[u]} = await query("INSERT INTO users(id,email,username,display_name,verified_at,judge_invited) VALUES($1,$2,$3,'Player',now(),true) RETURNING *",[id,id+'@example.test',id]);
    users.push({...u,token:(await sessionFor(u)).token});
  }
  const [a,b] = users;
  const thread = randomUUID(), room = randomUUID();
  await query("INSERT INTO threads(id,user_id,title,body,tags) VALUES($1,$2,'Private','Content','[]')",[thread,a.id]);
  await query("INSERT INTO answers(id,thread_id,user_id,body) VALUES(gen_random_uuid(),$1,$2,'Other reply')",[thread,b.id]);
  await query("INSERT INTO battles(id,code,host_id,problem_id,duration_min) VALUES($1,$2,$3,'relay-pair-budget',5)",[room,room.slice(0,10),a.id]);
  await query("INSERT INTO battle_players(battle_id,user_id) VALUES($1,$2),($1,$3)",[room,a.id,b.id]);
  await query("INSERT INTO social_accounts(provider,subject,user_id) VALUES('google',$1,$2)",[a.id,a.id]);
  await query("INSERT INTO sign_in_flows(digest,data) VALUES($1,$2)",[a.id,{address:a.email}]);
  await query("INSERT INTO submissions(id,user_id,problem_id,source_code,mode,verdict) VALUES(gen_random_uuid(),$1,'relay-pair-budget','private code','SUBMIT','PENDING')",[a.id]);
  await call(a.token,'events','POST',{},403);
  await call(a.token,'events/'+room+'/registration','PUT',{},403);
  await call(null,'account','DELETE',{},403);
  for (const u of users) {
    await call(u.token,'account/deletion-code','POST',{},204);
    const code = inbox.get(u.email);
    await call(u.token,'account','DELETE',{code,email:b.email},422);
    await call(u.token,'account','DELETE',{code:code==='000000'?'111111':'000000'},422);
    await call(u.token,'auth/me','GET',undefined,200);
    await call(u.token,'account','DELETE',u===a?{code,marketing:true}:{code},204);
    await call(u.token,'auth/me','GET',undefined,401);
    for (const table of ['submissions','battle_players','sessions','social_accounts']) {
      assert.equal((await query('SELECT 1 FROM '+table+' WHERE user_id=$1',[u.id])).rowCount,0);
    }
    assert.equal((await query('SELECT 1 FROM users WHERE id=$1',[u.id])).rowCount,0);
    assert.equal((await query('SELECT 1 FROM email_codes WHERE email=$1',[u.email])).rowCount,0);
    assert.equal((await query('SELECT 1 FROM sign_in_flows WHERE digest=$1',[u.id])).rowCount,0);
    assert.deepEqual((await query('SELECT * FROM marketing_emails WHERE email=$1',[u.email])).rows,u===a?[{email:a.email}]:[]);
    if (u===a) {
      assert.equal((await query('SELECT host_id FROM battles WHERE id=$1',[room])).rows[0].host_id,b.id);
      assert.deepEqual((await query('SELECT t.user_id,t.body,a.body AS reply FROM threads t JOIN answers a ON a.thread_id=t.id WHERE t.id=$1',[thread])).rows,[{user_id:null,body:'',reply:'Other reply'}]);
    }
  }
  await query('DELETE FROM threads WHERE id=$1',[thread]);
});
