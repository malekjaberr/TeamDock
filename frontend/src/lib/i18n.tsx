import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { ar } from './ar';

export type Lang = 'en' | 'ar';
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** The English text is the key, so a missing translation is a type error. */
export type Key = keyof typeof ar;

const KEY = 'teamdock.lang';

// index.html sets this before the first paint, from the saved choice or the browser language.
export const lang: Lang = document.documentElement.lang === 'ar' ? 'ar' : 'en';
export const isArabic = lang === 'ar';

/** Gregorian months with the digits used in the rest of the interface. */
export const locale = isArabic ? 'ar-u-ca-gregory-nu-latn' : undefined;

/** Reloads, so texts in module constants follow too. The session and the page are kept. */
export function setLang(next: Lang) {
  localStorage.setItem(KEY, next);
  window.location.reload();
}

const enPlurals: Partial<Record<Key, Plural>> = {
  '{0} members': { one: '{0} member', other: '{0} members' },
  '{0} projects': { one: '{0} project', other: '{0} projects' },
  '{0} open tasks': { one: '{0} open task', other: '{0} open tasks' },
  '{0} comments': { one: '{0} comment', other: '{0} comments' },
  '{0} of your tasks are overdue.': { one: 'One of your tasks is overdue.', other: '{0} of your tasks are overdue.' },
  'You have {0} invitations to join workspaces.': {
    one: 'You have an invitation to join a workspace.', other: 'You have {0} invitations to join workspaces.',
  },
};

const rules = new Intl.PluralRules(lang);

function template(key: Key, first: unknown): string {
  const message: string | Plural = (isArabic ? ar[key] : enPlurals[key]) ?? key;
  if (typeof message === 'string') return message;
  return message[rules.select(Number(first))] ?? message.other;
}

/** Keeps a name in its own direction inside a sentence of the other one. */
export const isolate = (text: string) => `\u2068${text}\u2069`;

/** Translates, filling {0}, {1}... A number in {0} also selects the plural form. */
export function t(key: Key, ...args: (string | number)[]): string {
  return template(key, args[0]).replace(/\{(\d)\}/g, (_, i) => {
    const value = args[Number(i)];
    return typeof value === 'number' ? String(value) : isolate(value);
  });
}

/** Like t, for sentences that contain elements. */
export function rich(key: Key, ...nodes: ReactNode[]): ReactNode {
  return template(key, nodes[0]).split(/\{(\d)\}/).map((part, i) => (
    <Fragment key={i}>{i % 2 ? nodes[Number(part)] : part}</Fragment>
  ));
}
