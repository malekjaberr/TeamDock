import type { Paged } from '../../api/types';
import Button from './Button';
import { t } from '../../lib/i18n';

export default function Pagination({ data, onChange }: { data: Paged<unknown>; onChange: (page: number) => void }) {
  const { page, totalCount } = data;
  const totalPages = Math.max(1, data.totalPages);
  if (totalPages === 1) return null;

  return (
    <nav aria-label={t('Pagination')} className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-fg-muted">{t('Page {0} of {1} ({2} in total)', page, totalPages, totalCount)}</p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>{t('Previous')}</Button>
        <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>{t('Next')}</Button>
      </div>
    </nav>
  );
}
