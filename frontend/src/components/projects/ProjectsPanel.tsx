import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createProject, getProjects, projectStatuses, projectStatusLabels } from '../../api/projects';
import type { ProjectInput, ProjectStatus } from '../../api/projects';
import type { Workspace } from '../../api/workspaces';
import { formatShortDate, isPast } from '../../lib/dates';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Pagination from '../ui/Pagination';
import Progress from '../ui/Progress';
import Select from '../ui/Select';
import { SkeletonRows } from '../ui/Skeleton';
import ProjectForm from './ProjectForm';
import { projectTone } from './projectStatus';
import { t } from '../../lib/i18n';

const PAGE_SIZE = 18;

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
    queryFn: () => getProjects(workspace.id, { search, status, includeArchived, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const create = useMutation({
    mutationFn: (input: ProjectInput) => createProject(workspace.id, input),
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects', workspace.id] });
      navigate(`/app/projects/${project.id}`);
    },
  });

  function clearFilters() {
    setSearchText('');
    setStatus('');
    setIncludeArchived(false);
    setPage(1);
  }
  const openCreate = () => { create.reset(); setCreating(true); };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-64">
          <Input
            label={t('Search projects')} hideLabel type="search" placeholder={t('Search projects')} maxLength={100}
            value={searchText} onChange={(e) => { setSearchText(e.target.value); setPage(1); }}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('Status')} hideLabel value={status}
            onChange={(e) => { setStatus(e.target.value as ProjectStatus | ''); setPage(1); }}
          >
            <option value="">{t('Any status')}</option>
            {projectStatuses.map((s) => <option key={s} value={s}>{projectStatusLabels[s]}</option>)}
          </Select>
        </div>
        <label className="flex min-h-10 items-center gap-2 text-fg-muted">
          <input
            type="checkbox" className="size-4" checked={includeArchived}
            onChange={(e) => { setIncludeArchived(e.target.checked); setPage(1); }}
          />
          {t('Show archived')}
        </label>
        {canCreate && <Button icon="plus" className="ms-auto" onClick={openCreate}>{t('New project')}</Button>}
      </div>

      {isPending && <SkeletonRows rows={3} className="h-32" />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}

      {data?.items.length === 0 && (filtersActive ? (
        <EmptyState
          icon="search" title={t('No projects match')} text={t('Try another search or clear the filters.')}
          action={<Button variant="secondary" onClick={clearFilters}>{t('Clear filters')}</Button>}
        />
      ) : (
        <EmptyState
          icon="board" title={t('No projects yet')}
          text={canCreate ? t('A project groups the tasks and files of one piece of work.') : t('This archived workspace has no projects.')}
          action={canCreate && <Button onClick={openCreate}>{t('New project')}</Button>}
        />
      ))}

      {data && data.items.length > 0 && (
        <>
          <ul className={`grid gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {data.items.map((p) => {
              const overdue = p.status !== 'Completed' && isPast(p.deadline);
              return (
                <li key={p.id}>
                  <Link
                    to={`/app/projects/${p.id}`}
                    className="flex h-full flex-col gap-3 rounded-panel border border-line bg-panel p-5 transition-colors hover:border-line-strong"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span dir="auto" className={`min-w-0 font-display text-base font-semibold break-words ${p.isArchived ? 'text-fg-muted' : ''}`}>{p.name}</span>
                      {p.isArchived ? <Badge tone="accent">{t('Archived')}</Badge> : <Badge tone={projectTone[p.status]}>{projectStatusLabels[p.status]}</Badge>}
                    </span>
                    <span dir="auto" className="line-clamp-2 text-fg-muted">{p.description ?? t('No description.')}</span>
                    <span className="mt-auto flex flex-col gap-2 pt-2">
                      <Progress label={t('Tasks done')} done={p.doneTasks} total={p.totalTasks} />
                      <span className="flex justify-between gap-3 text-sm text-fg-muted">
                        <span>{p.totalTasks ? t('{0} of {1} done', p.doneTasks, p.totalTasks) : t('No tasks.')}</span>
                        <span className={overdue ? 'font-medium text-brand-text' : ''}>
                          {p.deadline ? (overdue ? t('Overdue {0}', formatShortDate(p.deadline)) : t('Due {0}', formatShortDate(p.deadline))) : t('No deadline')}
                        </span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Pagination data={data} onChange={setPage} />
        </>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title={t('New project')}>
        <ProjectForm
          submitLabel={t('Create project')}
          loading={create.isPending}
          error={create.error}
          onSubmit={(input) => create.mutate(input)}
          onCancel={() => setCreating(false)}
        />
      </Modal>
    </div>
  );
}
