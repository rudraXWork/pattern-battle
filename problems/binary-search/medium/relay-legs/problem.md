# Relay Legs

A charity relay is split into n legs that are run in order, and leg i is L[i] kilometres long. Exactly k runners take part. The legs are divided into k consecutive blocks, each with at least one leg. Runner 1 runs the first block, runner 2 the next one, and so on.

The organizers want the toughest assignment to be as easy as possible. Find the smallest possible value of the longest distance covered by any single runner.

### Input

The first line contains n and k. The second line contains n integers L[1], ..., L[n].

### Output

Print the smallest possible longest distance as one integer.

### Constraints

- 1 <= k <= n <= 100000
- 1 <= L[i] <= 10000

### Submission

Read stdin and write the answer to stdout. Java 21 (public class Main), Python 3, and C++17 are available.

### Samples

Input:
```text
6 3
4 8 2 6 3 5
```
Output:
```text
12
```
Runner 1 takes legs 1 to 2 (12 km), runner 2 legs 3 to 5 (11 km) and runner 3 leg 6 (5 km). With nobody allowed more than 11 km, four runners would be needed.

Input:
```text
3 3
5 1 9
```
Output:
```text
9
```
Each runner gets exactly one leg, so the longest run is the 9 km leg.
