import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getTasks, statusLabels, taskStatuses } from '../../api/tasks';
import type { Task, TaskSortBy, TaskStatus } from '../../api/tasks';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import LabelChip from '../ui/LabelChip';
import Pagination from '../ui/Pagination';
import Select from '../ui/Select';
import { SkeletonRows } from '../ui/Skeleton';
import StepBar from '../roadmap/StepBar';
import type { BoardFilters } from './TaskBoard';
import { ChecklistCount, CommentCount, DueDate, PriorityBadge } from './taskDisplay';
import { t } from '../../lib/i18n';

const sorts = {
  newest: { label: t('Newest first'), sortBy: 'CreatedAt', descending: true },
  oldest: { label: t('Oldest first'), sortBy: 'CreatedAt', descending: false },
  due: { label: t('Due date'), sortBy: 'DueDate', descending: false },
  priority: { label: t('Priority'), sortBy: 'Priority', descending: true },
} as const satisfies Record<string, { label: string; sortBy: TaskSortBy; descending: boolean }>;

export default function TaskList({ projectId, filters, nameOf, onOpen }: {
  projectId: string;
  filters: BoardFilters;
  nameOf: (id: string | null) => string | null;
  onOpen: (task: Task) => void;
}) {
  const [status, setStatus] = useState<TaskStatus | ''>('');
  const [sort, setSort] = useState<keyof typeof sorts>('newest');
  const [page, setPage] = useState(1);
  const { sortBy, descending } = sorts[sort];

  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['tasks', projectId, 'list', { ...filters, status, sort, page }],
    queryFn: () => getTasks(projectId, { ...filters, status, sortBy, descending, page, pageSize: 20 }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <div className="w-40">
          <Select label={t('Status')} hideLabel value={status} onChange={(e) => { setStatus(e.target.value as TaskStatus | ''); setPage(1); }}>
            <option value="">{t('Any status')}</option>
            {taskStatuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </Select>
        </div>
        <div className="w-40">
          <Select label={t('Sort by')} hideLabel value={sort} onChange={(e) => { setSort(e.target.value as keyof typeof sorts); setPage(1); }}>
            {Object.entries(sorts).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
          </Select>
        </div>
      </div>

      {isPending && <SkeletonRows rows={5} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {data?.items.length === 0 && (
        <EmptyState icon="search" title={t('No tasks match')} text={t('Try another search or clear the filters.')} />
      )}
      {data && data.items.length > 0 && (
        <>
          <ul className={`divide-y divide-line overflow-hidden rounded-panel border border-line bg-panel transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {data.items.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => onOpen(task)}
                  className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-start outline-offset-[-2px] transition-colors hover:bg-raised"
                >
                  <span className="flex min-w-56 flex-1 flex-wrap items-center gap-2">
                    <span dir="auto" className={`font-medium break-words ${task.status === 'Done' ? 'text-fg-muted' : ''}`}>{task.title}</span>
                    {task.labels.map((l) => <LabelChip key={l.id} label={l} />)}
                  </span>
                  {task.planTotal > 0 && <span className="w-28"><StepBar done={task.planDone} total={task.planTotal} /></span>}
                  <CommentCount count={task.commentCount} />
                  <ChecklistCount task={task} />
                  <DueDate date={task.dueDate} status={task.status} />
                  <span className="w-28 truncate text-sm text-fg-muted">{nameOf(task.assigneeUserId) ?? t('Unassigned')}</span>
                  <span className="w-20 text-sm text-fg-muted">{statusLabels[task.status]}</span>
                  <PriorityBadge priority={task.priority} />
                </button>
              </li>
            ))}
          </ul>
          <Pagination data={data} onChange={setPage} />
        </>
      )}
    </div>
  );
}
