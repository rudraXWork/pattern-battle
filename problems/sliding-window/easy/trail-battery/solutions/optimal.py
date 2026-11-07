import sys

data = sys.stdin.buffer.read().split()
n, energy = int(data[0]), int(data[1])
d = list(map(int, data[2:2 + n]))
used = left = best = 0
for right in range(n):
    used += d[right]
    while used > energy:
        used -= d[left]
        left += 1
    if right - left + 1 > best:
        best = right - left + 1
print(best)
