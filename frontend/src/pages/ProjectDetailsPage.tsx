import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/ApiError';
import { archiveProject, getProject, updateProject } from '../api/projects';
import type { ProjectInput } from '../api/projects';
import { getWorkspace } from '../api/workspaces';
import ProjectForm from '../components/projects/ProjectForm';
import { statusTone } from '../components/projects/ProjectsPanel';
import ProjectSummaryCard from '../components/projects/ProjectSummaryCard';
import TasksPanel from '../components/tasks/TasksPanel';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmModal from '../components/ui/ConfirmModal';
import ErrorState from '../components/ui/ErrorState';
import Skeleton from '../components/ui/Skeleton';
import { formatDate } from '../lib/dates';

export default function ProjectDetailsPage() {
  const { projectId = '' } = useParams();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const project = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(projectId),
  });

  const workspaceId = project.data?.workspaceId;
  const workspace = useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => getWorkspace(workspaceId!),
    enabled: !!workspaceId,
  });

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
  }

  const update = useMutation({
    mutationFn: (input: ProjectInput) => updateProject(projectId, input),
    onSuccess: () => {
      setEditing(false);
      refresh();
    },
  });

  const archive = useMutation({
    mutationFn: () => archiveProject(projectId),
    onSuccess: () => {
      setConfirming(false);
      refresh();
    },
  });

  if (project.isPending || (project.data && workspace.isPending)) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-56" />
      </div>
    );
  }

  if (project.isError || workspace.isError || !project.data || !workspace.data) {
    const err = project.error ?? workspace.error;
    const notFound = err instanceof ApiError && err.status === 404;
    return (
      <ErrorState
        title={notFound ? 'Project not found' : 'Something went wrong'}
        message={
          notFound
            ? "It doesn't exist, or you are not a member of its workspace."
            : err instanceof Error ? err.message : 'Could not load the project.'
        }
        onRetry={notFound ? undefined : () => { project.refetch(); workspace.refetch(); }}
        extra={<Link to="/app"><Button>Back to workspaces</Button></Link>}
      />
    );
  }

  const p = project.data;
  const w = workspace.data;
  const frozen = p.isArchived || w.isArchived;
  const isOwner = w.role === 'Owner';
  const overdue = p.deadline && p.status !== 'Completed' && new Date(p.deadline) < new Date();

  return (
    <div className="flex flex-col gap-6">
      <Link to={`/app/workspaces/${w.id}`} className="text-sm text-fg-muted transition hover:text-fg">
        ← {w.name}
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-bold">{p.name}</h1>
        <Badge tone={statusTone[p.status]}>{p.status}</Badge>
        {p.isArchived && <Badge>Archived</Badge>}
      </div>

      {frozen && (
        <div className="rounded-xl border border-accent-500/40 bg-accent-500/10 px-4 py-3 text-accent-500">
          {w.isArchived
            ? 'This workspace is archived, so the project is read-only.'
            : 'This project is archived and read-only.'}
        </div>
      )}

      <Card className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Details</h2>
          {!frozen && !editing && (
            <Button variant="secondary" className="min-h-10 px-5" onClick={() => { update.reset(); setEditing(true); }}>
              Edit
            </Button>
          )}
        </div>

        {editing ? (
          <ProjectForm
            initial={p}
            submitLabel="Save changes"
            loading={update.isPending}
            error={update.error}
            onSubmit={(input) => update.mutate(input)}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <dl className="grid gap-5 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-fg-muted">Status</dt>
              <dd className="font-semibold">{p.status}</dd>
            </div>
            <div>
              <dt className="text-sm text-fg-muted">Deadline</dt>
              <dd className={`font-semibold ${overdue ? 'text-brand-400' : ''}`}>
                {p.deadline ? `${formatDate(p.deadline)}${overdue ? ' (overdue)' : ''}` : 'None'}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-fg-muted">Created</dt>
              <dd className="font-semibold">{formatDate(p.createdAt)}</dd>
            </div>
            <div className="sm:col-span-3">
              <dt className="text-sm text-fg-muted">Description</dt>
              <dd>{p.description ?? 'No description'}</dd>
            </div>
          </dl>
        )}
      </Card>
      <ProjectSummaryCard projectId={p.id} />

      <TasksPanel project={p} frozen={frozen} isOwner={isOwner} />

      {isOwner && !frozen && (
        <Card className="flex flex-col gap-3 border-brand-500/40">
          <h2 className="font-display text-xl font-bold">Archive project</h2>
          <p className="text-fg-muted">
            An archived project is read-only: no edits and no new tasks. This cannot be undone.
          </p>
          <div>
            <Button variant="secondary" className="hover:border-brand-500" onClick={() => { archive.reset(); setConfirming(true); }}>
              Archive project
            </Button>
          </div>
        </Card>
      )}

      <ConfirmModal
        open={confirming}
        title="Archive this project?"
        message={`"${p.name}" will become read-only. This cannot be undone.`}
        confirmLabel="Archive"
        loading={archive.isPending}
        error={archive.error}
        onConfirm={() => archive.mutate()}
        onClose={() => setConfirming(false)}
      />
    </div>
  );
}