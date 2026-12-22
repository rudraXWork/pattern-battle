# Pattern Battle

Engineek's pattern-based DSA learning platform. The local implementation uses React + TypeScript/Vite, a Node.js/Express backend, PostgreSQL, and a separate Node.js judge worker. Learners submit **Java 21, Python 3, or C++17** code through Monaco; the application backend contains no Java or Spring Boot.

## Run locally

Install Node.js 22.12 or newer and Docker Desktop. Start Docker Desktop, then run from this directory:

```sh
npm ci
cp .env.example .env
npm run setup:local
npm run dev
```

- Frontend: http://127.0.0.1:5173
- API: http://127.0.0.1:3001/api/health
- PostgreSQL: `127.0.0.1:5433`

`setup:local` starts PostgreSQL and builds the sandbox image with Java, Python, and C++. `dev` starts Express, the judge worker, and Vite. Stop those three processes with Ctrl+C. Database data stays in the Docker volume; `docker compose stop db` stops the database without deleting it. The example database credentials are for this loopback-only local setup.

Create an account to save progress, or use **Look around first** to start a guest session. Guests can run code and see their own verdicts; they do not earn solved progress or XP and cannot post community content. No predefined account or real password is committed.

Open **Questions → Relay Pair Budget** (or any other graded question) to solve one. **Run samples** executes only the visible examples; **Submit** executes samples and hidden cases. Choose **Draft practice** in the Questions source filter for 75 additional questions that run samples in the same editor but cannot be fully submitted or earn progress yet.

## Implemented locally

- Registration, login, session restoration, and logout with revocable bearer tokens
- Fifteen roadmap categories, including Trees, Graphs, and Dynamic Programming; five graded questions (Two Pointers, Sliding Window, HashMap, Stacks, Binary Search) and 75 sample-only drafts run in the local judge. Four of the five are drafts written by Claude and still need content-team review (see each package's `review.md`)
- 138 external LeetCode practice links from the latest frontend branch; these open on LeetCode and do not count toward Pattern Battle solves or XP
- Java, Python, and C++ editor with separate local drafts per user, problem, and language
- Real asynchronous sample runs and full submissions
- Accepted, Wrong Answer, Compilation Error, Runtime Error, Time Limit Exceeded, Memory Limit Exceeded, and a separate infrastructure-error verdict
- Measured slowest-test time and peak sandbox memory, saved with each verdict
- Saved source, verdicts, history, bookmarks, hints, solved progress, and derived statistics
- Server-backed profile, editor preferences, notifications, doubts/answers/votes/reports, and event creation/registration
- Private battles for two to four signed-in players: room codes and invitation links, ready-up, shared countdown/timer, Java/Python/C++ submissions, server-calculated scores, personal hint penalties, and post-match review
- Ranked rooms with Glicko-2 battle ratings (provisional `?` ratings, rating changes after each room, a leaderboard and personal rating history); see [docs/friend-battles.md](docs/friend-battles.md#ranked-rooms-and-ratings)
- Reconnecting restores rooms and personal drafts; scoreboards refresh every three seconds, and other players' source code stays private

- Organizer-run contest events: question set, approval, pause/extend, leaderboard freeze, disqualification, confirm-then-publish results, CSV export and a projector podium reveal; see [docs/events.md](docs/events.md)

Open **Battlegrounds** to create a room or join with a code. For a local two-player test, use a normal browser window and an incognito window with separate accounts. See [docs/friend-battles.md](docs/friend-battles.md) for the full test flow and scoring rules.

Public/paid battles, social login, and cloud deployment are later work. Reports are stored for team review; an automated moderation service and timed event reminders are not implemented.

## Structure

```text
backend/   Express API, authentication, PostgreSQL schema, tests
frontend/  React/TypeScript UI and HTTP client
judge/     Node.js queue worker and multi-language container runner
problems/  Original problem package, reference solution, generator, private tests
docs/      Product plan, auth contract, local architecture
scripts/   Local development launcher
```

Root npm workspaces and `package-lock.json` manage all JavaScript dependencies. `problems/catalog.json` lists roadmap categories and graded question packages; `problems/drafts.json` copies the frontend team's placeholder bank for sample-only practice. The API and worker load both at startup. Hidden cases stay in `problems/` and are never served as frontend assets or API responses. Drafts cannot be fully submitted or award solves/XP until their content, hidden tests, and per-language limits are reviewed. Exercism attribution is preserved in `problems/DRAFTS-LICENSE.md`. See [docs/adding-questions.md](docs/adding-questions.md) to promote content into graded packages.

## Verification

With local services prepared:

```sh
npm run build
npm run lint
npm test
npm run test:integration
```

The sandbox tests execute real Java, Python, and C++ in Docker and cover bad output, compilation failures, crashes, infinite loops, output floods, memory exhaustion, network/filesystem restrictions, and cleanup. Integration tests start a temporary API and worker against the local database, create their own disposable accounts, and remove their own test records afterward.

The graded problem is tested with an independent brute-force oracle, deterministic cases, duplicates, boundaries, and a case whose answer exceeds 32 bits. It still needs Engineek's content/difficulty review before a public release or public/paid battles.

## Team and workflow

Rudra Narayan Jena, Roshan M. Nair, Ronit Saxena, and Saksham Kamra.

The repository is private because it contains reference solutions and hidden tests. All public question content must be independently created by Engineek. Work for this battle milestone stays on `backend-dev`; integration into `frontend-dev` or `main` is a separate team decision. See [docs/plan.md](docs/plan.md) and [docs/local-backend.md](docs/local-backend.md).
