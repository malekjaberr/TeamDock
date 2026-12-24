import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMembers } from '../../api/members';
import {
  archiveWorkspace, leaveWorkspace, transferOwnership, unarchiveWorkspace, updateWorkspace,
} from '../../api/workspaces';
import type { Workspace } from '../../api/workspaces';
import { useAuth } from '../../auth/useAuth';
import { formatDate } from '../../lib/dates';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import Panel from '../ui/Panel';
import Select from '../ui/Select';
import WorkspaceForm from './WorkspaceForm';
import { t } from '../../lib/i18n';

type Action = 'archive' | 'restore' | 'transfer' | 'leave';

export default function WorkspaceSettingsPanel({ workspace }: { workspace: Workspace }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<Action | null>(null);
  const [newOwnerId, setNewOwnerId] = useState('');

  const isOwner = workspace.role === 'Owner';
  const editable = isOwner && !workspace.isArchived;

  const members = useQuery({
    queryKey: ['members', workspace.id],
    queryFn: () => getMembers(workspace.id),
    enabled: editable,
  });
  const others = members.data?.filter((m) => m.userId !== user?.userId) ?? [];
  const newOwner = others.find((m) => m.userId === newOwnerId);

  function refresh() {
    for (const key of ['workspace', 'workspaces', 'members', 'projects', 'project', 'calendar', 'my-tasks']) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  }

  const update = useMutation({
    mutationFn: (v: { name: string; description: string }) => updateWorkspace(workspace.id, v.name, v.description),
    onSuccess: refresh,
  });

  const run = useMutation({
    mutationFn: async (kind: Action) => {
      if (kind === 'archive') await archiveWorkspace(workspace.id);
      else if (kind === 'restore') await unarchiveWorkspace(workspace.id);
      else if (kind === 'transfer') await transferOwnership(workspace.id, newOwnerId);
      else await leaveWorkspace(workspace.id);
    },
    onSuccess: (_result, kind) => {
      setAction(null);
      setNewOwnerId('');
      if (kind === 'leave') navigate('/app', { replace: true });
      refresh();
    },
  });

  const ask = (kind: Action) => { run.reset(); setAction(kind); };

  const dialogs: Record<Action, { title: string; message: string; confirm: string }> = {
    archive: {
      title: t('Archive this workspace?'),
      message: t('"{0}" becomes read-only for everyone until you restore it.', workspace.name),
      confirm: t('Archive workspace'),
    },
    restore: {
      title: t('Restore this workspace?'),
      message: t('Members can work in "{0}" again. Projects you archived separately stay archived.', workspace.name),
      confirm: t('Restore workspace'),
    },
    transfer: {
      title: t('Make {0} the owner?', newOwner?.displayName ?? 'this member'),
      message: t('You become a regular member and can no longer manage people, settings or history. Only the new owner can reverse this.'),
      confirm: t('Transfer ownership'),
    },
    leave: {
      title: t('Leave this workspace?'),
      message: t('You lose access to "{0}", and tasks assigned to you become unassigned. You need a new invitation to come back.', workspace.name),
      confirm: t('Leave workspace'),
    },
  };
  const dialog = dialogs[action ?? 'archive'];

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <Panel title={t('Details')} description={t('Created {0}.', formatDate(workspace.createdAt))}>
        {editable ? (
          <WorkspaceForm
            // Remounted after saving, so the form compares with the saved values.
            key={`${workspace.name}|${workspace.description}`}
            initialName={workspace.name}
            initialDescription={workspace.description ?? ''}
            submitLabel={t('Save changes')}
            loading={update.isPending}
            error={update.error}
            onSubmit={(name, description) => update.mutate({ name, description })}
          />
        ) : (
          <p dir="auto" className="text-fg-muted">{workspace.description ?? t('No description.')}</p>
        )}
      </Panel>

      {editable && (
        <Panel title={t('Transfer ownership')} description={t('Hand the workspace to another member. After that you can leave it.')}>
          {others.length === 0 ? (
            <p className="text-fg-muted">{t('Invite someone first. Ownership can only go to a member.')}</p>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-56 flex-1">
                <Select label={t('New owner')} value={newOwnerId} onChange={(e) => setNewOwnerId(e.target.value)}>
                  <option value="">{t('Choose a member')}</option>
                  {others.map((m) => <option key={m.userId} value={m.userId}>{m.displayName} ({m.email})</option>)}
                </Select>
              </div>
              <Button variant="danger" disabled={!newOwner} onClick={() => ask('transfer')}>{t('Transfer ownership')}</Button>
            </div>
          )}
        </Panel>
      )}

      {isOwner && (
        <Panel
          title={workspace.isArchived ? t('Restore workspace') : t('Archive workspace')}
          description={workspace.isArchived
            ? t('Members can edit projects, tasks, comments and files again.')
            : t('Everything stays visible, but nothing can be added or changed. You can restore it later.')}
          actions={workspace.isArchived
            ? <Button onClick={() => ask('restore')}>{t('Restore workspace')}</Button>
            : <Button variant="danger" onClick={() => ask('archive')}>{t('Archive workspace')}</Button>}
        />
      )}

      {!isOwner && (
        <Panel
          title={t('Leave workspace')}
          description={t('You lose access, and tasks assigned to you become unassigned.')}
          actions={<Button variant="danger" onClick={() => ask('leave')}>{t('Leave workspace')}</Button>}
        />
      )}

      <ConfirmModal
        open={action !== null}
        title={dialog.title}
        message={dialog.message}
        confirmLabel={dialog.confirm}
        loading={run.isPending}
        error={run.error}
        onConfirm={() => action && run.mutate(action)}
        onClose={() => setAction(null)}
      />
    </div>
  );
}
