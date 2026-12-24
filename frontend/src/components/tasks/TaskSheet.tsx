import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/ApiError';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import type { Member } from '../../api/members';
import type { Project } from '../../api/projects';
import { assignTask, deleteTask, getTask, statusLabels, priorityLabels, taskPriorities, taskStatuses, updateTask } from '../../api/tasks';
import type { Task, TaskFields, TaskPriority, TaskStatus } from '../../api/tasks';
import { formatDate, toDateInput } from '../../lib/dates';
import { UnsavedContext, useUnsaved } from '../../lib/useUnsaved';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import ErrorState from '../ui/ErrorState';
import IconButton from '../ui/IconButton';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import { SkeletonRows } from '../ui/Skeleton';
import Tabs from '../ui/Tabs';
import type { TabItem } from '../ui/Tabs';
import Textarea from '../ui/Textarea';
import ChecklistSection from './ChecklistSection';
import CommentsSection from './CommentsSection';
import LabelPicker from './LabelPicker';
import PlanSection from './PlanSection';
import { useTaskRefresh } from './useTaskRefresh';
import { t } from '../../lib/i18n';

/** Title and description are typed, so they are saved with a button that appears after an edit. */
function TextFields({ task, frozen, onSave, loading, error }: {
  task: Task;
  frozen: boolean;
  onSave: (v: Partial<TaskFields>, onSaved: () => void) => void;
  loading: boolean;
  error: unknown;
}) {
  // Only what the user typed. Fields left alone keep following the task when a teammate changes it.
  const [draft, setDraft] = useState<{ title?: string; description?: string }>({});
  const title = draft.title ?? task.title;
  const description = draft.description ?? task.description ?? '';
  const changes: Partial<TaskFields> = {
    ...(title.trim() !== task.title && { title: title.trim() }),
    ...(description.trim() !== (task.description ?? '') && { description: description.trim() }),
  };
  const dirty = Object.keys(changes).length > 0;
  useUnsaved(dirty);

  if (frozen) {
    return (
      <div className="flex flex-col gap-2">
        <h3 dir="auto" className="text-xl font-semibold break-words">{task.title}</h3>
        <p dir="auto" className="break-words whitespace-pre-wrap text-fg-muted">{task.description ?? t('No description.')}</p>
      </div>
    );
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSave(changes, () => setDraft({}));
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
      <Input
        label={t('Title')} maxLength={200} className="text-lg font-semibold"
        value={title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} error={fieldError(error, 'title')}
      />
      <Textarea
        label={t('Description')} maxLength={2000} placeholder={t('Add what a teammate needs to know')}
        value={description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} error={fieldError(error, 'description')}
      />
      {dirty && (
        <div className="flex gap-2">
          <Button type="submit" size="sm" loading={loading} disabled={!title.trim()}>{t('Save changes')}</Button>
          <Button variant="ghost" size="sm" onClick={() => setDraft({})}>{t('Discard')}</Button>
        </div>
      )}
    </form>
  );
}

type TaskTab = 'roadmap' | 'comments' | 'checklist';

