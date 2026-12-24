import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bannerMessage } from '../../api/fieldErrors';
import { getInvitations, getMembers, removeMember, revokeInvitation } from '../../api/members';
import type { Member } from '../../api/members';
import type { Workspace } from '../../api/workspaces';
import { useAuth } from '../../auth/useAuth';
import { formatDate } from '../../lib/dates';
import Alert from '../ui/Alert';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import ErrorState from '../ui/ErrorState';
import IconButton from '../ui/IconButton';
import Modal from '../ui/Modal';
import Panel from '../ui/Panel';
import { SkeletonRows } from '../ui/Skeleton';
import InviteForm from './InviteForm';
import { t } from '../../lib/i18n';

export default function MembersPanel({ workspace }: { workspace: Workspace }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [inviting, setInviting] = useState(false);
  const [target, setTarget] = useState<Member | null>(null);

  const isOwner = workspace.role === 'Owner';
  const canManage = isOwner && !workspace.isArchived;

  const members = useQuery({ queryKey: ['members', workspace.id], queryFn: () => getMembers(workspace.id) });
  const invitations = useQuery({
    queryKey: ['invitations', workspace.id],
    queryFn: () => getInvitations(workspace.id),
    enabled: isOwner,
  });

  const remove = useMutation({
    mutationFn: (userId: string) => removeMember(workspace.id, userId),
    onSuccess: () => {
      setTarget(null);
      queryClient.invalidateQueries({ queryKey: ['members', workspace.id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
  const revoke = useMutation({
    mutationFn: (id: string) => revokeInvitation(workspace.id, id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['invitations', workspace.id] }),
  });

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <Panel
        flush
        title={t('Members')}
        actions={canManage && <Button icon="plus" size="sm" onClick={() => setInviting(true)}>{t('Invite people')}</Button>}
      >
        {members.isPending && <div className="px-5 pb-5"><SkeletonRows /></div>}
        {members.isError && <div className="p-5"><ErrorState error={members.error} onRetry={() => members.refetch()} /></div>}
        <ul className="divide-y divide-line border-t border-line">
          {members.data?.map((m) => (
            <li key={m.userId} className="flex items-center gap-3 px-5 py-3">
              <Avatar name={m.displayName} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  <bdi>{m.displayName}</bdi>
                  {m.userId === user?.userId && <span className="font-normal text-fg-muted"> {t('(you)')}</span>}
                </p>
                <p className="truncate text-sm text-fg-muted">{m.email}</p>
              </div>
              <Badge tone={m.role === 'Owner' ? 'info' : 'neutral'}>{t(m.role)}</Badge>
              {canManage && m.role !== 'Owner' && (
                <IconButton
                  icon="close" size="sm" label={t('Remove {0}', m.displayName)}
                  onClick={() => { remove.reset(); setTarget(m); }}
                />
              )}
            </li>
          ))}
        </ul>
      </Panel>

      {isOwner && !!invitations.data?.length && (
        <Panel flush title={t('Waiting for an answer')} description={t('They become members when they accept.')}>
          {revoke.error && <div className="px-5 pb-3"><Alert>{bannerMessage(revoke.error)}</Alert></div>}
          <ul className="divide-y divide-line border-t border-line">
            {invitations.data.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{i.email}</p>
                  <p className={`text-sm ${i.isExpired ? 'text-accent-text' : 'text-fg-muted'}`}>
                    {i.isExpired ? t('Expired. Invite them again to send a new link.') : t('Expires {0}', formatDate(i.expiresAt))}
                  </p>
                </div>
                <Button
                  variant="ghost" size="sm"
                  loading={revoke.isPending && revoke.variables === i.id}
                  onClick={() => revoke.mutate(i.id)}
                >
                  {t('Withdraw')}
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Modal open={inviting} onClose={() => setInviting(false)} title={t('Invite people')}>
        <InviteForm workspaceId={workspace.id} />
      </Modal>
      <ConfirmModal
        open={target !== null}
        title={t('Remove this member?')}
        message={t('{0} loses access, and their tasks in this workspace become unassigned.', target?.displayName ?? '')}
        confirmLabel={t('Remove member')}
        loading={remove.isPending}
        error={remove.error}
        onConfirm={() => target && remove.mutate(target.userId)}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}
