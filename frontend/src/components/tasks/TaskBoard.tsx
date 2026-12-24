import { useState } from 'react';
import { useMutation, useQueries } from '@tanstack/react-query';
import { bannerMessage } from '../../api/fieldErrors';
import { getTasks, statusLabels, taskStatuses, updateTask } from '../../api/tasks';
import type { Task, TaskFilters, TaskStatus } from '../../api/tasks';
import Alert from '../ui/Alert';
import Avatar from '../ui/Avatar';
import ErrorState from '../ui/ErrorState';
import IconButton from '../ui/IconButton';
import LabelChip from '../ui/LabelChip';
import { SkeletonRows } from '../ui/Skeleton';
import StepBar from '../roadmap/StepBar';
import QuickAdd from './QuickAdd';
import { ChecklistCount, CommentCount, DueDate, PriorityBadge } from './taskDisplay';
import { useTaskRefresh } from './useTaskRefresh';
import { t } from '../../lib/i18n';

const next: Record<TaskStatus, { to: TaskStatus; label: string }> = {
  Todo: { to: 'InProgress', label: t('Start') },
  InProgress: { to: 'Done', label: t('Mark as done') },
  Done: { to: 'InProgress', label: t('Reopen') },
};

const mark: Record<TaskStatus, string> = { Todo: 'border-line-strong', InProgress: 'border-info-text', Done: 'border-ok-text' };

export type BoardFilters = Pick<TaskFilters, 'priority' | 'assigneeUserId' | 'labelId' | 'search'>;

export default function TaskBoard({ projectId, filters, filtersActive, frozen, nameOf, onOpen }: {
  projectId: string;
  filters: BoardFilters;
  filtersActive: boolean;
  frozen: boolean;
  nameOf: (id: string | null) => string | null;
  onOpen: (task: Task) => void;
}) {
  const refresh = useTaskRefresh(projectId);
  const [over, setOver] = useState<TaskStatus | null>(null);
  const [dragged, setDragged] = useState<Task | null>(null);

  const columns = useQueries({
    queries: taskStatuses.map((status) => ({
      queryKey: ['tasks', projectId, 'board', status, filters],
      queryFn: () => getTasks(projectId, {
        ...filters, status, sortBy: 'Priority' as const, descending: true, page: 1, pageSize: 50,
      }),
    })),
  });

  const move = useMutation({
    mutationFn: ({ task, to }: { task: Task; to: TaskStatus }) => updateTask(task.id, { status: to }),
    onSettled: refresh,
  });

  function drop(to: TaskStatus) {
    if (dragged && dragged.status !== to) move.mutate({ task: dragged, to });
    setDragged(null);
    setOver(null);
  }

  return (
    <div className="flex flex-col gap-3">
      {move.error && <Alert>{bannerMessage(move.error)}</Alert>}
      <div className="grid items-start gap-4 lg:grid-cols-3">
        {taskStatuses.map((status, i) => {
          const { data, isPending, isError, error, refetch } = columns[i];
          return (
            <section
              key={status}
              aria-label={statusLabels[status]}
              onDragOver={(e) => { if (dragged) { e.preventDefault(); setOver(status); } }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null); }}
              onDrop={(e) => { e.preventDefault(); drop(status); }}
              className={`flex min-w-0 flex-col gap-2 rounded-panel border-t-3 p-2 transition-colors lg:min-h-96 ${mark[status]} ${
                over === status && dragged?.status !== status ? 'bg-line' : 'bg-raised/50'
              }`}
            >
              <h3 className="flex items-center justify-between gap-2 px-2 py-1 font-display font-semibold">
                {statusLabels[status]}
                <span className="font-sans font-normal text-fg-muted">{data?.totalCount}</span>
              </h3>

              {isPending && <SkeletonRows rows={2} className="h-24" />}
              {isError && <ErrorState error={error} onRetry={() => refetch()} />}
              {data?.items.length === 0 && (
                <p className="px-2 py-6 text-center text-sm text-fg-muted">
                  {filtersActive ? t('No tasks match the filters.') : t('No tasks.')}
                </p>
              )}

              {data?.items.map((task) => {
                const assignee = nameOf(task.assigneeUserId);
                const moving = move.isPending && move.variables.task.id === task.id;
                return (
                  <article
                    key={task.id}
                    draggable={!frozen}
                    onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', task.title); setDragged(task); }}
                    onDragEnd={() => { setDragged(null); setOver(null); }}
                    className={`group relative flex flex-col gap-2 rounded-control border border-line bg-panel p-3 transition-colors hover:border-line-strong ${
                      moving || dragged?.id === task.id ? 'opacity-50' : ''
                    }`}
                  >
                    {task.labels.length > 0 && (
                      <div className="flex flex-wrap gap-1">{task.labels.map((l) => <LabelChip key={l.id} label={l} />)}</div>
                    )}
                    {/* The button covers the card, so the whole card is clickable but reads as one link. */}
                    <button type="button" onClick={() => onOpen(task)} className="text-start before:absolute before:inset-0 before:rounded-control">
                      <span dir="auto" className={`line-clamp-3 font-medium break-words ${task.status === 'Done' ? 'text-fg-muted' : ''}`}>{task.title}</span>
                    </button>
                    {task.planTotal > 0 && <StepBar done={task.planDone} total={task.planTotal} />}
                    <div className="flex min-h-8 items-center gap-x-3">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                        {task.priority !== 'Medium' && <PriorityBadge priority={task.priority} />}
                        <DueDate date={task.dueDate} status={task.status} />
                        <CommentCount count={task.commentCount} />
                        <ChecklistCount task={task} />
                      </div>
                      {!frozen && (
                        <IconButton
                          icon={status === 'Done' ? 'left' : 'chevron'} size="sm"
                          label={`${next[status].label}: ${task.title}`}
                          disabled={move.isPending}
                          onClick={() => move.mutate({ task: task, to: next[status].to })}
                          className="relative z-1"
                        />
                      )}
                      {assignee && <span title={assignee}><Avatar name={assignee} size={26} /><span className="sr-only">{t('Assigned to {0}', assignee)}</span></span>}
                    </div>
                  </article>
                );
              })}

              {status === 'Todo' && !frozen && data && <QuickAdd projectId={projectId} />}
              {data && data.totalCount > data.items.length && (
                <p className="py-2 text-center text-sm text-fg-muted">
                  {t('Showing {0} of {1}. The list shows all.', data.items.length, data.totalCount)}
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
