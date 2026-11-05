# Pattern Battle — Implementation Plan

## Goal

Build a pattern-based DSA learning platform where users learn from a structured roadmap, solve original questions in a browser editor, and later challenge up to three friends in private coding rooms.

## Working Rules

- Build the smallest complete user flow first.
- Use Java for learner submissions only. The application backend and judge worker use Node.js/JavaScript.
- Use stdin/stdout problems only.
- All public questions, statements, examples, hints, editorials, and test cases must be independently created by Engineek.
- Do not copy or lightly rewrite existing platform content.
- Do not build multiplayer, payments, events, or the full roadmap until the first learning flow works.
- Verify every milestone before starting the next one.

## Planned Stack

- Frontend: React + TypeScript
- Backend: Node.js + Express (JavaScript)
- Database: PostgreSQL
- Editor: Monaco Editor
- Judge: isolated asynchronous worker
- Local services: Docker Compose
- Realtime rooms later: WebSocket

## Repository Structure

```text
pattern-battle/
├── backend/
├── frontend/
├── judge/
├── problems/
├── docs/
└── README.md
```

## Team Responsibilities

- **Rudra and Roshan M. Nair:** frontend, backend, database, judge integration, and application integration
- **Saksham Kamra and Ronit:** original questions, examples, reference solutions, generators, and test cases
- **Entire team:** question review, testing, difficulty review, and release approval

## GitHub Branch Strategy

Use a private repository under the Engineek organization:

```text
Engineek/pattern-battle
```

Keep the repository private because it will contain hidden test cases, generators, and reference solutions.

```text
main
└── develop
    ├── backend-dev
    ├── frontend-dev
    ├── content-saksham
    └── content-ronit
```

### Branch Ownership

| Branch | Owners | Purpose |
|---|---|---|
| `main` | Release PRs only | Stable, tested releases |
| `develop` | Team integration | Approved frontend, backend, judge, and content changes |
| `backend-dev` | Rudra and Roshan | Node.js/Express, PostgreSQL, APIs, and judge integration |
| `frontend-dev` | Rudra and Roshan | React UI, roadmap, editor, progress, and rooms |
| `content-saksham` | Saksham | Original questions, solutions, generators, and tests |
| `content-ronit` | Ronit | Original questions, solutions, generators, and tests |

Nobody pushes directly to `main` or `develop`. Changes enter these branches through reviewed pull requests.

### Pull-Request Flow

```text
content-saksham ─┐
content-ronit ───┼── pull requests → develop
frontend-dev ────┤
backend-dev ─────┘

develop → final testing → pull request → main
```

For individual tasks, create short-lived branches from the relevant working branch:

```text
feature/frontend-roadmap
feature/backend-problem-api
feature/backend-java-judge
question/saksham/two-pointers-checkpoint-pair
question/ronit/two-pointers-priority-filter
```

Merge a task branch into its working branch after review. Merge completed work from the working branch into `develop`. Merge `develop` into `main` only for a tested release.

### Branch Protection

Protect `main` and `develop` with these rules:

- Require a pull request before merging.
- Require at least one approval.
- Require relevant status checks to pass.
- Require approval after the latest changes.
- Block force pushes.
- Block branch deletion.
- Do not allow contributors to bypass the rules.

### Problem Package Structure

Content contributors add standardized packages under `problems/`. They do not place question content directly inside backend or frontend code.

```text
problems/two-pointers/easy/checkpoint-pair/
├── problem.md
├── metadata.yml
├── hints.md
├── editorial.md
├── solutions/
│   ├── brute.java
│   └── optimal.java
├── generator/
├── tests/
│   ├── samples/
│   └── hidden/
└── review.md
```

Hidden tests must never be copied into the frontend or returned by public APIs. The current backend imports packages registered in `problems/catalog.json`; see [adding-questions.md](adding-questions.md) for the implemented file format and limits workflow.

### Question Pull-Request Checklist

- Independently written statement and examples
- Input/output format, constraints, and difficulty
- Brute-force and optimized solutions
- Deterministic test generator
- Samples, boundary cases, hidden tests, and performance cases
- Agreement between brute-force and optimized solutions
- Plausible incorrect solutions rejected by the tests
- Review by one content contributor and one developer

### Suggested CODEOWNERS

Replace the placeholders with the team's exact GitHub usernames:

```text
/frontend/  @rudra-github @roshan-github
/backend/   @rudra-github @roshan-github
/judge/     @rudra-github @roshan-github
/problems/  @saksham-github @ronit-github @rudra-github @roshan-github
/.github/   @rudra-github
```

## First Milestone — One Complete Learning Flow

Build this flow before expanding the project:

```text
Open Two Pointers
→ select one original Easy question
→ read the statement and samples
→ write Java code
→ submit the solution
→ run it in the sandbox
→ show the verdict
→ save the submission and progress
```

### Acceptance Criteria

- The Two Pointers pattern is visible on the roadmap page.
- One original Easy question can be opened.
- The question has an original statement, constraints, samples, hints, and test cases.
- Java code can be submitted from the browser.
- User code runs outside the main backend process.
- The judge returns Accepted, Wrong Answer, Compilation Error, Runtime Error, Time Limit Exceeded, or Memory Limit Exceeded.
- Submission source code and verdict are saved in PostgreSQL.
- The result is displayed in the frontend.
- Relevant backend and judge tests pass.

## Step 1 — Project Setup

- Create the shared Git repository.
- Add `backend`, `frontend`, `judge`, `problems`, and `docs` directories.
- Add a root README and contribution instructions.
- Add Docker Compose for PostgreSQL.
- Define environment-variable examples without committing secrets.
- Add a basic CI workflow for backend and frontend checks.

