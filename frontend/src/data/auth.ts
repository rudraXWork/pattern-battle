/**
 * Auth client.
 *
 * NOTHING HERE TALKS TO A SERVER YET. Every function below is a stub that
 * fulfils the contract documented in docs/auth-contract.md, so that when the
 * Spring Boot endpoints exist, each stub body is replaced by the `authFetch`
 * call already written out beside it and nothing else in the app changes.
 *
 * What the frontend is responsible for, and all of it is wired:
 *   - calling register / login / logout / me
 *   - holding the token and putting it on every subsequent request
 *   - knowing whether the current visitor is signed in, a guest, or neither
 *   - clearing all of it on logout
 *
 * What the backend owns: the users table, password hashing, token issuance and
 * expiry, and per-user progress rows.
 */

const TOKEN_KEY = "pattern-battle:token";

/** Vite env var, set VITE_API_BASE in .env when the backend is running. */
const API_BASE = import.meta.env.VITE_API_BASE ?? "/api";

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // storage disabled - the session then lives only until reload
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

/**
 * Every authenticated request goes through here so the Authorization header is
 * never forgotten at a call site. Unused until the backend exists, but this is
 * the function `api.ts` should call once it does.
 */
export async function authFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = getToken();
  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
}

/** Shape the backend must return from register and login. */
export interface AuthResponse {
  token: string;
  user: {
    id: string;
    username: string;
    displayName: string;
    email: string;
  };
}

export interface RegisterInput {
  displayName: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export class AuthError extends Error {
  /** which field to show it against, when the server says */
  field?: "email" | "password" | "displayName";

  constructor(message: string, field?: "email" | "password" | "displayName") {
    super(message);
    this.name = "AuthError";
    this.field = field;
  }
}

function usernameFrom(displayName: string, email: string) {
  const base = displayName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "") || email.split("@")[0];
  return base.slice(0, 20);
}

/*
  The four calls. Each stub returns a plausible AuthResponse so the UI flow is
  real; the commented block above each is the line that replaces it.
*/

export async function register(input: RegisterInput): Promise<AuthResponse> {
  // const res = await authFetch("/auth/register", { method: "POST", body: JSON.stringify(input) });
  // if (!res.ok) throw new AuthError((await res.json()).message, (await res.json()).field);
  // return res.json();

  await new Promise((r) => setTimeout(r, 500));
  return {
    token: `stub.${Math.random().toString(36).slice(2)}`,
    user: {
      id: `u-${Math.random().toString(36).slice(2, 8)}`,
      username: usernameFrom(input.displayName, input.email),
      displayName: input.displayName.trim(),
      email: input.email.trim(),
    },
  };
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  // const res = await authFetch("/auth/login", { method: "POST", body: JSON.stringify(input) });
  // if (res.status === 401) throw new AuthError("That email and password do not match.", "password");
  // if (!res.ok) throw new AuthError("Could not sign you in. Try again.");
  // return res.json();

  await new Promise((r) => setTimeout(r, 500));
  const handle = input.email.split("@")[0] ?? "player";
  return {
    token: `stub.${Math.random().toString(36).slice(2)}`,
    user: {
      id: `u-${Math.random().toString(36).slice(2, 8)}`,
      username: handle.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20),
      displayName: handle.charAt(0).toUpperCase() + handle.slice(1),
      email: input.email.trim(),
    },
  };
}

export async function logout(): Promise<void> {
  // await authFetch("/auth/logout", { method: "POST" });   // optional, if tokens are revoked server side
  clearToken();
}

export async function me(): Promise<AuthResponse["user"] | null> {
  // const res = await authFetch("/auth/me");
  // if (res.status === 401) return null;
  // return res.json();

  return null;
}
