import sys

data = list(map(int, sys.stdin.buffer.read().split()))
n, budget = data[:2]
costs = data[2:]
left, right = 0, n - 1
count = 0
while left < right:
    if costs[left] + costs[right] <= budget:
        count += right - left
        left += 1
    else:
        right -= 1
print(count)
