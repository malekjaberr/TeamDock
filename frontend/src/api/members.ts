import { request } from './client';
import type { Role } from './workspaces';

export type Member = {
  userId: string;
  email: string;
  displayName: string;
  role: Role;
  joinedAt: string;
};

export type MemberCandidate = {
  userId: string;
  displayName: string;
  email: string;
  sharedWorkspaces: string[];
  sharedWorkspaceCount: number;
};

export type AddMemberTarget = { email: string } | { userId: string };

export const getMembers = (workspaceId: string) =>
  request<Member[]>(`/api/workspaces/${workspaceId}/members`);

export const getMemberCandidates = (workspaceId: string, search: string) =>
  request<MemberCandidate[]>(
    `/api/workspaces/${workspaceId}/member-candidates${search ? `?search=${encodeURIComponent(search)}` : ''}`,
  );

export const addMember = (workspaceId: string, target: AddMemberTarget) =>
  request<Member>(`/api/workspaces/${workspaceId}/members`, {
    method: 'POST',
    body: JSON.stringify(target),
  });

export const removeMember = (workspaceId: string, userId: string) =>
  request<void>(`/api/workspaces/${workspaceId}/members/${userId}`, { method: 'DELETE' });