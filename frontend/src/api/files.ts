import { del, post, put, request, requestBlob } from './client';

export const MAX_FILE_MB = 10;
export const acceptedFiles = '.pdf,.png,.jpg,.jpeg,.gif,.webp,.docx,.xlsx,.pptx,.zip,.txt,.md,.csv';

export type Folder = { id: string; name: string; parentFolderId: string | null };

export type ProjectFile = {
  id: string;
  name: string;
  folderId: string | null;
  contentType: string;
  size: number;
  uploadedByUserId: string | null;
  uploadedBy: string;
  createdAt: string;
};

export type FolderContents = { folders: Folder[]; files: ProjectFile[]; usedBytes: number; quotaBytes: number };

const base = (projectId: string) => `/api/projects/${projectId}`;

export const getFiles = (projectId: string, folderId: string | null) =>
  request<FolderContents>(`${base(projectId)}/files${folderId ? `?folderId=${folderId}` : ''}`);

export function uploadFile(projectId: string, folderId: string | null, file: File) {
  const form = new FormData();
  form.append('file', file);
  if (folderId) form.append('folderId', folderId);
  return request<ProjectFile>(`${base(projectId)}/files`, { method: 'POST', body: form });
}

export async function downloadFile(projectId: string, file: ProjectFile) {
  const url = URL.createObjectURL(await requestBlob(`${base(projectId)}/files/${file.id}/content`));
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const updateFile = (projectId: string, id: string, name: string, folderId: string | null) =>
  put<void>(`${base(projectId)}/files/${id}`, { name, folderId });

export const deleteFile = (projectId: string, id: string) => del(`${base(projectId)}/files/${id}`);

export const createFolder = (projectId: string, name: string, parentFolderId: string | null) =>
  post<Folder>(`${base(projectId)}/folders`, { name, parentFolderId });

export const updateFolder = (projectId: string, id: string, name: string, parentFolderId: string | null) =>
  put<Folder>(`${base(projectId)}/folders/${id}`, { name, parentFolderId });

export const deleteFolder = (projectId: string, id: string) => del(`${base(projectId)}/folders/${id}`);
