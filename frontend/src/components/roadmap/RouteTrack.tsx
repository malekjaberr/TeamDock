import Boat from '../Boat';
import { t } from '../../lib/i18n';

export type Stop = { id: string; title: string; done: boolean; subDone?: number; subTotal?: number };

/** A roadmap as a route: stops behind the boat are finished, the ones ahead are still locked. */
export default function RouteTrack({ stops, label }: { stops: Stop[]; label: string }) {
  const at = stops.findIndex((s) => !s.done);
  const arrived = at === -1;
  const boatAt = arrived ? stops.length - 1 : at;

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <ol aria-label={label} className="flex min-w-max sm:min-w-0">
        {stops.map((s, i) => {
          const current = i === at;
          return (
            <li key={s.id} aria-current={current ? 'step' : undefined} className="relative w-36 shrink-0 pe-4 pt-6 sm:w-auto sm:min-w-28 sm:flex-1 sm:shrink">
              {i < stops.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute start-0 end-0 top-[1.9375rem] h-0.5 ${s.done ? (arrived ? 'bg-ok-text' : 'bg-info-text') : 'bg-line-strong/60'}`}
                />
              )}
              {i === boatAt && <Boat size={24} className="absolute start-0 top-1" />}
              <span
                aria-hidden="true"
                className={`relative block size-4 rounded-full border-2 ${
                  s.done ? (arrived ? 'border-ok-text bg-ok-text' : 'border-info-text bg-info-text')
                    : current ? 'border-brand bg-panel' : 'border-line-strong bg-panel'
                }`}
              />
              <span dir="auto" className={`mt-2 block text-sm leading-snug break-words ${current ? 'font-semibold' : 'text-fg-muted'}`}>
                {s.title}
              </span>
              {!!s.subTotal && !s.done && (
                <span className="block text-xs text-fg-muted">{t('{0} of {1}', s.subDone ?? 0, s.subTotal)}</span>
              )}
              <span className="sr-only">{s.done ? t('Done') : current ? t('In progress') : t('Locked')}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
