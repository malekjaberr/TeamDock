import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

/** Refetches every view that shows tasks of this project. */
export function useTaskRefresh(projectId: string) {
  const queryClient = useQueryClient();
  return useCallback(() => {
    for (const key of [['tasks', projectId], ['task'], ['project-summary', projectId], ['my-tasks'], ['calendar']]) {
      queryClient.invalidateQueries({ queryKey: key });
    }
  }, [queryClient, projectId]);
}
