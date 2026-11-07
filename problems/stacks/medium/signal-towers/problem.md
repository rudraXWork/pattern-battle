# Signal Towers

n relay towers stand in a row from west to east, and tower i has height h[i]. When tower i sends a signal east, it is picked up by the nearest tower to its east that is strictly taller than tower i. If no tower to the east is taller, the signal is lost.

The hop length of a received signal is the receiver's position minus the sender's position.

Print how many signals are lost, and the sum of the hop lengths of all signals that are received.

### Input

The first line contains n. The second line contains n integers h[1], ..., h[n].

### Output

Print two integers separated by a space: the number of lost signals and the total hop length.

### Constraints

- 1 <= n <= 200000
- 1 <= h[i] <= 1000000000
- The total hop length may exceed a 32-bit integer.

### Submission

Read stdin and write the answer to stdout. Java 21 (public class Main), Python 3, and C++17 are available.

### Samples

Input:
```text
6
3 1 4 2 5 8
```
Output:
```text
1 7
```
The first five towers have hops of 2, 1, 2, 1 and 1. The tower of height 8 has nothing taller to its east, so one signal is lost and the hops add up to 7.

Input:
```text
4
6 6 6 6
```
Output:
```text
4 0
```
An equal height is not taller, so every signal is lost.
