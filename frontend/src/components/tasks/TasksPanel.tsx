import { useState } from 'react';
import {
  keepPreviousData, useMutation, useQueries, useQuery, useQueryClient,
} from '@tanstack/react-query';
import { bannerMessage } from '../../api/fieldErrors';
import { getMembers } from '../../api/members';
import type { Project } from '../../api/projects';
import {
  assignTask, createTask, deleteTask, getTasks, statusLabels, taskPriorities, taskStatuses, updateTask,
} from '../../api/tasks';
import type { Task, TaskFormValues, TaskPriority, TaskSortBy, TaskStatus } from '../../api/tasks';
import { formatDate, toDateInput } from '../../lib/dates';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import Alert from '../ui/Alert';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Pagination from '../ui/Pagination';
import Select from '../ui/Select';
import Skeleton from '../ui/Skeleton';
import CommentsPanel from './CommentsPanel';
import TaskForm from './TaskForm';

const LIST_PAGE_SIZE = 10;

const priorityTone = { High: 'brand', Medium: 'accent', Low: 'neutral' } as const;
const statusTone = { Todo: 'neutral', InProgress: 'accent', Done: 'brand' } as const;

const moves: Record<TaskStatus, { label: string; to: TaskStatus }[]> = {
  Todo: [{ label: 'Start →', to: 'InProgress' }],
  InProgress: [{ label: '← Todo', to: 'Todo' }, { label: 'Done →', to: 'Done' }],
  Done: [{ label: '← Reopen', to: 'InProgress' }],
};

const isOverdue = (t: Task) => !!t.dueDate && t.status !== 'Done' && new Date(t.dueDate) < new Date();

type Props = { project: Project; frozen: boolean; isOwner: boolean };

