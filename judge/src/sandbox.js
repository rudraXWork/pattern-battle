import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const image = process.env.JUDGE_IMAGE ?? 'pattern-battle-runner:local';
const outputLimit = 65536;
const programs = {
  JAVA: { file: 'Main.java', compile: 'javac -J-XX:ActiveProcessorCount=1 -J-Xmx128m -encoding UTF-8 -d /workspace /workspace/Main.java', run: (memory) => ['java','-XX:ActiveProcessorCount=1',`-Xmx${Math.floor(memory / 2)}m`,'-Xss512k','-XX:MaxMetaspaceSize=32m','-cp','/workspace','Main'] },
  PYTHON: { file: 'main.py', compile: `python3 -c 'import ast; ast.parse(open("/workspace/main.py").read())'`, run: () => ['python3','-I','-B','/workspace/main.py'] },
  CPP: { file: 'main.cpp', compile: 'g++ -std=c++17 -O2 -pipe -o /workspace/main /workspace/main.cpp', run: () => ['/workspace/main'] },
};

export function normalize(text) {
  return text.trim().split(/\s+/).filter(Boolean).join(' ');
}

export function command(args, input = '', timeout = 15000, limit = outputLimit) {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', args, { stdio: ['pipe','pipe','pipe'] });
    const out = [], err = [];
    let size = 0, timedOut = false, overflow = false;
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, timeout);
    const collect = (chunks) => (chunk) => {
      size += chunk.length;
      if (size > limit) { overflow = true; child.kill('SIGKILL'); }
      else chunks.push(chunk);
    };
    child.stdout.on('data', collect(out));
    child.stderr.on('data', collect(err));
    child.stdin.on('error', () => {});
    child.on('error', (e) => { clearTimeout(timer); reject(e); });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout: Buffer.concat(out), stderr: Buffer.concat(err).toString(), timedOut, overflow });
    });
    child.stdin.end(input);
  });
}

function flags(name, memory, executable = false) {
  return ['--name', name, '--network', 'none', '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--user', '10001:10001', '--cpus', '1', '--memory', `${memory}m`, '--memory-swap', `${memory}m`, '--pids-limit', '64', '--ulimit', 'nofile=128:128', '--ulimit', 'fsize=1048576:1048576', '--tmpfs', `/workspace:rw,${executable ? 'exec' : 'noexec'},nosuid,size=64m,uid=10001,gid=10001,mode=0700`, '--tmpfs', '/tmp:rw,noexec,nosuid,size=16m,uid=10001,gid=10001,mode=0700'];
}

async function container(memory, executable = false, owner) {
  const name = `pattern-battle-sandbox-${randomUUID()}`;
  const labels = owner ? ['--label', `pattern-battle-worker=${owner}`] : [];
  // The lifetime also bounds orphaned containers if the worker process is killed.
  const res = await command(['run', '--rm', '-d', ...flags(name, memory, executable), ...labels, image, 'sleep', '120']);
  if (res.code !== 0 || res.timedOut || res.overflow) {
    await remove(name);
    throw new Error('Could not start a sandbox container.');
  }
  return name;
}

async function remove(name) {
  if (name) await command(['rm', '-f', name], '', 10000).catch(() => {});
}

