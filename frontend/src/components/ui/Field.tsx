import { useId } from 'react';
import type { ReactNode } from 'react';

export type FieldProps = {
  label: string;
  /** Keeps the label for screen readers only, for compact toolbars. */
  hideLabel?: boolean;
  error?: string;
  hint?: string;
};

type ControlProps = { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string };

/** Label, hint and error around any control. */
export default function Field({ label, hideLabel, error, hint, children }: FieldProps & {
  children: (props: ControlProps) => ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm font-medium'}>{label}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': note ? noteId : undefined })}
      {note && (
        <p id={noteId} role={error ? 'alert' : undefined} className={`text-sm ${error ? 'text-brand-text' : 'text-fg-muted'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
