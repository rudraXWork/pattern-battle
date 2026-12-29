import test from 'node:test';
import assert from 'node:assert/strict';
import { isPhone, requireComputer } from '../src/device.js';

const from = (headers) => ({ get: (name) => headers[name] });
const ua = (agent) => from({ 'User-Agent': agent });
const iphone = ua('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1');
const android = ua('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36');
const mac = ua('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36');

test('phones are recognised; computers, tablets and scripts are not', () => {
  assert.ok(isPhone(iphone) && isPhone(android) && isPhone(from({ 'Sec-CH-UA-Mobile': '?1' })));
  const tablet = ua('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36');
  const ipad = ua('Mozilla/5.0 (iPad; CPU OS 12_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1');
  assert.ok(![mac, tablet, ipad, from({})].some(isPhone));
});

test('only ranked play needs a computer', () => {
  assert.throws(() => requireComputer(android, true), { status: 403 });
  requireComputer(android, false);
  requireComputer(mac, true);
});
