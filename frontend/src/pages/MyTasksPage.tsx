import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getMyTasks } from '../api/myTasks';
import type { MyTask, MyTasksDue } from '../api/myTasks';
import { statusLabels, priorityLabels, taskPriorities, taskStatuses } from '../api/tasks';
import type { TaskPriority, TaskStatus } from '../api/tasks';
import { getWorkspaces } from '../api/workspaces';
import { DueDate, PriorityBadge } from '../components/tasks/taskDisplay';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonStyles';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import Flag from '../components/ui/Flag';
import Input from '../components/ui/Input';
import PageHeader from '../components/ui/PageHeader';
import Pagination from '../components/ui/Pagination';
import Segmented from '../components/ui/Segmented';
import Select from '../components/ui/Select';
import { SkeletonRows } from '../components/ui/Skeleton';
import { addDays, isPast } from '../lib/dates';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import { rich, t } from '../lib/i18n';

const groups = [
  { key: 'overdue', label: t('Overdue') },
  { key: 'week', label: t('Next 7 days') },
  { key: 'later', label: t('Later') },
  { key: 'none', label: t('No due date') },
  { key: 'done', label: t('Done') },
] as const;

function groupOf(task: MyTask): (typeof groups)[number]['key'] {
  if (task.status === 'Done') return 'done';
  if (!task.dueDate) return 'none';
  if (isPast(task.dueDate)) return 'overdue';
  return new Date(task.dueDate) < addDays(new Date(), 8) ? 'week' : 'later';
}

const initial = {
  status: '' as TaskStatus | '',
  priority: '' as TaskPriority | '',
  workspaceId: '',
  due: '' as MyTasksDue | '',
  includeCompleted: false,
  includeArchived: false,
};

export default function MyTasksPage() {
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(1);

  const search = useDebouncedValue(searchText.trim());
  const filtersActive = search !== '' || JSON.stringify(filters) !== JSON.stringify(initial);
  const change = (v: Partial<typeof initial>) => { setFilters((f) => ({ ...f, ...v })); setPage(1); };

  const workspaces = useQuery({ queryKey: ['workspaces'], queryFn: getWorkspaces });
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['my-tasks', { ...filters, search, page }],
    queryFn: () => getMyTasks({ ...filters, search, page, pageSize: 20 }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="flex max-w-5xl flex-col gap-5">
      <PageHeader title={t('My tasks')} lead={t('Everything assigned to you, in all your workspaces.')} />

      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label={t('Due')}
          options={[['', t('All')], ['Overdue', t('Overdue')], ['ThisWeek', t('Next 7 days')]]}
          value={filters.due}
          onChange={(due) => change({ due })}
        />
        <div className="w-full sm:w-52">
          <Input
            label={t('Search tasks')} hideLabel type="search" placeholder={t('Search tasks')} maxLength={100}
            value={searchText} onChange={(e) => { setSearchText(e.target.value); setPage(1); }}
          />
        </div>
        <div className="w-44">
          <Select label={t('Workspace')} hideLabel value={filters.workspaceId} onChange={(e) => change({ workspaceId: e.target.value })}>
            <option value="">{t('All workspaces')}</option>
            {workspaces.data?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </Select>
        </div>
        <div className="w-36">
          <Select label={t('Priority')} hideLabel value={filters.priority} onChange={(e) => change({ priority: e.target.value as TaskPriority | '' })}>
            <option value="">{t('Any priority')}</option>
            {taskPriorities.map((p) => <option key={p} value={p}>{priorityLabels[p]}</option>)}
          </Select>
        </div>
        <div className="w-36">
          <Select label={t('Status')} hideLabel value={filters.status} onChange={(e) => change({ status: e.target.value as TaskStatus | '' })}>
            <option value="">{t('Any status')}</option>
            {taskStatuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </Select>
        </div>
        <label className="flex min-h-10 items-center gap-2 text-fg-muted">
          <input type="checkbox" className="size-4" checked={filters.includeCompleted} onChange={(e) => change({ includeCompleted: e.target.checked })} />
          {t('Show done')}
        </label>
        <label className="flex min-h-10 items-center gap-2 text-fg-muted">
          <input type="checkbox" className="size-4" checked={filters.includeArchived} onChange={(e) => change({ includeArchived: e.target.checked })} />
          {t('Show archived')}
        </label>
      </div>

      {isPending && <SkeletonRows rows={5} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {data?.items.length === 0 && (filtersActive ? (
        <EmptyState
          icon="search" title={t('No tasks match')} text={t('Try another search or clear the filters.')}
          action={<Button variant="secondary" onClick={() => { setSearchText(''); change(initial); }}>{t('Clear filters')}</Button>}
        />
      ) : (
        <EmptyState
          icon="tasks" title={t('Nothing assigned to you')} text={t('Tasks appear here as soon as someone assigns them to you.')}
          action={<Link to="/app" className={buttonClass('secondary')}>{t('Go to your workspaces')}</Link>}
        />
      ))}

      {data && data.items.length > 0 && (
        <>
          <div className={`flex flex-col gap-6 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {groups.map(({ key, label }) => {
              const tasks = data.items.filter((task) => groupOf(task) === key);
              if (!tasks.length) return null;
              return (
                <section key={key} aria-label={label} className="flex flex-col gap-2">
                  <h2 className={`font-semibold ${key === 'overdue' ? 'text-brand-text' : ''}`}>
                    {label} <span className="font-normal text-fg-muted">{tasks.length}</span>
                  </h2>
                  <ul className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-panel">
                    {tasks.map((task) => (
                      <li key={task.id}>
                        <Link
                          to={`/app/projects/${task.projectId}?task=${task.id}`}
                          className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 outline-offset-[-2px] transition-colors hover:bg-raised"
                        >
                          <Flag id={task.workspaceId} size={22} />
                          <span className="min-w-48 flex-1">
                            <span dir="auto" className={`block font-medium break-words ${task.status === 'Done' ? 'text-fg-muted' : ''}`}>{task.title}</span>
                            <span className="block text-sm text-fg-muted">{rich('{0} in {1}', <bdi>{task.projectName}</bdi>, <bdi>{task.workspaceName}</bdi>)}</span>
                          </span>
                          <DueDate date={task.dueDate} status={task.status} />
                          {task.isFrozen && <Badge tone="accent">{t('Read-only')}</Badge>}
                          <span className="w-20 text-sm text-fg-muted">{statusLabels[task.status]}</span>
                          <PriorityBadge priority={task.priority} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          <Pagination data={data} onChange={setPage} />
        </>
      )}
    </div>
  );
}
