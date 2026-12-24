import { useState } from 'react';
import type { FormEvent } from 'react';
import { useUnsaved } from '../../lib/useUnsaved';
import Button from '../ui/Button';
import { t } from '../../lib/i18n';

/** One-line "type and press Enter" form. Stays open for the next line. */
export default function AddLine({ label, placeholder, autoFocus, loading, onAdd, onCancel }: {
  label: string;
  placeholder: string;
  autoFocus?: boolean;
  loading: boolean;
  /** Resolves when saved; the text stays if it rejects. */
  onAdd: (text: string) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const [text, setText] = useState('');
  useUnsaved(text.trim() !== '');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() || loading) return;
    try {
      await onAdd(text.trim());
      setText('');
    } catch {
      // The section shows the error.
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex gap-2">
      <input
        dir="auto" aria-label={label} placeholder={placeholder} maxLength={200} autoFocus={autoFocus}
        value={text} onChange={(e) => setText(e.target.value)} className="control min-h-9"
      />
      <Button type="submit" variant="secondary" size="sm" className="min-h-9" loading={loading} disabled={!text.trim()}>{t('Add')}</Button>
      {onCancel && <Button variant="ghost" size="sm" className="min-h-9" onClick={onCancel}>{t('Close')}</Button>}
    </form>
  );
}
