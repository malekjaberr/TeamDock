import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bannerMessage } from '../../api/fieldErrors';
import { addChecklistItem, deleteChecklistItem, getChecklist, updateChecklistItem } from '../../api/taskParts';
import type { ChecklistItem } from '../../api/taskParts';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import ErrorState from '../ui/ErrorState';
import IconButton from '../ui/IconButton';
import { SkeletonRows } from '../ui/Skeleton';
import AddLine from './AddLine';
import { useTaskRefresh } from './useTaskRefresh';
import { t } from '../../lib/i18n';

export default function ChecklistSection({ taskId, projectId, frozen }: { taskId: string; projectId: string; frozen: boolean }) {
  const queryClient = useQueryClient();
  const refreshTasks = useTaskRefresh(projectId);
  const [starting, setStarting] = useState(false);
  const key = ['checklist', taskId];

  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: key, queryFn: () => getChecklist(taskId) });
  const onSettled = () => {
    refreshTasks();
    return queryClient.invalidateQueries({ queryKey: key });
  };

  const add = useMutation({ mutationFn: (text: string) => addChecklistItem(taskId, text), onSettled });
  const remove = useMutation({ mutationFn: (id: string) => deleteChecklistItem(taskId, id), onSettled });
  const update = useMutation({
    mutationFn: (item: ChecklistItem) => updateChecklistItem(taskId, item),
    onMutate: (item) => queryClient.setQueryData<ChecklistItem[]>(key, (items) => items?.map((i) => (i.id === item.id ? item : i))),
    onSettled,
  });
  const failure = add.error ?? update.error ?? remove.error;

  return (
    <section aria-label={t('Checklist')} className="flex flex-col gap-3">
      {isPending && <SkeletonRows rows={1} className="h-9" />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {failure && <Alert>{bannerMessage(failure)}</Alert>}

      {data?.length === 0 && !starting && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-fg-muted">{frozen ? t('No checklist.') : t('Small reminders, in any order.')}</p>
          {!frozen && <Button variant="secondary" size="sm" icon="check" onClick={() => setStarting(true)}>{t('Add a checklist')}</Button>}
        </div>
      )}
      {!!data?.length && (
        <ul>
          {data.map((i) => (
            <li key={i.id} className="group flex min-h-9 items-center gap-1 rounded-control pe-1 hover:bg-raised">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-2 py-1.5">
                <input
                  type="checkbox" className="size-4.5 shrink-0" checked={i.isDone} disabled={frozen}
                  onChange={(e) => update.mutate({ ...i, isDone: e.target.checked })}
                />
                <span dir="auto" className={`min-w-0 break-words ${i.isDone ? 'text-fg-muted line-through' : ''}`}>{i.text}</span>
              </label>
              {!frozen && (
                <IconButton
                  icon="close" size="sm" label={t('Remove {0}', i.text)} disabled={remove.isPending}
                  onClick={() => remove.mutate(i.id)}
                  className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {data && !frozen && (data.length > 0 || starting) && (
        <AddLine autoFocus={starting} label={t('New checklist item')} placeholder={t('Add an item')} loading={add.isPending} onAdd={add.mutateAsync} />
      )}
    </section>
  );
}
