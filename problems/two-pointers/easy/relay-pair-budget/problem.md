# Relay Pair Budget

Engineek is pairing relay stations for a field exercise. Each station has a setup cost. A pair is usable when the sum of its two setup costs is at most the exercise budget. Stations are distinct even when their costs are equal.

Count usable pairs of distinct stations. Count each unordered pair once. The costs are already sorted in nondecreasing order.

### Input

The first line contains n and budget. The second line contains n sorted integer costs.

### Output

Print the number of usable pairs as one integer.

### Constraints

- 2 <= n <= 100000
- 0 <= cost[i] <= 1000000
- 0 <= budget <= 2000000
- Costs are sorted in nondecreasing order.
- The answer may exceed a 32-bit integer.

### Submission

Read stdin and write the answer to stdout. Java 21 (public class Main), Python 3, and C++17 are available.

### Samples

Input:
```text
5 7
1 2 3 5 6
```
Output:
```text
6
```
The six usable pairs have costs (1,2), (1,3), (1,5), (1,6), (2,3), and (2,5).

Input:
```text
4 4
2 2 2 2
```
Output:
```text
6
```
Every pair fits. Four distinct stations produce six unordered pairs.
