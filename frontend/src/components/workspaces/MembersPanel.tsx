import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addMember, getMembers, removeMember } from '../../api/members';
import type { Member } from '../../api/members';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import type { Workspace } from '../../api/workspaces';
import { useAuth } from '../../auth/useAuth';
import Alert from '../ui/Alert';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Card from '../ui/Card';
import ConfirmModal from '../ui/ConfirmModal';
import ErrorState from '../ui/ErrorState';
import Input from '../ui/Input';
import Skeleton from '../ui/Skeleton';

export default function MembersPanel({ workspace }: { workspace: Workspace }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [target, setTarget] = useState<Member | null>(null);

  const canManage = workspace.role === 'Owner' && !workspace.isArchived;
  const key = ['members', workspace.id];

  const members = useQuery({ queryKey: key, queryFn: () => getMembers(workspace.id) });

  const add = useMutation({
    mutationFn: () => addMember(workspace.id, email.trim()),
    onSuccess: () => {
      setEmail('');
      queryClient.invalidateQueries({ queryKey: key });
    },
  });

  const remove = useMutation({
    mutationFn: (userId: string) => removeMember(workspace.id, userId),
    onSuccess: () => {
      setTarget(null);
      queryClient.invalidateQueries({ queryKey: key });
    },
  });

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    add.mutate();
  }

  const addBanner = add.error ? bannerMessage(add.error) : undefined;

  return (
    <div className="flex flex-col gap-6">
      {canManage && (
        <Card className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-bold">Add a member</h2>
          <p className="text-fg-muted">The person must already have a TeamDock account.</p>
          <form noValidate onSubmit={handleAdd} className="flex flex-col gap-4">
            {addBanner && <Alert>{addBanner}</Alert>}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Email"
                  type="email"
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={fieldError(add.error, 'email')}
                />
              </div>
              <Button type="submit" loading={add.isPending} disabled={!email.trim()}>
                Add member
              </Button>
            </div>
          </form>
        </Card>
      )}

      {members.isPending && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      )}

      {members.isError && (
        <ErrorState
          message={members.error instanceof Error ? members.error.message : 'Could not load members.'}
          onRetry={() => members.refetch()}
        />
      )}

      {members.data && (
        <Card className="flex flex-col gap-1 p-2">
          <h2 className="px-4 pt-4 pb-2 font-display text-xl font-bold">
            Members ({members.data.length})
          </h2>
          <ul className="flex flex-col">
            {members.data.map((m) => (
              <li
                key={m.userId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 hover:bg-ink-800"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink-700 font-semibold"
                  >
                    {m.displayName.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {m.displayName}
                      {m.userId === user?.userId && <span className="text-fg-muted"> (you)</span>}
                    </p>
                    <p className="truncate text-sm text-fg-muted">{m.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={m.role === 'Owner' ? 'brand' : 'neutral'}>{m.role}</Badge>
                  {canManage && m.role !== 'Owner' && (
                    <Button
                      variant="ghost"
                      className="min-h-10 px-4 hover:text-brand-400"
                      aria-label={`Remove ${m.displayName}`}
                      onClick={() => { remove.reset(); setTarget(m); }}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ConfirmModal
        open={target !== null}
        title="Remove member?"
        message={`${target?.displayName ?? 'This member'} will lose access, and their tasks in this workspace will become unassigned.`}
        confirmLabel="Remove"
        loading={remove.isPending}
        error={remove.error}
        onConfirm={() => target && remove.mutate(target.userId)}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}