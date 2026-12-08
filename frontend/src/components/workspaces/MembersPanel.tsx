import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addMember, getMemberCandidates, getMembers, removeMember } from '../../api/members';
import type { Member } from '../../api/members';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import type { Workspace } from '../../api/workspaces';
import { useAuth } from '../../auth/useAuth';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import Alert from '../ui/Alert';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Card from '../ui/Card';
import ConfirmModal from '../ui/ConfirmModal';
import ErrorState from '../ui/ErrorState';
import Input from '../ui/Input';
import Skeleton from '../ui/Skeleton';

type AddTab = 'email' | 'people';

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink-700 font-semibold"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function MembersPanel({ workspace }: { workspace: Workspace }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [email, setEmail] = useState('');
  const [tab, setTab] = useState<AddTab>('people');
  const [searchText, setSearchText] = useState('');
  const [target, setTarget] = useState<Member | null>(null);

  const canManage = workspace.role === 'Owner' && !workspace.isArchived;
  const key = ['members', workspace.id];
  const search = useDebouncedValue(searchText.trim());

  const members = useQuery({ queryKey: key, queryFn: () => getMembers(workspace.id) });

  const candidates = useQuery({
    queryKey: ['member-candidates', workspace.id, search],
    queryFn: () => getMemberCandidates(workspace.id, search),
    enabled: canManage && tab === 'people',
  });

  const add = useMutation({
    mutationFn: (t: { email: string } | { userId: string }) => addMember(workspace.id, t),
    onSuccess: (_member, variables) => {
      if ('email' in variables) setEmail('');
      queryClient.invalidateQueries({ queryKey: key });
      queryClient.invalidateQueries({ queryKey: ['member-candidates', workspace.id] });
    },
  });

  const remove = useMutation({
    mutationFn: (userId: string) => removeMember(workspace.id, userId),
    onSuccess: () => {
      setTarget(null);
      queryClient.invalidateQueries({ queryKey: key });
      queryClient.invalidateQueries({ queryKey: ['member-candidates', workspace.id] });
    },
  });

  function handleAddByEmail(event: FormEvent) {
    event.preventDefault();
    add.mutate({ email: email.trim() });
  }

  function switchTab(next: AddTab) {
    add.reset();
    setTab(next);
  }

  const addBanner = add.error && !fieldError(add.error, 'email') ? bannerMessage(add.error) : undefined;
  const addingUserId =
    add.isPending && add.variables && 'userId' in add.variables ? add.variables.userId : null;

  return (
    <div className="flex flex-col gap-6">
      {canManage && (
        <Card className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-bold">Add a member</h2>

          <div role="tablist" aria-label="How to add a member" className="flex gap-2 border-b border-ink-700">
            {([
              ['people', "People I've worked with"],
              ['email', 'By email'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => switchTab(id)}
                className={`min-h-11 shrink-0 border-b-2 px-4 font-semibold transition ${
                  tab === id ? 'border-brand-500 text-fg' : 'border-transparent text-fg-muted hover:text-fg'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {addBanner && <Alert>{addBanner}</Alert>}

          {tab === 'email' && (
            <form noValidate onSubmit={handleAddByEmail} className="flex flex-col gap-4">
              <p className="text-fg-muted">The person must already have a TeamDock account.</p>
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
          )}

          {tab === 'people' && (
            <div className="flex flex-col gap-4">
              <p className="text-fg-muted">
                People who share another workspace with you. Pick one to add them here.
              </p>
              <Input
                label="Search by name"
                type="search"
                value={searchText}
                maxLength={100}
                onChange={(e) => setSearchText(e.target.value)}
              />

              {candidates.isPending && (
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-16" />
                  <Skeleton className="h-16" />
                </div>
              )}

              {candidates.isError && (
                <ErrorState
                  title="Could not load people"
                  message={candidates.error instanceof Error ? candidates.error.message : 'Try again.'}
                  onRetry={() => candidates.refetch()}
                />
              )}

              {candidates.data && candidates.data.length === 0 && (
                <p className="rounded-xl border border-dashed border-ink-700 px-4 py-8 text-center text-sm text-fg-muted">
                  {search
                    ? 'No one matches that name.'
                    : "No suggestions yet. People appear here once you share another workspace with them. You can still add anyone by email."}
                </p>
              )}

              {candidates.data && candidates.data.length > 0 && (
                <ul className="flex flex-col">
                  {candidates.data.map((c) => (
                    <li
                      key={c.userId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 hover:bg-ink-800"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={c.displayName} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{c.displayName}</p>
                          <p className="truncate text-sm text-fg-muted">{c.email}</p>
                          <p className="truncate text-xs text-fg-muted">
                            Shared: {c.sharedWorkspaces.join(', ')}
                            {c.sharedWorkspaceCount > c.sharedWorkspaces.length &&
                              ` +${c.sharedWorkspaceCount - c.sharedWorkspaces.length} more`}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        className="min-h-10 px-5"
                        loading={addingUserId === c.userId}
                        disabled={add.isPending}
                        aria-label={`Add ${c.displayName}`}
                        onClick={() => add.mutate({ userId: c.userId })}
                      >
                        Add
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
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
                  <Avatar name={m.displayName} />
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