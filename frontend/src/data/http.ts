const TOKEN_KEY = 'pattern-battle:token';
const API_BASE = import.meta.env.VITE_API_BASE ?? '/api';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);
export class ApiError extends Error {
  status: number;
  field?: string;
  constructor(message: string, status: number, field?: string) { super(message); this.status = status; this.field = field; }
}
export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
      signal: init.signal ?? AbortSignal.timeout(15000),
    });
  } catch {
    window.dispatchEvent(new Event('pattern-battle:offline'));
    throw new ApiError('Cannot reach the backend. Check that the local API is running.', 0);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: 'The request failed.' }));
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      clearToken();
      window.dispatchEvent(new Event('pattern-battle:unauthorized'));
    }
    throw new ApiError(body.message, response.status, body.field);
  }
  return response.status === 204 ? undefined as T : response.json();
}
