# Pattern Battle — Frontend

React + TypeScript client for Pattern Battle: a pattern-wise DSA learning roadmap with friend battle rooms.

## What this is

Work through a DSA pattern (Arrays, Two Pointers, Sliding Window, etc.), practice problems on it, and — later — race friends on the same pattern in a room. This folder is the frontend client for that.

## Milestone 1 (current focus)

Ship one complete learner loop end to end, nothing more:

1. **Roadmap page** — browse the pattern list
2. **Question page** — open a single problem
3. **Editor** — Monaco, Java only for v1
4. **Submit** — send code to the backend judge, show the verdict
5. **Save** — record that the problem was attempted/solved

Wired to the backend's Step 3 APIs (Spring Boot).

## Explicitly out of scope for milestone 1

- Multi-language support (Java only)
- Multiplayer / friend battle rooms
- WebSocket leaderboards
- Payments, org accounts
- The full 15-pattern roadmap — just enough to prove the loop works end to end

## Stack

- React + TypeScript
- Monaco editor
- REST calls to the Spring Boot backend (WebSocket comes later, Phase 1B — rooms/leaderboards)

## Ownership

CODEOWNERS currently lists frontend/backend/judge as shared between Rudra and Roshan. In practice, for this milestone Roshan (rosh) owns frontend and Rudra owns backend/judge — not yet reflected in CODEOWNERS, worth updating.
