import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { judge, normalize, command } from '../src/sandbox.js';

const source = (body) => `public class Main { public static void main(String[] args) throws Exception { ${body} } }`;
const tests = [{ input: '', expected: 'ok\n', hidden: true }];
test('whitespace comparison preserves tokens and order', () => {
  assert.equal(normalize('  1\r\n 2\t'), '1 2');
  assert.notEqual(normalize('1 2'),normalize('2 1'));
});
test('the real sandbox reports execution verdicts and always cleans up', async (t) => {
  const before = await command(['ps','-a','--filter','name=pattern-battle-sandbox-','--format','{{.ID}}']);
  const cases = [
    ['accepted',source('System.out.println("ok");'),'ACCEPTED'],
    ['wrong output',source('System.out.println("wrong");'),'WRONG_ANSWER'],
    ['invalid Java','public class Main { bad syntax }','COMPILATION_ERROR'],
    ['crash',source('throw new RuntimeException("test crash");'),'RUNTIME_ERROR'],
    ['infinite loop',source('while(true) {}'),'TIME_LIMIT_EXCEEDED'],
    ['output flood',source('while(true) System.out.println("x".repeat(10000));'),'RUNTIME_ERROR'],
    ['memory exhaustion',source('var list = new java.util.ArrayList<byte[]>(); while(true) list.add(new byte[1000000]);'),'MEMORY_LIMIT_EXCEEDED'],
  ];
  for (const [name,code,verdict] of cases) {
    await t.test(name,async () => {
      const result = await judge(code,tests);
      assert.equal(result.verdict,verdict);
      if (verdict !== 'COMPILATION_ERROR') {
        assert.ok(result.memoryKb > 0, 'reports measured peak memory');
        assert.ok(result.executionTimeMs > 0, 'reports measured elapsed time');
        assert.equal(result.memoryKb, Math.max(...result.results.map((r) => r.memoryKb)));
      }
    });
  }
  const after = await command(['ps','-a','--filter','name=pattern-battle-sandbox-','--format','{{.ID}}']);
  assert.equal(after.stdout.toString(),before.stdout.toString());
});
test('submitted Java cannot read the app, access its database network, or inherit secrets', async () => {
  const code = source(`
    if (!System.getProperty("user.name").equals("sandbox")) throw new Exception("wrong user");
    if (System.getenv("DATABASE_URL") != null) throw new Exception("secret exposed");
    if (java.nio.file.Files.exists(java.nio.file.Path.of("/var/run/docker.sock"))) throw new Exception("socket exposed");
    if (java.nio.file.Files.exists(java.nio.file.Path.of("/app/backend"))) throw new Exception("app exposed");
    try { java.nio.file.Files.writeString(java.nio.file.Path.of("/etc/escape-test"),"x"); throw new Exception("filesystem writable"); } catch (java.nio.file.FileSystemException expected) {}
    try { new java.net.Socket().connect(new java.net.InetSocketAddress("host.docker.internal",5433),300); throw new Exception("network exposed"); } catch (java.io.IOException expected) {}
    System.out.println("ok");
  `);
  assert.equal((await judge(code,tests)).verdict,'ACCEPTED');
});
test('each test gets a fresh writable filesystem', async () => {
  const code=source('java.nio.file.Path p=java.nio.file.Path.of("/workspace/seen"); if(java.nio.file.Files.exists(p)) throw new Exception("state leaked"); java.nio.file.Files.writeString(p,"x"); System.out.println("ok");');
  assert.equal((await judge(code,[...tests,...tests])).verdict,'ACCEPTED');
});

test('Python and C++ use the same isolated verdict path', async (t) => {
  const cases = [
    ['PYTHON', 'print("ok")', 'print("wrong")', 'def broken(:\n pass', 'while True: pass'],
    ['CPP', '#include <iostream>\nint main(){std::cout << "ok\\n";}', '#include <iostream>\nint main(){std::cout << "wrong\\n";}', 'int main( {', 'int main(){while(true) {}}'],
  ];
  for (const [language, good, wrong, invalid, slow] of cases) {
    await t.test(language, async () => {
      for (const [source, verdict] of [[good,'ACCEPTED'],[wrong,'WRONG_ANSWER'],[invalid,'COMPILATION_ERROR']]) {
        const result = await judge(source, tests, { language });
        assert.equal(result.verdict, verdict, `${language}: ${result.compileError ?? result.runtimeError ?? ''}`);
        if (verdict === 'ACCEPTED') {
          assert.ok(result.executionTimeMs > 0);
          assert.ok(result.memoryKb > 0);
        }
      }
      assert.equal((await judge(slow, tests, { language, timeLimitMs: 700 })).verdict, 'TIME_LIMIT_EXCEEDED');
    });
  }
});

