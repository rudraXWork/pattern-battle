import sys

data = sys.stdin.buffer.read().split()
n = int(data[0])
h = list(map(int, data[1:1 + n]))
stack = []
lost = total = 0
for i in range(n - 1, -1, -1):
    while stack and h[stack[-1]] <= h[i]:
        stack.pop()
    if stack:
        total += stack[-1] - i
    else:
        lost += 1
    stack.append(i)
print(lost, total)
