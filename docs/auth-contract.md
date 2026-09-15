# Auth contract

What the frontend already calls, so the backend knows exactly what to build.
Everything on the client side of this is implemented and working against stubs
in `frontend/src/data/auth.ts` — replacing each stub with the `fetch` written
beside it is the only frontend change needed once these endpoints exist.

Owner: backend (Rudra). Corresponds to Step 6, "Accounts and Progress", in
`docs/plan.md`.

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

Optional. Only needed if tokens are revoked server side; the client clears its
own token regardless.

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

If you would rather use an httpOnly session cookie than a bearer token, say so
before you build it — that is a better choice security-wise, and it changes the
client (cookie mode needs `credentials: "include"` and a CSRF token instead of
the `Authorization` header). Either works, but it needs deciding once, not twice.

## Per-user data

Once auth exists, these stop being global and become scoped to the caller:

- `GET /api/problems` — needs `solvedByMe`, `bookmarked`, `attempts` per user
- `GET /api/patterns` — needs `solved` counts per user
- Submissions, stats, streak, XP, rank, reputation

Until then the frontend uses seeded numbers for these and takes only the
identity from the signed-in user.

## What the frontend already does

- Login and signup forms with validation and per-field error states
- Calls register / login / logout / me through one module
- Stores the token and attaches it to requests
- Route guard: anonymous visitors are sent to `/login`, then returned to the page
  they originally asked for
- A guest mode ("look around first") that can browse but is never credited
- Logout clears the token and session and re-guards protected routes
