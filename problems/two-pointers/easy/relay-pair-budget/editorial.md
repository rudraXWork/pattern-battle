# Relay Pair Budget

Maintain the first and last remaining station. If their costs fit, the first station can pair with every station between the two pointers: add `right - left`, then advance `left`. Otherwise the last station cannot pair with the first or any more expensive remaining station, so decrement `right`.

Each station is discarded once. Time is O(n) after input; the array uses O(n) memory. Use a 64-bit counter: 100000 equal stations can produce 4999950000 pairs.

The generator's independently implemented O(n²) oracle verifies small cases. The final large duplicate case rejects quadratic implementations and 32-bit counters. Equality, repeated costs, zero costs, no valid pairs, and distinct station indices are covered.