### Verify

- Backend starts locally.
- Frontend starts locally.
- PostgreSQL is reachable.
- CI runs successfully.

## Step 2 — First Original Problem

- Finalize one Easy Two Pointers question.
- Write its statement, input/output format, constraints, and samples.
- Write a brute-force oracle.
- Write the intended Java solution.
- Create handwritten, generated, adversarial, and performance cases.
- Confirm the oracle and intended solution agree.
- Confirm plausible wrong solutions fail.

### Verify

- The specification is unambiguous and independently written.
- All expected outputs are reproducible.
- The intended solution passes every case.
- Incorrect and slow solutions fail appropriately.

## Step 3 — Minimal Backend

Create only the data and APIs needed for the first flow.

### Initial Models

- `Pattern`
- `Problem`
- `TestCase`
- `Submission`

User accounts and mastery records can be added after anonymous submission works.

### Initial APIs

```text
GET  /api/patterns
GET  /api/patterns/{id}/problems
GET  /api/problems/{id}
POST /api/submissions
GET  /api/submissions/{id}
```

### Verify

- APIs return the first Two Pointers problem.
- A submission can be created and retrieved.
- Hidden test data is never returned by public APIs.
- Backend integration tests pass.

## Step 4 — Minimal Java Judge

- Queue a submission instead of judging it in the request thread.
- Compile Java source in an isolated environment.
- Run it against hidden stdin/stdout test cases.
- Enforce time, memory, process, output, filesystem, and network restrictions.
- Compare output using documented normalization rules.
- Save the final verdict and execution details.

### Verify

- Correct code receives Accepted.
- Incorrect output receives Wrong Answer.
- Invalid Java receives Compilation Error.
- Crashing code receives Runtime Error.
- Infinite or slow code receives Time Limit Exceeded.
- Memory exhaustion receives Memory Limit Exceeded, and results report measured time and peak memory.
- User code cannot access the network or application secrets.

## Step 5 — Minimal Frontend

- Build the roadmap page using the approved dashboard direction.
- Add expandable pattern sections.
- Show Easy, Medium, and Hard groups.
- Build the question page.
- Add Monaco Editor configured for Java.
- Add Submit and verdict components.
- Connect the frontend to the initial APIs.

### Verify

- The complete first-milestone flow works in the browser.
- Loading, empty, and failed-submission states are understandable.
- The interface works on common desktop widths.

## Step 6 — Accounts and Progress

- Add registration and login.
- Store solved questions and submission history.
- Track pattern progress.
- Add progressive hints and record hint usage.
- Define when a pattern is considered mastered.

### Verify

- Progress remains after logout and login.
- Hint usage is stored correctly.
- A battle result cannot incorrectly mark an entire pattern as mastered.

## Step 7 — Complete the Two Pointers Bank

Create ten original questions:

- 4 Easy
- 4 Medium
- 2 Hard

Each question must pass the same content and judge validation process as the first problem.

### Verify

- Every question has reliable test coverage.
- Difficulty labels are reviewed using real solver feedback.
- Only validated questions are available in practice.
- Only stable questions become battle-ready.

## Step 8 — Phase 1B Friend Battles

- Create and join private rooms.
- Allow up to four free participants.
- Support room codes or invitation links.
- Allow the host to select questions or a pattern.
- Prefer unseen questions for all participants.
- Add lobby, ready-up, countdown, timer, and finish states.
- Add live submissions, scores, and leaderboard updates.
- Apply private hint deductions.
- Add a post-match review.

### Verify

- Four users can complete a room from separate clients.
- All clients share the same start and end times.
- Reconnecting restores the correct room state.
- Scores are calculated on the server.
- Hidden tests and other players' source code are never exposed.

## Step 9 — Expand the Roadmap

After the Two Pointers learning and battle flows are validated, add patterns incrementally:

1. Arrays
2. Strings
3. Sliding Window
4. HashMap and HashSet
5. Recursion and Backtracking
6. Linked Lists
7. Stacks
8. Queues and Deques
9. Binary Search
10. Sorting, Intervals, and Greedy
11. Trees and BST
12. Heap and Priority Queue
13. Graphs
14. Dynamic Programming

Do not require every pattern to have the same number of questions if that harms content quality.

## Phase 2 — Organizations

Begin only after Phase 1 has repeat users.

### Club Events

- Larger paid rooms
- Organizer console
- Scheduled contests
- Projector leaderboard
- Pause, extend-time, and leaderboard freeze
- Analytics, exports, and certificates

### Company Assessments

- Organization accounts and roles
- Private question banks
- Candidate assessments
- Audit and identity features
- Assessment reports and billing

Treat clubs and companies as separate organizer experiences even when they reuse the same judge and question bank.

## Explicitly Out of Scope for the First Milestone

- More than one programming language
- Multiplayer rooms
- Payments
- Redis
- WebSocket leaderboards
- Chat
- AI-generated live questions
- Club and company features
- Certificates and reports
- Native mobile applications
- The complete DSA roadmap

## Definition of Phase 1 Success

- Users can learn and solve original problems without external coding platforms.
- The judge is safe and produces trusted verdicts.
- Multiple groups independently complete friend battles.
- Users return for another learning session or battle.
- Real feedback supports expanding the roadmap and adding paid larger rooms.

## Immediate Team Decision

Before implementation begins, Engineek must agree on:

- Git repository and branching workflow
- Exact GitHub usernames for all four contributors
- The first original Two Pointers question
- Sandbox implementation approach
- Submission scoring and output-comparison rules
- The acceptance criteria above
