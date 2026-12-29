# Global ranking

The global ranking orders players by points from solved questions. It is separate from [battle ratings](friend-battles.md#ranked-rooms-and-ratings), which only move in ranked rooms.

| Difficulty | Points |
|---|---|
| Easy | 10 |
| Medium | 25 |
| Hard | 50 |

- A question pays once per player, when our judge accepts a full submission in practice, a battle or an event. Sample runs, drafts and external LeetCode links earn nothing because we cannot verify them.
- The first hint is free. Each further hint seen before solving takes off 20% of the question's points, down to a minimum of 20%. Hints revealed after solving cost nothing (`solved.hints_used` keeps the count at solve time).
- Level on points, the player whose last scoring solution was submitted earlier is ahead.
- Guests and players without a solve are not ranked. Players with a private profile keep their place but appear as "Private player".
- Points are computed from a question's current difficulty, so changing the difficulty changes everyone's points for it.

Values live in `backend/src/points.js`; the Leaderboard page repeats them in its "How points work" panel. `GET /api/leaderboard/global` returns the ranking, and `/api/stats` includes `points`, `rank` and `rankTotal`.

The ranking is computed on each request. That suits the current player count; cache it before it grows to many thousands of players.
