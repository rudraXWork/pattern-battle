# Trail Battery

A survey rover crosses a trail made of n segments, always in order from west to east. Crossing segment i drains d[i] units of battery. On a full charge the battery holds E units, and the rover may begin its run at any segment.

Find the largest number of consecutive segments the rover can cross on a single full charge, meaning their total drain is at most E. A segment with zero drain still counts. If no single segment fits, print 0.

### Input

The first line contains n and E. The second line contains n integers d[1], ..., d[n].

### Output

Print the largest number of consecutive segments as one integer.

### Constraints

- 1 <= n <= 100000
- 0 <= d[i] <= 1000000000
- 0 <= E <= 100000000000000
- Running totals can exceed a 32-bit integer.

### Submission

Read stdin and write the answer to stdout. Java 21 (public class Main), Python 3, and C++17 are available.

### Samples

Input:
```text
6 10
4 2 5 1 3 7
```
Output:
```text
3
```
Segments 2 to 4 drain 2 + 5 + 1 = 8 and segments 3 to 5 drain 5 + 1 + 3 = 9. Every run of four consecutive segments drains more than 10.

Input:
```text
3 0
0 1 0
```
Output:
```text
1
```
With no charge only a zero-drain segment can be crossed, and the two such segments are not next to each other.