function TaskDetails({ task, project, members, frozen, isOwner }: {
  task: Task;
  project: Project;
  members: Member[];
  frozen: boolean;
  isOwner: boolean;
}) {
  const queryClient = useQueryClient();
  const refresh = useTaskRefresh(project.id);
  const [tab, setTab] = useState<TaskTab>(task.planTotal === 0 && task.commentCount > 0 ? 'comments' : 'roadmap');
  const tabs = [
    { id: 'roadmap', label: t('Roadmap'), count: task.planTotal ? `${task.planDone}/${task.planTotal}` : undefined },
    { id: 'comments', label: t('Comments'), count: task.commentCount || undefined },
    { id: 'checklist', label: t('Checklist'), count: task.checklistTotal ? `${task.checklistDone}/${task.checklistTotal}` : undefined },
  ] as const satisfies TabItem<TaskTab>[];
  const onSuccess = (updated: Task) => {
    queryClient.setQueryData(['task', task.id], updated);
    refresh();
  };

  const update = useMutation({ mutationFn: (v: Partial<TaskFields>) => updateTask(task.id, v), onSuccess });
  const assign = useMutation({ mutationFn: (id: string) => assignTask(task.id, id || null), onSuccess });
  const banner = [update.error, assign.error].filter(Boolean).map(bannerMessage).find(Boolean);
  const busy = update.isPending || assign.isPending;
  const change = (v: Partial<TaskFields>, onSaved?: () => void) => {
    assign.reset();
    update.mutate(v, { onSuccess: onSaved });
  };

  return (
    <div className="grid gap-x-8 gap-y-6 md:grid-cols-[minmax(0,1fr)_15rem]">
      <div className="flex min-w-0 flex-col gap-7">
        {banner && <Alert>{banner}</Alert>}
        <TextFields
          task={task} frozen={frozen} onSave={change} loading={update.isPending} error={update.error}
        />
      </div>

      <fieldset disabled={frozen || busy} aria-label={t('Properties')} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0 max-md:grid max-md:grid-cols-2 md:row-span-2">
        <Select label={t('Status')} value={task.status} onChange={(e) => change({ status: e.target.value as TaskStatus })}>
          {taskStatuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
        </Select>
        <Select label={t('Assignee')} value={task.assigneeUserId ?? ''} onChange={(e) => { update.reset(); assign.mutate(e.target.value); }}>
          <option value="">{t('Nobody')}</option>
          {members.map((m) => <option key={m.userId} value={m.userId}>{m.displayName}</option>)}
        </Select>
        <Select label={t('Priority')} value={task.priority} onChange={(e) => change({ priority: e.target.value as TaskPriority })}>
          {taskPriorities.map((p) => <option key={p} value={p}>{priorityLabels[p]}</option>)}
        </Select>
        {/* Saved on blur: typing a date fires a change for every digit. */}
        <Input
          key={task.dueDate} label={t('Due date')} type="date" defaultValue={toDateInput(task.dueDate)}
          onBlur={(e) => {
            if (e.target.validity.valid && e.target.value !== toDateInput(task.dueDate)) change({ dueDate: e.target.value });
          }}
          error={fieldError(update.error, 'dueDate')}
        />
        <LabelPicker task={task} workspaceId={project.workspaceId} disabled={frozen} onSaved={onSuccess} />
        <p className="text-sm text-fg-muted">{t('Created {0}', formatDate(task.createdAt))}</p>
      </fieldset>

      <div className="flex min-w-0 flex-col gap-5">
        <Tabs label={t('Task sections')} items={tabs} value={tab} onChange={setTab} />
        {/* Hidden instead of removed, so text typed in one tab survives a look at another. */}
        <div role="tabpanel" aria-label={t('Roadmap')} hidden={tab !== 'roadmap'}>
          <PlanSection taskId={task.id} projectId={project.id} locked={frozen || task.status === 'Done'} frozen={frozen} />
        </div>
        <div role="tabpanel" aria-label={t('Comments')} hidden={tab !== 'comments'}>
          <CommentsSection taskId={task.id} members={members} frozen={frozen} isOwner={isOwner} />
        </div>
        <div role="tabpanel" aria-label={t('Checklist')} hidden={tab !== 'checklist'}>
          <ChecklistSection taskId={task.id} projectId={project.id} frozen={frozen} />
        </div>
      </div>
    </div>
  );
}

export default function TaskSheet({ taskId, project, members, frozen, isOwner, onClose }: {
  taskId: string | null;
  project: Project;
  members: Member[];
  frozen: boolean;
  isOwner: boolean;
  onClose: () => void;
}) {
  const refresh = useTaskRefresh(project.id);
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [unsaved] = useState(() => new Set<string>());
  const close = () => (unsaved.size > 0 ? setLeaving(true) : onClose());

  const { data, isError, error, refetch } = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => getTask(taskId!),
    enabled: !!taskId,
  });
  const remove = useMutation({
    mutationFn: () => deleteTask(taskId!),
    onSuccess: () => { setConfirming(false); onClose(); refresh(); },
  });
  const notFound = error instanceof ApiError && error.status === 404;

  return (
    <>
      <Modal
        open={taskId !== null}
        variant="sheet"
        title={t('Task')}
        onClose={close}
        actions={data && !frozen && (
          <IconButton icon="trash" label={t('Delete task')} onClick={() => { remove.reset(); setConfirming(true); }} />
        )}
      >
        {isError ? (
          <ErrorState
            title={notFound ? t('Task not found') : undefined}
            message={notFound ? t('It was deleted, or you no longer have access to it.') : undefined}
            error={error}
            onRetry={notFound ? undefined : () => refetch()}
          />
        ) : data ? (
          <UnsavedContext value={unsaved}>
            <TaskDetails key={data.id} task={data} project={project} members={members} frozen={frozen} isOwner={isOwner} />
          </UnsavedContext>
        ) : <SkeletonRows rows={5} />}
      </Modal>
      <ConfirmModal
        open={leaving}
        title={t('Close without saving?')}
        message={t('The text you typed in this task is not saved and will be lost.')}
        confirmLabel={t('Close without saving')}
        loading={false}
        error={null}
        onConfirm={() => { setLeaving(false); onClose(); }}
        onClose={() => setLeaving(false)}
      />
      <ConfirmModal
        open={confirming}
        title={t('Delete this task?')}
        message={t('"{0}" is permanently deleted with its roadmap, checklist and comments.', data?.title ?? '')}
        confirmLabel={t('Delete task')}
        loading={remove.isPending}
        error={remove.error}
        onConfirm={() => remove.mutate()}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
