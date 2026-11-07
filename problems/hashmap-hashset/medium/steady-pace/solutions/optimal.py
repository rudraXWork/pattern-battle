import sys
from collections import defaultdict

data = sys.stdin.buffer.read().split()
n = int(data[0])
seen = defaultdict(int)
pairs = 0
for i in range(n):
    key = int(data[1 + i]) - i
    pairs += seen[key]
    seen[key] += 1
print(pairs)
