import { request } from './client';
import type { Role } from './workspaces';

export type Member = {
  userId: string;
  email: string;
  displayName: string;
  role: Role;
  joinedAt: string;
};

export const getMembers = (workspaceId: string) =>
  request<Member[]>(`/api/workspaces/${workspaceId}/members`);

export const addMember = (workspaceId: string, email: string) =>
  request<Member>(`/api/workspaces/${workspaceId}/members`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

export const removeMember = (workspaceId: string, userId: string) =>
  request<void>(`/api/workspaces/${workspaceId}/members/${userId}`, { method: 'DELETE' });