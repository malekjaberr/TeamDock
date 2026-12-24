import { useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import Field from './Field';
import type { FieldProps } from './Field';
import { t } from '../../lib/i18n';

export default function PasswordField({
  label, error, hint, className = '', ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & FieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <Field {...{ label, error, hint }}>
      {(props) => (
        <div className="relative">
          <input type={visible ? 'text' : 'password'} className={`control pe-16 ${className}`} {...props} {...rest} />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            className="absolute inset-y-0 end-1 my-auto h-8 rounded-md px-3 text-sm font-medium text-fg-muted hover:text-fg"
          >
            {visible ? t('Hide') : t('Show')}
          </button>
        </div>
      )}
    </Field>
  );
}
