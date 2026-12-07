import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createProject, getProjects, projectStatuses } from '../../api/projects';
import type { ProjectStatus } from '../../api/projects';
import type { Workspace } from '../../api/workspaces';
import { formatDate } from '../../lib/dates';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Pagination from '../ui/Pagination';
import Select from '../ui/Select';
import Skeleton from '../ui/Skeleton';
import ProjectForm from './ProjectForm';

const PAGE_SIZE = 9;

// eslint-disable-next-line react-refresh/only-export-components
export const statusTone = {
  Planning: 'neutral',
  Active: 'brand',
  Completed: 'accent',
} as const;

export default function ProjectsPanel({ workspace }: { workspace: Workspace }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchText, setSearchText] = useState('');
  const [status, setStatus] = useState<ProjectStatus | ''>('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);

  const search = useDebouncedValue(searchText.trim());
  const filtersActive = search !== '' || status !== '' || includeArchived;
  const canCreate = !workspace.isArchived;

  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['projects', workspace.id, { search, status, includeArchived, page }],
    queryFn: () =>
      getProjects(workspace.id, { search, status, includeArchived, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const create = useMutation({
    mutationFn: (input: Parameters<typeof createProject>[1]) => createProject(workspace.id, input),
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects', workspace.id] });
      setCreating(false);
      navigate(`/app/projects/${project.id}`);
    },
  });

  function clearFilters() {
    setSearchText('');
    setStatus('');
    setIncludeArchived(false);
    setPage(1);
  }

  function openCreate() {
    create.reset();
    setCreating(true);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-48 flex-1">
          <Input
            label="Search projects"
            type="search"
            value={searchText}
            onChange={(e) => { setSearchText(e.target.value); setPage(1); }}
            maxLength={100}
          />
        </div>
        <div className="w-44">
          <Select
            label="Status"
            value={status}
            onChange={(e) => { setStatus(e.target.value as ProjectStatus | ''); setPage(1); }}
          >
            <option value="">All statuses</option>
            {projectStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm text-fg-muted">
          <input
            type="checkbox"
            className="size-4 accent-brand-500"
            checked={includeArchived}
            onChange={(e) => { setIncludeArchived(e.target.checked); setPage(1); }}
          />
          Show archived
        </label>
        {canCreate && <Button onClick={openCreate}>New project</Button>}
      </div>

      {isPending && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      )}

      {isError && (
        <ErrorState
          message={error instanceof Error ? error.message : 'Could not load projects.'}
          onRetry={() => refetch()}
        />
      )}

      {data && data.items.length === 0 && (
        filtersActive ? (
          <EmptyState
            title="No projects match your filters"
            text="Try a different search or clear the filters."
            action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
          />
        ) : (
          <EmptyState
            title="No projects yet"
            text={
              canCreate
                ? 'Projects group the tasks of one piece of work. Create the first one for this workspace.'
                : 'This workspace is archived and has no projects.'
            }
            action={canCreate ? <Button onClick={openCreate}>Create project</Button> : undefined}
          />
        )
      )}

      {data && data.items.length > 0 && (
        <>
          <div
            className={`grid gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${isPlaceholderData ? 'opacity-60' : ''}`}
          >
            {data.items.map((p) => {
              const overdue = p.deadline && p.status !== 'Completed' && new Date(p.deadline) < new Date();
              return (
                <Link key={p.id} to={`/app/projects/${p.id}`} className="rounded-2xl">
                  <Card interactive className="flex h-full flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={statusTone[p.status]}>{p.status}</Badge>
                      {p.isArchived && <Badge>Archived</Badge>}
                    </div>
                    <h3 className="font-display text-xl font-bold">{p.name}</h3>
                    <p className="line-clamp-2 flex-1 text-fg-muted">{p.description ?? 'No description'}</p>
                    <p className={`text-sm ${overdue ? 'font-semibold text-brand-400' : 'text-fg-muted'}`}>
                      {p.deadline
                        ? `${overdue ? 'Overdue · ' : 'Due '}${formatDate(p.deadline)}`
                        : 'No deadline'}
                    </p>
                  </Card>
                </Link>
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

      <Modal open={creating} onClose={() => setCreating(false)} title="New project">
        <ProjectForm
          submitLabel="Create project"
          loading={create.isPending}
          error={create.error}
          onSubmit={(input) => create.mutate(input)}
          onCancel={() => setCreating(false)}
        />
      </Modal>
    </div>
  );
}