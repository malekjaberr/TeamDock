import { t } from '../../lib/i18n';

export default function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-control bg-raised ${className}`} />;
}

export function SkeletonRows({ rows = 3, className = 'h-14' }: { rows?: number; className?: string }) {
  return (
    <div className="flex flex-col gap-2" role="status" aria-label={t('Loading')}>
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className={className} />)}
    </div>
  );
}
