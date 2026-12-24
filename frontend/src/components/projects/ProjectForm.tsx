import { useState } from 'react';
import type { FormEvent } from 'react';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import { projectStatuses, projectStatusLabels } from '../../api/projects';
import type { Project, ProjectInput, ProjectStatus } from '../../api/projects';
import { toDateInput } from '../../lib/dates';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';
import { t } from '../../lib/i18n';

type Props = {
  initial?: Project;
  submitLabel: string;
  loading: boolean;
  error: unknown;
  onSubmit: (input: ProjectInput) => void;
  onCancel: () => void;
};

export default function ProjectForm({ initial, submitLabel, loading, error, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [status, setStatus] = useState<ProjectStatus>(initial?.status ?? 'Planning');
  const [deadline, setDeadline] = useState(toDateInput(initial?.deadline ?? null));
  const banner = error ? bannerMessage(error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit({ name: name.trim(), description: description.trim(), status, deadline });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      {banner && <Alert>{banner}</Alert>}
      <Input
        label={t('Name')} maxLength={100} required
        value={name} onChange={(e) => setName(e.target.value)}
        error={fieldError(error, 'name')}
      />
      <Textarea
        label={t('Description (optional)')} maxLength={1000}
        value={description} onChange={(e) => setDescription(e.target.value)}
        error={fieldError(error, 'description')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label={t('Status')} value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}
          error={fieldError(error, 'status')}
        >
          {projectStatuses.map((s) => <option key={s} value={s}>{projectStatusLabels[s]}</option>)}
        </Select>
        <Input
          label={t('Deadline (optional)')} type="date"
          value={deadline} onChange={(e) => setDeadline(e.target.value)}
          error={fieldError(error, 'deadline')}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>{t('Cancel')}</Button>
        <Button type="submit" loading={loading} disabled={!name.trim()}>{submitLabel}</Button>
      </div>
    </form>
  );
}
