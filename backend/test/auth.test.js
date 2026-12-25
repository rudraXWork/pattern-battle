import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, checkPassword, hashToken, identity, canJudge } from '../src/auth.js';

test('password hashes are salted and reject a different password', async () => {
  const a = await hashPassword('test-password');
  const b = await hashPassword('test-password');
  assert.notEqual(a,b);
  assert.equal(await checkPassword('test-password',a),true);
  assert.equal(await checkPassword('wrong-password',a),false);
  assert.equal(hashToken('session-token').length,64);
});

test('private demo requires both an invitation and a verified account', () => {
  const env = { NODE_ENV: 'production' };
  const user = { judge_invited: true, email: 'player@example.test', verified_at: new Date(), guest: false };
  assert.equal(canJudge(user, env), true);
  assert.equal(canJudge({ ...user, judge_invited: false }, env), false);
  assert.equal(canJudge({ ...user, guest: true }, env), false);
  assert.equal(canJudge({ ...user, verified_at: null }, env), false);
  assert.equal(canJudge({ ...user, email: null }, env), false);
  assert.equal(identity(user).canJudge, canJudge(user));
});
