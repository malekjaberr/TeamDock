import { useState } from 'react';
import type { FormEvent } from 'react';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import { t } from '../../lib/i18n';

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
  const unchanged = initialName !== '' && name.trim() === initialName && description.trim() === initialDescription;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit(name.trim(), description.trim());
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
        label={t('Description (optional)')} maxLength={500}
        value={description} onChange={(e) => setDescription(e.target.value)}
        error={fieldError(error, 'description')}
      />
      <div className="flex justify-end gap-2">
        {onCancel && <Button variant="ghost" onClick={onCancel}>{t('Cancel')}</Button>}
        <Button type="submit" loading={loading} disabled={!name.trim() || unchanged}>{submitLabel}</Button>
      </div>
    </form>
  );
}
