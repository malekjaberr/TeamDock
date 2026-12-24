import { del, post, put, request } from './client';
import type { Paged } from './types';

export type TaskComment = {
  id: string;
  taskId: string;
  authorUserId: string;
  authorDisplayName: string;
  content: string;
  createdAt: string;
  updatedAt: string | null;
  mentions: { userId: string; displayName: string }[];
};

export const getComments = (taskId: string, page: number, pageSize: number) =>
  request<Paged<TaskComment>>(`/api/tasks/${taskId}/comments?page=${page}&pageSize=${pageSize}`);

export type ProjectComment = Pick<TaskComment, 'id' | 'taskId' | 'authorDisplayName' | 'content' | 'createdAt' | 'mentions'> & {
  taskTitle: string;
};

export const getProjectComments = (projectId: string, page: number) =>
  request<Paged<ProjectComment>>(`/api/projects/${projectId}/comments?page=${page}&pageSize=20`);

export const createComment = (taskId: string, content: string, mentionedUserIds: string[]) =>
  post<TaskComment>(`/api/tasks/${taskId}/comments`, { content, mentionedUserIds });

export const updateComment = (id: string, content: string, mentionedUserIds: string[]) =>
  put<TaskComment>(`/api/comments/${id}`, { content, mentionedUserIds });

export const deleteComment = (id: string) => del(`/api/comments/${id}`);
