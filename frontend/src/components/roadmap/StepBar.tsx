import { t } from '../../lib/i18n';

const MAX_SEGMENTS = 10;

/** Compact roadmap for cards: one segment per step. */
export default function StepBar({ done, total }: { done: number; total: number }) {
  const segments = Math.min(total, MAX_SEGMENTS);
  const filled = total <= MAX_SEGMENTS ? done : Math.floor((done / total) * segments);
  return (
    <span className="flex items-center gap-2 text-xs text-fg-muted">
      <span aria-hidden="true" className="flex flex-1 gap-0.5">
        {Array.from({ length: segments }, (_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < filled ? (done === total ? 'bg-ok-text' : 'bg-info-text') : 'bg-line-strong/60'}`} />
        ))}
      </span>
      <span aria-hidden="true">{done}/{total}</span>
      <span className="sr-only">{t('Roadmap: {0} of {1} steps done', done, total)}</span>
    </span>
  );
}
