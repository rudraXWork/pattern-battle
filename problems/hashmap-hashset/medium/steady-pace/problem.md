# Steady Pace

A coach writes down the stopwatch reading t[i], in seconds, as a runner passes checkpoint i, for checkpoints 1 to n in order. The stopwatch is unreliable, so readings can repeat or even go backwards.

A pair of checkpoints i < j is steady when the reading advanced by exactly one second per checkpoint between them:

t[j] - t[i] = j - i

Count the steady pairs.

### Input

The first line contains n. The second line contains n integers t[1], ..., t[n].

### Output

Print the number of steady pairs as one integer.

### Constraints

- 1 <= n <= 100000
- 0 <= t[i] <= 1000000000
- The answer may exceed a 32-bit integer.

### Submission

Read stdin and write the answer to stdout. Java 21 (public class Main), Python 3, and C++17 are available.

### Samples

Input:
```text
5
3 4 9 6 7
```
Output:
```text
6
```
Checkpoints 1, 2, 4 and 5 are steady with each other, for example t[4] - t[1] = 6 - 3 = 3 = 4 - 1. Checkpoint 3 is steady with none of them. Four checkpoints form six pairs.

Input:
```text
4
10 10 10 10
```
Output:
```text
0
```
The reading never moved, so no pair advanced by one second per checkpoint.
