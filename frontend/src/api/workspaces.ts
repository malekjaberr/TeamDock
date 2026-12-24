import { post, put, request } from './client';
import type { Paged } from './types';

export type Role = 'Owner' | 'Member';

export type Workspace = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  isArchived: boolean;
  role: Role;
};

export const getWorkspaces = () => request<Workspace[]>('/api/workspaces');

export const getWorkspace = (id: string) => request<Workspace>(`/api/workspaces/${id}`);

export const createWorkspace = (name: string, description: string) =>
  post<Workspace>('/api/workspaces', { name, description: description || null });

export const updateWorkspace = (id: string, name: string, description: string) =>
  put<Workspace>(`/api/workspaces/${id}`, { name, description: description || null });

export const archiveWorkspace = (id: string) => post<Workspace>(`/api/workspaces/${id}/archive`);

export const unarchiveWorkspace = (id: string) => post<Workspace>(`/api/workspaces/${id}/unarchive`);

export const transferOwnership = (id: string, newOwnerUserId: string) =>
  post<void>(`/api/workspaces/${id}/transfer-ownership`, { newOwnerUserId });

export const leaveWorkspace = (id: string) => post<void>(`/api/workspaces/${id}/leave`);

export type WorkspaceStats = {
  workspaceId: string;
  members: number;
  projects: number;
  openTasks: number;
  doneTasks: number;
};

export type Dashboard = { overdue: number; workspaces: WorkspaceStats[] };

export const getDashboard = () => request<Dashboard>('/api/users/me/dashboard');

export type AuditEntry = {
  id: string;
  actorUserId: string | null;
  actorDisplayName: string;
  entityType: string;
  entityId: string;
  entityName: string;
  action: 'Created' | 'Updated' | 'Deleted' | 'Archived' | 'Restored';
  changes: { field: string; oldValue: string | null; newValue: string | null }[];
  createdAt: string;
};

export const getAuditLog = (id: string, entityType: string, actorUserId: string, page: number) => {
  const params = new URLSearchParams({ page: String(page), pageSize: '20' });
  if (entityType) params.set('entityType', entityType);
  if (actorUserId) params.set('actorUserId', actorUserId);
  return request<Paged<AuditEntry>>(`/api/workspaces/${id}/audit-log?${params}`);
};
