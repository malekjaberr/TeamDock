import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import Footer from '../components/Footer';
import Logo from '../components/Logo';
import Preferences from '../components/Preferences';
import { buttonClass } from '../components/ui/buttonStyles';
import { t } from '../lib/i18n';

export default function PublicLayout() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-5 sm:px-8">
      <header className="flex items-center justify-between gap-2 py-4 sm:py-5">
        <Link to="/" aria-label={t('TeamDock home')}><Logo arriving /></Link>
        <div className="flex items-center sm:gap-2">
          <Preferences />
          <Link to={isAuthenticated ? '/app' : '/login'} className={`${buttonClass('secondary')} max-sm:px-3 max-sm:text-sm`}>
            {isAuthenticated ? t('Open app') : t('Sign in')}
          </Link>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}
