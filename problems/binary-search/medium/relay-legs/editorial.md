# Relay Legs

Call a limit X feasible if the legs can be split into at most k blocks, none longer than X. Feasibility is monotone: any limit above a feasible one is feasible too. A plan with fewer than k blocks can be turned into one with exactly k by splitting blocks, since k <= n and every leg is at least 1 km.

For a fixed X, the greedy pass that fills each runner as far as possible uses the minimum number of blocks. Binary search X over [max L, sum L]. That takes about log2(10^9) = 30 passes of O(n) each, so O(n log(sum L)) time and O(1) extra memory.

The hidden tests include a single runner (the answer is the whole relay), k = n (the answer is the longest leg), and large uneven relays with small and large k. Trying every limit upwards from the longest leg is correct, but it times out when the answer is far above the longest leg.
