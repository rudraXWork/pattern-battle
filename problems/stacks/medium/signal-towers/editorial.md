# Signal Towers

Scan from east to west with a stack of tower indices. Before handling tower i, pop every tower whose height is at most h[i]. None of them can receive a signal from i, and none of them can receive one from any tower further west either, because i is at least as tall and closer. If the stack is not empty, its top is the nearest strictly taller tower: add `top - i` to the total. Otherwise the signal is lost. Then push i.

Every index is pushed once and popped at most once, so the scan is O(n) time and O(n) memory.

Popping on `<=` rather than `<` is what makes equal heights fail to receive. The hidden tests include a strictly falling skyline (nothing is received, and a naive eastward scan is quadratic), a long plateau with one taller tower at the end (the total needs 64 bits), and a random large case.
