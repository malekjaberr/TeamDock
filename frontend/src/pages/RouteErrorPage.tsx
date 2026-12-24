import { useRouteError } from 'react-router-dom';
import Logo from '../components/Logo';
import Button from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonStyles';
import { t } from '../lib/i18n';

export default function RouteErrorPage() {
  const error = useRouteError();
  console.error(error);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-5 px-6">
      <Logo />
      <div>
        <h1 className="font-display text-2xl font-semibold">{t('This page stopped working')}</h1>
        <p className="text-fg-muted">{t('Reload to try again. Your saved work is not affected.')}</p>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => window.location.reload()}>{t('Reload page')}</Button>
        <a href="/" className={buttonClass('secondary')}>{t('Go to the home page')}</a>
      </div>
    </main>
  );
}
