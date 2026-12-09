import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getMyTasks } from '../api/myTasks';
import type { MyTask, MyTasksDue } from '../api/myTasks';
import { statusLabels, taskPriorities, taskStatuses } from '../api/tasks';
import type { TaskPriority, TaskStatus } from '../api/tasks';
import { getWorkspaces } from '../api/workspaces';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import Input from '../components/ui/Input';
import Pagination from '../components/ui/Pagination';
import Select from '../components/ui/Select';
import Skeleton from '../components/ui/Skeleton';
import { formatDate } from '../lib/dates';
import { useDebouncedValue } from '../lib/useDebouncedValue';

const PAGE_SIZE = 20;
const DAY_MS = 86_400_000;

type GroupKey = 'overdue' | 'week' | 'later' | 'none' | 'done';

const groups: { key: GroupKey; label: string; tone: string }[] = [
  { key: 'overdue', label: 'Overdue', tone: 'text-brand-400' },
  { key: 'week', label: 'This week', tone: 'text-accent-500' },
  { key: 'later', label: 'Later', tone: 'text-fg-muted' },
  { key: 'none', label: 'No due date', tone: 'text-fg-muted' },
  { key: 'done', label: 'Completed', tone: 'text-fg-muted' },
];

const priorityTone = { High: 'brand', Medium: 'accent', Low: 'neutral' } as const;

function groupOf(task: MyTask, now: number): GroupKey {
  if (task.status === 'Done') return 'done';
  if (!task.dueDate) return 'none';
  const due = new Date(task.dueDate).getTime();
  if (due < now) return 'overdue';
  if (due <= now + 7 * DAY_MS) return 'week';
  return 'later';
}

export default function MyTasksPage() {
  const [searchText, setSearchText] = useState('');
  const [status, setStatus] = useState<TaskStatus | ''>('');
  const [priority, setPriority] = useState<TaskPriority | ''>('');
  const [workspaceId, setWorkspaceId] = useState('');
  const [due, setDue] = useState<MyTasksDue | ''>('');
  const [includeCompleted, setIncludeCompleted] = useState(false);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [page, setPage] = useState(1);

  const search = useDebouncedValue(searchText.trim());
  const filtersActive =
    search !== '' || status !== '' || priority !== '' || workspaceId !== '' ||
    due !== '' || includeCompleted || includeArchived;

  const workspaces = useQuery({ queryKey: ['workspaces'], queryFn: getWorkspaces });

  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['my-tasks', { search, status, priority, workspaceId, due, includeCompleted, includeArchived, page }],
    queryFn: () =>
      getMyTasks({
        search, status, priority, workspaceId, due,
        includeCompleted, includeArchived, page, pageSize: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  function reset<T>(setter: (v: T) => void) {
    return (value: T) => { setter(value); setPage(1); };
  }

  function clearFilters() {
    setSearchText(''); setStatus(''); setPriority(''); setWorkspaceId('');
    setDue(''); setIncludeCompleted(false); setIncludeArchived(false); setPage(1);
  }

  const now = Date.now();
  const grouped = new Map<GroupKey, MyTask[]>();
  data?.items.forEach((t) => {
    const key = groupOf(t, now);
    grouped.set(key, [...(grouped.get(key) ?? []), t]);
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-bold">My tasks</h1>
        <p className="text-fg-muted">Everything assigned to you, across all your workspaces.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Due date">
        {([['', 'All'], ['Overdue', 'Overdue'], ['ThisWeek', 'Due this week']] as const).map(([value, label]) => (
          <button
            key={value}
            aria-pressed={due === value}
            onClick={() => reset(setDue)(value)}
            className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${
              due === value
                ? 'border-brand-500 bg-brand-500 text-white'
                : 'border-ink-700 text-fg-muted hover:text-fg'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-48 flex-1">
          <Input
            label="Search tasks"
            type="search"
            value={searchText}
            maxLength={100}
            onChange={(e) => reset(setSearchText)(e.target.value)}
          />
        </div>
        <div className="w-48">
          <Select label="Workspace" value={workspaceId} onChange={(e) => reset(setWorkspaceId)(e.target.value)}>
            <option value="">All workspaces</option>
            {workspaces.data?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </Select>
        </div>
        <div className="w-40">
          <Select label="Priority" value={priority} onChange={(e) => reset(setPriority)(e.target.value as TaskPriority | '')}>
            <option value="">All</option>
            {taskPriorities.map((p) => <option key={p} value={p}>{p}</option>)}
          </Select>
        </div>
        <div className="w-40">
          <Select label="Status" value={status} onChange={(e) => reset(setStatus)(e.target.value as TaskStatus | '')}>
            <option value="">Open</option>
            {taskStatuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-fg-muted">
        <label className="flex min-h-9 items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-brand-500"
            checked={includeCompleted}
            onChange={(e) => reset(setIncludeCompleted)(e.target.checked)}
          />
          Show completed
        </label>
        <label className="flex min-h-9 items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-brand-500"
            checked={includeArchived}
            onChange={(e) => reset(setIncludeArchived)(e.target.checked)}
          />
          Show archived
        </label>
      </div>

      {isPending && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      )}

      {isError && (
        <ErrorState
          message={error instanceof Error ? error.message : 'Could not load your tasks.'}
          onRetry={() => refetch()}
        />
      )}

      {data && data.items.length === 0 && (
        filtersActive ? (
          <EmptyState
            title="No tasks match your filters"
            text="Try a different search or clear the filters."
            action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
          />
        ) : (
          <EmptyState
            title="Nothing assigned to you"
            text="When someone assigns you a task, it shows up here, whichever workspace it lives in."
            action={<Link to="/app"><Button>Go to workspaces</Button></Link>}
          />
        )
      )}

      {data && data.items.length > 0 && (
        <>
          <div className={`flex flex-col gap-8 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {groups.map(({ key, label, tone }) => {
              const tasks = grouped.get(key);
              if (!tasks) return null;
              return (
                <section key={key} aria-label={label} className="flex flex-col gap-3">
                  <h2 className={`text-sm font-bold tracking-wide uppercase ${tone}`}>
                    {label} · {tasks.length}
                  </h2>
                  <ul className="flex flex-col gap-3">
                    {tasks.map((t) => (
                      <li key={t.id}>
                        <Link
                          to={`/app/projects/${t.projectId}`}
                          className="grid gap-3 rounded-xl border border-ink-700 bg-ink-900 p-4 transition hover:border-brand-500 sm:grid-cols-[1fr_auto] sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className={`truncate font-semibold ${t.status === 'Done' ? 'text-fg-muted line-through' : ''}`}>
                              {t.title}
                            </p>
                            <p className="truncate text-sm text-fg-muted">
                              {t.projectName} · {t.workspaceName}
                              {t.dueDate && (
                                <span className={key === 'overdue' ? 'font-semibold text-brand-400' : ''}>
                                  {' · '}{key === 'overdue' ? 'Overdue ' : 'Due '}{formatDate(t.dueDate)}
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {t.isFrozen && <Badge>Read-only</Badge>}
                            <Badge tone="neutral">{statusLabels[t.status]}</Badge>
                            <Badge tone={priorityTone[t.priority]}>{t.priority}</Badge>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>

          <Pagination
            page={data.page}
            totalPages={Math.max(1, Math.ceil(data.totalCount / data.pageSize))}
            totalCount={data.totalCount}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}