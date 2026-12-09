import { request } from './client';

export type ChangePasswordResponse = {
  accessToken: string;
  expiresAtUtc: string;
};

export const changePassword = (currentPassword: string, newPassword: string) =>
  request<ChangePasswordResponse>('/api/users/me/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });