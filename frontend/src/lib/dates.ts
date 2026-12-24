import { locale } from './i18n';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day of a date as "YYYY-MM-DD". */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** ISO string -> value for <input type="date"> in the user's local time. */
export const toDateInput = (iso: string | null) => (iso ? dayKey(new Date(iso)) : '');

/** "YYYY-MM-DD" -> the end of that local day, or null for "". */
export const endOfDayIso = (date: string) => (date ? new Date(`${date}T23:59:59`).toISOString() : null);

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Leaves the year out when it is the current one. */
export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(locale, { year: sameYear ? undefined : 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(locale, {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });

/** "5 min. ago" within a week, the plain date after that. */
export function formatAgo(iso: string): string {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  if (minutes > -60) return relative.format(Math.min(minutes, 0), 'minute');
  if (minutes > -60 * 24) return relative.format(Math.round(minutes / 60), 'hour');
  if (minutes > -60 * 24 * 7) return relative.format(Math.round(minutes / 1440), 'day');
  return formatDate(iso);
}

export const isPast = (iso: string | null) => !!iso && new Date(iso).getTime() < Date.now();

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}
