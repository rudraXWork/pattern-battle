# Adding questions to the roadmap

Start with a small reviewed batch, then expand through Trees, Graphs, and Dynamic Programming. Each question is its own package; no question content belongs in a React component or API route.

For each question, provide:

- Original statement, input/output format, and examples with explanations
- Roadmap category, difficulty, and any prerequisite categories
- Input constraints: maximum input sizes, value ranges, and ordering/structure rules
- Intended algorithm and its time/space complexity
- Reference solutions in Java, Python, and C++; a correct slow baseline where practical
- Hints and an editorial

We then generate reproducible hidden tests: boundaries, duplicates, empty/minimal structures when allowed, overflow cases, plausible wrong solutions, and maximum-size performance cases. Use brute force as an independent oracle on small cases. For large cases, use a checked optimized oracle or an independently derived answer. Graph questions also need disconnected/cyclic cases where permitted; tree questions need deep and wide shapes; DP questions need cases that defeat the tempting greedy or recursive baseline.

## Limits

Input constraints describe valid inputs. Time and memory limits describe what a submission is allowed to consume. Set all three together based on the intended algorithm, then benchmark on the actual judge hardware. A brute-force solution can pass samples; the full test set should reject it when the question is intended to require a faster approach. The judge does not infer Big-O from source code.

The current question allows `n <= 100000`, 2 seconds per test, and 128 MiB of container memory. A nested-loop solution examines roughly 5 billion pairs at the maximum size; two pointers makes at most about 100,000 pointer moves. Its large ascending-cost case separates these approaches in the real local judge. The brute-force baseline finished within the limit on the all-equal case alone, so that case is kept for overflow correctness rather than performance separation.

Java heap is capped at half the container limit, currently 64 MiB, leaving room for the VM. Peak memory includes the language runtime and the sandbox footprint. Time includes startup and Docker-exec overhead. Neither is just the algorithm's theoretical cost. Leave headroom for valid implementations in all three languages and normal timing variation; recalibrate after moving to a cloud runner.

## Files and registration

Copy the structure of `problems/two-pointers/easy/relay-pair-budget/`:

```text
public.json              Public statement, samples, hints, category, difficulty, limits, XP
metadata.yml             Content review metadata; keep limits consistent with public.json
problem.md               Readable statement
hints.md / editorial.md
solutions/brute.java / optimal.java / optimal.py / optimal.cpp
generator/generate.js
tests/hidden.json         Private inputs and expected outputs
review.md
```

In `public.json`, use a unique `id`/`slug`, a category's `patternId`/`patternName`, positive integer `timeLimitMs`, and integer `memoryLimitMb` of at least 128 for the current runner. These limits are enforced independently for each test in every language.

Add the package directory to `packages` in `problems/catalog.json`. The 15 roadmap categories from the frontend are already listed. For a category beyond those, add its `id`, `slug`, `name`, `blurb`, prerequisite category IDs in `requires`, and roadmap coordinates `x`/`y` to `patterns`. Restart `npm run dev` to reload the catalog and import the question into PostgreSQL. The worker selects the registered question's private tests; samples remain public.

The frontend branch also supplied 75 placeholder question drafts in `frontend/src/data/bank.ts`. A copy in `problems/drafts.json` is available for sample-only editor practice. It cannot be fully submitted or award progress. Review originality/licensing and build reference solutions in all three languages plus hidden tests before promoting any draft into a graded package. Keep the Exercism license with adapted statements. Its suggested LeetCode list is link-only practice, never served as Pattern Battle question text or graded by our judge.

`npm run test:questions` (or `npm run test:questions -- <question-id>`) runs every registered question's `optimal.java`, `optimal.py` and `optimal.cpp` through the real sandbox and expects Accepted, and expects `brute.java` to exceed the time limit.

Before release, verify:

1. Sample explanations and hidden outputs are correct.
2. The intended solution passes all tests with room below the limits.
3. The chosen slow baseline exceeds the time limit on a valid large case, if that separation is part of the question.
4. Wrong/overflow solutions fail; memory exhaustion returns Memory Limit Exceeded.
5. The question appears under the intended roadmap category, without exposing hidden tests.
6. A content contributor and developer review the question and difficulty.

All implementation and question integration in this task stays on `backend-dev`. Adding entries does not remove existing questions or their saved progress. A public release and branch merge remain separate team decisions.
