import { useId } from 'react';
import type { TextareaHTMLAttributes } from 'react';

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string };

export default function Textarea({ label, error, className = '', ...rest }: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-fg">{label}</label>
      <textarea
        id={id}
        rows={3}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        className={`rounded-xl border bg-ink-950 px-4 py-3 text-fg placeholder:text-fg-muted transition
          duration-200 focus:border-brand-500 focus:outline-none
          ${error ? 'border-brand-400' : 'border-ink-700'} ${className}`}
        {...rest}
      />
      {error && <p id={errorId} role="alert" className="text-sm text-brand-400">{error}</p>}
    </div>
  );
}