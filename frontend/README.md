# Pattern Battle frontend

React + TypeScript with Vite, Tailwind, React Router, and self-hosted Monaco. The frontend uses the Express API through `/api`; Vite proxies that path to `127.0.0.1:3001`.

Run the complete local setup from the repository root as described in the root README. To run only this UI after the API and worker are started:

```sh
npm run dev --workspace frontend
```

`src/data/api.ts` contains the frontend API operations. `http.ts` handles bearer tokens, errors, and timeouts. `store.ts` is an in-memory UI snapshot populated by the server. Only the session token and editor drafts are saved in browser storage; account data and progress come from PostgreSQL. The former mock dataset is removed.

The roadmap now has 15 server-backed categories. The question list adds frontend-owned LeetCode links from `src/data/leetcode.ts`; those open on LeetCode and never enter local submission history, solves, or XP. Roshan's 75-question `src/data/bank.ts` is copied into `problems/drafts.json` and served as sample-only practice. Drafts open in the editor and use the same Java, Python, and C++ sandbox, but full Submit and progress are disabled until hidden tests and limits are reviewed.

Create an account or continue as a guest. The editor accepts Java 21 programs with `public class Main`, Python 3 scripts, and C++17 programs with `main`. Run samples and Submit both call the real queue and poll the saved submission. Sample runs and guest submissions do not award solved progress. Compiler/runtime diagnostics are shown in the editor panel.

Dashboard, roadmap, questions, profile, settings, events, and doubts use backend data. Battlegrounds shows its upcoming status until multiplayer is implemented. Google/GitHub sign-in and password-change controls remain disabled.

Design tokens remain in `src/styles/index.css`. Monaco is lazy-loaded and self-hosted; it is the largest build chunk. The roadmap still writes pan/zoom directly to its DOM transform. The modal keeps its close callback in a ref to avoid resetting input focus while typing.
