import { request } from './client';
import type { Paged } from './types';

export type ProjectStatus = 'Planning' | 'Active' | 'Completed';
export const projectStatuses: ProjectStatus[] = ['Planning', 'Active', 'Completed'];

export type Project = {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  deadline: string | null;
  createdAt: string;
  isArchived: boolean;
};

/** deadline is a "YYYY-MM-DD" value from a date input, or "" for none. */
export type ProjectInput = {
  name: string;
  description: string;
  status: ProjectStatus;
  deadline: string;
};

export type ProjectFilters = {
  status: ProjectStatus | '';
  search: string;
  includeArchived: boolean;
  page: number;
  pageSize: number;
};

function toBody(input: ProjectInput) {
  return JSON.stringify({
    name: input.name,
    description: input.description || null,
    status: input.status,
    deadline: input.deadline ? new Date(`${input.deadline}T23:59:59`).toISOString() : null,
  });
}

export function getProjects(workspaceId: string, f: ProjectFilters) {
  const params = new URLSearchParams({
    page: String(f.page),
    pageSize: String(f.pageSize),
    includeArchived: String(f.includeArchived),
  });
  if (f.status) params.set('status', f.status);
  if (f.search) params.set('search', f.search);
  return request<Paged<Project>>(`/api/workspaces/${workspaceId}/projects?${params}`);
}

export const getProject = (id: string) => request<Project>(`/api/projects/${id}`);

export const createProject = (workspaceId: string, input: ProjectInput) =>
  request<Project>(`/api/workspaces/${workspaceId}/projects`, {
    method: 'POST',
    body: toBody(input),
  });

export const updateProject = (id: string, input: ProjectInput) =>
  request<Project>(`/api/projects/${id}`, { method: 'PUT', body: toBody(input) });

export const archiveProject = (id: string) =>
  request<Project>(`/api/projects/${id}/archive`, { method: 'POST' });

export type ProjectSummary = {
  totalTasks: number;
  todo: number;
  inProgress: number;
  done: number;
  completionPercent: number;
  overdue: number;
  dueSoon: number;
  unassignedOpen: number;
};

export const getProjectSummary = (id: string) =>
  request<ProjectSummary>(`/api/projects/${id}/summary`);