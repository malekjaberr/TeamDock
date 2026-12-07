import { useState } from 'react';
import type { FormEvent } from 'react';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';

type Props = {
  initialName?: string;
  initialDescription?: string;
  submitLabel: string;
  loading: boolean;
  error: unknown;
  onSubmit: (name: string, description: string) => void;
  onCancel?: () => void;
};

export default function WorkspaceForm({
  initialName = '', initialDescription = '', submitLabel, loading, error, onSubmit, onCancel,
}: Props) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const banner = error ? bannerMessage(error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit(name.trim(), description.trim());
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
        maxLength={500}
      />
      <div className="flex justify-end gap-3">
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" loading={loading} disabled={!name.trim()}>{submitLabel}</Button>
      </div>
    </form>
  );
}