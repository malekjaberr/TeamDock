import type { ReactNode } from 'react';

const tones = {
  error: 'border-brand-text/40 bg-brand-text/10 text-brand-text',
  warning: 'border-accent-text/40 bg-accent-text/10 text-accent-text',
  success: 'border-ok-text/40 bg-ok-text/10 text-ok-text',
  info: 'border-line bg-raised text-fg',
};

export default function Alert({ tone = 'error', action, children }: {
  tone?: keyof typeof tones;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-control border px-4 py-2.5 text-sm ${tones[tone]}`}
    >
      <span className="min-w-0">{children}</span>
      {action}
    </div>
  );
}
