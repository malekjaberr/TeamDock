import { post, put, request } from './client';
import type { Paged } from './types';

export type NotificationType =
  | 'TaskAssigned' | 'CommentAdded' | 'TaskStatusChanged' | 'Mentioned' | 'WorkspaceMembership';

export type AppNotification = {
  id: string;
  type: NotificationType;
  message: string;
  workspaceId: string;
  projectId: string | null;
  taskId: string | null;
  createdAt: string;
  isRead: boolean;
};

export type NotificationPreference = { type: NotificationType; inApp: boolean; email: boolean };

export const getNotifications = (unreadOnly: boolean, page: number, pageSize: number) =>
  request<Paged<AppNotification>>(
    `/api/notifications?unreadOnly=${unreadOnly}&page=${page}&pageSize=${pageSize}`,
  );

export const getUnreadCount = () => request<{ count: number }>('/api/notifications/unread-count');
export const markRead = (id: string) => post<void>(`/api/notifications/${id}/read`);
export const markAllRead = () => post<void>('/api/notifications/read-all');
export const getPreferences = () => request<NotificationPreference[]>('/api/notifications/preferences');
export const updatePreferences = (preferences: NotificationPreference[]) =>
  put<void>('/api/notifications/preferences', { preferences });

export type CalendarItem = {
  kind: 'Task' | 'Project';
  id: string;
  title: string;
  date: string;
  projectId: string;
  projectName: string;
  workspaceName: string;
  status: string;
  priority: string | null;
  isDone: boolean;
  isMine: boolean;
};

export function getCalendar(from: Date, to: Date, workspaceId: string, onlyMine: boolean) {
  const params = new URLSearchParams({
    from: from.toISOString(), to: to.toISOString(), onlyMine: String(onlyMine),
  });
  if (workspaceId) params.set('workspaceId', workspaceId);
  return request<CalendarItem[]>(`/api/calendar?${params}`);
}

export type SearchHit = {
  id: string;
  title: string;
  context: string | null;
  workspaceId: string;
  projectId: string | null;
  taskId: string | null;
};

export type SearchGroup = 'workspaces' | 'projects' | 'tasks' | 'comments' | 'files';
export type SearchResponse = Record<SearchGroup, SearchHit[]>;

export const search = (q: string) => request<SearchResponse>(`/api/search?q=${encodeURIComponent(q)}`);
