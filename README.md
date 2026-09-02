# Pattern Battle

Pattern Battle is a pattern-based DSA learning and coding battle platform built by **Engineek**.

The platform is designed to help users learn Data Structures and Algorithms pattern-wise, solve original coding problems in a browser-based editor, track progress, and later compete with friends in private coding rooms.

## Team Engineek

* Rudra Narayan Jena
* Roshan M. Nair
* Ronit Saxena
* Saksham Kamra

## Product Vision

Pattern Battle combines two connected experiences:

1. **Learn DSA** through a structured, pattern-wise roadmap.
2. **Battle with friends** using questions from the same roadmap.

The learning system focuses on pattern recognition, guided practice, original problems, progressive hints, solutions, and mastery tracking.

## Current Focus

The project is currently focused on building the smallest complete learning flow first.

```text
Open Two Pointers
→ select one original Easy question
→ read the statement and samples
→ write code
→ submit the solution
→ run it in the sandbox
→ show the verdict
→ save the submission and progress
```

The first implementation will support **Java only**, while the platform is intended to support multiple programming languages in the future.

## Planned Tech Stack

* **Frontend:** React + TypeScript
* **Backend:** Spring Boot
* **Database:** PostgreSQL
* **Editor:** Monaco Editor
* **Judge:** Isolated asynchronous worker
* **Local Development:** Docker Compose
* **Realtime:** WebSocket later for coding battles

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

### `backend/`

Contains the application backend, APIs, PostgreSQL integration, submission handling, and judge integration.

### `frontend/`

Contains the React and TypeScript web application, roadmap interface, problem page, Monaco editor, and verdict UI.

### `judge/`

Contains the isolated code execution and judging infrastructure.

User-submitted code must never run inside the main backend process.

### `problems/`

Contains independently created Engineek coding problems, reference solutions, generators, test cases, hints, and editorials.

### `docs/`

Contains architecture documents, implementation plans, development guidelines, and project decisions.

See:

```text
docs/plan.md
```

for the detailed implementation plan.

## Original Problem Policy

All public coding problems used by Pattern Battle must be independently created by Engineek.

Existing competitive-programming platforms may be used only to understand algorithmic patterns or concepts.

The following must be original:

* Problem title
* Problem statement
* Input/output format
* Constraints
* Samples
* Explanations
* Hints
* Editorials
* Reference solutions
* Test generators
* Test cases

Renaming or lightly rewriting an existing problem is not considered original.

## Problem Structure

Problems are stored using a standardized structure:

```text
problems/
└── two-pointers/
    └── easy/
        └── problem-name/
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

Hidden tests must never be exposed through the frontend or public APIs.

## Initial API Plan

The first backend will expose only the APIs needed for the first learning flow:

```text
GET  /api/patterns
GET  /api/patterns/{id}/problems
GET  /api/problems/{id}
POST /api/submissions
GET  /api/submissions/{id}
```

Initial data models:

```text
Pattern
Problem
TestCase
Submission
```

## Judge Verdicts

The first Java judge must support:

```text
Accepted
Wrong Answer
Compilation Error
Runtime Error
Time Limit Exceeded
```

The judge must enforce strict limits on:

* CPU
* Memory
* Execution time
* Filesystem access
* Network access
* Processes
* Output size

## Development Workflow

The project uses the following long-lived branches:

```text
main
└── develop
    ├── backend-dev
    ├── frontend-dev
    ├── content-saksham
    └── content-ronit
```

### Branch Purpose

* `main` — stable and tested releases
* `develop` — team integration branch
* `backend-dev` — backend, database, APIs, and judge integration
* `frontend-dev` — frontend development
* `content-saksham` — problem content development
* `content-ronit` — problem content development

`main` and `develop` are protected branches.

Changes should reach them through reviewed pull requests.

Typical flow:

```text
feature branch
      ↓
working branch
      ↓
   develop
      ↓
     main
```

## Team Responsibilities

### Rudra and Roshan

* Frontend
* Backend
* PostgreSQL
* Judge integration
* Application integration

### Saksham and Ronit

* Original coding problems
* Examples
* Reference solutions
* Test generators
* Hidden and visible test cases

### Entire Team

* Question review
* Testing
* Difficulty review
* Release approval

## First Milestone

The first milestone is complete only when a user can:

1. Open the Two Pointers pattern.
2. Open one original Easy problem.
3. Read the problem and samples.
4. Write Java code.
5. Submit the solution.
6. Run the submission inside the isolated judge.
7. Receive a verdict.
8. Save the submission in PostgreSQL.
9. See the result in the frontend.

## Planned DSA Roadmap

The platform will eventually cover:

* Arrays
* Strings
* Two Pointers
* Sliding Window
* HashMap and HashSet
* Recursion and Backtracking
* Linked Lists
* Stacks
* Queues and Deques
* Binary Search
* Sorting, Intervals, and Greedy
* Trees and BST
* Heap and Priority Queue
* Graphs
* Dynamic Programming

The project will expand pattern-by-pattern only after the initial Two Pointers flow is validated.

## Future Features

After the learning flow is stable, Pattern Battle will expand to include:

* User accounts
* Progress tracking
* Pattern mastery
* Submission history
* Progressive hints
* Private coding rooms
* Up to four participants
* Ready-up and countdown
* Live submissions
* Timers
* Scoring
* Leaderboards
* Post-match review

Larger rooms, organization features, assessments, payments, and other advanced features are outside the first milestone.

## Current Status

* Product vision defined
* Repository created
* Branch strategy created
* `main` and `develop` protected
* Initial implementation plan defined
* Project setup in progress

## Contributing

All changes should follow the project's branch and pull-request workflow.

Do not push directly to:

```text
main
develop
```

For detailed development rules and implementation order, see:

```text
docs/plan.md
```

## License

No public license has been selected yet.

This repository is currently private.

---

Built by **Engineek**.
