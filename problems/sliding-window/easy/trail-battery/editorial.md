# Trail Battery

Drains are never negative, so adding a segment never makes a window cheaper and removing one never makes it more expensive. That makes a two-pointer window exact: for each right end, the smallest left end that keeps the total within E is never to the left of the previous one.

Extend `right` by one segment, subtract segments at `left` while the total exceeds E, then record `right - left + 1`. Each index moves forward at most n times, so the scan is O(n) time and O(1) extra memory beyond the input.

The running total can reach 10^14, so use a 64-bit integer. The hidden tests include a case of 100000 segments of 10^9 each, where a 32-bit total overflows, and a large all-fitting case where a quadratic scan never stops early.
