import type { ReactNode } from 'react';
import { translateServer } from '../../lib/serverMessages';
import Button from './Button';
import { t } from '../../lib/i18n';

export default function ErrorState({ title = t('This could not be loaded'), error, message, onRetry, extra }: {
  title?: string;
  error?: unknown;
  message?: string;
  onRetry?: () => void;
  extra?: ReactNode;
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-panel border border-brand-text/40 bg-brand-text/5 px-6 py-10 text-center">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="max-w-md text-fg-muted">
          {message ?? (error instanceof Error ? translateServer(error.message) : t('Check your connection and try again.'))}
        </p>
      </div>
      <div className="flex gap-2">
        {onRetry && <Button variant="secondary" onClick={onRetry}>{t('Try again')}</Button>}
        {extra}
      </div>
    </div>
  );
}
