import { request } from './client';
import type { Paged } from './types';

export type TaskStatus = 'Todo' | 'InProgress' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High';
export type TaskSortBy = 'CreatedAt' | 'DueDate' | 'Priority';

export const taskStatuses: TaskStatus[] = ['Todo', 'InProgress', 'Done'];
export const taskPriorities: TaskPriority[] = ['Low', 'Medium', 'High'];

export const statusLabels: Record<TaskStatus, string> = {
  Todo: 'Todo',
  InProgress: 'In Progress',
  Done: 'Done',
};

export type Task = {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeUserId: string | null;
  createdAt: string;
  dueDate: string | null;
};

/** dueDate is "YYYY-MM-DD" or ""; assigneeUserId is a user id or "" for none. */
export type TaskFormValues = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeUserId: string;
  dueDate: string;
};

export type TaskFilters = {
  status: TaskStatus | '';
  priority: TaskPriority | '';
  assigneeUserId: string;
  search: string;
  sortBy: TaskSortBy;
  descending: boolean;
  page: number;
  pageSize: number;
};

const toIso = (date: string) => (date ? new Date(`${date}T23:59:59`).toISOString() : null);

export function getTasks(projectId: string, f: TaskFilters) {
  const params = new URLSearchParams({
    sortBy: f.sortBy,
    descending: String(f.descending),
    page: String(f.page),
    pageSize: String(f.pageSize),
  });
  if (f.status) params.set('status', f.status);
  if (f.priority) params.set('priority', f.priority);
  if (f.assigneeUserId) params.set('assigneeUserId', f.assigneeUserId);
  if (f.search) params.set('search', f.search);
  return request<Paged<Task>>(`/api/projects/${projectId}/tasks?${params}`);
}

export const createTask = (projectId: string, v: TaskFormValues) =>
  request<Task>(`/api/projects/${projectId}/tasks`, {
    method: 'POST',
    body: JSON.stringify({
      title: v.title,
      description: v.description || null,
      priority: v.priority,
      assigneeUserId: v.assigneeUserId || null,
      dueDate: toIso(v.dueDate),
    }),
  });

type UpdateFields = Pick<TaskFormValues, 'title' | 'description' | 'status' | 'priority' | 'dueDate'>;

export const updateTask = (id: string, v: UpdateFields) =>
  request<Task>(`/api/tasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: v.title,
      description: v.description || null,
      status: v.status,
      priority: v.priority,
      dueDate: toIso(v.dueDate),
    }),
  });

export const assignTask = (id: string, assigneeUserId: string | null) =>
  request<Task>(`/api/tasks/${id}/assignee`, {
    method: 'PUT',
    body: JSON.stringify({ assigneeUserId }),
  });

export const deleteTask = (id: string) => request<void>(`/api/tasks/${id}`, { method: 'DELETE' });