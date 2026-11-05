import { request } from './http';
export { getToken, setToken, clearToken } from './http';
export { ApiError as AuthError } from './http';
export interface AuthResponse {
  token: string;
  user: { id: string; username: string; displayName: string; email: string | null; guest: boolean };
}
export interface RegisterInput { displayName: string; email: string; password: string }
export interface LoginInput { email: string; password: string }
export const register = (input: RegisterInput) => request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(input) });
export const login = (input: LoginInput) => request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(input) });
export const guest = () => request<AuthResponse>('/auth/guest', { method: 'POST' });
export const logout = () => request<void>('/auth/logout', { method: 'POST' });
export const me = () => request<AuthResponse['user']>('/auth/me');
