import { Link } from 'react-router-dom';
import Icon from './ui/Icon';
import { t } from '../lib/i18n';

export default function Crumbs({ items }: { items: { label: string; to: string }[] }) {
  return (
    <nav aria-label={t('Breadcrumb')} className="flex flex-wrap items-center gap-1 text-sm text-fg-muted">
      {items.map((c, i) => (
        <span key={c.to} className="flex min-w-0 items-center gap-1">
          {i > 0 && <Icon name="chevron" size={12} />}
          <Link to={c.to} dir="auto" className="truncate hover:text-fg hover:underline">{c.label}</Link>
        </span>
      ))}
    </nav>
  );
}