export default function TasksPanel({ project, frozen, isOwner }: Props) {
  const queryClient = useQueryClient();

  const [view, setView] = useState<'board' | 'list'>('board');
  const [searchText, setSearchText] = useState('');
  const [priority, setPriority] = useState<TaskPriority | ''>('');
  const [assignee, setAssignee] = useState('');
  const [status, setStatus] = useState<TaskStatus | ''>('');
  const [sortBy, setSortBy] = useState<TaskSortBy>('CreatedAt');
  const [descending, setDescending] = useState(true);
  const [page, setPage] = useState(1);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const search = useDebouncedValue(searchText.trim());
  const filtersActive = search !== '' || priority !== '' || assignee !== '' || status !== '';

  const membersQuery = useQuery({
    queryKey: ['members', project.workspaceId],
    queryFn: () => getMembers(project.workspaceId),
  });
  const members = membersQuery.data ?? [];
  const nameOf = (id: string | null) =>
    id ? members.find((m) => m.userId === id)?.displayName ?? 'Unknown' : 'Unassigned';

  const boardQueries = useQueries({
    queries: taskStatuses.map((s) => ({
      queryKey: ['tasks', project.id, 'board', s, { priority, assignee, search }],
      queryFn: () =>
        getTasks(project.id, {
          status: s, priority, assigneeUserId: assignee, search,
          sortBy: 'Priority' as TaskSortBy, descending: true, page: 1, pageSize: 50,
        }),
      enabled: view === 'board',
    })),
  });

  const list = useQuery({
    queryKey: ['tasks', project.id, 'list', { status, priority, assignee, search, sortBy, descending, page }],
    queryFn: () =>
      getTasks(project.id, {
        status, priority, assigneeUserId: assignee, search, sortBy, descending, page, pageSize: LIST_PAGE_SIZE,
      }),
    enabled: view === 'list',
    placeholderData: keepPreviousData,
  });

  const refresh = () => {
  queryClient.invalidateQueries({ queryKey: ['tasks', project.id] });
  queryClient.invalidateQueries({ queryKey: ['project-summary', project.id] });
  queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
};

  const create = useMutation({
    mutationFn: (v: TaskFormValues) => createTask(project.id, v),
    onSuccess: () => { setCreating(false); refresh(); },
  });

  const edit = useMutation({
    mutationFn: async ({ task, v }: { task: Task; v: TaskFormValues }) => {
      await updateTask(task.id, v);
      if (v.assigneeUserId !== (task.assigneeUserId ?? '')) {
        await assignTask(task.id, v.assigneeUserId || null);
      }
    },
    onSuccess: () => { setEditing(null); refresh(); },
  });

  const move = useMutation({
    mutationFn: ({ task, to }: { task: Task; to: TaskStatus }) =>
      updateTask(task.id, {
        title: task.title,
        description: task.description ?? '',
        status: to,
        priority: task.priority,
        dueDate: toDateInput(task.dueDate),
      }),
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: (task: Task) => deleteTask(task.id),
    onSuccess: () => { setDeleting(null); refresh(); },
  });

  function clearFilters() {
    setSearchText(''); setPriority(''); setAssignee(''); setStatus(''); setPage(1);
  }

  function openCreate() { create.reset(); setCreating(true); }
  function openEdit(task: Task) { edit.reset(); setEditing(task); }

  const modalOpen = creating || editing !== null;
  const moveBanner = move.error ? bannerMessage(move.error) : undefined;

  return (
    <section className="flex flex-col gap-5" aria-label="Tasks">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">Tasks</h2>
        <div className="flex items-center gap-3">
          <div role="group" aria-label="View" className="flex rounded-xl border border-ink-700 p-1">
            {(['board', 'list'] as const).map((v) => (
              <button
                key={v}
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={`min-h-9 rounded-lg px-4 text-sm font-semibold capitalize transition ${view === v ? 'bg-brand-500 text-white' : 'text-fg-muted hover:text-fg'
                  }`}
              >
                {v}
              </button>
            ))}
          </div>
          {!frozen && <Button onClick={openCreate}>New task</Button>}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-48 flex-1">
          <Input
            label="Search tasks"
            type="search"
            value={searchText}
            maxLength={100}
            onChange={(e) => { setSearchText(e.target.value); setPage(1); }}
          />
        </div>
        <div className="w-40">
          <Select label="Priority" value={priority} onChange={(e) => { setPriority(e.target.value as TaskPriority | ''); setPage(1); }}>
            <option value="">All</option>
            {taskPriorities.map((p) => <option key={p} value={p}>{p}</option>)}
          </Select>
        </div>
        <div className="w-48">
          <Select label="Assignee" value={assignee} onChange={(e) => { setAssignee(e.target.value); setPage(1); }}>
            <option value="">Everyone</option>
            {members.map((m) => <option key={m.userId} value={m.userId}>{m.displayName}</option>)}
          </Select>
        </div>
        {view === 'list' && (
          <>
            <div className="w-40">
              <Select label="Status" value={status} onChange={(e) => { setStatus(e.target.value as TaskStatus | ''); setPage(1); }}>
                <option value="">All</option>
                {taskStatuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
              </Select>
            </div>
            <div className="w-40">
              <Select label="Sort by" value={sortBy} onChange={(e) => { setSortBy(e.target.value as TaskSortBy); setPage(1); }}>
                <option value="CreatedAt">Created</option>
                <option value="DueDate">Due date</option>
                <option value="Priority">Priority</option>
              </Select>
            </div>
            <Button
              variant="secondary"
              className="min-h-11 px-4"
              aria-label={descending ? 'Sorted descending, switch to ascending' : 'Sorted ascending, switch to descending'}
              onClick={() => { setDescending((d) => !d); setPage(1); }}
            >
              {descending ? '↓ Desc' : '↑ Asc'}
            </Button>
          </>
        )}
      </div>

      {moveBanner && <Alert>{moveBanner}</Alert>}

      {view === 'board' ? (
        <div className="grid gap-5 lg:grid-cols-3">
          {taskStatuses.map((s, i) => {
            const q = boardQueries[i];
            return (
              <div key={s} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-ink-700 bg-ink-950 p-4">
                <div className="flex items-center justify-between">
                  <h3 className={`text-sm font-bold tracking-wide uppercase ${s === 'InProgress' ? 'text-accent-500' : 'text-fg-muted'}`}>
                    {statusLabels[s]}
                  </h3>
                  <Badge>{q.data?.totalCount ?? '–'}</Badge>
                </div>

                {q.isPending && (
                  <>
                    <Skeleton className="h-24" />
                    <Skeleton className="h-24" />
                  </>
                )}

                {q.isError && (
                  <ErrorState
                    title="Could not load"
                    message={q.error instanceof Error ? q.error.message : 'Try again.'}
                    onRetry={() => q.refetch()}
                  />
                )}

                {q.data && q.data.items.length === 0 && (
                  <p className="rounded-xl border border-dashed border-ink-700 px-4 py-8 text-center text-sm text-fg-muted">
                    {filtersActive ? 'No tasks match the filters' : 'No tasks here'}
                  </p>
                )}

                {q.data?.items.map((t) => (
                  <article key={t.id} className="flex flex-col gap-3 rounded-xl border border-ink-700 bg-ink-900 p-4 transition hover:border-brand-500">
                    <button className="text-left" onClick={() => openEdit(t)} aria-label={`Open task ${t.title}`}>
                      <p className={`font-semibold ${t.status === 'Done' ? 'text-fg-muted line-through' : ''}`}>{t.title}</p>
                    </button>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={priorityTone[t.priority]}>{t.priority}</Badge>
                      {t.dueDate && (
                        <span className={`text-xs ${isOverdue(t) ? 'font-semibold text-brand-400' : 'text-fg-muted'}`}>
                          {isOverdue(t) ? 'Overdue · ' : 'Due '}{formatDate(t.dueDate)}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-fg-muted">{nameOf(t.assigneeUserId)}</p>
                    {!frozen && (
                      <div className="flex flex-wrap gap-2">
                        {moves[t.status].map((m) => (
                          <Button
                            key={m.to}
                            variant="secondary"
                            className="min-h-9 px-3 text-sm"
                            disabled={move.isPending}
                            onClick={() => move.mutate({ task: t, to: m.to })}
                          >
                            {m.label}
                          </Button>
                        ))}
                      </div>
                    )}
                  </article>
                ))}

                {q.data && q.data.totalCount > q.data.items.length && (
                  <p className="text-center text-xs text-fg-muted">
                    Showing {q.data.items.length} of {q.data.totalCount}. Use List view to see all.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {list.isPending && (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          )}

          {list.isError && (
            <ErrorState
              message={list.error instanceof Error ? list.error.message : 'Could not load tasks.'}
              onRetry={() => list.refetch()}
            />
          )}

          {list.data && list.data.items.length === 0 && (
            filtersActive ? (
              <EmptyState
                title="No tasks match your filters"
                text="Try a different search or clear the filters."
                action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
              />
            ) : (
              <EmptyState
                title="No tasks yet"
                text={frozen ? 'This project is read-only and has no tasks.' : 'Create the first task to start tracking work.'}
                action={frozen ? undefined : <Button onClick={openCreate}>Create task</Button>}
              />
            )
          )}

          {list.data && list.data.items.length > 0 && (
            <>
              <ul className={`flex flex-col gap-3 transition-opacity ${list.isPlaceholderData ? 'opacity-60' : ''}`}>
                {list.data.items.map((t) => (
                  <li key={t.id}>
                    <button
                      onClick={() => openEdit(t)}
                      className="grid w-full gap-3 rounded-xl border border-ink-700 bg-ink-900 p-4 text-left transition hover:border-brand-500 sm:grid-cols-[1fr_auto] sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className={`truncate font-semibold ${t.status === 'Done' ? 'text-fg-muted line-through' : ''}`}>{t.title}</p>
                        <p className="truncate text-sm text-fg-muted">
                          {nameOf(t.assigneeUserId)}
                          {t.dueDate && (
                            <span className={isOverdue(t) ? 'font-semibold text-brand-400' : ''}>
                              {' · '}{isOverdue(t) ? 'Overdue ' : 'Due '}{formatDate(t.dueDate)}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={statusTone[t.status]}>{statusLabels[t.status]}</Badge>
                        <Badge tone={priorityTone[t.priority]}>{t.priority}</Badge>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
              <Pagination
                page={list.data.page}
                totalPages={Math.max(1, Math.ceil(list.data.totalCount / list.data.pageSize))}
                totalCount={list.data.totalCount}
                onChange={setPage}
              />
            </>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        size={editing ? 'lg' : 'md'}
        onClose={() => { setCreating(false); setEditing(null); }}
        title={creating ? 'New task' : frozen ? 'Task details' : 'Edit task'}
      >
        <TaskForm
          key={editing?.id ?? 'new'}
          initial={editing ?? undefined}
          members={members}
          readOnly={frozen}
          submitLabel={creating ? 'Create task' : 'Save changes'}
          loading={creating ? create.isPending : edit.isPending}
          error={creating ? create.error : edit.error}
          onSubmit={(v) => (creating ? create.mutate(v) : editing && edit.mutate({ task: editing, v }))}
          onCancel={() => { setCreating(false); setEditing(null); }}
          onDelete={editing ? () => { remove.reset(); setDeleting(editing); setEditing(null); } : undefined}
        />
        {editing && (
          <CommentsPanel key={editing.id} taskId={editing.id} frozen={frozen} isOwner={isOwner} />
        )}
      </Modal>

      <ConfirmModal
        open={deleting !== null}
        title="Delete this task?"
        message={`"${deleting?.title ?? ''}" and its comments will be permanently deleted.`}
        confirmLabel="Delete"
        loading={remove.isPending}
        error={remove.error}
        onConfirm={() => deleting && remove.mutate(deleting)}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}