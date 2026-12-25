import { request } from './http';
export { getToken, setToken, clearToken } from './http';
export { ApiError as AuthError } from './http';
export interface AuthResponse {
  token: string;
  user: { id: string; username: string; displayName: string; email: string | null; guest: boolean; canJudge: boolean };
}
export interface RegisterInput { code: string; displayName: string; email: string; password: string }
export interface LoginInput { email: string; password: string }
export const register = (input: RegisterInput) => request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(input) });
export const login = (input: LoginInput) => request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(input) });
export const guest = () => request<AuthResponse>('/auth/guest', { method: 'POST' });
export const logout = () => request<void>('/auth/logout', { method: 'POST' });
export const me = () => request<AuthResponse['user']>('/auth/me');

export const providers = () => request<{ google: boolean; github: boolean; localMail: boolean; origin?: string }>('/auth/providers');
export const sendCode = (email: string, purpose: 'signup' | 'reset') =>
  request<void>('/auth/code', { method: 'POST', body: JSON.stringify({ email, purpose }) });
export const reset = (email: string, password: string, code: string) =>
  request<void>('/auth/reset', { method: 'POST', body: JSON.stringify({ email, password, code }) });
export const social = (code?: string) => request<AuthResponse>('/auth/social', { method: 'POST', body: JSON.stringify({ code }) });
