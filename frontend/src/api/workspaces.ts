import { request } from './client';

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
  request<Workspace>('/api/workspaces', {
    method: 'POST',
    body: JSON.stringify({ name, description: description || null }),
  });

export const updateWorkspace = (id: string, name: string, description: string) =>
  request<Workspace>(`/api/workspaces/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name, description: description || null }),
  });

export const archiveWorkspace = (id: string) =>
  request<Workspace>(`/api/workspaces/${id}/archive`, { method: 'POST' });