test('Python and C++ cannot reach the host, secrets, or read-only root', async () => {
  const python = `import os, socket
assert os.getenv('DATABASE_URL') is None
assert not os.path.exists('/var/run/docker.sock')
try:
    open('/etc/escape-test', 'w')
    raise Exception('root writable')
except OSError:
    pass
try:
    socket.create_connection(('host.docker.internal', 5433), 0.3)
    raise Exception('network exposed')
except OSError:
    pass
print('ok')`;
  const cpp = `#include <cstdlib>
#include <fstream>
#include <iostream>
#include <netdb.h>
#include <sys/socket.h>
int main(){
  if(std::getenv("DATABASE_URL")) return 1;
  std::ifstream socket("/var/run/docker.sock"); if(socket.good()) return 2;
  std::ofstream root("/etc/escape-test"); if(root.good()) return 3;
  addrinfo* addr=nullptr;
  if(getaddrinfo("host.docker.internal","5433",nullptr,&addr)==0){
    int fd=::socket(addr->ai_family,addr->ai_socktype,addr->ai_protocol);
    if(fd>=0 && ::connect(fd,addr->ai_addr,addr->ai_addrlen)==0) return 4;
    freeaddrinfo(addr);
  }
  std::cout << "ok\\n";
}`;
  assert.equal((await judge(python, tests, { language: 'PYTHON' })).verdict, 'ACCEPTED');
  assert.equal((await judge(cpp, tests, { language: 'CPP' })).verdict, 'ACCEPTED');
});

test('Python and C++ memory exhaustion is reported as a limit', async () => {
  const python = 'blocks=[]\nwhile True:\n blocks.append(bytearray(1024*1024))';
  const cpp = '#include <vector>\nint main(){std::vector<char*> blocks; while(true){char* p=new char[1024*1024]; for(int i=0;i<1024*1024;i+=4096) p[i]=1; blocks.push_back(p);}}';
  for (const [language, code] of [['PYTHON',python],['CPP',cpp]]) {
    const result = await judge(code, tests, { language, timeLimitMs: 4000 });
    assert.equal(result.verdict, 'MEMORY_LIMIT_EXCEEDED', `${language}: ${result.runtimeError ?? ''}`);
    assert.ok(result.memoryKb > 0);
  }
});

test('brute force passes samples but exceeds the real question limit; two pointers passes', async () => {
  const dir = new URL('../../problems/two-pointers/easy/relay-pair-budget/', import.meta.url);
  const problem = JSON.parse(await readFile(new URL('public.json',dir),'utf8'));
  const brute = await readFile(new URL('solutions/brute.java',dir),'utf8');
  const optimal = await readFile(new URL('solutions/optimal.java',dir),'utf8');
  const hidden = JSON.parse(await readFile(new URL('tests/hidden.json',dir),'utf8'));
  assert.equal((await judge(brute,problem.samples,problem)).verdict,'ACCEPTED');
  const large = [{ ...hidden.at(-1), hidden: true }];
  const slow = await judge(brute,large,problem);
  assert.equal(slow.verdict,'TIME_LIMIT_EXCEEDED');
  assert.ok(slow.executionTimeMs >= problem.timeLimitMs);
  assert.ok(slow.memoryKb > 0);
  const fast = await judge(optimal,large,problem);
  assert.equal(fast.verdict,'ACCEPTED');
  assert.ok(fast.executionTimeMs < problem.timeLimitMs);
  assert.ok(fast.memoryKb > 0);
  for (const [language, file] of [['PYTHON','optimal.py'],['CPP','optimal.cpp']]) {
    const code = await readFile(new URL(`solutions/${file}`,dir),'utf8');
    const result = await judge(code,[...problem.samples,...hidden].map((t) => ({ ...t, hidden: true })),{ ...problem,language });
    assert.equal(result.verdict,'ACCEPTED',`${language}: ${result.runtimeError ?? result.compileError ?? ''}`);
    assert.ok(result.executionTimeMs < problem.timeLimitMs);
  }
});
