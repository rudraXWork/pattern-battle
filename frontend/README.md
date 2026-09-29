# Pattern Battle — Frontend

React + TypeScript client for Pattern Battle: a pattern-wise DSA learning roadmap with friend battle rooms.

## What this is

Work through a DSA pattern (Arrays, Two Pointers, Sliding Window, etc.), practice problems on it, and — later — race friends on the same pattern in a room. This folder is the frontend client for that.

## Milestone 1 (current focus)

Ship one complete learner loop end to end, nothing more:

1. **Roadmap page** — browse the pattern list
2. **Question page** — open a single problem
3. **Editor** — Monaco, with a Java / Python 3 / C++17 picker (the judge must support the same set)
4. **Submit** — send code to the backend judge, show the verdict
5. **Save** — record that the problem was attempted/solved

Wired to the backend's Step 3 APIs (Spring Boot).

## Explicitly out of scope for milestone 1

- Multiplayer / friend battle rooms
- WebSocket leaderboards
- Payments, org accounts
- The full 15-pattern roadmap — just enough to prove the loop works end to end

## Stack

- React 19 + TypeScript, built with Vite
- Tailwind v4 for styling, tokens defined in `src/styles/index.css`
- React Router for routing, Motion for animation, Phosphor for icons
- Monaco editor, self-hosted (see Decisions below)
- REST calls to the Spring Boot backend (WebSocket comes later, Phase 1B — rooms/leaderboards)

## Ownership

CODEOWNERS currently lists frontend/backend/judge as shared between Rudra and Roshan. In practice, for this milestone Roshan (rosh) owns frontend and Rudra owns backend/judge — not yet reflected in CODEOWNERS, worth updating.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # tsc -b && vite build - run this before opening a PR
npm run preview
```

## Where things are

```
src/
  styles/index.css      design tokens (colors, type, radius, motion) - the source of truth
  data/
    types.ts            domain types, mirroring plan.md's models
    mock.ts             seeded development content, immutable
    store.ts            session store: anything the user creates or changes
    api.ts              the backend seam - see below
  components/
    ui/                 primitives: Button, Panel, Field, Badge, Stat, Overlay, State, Control
    layout/             app shell, nav, notification bell, toasts
    domain/
      ProblemTable.tsx  the console problem table, virtualised above 40 rows
      JudgePanel.tsx    Monaco + verdict panel
      RoadmapMap.tsx    pan/zoom journey map
      VictoryOverlay.tsx battle win sequence
  pages/                one file per route
```

## Connecting the backend

Every network call lives in `src/data/api.ts`. Nothing else imports `mock.ts`. To
go live, replace each function body with a `fetch` against the Step 3 endpoints:

```
GET  /api/patterns
GET  /api/patterns/{id}/problems
GET  /api/problems/{id}
POST /api/submissions
GET  /api/submissions/{id}
```

`api.submit()` already models the judge as asynchronous: it reports `PENDING`
then `RUNNING` before a verdict, so the UI does not change when the real queue
lands. Hidden test data is never expected in a response — the UI only renders
per-test pass/fail, never inputs.

Writes go through the same seam: `createThread`, `postAnswer`, `acceptAnswer`,
`createEvent`, `setEventRegistration`. Each becomes a POST/PATCH and then updates
`store.ts`, which is what makes every open view refresh.

## The session store

`src/data/store.ts` holds everything a user creates or changes — posted doubts,
hosted events, notification read state, preferences, profile. Components read it
with `useAppState()` (a `useSyncExternalStore` hook, no extra dependency).

It persists to `localStorage` under `pattern-battle:session:v1`. **That
persistence is a development shim standing in for the database.** When the
backend lands, delete `hydrate()`, `persist()` and `STORAGE_KEY` and let the
server be the source of truth. Settings has a "Reset demo data" button that
clears it.

## Decisions worth knowing

**Monaco is self-hosted**, not CDN-loaded, so the editor works on locked-down
campus wifi and adds no third-party origin to pages serving problem statements.
Cost is a ~4.4 MB chunk (1.1 MB gzipped), lazy-loaded only on Solve and battle
routes. A custom Monaco build with only these three languages would cut that and is the obvious next
optimisation.

**Dark only for v1.** Every colour is a CSS variable, so a light theme is a token
swap rather than a rewrite, but nothing light is shipped or tested.

**Shape lock:** no corner radius above 4px except avatars. **Colour lock:** teal
is the only accent. Amber survives solely as the semantic MEDIUM difficulty
colour in the problem table.

**The roadmap never puts pan or zoom in React state.** Pointer moves write a CSS
transform to a ref'd node directly, so dragging causes zero re-renders. Keep it
that way.

**`Modal` keeps `onClose` in a ref on purpose.** If it goes back in the effect's
dependency array, every keystroke inside a dialog re-runs the effect and pulls
focus out of the input after one character.

## Not built yet

Live battle state (needs the Phase 1B WebSocket layer — lobby and result UI
exist, the live tick does not), real auth, notification delivery from the server.
