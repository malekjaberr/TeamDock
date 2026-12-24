import { useState } from 'react';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import { labelColors, labelHex } from '../../api/labels';
import type { LabelColor } from '../../api/labels';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { t } from '../../lib/i18n';

/** Not a <form>: it also appears inside other panels of the task sheet. */
export default function LabelForm({ initialName = '', initialColor = 'Blue', submitLabel, loading, error, onSubmit, onCancel }: {
  initialName?: string;
  initialColor?: LabelColor;
  submitLabel: string;
  loading: boolean;
  error: unknown;
  onSubmit: (name: string, color: LabelColor) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState<LabelColor>(initialColor);
  const banner = error ? bannerMessage(error) : undefined;
  const submit = () => name.trim() && !loading && onSubmit(name.trim(), color);

  return (
    <div className="flex flex-col gap-3">
      {banner && <Alert>{banner}</Alert>}
      <Input
        label={t('Label name')} maxLength={30}
        value={name} onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
        error={fieldError(error, 'name')}
      />
      <div role="radiogroup" aria-label={t('Color')} className="flex flex-wrap gap-1.5">
        {labelColors.map((c) => (
          <button
            key={c} type="button" role="radio" aria-checked={color === c} aria-label={t(c)} title={t(c)}
            onClick={() => setColor(c)}
            style={{ background: labelHex[c] }}
            className={`size-7 rounded-md ${color === c ? 'outline-2 outline-offset-2 outline-fg' : ''}`}
          />
        ))}
      </div>
      <div className="flex justify-end gap-2">
        {onCancel && <Button variant="ghost" size="sm" onClick={onCancel}>{t('Cancel')}</Button>}
        <Button size="sm" loading={loading} disabled={!name.trim()} onClick={submit}>{submitLabel}</Button>
      </div>
    </div>
  );
}
