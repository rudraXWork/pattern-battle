import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, checkPassword, hashToken } from '../src/auth.js';

test('password hashes are salted and reject a different password', async () => {
  const a = await hashPassword('test-password');
  const b = await hashPassword('test-password');
  assert.notEqual(a,b);
  assert.equal(await checkPassword('test-password',a),true);
  assert.equal(await checkPassword('wrong-password',a),false);
  assert.equal(hashToken('session-token').length,64);
});
