import { del, post, request } from './client';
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

export type InviteTarget = { email: string } | { userId: string };

export type Invitation = {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
  isExpired: boolean;
  /** Returned once, when the invitation is created. */
  link: string | null;
};

export type MyInvitation = { id: string; workspaceName: string; invitedBy: string; expiresAt: string };

export const getMembers = (workspaceId: string) =>
  request<Member[]>(`/api/workspaces/${workspaceId}/members`);

export const getMemberCandidates = (workspaceId: string, search: string) =>
  request<MemberCandidate[]>(
    `/api/workspaces/${workspaceId}/member-candidates${search ? `?search=${encodeURIComponent(search)}` : ''}`,
  );

export const removeMember = (workspaceId: string, userId: string) =>
  del(`/api/workspaces/${workspaceId}/members/${userId}`);

export const getInvitations = (workspaceId: string) =>
  request<Invitation[]>(`/api/workspaces/${workspaceId}/invitations`);

export const inviteMember = (workspaceId: string, target: InviteTarget) =>
  post<Invitation>(`/api/workspaces/${workspaceId}/invitations`, target);

export const revokeInvitation = (workspaceId: string, id: string) =>
  del(`/api/workspaces/${workspaceId}/invitations/${id}`);

export const getMyInvitations = (token: string | null) =>
  post<MyInvitation[]>('/api/invitations/search', { token });

export const respondToInvitation = (id: string, accept: boolean, token: string | null) =>
  post<{ workspaceId: string | null }>(`/api/invitations/${id}/respond`, { accept, token });
