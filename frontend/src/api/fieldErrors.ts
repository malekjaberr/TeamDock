import { t } from '../lib/i18n';
import { translateServer } from '../lib/serverMessages';
import { ApiError } from './ApiError';

/** First server-side validation message for a field (case-insensitive key). */
export function fieldError(error: unknown, field: string): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  const key = Object.keys(error.fieldErrors).find(
    (k) => k.toLowerCase() === field.toLowerCase(),
  );
  return key ? translateServer(error.fieldErrors[key][0]) : undefined;
}

/** Message to show in a banner, or undefined when field errors already explain it. */
export function bannerMessage(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) return t('Something went wrong. Please try again.');
  if (error.status === 429) return t('Too many attempts. Please wait a minute and try again.');
  if (Object.keys(error.fieldErrors).length > 0) return undefined;
  return translateServer(error.message);
}