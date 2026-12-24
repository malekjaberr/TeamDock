import { publicRequest, toSession } from './client';
import type { LoginResponse } from './client';

export { toSession };

export const login = (email: string, password: string) =>
  publicRequest<LoginResponse>('/api/auth/login', { email, password });

export const register = (displayName: string, email: string, password: string) =>
  publicRequest<{ userId: string }>('/api/auth/register', { displayName, email, password });

export const logout = (refreshToken: string) => publicRequest<void>('/api/auth/logout', { refreshToken });

export const forgotPassword = (email: string) => publicRequest<void>('/api/auth/forgot-password', { email });

export const resetPassword = (token: string, newPassword: string) =>
  publicRequest<void>('/api/auth/reset-password', { token, newPassword });

export const confirmEmail = (token: string) => publicRequest<void>('/api/auth/confirm-email', { token });
