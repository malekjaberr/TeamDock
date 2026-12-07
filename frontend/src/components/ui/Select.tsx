import { useId } from 'react';
import type { SelectHTMLAttributes } from 'react';

type Props = SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string };

export default function Select({ label, error, className = '', children, ...rest }: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-fg">{label}</label>
      <select
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-11 rounded-xl border bg-ink-950 px-4 text-fg transition duration-200
          focus:border-brand-500 focus:outline-none
          ${error ? 'border-brand-400' : 'border-ink-700'} ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error && <p id={errorId} role="alert" className="text-sm text-brand-400">{error}</p>}
    </div>
  );
}