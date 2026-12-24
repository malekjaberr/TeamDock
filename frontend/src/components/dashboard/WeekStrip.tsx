import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getCalendar } from '../../api/activity';
import { addDays, dayKey, startOfDay } from '../../lib/dates';
import { locale, t } from '../../lib/i18n';
import Skeleton from '../ui/Skeleton';

const SHOWN = 3;

/** The caller's next seven days. */
export default function WeekStrip() {
  const today = startOfDay(new Date());
  const { data, isPending } = useQuery({
    queryKey: ['calendar', 'week-strip', dayKey(today)],
    queryFn: () => getCalendar(today, addDays(today, 7), '', true),
  });
  if (isPending) return <Skeleton className="h-36" />;

  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  return (
    <section aria-label={t('Your next seven days')} className="overflow-x-auto rounded-panel border border-line bg-panel">
      <ol className="grid min-w-3xl grid-cols-7 divide-x divide-line">
        {days.map((d, i) => {
          const items = data?.filter((x) => dayKey(new Date(x.date)) === dayKey(d)) ?? [];
          return (
            <li key={dayKey(d)} className={`flex min-h-32 min-w-0 flex-col gap-2 p-3 ${i === 0 ? 'bg-raised/70' : ''}`}>
              <div className="flex items-baseline justify-between gap-1">
                <span className={`text-sm ${i === 0 ? 'font-semibold' : 'text-fg-muted'}`}>
                  {i === 0 ? t('Today') : d.toLocaleDateString(locale, { weekday: 'long' })}
                </span>
                <span className="font-display text-lg font-semibold">{d.getDate()}</span>
              </div>
              {items.slice(0, SHOWN).map((x) => (
                <Link
                  key={x.id} to={`/app/projects/${x.projectId}?task=${x.id}`} title={x.title}
                  className={`flex items-center gap-1.5 text-sm hover:underline ${x.isDone ? 'text-fg-muted line-through' : ''}`}
                >
                  <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${x.isDone ? 'bg-ok-text' : x.priority === 'High' ? 'bg-brand' : 'bg-info-text'}`} />
                  <span dir="auto" className="truncate">{x.title}</span>
                </Link>
              ))}
              {items.length > SHOWN && <Link to="/app/calendar" className="text-sm text-fg-muted hover:underline">{t('{0} more', items.length - SHOWN)}</Link>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
