import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { archiveWorkspace, updateWorkspace } from '../../api/workspaces';
import type { Workspace } from '../../api/workspaces';
import Button from '../ui/Button';
import Card from '../ui/Card';
import ConfirmModal from '../ui/ConfirmModal';
import WorkspaceForm from './WorkspaceForm';

export default function OverviewPanel({ workspace }: { workspace: Workspace }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const isOwner = workspace.role === 'Owner';

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ['workspace', workspace.id] });
    queryClient.invalidateQueries({ queryKey: ['workspaces'] });
  }

  const update = useMutation({
    mutationFn: (v: { name: string; description: string }) =>
      updateWorkspace(workspace.id, v.name, v.description),
    onSuccess: refresh,
  });

  const archive = useMutation({
    mutationFn: () => archiveWorkspace(workspace.id),
    onSuccess: () => {
      setConfirming(false);
      refresh();
    },
  });

  return (
    <div className="flex flex-col gap-6">
      {workspace.isArchived && (
        <div className="rounded-xl border border-accent-500/40 bg-accent-500/10 px-4 py-3 text-accent-500">
          This workspace is archived and read-only.
        </div>
      )}

      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-bold">Details</h2>
        {isOwner && !workspace.isArchived ? (
          <WorkspaceForm
            initialName={workspace.name}
            initialDescription={workspace.description ?? ''}
            submitLabel="Save changes"
            loading={update.isPending}
            error={update.error}
            onSubmit={(name, description) => update.mutate({ name, description })}
          />
        ) : (
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-fg-muted">Name</dt>
              <dd className="font-semibold">{workspace.name}</dd>
            </div>
            <div>
              <dt className="text-sm text-fg-muted">Created</dt>
              <dd className="font-semibold">{new Date(workspace.createdAt).toLocaleDateString()}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm text-fg-muted">Description</dt>
              <dd>{workspace.description ?? 'No description'}</dd>
            </div>
          </dl>
        )}
        {update.isSuccess && !update.isPending && (
          <p role="status" className="text-sm text-emerald-400">Changes saved.</p>
        )}
      </Card>

      {isOwner && !workspace.isArchived && (
        <Card className="flex flex-col gap-3 border-brand-500/40">
          <h2 className="font-display text-xl font-bold">Archive workspace</h2>
          <p className="text-fg-muted">
            Archiving freezes the workspace: no new projects, tasks or comments, and no edits.
            This cannot be undone.
          </p>
          <div>
            <Button
              variant="secondary"
              className="hover:border-brand-500"
              onClick={() => { archive.reset(); setConfirming(true); }}
            >
              Archive workspace
            </Button>
          </div>
        </Card>
      )}

      <ConfirmModal
        open={confirming}
        title="Archive this workspace?"
        message={`"${workspace.name}" will become read-only for everyone. This cannot be undone.`}
        confirmLabel="Archive"
        loading={archive.isPending}
        error={archive.error}
        onConfirm={() => archive.mutate()}
        onClose={() => setConfirming(false)}
      />
    </div>
  );
}