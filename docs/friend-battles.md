# Test a friend battle locally

This milestone supports private rooms with one to three graded questions and two to four registered players. Java 21, Python 3 and C++17 use the same Docker judge as practice. Any graded question can be chosen; the 75 sample-only drafts and external LeetCode links cannot be selected for a battle.

## Start the application

Start Docker Desktop, then run the normal setup and development commands from the repository root:

```sh
npm run setup:local
npm run dev
```

Open http://127.0.0.1:5173/battlegrounds. The API, judge worker and frontend all need to stay running. If the development watcher hits this device's file-watcher limit, start these in three separate terminals instead:

```sh
node --env-file-if-exists=.env backend/src/server.js
node --env-file-if-exists=.env judge/src/worker.js
npm run dev --workspace frontend -- --host 127.0.0.1 --strictPort
```

## Use two separate players

1. Open one normal browser window and one incognito/private window, or use two separate browsers.
2. Sign into a different account in each. Two normal tabs share login storage and therefore represent the same player. Two incognito windows in the same private session may also share storage.
3. Player One opens Battlegrounds, chooses **Random by pattern** and a count (1–3), or selects one question manually, sets the total duration, then selects **Create room**.
4. Share the 10-character room code or copy the invitation link. Player Two enters the code and selects **Join room**. An invitation preserves its code through login or registration.
5. Both select **Ready**. The host selects **Start battle**. Before the countdown, the host can close the lobby and invalidate its code. Other players can leave. Joining or leaving resets readiness.
6. After the five-second countdown, both receive the same ordered set of questions and a shared deadline. Each can choose a language, run samples and submit independently.
7. Watch the scoreboard update in both windows. Try a wrong answer in one window and a correct solution in the other. Only full accepted solutions score.
8. Refresh either window: the room, current scores, personal code drafts and personal submission history are restored.
9. When everyone solves every question or time expires, submissions close and the winner appears after already-admitted jobs finish. Personal submission source, verdict, execution time and memory remain available for review.

## Rules

- One accepted solve is worth 100 points. Each hint on that question deducts 10 points from its score. Repeating a solve earns no additional points.
- Ties on points use the latest of the first correct submission times across solved questions, to the second. Queue wait and execution time are excluded. Equal scores and times share the win.
- Wrong answers, errors, sample runs, unrelated practice submissions and infrastructure failures earn no battle points.
- The API rejects submissions before the start, after the deadline, from non-members or for a question outside the assigned set.
- An on-time submission is still judged after the deadline. The result stays provisional until outstanding jobs finish.
- The queue admits at most three active submissions per player and `JUDGE_QUEUE_LIMIT` overall (default 100). A busy queue returns a message asking the player to wait.
- Room membership and scores persist in PostgreSQL. Other players' source code and private test inputs/outputs are never included in the room response.

## Ranked rooms and ratings

Tick **Ranked** when creating a room to make it count toward battle ratings. Casual rooms never change ratings.

- Ratings use Glicko-2 (Mark Glickman, http://www.glicko.net/glicko/glicko2.pdf), the same family of system used by online chess sites. Everyone starts at 1500 with a rating deviation (RD) of 350 and volatility 0.06; the system constant tau is 0.5.
- A rating is shown with a `?` while its RD is above 110, meaning it is still provisional.
- Each ranked room is one rating period. Every pair of players is scored as a game: finishing above someone is a win, finishing level (same points, same solve second) is a draw, below is a loss. In a four-player room each player therefore plays three games at once. Players who did not solve all tie for last.
- Ratings are applied once, after the room finishes **and** every admitted submission is judged. They are applied when anyone views the room, and the API also sweeps every 15 seconds for finished ranked rooms nobody is watching.
- A ranked room where nobody solves closes unrated.
- Time away widens RD by one Glicko-2 period per seven idle days, up to 350, so returning players move faster again.
- `GET /api/leaderboard` lists rated players; `GET /api/ratings/history` returns your own changes; `/api/stats` includes `rating`, `ratingProvisional`, `ratedGames` and `ratingRank`.

Hosts can choose a familiar question, and random draws can repeat questions from past rooms. Treat ratings as private practice results.

## Remote testing and hosting

`127.0.0.1` refers to the device opening the link. A friend in another city cannot use your localhost URL. A restricted tunnel or hosted application is needed for that test, and the laptop and Docker must remain running. Expose only the web application, with access restricted to the invited testers; do not expose PostgreSQL, the Docker daemon or an unrestricted guest-code-execution endpoint.

No public tunnel or paid hosting is configured by this milestone. Select and verify the execution host separately. Public/paid events need a separate judge machine, a security review, content review and capacity measurements. The current implementation makes no cloud capacity or hostile-user isolation guarantee.

## Verification

Run the sandbox suite separately from integration tests, since both create real containers and the cleanup test checks the complete local sandbox set:

```sh
npm run build
npm run lint
npm test
npm run test:integration
```

Integration files run sequentially against the shared local database. The battle test covers four-player joins, simultaneous Java/Python/C++ submissions, shared timing, sample/practice score separation, personal hints, duplicate accepted solves, source privacy, reconnects, deadline handling, queue limits, forced worker termination and orphan cleanup. Tests remove their own temporary accounts and rooms.
