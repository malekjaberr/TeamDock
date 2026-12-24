import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { buttonClass } from '../components/ui/buttonStyles';
import { t } from '../lib/i18n';

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="mx-auto flex max-w-md flex-col items-start gap-4 pt-24">
      <h1 className="font-display text-3xl font-semibold">{t('This page does not exist')}</h1>
      <p className="text-fg-muted">{t('The address may be mistyped, or the page was moved.')}</p>
      <Link to={isAuthenticated ? '/app' : '/'} className={buttonClass()}>
        {isAuthenticated ? t('Go to your workspaces') : t('Go to the home page')}
      </Link>
    </div>
  );
}