export async function judge(source, tests, { timeLimitMs = 2000, memoryLimitMb = 128, language = 'JAVA', owner } = {}) {
  let compiler, runner, next;
  const results = [];
  const base = { testsPassed: 0, totalTests: tests.length, executionTimeMs: 0, memoryKb: null, results };
  const program = programs[language];
  if (!program) throw new Error(`Unsupported language: ${language}`);
  try {
    compiler = await container(language === 'CPP' ? 512 : 256, false, owner);
    const compile = await command(['exec','-i',compiler,'sh','-c',`cat > /workspace/${program.file} && ${program.compile}`], source, language === 'CPP' ? 30000 : 15000);
    if (compile.timedOut || compile.overflow || compile.code !== 0) return { ...base, verdict: 'COMPILATION_ERROR', compileError: compile.stderr.slice(0,8192) || 'Compilation exceeded its time or output limit.' };
    const archive = await command(['exec', compiler, 'tar', '-cf', '-', '-C', '/workspace', '.'], '', 10000, 8 * 1024 * 1024);
    if (archive.code !== 0 || archive.overflow || archive.timedOut) throw new Error('Could not collect compiled classes.');
    await remove(compiler); compiler = null;
    // Every test still gets a brand-new container. To save time, the next container is created and
    // loaded while the previous one is inspected and removed. Nothing else runs during the timed part.
    const prepare = async () => {
      const name = await container(memoryLimitMb, language === 'CPP', owner);
      const copy = await command(['exec','-i',name,'tar','--no-same-owner','-xf','-','-C','/workspace'], archive.stdout);
      if (copy.code !== 0 || copy.timedOut) { await remove(name); throw new Error(`Could not prepare the runtime: ${copy.stderr}`); }
      return name;
    };
    next = prepare();
    for (const [i, test] of tests.entries()) {
      runner = await next;
      next = null;
      const start = performance.now();
      const run = await command(['exec','-i',runner,...program.run(memoryLimitMb)], test.input, timeLimitMs);
      const ms = Math.round(performance.now() - start);
      const [inspect, usage] = await Promise.all([
        command(['inspect','--format','{{.State.OOMKilled}}',runner]),
        command(['exec',runner,'sh','-c','cat /sys/fs/cgroup/memory.peak; cat /sys/fs/cgroup/memory.events']),
      ]);
      const [peak, ...events] = usage.stdout.toString().trim().split('\n');
      const memoryKb = usage.code === 0 && /^\d+$/.test(peak) ? Math.ceil(Number(peak) / 1024) : null;
      const outOfMemory = inspect.stdout.toString().trim() === 'true' || events.some((line) => /^oom_kill [1-9]\d*$/.test(line)) || (run.code !== 0 && /java\.lang\.OutOfMemoryError|MemoryError|std::bad_alloc/.test(run.stderr));
      base.executionTimeMs = Math.max(base.executionTimeMs, ms);
      if (memoryKb !== null) base.memoryKb = Math.max(base.memoryKb ?? 0, memoryKb);
      const passed = run.code === 0 && !run.timedOut && !run.overflow && !outOfMemory && normalize(run.stdout.toString()) === normalize(test.expected);
      results.push({ index: i + 1, passed, timeMs: ms, memoryKb, hidden: test.hidden });
      const done = runner;
      runner = null;
      if (passed && i + 1 < tests.length) {
        next = prepare();
        next.catch(() => {}); // awaited on the next iteration; avoid an unhandled rejection meanwhile
        await remove(done);
      } else await remove(done);
      if (passed) { base.testsPassed++; continue; }
      if (outOfMemory) return { ...base, verdict: 'MEMORY_LIMIT_EXCEEDED', runtimeError: 'The sandbox memory limit was exceeded.' };
      if (run.timedOut) return { ...base, verdict: 'TIME_LIMIT_EXCEEDED' };
      if (run.overflow) return { ...base, verdict: 'RUNTIME_ERROR', runtimeError: 'Output exceeded 64 KiB.' };
      if (run.code !== 0) return { ...base, verdict: 'RUNTIME_ERROR', runtimeError: run.stderr.slice(0,8192) || 'The program exited unsuccessfully.' };
      return { ...base, verdict: 'WRONG_ANSWER' };
    }
    return { ...base, verdict: 'ACCEPTED' };
  } catch (err) {
    console.error('Judge infrastructure:', err.message);
    return { ...base, verdict: 'JUDGE_ERROR', runtimeError: 'The sandbox could not complete this submission. Try again after checking the local judge.' };
  } finally {
    await remove(runner);
    await remove(compiler);
    if (next) await remove(await next.catch(() => null));
  }
}
