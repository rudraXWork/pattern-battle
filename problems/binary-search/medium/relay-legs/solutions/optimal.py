import sys

data = sys.stdin.buffer.read().split()
n, k = int(data[0]), int(data[1])
legs = list(map(int, data[2:2 + n]))


def runners_needed(limit):
    runners, current = 1, 0
    for leg in legs:
        if current + leg > limit:
            runners += 1
            current = 0
        current += leg
    return runners


lo, hi = max(legs), sum(legs)
while lo < hi:
    mid = (lo + hi) // 2
    if runners_needed(mid) <= k:
        hi = mid
    else:
        lo = mid + 1
print(lo)
