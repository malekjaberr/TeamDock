import Button from './Button';

type Props = {
  page: number;
  totalPages: number;
  totalCount: number;
  onChange: (page: number) => void;
};

export default function Pagination({ page, totalPages, totalCount, onChange }: Props) {
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-fg-muted">
        {totalCount} {totalCount === 1 ? 'result' : 'results'}
        {totalPages > 1 && ` · Page ${page} of ${totalPages}`}
      </p>
      {totalPages > 1 && (
        <div className="flex gap-2">
          <Button variant="secondary" className="min-h-10 px-4" disabled={page <= 1} onClick={() => onChange(page - 1)}>
            Previous
          </Button>
          <Button variant="secondary" className="min-h-10 px-4" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </nav>
  );
}