# Review status

Drafted by Claude (an AI assistant) at Rosh's request on 2026-11-07, so events have more than one graded question. It has not been reviewed by the content team and is not battle-ready under the question lifecycle in plan.md.

- The statement, story, samples, hints, editorial and tests were written for Pattern Battle. The underlying technique (Sliding Window) is standard, so a reviewer should still check for accidental similarity to problems on other platforms before release.
- Samples and small hidden cases are checked against an independent brute-force oracle in `generator/generate.js` (generation fails on any mismatch). Large cases use the checked fast solution.
- The Java, Python and C++ reference solutions were run through the real local sandbox and passed every sample and hidden test.
- The O(n^2) baseline (`brute.java`, which stops early once a run is over budget) must time out on the large case where every segment fits.
- Pending: review by Saksham or Ronit and a developer, difficulty feedback from real solvers, limit recalibration on the cloud runner, and release approval.
