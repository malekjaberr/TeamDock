import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createWorkspace, getWorkspaces } from '../api/workspaces';
import { useAuth } from '../auth/useAuth';
import WorkspaceForm from '../components/workspaces/WorkspaceForm';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import Modal from '../components/ui/Modal';
import Skeleton from '../components/ui/Skeleton';

export default function WorkspacesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['workspaces'],
    queryFn: getWorkspaces,
  });

  const create = useMutation({
    mutationFn: (v: { name: string; description: string }) => createWorkspace(v.name, v.description),
    onSuccess: (workspace) => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      setCreating(false);
      navigate(`/app/workspaces/${workspace.id}`);
    },
  });

  function openCreate() {
    create.reset();
    setCreating(true);
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-bold">Welcome, {user?.displayName}</h1>
          <p className="text-fg-muted">Your workspaces</p>
        </div>
        <Button onClick={openCreate}>New workspace</Button>
      </div>

      {isPending && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      )}

      {isError && (
        <ErrorState
          message={error instanceof Error ? error.message : 'Could not load workspaces.'}
          onRetry={() => refetch()}
        />
      )}

      {data && data.length === 0 && (
        <EmptyState
          title="No workspaces yet"
          text="A workspace holds your team, projects and tasks. Create your first one to get started."
          action={<Button onClick={openCreate}>Create workspace</Button>}
        />
      )}

      {data && data.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((w) => (
            <Link key={w.id} to={`/app/workspaces/${w.id}`} className="rounded-2xl">
              <Card interactive className="flex h-full flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={w.role === 'Owner' ? 'brand' : 'neutral'}>{w.role}</Badge>
                  {w.isArchived && <Badge tone="accent">Archived</Badge>}
                </div>
                <h2 className="font-display text-xl font-bold">{w.name}</h2>
                <p className="line-clamp-2 flex-1 text-fg-muted">
                  {w.description ?? 'No description'}
                </p>
                <p className="text-sm text-fg-muted">
                  Created {new Date(w.createdAt).toLocaleDateString()}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="New workspace">
        <WorkspaceForm
          submitLabel="Create workspace"
          loading={create.isPending}
          error={create.error}
          onSubmit={(name, description) => create.mutate({ name, description })}
          onCancel={() => setCreating(false)}
        />
      </Modal>
    </div>
  );
}