# Auth contract

What the frontend already calls, so the backend knows exactly what to build.
Implemented by the Express backend and called through `frontend/src/data/auth.ts`. The client no longer uses authentication stubs.

Owner: backend (Rudra). The local implementation includes accounts to persist submission progress.

## Endpoints

All paths are relative to the API base (`VITE_API_BASE`, default `/api`).
All request and response bodies are JSON.

### POST /auth/register

```jsonc
// request
{ "displayName": "Meera Krishnan", "email": "meera@college.edu", "password": "<the user's password>" }

// 201
{
  "token": "<jwt or opaque token>",
  "user": { "id": "u-8f21", "username": "meerakrishnan", "displayName": "Meera Krishnan", "email": "meera@college.edu" }
}
```

The server derives `username` and guarantees it is unique. The client does not
send one.

### POST /auth/login

```jsonc
// request
{ "email": "meera@college.edu", "password": "<the user's password>" }

// 200 - same shape as register
{ "token": "...", "user": { "id": "...", "username": "...", "displayName": "...", "email": "..." } }
```

### GET /auth/me

Requires `Authorization: Bearer <token>`.

```jsonc
// 200
{ "id": "u-8f21", "username": "meerakrishnan", "displayName": "Meera Krishnan", "email": "meera@college.edu" }
// 401 when the token is missing, expired or revoked
```

The client calls this on boot to confirm a stored token is still good.

### POST /auth/logout

Implemented. Revokes the current bearer token and returns HTTP 204. The client clears its own token afterward.

## Error shape

Any 4xx should return:

```jsonc
{ "message": "That email is already registered.", "field": "email" }
```

`field` is optional and must be one of `email`, `password`, `displayName`. When
present the client renders the message against that input; otherwise it shows it
against the email field. Please use it — it is the difference between a useful
form and a vague banner.

Expected cases:

| Case | Status | field |
|---|---|---|
| Email already registered | 409 | `email` |
| Email or password wrong | 401 | `password` |
| Password fails policy | 422 | `password` |
| Display name taken or invalid | 422 | `displayName` |

Do not distinguish "no such user" from "wrong password" in the message — both
should read as one failure so the endpoint cannot be used to enumerate accounts.

## Token handling

- The client stores the token in `localStorage` under `pattern-battle:token`.
- It is sent as `Authorization: Bearer <token>` on every authenticated request,
  via one helper (`authFetch`), so no call site can forget it.
- On any `401` the client clears the token and returns the user to `/login`.

The local backend issues random opaque tokens, stores only their SHA-256 hashes,
and expires sessions after seven days. Passwords use salted scrypt hashes.

### POST /auth/guest

Returns the same token/user shape with `guest: true` and `email: null`.
Guests can run samples and submissions, but earn no progress and cannot post
community content. `/auth/me` also returns `guest` so refreshing restores the
correct session type.

## Per-user data

These are scoped to the caller:

- `GET /api/problems` — needs `solvedByMe`, `bookmarked`, `attempts` per user
- `GET /api/patterns` — needs `solved` counts per user
- Submissions, stats, streak, XP, rank, reputation

Statistics derive from saved submissions and unique solved problems. Battle reputation is zero until scoring is implemented.

## What the frontend already does

- Login and signup forms with validation and per-field error states
- Calls register / login / logout / me through one module
- Stores the token and attaches it to requests
- Route guard: anonymous visitors are sent to `/login`, then returned to the page
  they originally asked for
- A guest mode ("look around first") that can browse and run code but is never credited
- Logout clears the token and session and re-guards protected routes
