import { request } from './client';
import type { Paged } from './types';

export type TaskComment = {
  id: string;
  taskId: string;
  authorUserId: string;
  authorDisplayName: string;
  content: string;
  createdAt: string;
  updatedAt: string | null;
};

export const getComments = (taskId: string, page: number, pageSize: number) =>
  request<Paged<TaskComment>>(`/api/tasks/${taskId}/comments?page=${page}&pageSize=${pageSize}`);

export const createComment = (taskId: string, content: string) =>
  request<TaskComment>(`/api/tasks/${taskId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });

export const updateComment = (id: string, content: string) =>
  request<TaskComment>(`/api/comments/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ content }),
  });

export const deleteComment = (id: string) =>
  request<void>(`/api/comments/${id}`, { method: 'DELETE' });