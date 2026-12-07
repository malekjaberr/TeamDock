import type { ReactNode } from 'react';
import Button from './Button';

export default function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  extra,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  extra?: ReactNode;
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded-2xl border border-brand-500/40 bg-brand-500/5 px-6 py-14 text-center">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <p className="max-w-sm text-fg-muted">{message}</p>
      <div className="flex gap-3">
        {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
        {extra}
      </div>
    </div>
  );
}