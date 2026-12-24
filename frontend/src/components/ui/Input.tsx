import type { InputHTMLAttributes } from 'react';
import Field from './Field';
import type { FieldProps } from './Field';

export default function Input({
  label, hideLabel, error, hint, className = '', ...rest
}: InputHTMLAttributes<HTMLInputElement> & FieldProps) {
  return (
    <Field {...{ label, hideLabel, error, hint }}>
      {(props) => <input dir="auto" className={`control ${className}`} {...props} {...rest} />}
    </Field>
  );
}
