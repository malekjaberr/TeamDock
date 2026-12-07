import type { ReactNode } from 'react';

export default function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-ink-700 px-6 py-16 text-center">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#E11D2E" strokeWidth="1.5" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M3 9h18" />
      </svg>
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <p className="max-w-sm text-fg-muted">{text}</p>
      {action}
    </div>
  );
}