import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getMembers } from '../../api/members';
import { getAuditLog } from '../../api/workspaces';
import type { AuditEntry, Workspace } from '../../api/workspaces';
import { formatDateTime } from '../../lib/dates';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import type { Tone } from '../ui/Badge';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import Pagination from '../ui/Pagination';
import Select from '../ui/Select';
import { SkeletonRows } from '../ui/Skeleton';
import { t } from '../../lib/i18n';

const types: Record<string, string> = {
  Workspace: t('Workspace'),
  Member: t('Member'),
  Invitation: t('Invitation'),
  Project: t('Project'),
  Task: t('Task'),
  PlanStep: t('Roadmap step'),
  ChecklistItem: t('Checklist item'),
  Comment: t('Comment'),
  Label: t('Label'),
  Folder: t('Folder'),
  File: t('File'),
};

const actions: Record<AuditEntry['action'], { label: string; tone: Tone }> = {
  Created: { label: t('Added'), tone: 'ok' },
  Updated: { label: t('Changed'), tone: 'info' },
  Deleted: { label: t('Deleted'), tone: 'brand' },
  Archived: { label: t('Archived'), tone: 'accent' },
  Restored: { label: t('Restored'), tone: 'ok' },
};

const fields: Record<string, string> = {
  Name: t('Name'), Description: t('Description'), Role: t('Role'), Status: t('Status'), Color: t('Color'),
  Deadline: t('Deadline'), 'Parent folder': t('Parent folder'), Folder: t('Folder'), Title: t('Title'),
  Priority: t('Priority'), Assignee: t('Assignee'), 'Due date': t('Due date'), Content: t('Text'), Text: t('Text'),
  Done: t('Done'), Position: t('Position'), Label: t('Label'),
};

const values: Record<string, string> = {
  Todo: t('To do'), InProgress: t('In progress'), Done: t('Done'), Low: t('Low'), Medium: t('Medium'), High: t('High'),
  Planning: t('Planning'), Active: t('Active'), Completed: t('Completed'), Owner: t('Owner'), Member: t('Member'),
  Pending: t('Pending'), Accepted: t('Accepted'), Declined: t('Declined'), Revoked: t('Withdrawn'), Yes: t('Yes'), No: t('No'),
};
// Free text is shown as it was written, even when it equals one of the words above.
const coded = new Set(['Role', 'Status', 'Priority', 'Done']);
const readable = (field: string, value: string) => (coded.has(field) ? values[value] ?? value : value);

function Entry({ entry: e }: { entry: AuditEntry }) {
  // "Archived: No, Yes" and a name that is already in the sentence would only repeat it.
  const changes = e.action === 'Archived' || e.action === 'Restored' ? []
    : e.action === 'Updated' ? e.changes
      : e.changes.filter((c) => (c.newValue ?? c.oldValue) !== e.entityName);
  const { label, tone } = actions[e.action];

  return (
    <li className="flex gap-3 px-5 py-4">
      <Avatar name={e.actorDisplayName} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <bdi className="font-medium">{e.actorDisplayName}</bdi>
          <time dateTime={e.createdAt} className="text-sm text-fg-muted">{formatDateTime(e.createdAt)}</time>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
          <Badge tone={tone}>{label}</Badge>
          <span className="text-fg-muted">{types[e.entityType] ?? e.entityType}</span>
          <bdi className="min-w-0 break-words">{e.entityName}</bdi>
        </div>
        {changes.length > 0 && (
          <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[8rem_1fr]">
            {changes.map((c) => (
              <div key={c.field} className="contents">
                <dt className="text-fg-muted">{fields[c.field] ?? c.field}</dt>
                <dd dir="auto" className="min-w-0 break-words">
                  {c.oldValue !== null && <del className="text-fg-muted">{readable(c.field, c.oldValue)}</del>}
                  {c.oldValue !== null && c.newValue !== null && ' '}
                  {c.newValue !== null
                    ? <ins className="no-underline">{readable(c.field, c.newValue)}</ins>
                    : e.action === 'Updated' && <span className="text-fg-muted"> {t('(cleared)')}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </li>
  );
}

export default function AuditPanel({ workspace }: { workspace: Workspace }) {
  const [type, setType] = useState('');
  const [actor, setActor] = useState('');
  const [page, setPage] = useState(1);

  const members = useQuery({ queryKey: ['members', workspace.id], queryFn: () => getMembers(workspace.id) });
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['audit', workspace.id, type, actor, page],
    queryFn: () => getAuditLog(workspace.id, type, actor, page),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-48 flex-1 text-fg-muted">{t('Every change, with the value before and after. Only you, the owner, can see this.')}</p>
        <div className="w-40">
          <Select label={t('Type')} hideLabel value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
            <option value="">{t('Everything')}</option>
            {Object.entries(types).map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="w-40">
          <Select label={t('Person')} hideLabel value={actor} onChange={(e) => { setActor(e.target.value); setPage(1); }}>
            <option value="">{t('Everyone')}</option>
            {members.data?.map((m) => <option key={m.userId} value={m.userId}>{m.displayName}</option>)}
          </Select>
        </div>
      </div>

      {isPending && <SkeletonRows rows={5} className="h-16" />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {data?.items.length === 0 && (
        <EmptyState icon="history" title={t('No changes to show')} text={t('Changes made from now on are recorded here.')} />
      )}
      {data && data.items.length > 0 && (
        <>
          <ul className={`divide-y divide-line rounded-panel border border-line bg-panel ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {data.items.map((e) => <Entry key={e.id} entry={e} />)}
          </ul>
          <Pagination data={data} onChange={setPage} />
        </>
      )}
    </div>
  );
}
