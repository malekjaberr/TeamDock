import { useState } from 'react';
import type { FormEvent } from 'react';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import type { Member } from '../../api/members';
import { statusLabels, taskPriorities, taskStatuses } from '../../api/tasks';
import type { Task, TaskFormValues, TaskPriority, TaskStatus } from '../../api/tasks';
import { toDateInput } from '../../lib/dates';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';

type Props = {
  initial?: Task;
  members: Member[];
  readOnly: boolean;
  submitLabel: string;
  loading: boolean;
  error: unknown;
  onSubmit: (values: TaskFormValues) => void;
  onCancel: () => void;
  onDelete?: () => void;
};

export default function TaskForm({
  initial, members, readOnly, submitLabel, loading, error, onSubmit, onCancel, onDelete,
}: Props) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [status, setStatus] = useState<TaskStatus>(initial?.status ?? 'Todo');
  const [priority, setPriority] = useState<TaskPriority>(initial?.priority ?? 'Medium');
  const [assigneeUserId, setAssigneeUserId] = useState(initial?.assigneeUserId ?? '');
  const [dueDate, setDueDate] = useState(toDateInput(initial?.dueDate ?? null));
  const banner = error ? bannerMessage(error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit({ title: title.trim(), description: description.trim(), status, priority, assigneeUserId, dueDate });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      {banner && <Alert>{banner}</Alert>}
      <fieldset disabled={readOnly} className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={fieldError(error, 'title')}
          maxLength={200}
          required
        />
        <Textarea
          label="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          error={fieldError(error, 'description')}
          maxLength={2000}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          {initial && (
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
              {taskStatuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
            </Select>
          )}
          <Select label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
            {taskPriorities.map((p) => <option key={p} value={p}>{p}</option>)}
          </Select>
          <Select label="Assignee" value={assigneeUserId} onChange={(e) => setAssigneeUserId(e.target.value)}>
            <option value="">Unassigned</option>
            {members.map((m) => <option key={m.userId} value={m.userId}>{m.displayName}</option>)}
          </Select>
          <Input
            label="Due date (optional)"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            error={fieldError(error, 'dueDate')}
          />
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {onDelete && !readOnly && (
            <Button type="button" variant="ghost" className="hover:text-brand-400" onClick={onDelete}>
              Delete
            </Button>
          )}
        </div>
        <div className="flex gap-3">
          <Button type="button" variant="ghost" onClick={onCancel}>{readOnly ? 'Close' : 'Cancel'}</Button>
          {!readOnly && (
            <Button type="submit" loading={loading} disabled={!title.trim()}>{submitLabel}</Button>
          )}
        </div>
      </div>
    </form>
  );
}