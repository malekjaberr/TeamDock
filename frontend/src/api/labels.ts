import { del, post, put, request } from './client';

export const labelColors = ['Red', 'Amber', 'Green', 'Teal', 'Blue', 'Purple', 'Pink', 'Gray'] as const;
export type LabelColor = (typeof labelColors)[number];

export type Label = { id: string; name: string; color: LabelColor };

export const labelHex: Record<LabelColor, string> = {
  Red: '#e5484d', Amber: '#e2a336', Green: '#46a758', Teal: '#12a594',
  Blue: '#3e8ef0', Purple: '#8e6fe0', Pink: '#dd5ba0', Gray: '#8496a8',
};

export const getLabels = (workspaceId: string) => request<Label[]>(`/api/workspaces/${workspaceId}/labels`);

export const createLabel = (workspaceId: string, name: string, color: LabelColor) =>
  post<Label>(`/api/workspaces/${workspaceId}/labels`, { name, color });

export const updateLabel = (workspaceId: string, id: string, name: string, color: LabelColor) =>
  put<Label>(`/api/workspaces/${workspaceId}/labels/${id}`, { name, color });

export const deleteLabel = (workspaceId: string, id: string) =>
  del(`/api/workspaces/${workspaceId}/labels/${id}`);
