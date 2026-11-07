# Steady Pace

Rewrite the condition as t[i] - i = t[j] - j. Every checkpoint has a single key, `t - i`, and two checkpoints are steady exactly when their keys match. The answer is the number of pairs with equal keys.

Scan once, keeping a hash map from key to the number of earlier checkpoints with that key. For checkpoint j, add the stored count for its key to the answer, then increment it. That is O(n) expected time and O(n) memory. Sorting the keys and counting groups of size c as c(c - 1)/2 is an O(n log n) alternative.

The answer can reach 100000 * 99999 / 2 = 4999950000, so the total must be 64-bit. Keys can be negative when readings are small. The hidden tests include the all-steady case, a case with no steady pairs and large values, and a mixed large case.
