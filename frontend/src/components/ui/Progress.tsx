export default function Progress({ label, done, total, className = '' }: {
  label: string;
  done: number;
  total: number;
  className?: string;
}) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <div
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
      className={`h-1.5 overflow-hidden rounded-full bg-raised ${className}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${percent === 100 ? 'bg-ok-text' : 'bg-info-text'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
