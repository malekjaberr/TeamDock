import type { ReactNode } from 'react';

const tones = {
  brand: 'bg-brand-text/15 text-brand-text',
  accent: 'bg-accent-text/15 text-accent-text',
  ok: 'bg-ok-text/15 text-ok-text',
  info: 'bg-info-text/15 text-info-text',
  neutral: 'bg-raised text-fg-muted',
};

export type Tone = keyof typeof tones;

export default function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}
