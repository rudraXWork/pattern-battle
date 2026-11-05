import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const jobs = [
  ['API', ['--watch', 'backend/src/server.js']],
  ['Judge', ['judge/src/worker.js']],
  ['Frontend', ['frontend/node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--strictPort']],
];
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
jobs[2][1][0] = join(dirname(require.resolve('vite/package.json')), 'bin/vite.js');
const children = jobs.map(([name, args]) => {
  const child = spawn(process.execPath, args, {
    cwd: name === 'Frontend' ? new URL('../frontend/', import.meta.url) : process.cwd(),
    stdio: 'inherit',
    env: process.env,
  });
  child.on('exit', (code) => {
    if (code && !stopping) {
      console.error(`${name} stopped (${code}).`);
      stop(code);
    }
  });
  return child;
});
let stopping = false;
function stop(code = 0) {
  stopping = true;
  children.forEach((child) => child.kill('SIGTERM'));
  process.exitCode = code;
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
