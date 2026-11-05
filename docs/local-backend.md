# Local backend and judge

## Stack decision

The frontend is React/TypeScript + Vite, not Next.js. Keep that client and use JavaScript on Node.js for both Express and the trusted judge worker. PostgreSQL is accessed through `pg`. Java, Python, and C++ are supported as learner-submitted code; their tools live in a sandbox image.

## Submission path

```mermaid
flowchart LR
  UI[React + Monaco] -->|HTTP| API[Express API]
  API -->|Save PENDING submission| DB[(PostgreSQL)]
  Worker[Node judge worker] -->|Claim with SKIP LOCKED| DB
  Worker --> Compiler[Temporary preparation container]
  Compiler -->|Prepared code| Worker
  Worker --> Cases[Fresh runtime container for each test]
  Cases -->|stdout and exit status| Worker
  Worker -->|Verdict and progress transaction| DB
  UI -->|Poll own submission| API
```

The API never launches user code or has a Docker execution route. The separate worker uses the local Docker CLI. Only this trusted worker needs Docker-daemon access. The preparation and runtime containers receive no database credentials, Docker socket, project mounts, reference solutions, or expected outputs. Java and C++ compile before tests; Python is syntax-checked. Each runtime receives only prepared code and its current test's stdin.

## Limits and verdicts

- Non-root UID 10001, all capabilities dropped, no-new-privileges, Docker's default seccomp
- No network; read-only root filesystem
- Small writable tmpfs mounts for compilation and scratch data
- One CPU, 64 processes/threads, 128 open files, and a 1 MiB file-size limit
- Preparation: 256 MiB container memory for Java/Python, 512 MiB for C++; 128 MiB Java compiler heap; 15 seconds for Java/Python and 30 seconds for C++
- Runtime: each problem's container memory limit (at least 128 MiB) and its time limit per case. Java gets half the container limit as heap. The current question uses 128 MiB, a 64 MiB Java heap, and 2 seconds.
- stdout/stderr combined: 64 KiB per invocation; diagnostics returned to the owner are capped at 8 KiB
- Container removal after every test and after failures

Whitespace-separated output tokens must match in order. Whitespace differences are ignored; numeric formatting is not otherwise rewritten. Stop at the first failing test. Samples plus hidden tests determine full acceptance for reviewed questions. The 75 draft questions allow sample-only runs in the same sandbox; the API rejects full submissions for them until private tests are reviewed. Sample-only runs never award progress. Failed infrastructure returns `JUDGE_ERROR` rather than incorrectly blaming the learner's program.

`executionTimeMs` is the longest observed Docker-exec wall time, including language startup and CLI overhead; it excludes compilation, queue wait, and container setup. `memoryKb` is the maximum per-test container peak from the kernel's cgroup v2 `memory.peak` counter, converted to KiB. It includes the language runtime, helper processes, and container filesystem/cache overhead, not just the learner's arrays. Both values are saved with the verdict and displayed in the editor and history. Older submissions or hosts without this kernel counter show unavailable memory instead of a guessed value.

Kernel OOM kills, Java `OutOfMemoryError`, Python `MemoryError`, and C++ `std::bad_alloc` produce `MEMORY_LIMIT_EXCEEDED`. The Java heap is half the container limit to leave room for the VM and native allocations; exceeding that heap can fail before total container usage reaches its limit. Timeout produces `TIME_LIMIT_EXCEEDED`. These are enforced while code runs, not by comparing the final displayed measurements afterward.

Limits need performance tests, not only small examples. The current 100,000-value ascending-cost test times out for the nested-loop Java baseline and passes with two pointers. The all-equal case remains for the 64-bit answer check; the baseline finished within the limit on that case alone. Calibrate Python and C++ baselines separately before claiming equivalent difficulty, and recalibrate on the chosen cloud runner before release. See [adding-questions.md](adding-questions.md) for the content workflow.

## Queue and persistence

Jobs are saved before the HTTP 202 response. Workers claim rows in a transaction using `FOR UPDATE SKIP LOCKED`. Heartbeats allow the API to reject new jobs with a useful 503 when no worker is online. A user may have at most three active jobs. Abandoned RUNNING jobs become an explicit infrastructure error after two minutes and can be resubmitted.

Final results and solved progress are committed together. A unique `(user_id, problem_id)` key prevents duplicate solve credit. Stats and XP derive from saved solves and recorded hint usage. Guests have isolated sessions and submission history, but never enter `solved`. Another user cannot retrieve their source or verdict history. Samples and infrastructure failures do not enter practice accuracy.

Authentication uses salted scrypt password hashes and random opaque bearer tokens. Only token hashes are stored in PostgreSQL. Logout revokes the current token; sessions expire after seven days. The frontend validates its token at startup and clears expired sessions. Validation, request-size limits, and local rate limits protect the endpoints.

The initial SQL is idempotent and applied under a PostgreSQL advisory lock. Additional schema changes should be introduced as versioned migrations once the first schema is approved.

## Next phase

This is a loopback-only development system. Before exposing it to untrusted internet users, choose a cloud execution boundary, review daemon privileges and stronger sandbox isolation, add global queue backpressure/abuse controls and operational monitoring, and validate content with the Engineek team. Cloud hosting and multiplayer are intentionally separate decisions from getting local practice working.
