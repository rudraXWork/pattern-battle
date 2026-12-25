import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../../src/app.js';
import { initialize, query, pool } from '../../src/db.js';

test('email verification, password reset and provider linking', async t => {
  const email = randomUUID()+'@example.test';
  const account = { email, displayName: 'Demo Player', password: 'local-test-password' };
  const inbox = {};
  const subject = randomUUID();
  Object.assign(process.env, { APP_ORIGIN:'http://127.0.0.1:5173', GOOGLE_CLIENT_ID:'test', GOOGLE_CLIENT_SECRET:'test',
    GITHUB_CLIENT_ID:'test', GITHUB_CLIENT_SECRET:'test' });
  await initialize();
  const server = createApp({
    deliver: async (to, purpose, otp) => { assert.equal(to,email); inbox[purpose] = otp; },
    profile: async () => ({ address:email, subject, name:'Test' }),
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  const base = 'http://127.0.0.1:'+server.address().port+'/api/auth/';
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await query('DELETE FROM users WHERE email=$1',[email]);
    await query('DELETE FROM email_codes WHERE email=$1',[email]);
    await pool.end();
  });
  async function post(path, body, status, cookie='') {
    const r = await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',cookie},body:JSON.stringify(body)});
    assert.equal(r.status,status,path);
    if (status !== 204) return r.json();
  }
  const send = (purpose, status=204) => post('code',{email,purpose},status);
  await post('register',account,422);
  await send('signup');
  await send('signup',429);
  assert.equal((await query('SELECT id FROM users WHERE email=$1',[email])).rowCount,0);
  const signed = { ...account, code:inbox.signup };
  const result = await post('register',signed,201);
  await post('register',signed,422);
  await send('signup');
  const duplicate = { ...account, code:inbox.signup };
  await post('register',duplicate,409);
  await post('register',duplicate,422);
  await send('reset');
  const change = {email,password:'new-local-password'};
  const wrong = inbox.reset === '000000' ? '111111' : '000000';
  for (let i=0;i<5;i++) await post('reset',{...change,code:wrong},422);
  await post('reset',{...change,code:inbox.reset},422);
  await query("UPDATE email_codes SET expires_at=now()-interval '1 minute',attempts=0 WHERE email=$1",[email]);
  await post('reset',{...change,code:inbox.reset},422);
  await send('reset');
  await post('reset',{...change,code:inbox.reset},204);
  await post('reset',{...change,code:inbox.reset},422);
  assert.equal((await fetch(base+'me',{headers:{Authorization:'Bearer '+result.token}})).status,401);
  await post('login',account,401);
  await post('login',change,200);

  async function flow(provider, expected) {
    const start = await fetch(base+provider+'/start',{redirect:'manual'});
    const url = new URL(start.headers.get('location'));
    assert.equal(url.searchParams.get('code_challenge_method'),'S256');
    const state = expected === 'error' ? 'bad-state' : url.searchParams.get('state');
    const r = await fetch(base+provider+'/callback?code=demo&state='+state,{
      redirect:'manual',headers:{cookie:start.headers.get('set-cookie').split(';')[0]},
    });
    assert.equal(r.headers.get('location'),'/login?social='+expected);
    return r.headers.get('set-cookie')?.split(';')[0];
  }
  await flow('google','error');
  for (const provider of ['google','github']) {
    const cookie = await flow(provider,'verify');
    await post('social',{},422,cookie);
    assert.equal((await post('social',{code:inbox.social},200,cookie)).user.id,result.user.id);
    await post('social',{},400,cookie);
    assert.equal((await post('social',{},200,await flow(provider,'ready'))).user.id,result.user.id);
  }
});
