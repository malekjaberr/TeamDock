import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/ApiError';
import { getMembers } from '../api/members';
import { archiveProject, getProject, projectStatusLabels, unarchiveProject, updateProject } from '../api/projects';
import type { ProjectInput } from '../api/projects';
import { getWorkspace } from '../api/workspaces';
import Crumbs from '../components/Crumbs';
import FilesPanel from '../components/projects/FilesPanel';
import ProjectForm from '../components/projects/ProjectForm';
import { projectTone } from '../components/projects/projectStatus';
import ProjectSummary from '../components/projects/ProjectSummary';
import RoadmapPanel from '../components/roadmap/RoadmapPanel';
import DiscussionPanel from '../components/tasks/DiscussionPanel';
import TaskSheet from '../components/tasks/TaskSheet';
import TasksPanel from '../components/tasks/TasksPanel';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonStyles';
import ConfirmModal from '../components/ui/ConfirmModal';
import ErrorState from '../components/ui/ErrorState';
import Flag from '../components/ui/Flag';
import Modal from '../components/ui/Modal';
import PageHeader from '../components/ui/PageHeader';
import Skeleton, { SkeletonRows } from '../components/ui/Skeleton';
import Tabs from '../components/ui/Tabs';
import { formatDate, isPast } from '../lib/dates';
import { t } from '../lib/i18n';

const tabs = [
  { id: 'tasks', label: t('Tasks') },
  { id: 'roadmap', label: t('Roadmap') },
  { id: 'comments', label: t('Comments') },
  { id: 'files', label: t('Files') },
] as const;
type TabId = (typeof tabs)[number]['id'];

export default function ProjectDetailsPage() {
  const { projectId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const tab = tabs.find((x) => x.id === searchParams.get('tab'))?.id ?? 'tasks';

  const project = useQuery({ queryKey: ['project', projectId], queryFn: () => getProject(projectId) });
  const workspaceId = project.data?.workspaceId;
  const workspace = useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => getWorkspace(workspaceId!),
    enabled: !!workspaceId,
  });

  const { data: members = [] } = useQuery({
    queryKey: ['members', workspaceId],
    queryFn: () => getMembers(workspaceId!),
    enabled: !!workspaceId,
  });
  const nameOf = (id: string | null) => (id ? members.find((m) => m.userId === id)?.displayName ?? t('Someone') : null);

  // The open task lives in the URL, so it can be linked from notifications, search and email.
  const show = (next: TabId, taskId?: string) => setSearchParams({
    ...(next === 'tasks' ? {} : { tab: next }),
    ...(taskId ? { task: taskId } : {}),
  }, { replace: !taskId });
  const openTask = (taskId: string) => show(tab, taskId);

  function refresh() {
    for (const key of [['project', projectId], ['projects'], ['calendar'], ['my-tasks']]) {
      queryClient.invalidateQueries({ queryKey: key });
    }
  }

  const update = useMutation({
    mutationFn: (input: ProjectInput) => updateProject(projectId, input),
    onSuccess: () => { setEditing(false); refresh(); },
  });
  const toggleArchive = useMutation({
    mutationFn: (archived: boolean) => (archived ? unarchiveProject(projectId) : archiveProject(projectId)),
    onSuccess: () => { setConfirming(false); refresh(); },
  });

  if (project.isPending || (project.data && workspace.isPending)) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-72" />
        <SkeletonRows rows={4} />
      </div>
    );
  }

  if (!project.data || !workspace.data) {
    const error = project.error ?? workspace.error;
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <ErrorState
        title={notFound ? t('Project not found') : undefined}
        message={notFound ? t('It does not exist, or you are not a member of its workspace.') : undefined}
        error={error}
        onRetry={notFound ? undefined : () => { project.refetch(); if (workspaceId) workspace.refetch(); }}
        extra={<Link to="/app" className={buttonClass()}>{t('Go to your workspaces')}</Link>}
      />
    );
  }

  const p = project.data;
  const w = workspace.data;
  const frozen = p.isArchived || w.isArchived;
  const isOwner = w.role === 'Owner';
  const overdue = p.status !== 'Completed' && isPast(p.deadline);

  return (
    <div key={p.id} className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <Crumbs items={[{ label: t('Home'), to: '/app' }, { label: w.name, to: `/app/workspaces/${w.id}` }]} />
        <PageHeader
          media={<Flag id={w.id} size={44} muted={frozen} />}
          title={p.name}
          lead={p.description}
          badges={(
            <>
              <Badge tone={projectTone[p.status]}>{projectStatusLabels[p.status]}</Badge>
              {p.isArchived && <Badge tone="accent">{t('Archived')}</Badge>}
              {p.deadline && (
                <span className={`text-sm ${overdue ? 'font-medium text-brand-text' : 'text-fg-muted'}`}>
                  {overdue ? t('Overdue since') : t('Due')} {formatDate(p.deadline)}
                </span>
              )}
            </>
          )}
          actions={(
            <>
              {!frozen && <Button variant="secondary" icon="edit" onClick={() => { update.reset(); setEditing(true); }}>{t('Edit')}</Button>}
              {isOwner && !w.isArchived && !p.isArchived && (
                <Button variant="ghost" icon="archive" onClick={() => { toggleArchive.reset(); setConfirming(true); }}>{t('Archive')}</Button>
              )}
            </>
          )}
        />
      </div>

      {frozen && (
        <Alert
          tone="warning"
          action={isOwner && !w.isArchived && (
            <Button size="sm" variant="secondary" onClick={() => { toggleArchive.reset(); setConfirming(true); }}>{t('Restore project')}</Button>
          )}
        >
          {w.isArchived ? t('The workspace is archived, so this project is read-only.') : t('This project is archived and read-only.')}
        </Alert>
      )}

      <ProjectSummary projectId={p.id} />
      <Tabs
        label={t('Project sections')} items={tabs} value={tab}
        onChange={(id) => show(id)}
      />
      <div role="tabpanel" aria-label={tabs.find((x) => x.id === tab)!.label}>
        {tab === 'tasks' && <TasksPanel project={p} members={members} frozen={frozen} nameOf={nameOf} onOpen={openTask} />}
        {tab === 'roadmap' && <RoadmapPanel projectId={p.id} nameOf={nameOf} onOpen={openTask} />}
        {tab === 'comments' && <DiscussionPanel projectId={p.id} onOpen={openTask} />}
        {tab === 'files' && <FilesPanel projectId={p.id} frozen={frozen} isOwner={isOwner} />}
      </div>
      <TaskSheet
        taskId={searchParams.get('task')} project={p} members={members} frozen={frozen} isOwner={isOwner}
        onClose={() => show(tab)}
      />

      <Modal open={editing} onClose={() => setEditing(false)} title={t('Edit project')}>
        <ProjectForm
          initial={p}
          submitLabel={t('Save changes')}
          loading={update.isPending}
          error={update.error}
          onSubmit={(input) => update.mutate(input)}
          onCancel={() => setEditing(false)}
        />
      </Modal>
      <ConfirmModal
        open={confirming}
        title={p.isArchived ? t('Restore this project?') : t('Archive this project?')}
        message={p.isArchived
          ? t('Members can add and change tasks and files in "{0}" again.', p.name)
          : t('"{0}" becomes read-only. You can restore it later.', p.name)}
        confirmLabel={p.isArchived ? t('Restore project') : t('Archive project')}
        loading={toggleArchive.isPending}
        error={toggleArchive.error}
        onConfirm={() => toggleArchive.mutate(p.isArchived)}
        onClose={() => setConfirming(false)}
      />
    </div>
  );
}
