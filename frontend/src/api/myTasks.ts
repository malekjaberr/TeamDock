import { request } from './client';
import type { TaskPriority, TaskStatus } from './tasks';
import type { Paged } from './types';

export type MyTask = {
  id: string;
  projectId: string;
  projectName: string;
  workspaceId: string;
  workspaceName: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  isFrozen: boolean;
  planDone: number;
  planTotal: number;
  commentCount: number;
};

export type MyTasksDue = 'Overdue' | 'ThisWeek';

export type MyTasksFilters = {
  status: TaskStatus | '';
  priority: TaskPriority | '';
  workspaceId: string;
  search: string;
  due: MyTasksDue | '';
  includeCompleted: boolean;
  includeArchived: boolean;
  page: number;
  pageSize: number;
};

export function getMyTasks(f: MyTasksFilters) {
  const params = new URLSearchParams({
    includeCompleted: String(f.includeCompleted),
    includeArchived: String(f.includeArchived),
    page: String(f.page),
    pageSize: String(f.pageSize),
  });
  if (f.status) params.set('status', f.status);
  if (f.priority) params.set('priority', f.priority);
  if (f.workspaceId) params.set('workspaceId', f.workspaceId);
  if (f.search) params.set('search', f.search);
  if (f.due) params.set('due', f.due);
  return request<Paged<MyTask>>(`/api/users/me/tasks?${params}`);
}