import type { TextareaHTMLAttributes } from 'react';
import Field from './Field';
import type { FieldProps } from './Field';

export default function Textarea({
  label, hideLabel, error, hint, className = '', ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps) {
  return (
    <Field {...{ label, hideLabel, error, hint }}>
      {(props) => (
        <textarea dir="auto" rows={3} className={`control field-sizing-content py-2 ${className}`} {...props} {...rest} />
      )}
    </Field>
  );
}
