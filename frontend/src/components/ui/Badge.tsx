import type { ReactNode } from 'react';

const tones = {
  brand: 'bg-brand-500/15 text-brand-400',
  accent: 'bg-accent-500/15 text-accent-500',
  neutral: 'bg-ink-700 text-fg-muted',
};

export default function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: keyof typeof tones;
  children: ReactNode;
}) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}