import type { SelectHTMLAttributes } from 'react';
import Field from './Field';
import type { FieldProps } from './Field';

export default function Select({
  label, hideLabel, error, hint, className = '', children, ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & FieldProps) {
  return (
    <Field {...{ label, hideLabel, error, hint }}>
      {(props) => <select className={`control ${className}`} {...props} {...rest}>{children}</select>}
    </Field>
  );
}
