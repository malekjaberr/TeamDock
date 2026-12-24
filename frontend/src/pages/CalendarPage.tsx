import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getCalendar } from '../api/activity';
import type { CalendarItem } from '../api/activity';
import { getWorkspaces } from '../api/workspaces';
import Button from '../components/ui/Button';
import ErrorState from '../components/ui/ErrorState';
import Icon from '../components/ui/Icon';
import IconButton from '../components/ui/IconButton';
import PageHeader from '../components/ui/PageHeader';
import Segmented from '../components/ui/Segmented';
import Select from '../components/ui/Select';
import { SkeletonRows } from '../components/ui/Skeleton';
import { addDays, dayKey } from '../lib/dates';
import { isArabic, locale, t } from '../lib/i18n';

type View = 'month' | 'week';
const MAX_IN_CELL = 3;

/** 0 = Sunday. Follows the user's region where the browser knows it, otherwise Monday. */
function firstWeekday(): number {
  type WithWeek = Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
  const region = new Intl.Locale(navigator.language) as WithWeek;
  return ((region.getWeekInfo?.() ?? region.weekInfo)?.firstDay ?? 1) % 7;
}

const weekStart = (d: Date) => addDays(d, -((d.getDay() - firstWeekday() + 7) % 7));

function visibleDays(view: View, anchor: Date): Date[] {
  if (view === 'week') return Array.from({ length: 7 }, (_, i) => addDays(weekStart(anchor), i));
  const start = weekStart(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const days: Date[] = [];
  for (let d = start; d <= end || days.length % 7 !== 0; d = addDays(d, 1)) days.push(d);
  return days;
}

function Item({ item, detailed = false }: { item: CalendarItem; detailed?: boolean }) {
  const project = item.kind === 'Project';
  const overdue = !item.isDone && new Date(item.date) < new Date();
  const place = `${item.projectName}${isArabic ? '،' : ','} ${item.workspaceName}`;
  return (
    <Link
      to={`/app/projects/${item.projectId}${project ? '' : `?task=${item.id}`}`}
      title={project ? t('Project deadline: {0} ({1})', item.title, item.workspaceName) : `${item.title} (${place})`}
      className={`flex min-w-0 items-start gap-1.5 rounded-md px-1.5 py-0.5 text-sm transition-colors hover:bg-raised ${
        project ? 'bg-accent-text/15 text-accent-text' : overdue ? 'text-brand-text' : item.isDone ? 'text-fg-muted' : ''
      }`}
    >
      {project
        ? <Icon name="board" size={14} className="mt-0.75" />
        : <span aria-hidden="true" className={`mt-1.75 size-1.5 shrink-0 rounded-full ${item.isDone ? 'bg-ok-text' : overdue ? 'bg-brand-text' : 'bg-info-text'}`} />}
      <span className="min-w-0">
        <span dir="auto" className={`block ${detailed ? 'break-words' : 'truncate'} ${item.isDone ? 'line-through' : ''}`}>{item.title}</span>
        {detailed && <span dir="auto" className="block text-xs text-fg-muted">{project ? t('Project deadline') : place}</span>}
      </span>
    </Link>
  );
}

export default function CalendarPage() {
  const [view, setView] = useState<View>('month');
  const [anchor, setAnchor] = useState(() => new Date());
  const [workspaceId, setWorkspaceId] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);

  const days = visibleDays(view, anchor);
  const from = days[0];
  const to = addDays(days[days.length - 1], 1);

  const workspaces = useQuery({ queryKey: ['workspaces'], queryFn: getWorkspaces });
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['calendar', dayKey(from), dayKey(to), workspaceId, onlyMine],
    queryFn: () => getCalendar(from, to, workspaceId, onlyMine),
    placeholderData: keepPreviousData,
  });

  const byDay = new Map<string, CalendarItem[]>();
  data?.forEach((i) => {
    const key = dayKey(new Date(i.date));
    byDay.set(key, [...(byDay.get(key) ?? []), i]);
  });

  const today = dayKey(new Date());
  const step = (n: number) =>
    setAnchor(view === 'week' ? addDays(anchor, n * 7) : new Date(anchor.getFullYear(), anchor.getMonth() + n, 1));
  const title = view === 'month'
    ? anchor.toLocaleDateString(locale, { month: 'long', year: 'numeric' })
    : new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).formatRange(from, days[6]);
  const busyDays = days.filter((d) => byDay.has(dayKey(d)) && (view === 'week' || d.getMonth() === anchor.getMonth()));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t('Calendar')}
        actions={(
          <>
            <div className="w-44">
              <Select label={t('Workspace')} hideLabel value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)}>
                <option value="">{t('All workspaces')}</option>
                {workspaces.data?.filter((w) => !w.isArchived).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
            </div>
            <Segmented label={t('Tasks')} options={[['all', t('Everyone')], ['mine', t('Only mine')]]} value={onlyMine ? 'mine' : 'all'} onChange={(v) => setOnlyMine(v === 'mine')} />
            <Segmented label={t('View')} options={[['month', t('Month')], ['week', t('Week')]]} value={view} onChange={setView} />
          </>
        )}
      />

      <div className="flex items-center gap-2">
        <IconButton icon="left" label={view === 'month' ? t('Previous month') : t('Previous week')} onClick={() => step(-1)} />
        <IconButton icon="chevron" label={view === 'month' ? t('Next month') : t('Next week')} onClick={() => step(1)} />
        <h2 aria-live="polite" className="text-lg font-semibold">{title}</h2>
        <Button variant="secondary" size="sm" className="ms-auto" onClick={() => setAnchor(new Date())}>{t('Today')}</Button>
      </div>

      {isPending && <SkeletonRows rows={5} className="h-24" />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {data && (
        <>
          <div role="table" aria-label={title} className={`hidden overflow-hidden rounded-panel border border-line bg-line transition-opacity md:block ${isPlaceholderData ? 'opacity-60' : ''}`}>
            <div role="row" className="grid grid-cols-7 bg-panel">
              {days.slice(0, 7).map((d) => (
                <span key={d.getDay()} role="columnheader" className="px-2 py-2 text-sm text-fg-muted">
                  {d.toLocaleDateString(locale, { weekday: 'short' })}
                </span>
              ))}
            </div>
            {Array.from({ length: days.length / 7 }, (_, w) => days.slice(w * 7, w * 7 + 7)).map((week) => (
              <div key={dayKey(week[0])} role="row" className="mt-px grid grid-cols-7 gap-px">
                {week.map((d) => {
                  const key = dayKey(d);
                  const items = byDay.get(key) ?? [];
                  const shown = view === 'week' ? items : items.slice(0, MAX_IN_CELL);
                  const outside = view === 'month' && d.getMonth() !== anchor.getMonth();
                  return (
                    <div
                      key={key} role="cell"
                      className={`flex min-w-0 flex-col gap-0.5 p-1.5 ${view === 'week' ? 'min-h-96' : 'min-h-28'} ${outside ? 'bg-canvas' : 'bg-panel'}`}
                    >
                      <time
                        dateTime={key} aria-current={key === today ? 'date' : undefined}
                        className={`flex size-7 items-center justify-center rounded-full text-sm ${
                          key === today ? 'bg-brand font-semibold text-white' : outside ? 'text-fg-muted' : ''
                        }`}
                      >
                        {d.getDate()}
                      </time>
                      {shown.map((i) => <Item key={i.kind + i.id} item={i} detailed={view === 'week'} />)}
                      {items.length > shown.length && (
                        <button
                          type="button"
                          onClick={() => { setAnchor(d); setView('week'); }}
                          className="self-start rounded-md px-1.5 text-sm text-fg-muted hover:text-fg hover:underline"
                        >
                          {t('{0} more', items.length - shown.length)}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* A month grid does not fit a phone, so small screens list the days that have something. */}
          <div className="flex flex-col gap-4 md:hidden">
            {busyDays.map((d) => (
              <section key={dayKey(d)} className="flex flex-col gap-1">
                <h3 className={`font-medium ${dayKey(d) === today ? 'text-brand-text' : ''}`}>
                  {d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
                </h3>
                {byDay.get(dayKey(d))!.map((i) => <Item key={i.kind + i.id} item={i} detailed />)}
              </section>
            ))}
          </div>
          {data.length === 0 && (
            <p className="py-2 text-center text-fg-muted">
              {t('Nothing is due in this period. Tasks with a due date and projects with a deadline appear here.')}
            </p>
          )}
        </>
      )}
    </div>
  );
}
