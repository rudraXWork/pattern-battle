1. If the relay can be covered with nobody running more than X km, it can also be covered under any larger limit.
2. For a fixed limit, keep giving legs to the current runner until the next leg would push them over, then start a new runner. This greedy pass uses as few runners as possible.
3. Binary search the limit between the longest single leg and the total distance. Needing fewer than k runners is fine, because a block can always be split further.
