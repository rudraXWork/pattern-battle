1. Looking east from tower i, a tower that is hidden behind a taller-or-equal tower nearer to i can never be the receiver for i.
2. Process the towers from east to west and keep a stack of possible receivers. Their heights strictly increase from the top of the stack to the bottom.
3. For tower i, pop every tower that is not taller than h[i]. Whatever remains on top is the receiver. Each tower is pushed and popped at most once.
