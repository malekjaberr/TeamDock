import { endOfDayIso } from '../lib/dates';
import { t } from '../lib/i18n';
import { del, patch, post, put, request } from './client';
import type { Label } from './labels';
import type { Paged } from './types';

export type TaskStatus = 'Todo' | 'InProgress' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High';
export type TaskSortBy = 'CreatedAt' | 'DueDate' | 'Priority';

export const taskStatuses: TaskStatus[] = ['Todo', 'InProgress', 'Done'];
export const taskPriorities: TaskPriority[] = ['Low', 'Medium', 'High'];

export const statusLabels: Record<TaskStatus, string> = {
  Todo: t('To do'),
  InProgress: t('In progress'),
  Done: t('Done'),
};

export const priorityLabels: Record<TaskPriority, string> = { Low: t('Low'), Medium: t('Medium'), High: t('High') };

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
  labels: Label[];
  planDone: number;
  planTotal: number;
  checklistDone: number;
  checklistTotal: number;
  commentCount: number;
};

/** dueDate is "YYYY-MM-DD" or "". */
export type TaskFields = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
};

/** assigneeUserId is a user id or "" for none. */
export type NewTask = Omit<TaskFields, 'status'> & { assigneeUserId: string };

export type TaskFilters = {
  status: TaskStatus | '';
  priority: TaskPriority | '';
  assigneeUserId: string;
  labelId: string;
  search: string;
  sortBy: TaskSortBy;
  descending: boolean;
  page: number;
  pageSize: number;
};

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
  if (f.labelId) params.set('labelId', f.labelId);
  if (f.search) params.set('search', f.search);
  return request<Paged<Task>>(`/api/projects/${projectId}/tasks?${params}`);
}

export const getTask = (id: string) => request<Task>(`/api/tasks/${id}`);

export const createTask = (projectId: string, v: NewTask) =>
  post<Task>(`/api/projects/${projectId}/tasks`, {
    title: v.title,
    description: v.description || null,
    priority: v.priority,
    assigneeUserId: v.assigneeUserId || null,
    dueDate: endOfDayIso(v.dueDate),
  });

/** Sends only what changed, so a teammate's edit of another field is never undone. */
export const updateTask = (id: string, { dueDate, ...changes }: Partial<TaskFields>) =>
  patch<Task>(`/api/tasks/${id}`, {
    ...changes,
    ...(dueDate === undefined ? {} : { dueDate: endOfDayIso(dueDate), clearDueDate: dueDate === '' }),
  });

export const assignTask = (id: string, assigneeUserId: string | null) =>
  put<Task>(`/api/tasks/${id}/assignee`, { assigneeUserId });

export const setTaskLabels = (id: string, labelIds: string[]) =>
  put<Task>(`/api/tasks/${id}/labels`, { labelIds });

export const deleteTask = (id: string) => del(`/api/tasks/${id}`);
