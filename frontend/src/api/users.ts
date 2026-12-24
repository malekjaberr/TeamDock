import { post, put, request } from './client';

export type Profile = {
  userId: string;
  email: string;
  displayName: string;
  emailConfirmed: boolean;
  /** False when this server is not set up to send email. */
  emailEnabled: boolean;
};

export type ChangePasswordResponse = {
  accessToken: string;
  expiresAtUtc: string;
  refreshToken: string;
};

export const getProfile = () => request<Profile>('/api/users/me');

export const updateProfile = (displayName: string) => put<Profile>('/api/users/me', { displayName });

export const changePassword = (currentPassword: string, newPassword: string) =>
  post<ChangePasswordResponse>('/api/users/me/password', { currentPassword, newPassword });

export const sendEmailConfirmation = () => post<void>('/api/users/me/email-confirmation');
