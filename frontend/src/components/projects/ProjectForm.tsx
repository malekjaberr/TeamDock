import { useState } from 'react';
import type { FormEvent } from 'react';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import { projectStatuses } from '../../api/projects';
import type { Project, ProjectInput, ProjectStatus } from '../../api/projects';
import { toDateInput } from '../../lib/dates';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';

type Props = {
  initial?: Project;
  submitLabel: string;
  loading: boolean;
  error: unknown;
  onSubmit: (input: ProjectInput) => void;
  onCancel?: () => void;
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
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      {banner && <Alert>{banner}</Alert>}
      <Input
        label="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={fieldError(error, 'name')}
        maxLength={100}
        required
      />
      <Textarea
        label="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        error={fieldError(error, 'description')}
        maxLength={1000}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as ProjectStatus)}
          error={fieldError(error, 'status')}
        >
          {projectStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Input
          label="Deadline (optional)"
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          error={fieldError(error, 'deadline')}
        />
      </div>
      <div className="flex justify-end gap-3">
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" loading={loading} disabled={!name.trim()}>{submitLabel}</Button>
      </div>
    </form>
  );
}