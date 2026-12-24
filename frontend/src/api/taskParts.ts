import { del, post, put, request } from './client';

export type PlanStep = {
  id: string;
  title: string;
  isDone: boolean;
  completedAt: string | null;
  canComplete: boolean;
  canReopen: boolean;
  steps: PlanStep[];
};

export type Plan = { done: number; total: number; steps: PlanStep[] };

const plan = (taskId: string) => `/api/tasks/${taskId}/plan`;

export const getPlan = (taskId: string) => request<Plan>(plan(taskId));
export const addPlanStep = (taskId: string, title: string, parentStepId: string | null) =>
  post<Plan>(`${plan(taskId)}/steps`, { title, parentStepId });
export const renamePlanStep = (taskId: string, stepId: string, title: string) =>
  put<Plan>(`${plan(taskId)}/steps/${stepId}`, { title });
export const setPlanStepDone = (taskId: string, stepId: string, isDone: boolean) =>
  put<Plan>(`${plan(taskId)}/steps/${stepId}/done`, { isDone });
export const movePlanStep = (taskId: string, stepId: string, up: boolean) =>
  post<Plan>(`${plan(taskId)}/steps/${stepId}/move`, { up });
export const deletePlanStep = (taskId: string, stepId: string) =>
  del<Plan>(`${plan(taskId)}/steps/${stepId}`);

export type ChecklistItem = { id: string; text: string; isDone: boolean };

const checklist = (taskId: string) => `/api/tasks/${taskId}/checklist`;

export const getChecklist = (taskId: string) => request<ChecklistItem[]>(checklist(taskId));
export const addChecklistItem = (taskId: string, text: string) =>
  post<ChecklistItem>(checklist(taskId), { text });
export const updateChecklistItem = (taskId: string, item: ChecklistItem) =>
  put<ChecklistItem>(`${checklist(taskId)}/${item.id}`, { text: item.text, isDone: item.isDone });
export const deleteChecklistItem = (taskId: string, id: string) => del(`${checklist(taskId)}/${id}`);
