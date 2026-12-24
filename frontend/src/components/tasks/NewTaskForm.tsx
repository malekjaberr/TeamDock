import { useState } from 'react';
import type { FormEvent } from 'react';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import type { Member } from '../../api/members';
import { priorityLabels, taskPriorities } from '../../api/tasks';
import type { NewTask, TaskPriority } from '../../api/tasks';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';
import { t } from '../../lib/i18n';

export default function NewTaskForm({ members, loading, error, onSubmit, onCancel }: {
  members: Member[];
  loading: boolean;
  error: unknown;
  onSubmit: (values: NewTask) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [assigneeUserId, setAssigneeUserId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const banner = error ? bannerMessage(error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit({ title: title.trim(), description: description.trim(), priority, assigneeUserId, dueDate });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      {banner && <Alert>{banner}</Alert>}
      <Input
        label={t('Title')} maxLength={200} required
        value={title} onChange={(e) => setTitle(e.target.value)} error={fieldError(error, 'title')}
      />
      <Textarea
        label={t('Description (optional)')} maxLength={2000}
        value={description} onChange={(e) => setDescription(e.target.value)} error={fieldError(error, 'description')}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Select label={t('Assignee')} value={assigneeUserId} onChange={(e) => setAssigneeUserId(e.target.value)}>
          <option value="">{t('Nobody yet')}</option>
          {members.map((m) => <option key={m.userId} value={m.userId}>{m.displayName}</option>)}
        </Select>
        <Select label={t('Priority')} value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
          {taskPriorities.map((p) => <option key={p} value={p}>{priorityLabels[p]}</option>)}
        </Select>
        <Input
          label={t('Due date')} type="date"
          value={dueDate} onChange={(e) => setDueDate(e.target.value)} error={fieldError(error, 'dueDate')}
        />
      </div>
      <p className="text-sm text-fg-muted">{t('You can add a roadmap, a checklist and labels after creating it.')}</p>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>{t('Cancel')}</Button>
        <Button type="submit" loading={loading} disabled={!title.trim()}>{t('Create task')}</Button>
      </div>
    </form>
  );
}
